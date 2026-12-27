/**
 * Local-only KuGou v5 eKey reader.
 *
 * KGMA/KGG files with header version 5 do not contain their own decryption key.
 * The installed KuGou client keeps that key in KGMusicV3.db. We read the
 * database in memory, use Unlock Music's WASM to decrypt the copy, query the
 * ShareFileItems rows and keep only the key -> eKey map in process memory.
 * The user's database is never modified or sent anywhere.
 */
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { KuGou } from './umc/loader.mjs'

const SQLITE_MAGIC = 'SQLite format 3\0'
const HERE = path.dirname(fileURLToPath(import.meta.url))
const WORK_ROOT = path.join(HERE, '..', '.work')
const DB_FILE = 'KGMusicV3.db'
const cache = new Map()
let databaseSyncPromise

function addPath(out, value) {
  if (!value) return
  for (const piece of String(value).split(path.delimiter)) {
    const item = piece.trim()
    if (item) out.add(path.resolve(item))
  }
}

/** Candidate KuGou databases in the usual Windows/macOS/Linux locations. */
export function candidateKeyDbPaths(env = process.env) {
  const out = new Set()
  addPath(out, env.DSH_KGMA_KEY_DB)
  addPath(out, env.KGM_KEY_DB)
  if (process.platform === 'win32') {
    const home = env.USERPROFILE || env.HOME || os.homedir() || ''
    const appData = env.APPDATA || (home ? path.join(home, 'AppData', 'Roaming') : '')
    const localData = env.LOCALAPPDATA || (home ? path.join(home, 'AppData', 'Local') : '')
    const allUsers = env.ALLUSERSPROFILE || 'C:\\ProgramData'
    const publicDir = env.PUBLIC || 'C:\\Users\\Public'
    if (appData) {
      out.add(path.join(appData, 'KuGou8', DB_FILE))
      out.add(path.join(appData, 'KuGou', DB_FILE))
      out.add(path.join(appData, 'KuGou8', 'KGMusic', DB_FILE))
    }
    if (localData) {
      out.add(path.join(localData, 'KuGou', DB_FILE))
      out.add(path.join(localData, 'KuGou8', DB_FILE))
    }
    out.add(path.join(allUsers, 'KuGou', 'KGMusic', DB_FILE))
    out.add(path.join(allUsers, 'KuGou', DB_FILE))
    out.add(path.join(publicDir, 'KuGou', 'KGMusic', DB_FILE))
    for (let code = 67; code <= 90; code += 1) {
      const root = String.fromCharCode(code) + ':\\'
      try {
        if (!fs.existsSync(root)) continue
      } catch {
        continue
      }
      out.add(path.join(root, 'KuGou', DB_FILE))
      out.add(path.join(root, 'KuGou', 'KGMusic', DB_FILE))
      out.add(path.join(root, 'Program Files', 'KuGou', 'KGMusic', DB_FILE))
      out.add(path.join(root, 'Program Files (x86)', 'KuGou', 'KGMusic', DB_FILE))
    }
  } else if (process.platform === 'darwin') {
    const home = env.HOME || os.homedir()
    out.add(path.join(home, 'Library', 'Application Support', 'KuGou', DB_FILE))
    out.add(path.join(home, 'Library', 'Containers', 'com.kugou.mac', 'Data', 'Documents', 'KuGou', DB_FILE))
  } else {
    const home = env.HOME || os.homedir()
    out.add(path.join(home, '.config', 'KuGou', DB_FILE))
    out.add(path.join(home, 'KuGou', DB_FILE))
  }
  return [...out]
}

function isSqlite(bytes) {
  return bytes.length >= 16 && Buffer.from(bytes.buffer, bytes.byteOffset, 16).toString('latin1') === SQLITE_MAGIC
}

async function getDatabaseSync() {
  if (databaseSyncPromise === undefined) {
    databaseSyncPromise = import('node:sqlite')
      .then((mod) => mod.DatabaseSync)
      .catch(() => null)
  }
  return databaseSyncPromise
}

async function readKeyMap(dbPath) {
  const DatabaseSync = await getDatabaseSync()
  if (typeof DatabaseSync !== 'function') return new Map()
  const raw = await fsp.readFile(dbPath)
  const bytes = new Uint8Array(raw)
  if (!isSqlite(bytes)) {
    await KuGou.decryptDatabase(bytes)
    if (!isSqlite(bytes)) throw new Error('failed to decrypt KGMusicV3.db')
  }
  let tmpDir
  try {
    await fsp.mkdir(WORK_ROOT, { recursive: true })
    tmpDir = await fsp.mkdtemp(path.join(WORK_ROOT, 'keys-'))
  } catch {
    tmpDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'dsh-kgma-keys-'))
  }
  const tmpFile = path.join(tmpDir, 'keys.sqlite')
  let db
  try {
    await fsp.writeFile(tmpFile, bytes)
    db = new DatabaseSync(tmpFile, { readOnly: true })
    const rows = db.prepare(
      "SELECT EncryptionKeyId, EncryptionKey FROM ShareFileItems " +
      "WHERE EncryptionKeyId IS NOT NULL AND EncryptionKeyId != '' " +
      "AND EncryptionKey IS NOT NULL AND EncryptionKey != ''",
    ).all()
    const map = new Map()
    for (const row of rows) {
      if (!row || row.EncryptionKeyId == null || row.EncryptionKey == null) continue
      map.set(String(row.EncryptionKeyId).toLowerCase(), String(row.EncryptionKey))
    }
    return map
  } finally {
    try { db?.close() } catch {}
    await fsp.rm(tmpDir, { recursive: true, force: true }).catch(() => {})
  }
}

/** Forget cached key maps (used by tests after changing the DB). */
export function clearKeyDbCache() { cache.clear() }

/**
 * Find the eKey for one v5 audioHash in any local KuGou database.
 * A database is only re-read after its mtime or size changes.
 * @param {string} audioHash value from KuGouHeader.audioHash
 * @returns {Promise<string|null>}
 */
export async function lookupEkey(audioHash) {
  const id = String(audioHash || '').toLowerCase()
  if (!id) return null
  let sawNonEmpty = false
  for (const dbPath of candidateKeyDbPaths()) {
    let stat
    try {
      stat = await fsp.stat(dbPath)
      if (!stat.isFile()) continue
    } catch {
      continue
    }
    let entry = cache.get(dbPath)
    if (!entry || entry.mtimeMs !== stat.mtimeMs || entry.size !== stat.size) {
      try {
        entry = { mtimeMs: stat.mtimeMs, size: stat.size, keys: await readKeyMap(dbPath) }
        cache.set(dbPath, entry)
      } catch {
        continue
      }
    }
    if (entry.keys.size > 0) sawNonEmpty = true
    const key = entry.keys.get(id)
    if (key) return key
  }
  return null
}

/** Introspection for diagnostics: paths that currently exist and cache sizes. */
export function keyDbStatus() {
  const databases = []
  for (const dbPath of candidateKeyDbPaths()) {
    try { if (fs.statSync(dbPath).isFile()) databases.push(dbPath) } catch {}
  }
  return databases.map((dbPath) => ({ path: dbPath, keys: cache.get(dbPath)?.keys.size ?? null }))
}
