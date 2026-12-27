/** File-name rules shared by the drop UI, the HTTP route and the agent tool. */

export const KGMA_NAME_RE = /\.(?:kgma?|kgg)(?:\.(?:flac|mp3|m4a|ogg|wav|ape|wv|wma|aiff?))?$/i

/** Whether a browser file or path looks like a KuGou encrypted audio file. */
export function isKgmaFileName(name) {
  return KGMA_NAME_RE.test(String(name || ''))
}

/**
 * Make a safe MP3 download name without any directory part.
 * Handles 'song.kgma', 'song.kgm.flac', Windows-forbidden characters and reserved names.
 */
export function mp3FileName(inputName) {
  let name = String(inputName || 'audio').replace(/\\/g, '/').split('/').pop() || ''
  name = name.replace(/[\u0000-\u001f<>:"/\\|?*]/g, '_').replace(/[. ]+$/g, '').trim()
  name = name.replace(KGMA_NAME_RE, '').replace(/^[.\s]+|[.\s]+$/g, '').trim() || 'audio'
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(name)) name = '_' + name
  if (name.length > 160) name = name.slice(0, 160).trim() || 'audio'
  return name + '.mp3'
}

/** Default MP3 path for the path-based agent tool (beside the source file). */
export function siblingMp3Path(inputPath, pathModule) {
  var p = pathModule
  var dir = p.dirname(inputPath)
  return p.join(dir, mp3FileName(p.basename(inputPath)))
}
