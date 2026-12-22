import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { DoubleSide, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { createSim, type Simulation } from '../src/sim'
import { corridor } from '../src/corridor'
import { Batch } from '../src/mesh'
import {
  countyGarage,
  driveCuts,
  garagePoint,
  garageWalk,
  halfLength,
  halfWidth,
  inGarage,
} from '../src/garagePlan'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const block = world.buildings.find((b) => b.id === countyGarage)!
const down = new Vector3(0, -1, 0)
type Drive = (typeof driveCuts)[number]
function station(cut: Drive, depth: number, offset = 0): [number, number] {
  const t = (cut.a + cut.b) / 2 + offset
  return cut.north ? [t, -halfLength + depth] : [halfWidth - depth, t]
}
async function approach(cut: Drive) {
  const sim = await createSim(world, ['visitor'])
  sim.state.zombies = []
  sim.state.infiltration = false
  const [x, z] = garagePoint(...station(cut, -6))
  Object.assign(sim.state.players.visitor, { x, z, y: sim.ground(x, z) })
  return sim
}
function model(sim: Simulation) {
  return [true, false].map((near) => {
    const g = new Batch()
    corridor(block, g, new Batch(), sim.access.find((a) => a.id === countyGarage)!.y, sim.ground, near)
    return new MeshBVH(g.geo())
  })
}
function walk(sim: Simulation, u: number, v: number, meshes: MeshBVH[]) {
  const [x, z] = garagePoint(u, v)
  const p = sim.state.players.visitor
  const where = () =>
    inGarage(p.x, p.z)
      .map((k) => k.toFixed(2))
      .join() +
    ', y=' +
    p.y.toFixed(2)
  const distance = () => Math.hypot(x - p.x, z - p.z)
  for (let i = 0; i < 600 && distance() > 0.08; i++) {
    const yaw = Math.atan2(x - p.x, p.z - z)
    const eye = new Vector3(p.x, p.y + 1.62, p.z)
    const before = p.y
    sim.step({ visitor: { forward: 1, yaw, sprint: true } })
    const here = where()
    assert.doesNotMatch(sim.prompt('visitor'), /enter garage|return to lobby/i)
    assert.equal(p.inside, '', 'switched to an isolated interior at ' + here)
    assert.ok(Math.abs(p.y - before) < 0.16, 'vertical jump at ' + here)
    assert.ok(!sim.solid(p.x, p.y + 1.62, p.z), 'head inside collision at ' + here)
    const direction = new Vector3(p.x, p.y + 1.62, p.z).sub(eye)
    const travel = direction.length()
    const path = new Ray(eye, direction.normalize())
    const [a, b] = inGarage(p.x, p.z)
    for (const mesh of meshes) {
      assert.ok(!mesh.raycastFirst(path, DoubleSide, 0, travel), 'crosses a rendered wall at ' + here)
      if (Math.abs(a) > halfWidth - 0.24 || Math.abs(b) > halfLength - 0.24) continue
      const foot = mesh.raycastFirst(new Ray(new Vector3(p.x, p.y + 1.7, p.z), down), DoubleSide)
      assert.ok(
        foot && Math.abs(foot.point.y - p.y) < 0.145,
        'deck mismatch at ' + here + ' vs ' + foot?.point.y
      )
    }
  }
  assert.ok(distance() < 0.09, 'blocked at ' + where() + ' approaching ' + [u, v])
  return p.y
}
test('All four garage openings admit a walker, with no entry interaction or hidden wall', async () => {
  const sim = await approach(driveCuts[0])
  const meshes = model(sim)
  const saved = sim.save()
  for (const cut of driveCuts)
    for (const offset of [0, -0.64, 0.64]) {
      sim.load(saved)
      const [x, z] = garagePoint(...station(cut, -6, offset))
      Object.assign(sim.state.players.visitor, { x, z, y: sim.ground(x, z) })
      walk(sim, ...station(cut, 7, offset), meshes)
      walk(sim, ...station(cut, -6, offset), meshes)
    }
})
test('A walker can cross the San Antonio end and exit via the other bay', async () => {
  const sim = await approach(driveCuts[2])
  const meshes = model(sim)
  walk(sim, ...station(driveCuts[2], halfWidth - 24), meshes)
  walk(sim, ...station(driveCuts[3], halfWidth - 24), meshes)
  walk(sim, ...station(driveCuts[3], -6), meshes)
  assert.equal(sim.state.players.visitor.inside, '')
  assert.equal(sim.state.players.visitor.roof, '')
})
// Each lap turns south at the west end and north one level higher at the east end.
for (const [cut, laps] of [
  [driveCuts[2], 3],
  [driveCuts[0], 6],
] as const)
  test('Walk from driveway ' + cut.id + ' to the top and retain each level on reload', async () => {
    const sim = await approach(cut)
    const meshes = model(sim)
    if (cut.north) walk(sim, ...station(cut, halfLength - 8), meshes)
    else {
      walk(sim, ...station(cut, halfWidth - 24), meshes)
      walk(sim, 24, -8, meshes)
    }
    for (let level = laps - 1; level >= 0; level--) {
      walk(sim, -24, -8, meshes)
      walk(sim, -24, 8, meshes)
      walk(sim, 24, 8, meshes)
      const h = walk(sim, 24, -8, meshes)
      assert.ok(Math.abs(h - (39.77 - 3.05 * level)) < 0.1, 'height at level ' + level + ' is ' + h)
      const { x, y, z } = sim.state.players.visitor
      sim.load(sim.save())
      const p = sim.state.players.visitor
      assert.deepEqual([p.x, p.y, p.z], [x, y, z])
    }
    if (!cut.north) return
    // The other Tenth Street entrance meets the next deck up the hill.
    for (let level = 1; level <= 5; level++) {
      walk(sim, 24, 8, meshes)
      walk(sim, -24, 8, meshes)
      walk(sim, -24, -8, meshes)
      walk(sim, 24, -8, meshes)
    }
    walk(sim, ...station(driveCuts[1], halfLength - 8), meshes)
    walk(sim, ...station(driveCuts[1], -6), meshes)
    assert.equal(sim.state.players.visitor.roof, '')
  })
// The northeast stair. From a floor landing at the south end the west flight
// climbs north and the street-side flight climbs back.
const west = 29.22,
  east = 30.5
const floors = [30.62, 33.67, 36.72, 39.77, 42.77]
const flights: [number, number][] = [
  [west, -12.2],
  [west, -16.7],
  [east, -16.7],
  [east, -12.2],
]
const outside: [number, number] = [34.2, -9.95]
const aisle: [number, number] = [29.6, -9.6]
function climb(sim: Simulation, meshes: MeshBVH[], up: boolean) {
  for (const [u, v] of up ? flights : [...flights].reverse()) walk(sim, u, v, meshes)
}
// Out onto the deck, a few metres along it, and back to the stair.
function visit(sim: Simulation, meshes: MeshBVH[], floor: number, back = true) {
  const y = walk(sim, ...aisle, meshes)
  assert.ok(Math.abs(y - floors[floor]) < 0.05, 'floor ' + floor + ' at ' + y)
  walk(sim, floor === 4 ? 29.6 : 24, -7.5, meshes)
  if (floor === 4) walk(sim, 29.95, -1, meshes)
  if (back) walk(sim, ...aisle, meshes)
}
test('A walker enters from the sidewalk, leaves the stair at every floor, reaches the paramotor and walks down', async () => {
  const sim = await approach(driveCuts[2])
  const meshes = model(sim)
  const p = sim.state.players.visitor
  const [x, z] = garagePoint(...outside)
  Object.assign(p, { x, z, y: sim.ground(x, z) })
  assert.equal(p.roof, '')
  walk(sim, ...aisle, meshes)
  assert.equal(p.roof, countyGarage)
  for (let floor = 0; floor < 4; floor++) {
    visit(sim, meshes, floor)
    climb(sim, meshes, true)
  }
  visit(sim, meshes, 4, false)
  // Through the divider to the long roof and across to the paramotor.
  walk(sim, 29.95, 3, meshes)
  walk(sim, 23.5, 9, meshes)
  walk(sim, -21, 9, meshes)
  assert.ok(
    sim.state.vehicles.some((v) => v.name === 'Paramotor' && Math.hypot(v.x - p.x, v.z - p.z) < 4)
  )
  walk(sim, 23.5, 9, meshes)
  walk(sim, 29.95, 3, meshes)
  for (let floor = 4; floor > 0; floor--) {
    visit(sim, meshes, floor)
    climb(sim, meshes, false)
  }
  visit(sim, meshes, 0)
  walk(sim, ...outside, meshes)
  assert.equal(p.roof, '')
})
test('Jumping on the stair never drops a player below the flights, and every floor still lets them out', async () => {
  const sim = await approach(driveCuts[2])
  const p = sim.state.players.visitor
  let seed = 7
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647
  for (const jump of [0, 0.1])
    for (let run = 0; run < 60; run++) {
      const floor = run % 5
      const [x, z] = garagePoint(29 + random() * 1.8, -12.2)
      Object.assign(p, { x, z, y: floors[floor], roof: countyGarage, vy: 0, hp: 100 })
      let yaw = 0
      for (let i = 0; i < 400; i++) {
        if (i % 25 === 0) yaw = 0.312 + (Math.PI / 2) * Math.floor(random() * 4) + random() - 0.5
        sim.step({ visitor: { forward: 1, yaw, sprint: true, jump: random() < jump } })
        const [u, v] = inGarage(p.x, p.z)
        const here = [u, v, p.y].map((k) => k.toFixed(2)).join()
        if (u > halfWidth - 0.5) break
        assert.equal(p.roof, countyGarage, 'fell through at ' + here)
        assert.notEqual(garageWalk(p.x, p.z, p.y, sim.ground), undefined, 'no floor at ' + here)
      }
      // From wherever that ended, walk straight out of the nearest landing.
      const end = inGarage(p.x, p.z)
      if (end[1] > -11.5 || end[1] < -17.9 || end[0] < 28.6) continue
      for (let i = 0; i < 60; i++) sim.step({ visitor: {} })
      const [u, v] = inGarage(p.x, p.z)
      if (v < -12.6) {
        if (v < -15.9 && u > 29.6 && u < 30.2) walk(sim, west, -16.7, [])
        walk(sim, inGarage(p.x, p.z)[0] < 29.8 ? west : east, -12.2, [])
      }
      walk(sim, ...aisle, [])
    }
})
test('The flights fill the stairwell: treads reach both walls and only a narrow railed slot divides them', async () => {
  const sim = await approach(driveCuts[2])
  const mesh = model(sim)[0]
  for (let floor = 0; floor < 4; floor++)
    for (const [v, half] of [
      [-13.4, 0.3],
      [-14.2, 0.5],
      [-15, 0.7],
    ]) {
      let open = 0
      for (let u = 28.62; u < 31.18; u += 0.02) {
        const [x, z] = garagePoint(u, v)
        // Look down from above each flight at this station.
        const top = floors[floor] - 0.04 + (u < 29.9 ? half * 1.525 : (2 - half) * 1.525) + 0.4
        const hit = mesh.raycastFirst(new Ray(new Vector3(x, top, z), down), DoubleSide)
        if (!hit || hit.distance > 0.62) open += 0.02
      }
      assert.ok(open < 0.2, 'gap of ' + open.toFixed(2) + ' m at floor ' + floor + ', v ' + v)
      const stands = (u: number, y: number) => garageWalk(...garagePoint(u, v), y) !== undefined
      const lower = floors[floor] + half * 1.525,
        upper = floors[floor] + (2 - half) * 1.525
      assert.ok(stands(28.9, lower) && stands(29.55, lower), 'west flight too narrow')
      assert.ok(stands(30.25, upper) && stands(30.82, upper), 'street-side flight too narrow')
    }
})
test('The infected climb after a player from the sidewalk to every floor, and come back down to the street', async () => {
  const sim = await approach(driveCuts[2])
  const p = sim.state.players.visitor
  const chase = (from: [number, number, number], to: [number, number, number], seconds: number) => {
    const place = ([u, v, y]: [number, number, number]) => {
      const [x, z] = garagePoint(u, v)
      const indoors = u < halfWidth
      return { x, z, y: indoors ? y : sim.ground(x, z), roof: indoors ? countyGarage : '' }
    }
    Object.assign(p, place(to), { vy: 0 })
    sim.state.zombies = []
    const { roof, ...spot } = place(from)
    const m = sim.spawn(spot)
    Object.assign(m, { roof, kind: 'shambler', alert: 60, climb: 0 })
    for (let i = 0; i < seconds * 60; i++) {
      Object.assign(p, { hp: 100 })
      m.alert = 60
      sim.step({ visitor: {} })
      if (m.attack > 0) return
    }
    const [u, v] = inGarage(m.x, m.z)
    assert.fail(`from ${from} to ${to}: stopped at ${u.toFixed(2)}, ${v.toFixed(2)}, y ${m.y.toFixed(2)}`)
  }
  for (let floor = 0; floor < 5; floor++) {
    const spot: [number, number, number] = [29.6, -8.5, floors[floor]]
    chase([35, -13, 0], spot, 20 + floor * 25)
    chase(spot, [35, -13, 0], 20 + floor * 25)
  }
})
test('A save made under the decks or between the old flights puts its player back on a floor', async () => {
  const sim = await approach(driveCuts[2])
  for (const [u, v, y, roof] of [
    [28.91, -13.27, 30.17, ''],
    [30.82, -17.06, 29.89, ''],
    [29.57, -16.71, 32.1, countyGarage],
    [30.08, -14.2, 31.4, countyGarage],
    [28.95, -14.2, 32.9, countyGarage],
  ] as const) {
    const [x, z] = garagePoint(u, v)
    Object.assign(sim.state.players.visitor, { x, z, y, roof, vy: 0 })
    sim.load(sim.save())
    const p = sim.state.players.visitor
    assert.equal(p.roof, countyGarage)
    const floor = garageWalk(p.x, p.z, p.y, sim.ground)
    assert.ok(floor !== undefined && Math.abs(floor - p.y) < 0.1, `${[u, v, y]} is left at ${p.y}`)
    const kept = { ...p }
    sim.load(sim.save())
    assert.deepEqual(sim.state.players.visitor, kept)
    if (inGarage(p.x, p.z)[1] > -17.9)
      walk(sim, p.y > 31.5 ? east : west, p.y > 31.5 && p.y < 32.4 ? -16.7 : -12.2, [])
  }
})
