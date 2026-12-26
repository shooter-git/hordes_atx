import { strict as assert } from 'node:assert'
import test from 'node:test'
import { createSim, type Command, type Vehicle } from '../src/sim'
import type { Breakable } from '../src/ballistics'
import type { World } from '../src/world'

const field: World = {
  buildings: [],
  terrain: { x: -2200, z: -2200, step: 5000, cols: 2, rows: 2, heights: [4, 4, 4, 4] },
  water: [[[-1700, 1250], [-1000, 1250], [-1000, 1400], [-1700, 1400]]],
  roads: [{ name: 'Congress', p: [[0, 1250], [0, -550]], w: 20 }],
}
async function setup() {
  const sim = await createSim(field, ['one'])
  const s = sim.state
  Object.assign(s, { zombies: [], vehicles: [], pickups: [], caches: [], gas: [], infiltration: false, hours: 10 })
  const p = s.players.one
  Object.assign(p, { x: 0, y: 4, z: 300, yaw: 0, pitch: 0 })
  const run = (n: number, c: Command = {}) => {
    for (let i = 0; i < n; i++) {
      p.hp = 100
      sim.step({ one: c })
    }
  }
  return { sim, s, p, run }
}
// A bench across x = 0 at z, 1.8 m long and 0.6 m deep.
const bench = (z: number): Breakable => ({ id: 'bench@0,' + z, kind: 'bench', x: 0, y: 4, z, ux: 1, uz: 0, vx: 0, vz: 1, hu: 0.9, hv: 0.3, h: 0.95 })
const placeProps = (sim: object, list: Breakable[]) => (sim as { placeProps: (l: Breakable[]) => void }).placeProps(list)

test('an infected walks around a tree trunk, never through it', async () => {
  const { sim, p, run } = await setup()
  sim.plant([{ x: 0, z: 0, r: 0.3 }])
  Object.assign(p, { x: 0, z: 12 })
  const m = sim.spawn({ x: 0.05, y: 4, z: -12 })
  // On its way from the start: some are slow to notice anybody.
  Object.assign(m, { kind: 'shambler', alert: 60 })
  let closest = Infinity
  for (let i = 0; i < 60 * 30; i++) {
    run(1)
    closest = Math.min(closest, Math.hypot(m.x, m.z))
    if (Math.hypot(m.x - p.x, m.z - p.z) < 2) break
  }
  assert.ok(closest >= 0.3 + 0.3 - 0.02, 'kept clear of the trunk: ' + closest)
  assert.ok(Math.hypot(m.x - p.x, m.z - p.z) < 2, 'and still reached the player')
})

test('a car driven into a tree stops at the trunk and takes the crash', async () => {
  const { sim, s, p, run } = await setup()
  sim.plant([{ x: 0, z: 0, r: 0.3 }])
  const car: Vehicle = { id: 'car', name: 'Sedan', x: 0, y: 4, z: 30, yaw: 0, hp: 100, inside: '', roof: '', speed: 0, driver: '' }
  s.vehicles.push(car)
  Object.assign(p, { x: 2, z: 30 })
  run(1, { use: true })
  assert.equal(p.vehicle, 'car')
  run(60 * 6, { forward: 1 })
  assert.ok(car.z > 0.3, 'never passed the trunk: ' + car.z)
  assert.ok(car.hp < 100, 'crashed')
})

test('a standing bench stops a crawling car and walkers; a car at speed smashes it', async () => {
  const slow = await setup()
  placeProps(slow.sim, [bench(0)])
  const car: Vehicle = { id: 'car', name: 'Sedan', x: 0, y: 4, z: 12, yaw: 0, hp: 100, inside: '', roof: '', speed: 0, driver: '' }
  slow.s.vehicles.push(car)
  Object.assign(slow.p, { x: 2, z: 12 })
  slow.run(1, { use: true })
  slow.run(60 * 8, { forward: 0.12 })
  assert.ok(car.z > 1, 'held by the bench: ' + car.z)
  // On foot the bench is in the way too.
  const walk = await setup()
  placeProps(walk.sim, [bench(0)])
  Object.assign(walk.p, { x: 0, z: 3 })
  walk.run(60 * 3, { forward: 1 })
  assert.ok(walk.p.z > 0.3, 'the player stops at the bench: ' + walk.p.z)

  const fast = await setup()
  placeProps(fast.sim, [bench(0)])
  const racer: Vehicle = { id: 'car', name: 'Sedan', x: 0, y: 4, z: 60, yaw: 0, hp: 100, inside: '', roof: '', speed: 0, driver: '' }
  fast.s.vehicles.push(racer)
  Object.assign(fast.p, { x: 2, z: 60 })
  fast.run(1, { use: true })
  fast.run(60 * 6, { forward: 1 })
  assert.ok(fast.s.broken.includes('bench@0,0'), 'smashed')
  assert.ok(racer.z < -5, 'and drove on: ' + racer.z)
})

test('a body already standing in a trunk can step out of it', async () => {
  const { sim, p, run } = await setup()
  sim.plant([{ x: 0, z: 0, r: 0.3 }])
  Object.assign(p, { x: 0.1, z: 0 })
  run(60, { forward: 1 })
  assert.ok(Math.hypot(p.x, p.z) > 0.5, 'walked free')
})
