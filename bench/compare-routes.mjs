// Only compare traces that rendered the same route under the same settings.
// Keep the first six samples in the logs so loading or resize stalls remain
// visible even though the timing summaries use the following thirty frames.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const [before, after, ...qualities] = process.argv.slice(2)
assert.ok(before && after, 'Pass two directories of traversal logs')
if (!qualities.length) qualities.push('Low', 'Medium')
const total = (rows, key) => rows.reduce((sum, row) => sum + row[key], 0)
function stats(samples) {
  const active = samples.slice(6)
  const ms = active.map((s) => s.ms).sort((a, b) => a - b)
  const peak = Math.max(...samples.map((s) => s.ms))
  return {
    meanTriangles: total(active, 'triangles') / active.length,
    meanDraws: total(active, 'calls') / active.length,
    peakTriangles: Math.max(...active.map((s) => s.triangles)),
    peakDraws: Math.max(...active.map((s) => s.calls)),
    medianMs: (ms[14] + ms[15]) / 2,
    p90Ms: ms[26],
    fps: (1000 * active.length) / total(active, 'ms'),
    slowestMs: peak,
    slowestFrame: samples.findIndex((s) => s.ms === peak) + 1,
  }
}
for (const quality of qualities) {
  const [a, b] = [before, after].map((p) =>
    JSON.parse(readFileSync(join(p, quality, 'route.json'), 'utf8'))
  )
  assert.deepEqual(a.start, b.start)
  assert.equal(a.meters, b.meters)
  assert.equal(a.summary.quality, quality)
  for (const key of ['quality', 'throttle', 'renderer']) assert.equal(a.summary[key], b.summary[key], key)
  for (const trace of [a, b]) {
    assert.deepEqual(trace.errors, [])
    assert.equal(trace.samples.length, 36)
    for (const [i, s] of trace.samples.entries()) {
      assert.equal(s.tick, 6 * (i + 1))
      assert.ok(s.ms > 0 && s.calls > 0 && s.triangles > 0)
    }
  }
  for (const [i, s] of a.samples.entries())
    for (const key of ['x', 'z', 'tick', 'frames', 'w', 'h']) {
      assert.equal(s[key], b.samples[i][key], quality + ' sample ' + (i + 1) + ' ' + key)
    }
  const first = stats(a.samples),
    second = stats(b.samples)
  console.log(
    JSON.stringify({
      quality,
      meters: a.meters,
      matched: a.samples.length,
      triangleReduction: 1 - second.meanTriangles / first.meanTriangles,
      before: first,
      after: second,
    })
  )
}
