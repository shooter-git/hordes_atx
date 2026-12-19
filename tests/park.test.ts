import { createSim } from '../src/sim'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import type { World } from '../src/world'
import { countyPoint as point, civicBlock } from '../src/civicGrade'
import { coarseIndices } from '../src/terrainBands'
import { squareTerrain } from '../src/squareTerrain'
import { bandstandMesh } from '../src/bandstand'
import { guadalupeTenthExterior, guadalupeTenthDisplays } from '../src/guadalupeTenth'
import { corridor } from '../src/corridor'
import { diagonalWalk } from '../src/wooldridge'
import park from '../src/data/wooldridgePark.json'
const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(w)
const raw = new City({ ...w, buildings: [] })
const site = w.buildings.find((b) => b.id === civicBlock)!
function down(m: T.Mesh, u: number, v: number, y = 82) {
  const [x, z] = point(u, v)
  return new T.Raycaster(new T.Vector3(x, y, z), new T.Vector3(0, -1, 0)).intersectObject(m)[0]?.point.y
}
test('Sweatt wings step back above the side pavilions and the raised doors meet the landing', () => {
  for (const near of [true, false]) {
    const g = new Batch()
    corridor(site, g, new Batch(), 0, city.ground, near)
    const m = g.mesh()
    for (const [u, v, h] of [
      [96.1, -6, 46.86],
      [96.1, 16, 46.86],
      [90, 5, 54.83],
      [80, 5, 60.16],
      [66.7, 3, 63.22],
    ]) {
      const y = down(m, u, v)
      assert.ok(Math.abs(y - h) < 0.06, [u, v, y, h].join())
    }
    for (let u = 96.2; u < 103.1; u += 0.13) {
      const y = down(m, u, 6.35, 39)
      assert.ok(Math.abs(y - city.ground(...point(u, 6.35))) < 0.134, [u, y].join())
    }
  }
})
test('the courthouse lobby returns to its eastern landing without moving the centre roof', async () => {
  const s = await createSim(w, ['a', 'b'])
  const a = s.access.find((b) => b.id === civicBlock)!
  const p = s.state.players.a
  assert.ok(Math.abs(a.door.y - 37.29) < 0.01)
  assert.ok(Math.abs(a.roofY - 41.549) < 0.006)
  for (const v of [3.92, 6.35])
    for (let u = 97; u <= 111; u += 0.125) assert.ok(!s.blocked(...point(u, v), 0.39))
  assert.ok(s.blocked(...point(101.1, 5.16), 0.39))
  Object.assign(p, a.door)
  s.step({ a: { use: true } })
  assert.equal(p.inside, a.id)
  s.step({ a: { use: true } })
  assert.equal(p.inside, '')
  assert.ok(Math.hypot(p.x - a.door.x, p.z - a.door.z) < 0.08)
  assert.ok(Math.abs(p.yaw - Math.PI / 2 - 0.306) < 0.005)
  const b = s.state.players.b
  Object.assign(b, s.pos(...point(35, 145)), { y: 26.48 })
  s.load(s.save())
  assert.ok(Math.abs(s.state.players.b.y - 25.46) < 0.03)
})
test('Wooldridge bowl matches the historic lawn at both terrain resolutions', () => {
  for (const left of [-820, -580])
    for (const north of [0, 240]) {
      const g = new T.PlaneGeometry(240, 240, 24, 24)
      const p = g.attributes.position
      for (let k = 0; k < p.count; k++) {
        const x = left + (k % 25) * 10,
          z = north + Math.floor(k / 25) * 10
        p.setXYZ(k, x, raw.ground(x, z) - 0.085, z)
      }
      const coarse = squareTerrain(
        g,
        coarseIndices(24, 24, () => true),
        raw.ground
      )
      const material = new T.MeshBasicMaterial({ side: T.DoubleSide })
      for (const indices of [g.index!, new T.Uint16BufferAttribute(coarse, 1)]) {
        g.setIndex(indices)
        const m = new T.Mesh(g, material)
        for (const [u, v, h] of [
          [35, 145, 25.46],
          [90, 70, 33.11],
          [100, 160, 31.4],
          [80, 133.6, 27.05],
        ]) {
          const [x, z] = point(u, v)
          if (x < left || x >= left + 240 || z < north || z >= north + 240) continue
          assert.ok(Math.abs(city.ground(x, z) - h) < 0.035)
          assert.ok(Math.abs(down(m, u, v) + 0.085 - h) < 0.13, [u, v, h, down(m, u, v)].join())
        }
      }
    }
})
test('the open bandstand has thirteen beams, solid rails and clear approaches on both stairways', () => {
  for (const near of [true, false]) {
    const g = new Batch()
    bandstandMesh(g, near)
    const m = g.mesh()
    for (let i = -6; i <= 6; i++) {
      const v = 125.26 + i * 0.621
      assert.ok(Math.abs(down(m, 74.7, v) - 32.645) < 0.01)
      if (i === -6 || i === 5) assert.ok(Math.abs(down(m, 74.7, v + 0.31) - 32.43) < 0.02)
      else if (i < 6) assert.ok(Math.abs(down(m, 74.7, v + 0.31) - 28.42) < 0.04)
    }
    for (let u = 69.03; u <= 79.98; u += 0.13) {
      assert.ok(!city.blocked(...point(u, 125.26), 0.4))
      const y = down(m, u, 125.26, 30)
      assert.ok(Math.abs(y - city.ground(...point(u, 125.26))) < 0.144, [u, y].join())
    }
  }
  for (const v of [121.8, 128.74]) assert.ok(city.blocked(...point(74.5, v)))
  for (let i = 1; i < park.walk.length; i++) {
    const [u, v] = park.walk[i - 1],
      [a, b] = park.walk[i]
    for (let j = 0; j <= 32; j++)
      assert.ok(
        !city.blocked(...point(u + ((a - u) * j) / 32, v + ((b - v) * j) / 32), 0.42),
        [i, j].join()
      )
  }
})

test('bench tops leave sight lines open and stone edges block sideways entry to steep treads', () => {
  const at = (u: number, v: number, y: number) => ({ ...city.pos(...point(u, v)), y })
  for (const v of [120, 120.8, 119.7, 131]) {
    assert.equal(city.visible(at(74.6, 125, 30.04), at(74.6, v, 30.04)), true)
    assert.equal(city.visible(at(74.6, 125, 29.01), at(74.6, v, 29.01)), false)
  }
  for (const u of [69.8, 71.28, 71.41, 78.8, 79.6])
    for (const v of [122.45, 128.08]) assert.ok(city.blocked(...point(u, v), 0.35))
  for (const u of [96, 97, 101]) {
    assert.ok(city.visible(at(u, 5.16, 38.96), at(u, 11.31, 38.96)))
    assert.ok(!city.visible(at(u, 5.16, 38.57), at(u, 11.31, 38.57)))
  }
})

test('the 1010 Lavaca setbacks keep the upper dome visible from the park at both distances', () => {
  const b = w.buildings.find((i) => i.id === '633540')!
  const [x, z] = point(40, 144)
  const origin = new T.Vector3(x, city.ground(x, z) + 1.7, z)
  const target = new T.Vector3(-48, 106, 2)
  const ray = new T.Raycaster(
    origin,
    target.clone().sub(origin).normalize(),
    0,
    origin.distanceTo(target)
  )
  for (const near of [false, true]) {
    const g = new Batch(),
      walls = new Batch(),
      light = new Batch()
    guadalupeTenthExterior(b, walls, city.ground, near, 0.25, light)
    if (near) guadalupeTenthDisplays(b, g, city.ground)
    assert.ok(walls.idx.length > 0)
    for (const a of [walls, g, light])
      if (a.idx.length) assert.equal(ray.intersectObject(a.mesh()).length, 0)
  }
  for (const [u, v] of park.courthouse) assert.ok(city.blocked(...point(u, v)))
})

test('the flared walk ends at the east steps without folded paving', () => {
  const g = new Batch()
  diagonalWalk(g, (u, v, h) => [u, h, v])
  assert.equal(Math.max(...g.pos.filter((_, i) => i % 3 === 0)), park.walk.at(-1)![0])
  for (let i = 0; i < g.idx.length; i += 3) {
    const [a, b, c] = g.idx.slice(i, i + 3).map((j) => new T.Vector3().fromArray(g.pos, j * 3))
    assert.ok(b.sub(a).cross(c.sub(a)).y > 0, 'fold at triangle ' + i / 3)
  }
})
