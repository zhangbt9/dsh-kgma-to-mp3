import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { registerHooks } from 'node:module'

const stubUrl = new URL('./define-tool-stub.mjs', import.meta.url).href
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === '@deepseek-ai/dsh-tools') return { url: stubUrl, shortCircuit: true }
    return nextResolve(specifier, context)
  },
})
const host = await import('../index.js')
assert.equal(host.name, 'kgma-to-mp3')
assert.equal(typeof host.apply, 'function')

let registeredRoute, registeredTool
const fakeCtx = {
  get() { return undefined },
  effect(fn) { const dispose = fn(); assert.equal(typeof dispose, 'function'); return dispose },
  connection: { fetch: { register(route) { registeredRoute = route; return () => {} } } },
  tools: { register(tool) { registeredTool = tool; return () => {} } },
}
host.apply(fakeCtx)
assert.equal(registeredRoute.path, '/api/kgma-to-mp3/convert')
assert.deepEqual(registeredRoute.methods, ['POST'])
assert.equal(registeredRoute.requestBody, 'streaming')
assert.equal(registeredTool.name, 'kgma_to_mp3')
console.log('apply() registered route + tool')

const handle = host.createConvertHandler(fakeCtx)
{
  const req = new Request('http://localhost/api/kgma-to-mp3/convert?name=x.kgma', { method: 'POST', body: Buffer.from('not encrypted') })
  const res = await handle(req)
  assert.equal(res.status, 400)
  const body = await res.json()
  assert.equal(body.ok, false)
  assert.equal(body.error.code, 'NOT_KGMA')
  console.log('invalid magic ->', res.status, body.error.code)
}
{
  const req = new Request('http://localhost/api/kgma-to-mp3/convert?name=x.txt', { method: 'POST', body: Buffer.from('x') })
  const res = await handle(req)
  assert.equal(res.status, 400)
  assert.equal((await res.json()).error.code, 'UNSUPPORTED_EXTENSION')
  console.log('wrong extension rejected')
}
{
  const samplePath = process.env.KGMA_TEST_FILE
  if (!samplePath) {
    console.log('KGMA_TEST_FILE not set; skipped real conversion handler test')
  } else {
    const bytes = fs.readFileSync(samplePath)
    const sampleName = path.basename(samplePath)
    const req = new Request('http://localhost/api/kgma-to-mp3/convert?name=' + encodeURIComponent(sampleName), { method: 'POST', body: bytes, headers: { 'content-length': String(bytes.length) } })
    const t = Date.now()
    const res = await handle(req)
    console.log('convert status', res.status, 'ms', Date.now() - t)
    assert.equal(res.status, 200)
    assert.equal(res.headers.get('content-type'), 'audio/mpeg')
    const meta = JSON.parse(decodeURIComponent(res.headers.get('x-kgma-meta')))
    console.log('meta', meta)
    assert.match(meta.fileName, /\.mp3$/)
    assert.equal(meta.sourceFormat, 'flac')
    assert.equal(meta.transcoded, true)
    const out = Buffer.from(await res.arrayBuffer())
    assert.equal(out.length, meta.size)
    assert.equal(out.subarray(0, 3).toString(), 'ID3')
    console.log('handler output magic/size OK:', out.length)
  }
}
console.log('ALL HANDLER CHECKS PASSED')
