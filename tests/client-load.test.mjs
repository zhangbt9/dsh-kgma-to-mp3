import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'

let loaded
const fakeWindow = { __ModuleLoader__: { load(entry) { loaded = entry } } }
const fakeReact = {
  Fragment: 'Fragment', createElement(type, props, ...children) { return { type, props, children } },
  useCallback(fn) { return fn }, useEffect() {}, useRef(v) { return { current: v } },
  useState(v) { return [v, () => {}] },
}
vm.runInNewContext(fs.readFileSync(new URL('../client.js', import.meta.url), 'utf8'), { window: fakeWindow, document: {}, URL, WeakSet, console })
assert.equal(loaded.id, 'dsh-kgma-to-mp3')
const plugin = loaded.factory((name) => { assert.equal(name, 'react'); return fakeReact })
assert.equal(JSON.stringify(plugin.inject), JSON.stringify(['slots']))
let key, options, component
plugin.apply({ slots: { inject(k, cb) { key = k; cb() }, register(o, c) { options = o; component = c } } })
assert.equal(key, 'conversation.composer.dock')
assert.equal(options.id, 'kgma-to-mp3')
assert.equal(typeof component, 'function')
const tree = component({ sessionId: 'test-session' })
assert.equal(JSON.stringify(tree).includes('保存位置'), true)
console.log('client module id, slot injection, registration, save-location UI render OK', options)
