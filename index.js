/**
 * KGMA → MP3 — Host half.
 *
 * Registers authenticated exact-fetch routes for the drag UI and its save
 * destination, plus one agent tool for path-based requests. All conversion happens
 * locally; uploads are processed in memory and are never sent to a third party.
 */
import fsp from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import { defineTool } from '@deepseek-ai/dsh-tools'
import { convertKugouToMp3, KgmaError } from './lib/convert.js'
import { isKgmaFileName, mp3FileName, siblingMp3Path } from './lib/naming.js'
import { readSaveLocation, setSaveLocation, clearSaveLocation, saveMp3WithUniqueName, nextAvailableMp3Path } from './lib/save-location.js'

export const name = 'kgma-to-mp3'
export const inject = ['connection', 'tools']

export const ROUTE = '/api/kgma-to-mp3/convert'
export const SAVE_LOCATION_ROUTE = '/api/kgma-to-mp3/save-location'
const OUTPUT_DIR = 'kgma-mp3'
const FRAME_LIMIT = 512 * 1024 * 1024

function maxUploadBytes() {
  const n = Number(process.env.DSH_KGMA_MAX_BYTES)
  return Number.isFinite(n) && n >= 1024 * 1024 ? Math.floor(n) : FRAME_LIMIT
}

function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })
}

function errorResponse(error, fallback = '转换失败：') {
  if (error && (error.name === 'AbortError' || error.code === 'ABORT_ERR')) {
    return new Response(null, { status: 499 })
  }
  const status = error instanceof KgmaError ? error.status : 500
  const code = error instanceof KgmaError ? error.code : 'INTERNAL_ERROR'
  const message = error instanceof KgmaError
    ? error.message
    : fallback + (error && error.message ? error.message : '未知错误')
  return jsonResponse(status, { ok: false, error: { code, message } })
}

async function readBodyLimited(body, limit) {
  if (!body) return Buffer.alloc(0)
  const reader = body.getReader()
  const chunks = []
  let total = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (!value) continue
      total += value.byteLength
      if (total > limit) {
        try { await reader.cancel() } catch {}
        throw new KgmaError('FILE_TOO_LARGE', '文件超过插件允许的大小（' + Math.round(limit / 1024 / 1024) + ' MiB）。', 413)
      }
      chunks.push(Buffer.from(value))
    }
  } finally {
    try { reader.releaseLock() } catch {}
  }
  return chunks.length === 1 ? chunks[0] : Buffer.concat(chunks, total)
}

/** Best-effort copy into <session cwd>/kgma-mp3 so the result is also on disk. */
async function saveToWorkspace(ctx, sessionId, result) {
  if (!sessionId) return null
  try {
    const agents = ctx.get('agents')
    const wd = ctx.get('workingDirectory')
    if (!agents || !wd) return null
    const agent = agents.get(sessionId)
    if (!agent) return null
    const cwd = wd.get(agent.session)
    if (!cwd) return null
    const dir = path.join(cwd, OUTPUT_DIR)
    await fsp.mkdir(dir, { recursive: true })
    const target = path.join(dir, result.fileName)
    await fsp.writeFile(target, result.mp3)
    return target
  } catch {
    return null
  }
}

/** Save a successful conversion: chosen destination first, else the session workspace. */
export async function saveConvertedFile(ctx, sessionId, result) {
  const location = await readSaveLocation()
  if (location.saveDirectory) {
    if (!location.available) {
      throw new KgmaError('SAVE_LOCATION_UNAVAILABLE', '已选择的保存位置不可用：' + location.saveDirectory + '。请点击「选择位置」重新选择。', 400)
    }
    const target = await saveMp3WithUniqueName(location.saveDirectory, result.fileName, result.mp3)
    return { path: target, mode: 'custom' }
  }
  const target = await saveToWorkspace(ctx, sessionId, result)
  return { path: target, mode: target ? 'workspace' : null }
}

/** Pick a folder through DSH's own directoryPicker seam, then persist it. */
async function chooseSaveDirectory(ctx, signal) {
  const picker = ctx.get('directoryPicker')
  if (!picker || typeof picker.capability !== 'function') {
    throw new KgmaError('DIRECTORY_PICKER_UNAVAILABLE', '当前 DSH 没有可用的系统目录选择器。请使用「手动输入」填写保存文件夹的绝对路径。', 503)
  }
  let capability
  try { capability = picker.capability() } catch (error) {
    throw new KgmaError('DIRECTORY_PICKER_FAILED', '无法取得目录选择器：' + (error && error.message ? error.message : '未知错误'), 500)
  }
  if (!capability || capability.kind !== 'native') {
    throw new KgmaError('DIRECTORY_PICKER_BROWSE', '当前连接使用应用内目录选择器，插件还不能直接打开它。请使用「手动输入」填写保存文件夹的绝对路径。', 501)
  }
  try {
    return await capability.pick(signal)
  } catch (error) {
    if (error && (error.name === 'AbortError' || error.code === 'ABORT_ERR')) throw error
    throw new KgmaError('DIRECTORY_PICKER_FAILED', '无法打开系统文件夹选择窗口：' + (error && error.message ? error.message : '未知错误'), 500)
  }
}

/** Host request handler for reading, choosing, setting, or clearing the save destination. */
export function createSaveLocationHandler(ctx) {
  return async function handleSaveLocation(request) {
    try {
      if (request.method === 'GET') {
        return jsonResponse(200, { ok: true, ...(await readSaveLocation()) })
      }
      if (request.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'GET, POST' } })
      let body
      try { body = await request.json() } catch {
        throw new KgmaError('INVALID_JSON', '请求体不是有效的 JSON。', 400)
      }
      const action = body && body.action
      if (action === 'choose') {
        const chosen = await chooseSaveDirectory(ctx, request.signal)
        if (chosen === null) return jsonResponse(200, { ok: true, cancelled: true, ...(await readSaveLocation()) })
        return jsonResponse(200, { ok: true, cancelled: false, ...(await setSaveLocation(chosen)) })
      }
      if (action === 'set') {
        return jsonResponse(200, { ok: true, ...(await setSaveLocation(body.directory)) })
      }
      if (action === 'clear') {
        return jsonResponse(200, { ok: true, ...(await clearSaveLocation()) })
      }
      throw new KgmaError('INVALID_ACTION', '未知的保存位置操作。', 400)
    } catch (error) {
      return errorResponse(error, '保存位置操作失败：')
    }
  }
}

/** Create the Host request handler that backs the drag-and-drop UI. */
export function createConvertHandler(ctx) {
  return async function handleConvert(request) {
    if (request.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'POST' } })
    const url = new URL(request.url)
    const rawName = url.searchParams.get('name') || 'audio.kgma'
    const sessionId = url.searchParams.get('sessionId') || null
    try {
      const declared = Number(request.headers.get('content-length') || 0)
      const limit = maxUploadBytes()
      if (declared > limit) {
        throw new KgmaError('FILE_TOO_LARGE', '文件超过插件允许的大小（' + Math.round(limit / 1024 / 1024) + ' MiB）。', 413)
      }
      if (!isKgmaFileName(rawName)) {
        throw new KgmaError('UNSUPPORTED_EXTENSION', '请拖入 .kgma、.kgm 或 .kgg 酷狗加密音频。', 400)
      }
      const body = await readBodyLimited(request.body, limit)
      if (body.length === 0) throw new KgmaError('EMPTY_FILE', '收到的文件是空的。', 400)
      const result = await convertKugouToMp3(body, { name: rawName, signal: request.signal })
      const saved = await saveConvertedFile(ctx, sessionId, result)
      const meta = {
        ok: true,
        fileName: result.fileName,
        size: result.size,
        sourceFormat: result.sourceFormat,
        sourceVersion: result.sourceVersion,
        transcoded: result.transcoded,
        savedPath: saved.path,
        saveMode: saved.mode,
      }
      const safeName = result.fileName.replace(/[\r\n"]/g, '_')
      return new Response(result.mp3, {
        status: 200,
        headers: {
          'content-type': 'audio/mpeg',
          'content-length': String(result.mp3.length),
          'content-disposition': 'attachment; filename="converted.mp3"; filename*=UTF-8\'\'' + encodeURIComponent(result.fileName),
          'cache-control': 'no-store',
          'x-kgma-meta': encodeURIComponent(JSON.stringify(meta)),
          'x-kgma-file-name': encodeURIComponent(safeName),
        },
      })
    } catch (error) {
      if (!(error instanceof KgmaError) && error?.name !== 'AbortError') {
        console.warn('[kgma-to-mp3] conversion request failed:', error)
      }
      return errorResponse(error)
    }
  }
}

function resolveInputPath(raw) {
  let p = String(raw || '').trim()
  if (p.length >= 2 && ((p.startsWith('"') && p.endsWith('"')) || (p.startsWith("'") && p.endsWith("'")))) p = p.slice(1, -1)
  if (p.startsWith('~/') || p.startsWith('~\\')) p = path.join(os.homedir(), p.slice(2))
  return path.resolve(p)
}

async function exists(p) {
  try { await fsp.access(p); return true } catch { return false }
}

/** Register the route and the path-based tool on the Host. */
export function apply(ctx) {
  const handleConvert = createConvertHandler(ctx)
  ctx.effect(() => ctx.connection.fetch.register({
    path: ROUTE,
    methods: ['POST'],
    requestBody: 'streaming',
    fetch: handleConvert,
  }), 'kgma-to-mp3: authenticated convert route')

  const handleSaveLocation = createSaveLocationHandler(ctx)
  ctx.effect(() => ctx.connection.fetch.register({
    path: SAVE_LOCATION_ROUTE,
    methods: ['GET', 'POST'],
    requestBody: 'buffered',
    fetch: handleSaveLocation,
  }), 'kgma-to-mp3: authenticated save location route')

  const outputSchema = {
    type: 'object',
    additionalProperties: false,
    properties: {
      ok: { type: 'boolean', required: true },
      source_format: { type: 'string', required: true },
      source_version: { type: 'number', required: true },
      transcoded: { type: 'boolean', required: true },
      input_path: { type: 'string', required: true },
      output_path: { type: 'string', required: true },
      size: { type: 'number', required: true },
      message: { type: 'string', required: true },
    },
  }

  const tool = defineTool({
    name: 'kgma_to_mp3',
    description: '把本地酷狗加密音频（.kgma/.kgm/.kgg）离线转换为 MP3。' +
      '当用户给出这类文件的本地路径或要求把酷狗加密歌曲转成 MP3 时调用。' + '省略 output_path 时会优先使用插件里设置的保存位置；否则输出到输入文件旁边。' +
      '无损源会以 320 kbps CBR 最高质量转码；如果解密得到的本来就是 MP3 则原样保留，不重新编码。' +
      'v5/KGG 歌曲需要本机酷狗数据库中的 eKey，插件会自动读取。',
    parameters: {
      input_path: { type: 'string', required: true, description: '输入 KGMA/KGM/KGG 文件的本地路径。可以是相对当前会话工作目录的路径。' },
      output_path: { type: 'string', description: '可选：输出 MP3 的本地路径。省略时：若设置了保存位置，写到该位置的同名 .mp3；否则写到输入文件旁边。' },
      overwrite: { type: 'boolean', description: '输出文件已存在时是否覆盖，默认 false。' },
    },
    output: {
      schema: outputSchema,
      render: (_args, value) => [{ type: 'text', text: value.message }],
    },
    async execute(args, exec) {
      const inputPath = resolveInputPath(args.input_path)
      let inputStat
      try { inputStat = await fsp.stat(inputPath) } catch {
        throw new Error('找不到输入文件：' + inputPath)
      }
      if (!inputStat.isFile()) throw new Error('输入路径不是文件：' + inputPath)

      const data = await fsp.readFile(inputPath)
      if (data.length > maxUploadBytes()) throw new Error('输入文件超过插件大小上限。')
      if (!isKgmaFileName(inputPath)) {
        throw new Error('输入文件扩展名不是 .kgma、.kgm 或 .kgg：' + path.basename(inputPath))
      }

      const result = await convertKugouToMp3(data, { name: path.basename(inputPath), signal: exec.signal })
      let target
      if (args.output_path) {
        target = path.resolve(String(args.output_path))
      } else {
        const location = await readSaveLocation()
        if (location.saveDirectory) {
          if (!location.available) {
            throw new KgmaError('SAVE_LOCATION_UNAVAILABLE', '已选择的保存位置不可用：' + location.saveDirectory + '。请点击「选择位置」重新选择。', 400)
          }
          const name = mp3FileName(path.basename(inputPath))
          if (args.overwrite) {
            target = path.join(location.saveDirectory, name)
          } else {
            target = await nextAvailableMp3Path(location.saveDirectory, name)
          }
        } else {
          target = siblingMp3Path(inputPath, path)
        }
      }
      if (path.resolve(target).toLowerCase() === path.resolve(inputPath).toLowerCase()) {
        throw new Error('输出路径不能与输入文件相同。')
      }
      if ((await exists(target)) && !args.overwrite) {
        throw new Error('目标文件已存在：' + target + '。传入 overwrite: true 可覆盖，或指定其他 output_path。')
      }
      await fsp.mkdir(path.dirname(target), { recursive: true })
      await fsp.writeFile(target, result.mp3)
      const sizeMb = (result.size / 1024 / 1024).toFixed(2)
      const sourceText = result.sourceFormat.toUpperCase() + (result.transcoded ? ' → MP3 320 kbps' : '（原本就是 MP3，未重新编码）')
      return {
        ok: true,
        source_format: result.sourceFormat.toUpperCase(),
        source_version: result.sourceVersion,
        transcoded: result.transcoded,
        input_path: inputPath,
        output_path: target,
        size: result.size,
        message: '已生成 MP3：' + target + '（' + sourceText + '，' + sizeMb + ' MB）',
      }
    },
  })

  ctx.effect(() => ctx.tools.register(tool), 'kgma-to-mp3: agent tool')
}

