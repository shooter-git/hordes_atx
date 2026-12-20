import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { ammoCrate, createSim, kitName } from '../src/sim'
import { countyGarage, garagePoint } from '../src/garagePlan'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const simulation = () => createSim(world, ['p1', 'p2'], 'runner')

test('a lone return cancels the streak, a new full day wins', async () => {
  const sim = await simulation()
  const state = sim.state
  assert.equal(state.secondsPerHour, 1800)
  assert.equal(state.hours, 10)
  const intruder = state.zombies.find(z => z.hp > 0)
  assert.ok(intruder)
  state.infiltration = false
  state.zombies = []
  state.secondsPerHour = 1
  const advance = (steps: number) => {
    for (let i = 0; i < steps; i++) sim.step({})
  }
  advance(23 * 60)
  assert.ok(Math.abs(state.streak - 23) < 0.02)
  assert.equal(state.won, false)
  state.zombies.push(intruder)
  advance(1)
  assert.equal(state.streak, 0)
  assert.equal(state.remaining, 1)
  assert.equal(state.sectors.filter(s => !s.clear).length, 1)
  state.zombies = []
  advance(24 * 60 - 1)
  assert.equal(state.won, false)
  advance(2)
  assert.equal(state.won, true)
  assert.equal(state.remaining, 0)
  assert.ok(state.sectors.every(s => s.clear && s.count === 0))
})

test('command streams stay separate after snapshot roundtrip', async () => {
  const sim = await simulation()
  const {p1, p2} = sim.state.players
  const oldSlot = p1.slot
  const commands = {p2: {cycle: 1}}
  sim.step(JSON.parse(JSON.stringify(commands)))
  assert.equal(p1.slot, oldSlot)
  assert.notEqual(p2.slot, oldSlot)
  const saved = sim.save()
  sim.step({p1: {cycle: 1}})
  assert.notEqual(p1.slot, oldSlot)
  sim.load(saved)
  assert.deepEqual(JSON.parse(sim.save()), JSON.parse(saved))
  assert.deepEqual(Object.keys(sim.state.players).sort(), ['p1', 'p2'])
})

test('walk and drive each district from its road anchor', async () => {
  const sim = await simulation()
  const s = sim.state
  s.infiltration = false
  s.zombies = []
  const p = s.players.p1
  const car = s.vehicles.find(v => v.name === 'Sedan')
  assert.ok(car)
  assert.ok(s.sectors.length >= 18)
  const failures: string[] = []
  for (const sector of s.sectors) {
    const {x, y, z, yaw} = sector
    for (const drive of [false, true]) {
      const pose = {x, y, z, yaw, speed: 0}
      Object.assign(p, pose, {vehicle: drive ? car.id : ''})
      Object.assign(car, pose, {driver: drive ? p.id : ''})
      for (let i = 0; i < 60; i++) sim.step({p1: {forward: 1}})
      const delta = Math.hypot(p.x - x, p.z - z)
      if (!(delta > .5) || !Number.isFinite(p.y) || (drive && p.vehicle !== car.id)) {
        failures.push(sector.name + (drive ? ' drive' : ' walk'))
      }
    }
  }
  assert.deepEqual(failures, [])
})


test('walk through each lobby, access roof and descend to street in every district', async () => {
  const sim = await simulation()
  const s = sim.state
  s.infiltration = false
  s.zombies = []
  const p = s.players.p1
  const use = () => sim.step({p1: {use: true}})
  const covered = new Set<string>()
  for (const room of sim.access) {
    const distance = (a: {x: number, z: number}) => Math.hypot(a.x - room.x, a.z - room.z)
    const sector = s.sectors.slice().sort((a, b) => distance(a) - distance(b))[0]
    covered.add(sector.name)
    Object.assign(p, room.door)
    if (room.id === countyGarage) {
      // The map pin sits on an open apron. The full switchback journeys
      // from both streets are exercised separately in garage-walk.test.ts.
      assert.doesNotMatch(sim.prompt(p.id), /enter garage/i)
      use()
      assert.equal(p.inside, '')
      const [x, z] = garagePoint(-4.7, -11)
      const yaw = Math.atan2(x - p.x, p.z - z)
      for (let i = 0; i < 135; ++i) sim.step({p1: {forward: 1, yaw}})
      assert.equal(p.roof, countyGarage)
      assert.ok(Math.hypot(p.x - x, p.z - z) < 1)
      for (let i = 0; i < 135; ++i) sim.step({p1: {forward: 1, yaw: yaw + Math.PI}})
      assert.equal(p.roof, '')
      assert.equal(p.inside, '')
      assert.ok(Math.hypot(p.x - room.door.x, p.z - room.door.z) < 0.3)
      continue
    }
    use()
    assert.equal(p.inside, room.id, 'door ' + room.id)
    const cross = () => {
      for (let i = 0; i < Math.ceil(room.d * 60 / 4.6); i++) sim.step({p1: {forward: 1}})
    }
    cross()
    use()
    assert.equal(p.roof, room.id, 'roof ' + room.id)
    assert.ok(Math.abs(p.y - room.roofY) < 1)
    use()
    assert.equal(p.inside, room.id)
    cross()
    use()
    assert.equal(p.inside, '', 'exit ' + room.id)
    assert.equal(p.roof, '')
  }
  assert.deepEqual(covered, new Set(s.sectors.map(a => a.name)))
})

test('all equipment classes are present and can be picked up or boarded in the city', async () => {
  const sim = await simulation()
  const s = sim.state
  s.infiltration = false
  s.zombies = []
  const p = s.players.p1
  const use = () => sim.step({p1: {use: true}})
  // Supply crates refill the aircraft's gun and are not carried by hand;
  // the Grackle's upgrade kits are carried to it and fitted.
  const carried = s.pickups.filter(a => a.name !== ammoCrate && !Object.values(kitName).includes(a.name))
  assert.equal(new Set(carried.map(a => a.name)).size, 26)
  assert.equal(new Set(s.vehicles.map(v => v.name)).size, 13)
  for (const loot of carried) {
    const {x, y, z, inside} = loot
    Object.assign(p, {x, y, z, inside})
    use()
    assert.equal(p.gear[p.slot].name, loot.name)
  }
  for (const v of s.vehicles) {
    const {x, y, z} = v
    Object.assign(p, {x, y, z, inside: ''})
    use()
    assert.equal(v.driver, p.id, v.name)
    use()
    assert.equal(p.vehicle, '', v.name)
  }
})
