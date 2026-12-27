import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { registerHooks } from 'node:module'

const testRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-kgma-handler-'))
process.env.DSH_KGMA_SETTINGS_FILE = path.join(testRoot, 'settings.json')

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

const registeredRoutes = []
let registeredTool
const fakeCtx = {
  get() { return undefined },
  effect(fn) { const dispose = fn(); assert.equal(typeof dispose, 'function'); return dispose },
  connection: { fetch: { register(route) { registeredRoutes.push(route); return () => {} } } },
  tools: { register(tool) { registeredTool = tool; return () => {} } },
}
host.apply(fakeCtx)
const registeredRoute = registeredRoutes.find((route) => route.path === host.ROUTE)
const saveRoute = registeredRoutes.find((route) => route.path === host.SAVE_LOCATION_ROUTE)
assert.equal(registeredRoute.path, '/api/kgma-to-mp3/convert')
assert.deepEqual(registeredRoute.methods, ['POST'])
assert.equal(registeredRoute.requestBody, 'streaming')
assert.ok(saveRoute, 'save-location route registered')
assert.deepEqual(saveRoute.methods, ['GET', 'POST'])
assert.equal(saveRoute.requestBody, 'buffered')
assert.equal(registeredTool.name, 'kgma_to_mp3')
console.log('apply() registered routes + tool')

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

const chosenDir = path.join(testRoot, 'chosen folder')
fs.mkdirSync(chosenDir, { recursive: true })
const saveCtx = {
  get(name) {
    if (name === 'directoryPicker') return { capability() { return { kind: 'native', pick: async () => chosenDir } } }
    return undefined
  },
}
const saveHandler = host.createSaveLocationHandler(saveCtx)
{
  let res = await saveHandler(new Request('http://localhost/api/kgma-to-mp3/save-location'))
  assert.equal(res.status, 200)
  let body = await res.json()
  assert.equal(body.ok, true)
  assert.equal(body.saveDirectory, null)
  assert.equal(body.available, true)

  res = await saveHandler(new Request('http://localhost/api/kgma-to-mp3/save-location', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'choose' }),
  }))
  assert.equal(res.status, 200)
  body = await res.json()
  assert.equal(body.cancelled, false)
  assert.equal(body.saveDirectory, path.normalize(chosenDir))
  assert.equal(body.available, true)

  const cancelled = host.createSaveLocationHandler({ get: (name) => name === 'directoryPicker' ? { capability: () => ({ kind: 'native', pick: async () => null }) } : undefined })
  res = await cancelled(new Request('http://localhost/api/kgma-to-mp3/save-location', { method: 'POST', body: '{"action":"choose"}' }))
  assert.equal(res.status, 200)
  assert.equal((await res.json()).cancelled, true)

  res = await saveHandler(new Request('http://localhost/api/kgma-to-mp3/save-location', { method: 'POST', body: JSON.stringify({ action: 'set', directory: 'relative/dir' }) }))
  assert.equal(res.status, 400)
  assert.equal((await res.json()).error.code, 'SAVE_LOCATION_INVALID')
  console.log('save location choose/cancel/validate OK')
}
{
  const first = await host.saveConvertedFile(fakeCtx, null, { fileName: '重名.mp3', mp3: Buffer.from('one') })
  const second = await host.saveConvertedFile(fakeCtx, null, { fileName: '重名.mp3', mp3: Buffer.from('two') })
  assert.equal(first.mode, 'custom')
  assert.equal(second.mode, 'custom')
  assert.equal(path.basename(first.path), '重名.mp3')
  assert.equal(path.basename(second.path), '重名 (2).mp3')
  assert.equal(fs.readFileSync(first.path, 'utf8'), 'one')
  assert.equal(fs.readFileSync(second.path, 'utf8'), 'two')
  console.log('custom destination saves without overwriting')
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
    assert.equal(meta.saveMode, 'custom')
    assert.equal(path.dirname(meta.savedPath), path.normalize(chosenDir))
    assert.equal(fs.existsSync(meta.savedPath), true)
    const out = Buffer.from(await res.arrayBuffer())
    assert.equal(out.length, meta.size)
    assert.equal(fs.statSync(meta.savedPath).size, meta.size)
    assert.equal(out.subarray(0, 3).toString(), 'ID3')
    console.log('handler output magic/size OK, saved to chosen folder:', out.length)
  }
}
{
  let res = await saveHandler(new Request('http://localhost/api/kgma-to-mp3/save-location', { method: 'POST', body: '{"action":"clear"}' }))
  assert.equal(res.status, 200)
  assert.equal((await res.json()).saveDirectory, null)
  res = await saveHandler(new Request('http://localhost/api/kgma-to-mp3/save-location'))
  assert.equal((await res.json()).saveDirectory, null)
  console.log('clear restores default destination')
}
fs.rmSync(testRoot, { recursive: true, force: true })
console.log('ALL HANDLER CHECKS PASSED')
