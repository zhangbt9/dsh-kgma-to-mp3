/** Decrypt KuGou KGM/KGMA/KGG files in memory with Unlock Music's WASM decipher. */
import { KuGou, KuGouHeader, ready } from './umc/loader.mjs'
import { lookupEkey } from './kugou-keydb.js'
import { KgmaError } from './errors.js'

export const KGM_MAGIC = Buffer.from('7cd532eb86027f4ba8afa68e0fff9914', 'hex')

/**
 * Identify the container of decrypted audio from its first bytes.
 * @param {Uint8Array} data
 * @returns {string|null} short format id suitable for a temporary file extension
 */
export function sniffAudioFormat(data) {
  if (!data || data.length < 4) return null
  const ascii = (start, end) => Buffer.from(data.subarray(start, end)).toString('latin1')
  if (ascii(0, 4) === 'fLaC') return 'flac'
  if (ascii(0, 3) === 'ID3') return 'mp3'
  if (data[0] === 0xff && (data[1] & 0xe0) === 0xe0) return 'mp3'
  if (ascii(0, 4) === 'OggS') return 'ogg'
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WAVE') return 'wav'
  if (data.length >= 12 && ascii(4, 8) === 'ftyp') return 'm4a'
  if (ascii(0, 4) === 'MAC ') return 'ape'
  if (ascii(0, 4) === 'wvpk') return 'wv'
  if (data.length >= 4 && data[0] === 0x30 && data[1] === 0x26 && data[2] === 0xb2 && data[3] === 0x75) return 'wma'
  if (ascii(0, 4) === 'FORM' && (ascii(8, 12) === 'AIFF' || ascii(8, 12) === 'AIFC')) return 'aiff'
  if (ascii(0, 4) === 'caff') return 'caf'
  return null
}

const V5_MISSING_KEY_MESSAGE =
  '这首歌使用新版 KGMA/KGG v5 加密，但本机没有找到可用的 eKey。' +
  '请确认本机装有酷狗客户端并且能读取 KGMusicV3.db；然后在酷狗中播放一次这首歌或重新下载，让酷狗写入密钥后重试。'

const V5_BAD_RESULT_MESSAGE =
  '新版 KGMA/KGG v5 解密失败：本机酷狗数据库里的 eKey 可能已过期。' +
  '请在酷狗客户端重新播放这首歌后再试。'

function ensureInput(input) {
  if (Buffer.isBuffer(input)) return input
  if (input instanceof Uint8Array) return Buffer.from(input.buffer, input.byteOffset, input.byteLength)
  throw new KgmaError('BAD_INPUT', '没有收到可读取的文件数据。', 400)
}

/**
 * Decrypt one KuGou encrypted audio file in memory.
 * Header versions 3/4 use the WASM header decipher; version 5 resolves its
 * eKey from the local KuGou database and uses the same WASM implementation.
 * @param {Buffer|Uint8Array} input encrypted file bytes
 * @returns {Promise<{audio: Buffer, sourceFormat: string, version: number, decoder: string}>}
 */
export async function decryptKugou(input) {
  const buf = ensureInput(input)
  if (buf.length < 0x400) {
    throw new KgmaError('NOT_KGMA', '文件太小，不是有效的酷狗加密音频。', 400)
  }
  if (!buf.subarray(0, 16).equals(KGM_MAGIC)) {
    throw new KgmaError('NOT_KGMA', '这不是酷狗 KGMA/KGM 加密音频（文件头不匹配）。', 400)
  }

  try {
    await ready
  } catch (error) {
    throw new KgmaError('DECODER_UNAVAILABLE', '内置酷狗解密模块加载失败，请重新安装插件。', 500)
  }

  const prefix = buf.subarray(0, 0x400)
  let header
  try {
    header = new KuGouHeader(prefix)
  } catch (error) {
    throw new KgmaError('DECRYPT_FAILED', '无法解析酷狗文件头，文件可能已损坏或使用了未知的新版本。', 422)
  }

  const version = header.version
  const offset = header.offsetToData
  if (!Number.isInteger(offset) || offset < 0x400 || offset >= buf.length) {
    throw new KgmaError('DECRYPT_FAILED', '酷狗文件头中的音频偏移无效，文件可能已损坏。', 422)
  }

  let cipher
  if (version === 5) {
    const key = await lookupEkey(header.audioHash)
    if (!key) throw new KgmaError('KGMA_KEY_MISSING', V5_MISSING_KEY_MESSAGE, 422)
    try {
      cipher = KuGou.fromHeaderV5(header, key)
    } catch (error) {
      throw new KgmaError('DECRYPT_FAILED', V5_BAD_RESULT_MESSAGE, 422)
    }
  } else {
    try {
      cipher = KuGou.from_header(prefix)
    } catch (error) {
      throw new KgmaError(
        'UNSUPPORTED_VERSION',
        '暂不支持这个酷狗加密版本（v' + String(version) + '）。请更新插件或先把该歌曲重新下载为 KGMA 后重试。',
        422,
      )
    }
  }

  const audio = Buffer.from(buf.subarray(offset))
  try {
    cipher.decrypt(audio, 0)
  } catch (error) {
    throw new KgmaError('DECRYPT_FAILED', version === 5 ? V5_BAD_RESULT_MESSAGE : '解密失败，文件可能已损坏。', 422)
  }

  const sourceFormat = sniffAudioFormat(audio)
  if (sourceFormat === null) {
    throw new KgmaError(
      'DECRYPT_FAILED',
      version === 5 ? V5_BAD_RESULT_MESSAGE : '解密完成，但结果不是可识别的音频。文件可能已损坏或使用了新的加密版本。',
      422,
    )
  }

  return { audio, sourceFormat, version, decoder: 'umc-wasm' }
}
