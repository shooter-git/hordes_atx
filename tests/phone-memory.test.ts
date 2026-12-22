import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
// @ts-expect-error: three ships this parser without types
import { read } from 'three/addons/libs/ktx-parse.module.js'
import { dropTopLevel } from '../src/device'
import { device, explain, lastRun, lostGraphics, plainError, startLean, Trace } from '../src/trace'

test("a phone's infected sheets lose their largest level and nothing else", () => {
  const file = readFileSync('public/models/infected/tee-color.ktx2')
  const bytes = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer
  const whole = read(new Uint8Array(bytes)),
    less = read(new Uint8Array(dropTopLevel(bytes)))
  assert.deepEqual([whole.pixelWidth, whole.levelCount], [2048, 12])
  assert.deepEqual([less.pixelWidth, less.pixelHeight, less.levelCount], [1024, 1024, 11])
  assert.deepEqual(
    less.levels.map((l: { levelData: Uint8Array }) => l.levelData),
    whole.levels.slice(1).map((l: { levelData: Uint8Array }) => l.levelData)
  )
  assert.deepEqual(less.globalData!.imageDescs, whole.globalData!.imageDescs.slice(1))
  assert.deepEqual(less.globalData!.endpointsData, whole.globalData!.endpointsData)
  assert.deepEqual(less.globalData!.tablesData, whole.globalData!.tablesData)
  // A picture that isn't one of these is left alone.
  const plain = new ArrayBuffer(200)
  assert.equal(dropTopLevel(plain), plain)
})

test('a run the browser cut short starts the next one light, until a new build', () => {
  const kept = new Map<string, string>()
  const shelf = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) }
  assert.equal(lastRun(shelf), undefined)
  assert.equal(startLean(undefined, 'a'), false)
  const trace = new Trace(shelf, 'a', false)
  trace.write({ stage: 'play', quality: 'Low', graphics: 210 })
  const cut = lastRun(shelf)!
  assert.ok(startLean(cut, 'a') && startLean(cut, 'b'))
  assert.match(explain(cut), /^The last run stopped after 0 s of play \(va, Low, 210 MB of graphics\)\. /)
  // The light run that follows ends well: this build stays light, the next doesn't.
  const light = new Trace(shelf, 'a', true)
  light.write({ stage: 'play' })
  light.write({ clean: true })
  assert.ok(startLean(lastRun(shelf), 'a'))
  assert.ok(!startLean(lastRun(shelf), 'b'))
  // An ordinary clean end changes nothing.
  new Trace(shelf, 'a', false).write({ clean: true })
  assert.ok(!startLean(lastRun(shelf), 'a'))
  // Losing the graphics counts, even when the page was then left in the usual way.
  new Trace(shelf, 'a', false).write({ stage: 'paused', error: lostGraphics, clean: true })
  assert.ok(startLean(lastRun(shelf), 'a'))
  // Inside a host the note says so, and what failed is only its kind.
  new Trace(shelf, 'a', false, true).write({ stage: 'play', quality: 'Low', graphics: 5, error: plainError(new TypeError('Ann at https://x.test/a'), true) })
  assert.match(explain(lastRun(shelf)!), /\(va, in All the Spaces, Low, 5 MB of graphics, TypeError\)/)
  assert.equal(plainError(new Error('no https://x.test/a.js'), false), 'no a file')
  // No storage, no trace, no failure.
  const broken = { getItem: () => { throw Error() }, setItem: () => { throw Error() } }
  assert.equal(lastRun(broken), undefined)
  new Trace(broken, 'a', false).write({ stage: 'play' })
  const real = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: () => { throw Error('refused') } })
  try {
    assert.equal(lastRun(device), undefined)
    new Trace(device, 'a', false, true).write({ stage: 'play' })
  } finally {
    if (real) Object.defineProperty(globalThis, 'localStorage', real)
    else delete (globalThis as { localStorage?: Storage }).localStorage
  }
})
