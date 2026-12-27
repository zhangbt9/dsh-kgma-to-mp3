import assert from 'node:assert/strict'
import { mp3FileName, isKgmaFileName } from '../lib/naming.js'

assert.equal(mp3FileName('歌曲.kgma'), '歌曲.mp3')
assert.equal(mp3FileName('a.kgm.flac'), 'a.mp3')
assert.equal(mp3FileName('x\\y\\z.KGG'), 'z.mp3')
assert.equal(mp3FileName('CON.kgma'), '_CON.mp3')
assert.equal(mp3FileName('  ..kgma'), 'audio.mp3')
assert.equal(isKgmaFileName('a.kgm.flac'), true)
assert.equal(isKgmaFileName('a.mp3'), false)
console.log('naming checks passed')
