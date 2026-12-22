import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { createSim, type Command, type Simulation } from '../src/sim'
import { vehicle, cockpit } from '../src/fleet'
import { animateWing } from '../src/wingModel'
import { pad, shores } from '../src/paramotor'
import { countyGarage, garageWalk } from '../src/garagePlan'
import { treePost } from '../src/trees'
import { mappedCrowns } from '../src/mappedCrowns'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const size = mappedCrowns(world.trees)
const lawnTrees = world
  .trees!.filter(([x, z]) => Math.hypot(x - shores.x, z - shores.z) < 350)
  .map(size)
  .map(treePost)
const fly = (sim: Simulation, n: number, p: Command = {}) => {
  for (let i = 0; i < n; i++) sim.step({ p })
}
// The flight tests fly from the paramotor's old site on the Auditorium Shores
// lawn, beside the lake and the mapped shoreline canopy.
async function prepare() {
  const sim = await createSim(world, ['p'], 'runner', { start: 'shores' })
  sim.plant(lawnTrees)
  const s = sim.state,
    p = s.players.p,
    v = s.vehicles.find((v) => v.wing)!
  Object.assign(v, { x: shores.x, z: shores.z, y: sim.ground(shores.x, shores.z), yaw: shores.yaw })
  const [sin, cos] = [Math.sin(shores.yaw), Math.cos(shores.yaw)]
  const x = shores.x - 3.05 * sin + 1.97 * cos,
    z = shores.z + 3.05 * cos + 1.97 * sin
  Object.assign(p, { x, z, y: sim.ground(x, z), roof: '' })
  s.infiltration = false
  s.zombies = []
  assert.equal(sim.prompt('p'), 'Fly Paramotor')
  assert.equal(sim.blocked(v.x, v.z, 1), false)
  assert.equal(sim.wet(v.x, v.z), false)
  for (const [x, z] of world.trees ?? []) {
    const along = (x - v.x) * sin - (z - v.z) * cos
    if (along >= 0 && along < 125) assert.ok(Math.abs((x - v.x) * cos + (z - v.z) * sin) > 10)
  }
  fly(sim, 1, { use: true })
  assert.equal(p.vehicle, v.id)
  return { sim, s, p, v, w: v.wing! }
}

test('the paramotor waits on the county garage roof, beside the start, with a clear run east', async () => {
  const sim = await createSim(world, ['p'], 'runner', { start: 'shores' })
  const s = sim.state,
    p = s.players.p,
    v = s.vehicles.find((v) => v.wing)!
  assert.equal(v.x, pad.x)
  assert.equal(v.z, pad.z)
  assert.equal(v.y, garageWalk(v.x, v.z))
  assert.ok(v.y > sim.ground(v.x, v.z) + 15)
  assert.equal(p.roof, countyGarage)
  assert.equal(p.y, garageWalk(p.x, p.z))
  assert.ok(Math.hypot(p.x - v.x, p.z - v.z) < 4)
  assert.ok(s.zombies.every((z) => z.inside || Math.abs(z.y - p.y) > 6 || Math.hypot(z.x - p.x, z.z - p.z) > 30))
  sim.step({})
  assert.equal(sim.prompt('p'), 'Fly Paramotor')
  s.infiltration = false
  s.zombies = []
  fly(sim, 1, { use: true })
  assert.equal(p.vehicle, v.id)
  const y = v.y
  fly(sim, 60, { forward: 1 })
  assert.ok(v.wing!.landed && v.wing!.strike === 0)
  fly(sim, 60, { forward: 1 })
  assert.ok(!v.wing!.landed && v.wing!.strike === 0 && v.hp === 100)
  assert.ok(Math.hypot(v.x - pad.x, v.z - pad.z) < 20)
  fly(sim, 240, { forward: 1 })
  assert.ok(v.y > y + 8 && v.hp === 100)
})

test('a paramotor left parked at Auditorium Shores moves to the garage, one flown elsewhere stays', async () => {
  const sim = await createSim(world, ['p'], 'runner')
  const v = sim.state.vehicles.find((a) => a.wing)!
  Object.assign(v, { x: shores.x, z: shores.z, y: sim.ground(shores.x, shores.z), yaw: shores.yaw })
  const old = JSON.parse(sim.save())
  old.wingRevision = 1
  sim.load(JSON.stringify(old))
  const moved = sim.state.vehicles.find((a) => a.wing)!
  assert.deepEqual([moved.x, moved.z, moved.yaw, moved.y], [pad.x, pad.z, pad.yaw, garageWalk(pad.x, pad.z)])
  Object.assign(moved, { x: shores.x + 300, z: shores.z })
  const away = JSON.parse(sim.save())
  away.wingRevision = 1
  sim.load(JSON.stringify(away))
  assert.equal(sim.state.vehicles.find((a) => a.wing)!.x, shores.x + 300)
})

test('a lawn launch runs on the grass, inflates the sail and glides back to a walkable landing', async () => {
  const { sim, v, p, w } = await prepare()
  fly(sim, 60, { forward: 1 })
  assert.ok(w.landed && w.inflation > 0.4 && w.inflation < 1)
  assert.equal(sim.prompt('p'), 'Stop to exit')
  fly(sim, 120, { forward: 1 })
  assert.ok(!w.landed && w.inflation === 1 && w.vy > 2)
  assert.ok(v.y > sim.ground(v.x, v.z) + 3)
  assert.ok(w.fuel < 8)
  assert.equal(sim.actionable('p'), false)
  assert.equal(sim.prompt('p'), 'Land to exit')
  const z = v.z
  fly(sim, 90, { use: true })
  assert.ok(p.vehicle && v.z < z - 12 && w.vy < 0)
  fly(sim, 370)
  assert.ok(w.landed && v.speed === 0 && v.hp === 100)
  assert.equal(sim.prompt('p'), 'Exit Paramotor')
  fly(sim, 1, { use: true })
  assert.equal(p.vehicle, '')
  assert.ok(!sim.blocked(p.x, p.z))
  assert.equal(sim.prompt('p'), 'Fly Paramotor')
})

test('Power, an analog turn, braking and power-off descent survive a mid-air reload', async () => {
  const { sim, v, w } = await prepare()
  fly(sim, 300, { power: true })
  assert.ok(v.y > sim.ground(v.x, v.z) + 9.9)
  const start = v.yaw
  fly(sim, 60, { right: 0.8, power: true })
  assert.ok(w.bank > 0.3 && v.yaw > start + 0.1)
  const loaded = await createSim(world, ['p'], 'runner')
  loaded.load(sim.save())
  for (const run of [sim, loaded]) {
    fly(run, 100)
    const v = run.state.vehicles.find((a) => a.wing)!
    const w = v.wing!
    assert.ok(w.vy < -1)
    const sink = w.vy
    fly(run, 30, { brake: true })
    assert.ok(w.vy > sink && v.speed < 10)
    fly(run, 90, { brake: true })
    assert.ok(w.vy < -3 && v.speed < 6)
    w.fuel = 0
    fly(run, 30, { power: true })
    assert.equal(w.throttle, 0)
  }
  assert.deepEqual(
    loaded.state.vehicles.find((a) => a.wing),
    v
  )
})

test('older saves gain one paramotor without renumbering the fleet or moving a parked wing', async () => {
  const sim = await createSim(world, ['p'], 'runner')
  const old = JSON.parse(sim.save())
  delete old.wingRevision
  old.state.vehicles = sim.state.vehicles.filter((a) => !a.wing)
  sim.load(JSON.stringify(old))
  assert.deepEqual(
    sim.state.vehicles.map((v) => v.id),
    [...old.state.vehicles.map((v: { id: string }) => v.id), 'paramotor']
  )
  const v = sim.state.vehicles.find((a) => a.wing)!
  v.x += 2
  sim.load(sim.save())
  assert.equal(sim.state.vehicles.filter((a) => a.wing).length, 1)
  assert.deepEqual(
    sim.state.vehicles.find((a) => a.wing),
    v
  )
})

test('a lake touchdown disables the motor and releases the pilot instead of driving underwater', async () => {
  const { sim, v, p } = await prepare()
  fly(sim, 430, { power: true })
  fly(sim, 1200)
  assert.equal(v.hp, 0)
  assert.ok(sim.wet(v.x, v.z))
  assert.equal(p.vehicle, '')
  assert.ok(p.hp > 0)
})

test('the actual cockpit and world models animate separately, with a clear forward sight line', async () => {
  const { sim, v } = await prepare()
  const frame = vehicle(v.name),
    cab = cockpit(v.name)
  animateWing(frame, v, 0.016)
  const stowed = new T.Box3().setFromObject(frame)
  assert.ok(stowed.max.y < 2)
  fly(sim, 240, { power: true, right: 0.5 })
  for (const model of [frame, cab]) animateWing(model, v, 0.016)
  const box = new T.Box3().setFromObject(frame)
  assert.ok(box.max.y > 7 && box.max.x - box.min.x > 9)
  assert.ok(frame.getObjectByName('pusher')!.rotation.z > 1)
  assert.ok(cab.getObjectByName('toggle1')!.position.y < cab.getObjectByName('toggle-1')!.position.y)
  cab.updateMatrixWorld()
  const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0, 0, -1), 0, 20)
  assert.equal(ray.intersectObject(cab).length, 0)
  assert.notEqual(cab.getObjectByName('pusher'), frame.getObjectByName('pusher'))
})

test('the powered engine draws infected and a building intercepts the wing', async () => {
  const { sim, v, w } = await prepare()
  const listener = sim.spawn({ x: shores.x - 44, z: shores.z, y: v.y })
  listener.kind = 'shambler'
  listener.alert = 0
  fly(sim, 60, { power: true })
  assert.ok(listener.alert > 0)
  sim.state.zombies = []
  fly(sim, 155, { power: true })
  assert.equal(w.landed, false)
  // Isolate an obstacle at wing height, leaving the pilot clear below it.
  const solid = sim.solid.bind(sim)
  sim.solid = (x, y, z) => y > v.y + 5 || solid(x, y, z)
  const yaw = v.yaw
  fly(sim, 1, { power: true })
  assert.ok(v.hp < 100 && w.strike > 0)
  assert.ok(Math.abs(v.yaw - yaw) > 1)
  assert.equal(v.speed, 0)
})

test('a short launch into the mapped shoreline canopy strikes it, a longer climb passes above', async () => {
  const { sim, v, w } = await prepare()
  fly(sim, 300, { power: true })
  for (let i = 0; i < 680 && !w.strike; i++) fly(sim, 1)
  assert.ok(w.strike > 0 && v.hp < 100)
  assert.ok(Math.hypot(v.x + 979.3, v.z - 1321.6) < 6)
  assert.ok(v.y > sim.ground(v.x, v.z) + 2)
  const { sim: high, v: clear } = await prepare()
  fly(high, 1010, { power: true })
  assert.equal(clear.hp, 100)
  assert.ok(clear.z < 1310)
  assert.equal(high.nearWing(clear.x, 150, clear.z), undefined)
})

test('a trunk stops the run while a canopy off the path can catch only the wingtip', async () => {
  const { sim, v, w } = await prepare()
  const x = v.x,
    z = v.z
  v.yaw = 0
  sim.plant([treePost([x, z - 3.5, 8, 2, 0])])
  fly(sim, 72, { forward: 1 })
  assert.ok(w.landed && w.strike > 0)
  assert.ok(v.z > z - 3 && v.hp < 100)
  // Move away from contact and allow takeoff with ample clearance.
  const turn = v.yaw
  fly(sim, 220, { forward: 1 })
  assert.ok(!w.landed && v.yaw === turn && v.z > z)
  // The pilot is more than six metres from the trunk. At this height the
  // outboard fabric alone intercepts the outer part of the measured crown.
  Object.assign(v, { x, z, y: sim.ground(x, z) + 1, yaw: 0, speed: 10 })
  Object.assign(w, { vy: -1.2, brake: 0, bank: 0, throttle: 0 })
  sim.plant([treePost([x + 6, z - 0.2, 11, 2.3, 0])])
  const hp = v.hp
  fly(sim, 1)
  assert.ok(v.hp < hp && v.speed === 0)
})
