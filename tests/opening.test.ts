import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { outageHour } from '../src/gridPower'
import { beginAt, slowClock, usualClock, usualHour } from '../src/opening'
import { createSim, recall } from '../src/sim'
import type { World } from '../src/world'

const world = JSON.parse(readFileSync('public/data/world.json', 'utf8')) as World
const small = () => createSim({ ...world, buildings: world.buildings.slice(0, 40) } as World, ['p'], 'runner', { start: 'congress', horde: 'heavy' })

test('a new run begins at dusk, with the breach and the night counted from there', async () => {
  const sim = await small(),
    s = sim.state
  // Whoever builds a city without saying so gets the morning, as tests and benches do.
  assert.equal(s.hours, 10)
  beginAt(s, usualHour)
  assert.equal(Math.round(s.hours * 60), 17 * 60 + 40)
  assert.ok(Math.abs(s.nextWave - s.hours - 1.25) < 1e-9)
  assert.equal(s.migrated, undefined)
  // The usual pace: the heat of the afternoon is over, and the night's has not begun.
  assert.equal(sim.temper(), 1)
  s.hours = 16.9
  assert.ok(sim.temper() < 1)
  s.hours = 21
  assert.ok(sim.temper() > 1)
  // By the usual clock the sun is back within the hour, and the grid fails after it, on the second morning.
  const minutes = (hour: number) => ((hour - usualHour) * usualClock) / 60
  assert.equal(s.outage, undefined)
  assert.ok(minutes(24 + 6.5) < 60)
  assert.ok(Math.abs(minutes(outageHour) - 65 - 1 / 3) < 1e-9)
  // It is dark at half past six, after a little over three minutes.
  assert.ok(minutes(18.5) > 3 && minutes(18.5) < 3.5)
})

test('a game hour lasts four minutes of play unless another clock was picked, also for whoever still had the old one', async () => {
  let kept = '{"volume":false}'
  for (const [key, value] of Object.entries({
    matchMedia: () => ({ matches: false }),
    navigator: { maxTouchPoints: 0 },
    localStorage: { getItem: () => kept, setItem: (_: string, value: string) => (kept = value) },
  }))
    Object.defineProperty(globalThis, key, { configurable: true, value })
  const { cfg, choose, lend, loadPrefs, persist } = await import('../src/input')
  assert.equal(usualClock, 240)
  assert.equal(cfg.hour, usualClock)
  loadPrefs()
  assert.equal(cfg.hour, usualClock)
  // Another clock than the old usual one was picked by hand.
  for (const hour of [3600, 900, 600, 15]) {
    kept = JSON.stringify({ hour, start: 'zilker' })
    loadPrefs()
    assert.deepEqual([cfg.hour, cfg.start], [hour, 'zilker'])
  }
  // The old one goes, once, and everything else stays.
  const old = JSON.stringify({ hour: slowClock, start: 'zilker', sensitivity: 1.4 })
  kept = old
  loadPrefs()
  assert.deepEqual([cfg.hour, cfg.start, cfg.sensitivity], [usualClock, 'zilker', 1.4])
  // Nothing was saved by that, and the next start comes to the same.
  assert.equal(kept, old)
  loadPrefs()
  assert.equal(cfg.hour, usualClock)
  // Whoever picks it again keeps it.
  cfg.hour = slowClock
  persist()
  cfg.hour = usualClock
  loadPrefs()
  assert.deepEqual([cfg.hour, cfg.start, cfg.sensitivity], [slowClock, 'zilker', 1.4])
  // A save goes on by the clock it was begun with, which nobody picked by that.
  choose('hour', usualClock)
  lend('hour', slowClock)
  persist()
  assert.equal(cfg.hour, slowClock)
  choose('hour')
  loadPrefs()
  assert.equal(cfg.hour, usualClock)
  // The same with settings saved by the game as it was, before the clock moved.
  kept = old
  loadPrefs()
  lend('hour', slowClock)
  persist()
  assert.deepEqual([JSON.parse(kept).hour, JSON.parse(kept).quickened], [usualClock, true])
  // Picked in the pause of such a run, it is theirs for the next as well.
  choose('hour', slowClock)
  persist()
  loadPrefs()
  choose('hour')
  assert.equal(cfg.hour, slowClock)
})

test('what must be waited for takes as long to play by the usual clock as by the slow one', async () => {
  const sim = await small(),
    s = sim.state,
    p = s.players.p,
    cache = s.caches[0],
    minutes = () => ((cache.ready - s.hours) * s.secondsPerHour) / 60
  Object.assign(s, { zombies: [], pickups: [], infiltration: false })
  for (const [seconds, wait] of [[1800, 30], [600, 30], [usualClock, 30], [120, 15], [3600, 60]]) {
    Object.assign(p, { x: cache.x, y: cache.y, z: cache.z + 1, inside: '' })
    p.gear = [{ name: 'Revolver', ammo: 2, reserve: 3 }]
    cache.ready = 0
    s.secondsPerHour = seconds
    sim.step({ p: { use: true } })
    sim.step({ p: {} })
    assert.ok(Math.abs(minutes() - wait) < 0.01, seconds + ' s an hour: ' + minutes())
    p.gear[0].reserve = 0
    assert.equal(sim.prompt('p'), 'Ammo cache restocks in ' + wait + ' min')
  }
  // Changing the clock with something under way leaves it as far off as it was.
  s.secondsPerHour = usualClock
  cache.ready = sim.after(1)
  s.nextWave = s.hours + 1
  s.resupply = [{ x: 0, y: 0, z: 0, name: 'Battery pack', at: sim.after(3) }]
  s.rung = { bells: sim.after(0.5) }
  const air = s.vehicles.find((v) => v.air)!.air!
  air.salvage = sim.after(recall.rebuild)
  // As for a balloon that has been left: ten minutes ago is still ten minutes ago.
  const bag = s.vehicles.find((v) => v.bag)!.bag!,
    ago = () => ((s.hours - bag.left!) * s.secondsPerHour) / 60
  bag.left = s.hours - 2.5
  assert.ok(Math.abs(ago() - 10) < 0.01)
  sim.setClock(1800)
  assert.ok(Math.abs(ago() - 10) < 0.01)
  assert.ok(Math.abs(minutes() - 30) < 0.01)
  for (const [at, hours] of [[s.resupply[0].at, 3], [s.rung.bells, 0.5], [air.salvage, 0.5]]) assert.ok(Math.abs(at - s.hours - hours) < 1e-9)
  assert.ok(s.nextWave > s.hours && s.nextWave < s.hours + 1)
  sim.setClock(usualClock)
  assert.ok(Math.abs(minutes() - 30) < 0.01)
  assert.ok(Math.abs(s.nextWave - s.hours - 1) < 1e-9)
})

test('breaches come further apart in game hours by the usual clock, and as they always did by the slow one', async () => {
  const sim = await small(),
    s = sim.state
  // Game hours from one breach to the next, at that time of day.
  const gaps = (seconds: number, hour: number) =>
    Array.from({ length: 8 }, () => {
      s.secondsPerHour = seconds
      s.hours = s.nextWave = hour
      s.zombies = []
      sim['wave']()
      return s.nextWave - s.hours
    })
  const within = (list: number[], least: number, most: number) => assert.ok(list.every((h) => h >= least && h < most), list.join())
  within(gaps(1800, 22), 0.4, 0.8)
  within(gaps(usualClock, 22), 0.8, 1.6)
  within(gaps(usualClock, 12), 1.6, 3.2)
  // So in the thick of the night there are never less than three minutes of play between two.
  assert.ok((0.8 * usualClock) / 60 > 3)
})
