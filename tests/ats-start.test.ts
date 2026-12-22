import { test } from 'node:test'
import assert from 'node:assert/strict'
import { watchDownloads } from '../src/ats/downloads'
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
