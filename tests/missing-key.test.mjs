import fs from 'node:fs'
import { decryptKugou } from '../lib/decrypt.js'

const src = process.env.KGMA_TEST_KGG
if (!src) {
  console.log('KGMA_TEST_KGG not set; skipped missing-key test')
} else {
  const full = fs.readFileSync(src)
  const header = Buffer.from(full.subarray(0, 1024))
  const scan = header.toString('latin1')
  const m = scan.match(/[0-9a-f]{32}/)
  if (!m) throw new Error('hash not found in header')
  const bad = Buffer.from(full.subarray(0, 2048))
  bad.write('0', header.indexOf(m[0]), 'latin1')
  try {
    await decryptKugou(bad)
    throw new Error('expected missing-key error')
  } catch (e) {
    console.log('code:', e.code, '| message:', e.message)
    if (e.code !== 'KGMA_KEY_MISSING') throw e
  }
}
