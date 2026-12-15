import assert from 'node:assert/strict'
import test from 'node:test'
import { dist } from '../src/city'
import { createSim, vehicles, type Command } from '../src/sim'
import type { World } from '../src/world'

// A straight channel with a north-south bridge, a dry test lane and a thin wall.
const arena: World = {
  buildings: [
    {
      id: 'wall',
      h: 5,
      p: [
        [50, 160],
        [50.1, 160],
        [50.1, 200],
        [50, 200],
      ],
    },
  ],
  terrain: { x: -2200, z: -2200, step: 5200, cols: 2, rows: 2, heights: [3, 3, 3, 3] },
  roads: [
    {
      name: 'Congress',
      p: [
        [0, 800],
        [0, -500],
      ],
      w: 18,
      bridge: 10,
    },
  ],
  water: [
    [
      [-350, -90],
      [350, -90],
      [350, 90],
      [-350, 90],
    ],
  ],
}

async function fixture() {
  const sim = await createSim(arena, ['driver', 'other'])
  const s = sim.state
  s.zombies = []
  s.infiltration = false
  s.pickups = []
  s.gas = []
  const [v, parked] = s.vehicles
  s.vehicles = [v]
  const { driver, other } = s.players
  const step = (cmd: Command = {}) => sim.step({ driver: cmd })
  return { sim, s, driver, other, v, parked, step }
}

test('all transport types respond to approach, steering, braking, reverse and dismount', async () => {
  const { sim, s, step, driver, other, v } = await fixture()
  for (const [name, spec] of Object.entries(vehicles)) {
    const start = { x: -190, y: spec.water ? 0 : 3, z: spec.water ? 0 : 180, yaw: Math.PI / 2 }
    Object.assign(v, start, { name, hp: 100, speed: 0 })
    Object.assign(driver, start, { x: start.x - 6, vy: 0 })
    Object.assign(other, start, { x: start.x - 2, vy: 0 })
    assert.equal(sim.prompt('driver'), '', name)
    for (let i = 0; i < 56; i++) step({ forward: 1 })
    assert.equal(sim.prompt('driver'), 'Drive ' + name)
    const events = sim.step({ driver: { use: true }, other: { use: true } })
    assert.equal(events.filter((e) => e.type === 'enter').length, 1)
    assert.equal(other.vehicle, '', name)
    assert.equal(sim.prompt('other'), '', name)
    assert.equal(sim.prompt('driver'), 'Exit ' + name)
    let driveEvents = 0
    for (let i = 0; i < 360; i++) {
      const events = step({ forward: 1 })
      driveEvents += events.filter((e) => e.type === 'drive' && e.id === v.id).length
      assert.ok(v.speed > 0 && v.speed <= spec.speed, name)
      assert.equal(dist(driver, v), 0, name)
      assert.equal(driver.y, v.y, name)
      assert.equal(driver.speed, v.speed, name)
    }
    assert.ok(driveEvents > 0 && v.x > start.x + 20 && v.speed > spec.speed * 0.8, name)
    assert.ok(Math.abs(v.z - start.z) < 1e-6, name)
    for (let i = 0; i < 18; i++) step({ forward: 1, right: 1 })
    assert.ok(v.yaw > start.yaw && v.z > start.z, name)
    const speed = v.speed
    for (let i = 0; i < 60; i++) step({ brake: true })
    assert.ok(v.speed >= 0 && v.speed < speed * 0.01, name)
    const x = v.x
    for (let i = 0; i < 120; i++) step({ forward: -1 })
    assert.ok(v.x < x - 1 && v.speed < 0 && Math.abs(v.speed) < spec.speed, name)
    assert.ok(
      step({ use: true }).some((e) => e.type === 'exit' && e.name === name),
      name
    )
    assert.equal(v.speed, 0, name)
    assert.ok(dist(driver, v) > spec.r && dist(driver, v) < spec.r + 3, name)
    const stop = { x: v.x, z: v.z }
    for (let i = 0; i < 30; i++) step({ forward: 1 })
    assert.equal(dist(stop, v), 0, name)
    assert.equal(s.players.other.vehicle, '', name)
  }
})

test('moving vehicles rebound before passing a thin wall, a parked car or the shoreline', async () => {
  for (const obstacle of ['wall', 'parked', 'shore', 'bank']) {
    const { s, step, v, driver, parked } = await fixture()
    const start =
      obstacle === 'shore'
        ? { x: -80, y: 3, z: 160, yaw: 0 }
        : obstacle === 'bank'
          ? { x: -80, y: 0, z: 10, yaw: Math.PI }
          : { x: -55, y: 3, z: 180, yaw: Math.PI / 2 }
    Object.assign(v, start, { name: obstacle === 'bank' ? 'Pontoon boat' : 'Police cruiser' })
    Object.assign(driver, start, { x: start.x + 2 })
    if (obstacle === 'parked') {
      Object.assign(parked, { x: 50, y: 3, z: 180, name: 'Sedan' })
      s.vehicles.push(parked)
    }
    step({ use: true })
    let crashed = false
    for (let i = 0; i < 600; i++) {
      if (step({ forward: 1 }).some((e) => e.type === 'crash')) {
        crashed = true
        break
      }
    }
    assert.ok(crashed && v.speed < 0 && v.hp < 100 && v.hp > 0, obstacle)
    if (obstacle === 'wall') assert.ok(v.x < 50 - vehicles[v.name].r && v.x > 47)
    if (obstacle === 'parked') {
      assert.ok(parked.hp < 100 && parked.hp > 0)
      assert.ok(dist(v, parked) >= vehicles[v.name].r + vehicles[parked.name].r)
    }
    if (obstacle === 'shore') assert.ok(v.z >= 90 && v.z < 91)
    if (obstacle === 'bank') assert.ok(v.z <= 90 && v.z > 89)
    assert.equal(dist(driver, v), 0)
  }
})

test('a bridge separates deck traffic and watercraft below', async () => {
  const { sim, s, step, v, driver, parked } = await fixture()
  Object.assign(parked, { name: 'Kayak', x: 0, y: 0, z: 0 })
  Object.assign(driver, { x: 0, y: 10, z: 0 })
  Object.assign(v, { name: 'Sedan', x: 0, y: 10, z: 24, yaw: 0 })
  s.vehicles.push(parked)
  assert.equal(sim.prompt('driver'), '')
  for (let i = 0; i < 290; i++) step({ yaw: Math.PI, forward: 1 })
  assert.equal(sim.prompt('driver'), 'Drive Sedan')
  step({ use: true })
  for (let i = 0; i < 180; i++) {
    const events = step({ forward: 1 })
    assert.ok(!events.some((e) => e.type === 'crash'))
    assert.equal(v.y, 10)
  }
  assert.ok(v.z < -4)
  assert.equal(v.hp, 100)
  assert.equal(parked.hp, 100)
})

test('a watercraft can transit beneath a parked car without climbing the deck', async () => {
  const { s, step, v, driver, parked } = await fixture()
  Object.assign(parked, { name: 'Sedan', x: 0, y: 10, z: 0 })
  Object.assign(v, { name: 'Kayak', x: -12, y: 0, z: 0, yaw: Math.PI / 2 })
  Object.assign(driver, { x: -14, y: -0.7, z: 0 })
  s.vehicles.push(parked)
  step({ use: true })
  assert.equal(driver.vehicle, v.id)
  for (let i = 0; i < 480; i++) {
    const events = step({ forward: 1 })
    assert.ok(!events.some((e) => e.type === 'crash'))
    assert.equal(v.y, 0)
    assert.equal(driver.y, 0)
  }
  assert.ok(v.x > 12)
  assert.equal(v.hp, 100)
  assert.equal(parked.hp, 100)
})

test('a kayak rider below a bridge cannot draw contact away from a nearby player on deck', async () => {
  const { sim, driver, other, v } = await fixture()
  Object.assign(v, { name: 'Kayak', x: 0, y: 0, z: 0, driver: driver.id })
  Object.assign(driver, { x: 0, y: 0, z: 0, vehicle: v.id })
  Object.assign(other, { x: 1, y: 10, z: 0 })
  const infected = sim.spawn({ x: 0, y: 10, z: 0 })
  infected.kind = 'shambler'
  const initial = sim.save()
  const run = () => {
    const contacts = sim.step().filter((event) => event.type === 'hurt')
    const { driver, other } = sim.state.players
    assert.deepEqual(
      contacts.map((event) => event.id),
      [other.id]
    )
    assert.ok(other.hp < 100)
    assert.equal(driver.hp, 100)
    assert.equal(sim.state.vehicles[0].hp, 100)
    return sim.save()
  }
  const result = run()
  sim.load(initial)
  assert.equal(run(), result)
})
