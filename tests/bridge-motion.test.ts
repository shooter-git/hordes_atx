import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import type { World } from '../src/world'
import { createSim } from '../src/sim'
import { pfluger } from '../src/pflugerPlan'
import { pflugerDeck, replacedSpan } from '../src/bridgeGrade'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
test('old bridge positions return to a dry deck without lifting a swimmer or a boat', async () => {
  const sim = await createSim(world, ['walker', 'swimmer'])
  const x = -1511.2,
    z = 998.1
  assert.ok(sim.water(x, z))
  Object.assign(sim.state.players.walker, { x, z, y: 2, vy: 0 })
  Object.assign(sim.state.players.swimmer, { x, z, y: -0.7, vy: 0 })
  const boat = sim.state.vehicles.find((v) => v.name === 'Kayak')!
  Object.assign(boat, { x, z, y: 0 })
  const current = JSON.parse(sim.save())
  sim.load(JSON.stringify({ version: 1, state: current.state }))
  const { walker, swimmer } = sim.state.players
  assert.ok(Math.abs(walker.y - 9.49) < 0.18)
  assert.equal(swimmer.y, -0.7)
  assert.equal(sim.state.vehicles.find((v) => v.id === boat.id)?.y, 0)
  const recovered = sim.save()
  sim.load(recovered)
  assert.equal(sim.save(), recovered)
})
test('a descending jump remembers the stair surface through a save and clear landing', async () => {
  const sim = await createSim(world, ['visitor'])
  sim.state.zombies = []
  const stairs = pfluger.find((v) => v.id === 'stairs')!.points
  const [x, z, y] = stairs[1],
    [a, b] = stairs[2]
  Object.assign(sim.state.players.visitor, { x, z, y, vy: 0 })
  const yaw = Math.atan2(a - x, z - b)
  for (let i = 0; i < 27; i++) {
    sim.step({ visitor: { forward: 1, yaw, sprint: true, jump: i === 0 } })
    const p = sim.state.players.visitor
    assert.ok(p.speed > 8)
    if (i === 20) {
      assert.ok((p.jumpFloor ?? 0) > 7.9 && p.y - p.jumpFloor! > 1.32)
      const saved = sim.save()
      sim.load(saved)
      assert.equal(sim.save(), saved)
    }
  }
  for (let i = 0; i < 90; i++) sim.step()
  const p = sim.state.players.visitor
  assert.equal(p.jumpFloor, undefined)
  assert.equal(p.vy, 0)
  assert.equal(p.y, pflugerDeck(p.x, p.z, p.y))
})
test('the old span mask retains both dry northern paths and the Butler underpasses', () => {
  for (const i of [1358, 1359, 1360, 1396, 1478, 1485, 1506, 1533])
    assert.ok(replacedSpan(world.roads[i]), String(i))
  for (const i of [1331, 1332, 1367, 1375, 1443, 1456, 1477, 1521, 1532, 1544])
    assert.ok(!replacedSpan(world.roads[i]), String(i))
})
test('both ends of Lamar preserve the lower trail and overhead roadway', async () => {
  const sim = await createSim(world, ['visitor'])
  for (const [x, z, expected] of [
    [-1570.1, 915.6, 1.42],
    [-1625.9, 1076.1, 0.81],
  ]) {
    assert.ok(Math.abs(sim.ground(x, z, 2) - expected) < 0.04)
    assert.ok(Math.abs(sim.ground(x, z, 8) - 8.32)<.08)
  }
})
test('dry legacy approaches preserve drivers and airborne walkers over the lower path', async () => {
  const sim = await createSim(world, ['driver', 'walker', 'below'])
  for (const [x, z, h] of [
    [-1574.1, 1134.7, 6.7],
    [-1570.9, 1114.8, 7.259],
  ]) {
    assert.ok(!sim.water(x, z))
    const { driver, walker, below } = sim.state.players
    const cart = sim.state.vehicles.find((v) => v.name === 'Golf cart')!
    Object.assign(cart, { x, z, y: 2, driver: driver.id })
    Object.assign(driver, { x, z, y: 2, vehicle: cart.id })
    Object.assign(walker, { x, z, y: 2.62, vy: 2 })
    Object.assign(below, { x: -1570.9, z: 1114.8, y: 3.634 })
    sim.load(JSON.stringify({ version: 1, state: sim.state }))
    const p = sim.state.players
    assert.ok(Math.abs(p.driver.y - h) < 0.01)
    assert.equal(sim.state.vehicles.find((v) => v.id === cart.id)?.y, p.driver.y)
    assert.ok(Math.abs(p.walker.y - h - 0.62) < 0.01)
    assert.equal(p.walker.vy, 2)
    assert.equal(p.below.y, 3.634)
    const saved = sim.save()
    sim.load(saved)
    assert.equal(sim.save(), saved)
  }
})
test('legacy main span walkers stay above the spiral even while airborne', async () => {
  const sim = await createSim(world, ['standing', 'jumping', 'steps'])
  for (const [name, offset] of [
    ['standing', 0],
    ['jumping', 0.62],
  ] as const)
    Object.assign(sim.state.players[name], {
      x: -1487.11,
      z: 941.37,
      y: 7.8 + offset,
      vy: offset ? 2 : 0,
    })
  Object.assign(sim.state.players.steps, { x: -1486.91, z: 957.99, y: 2 })
  sim.load(JSON.stringify({ version: 1, state: sim.state }))
  const { standing, jumping, steps } = sim.state.players
  assert.ok(Math.abs(standing.y - 10.198) < 0.012)
  assert.ok(Math.abs(jumping.y - standing.y - 0.62) < 1e-6)
  assert.equal(jumping.vy, 2)
  assert.ok(steps.y > 2.6)
  assert.ok(Math.abs(steps.y - pflugerDeck(steps.x, steps.z, steps.y)!) < 1e-8)
})
test('legacy trail drivers settle onto the surveyed lower paths before moving', async () => {
  const sim = await createSim(world, ['driver'])
  for (const [x, z, y, ground] of [
    [-1547.6, 927, 4.734, 1.46],
    [-795, 1418.3, 1.1395, 1.685],
    [-1609.11, 1090.05, 4.606, 1.439],
  ]) {
    const { driver } = sim.state.players
    const cart = sim.state.vehicles.find((v) => v.name === 'Golf cart')!
    Object.assign(cart, { x, z, y, driver: driver.id })
    Object.assign(driver, { x, z, y, vehicle: cart.id })
    sim.load(JSON.stringify({ version: 1, state: sim.state }))
    const p = sim.state.players.driver
    assert.ok(Math.abs(p.y - ground) < 0.02)
    assert.equal(sim.state.vehicles.find((v) => v.id === cart.id)?.y, p.y)
    for (let i = 0; i < 50; i++) sim.step({ driver: { forward: 1 } })
    assert.ok(Math.hypot(p.x - x, p.z - z) > 0.3)
  }
})
test('entering a cart mid-jump clears the remembered deck before driving downhill', async () => {
  const sim = await createSim(world, ['driver'])
  const p = sim.state.players.driver
  const cart = sim.state.vehicles.find((v) => v.name === 'Golf cart')!
  const point = { x: -1486.7, z: 935.6, y: 10.25, yaw: Math.atan2(29.5, 56.5) }
  Object.assign(cart, point)
  Object.assign(p, point)
  sim.state.zombies = []
  sim.step({ driver: { jump: true } })
  assert.ok(p.jumpFloor)
  sim.step({ driver: { use: true } })
  assert.equal(p.vehicle, cart.id)
  assert.equal(p.jumpFloor, undefined)
  for (let i = 0; i < 280 && cart.y > 8.65; i++) sim.step({ driver: { forward: 1 } })
  assert.ok(cart.y < 8.65)
  sim.step({ driver: { use: true } })
  assert.equal(p.vehicle, '')
  const y = p.y
  for (let i = 0; i < 60; i++) sim.step()
  assert.ok(Math.abs(p.y - y) < 0.03)
})
test('a legacy jump at the stair turn remembers the correct tread', async () => {
  const sim = await createSim(world, ['standing', 'jumping'])
  for (const [name, h] of [
    ['standing', 0],
    ['jumping', 0.963],
  ] as const)
    Object.assign(sim.state.players[name], { x: -1490.014, z: 966.643, y: 2 + h, vy: h ? -0.267 : 0 })
  sim.load(JSON.stringify({ version: 1, state: sim.state }))
  const { standing, jumping } = sim.state.players
  assert.ok(Math.abs(standing.y - 7.376) < 0.01)
  assert.ok(Math.abs(jumping.jumpFloor! - standing.y) < 1e-6)
  for (let i = 0; i < 60; i++) sim.step()
  assert.ok(Math.abs(jumping.y - standing.y) < 0.01)
})
