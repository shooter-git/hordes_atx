import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { FrontSide, Ray, Vector3, type Mesh } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { City } from '../src/city'
import { clearRoads, inLane } from '../src/clearance'
import { countyGarage, driveCuts, garagePoint, inGarage, stairDoor } from '../src/garagePlan'
import { Batch } from '../src/mesh'
import { bedRim, bedRise, bedTree, inBed, lawnRise, sanAntonioPosts } from '../src/sanAntonioPlan'
import { sanAntonioStreet } from '../src/sanAntonioStreet'
import { createSim, type Simulation } from '../src/sim'
import { profileStreets } from '../src/streetProfiles'
import { signsFor } from '../src/streetSigns'
import { squareTrees } from '../src/wooldridge'
import { grove, trunkFork } from '../src/trees'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
const display = profileStreets(clearRoads(world), world)
const drawn = new Batch()
sanAntonioStreet(drawn, drawn, drawn, city.ground)

async function visit(u: number, v: number) {
  const sim = await createSim(world, ['visitor'])
  sim.state.zombies = []
  sim.state.infiltration = false
  sim.plant(sanAntonioPosts())
  put(sim, u, v)
  return sim
}
function put(sim: Simulation, u: number, v: number) {
  const [x, z] = garagePoint(u, v)
  Object.assign(sim.state.players.visitor, {
    x,
    z,
    y: sim.ground(x, z) + lawnRise(x, z),
    roof: '',
    vy: 0,
  })
}
function head(sim: Simulation, u: number, v: number, seconds = 6) {
  const p = sim.state.players.visitor,
    [x, z] = garagePoint(u, v)
  for (let i = 0; i < seconds * 60 && Math.hypot(x - p.x, z - p.z) > 0.1; i++)
    sim.step({ visitor: { forward: 1, yaw: Math.atan2(x - p.x, p.z - z) } })
  return { left: Math.hypot(x - p.x, z - p.z), at: inGarage(p.x, p.z), y: p.y }
}

test('The raised lawn opens to the sidewalk, holds a walker at its own height and is walled from the street', async () => {
  const sim = await visit(32.4, -12)
  for (const [u, v] of [
    [34, -12],
    [36, -12.4],
    [36.2, -7.2],
    [34, -6.4],
    [32.4, -6.4],
  ]) {
    const { left, y } = head(sim, u, v)
    assert.ok(left < 0.12, `${u}, ${v} is ${left} m off`)
    const [x, z] = garagePoint(u, v)
    assert.ok(Math.abs(y - sim.ground(x, z) - (inBed(u, v) ? bedRise(u) : 0)) < 0.03)
  }
  for (const v of [-7.5, -10, -12.5]) {
    put(sim, 37.6, v)
    const { at } = head(sim, 34, v, 2)
    assert.ok(at[0] > 36.9, `walked through the wall at ${v}`)
  }
})

test('The lawn is drawn where feet stand, and the walls turn vehicles away', () => {
  const surface = new MeshBVH(drawn.geo())
  for (let u = 33.5; u < 36.5; u += 0.5)
    for (let v = -15.5; v < -5.5; v += 0.5) {
      if (
        !inBed(u + 0.3, v - 0.3) ||
        !inBed(u + 0.3, v + 0.3) ||
        Math.hypot(u - bedTree[0], v - bedTree[1]) < 2.6
      )
        continue
      const [x, z] = garagePoint(u, v),
        feet = city.ground(x, z) + lawnRise(x, z)
      const hit = surface.raycastFirst(
        new Ray(new Vector3(x, feet + 3, z), new Vector3(0, -1, 0)),
        FrontSide
      )
      assert.ok(
        hit && hit.point.y - feet > 0.05 && hit.point.y - feet < 0.2,
        `${u}, ${v}: ${hit && hit.point.y - feet}`
      )
    }
  for (const [u, v] of bedRim) assert.ok(city.blocked(...garagePoint(u, v), 0.35))
  // Neither end of the bed leaves a gap that would trap a car on the lawn.
  for (const v of [-4.9, -16.2]) assert.ok(city.blocked(...garagePoint(32.35, v), 1.1))
  for (const { north, a, b } of driveCuts) {
    if (north) continue
    for (let u = 33; u < 40; u += 0.5) assert.ok(!city.blocked(...garagePoint(u, (a + b) / 2), 1.2))
  }
})

test('The corner paths and the stair door stay clear between the crossing and the garage', async () => {
  const sim = await visit(38.5, -20.2)
  for (const [u, v] of [
    [36, -19.6],
    [32.6, -19],
    [32.4, (stairDoor.a + stairDoor.b) / 2],
    [30, (stairDoor.a + stairDoor.b) / 2],
  ])
    assert.ok(head(sim, u, v, 9).left < 0.12, `stopped short of ${u}, ${v}`)
  assert.equal(sim.state.players.visitor.roof, countyGarage)
  const posts = sanAntonioPosts()
  for (const { x, z } of posts) {
    assert.ok(!inLane(display, x, z))
    assert.ok(
      !driveCuts.some((d) => !d.north && inGarage(x, z)[1] > d.mouth[0] && inGarage(x, z)[1] < d.mouth[1])
    )
  }
  // One tree stands in the bed, and the parking plate moved past its end.
  const near = squareTrees.filter(([x, z]) => inBed(...inGarage(x, z)))
  assert.equal(near.length, 1)
  assert.ok(Math.hypot(near[0][0] - posts[0].x, near[0][1] - posts[0].z) < 0.03)
  const signs = signsFor(display, city).map(([x, z]) => inGarage(x, z))
  assert.ok(signs.some(([u, v]) => Math.hypot(u - 37.15, v + 16.5) < 0.05))
  assert.ok(!signs.some(([u, v]) => inBed(u, v)))
})

test('The flared trunk closes on the first fork of the tree that is drawn', (t) => {
  // Skip rasterizing the shared leaf texture in this CPU geometry check.
  const ctx = { beginPath() {}, moveTo() {}, quadraticCurveTo() {}, stroke() {}, ellipse() {}, fill() {} }
  const old = Object.getOwnPropertyDescriptor(globalThis, 'document')
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { createElement: () => ({ getContext: () => ctx }) },
  })
  t.after(() => {
    if (old) Object.defineProperty(globalThis, 'document', old)
    else Reflect.deleteProperty(globalThis, 'document')
  })
  const [tree] = squareTrees.filter(([x, z]) => inBed(...inGarage(x, z)))
  const limbs = (grove([tree], city.ground).children[0] as Mesh).geometry.getAttribute('base')
  const fork = trunkFork(tree),
    [x, z] = tree
  for (const [k, d] of [x + fork.x, city.ground(x, z) + fork.y, z + fork.z].entries())
    assert.ok(Math.abs(limbs.getComponent(1, k) - d) < 0.001)
})

test('The infected walk round the bed wall to a player in the stair or on the lawn', async () => {
  const sim = await visit(35, -12)
  const p = sim.state.players.visitor
  const chase = (u: number, v: number) => {
    sim.state.zombies = []
    const [x, z] = garagePoint(u, v)
    const m = sim.spawn({ x, z, y: sim.ground(x, z) })
    Object.assign(m, { kind: 'shambler', alert: 60, climb: 0 })
    for (let i = 0; i < 45 * 60; i++) {
      p.hp = 100
      m.alert = 60
      sim.step({ visitor: {} })
      if (m.attack > 0) return
    }
    assert.fail(`stopped at ${inGarage(m.x, m.z).map((t) => t.toFixed(2))}`)
  }
  for (const [u, v] of [
    [40, -9],
    [38.3, -14],
    [38.3, -5.6],
  ]) {
    put(sim, 35, -12)
    chase(u, v)
    put(sim, 29.6, -10)
    Object.assign(p, { y: 30.6, roof: countyGarage })
    chase(u, v)
  }
})

test('Players and vehicles saved where the wall and the tree now stand come back clear of them', async () => {
  const sim = await visit(35, -12)
  const van = sim.state.vehicles[0]
  for (const [u, v] of [
    [36.85, -9],
    [35.2, -5.6],
    [35.05, -8.6],
    [35, -12],
  ]) {
    const [x, z] = garagePoint(u, v),
      y = sim.ground(x, z)
    Object.assign(sim.state.players.visitor, { x, z, y, roof: '', vy: 0 })
    Object.assign(van, { x, z, y })
    sim.load(sim.save())
    const p = sim.state.players.visitor
    assert.ok(!city.blocked(p.x, p.z), `${u}, ${v}`)
    for (let i = 0; i < 30; i++) sim.step({ visitor: {} })
    assert.ok(Math.abs(p.y - sim.ground(p.x, p.z) - lawnRise(p.x, p.z)) < 0.03)
    const before = { x: p.x, z: p.z }
    const best = [0, 1, 2, 3].map((k) => {
      Object.assign(p, before)
      for (let i = 0; i < 60; i++) sim.step({ visitor: { forward: 1, yaw: (k * Math.PI) / 2 } })
      return Math.hypot(p.x - before.x, p.z - before.z)
    })
    assert.ok(Math.max(...best) > 1.5, `held fast at ${u}, ${v}`)
    if (u > 36 || v === -5.6)
      assert.ok(!city.blocked(sim.state.vehicles[0].x, sim.state.vehicles[0].z, 0.8))
  }
})

test('The street work stays light and draws finite, upward ground', () => {
  assert.ok(drawn.idx.length / 3 < 9000, `${drawn.idx.length / 3} triangles`)
  assert.ok(drawn.pos.every(Number.isFinite))
})
