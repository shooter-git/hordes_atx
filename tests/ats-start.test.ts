import { test } from 'node:test'
import assert from 'node:assert/strict'
import { watchDownloads } from '../src/ats/downloads'
import { Pending } from '../src/ats/pending'
import { slices } from '../src/slices'

test('Building in slices keeps its pace when a background tab slows timers to one a second', async () => {
  const real = globalThis.setTimeout,
    page = globalThis as { document?: { hidden: boolean } }
  page.document = { hidden: true }
  // What a hidden tab does to timers.
  globalThis.setTimeout = ((f: () => void) => real(f, 1000)) as unknown as typeof setTimeout
  try {
    let steps = 0,
      turns = 0,
      reports = 0
    let others = 0
    const other = setInterval(() => others++, 1)
    function* work() {
      for (let i = 0; i < 60; i++) {
        const end = performance.now() + 3
        while (performance.now() < end);
        steps++
        yield
      }
    }
    const start = performance.now()
    await slices(work(), 5, () => {
      turns++
      reports++
    })
    clearInterval(other)
    assert.equal(steps, 60)
    assert.ok(turns > 15 && reports === turns, 'turns ' + turns)
    assert.ok(others > 0, 'nothing else got a turn')
    assert.ok(performance.now() - start < 2000, 'took ' + (performance.now() - start))
  } finally {
    globalThis.setTimeout = real
    delete page.document
  }
})

test('A download that stalls is reported once, and a finished or hidden page never is', async () => {
  const page = globalThis as { document?: { hidden: boolean } },
    wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
  page.document = { hidden: false }
  try {
    let count = 0
    watchDownloads(() => count++, 60)
    await wait(200)
    assert.equal(count, 1)
    watchDownloads(() => count++, 60)()
    await wait(120)
    assert.equal(count, 1)
    page.document.hidden = true
    const stop = watchDownloads(() => count++, 60)
    await wait(120)
    stop()
    assert.equal(count, 1)
  } finally {
    delete page.document
  }
})

test('A page too busy to see its files arrive is not told that a download stalled', async () => {
  const page = globalThis as { document?: { hidden: boolean } },
    wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
  page.document = { hidden: false }
  try {
    let count = 0
    const stop = watchDownloads(() => count++, 600)
    await wait(60)
    // One long step of building, far past the time a download may be silent.
    const end = performance.now() + 1000
    while (performance.now() < end);
    await wait(60)
    assert.equal(count, 0)
    // A download that has truly stalled still comes up.
    await wait(900)
    stop()
    assert.equal(count, 1)
  } finally {
    delete page.document
  }
})

test('Steps wait for what is still being drawn, with the page answering meanwhile', async () => {
  // A card that is done with a fence 40 ms after it is asked.
  let ready = Infinity,
    left = 0,
    lost = false
  const gl = {
    SYNC_GPU_COMMANDS_COMPLETE: 1,
    SYNC_STATUS: 2,
    SIGNALED: 3,
    fenceSync: () => (left++, (ready = performance.now() + 40), {}),
    flush: () => {},
    deleteSync: (sync: object | null) => void (sync && left--),
    getSyncParameter: () => (performance.now() >= ready ? 3 : 0),
    isContextLost: () => lost,
  }
  const page = globalThis as { document?: { hidden: boolean } }
  page.document = { hidden: false }
  const queue = new Pending(gl as unknown as WebGL2RenderingContext)
  assert.equal(queue.busy, false)
  let others = 0,
    steps = 0
  const other = setInterval(() => others++, 5)
  function* work() {
    for (let i = 0; i < 4; i++) {
      const end = performance.now() + 3
      while (performance.now() < end);
      steps++
      yield
    }
  }
  const start = performance.now()
  await slices(work(), 1, () => {
    assert.equal(queue.busy, false, 'sent more while it was still drawing')
    return queue.done()
  })
  clearInterval(other)
  assert.equal(steps, 4)
  assert.ok(performance.now() - start > 110, 'did not wait')
  assert.ok(others > 8, 'the page was held up')
  assert.equal(left, 0, 'a fence was left behind')
  // A card that is gone never answers: nobody waits for it.
  queue.mark()
  assert.equal(queue.busy, true)
  lost = true
  assert.equal(queue.busy, false)
  // In a background tab, where timers go off once a second, it doesn't use them.
  lost = false
  page.document.hidden = true
  const real = globalThis.setTimeout,
    since = performance.now()
  globalThis.setTimeout = ((f: () => void) => real(f, 1000)) as unknown as typeof setTimeout
  try {
    await queue.done()
  } finally {
    globalThis.setTimeout = real
    delete page.document
  }
  assert.ok(performance.now() - since < 500, 'waited on a slowed timer')
})
