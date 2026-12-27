/** One operation used by both the drag-drop route and the agent tool. */
import { decryptKugou } from './decrypt.js'
import { transcodeToMp3 } from './ffmpeg.js'
import { mp3FileName } from './naming.js'
import { KgmaError } from './errors.js'

export { KgmaError } from './errors.js'

/**
 * Decrypt a KuGou file and turn it into a browser-downloadable MP3.
 * A decrypted MP3 is returned untouched instead of lossy re-encoding.
 * @param {Buffer|Uint8Array} input encrypted file bytes
 * @param {{name?: string, signal?: AbortSignal}} [options]
 * @returns {Promise<{mp3: Buffer, fileName: string, sourceFormat: string, sourceVersion: number, transcoded: boolean, size: number}>}
 */
export async function convertKugouToMp3(input, options = {}) {
  const signal = options.signal
  if (signal?.aborted) throw new DOMException('转换已取消', 'AbortError')
  const decoded = await decryptKugou(input)
  if (signal?.aborted) throw new DOMException('转换已取消', 'AbortError')
  let mp3
  let transcoded
  if (decoded.sourceFormat === 'mp3') {
    mp3 = decoded.audio
    transcoded = false
  } else {
    mp3 = await transcodeToMp3(decoded.audio, decoded.sourceFormat, { signal })
    transcoded = true
  }
  if (signal?.aborted) throw new DOMException('转换已取消', 'AbortError')
  const fileName = mp3FileName(options.name || 'audio.kgma')
  return {
    mp3,
    fileName,
    sourceFormat: decoded.sourceFormat,
    sourceVersion: decoded.version,
    transcoded,
    size: mp3.length,
  }
}

export async function convertKugouFile(inputPath, options = {}) {
  const fsp = await import('node:fs/promises')
  const data = await fsp.readFile(inputPath)
  return convertKugouToMp3(data, { name: options.name || inputPath, signal: options.signal })
}

export { KgmaError as ConversionError }
