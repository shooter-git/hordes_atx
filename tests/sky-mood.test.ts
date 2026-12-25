import assert from 'node:assert/strict'
import test from 'node:test'
import { simulationHz } from '../src/gridPower'
import { airAt, change, moodOf, moods, spell, type Air, type Mood } from '../src/skyMood'

const runs = [0, 1, 7, 12778, 999999]

test('every run goes through all six skies and never has one twice running', () => {
  for (const run of runs) {
    const seen = Array.from({ length: 48 }, (_, n) => moodOf(run, n))
    seen.forEach((m, n) => assert.ok(!n || m !== seen[n - 1], `run ${run} has ${m} twice at ${n}`))
    for (let round = 0; round < 6; round++)
      assert.deepEqual(new Set(seen.slice(round * 8, round * 8 + 8)), new Set(Object.keys(moods)), `run ${run} round ${round}`)
    // Today's clear light keeps its place.
    assert.equal(seen.filter((m) => m === 'clear').length, 12)
  }
  const openings = new Set(Array.from({ length: 40 }, (_, run) => moodOf(run, 0)))
  assert.ok(openings.size >= 4, 'runs open under different skies')
})

test('one run and tick give the same air on every page', () => {
  const at = (run: number, minute: number) => airAt(run, minute * 60 * simulationHz, 10 + minute / 30)
  const first = runs.map((run) => at(run, 47))
  runs.forEach((run) => at(run, 3))
  assert.deepEqual(runs.map((run) => at(run, 47)), first)
})

test('the light never jumps, though a cloud may cross the sun in four seconds', () => {
  const flat = (a: Air) => Object.values(a).flat() as number[]
  for (const run of runs)
    for (let s = 0, last = flat(airAt(run, 0, 10)); s < spell * 9; s += 0.5) {
      const now = flat(airAt(run, s * simulationHz, 10 + s / 1800))
      now.forEach((v, i) => assert.ok(Math.abs(v - last[i]) <= 0.13 + Math.abs(last[i]) * 0.12, `run ${run} at ${s} s, value ${i}: ${last[i]} to ${v}`))
      last = now
    }
  assert.ok(change < spell / 3)
})

test('a run without a number, and every test, keeps the clear day', () => {
  assert.equal(airAt(undefined, 5e6, 14), moods.clear)
})

test('fog thins toward midday', () => {
  const low = (hour: number) => airAt(undefined, 0, hour, 'fog' as Mood).low
  assert.equal(low(8), moods.fog.low)
  assert.ok(low(13) <= moods.fog.low * 0.5 + 1e-9)
})

test('rain falls only in a storm, and the streets dry slowly after it', () => {
  for (const run of runs)
    for (let n = 1; n < 24; n++) {
      if (moodOf(run, n - 1) !== 'storm') continue
      const after = (s: number) => airAt(run, (n * spell + s) * simulationHz, 12)
      assert.ok(after(-1).rain === 1 && after(-1).wet === 1)
      assert.ok(after(change + 5).rain === 0 && after(change + 5).wet > 0.7)
      assert.equal(after(spell - 5).wet, 0)
    }
})
