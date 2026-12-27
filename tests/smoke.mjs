import fs from 'node:fs'
import { convertKugouToMp3 } from '../lib/convert.js'

const file = process.argv[2]
if (!file) {
  console.error('用法: node tests/smoke.mjs <任意 .kgma / .kgm / .kgg 文件路径>')
  process.exit(1)
}
const started = Date.now()
const out = await convertKugouToMp3(fs.readFileSync(file), { name: file.split(/[\\/]/).pop() })
console.log(JSON.stringify({ file, ms: Date.now() - started, sourceFormat: out.sourceFormat, sourceVersion: out.sourceVersion, transcoded: out.transcoded, fileName: out.fileName, size: out.size, magic: out.mp3.subarray(0, 8).toString('hex') }))
fs.writeFileSync(new URL('./smoke-output.mp3', import.meta.url), out.mp3)
