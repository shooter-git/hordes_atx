import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
// @ts-expect-error: three ships this parser without types
import { read } from 'three/addons/libs/ktx-parse.module.js'
import { dropTopLevel } from '../src/device'
import { device, distantShelf, explain, lastRun, lostGraphics, plainError, startLean, Trace } from '../src/trace'

test("a phone's infected sheets lose their largest level and nothing else", () => {
  const file = readFileSync('public/models/infected/tee-color.ktx2')
  const bytes = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer
  const whole = read(new Uint8Array(bytes)),
    less = read(new Uint8Array(dropTopLevel(bytes.slice(0))))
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
  // Played with friends, how that went is told as well, and no more of it once they have left.
  trace.write({ line: 'friend, 0.41 s behind, 4.2 snapshots/s, host 31 pictures/s, 28 pictures/s here' })
  assert.match(explain(lastRun(shelf)!), /graphics\)\. With friends: friend, 0\.41 s behind, 4\.2 snapshots\/s, host 31 pictures\/s, 28 pictures\/s here\. This one is/)
  trace.write({ line: undefined })
  assert.doesNotMatch(explain(lastRun(shelf)!), /friends/)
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

test("inside a host the note goes to the player's saved data, seldom, and ends clean on leaving", async () => {
  const sent: string[] = []
  let refuse = true
  const send = async (value: string) => {
    sent.push(value)
    if (refuse) throw Error('too many saves')
  }
  const shelf = distantShelf(null, send, 40)
  const trace = new Trace(shelf, '12', false, true)
  trace.write({ stage: 'opening' })
  trace.write({ stage: 'building the city' })
  trace.write({ stage: 'play' })
  // Time alone writes nothing until ten seconds have passed.
  for (let i = 0; i < 20; i++) trace.beat({ graphics: i })
  refuse = false
  await new Promise((resolve) => setTimeout(resolve, 120))
  const stages = sent.map((v) => (JSON.parse(v) as { stage: string }).stage)
  assert.deepEqual(stages, ['opening', 'play'])
  assert.equal(lastRun(distantShelf(sent.at(-1)!, send))!.hosted, true)
  assert.ok(startLean(lastRun(shelf), '12'))
  // Putting the page away doesn't wait its turn, and is said once.
  trace.write({ clean: true })
  trace.write({ clean: true })
  assert.equal(sent.length, 3)
  await shelf.leave()
  await new Promise((resolve) => setTimeout(resolve, 60))
  assert.equal(sent.length, 3)
  assert.ok(!startLean(lastRun(distantShelf(sent.at(-1)!, send)), '12'))
  // Nothing noted (a computer): leaving saves nothing.
  const quiet = distantShelf(null, send)
  await quiet.leave()
  assert.equal(sent.length, 3)
})
