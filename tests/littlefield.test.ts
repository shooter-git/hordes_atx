import gardens from '../src/data/gardens.json'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { Batch } from '../src/mesh'
import { City, within } from '../src/city'
import { campusPoint } from '../src/mulvaPlan'
import { churchPoint, churchId, cornerTrees, belfry, churchTop } from '../src/churchPlan'
import { church } from '../src/ucc'
import { littlefield } from '../src/littlefield'
import { fountainPoint, waterLevel, pool } from '../src/fountainPlan'
import { fountainCut } from '../src/fountainCut'
import { refineCampus } from '../src/hallsPlan'
import { coarseIndices } from '../src/terrainBands'
import { approachesOfMall } from '../src/approach'
import { clearRoads, inLane } from '../src/clearance'
import { profileStreets } from '../src/streetProfiles'
import { createSim } from '../src/sim'
import type { World, Point } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
const display = profileStreets(clearRoads(world), world)
function down(mesh: T.Mesh, x: number, z: number) {
  return new T.Raycaster(new T.Vector3(x, 100, z), new T.Vector3(0, -1, 0)).intersectObject(mesh)[0]
    ?.point.y
}
test('both campus terrain resolutions preserve the original triangles outside the lower pool', () => {
  const g = new T.PlaneGeometry(240, 240, 24, 24)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = -100 + (i % 25) * 10,
      z = -1200 + Math.floor(i / 25) * 10
    p.setXYZ(i, x, city.ground(x, z) - (inLane(display, x, z) ? 0.33 : 0.085), z)
  }
  g.computeVertexNormals()
  const material = new T.MeshBasicMaterial({ side: T.DoubleSide })
  const original = new T.Mesh(g.clone(), material)
  const coarse = coarseIndices(24, 24, (i, j) => refineCampus(i * 10 - 100, j * 10 - 1200))
  const low = fountainCut(g, coarse)
  for (const level of [g.index!, new T.Uint16BufferAttribute(low, 1)]) {
    g.setIndex(level)
    const tile = new T.Mesh(g, material)
    let area = 0
    const pos = g.attributes.position
    for (let i = 0; i < level.count; i += 3) {
      const a = level.getX(i),
        b = level.getX(i + 1),
        c = level.getX(i + 2)
      const ax = pos.getX(a),
        az = pos.getZ(a)
      area += ((pos.getZ(b) - az) * (pos.getX(c) - ax) - (pos.getX(b) - ax) * (pos.getZ(c) - az)) / 2
    }
    assert.ok(Math.abs(area - 57600) < 0.001)
    const sample: Point[] = [
      [57.869, -1018.466],
      [29.469, -1001.125],
    ]
    for (let z = -1029.61; z < -1006; z += 1.13)
      for (let x = 20.36; x < 53; x += 1.17) sample.push([x, z])
    for (const [x, z] of sample) {
      const expected = within(x, z, pool) ? 40.82 : down(original, x, z)
      assert.ok(Math.abs(expected - down(tile, x, z)) < 0.0001, [x, z].join())
    }
  }
})
test('level water and stepped spillway meet below the raised bronze group', () => {
  const g = new Batch()
  littlefield(g, city.ground)
  assert.ok(g.pos.every(Number.isFinite))
  const model = g.mesh()
  for (const point of [
    [0, 0],
    [-6, -2],
    [5, 4],
  ])
    assert.ok(Math.abs(down(model, ...fountainPoint(point[0], point[1])) - (waterLevel - 0.081)) < 0.002)
  for (const [v, y] of [
    [-7.6, 41.55],
    [-8.38, 41.864],
    [-9.12, 42.178],
  ])
    assert.ok(Math.abs(down(model, ...fountainPoint(0, v)) - y) < 0.005)
  const peak = Math.max(...g.pos.filter((_, i) => i % 3 === 1))
  assert.ok(Math.abs(peak - 48) < 0.11)
  assert.ok(g.pos[g.pos.indexOf(peak) + 1] < -1032)
})
test('open water remains visible over the terrain cut and the two thin wings block movement and sight', () => {
  const at = (u: number, v: number, y: number) => ({ ...city.pos(...fountainPoint(u, v)), y })
  assert.ok(city.visible(at(-5, 0, 41.24), at(5, 0, 41.24)))
  for (const side of [-1, 1]) {
    const u = 12 * side
    assert.ok(city.blocked(...fountainPoint(u, -21.5)))
    assert.ok(!city.visible(at(u, -23, 44.4), at(u, -19, 44.4)))
    assert.ok(city.visible(at(u, -23, 45), at(u, -19, 45)))
  }
  for (const [x, z] of [
    [36.5797, -1006.9551],
    [44.3, -1033.58],
    [31.52, -1035.01],
    [59.04462, -1037.55123],
    [17.85006, -1041.31499],
  ])
    assert.ok(!city.blocked(x, z))
  assert.ok(city.blocked(36.5854, -1007.455))
})
test('the spire and five gable ridges retain surveyed heights at both distances', () => {
  const b = world.buildings.find((b) => b.id === churchId)!
  for (const near of [true, false]) {
    const g = new Batch()
    church(g, b, near)
    const mesh = g.mesh()
    assert.ok(g.pos.every(Number.isFinite))
    for (const [u, v, h] of [
      [...belfry, 75.45],
      [30.55, -4, 55.9],
      [16, 17.42, 55.89],
      [8.25, 25.8, 55.85],
      [3.42, 3.6, 49.8],
      [20, -9.9, 49.15],
    ]) {
      const p = churchPoint(u, v)
      assert.ok(Math.abs(down(mesh, ...p) - h) < 0.052, [u, v, h, down(mesh, ...p)].join())
      assert.ok(Math.abs(churchTop(...p) - h) < 0.01)
    }
  }
  for (const [u, v] of [
    [24.2, -13.65],
    [8, 27.68],
  ])
    assert.ok(city.blocked(...churchPoint(u, v)))
})
test('courtyard treads and both landings follow the walks up from 21st', () => {
  const g = new Batch(),
    lawn = new Batch()
  approachesOfMall(g, lawn, city.ground)
  const mesh = g.mesh()
  for (const [u, v, h] of [
    [147, 15, 41.6],
    [139, 28, 42.73],
    [138, 14, 40.76],
  ]) {
    const p = campusPoint(u, v)
    assert.ok(!city.blocked(...p))
    assert.ok(Math.abs(city.ground(...p) - h) < 0.01)
    assert.ok(Math.abs(down(mesh, ...p) - h) < 0.102)
  }
  for (const [u, v, du] of [
    [144.4, 15, 1.6],
    [146, 28, -3.2],
  ]) {
    let prior = 0
    for (let i = 0; i <= 100; i++) {
      const p = campusPoint(u + (i * du) / 100, v),
        y = city.ground(...p)
      assert.ok(y >= prior - 1e-6 && !city.blocked(...p))
      assert.ok(Math.abs(down(mesh, ...p) - y) < 0.24)
      prior = y
    }
  }
})
test('street planting, the shelter and crossing gap leave the intersection clear', () => {
  for (const p of cornerTrees) assert.ok(!inLane(display, ...p) && !city.blocked(...p, 0.19), p.join())
  assert.ok(city.blocked(...campusPoint(126.45, 20.24)))
  assert.ok(!city.blocked(...campusPoint(110, -10.63)))
})
test('old saves relocate actors in new stone walls and preserve clear positions', async () => {
  const sim = await createSim(world, ['a', 'b'])
  const [a, b] = Object.values(sim.state.players)
  Object.assign(a, sim.pos(...fountainPoint(-12, -21.5)))
  Object.assign(b, sim.pos(...fountainPoint(0, 12.13)))
  const prior = JSON.stringify(b)
  const save = sim.save()
  sim.load(save)
  const actors = Object.values(sim.state.players)
  assert.ok(!sim.blocked(actors[0].x, actors[0].z))
  assert.equal(JSON.stringify(actors[1]), prior)
})

test('the joined Mall paving keeps the centre of every included walk continuous', () => {
  const { paths, junction } = gardens
  assert.equal(junction.used.length, 27)
  const g = new Batch()
  for (const face of junction.stone) g.cap(face as Point[], 1, 0xffffff)
  const mesh = g.mesh()
  for (const k of junction.used) {
    const p = paths[k].p
    for (let j = 1; j < p.length; j++) {
      const [x, z] = p[j - 1],
        [a, b] = p[j]
      for (let i = 0; i < 16; i++) {
        const t = (i + 0.5) / 16
        assert.ok(Math.abs(down(mesh, x + (a - x) * t, z + (b - z) * t) - 1) < 1e-8, paths[k].id.toString())
      }
    }
  }
})
