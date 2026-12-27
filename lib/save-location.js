/** User-selected destination for converted MP3s. This is plugin state, not profile config. */
import { constants as fsConstants } from 'node:fs'
import fsp from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { KgmaError } from './errors.js'

export function settingsFilePath() {
  if (process.env.DSH_KGMA_SETTINGS_FILE) return path.resolve(process.env.DSH_KGMA_SETTINGS_FILE)
  const home = process.env.DSH_HOME || path.join(os.homedir(), '.dsh')
  return path.join(home, 'kgma-to-mp3', 'settings.json')
}

async function readSettings() {
  try {
    const value = JSON.parse(await fsp.readFile(settingsFilePath(), 'utf8'))
    return value && typeof value === 'object' ? value : {}
  } catch (error) {
    if (error && (error.code === 'ENOENT' || error instanceof SyntaxError)) return {}
    throw error
  }
}

async function writeSettings(settings) {
  const file = settingsFilePath()
  await fsp.mkdir(path.dirname(file), { recursive: true })
  const tmp = file + '.' + process.pid + '.tmp'
  await fsp.writeFile(tmp, JSON.stringify({ version: 1, ...settings }, null, 2) + '\n', 'utf8')
  await fsp.rename(tmp, file)
}

async function directoryAvailable(directory) {
  try {
    if (!path.isAbsolute(directory)) return false
    const st = await fsp.stat(directory)
    if (!st.isDirectory()) return false
    await fsp.access(directory, fsConstants.W_OK)
    return true
  } catch {
    return false
  }
}

export async function readSaveLocation() {
  const settings = await readSettings()
  const raw = typeof settings.saveDirectory === 'string' ? settings.saveDirectory.trim() : ''
  if (!raw) return { saveDirectory: null, available: true }
  const saveDirectory = path.normalize(raw)
  return { saveDirectory, available: await directoryAvailable(saveDirectory) }
}

export async function validateSaveDirectory(value) {
  const raw = String(value ?? '').trim()
  if (!raw) throw new KgmaError('SAVE_LOCATION_INVALID', '保存位置不能为空。', 400)
  if (!path.isAbsolute(raw)) throw new KgmaError('SAVE_LOCATION_INVALID', '请选择或输入一个绝对文件夹路径。', 400)
  const directory = path.normalize(raw)
  let st
  try { st = await fsp.stat(directory) } catch {
    throw new KgmaError('SAVE_LOCATION_UNAVAILABLE', '保存文件夹不存在：' + directory, 400)
  }
  if (!st.isDirectory()) throw new KgmaError('SAVE_LOCATION_UNAVAILABLE', '保存位置不是文件夹：' + directory, 400)
  if (!(await directoryAvailable(directory))) throw new KgmaError('SAVE_LOCATION_UNAVAILABLE', '保存文件夹不可写：' + directory, 400)
  return directory
}

export async function setSaveLocation(directory) {
  const valid = await validateSaveDirectory(directory)
  await writeSettings({ saveDirectory: valid })
  return { saveDirectory: valid, available: true }
}

export async function clearSaveLocation() {
  await writeSettings({ saveDirectory: null })
  return { saveDirectory: null, available: true }
}

function numberedName(fileName, n) {
  const safe = path.basename(String(fileName || 'audio.mp3')) || 'audio.mp3'
  const ext = path.extname(safe) || '.mp3'
  const stem = safe.slice(0, safe.length - ext.length) || 'audio'
  return n === 1 ? safe : stem + ' (' + n + ')' + ext
}

/** Write without overwriting any existing file in the chosen directory. */
export async function nextAvailableMp3Path(directory, fileName) {
  for (let n = 1; n < 10000; n += 1) {
    const candidate = path.join(directory, numberedName(fileName, n))
    try { await fsp.access(candidate) } catch { return candidate }
  }
  throw new KgmaError('SAVE_LOCATION_FAILED', '无法生成不重名的输出文件名。', 500)
}

export async function saveMp3WithUniqueName(directory, fileName, bytes) {
  for (let n = 1; n < 10000; n += 1) {
    const target = path.join(directory, numberedName(fileName, n))
    try {
      await fsp.writeFile(target, bytes, { flag: 'wx' })
      return target
    } catch (error) {
      if (error && error.code === 'EEXIST') continue
      throw new KgmaError('SAVE_LOCATION_FAILED', '无法保存到所选位置：' + directory + '。' + (error && error.message ? error.message : ''), 500)
    }
  }
  throw new KgmaError('SAVE_LOCATION_FAILED', '无法生成不重名的输出文件名。', 500)
}
