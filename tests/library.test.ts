import { createSim } from '../src/sim'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import type { World } from '../src/world'
import { archive } from '../src/library'
import { librarySite } from '../src/librarySite'
import { campusLibrary as point, stacks, refineLibrary } from '../src/libraryPlan'
import { cutGrade } from '../src/fountainCut'
import plaza from '../src/data/plaza.json'
import { coarseIndices } from '../src/terrainBands'
import { pavilion } from '../src/extension'
import { pavilionTop, houses } from '../src/extensionPlan'
const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(w)
const site = w.buildings.find((b) => b.id === stacks)!
function down(m: T.Mesh, u: number, v: number, y = 80) {
  const [x, z] = point(u, v)
  return new T.Raycaster(new T.Vector3(x, y, z), new T.Vector3(0, -1, 0)).intersectObject(m)[0]?.point.y
}
test('teaching center and library keep distinct elevations, four blades and a recessed court', () => {
  for (const high of [false, true]) {
    const g = new Batch()
    archive(site, g, high)
    assert.equal(g.uv.filter((u) => u < -5000).length / 4, 264)
    const m = g.mesh()
    assert.ok(g.pos.every(Number.isFinite))
    for (const [u, v, h] of [
      [14, 44, 56.45],
      [28, 3, 58.41],
      [71, 69, 57.49],
      [107, 83, 57.49],
      [47, 39, 36.96],
      [92, 87, 61.55],
      [36.3, 79, 61.03],
      [54, 18, 61.03],
      [82.6, 130, 61.03],
      [129, 57, 61.03],
    ]) {
      const top = down(m, u, v)
      assert.ok(Math.abs(top - h) < 0.1, [u, v, h, top].join())
    }
  }
})
test('the elevated crossing leaves 21st open under its slab', () => {
  const g = new Batch()
  librarySite(g, city.ground, true)
  assert.ok(g.pos.every(Number.isFinite))
  const mesh = g.mesh()
  for (let u = 39.9; u < 45; u += 0.5) {
    const [x, z] = point(u, -14)
    assert.ok(!city.blocked(x, z, 1.51))
    assert.ok(Math.abs(down(mesh, u, -14) - 42.8) < 0.01)
    const eye = city.ground(x, z)
    const y = new T.Raycaster(new T.Vector3(x, eye + 0.73, z), new T.Vector3(0, 1, 0)).intersectObject(
      mesh
    )[0]?.point.y
    assert.ok(y - eye > 4.7 && y - eye < 6, [u, y, eye].join())
  }
  for (const v of [-4.95, -23.45]) assert.ok(city.blocked(...point(42.33, v), 0.2))
})
test('the retaining wall separates the plaza from the low windows at both terrain resolutions', () => {
  const g = new T.PlaneGeometry(240, 240, 24, 24)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = 140 + (i % 25) * 10,
      z = -960 + Math.floor(i / 25) * 10
    p.setXYZ(i, x, city.ground(x, z) - 0.085, z)
  }
  g.computeVertexNormals()
  const coarse = coarseIndices(24, 24, (i, j) => refineLibrary(140 + 10 * i, -960 + 10 * j))
  const low = cutGrade(g, coarse, plaza.pieces, plaza.ring, 30.48)
  const material = new T.MeshBasicMaterial({ side: T.DoubleSide })
  for (const indices of [g.index!, new T.Uint16BufferAttribute(low, 1)]) {
    g.setIndex(indices)
    const m = new T.Mesh(g, material)
    for (const u of [133.72, 134, 135, 137]) {
      for (const v of [78, 96, 100.98]) {
        const top = city.ground(...point(u, v))
        assert.ok(down(m, u, v) < top, [u, v, top].join())
      }
    }
    for (let u = 71; u <= 94; u++) {
      assert.ok(Math.abs(down(m, u, u - 57) - 30.48) < 0.01)
      assert.ok(city.blocked(...point(u, u - 57)))
      assert.ok(!city.blocked(...point(u, u - 64.5)))
      const walk = city.ground(...point(u, u - 64.5))
      assert.ok(walk > 34.7 && walk < 36.4, [u, walk].join())
    }
  }
})
test('the six garden pavilions use the same low crest for geometry and line of sight', () => {
  let count = 0
  for (const b of w.buildings) {
    if (!houses.has(b.id)) continue
    count++
    const [x, z] = b.p.reduce(([x, z], [a, c]) => [x + a / 4, z + c / 4], [0, 0])
    const h = pavilionTop(b.id)
    const g = new Batch()
    assert.ok(pavilion(b, city.ground(x, z), g, false))
    assert.ok(Math.abs(Math.max(...g.pos.filter((_, i) => i % 3 === 1)) - h) < 0.01)
    for (const y of [h - 0.19, h + 0.19])
      assert.equal(city.visible({ x: x - 2, y, z }, { x: x + 2, y, z }), y > h)
  }
  assert.equal(count, 6)
})

test('older campus saves recover parked and occupied carts plus visitors below the paving once', async () => {
  const sim = await createSim(w, ['a', 'b'])
  const spot = sim.pos(...point(68.5, 14.5))
  const c = sim.state.vehicles.find((v) => v.name === 'Golf cart')!
  assert.ok(c)
  const id = c.id
  Object.assign(c, spot, { y: spot.y - 2.93 })
  Object.assign(sim.state.players.b, sim.pos(...point(42.53, -31)))
  sim.load(sim.save())
  const cart = sim.state.vehicles.find((v) => v.id === id)!
  assert.equal(cart.x, spot.x)
  assert.equal(cart.y, spot.y)
  assert.ok(!sim.blocked(sim.state.players.b.x, sim.state.players.b.z))
  Object.assign(cart, { driver: 'a', y: spot.y - 2.93 })
  Object.assign(sim.state.players.a, spot, { vehicle: id, y: spot.y - 2.93 })
  Object.assign(sim.state.players.b, spot, { y: spot.y - 1 })
  sim.load(sim.save())
  assert.equal(sim.state.players.a.y, spot.y)
  assert.equal(sim.state.players.b.y, spot.y)
  const saved = sim.save()
  sim.load(saved)
  assert.equal(sim.save(), saved)
})
test('the walk and both bridge lanes remain free past the lamp and the tree line', () => {
  for (let u = 0; u <= 138; u += 0.15)
    for (const v of [-13.1, -3.37 + 0.0052 * u]) {
      const [x, z] = point(u, v)
      assert.ok(!city.blocked(x, z, v < -10 ? 1.66 : 0.35), [u, v].join())
    }
  for (const [u, v] of [
    [42.55, -31],
    [129.87, 42.05],
    [36.3, 98],
    [82.05, 120],
    [129, 40],
    [65, -1.9],
  ]) {
    assert.ok(city.blocked(...point(u, v)))
  }
})

test('Speedway paving reaches the eastern walk and the Welcome Center apron clears grade', () => {
  for (const near of [false, true]) {
    const g = new Batch()
    librarySite(g, city.ground, near)
    const m = g.mesh()
    for (const [u, v] of [
      [137, 78],
      [137, 79],
      [149, -4],
      [151, -5],
      [154, -8],
      [159.6, -5],
      [159.6, -1.9],
    ]) {
      const above = down(m, u, v, 36) - city.ground(...point(u, v))
      assert.ok(above > 0.01 && above < 0.16, [u, v, above].join())
    }
  }
})
