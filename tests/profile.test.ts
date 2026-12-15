import test from 'node:test'
import assert from 'node:assert/strict'
import { SessionProfile } from '../src/performance'

test('separate movement and presets without recording paused frame time or personal data', () => {
  const profile = new SessionProfile()
  const state = { calls: 25, triangles: 4710, token: 'should never appear' }
  for (const ms of [74500, 10, 20, 30, 40]) profile.sample('Low', true, ms, state, 800, 30000)
  profile.resume()
  profile.sample('Low', true, 10001, state, 800)
  profile.sample('Medium', true, 16, state, 1200)
  profile.sample('Low', false, 50, state, 900)
  const report = profile.report()
  assert.equal(Object.keys(report).length, 3)
  assert.deepEqual(report['Low moving'], {
    samples: 4,
    seconds: 0.1,
    fps: 40,
    medianMs: 20,
    p90Ms: 40,
    p99Ms: 40,
    peakCalls: 25,
    peakPixels: 800,
    peakTriangles: 4710,
    peakSampledJSHeapBytes: 30000,
  })
  assert.equal(report['Low stationary']?.fps, 20)
  assert.equal(report['Medium moving']?.peakSampledJSHeapBytes, null)
  assert.ok(!JSON.stringify(report).includes(state.token))
})

test('long frames keep their order and duration past the dense histogram', () => {
  const profile = new SessionProfile()
  const state = { calls: 89, triangles: 48210 }
  // Skip the resume interval. Two identical delays count as two frames.
  for (const ms of [60000, 16.3, 7843.7, 1250.12, 1492.4, 1250.13, 1492.4, 1250, 1800, 125, 40])
    profile.sample('Low', true, ms, state, 1200)
  const result = profile.report()['Low moving']!
  assert.equal(result.samples, 10)
  assert.equal(result.medianMs, 1250)
  assert.equal(result.p90Ms, 1800)
  assert.equal(result.p99Ms, 7843.75)
  assert.deepEqual(profile.report()['Low moving'], result)
  for (let i = 0; i < 6; i++) profile.sample('Low', true, 1492.4, state, 1200)
  assert.equal(profile.report()['Low moving']!.medianMs, 1492.5)
})
