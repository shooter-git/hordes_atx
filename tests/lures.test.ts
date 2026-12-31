import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { createSim, lures, type Command } from '../src/sim'
import { dist } from '../src/city'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))

async function setup() {
  const sim = await createSim(world, ['p'])
  const s = sim.state,
    p = s.players.p
  s.infiltration = false
  s.zombies = []
  const run = (n: number, c: Command = {}) => {
    for (let i = 0; i < n; i++) {
      p.hp = 100
      sim.step({ p: c })
    }
  }
  // An infected standing on open ground d metres east of a point.
  const sleeper = (at: { x: number; z: number }, d: number) => {
    const spot = sim.free(at.x + d, at.z, 0.5)
    const m = sim.spawn(spot)
    m.speed = 0
    return m
  }
  return { sim, s, p, run, sleeper }
}

test('a fire station alarm draws the crowd within about 220 m for 90 s, then re-arms', async () => {
  const { sim, s, p, run, sleeper } = await setup()
  const site = sim.lureSites.find((a) => a.name === 'Austin Fire Station 1')!
  assert.ok(site)
  // The pull station is on open ground beside the station.
  assert.ok(!sim.blocked(site.at.x, site.at.z, 0.4))
  assert.ok(dist(site.at, { x: 51, z: 990 }) < 40)
  Object.assign(p, { ...site.at, inside: '', roof: '' })
  assert.equal(sim.prompt('p'), 'Pull the fire alarm')
  const near = sleeper(site.at, 180),
    far = sleeper(site.at, 300)
  run(1, { use: true })
  run(31)
  assert.ok(near.alert > 0, 'heard within 220 m')
  assert.ok(dist({ x: near.tx, z: near.tz }, site.at) < 8, 'heads for the station')
  assert.equal(far.alert, 0, 'out of earshot')
  assert.equal(sim.prompt('p'), 'Fire alarm sounding')
  assert.equal(sim.actionable('p'), false)
  run(60 * lures.alarm.time)
  assert.equal(s.lures!.length, 0, 'silent after 90 s')
  assert.match(sim.prompt('p'), /^Fire alarm ready again in \d+ min$/)
  s.hours += lures.alarm.rearm
  assert.equal(sim.prompt('p'), 'Pull the fire alarm')
})

test('church bells carry about 500 m', async () => {
  const { sim, p, run, sleeper } = await setup()
  const site = sim.lureSites.find((a) => a.name === 'St. Mary Cathedral')!
  Object.assign(p, { ...site.at, inside: '', roof: '' })
  assert.equal(sim.prompt('p'), 'Ring the bells')
  // The sound rings out from the tower, above the street.
  assert.ok(site.source.y > site.at.y + 8)
  const heard = sleeper(site.at, 430)
  run(1, { use: true })
  run(31)
  assert.ok(heard.alert > 0)
  assert.ok(dist({ x: heard.tx, z: heard.tz }, site.at) < 8)
})

test('a struck parked sedan sets off its alarm once; the crowd within about 120 m comes', async () => {
  const { sim, s, run, sleeper } = await setup()
  const car = s.vehicles.find((v) => v.name === 'Sedan' && !v.driver)!
  const p = s.players.p
  const near = sleeper(car, 100),
    far = sleeper(car, 170)
  // Hit it: anything that damages a vehicle does, here a melee blow's worth.
  ;(sim as unknown as { wreck: (v: typeof car, p: typeof s.players.p, n: number) => void }).wreck(car, p, 5)
  assert.equal(car.alarmed, true)
  assert.equal(s.lures!.length, 1)
  ;(sim as unknown as { wreck: (v: typeof car, p: typeof s.players.p, n: number) => void }).wreck(car, p, 5)
  assert.equal(s.lures!.length, 1, 'one alarm per car')
  run(31)
  assert.ok(near.alert > 0)
  assert.equal(far.alert, 0)
  run(60 * lures.car.time)
  assert.equal(s.lures!.length, 0)
  // Burnt out while it still sounds, a car falls silent and dark.
  const other = s.vehicles.find((v) => v.name === 'Sedan' && !v.driver && !v.alarmed && v !== car)!
  ;(sim as unknown as { wreck: (v: typeof car, p: typeof s.players.p, n: number) => void }).wreck(other, p, 5)
  assert.equal(s.lures!.length, 1)
  ;(sim as unknown as { wreck: (v: typeof car, p: typeof s.players.p, n: number) => void }).wreck(other, p, 500)
  assert.equal(other.hp, 0)
  assert.ok(!s.lures!.some((l) => l.id === 'car:' + other.id))
  // Bikes, buses and boats have no alarm.
  const bus = s.vehicles.find((v) => v.name === 'City bus')
  if (bus) {
    ;(sim as unknown as { wreck: (v: typeof car, p: typeof s.players.p, n: number) => void }).wreck(bus, p, 5)
    assert.ok(!bus.alarmed)
  }
})
