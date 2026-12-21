import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { DoubleSide, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { createSim, type Simulation } from '../src/sim'
import { corridor } from '../src/corridor'
import { Batch } from '../src/mesh'
import { countyGarage, driveCuts, garagePoint, halfLength, halfWidth, inGarage } from '../src/garagePlan'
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
// The northeast stair: in from the San Antonio entrance, up every flight to
// the raised pad, out at a middle floor on the way down, and back to the street.
test('The northeast stair climbs from the San Antonio level to the pad and back, landing by landing', async () => {
  const sim = await approach(driveCuts[2])
  const meshes = model(sim)
  walk(sim, ...station(driveCuts[2], 6), meshes)
  const deck = walk(sim, 29.5, -9, meshes)
  assert.ok(Math.abs(deck - 30.62) < 0.05, 'San Antonio deck at ' + deck)
  const storey = (up: boolean) => {
    const flights: [number, number][] = [
      [30.08, -12.3],
      [30.08, -16.3],
      [28.95, -16.3],
      [28.95, -12.3],
    ]
    for (const [u, v] of up ? flights : flights.reverse()) walk(sim, u, v, meshes)
  }
  for (let floor = 1; floor <= 4; floor++) {
    storey(true)
    const y = sim.state.players.visitor.y
    assert.ok(Math.abs(y - (30.58 + 3.05 * floor)) < 0.05, 'landing ' + floor + ' at ' + y)
  }
  const pad = walk(sim, 30, -6, meshes)
  assert.ok(Math.abs(pad - 42.77) < 0.02, 'pad at ' + pad)
  walk(sim, 30, -1, meshes)
  const { x, y, z } = sim.state.players.visitor
  sim.load(sim.save())
  assert.deepEqual([sim.state.players.visitor.x, sim.state.players.visitor.y, sim.state.players.visitor.z], [x, y, z])
  walk(sim, 30.08, -12.3, meshes)
  for (let floor = 3; floor >= 1; floor--) {
    walk(sim, 28.95, -12.3, meshes)
    storey(false)
    walk(sim, 30.08, -12.3, meshes)
    if (floor !== 1) continue
    // Step out onto level 2 of the north deck and back into the well.
    const level = walk(sim, 29.5, -9, meshes)
    assert.ok(Math.abs(level - 33.67) < 0.05, 'level 2 at ' + level)
    walk(sim, 30.08, -12.3, meshes)
  }
  walk(sim, 28.95, -12.3, meshes)
  storey(false)
  const back = walk(sim, 29.5, -9, meshes)
  assert.ok(Math.abs(back - 30.62) < 0.05, 'back on the San Antonio deck at ' + back)
  walk(sim, ...station(driveCuts[2], 6), meshes)
  walk(sim, ...station(driveCuts[2], -6), meshes)
  assert.equal(sim.state.players.visitor.roof, '')
})
