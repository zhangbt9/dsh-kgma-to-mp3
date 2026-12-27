/** Locate FFmpeg and turn decrypted audio into a maximum-quality MP3. */
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { gunzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { KgmaError } from './errors.js'

const execFileAsync = promisify(execFile)
const HERE = path.dirname(fileURLToPath(import.meta.url))
export const BUNDLED_FFMPEG = path.join(HERE, '..', 'bin', 'ffmpeg-win32-x64.exe')
export const BUNDLED_FFMPEG_GZ = path.join(HERE, '..', 'bin', 'ffmpeg-win32-x64.exe.gz')
export const BUNDLED_FFMPEG_SHA256 = '3256173f3f8bffd7df12227c68adf68025edb1832273a9530688a7bb1ed8edec'
export const BUNDLED_FFMPEG_SIZE = 105423872

let bundledFfmpegPromise = null

async function extractBundledFfmpeg() {
  const workRoot = process.env.DSH_KGMA_TMPDIR || path.join(HERE, '..', '.work')
  const binDir = path.join(workRoot, 'bin')
  const dest = path.join(binDir, 'ffmpeg-win32-x64.exe')
  try {
    const st = await fsp.stat(dest)
    if (st.isFile() && st.size === BUNDLED_FFMPEG_SIZE) return dest
  } catch {}
  await fsp.mkdir(binDir, { recursive: true })
  const unpacked = gunzipSync(await fsp.readFile(BUNDLED_FFMPEG_GZ))
  if (unpacked.length !== BUNDLED_FFMPEG_SIZE || createHash('sha256').update(unpacked).digest('hex') !== BUNDLED_FFMPEG_SHA256) {
    throw new Error('内置 FFmpeg 压缩包校验失败。')
  }
  const temporary = dest + '.' + process.pid + '.tmp'
  await fsp.writeFile(temporary, unpacked)
  try { await fsp.chmod(temporary, 0o755) } catch {}
  try { await fsp.rm(dest, { force: true }) } catch {}
  await fsp.rename(temporary, dest)
  return dest
}

function ensureBundledFfmpeg() {
  if (bundledFfmpegPromise === null) {
    bundledFfmpegPromise = extractBundledFfmpeg().catch((error) => {
      bundledFfmpegPromise = null
      throw new KgmaError('FFMPEG_MISSING', '内置 MP3 编码器解压失败：' + (error && error.message ? error.message : String(error)), 500)
    })
  }
  return bundledFfmpegPromise
}

/** Resolve the encoder: explicit override, bundled Windows x64 gzip, then PATH. */
export async function resolveFfmpeg() {
  const override = process.env.DSH_KGMA_FFMPEG || process.env.KGMA_MP3_FFMPEG
  if (override) return override
  if (process.platform === 'win32' && process.arch === 'x64') {
    if (fs.existsSync(BUNDLED_FFMPEG)) return BUNDLED_FFMPEG
    if (fs.existsSync(BUNDLED_FFMPEG_GZ)) return ensureBundledFfmpeg()
  }
  return 'ffmpeg'
}

const STDERR_LIMIT = 16 * 1024 * 1024


async function makeWorkDir() {
  const chosen = process.env.DSH_KGMA_TMPDIR || path.join(HERE, '..', '.work')
  try {
    await fsp.mkdir(chosen, { recursive: true })
    return await fsp.mkdtemp(path.join(chosen, 'run-'))
  } catch {
    return await fsp.mkdtemp(path.join(os.tmpdir(), 'dsh-kgma-mp3-'))
  }
}


function shortError(stderr) {
  const lines = String(stderr || '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean)
  const useful = lines.filter((x) => /error|invalid|failed|unable|no such|could not/i.test(x))
  return (useful.length ? useful : lines).slice(-3).join(' | ').slice(0, 500)
}

/**
 * Encode decrypted non-MP3 audio to MP3 with libmp3lame at 320 kbps CBR.
 * Original tags and embedded front cover are carried over when present.
 * @param {Buffer} audio decoded source audio
 * @param {string} sourceFormat short format id from sniffAudioFormat
 * @param {{signal?: AbortSignal}} [options]
 * @returns {Promise<Buffer>}
 */
export async function transcodeToMp3(audio, sourceFormat, options = {}) {
  if (!audio || audio.length < 4) throw new KgmaError('EMPTY_AUDIO', '解密后的音频为空。', 422)
  const tmpDir = await makeWorkDir()
  const ext = String(sourceFormat || 'bin').replace(/[^a-z0-9]/gi, '') || 'bin'
  const inputPath = path.join(tmpDir, 'source.' + ext)
  const outputPath = path.join(tmpDir, 'output.mp3')
  try {
    await fsp.writeFile(inputPath, audio)
    const args = [
      '-hide_banner', '-nostdin', '-nostats', '-loglevel', 'error', '-y',
      '-i', inputPath,
      '-map', '0:a:0', '-map', '0:v:0?', '-map_metadata', '0',
      '-c:a', 'libmp3lame', '-b:a', '320k', '-compression_level:a', '0',
      '-ar', '44100', '-ac', '2',
      '-c:v', 'copy', '-disposition:v:0', 'attached_pic',
      '-id3v2_version', '3', '-write_id3v1', '0', '-write_xing', '1',
      '-f', 'mp3', outputPath,
    ]
    let stderr = ''
    try {
      const result = await execFileAsync(await resolveFfmpeg(), args, {
        encoding: 'utf8', maxBuffer: STDERR_LIMIT, windowsHide: true,
        ...(options.signal ? { signal: options.signal } : {}),
      })
      stderr = result.stderr || ''
    } catch (error) {
      if (error instanceof KgmaError) throw error
      if (error && (error.name === 'AbortError' || options.signal?.aborted)) throw error
      if (error && error.code === 'ENOENT') {
        throw new KgmaError('FFMPEG_MISSING', '找不到 MP3 编码器 FFmpeg。Windows x64 插件自带编码器，请重新安装插件；其他系统请先安装 FFmpeg。', 500)
      }
      const detail = shortError(error?.stderr || error?.message)
      throw new KgmaError('FFMPEG_FAILED', '把解密后的 ' + String(sourceFormat).toUpperCase() + ' 音频转成 MP3 时失败。' + (detail ? '（' + detail + '）' : ''), 422)
    }
    let mp3
    try { mp3 = await fsp.readFile(outputPath) } catch {
      throw new KgmaError('FFMPEG_FAILED', 'MP3 编码器没有生成输出文件。', 422)
    }
    if (mp3.length < 128 || !(mp3[0] === 0x49 && mp3[1] === 0x44 && mp3[2] === 0x33 || mp3[0] === 0xff && (mp3[1] & 0xe0) === 0xe0)) {
      throw new KgmaError('FFMPEG_FAILED', 'MP3 编码器输出的文件无效。', 422)
    }
    return mp3
  } finally {
    await fsp.rm(tmpDir, { recursive: true, force: true }).catch(() => {})
  }
}
