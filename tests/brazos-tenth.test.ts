import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Mesh, MeshBasicMaterial, DoubleSide, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/mesh'
import { avenue, inAvenue } from '../src/avenuePlan'
import { brazosTenthExterior, brazosTenthDisplays } from '../src/brazosTenth'
import { cathedralId, brazosTenthPlates, isBrazosTenth } from '../src/brazosTenthPlan'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const buildings = world.buildings.filter((b) => isBrazosTenth(b.id))
const ground = (x: number, z: number) => 34.42 - (inAvenue(x, z)[1] - 250) * 0.024

test('Capitol Tower, cathedral and state office block records and roof plates', () => {
  assert.deepEqual(buildings.map((b) => b.id).sort(), [
    '465188',
    '613254',
    '654648',
    '657311',
    '675955',
    '676151',
  ])
  const other = world.buildings.find((b) => b.id === '527480')!,
    g = new Batch()
  assert.deepEqual(brazosTenthPlates(other), [])
  brazosTenthExterior(other, g, ground, true)
  brazosTenthDisplays(other, g, ground)
  assert.equal(g.idx.length, 0)
  const plates = buildings.flatMap(brazosTenthPlates)
  assert.equal(plates.length, 37)
  for (const [p, base, h] of plates) {
    let area = 0
    for (let i = 0; i < p.length; i++) {
      const [x, z] = p[i],
        [X, Z] = p[(i + 1) % p.length]
      area += x * Z - X * z
      const [u, v] = inAvenue(x, z)
      assert.ok(h > (base ?? ground(x, z)))
      assert.ok(u > 112 && u < 199 && v > 252 && v < 448)
    }
    assert.ok(area < 0)
  }
})
for (const near of [false, true]) {
  test('Capitol Tower, cathedral and state office block finishes and clearances, near=' + near, () => {
    const all = new Batch(),
      lights = new Batch(),
      shops = new Batch()
    for (const b of buildings) {
      const first = all.uv.length
      brazosTenthExterior(b, all, ground, near, 0.471, lights)
      const uv = all.uv.slice(first)
      if (b.id !== '654648')
        assert.ok(
          uv.some((x, i) => i % 2 === 0 && x < -5000),
          b.id
        )
      for (let j = 0; j < uv.length; j += 2)
        if (uv[j] < -5000) assert.equal(Math.floor(uv[j + 1] / 128), 1 + Math.floor(0.471 * 65536))
      brazosTenthDisplays(b, shops, ground)
    }
    assert.ok(all.idx.length / 3 < (near ? 16550 : 5350))
    assert.ok(lights.idx.length / 3 < (near ? 207 : 1))
    assert.ok(shops.idx.length / 3 > 120 && shops.idx.length / 3 < 138)
    assert.ok(shops.uv.every((u, i) => i % 2 === 1 || (u >= -512 && u < -480)))
    for (const g of [all, lights, shops]) {
      assert.ok(g.uv.every(Number.isFinite))
      assert.ok(g.idx.every((i) => i >= 0 && 3 * i < g.pos.length))
      for (let i = 0; i < g.pos.length; i += 3) {
        const [u, v] = inAvenue(g.pos[i], g.pos[i + 2])
        const onSteps = u >= 109.58 && u <= 135.51 && v > 357.31 && v < 366.69
        assert.ok((onSteps || u > 110) && u < 201 && v > 250 && v < 450, [u, v].join())
        assert.ok(g.pos[i + 1] >= 9.99 && g.pos[i + 1] < 200)
      }
    }
    const mesh = new Mesh(all.geo(), new MeshBasicMaterial({ side: DoubleSide }))
    const cast = (u: number, v: number, y = 210, sign = -1) => {
      const [x, z] = avenue(u, v)
      return new Raycaster(new Vector3(x, y, z), new Vector3(0, sign, 0)).intersectObject(mesh)[0]?.point
        .y
    }
    for (const [u, v, h] of [
      [128, 433, 66.54],
      [132, 412, 78.55],
      [134, 434, 91.34],
      [174, 438, 94.7],
      [158, 426, 98.51],
      [140, 428, 104.51],
      [121.73, 382, 53.61],
      [130, 367, 63.09],
      [126.97, 364.35, 70.42],
      [114.69, 364.85, 58.39],
      [139, 387, 41.44],
      [182, 365, 42.12],
      [165, 385, 41.59],
      [124, 310, 59.51],
      [159, 316, 64.09],
      [180, 302, 38.54],
      [192, 332, 37.69],
      [138, 263, 54.66],
      [133, 271, 58.59],
      [135, 288, 59.19],
      [190, 262, 50.51],
      [173, 268, 54.94],
      [167, 286, 39.24],
      [182, 280, 41.68],
    ])
      assert.ok(Math.abs(cast(u, v) - h) < 0.14, [u, v, h, cast(u, v)].join())
    for (let u = 113; u <= 197; u += 1.04)
      for (const d of [-1.43, 0, 1.43]) {
        const h = cast(u, 405.71 + d, 32, 1)
        assert.ok(h === undefined || h > 36.22, [u, d, h].join())
      }
    for (let u = 187.71; u <= 197; u += 0.53)
      for (const v of [411.08, 415.55, 420.02]) {
        const h = cast(u, v, 33, 1)
        assert.ok(h > 36.3 && h < 36.74, [u, v, h].join())
      }
    for (let v = 284; v < 292; v += 0.41)
      for (const u of [165.12, 167.64, 169.68]) {
        const h = cast(u, v, 34, 1)
        assert.ok(h > 36.9 && h < 37.33, [u, v, h].join())
      }
    for (let v = 257; v < 292; v += 1.66) assert.equal(cast(154.22, v, 33, 1), undefined)
    for (let v = 375; v < 396; v += 0.7) assert.equal(cast(151.43, v, 33, 1), undefined)
    for (let v = 408; v < 447; v += 0.6) assert.equal(cast(119.1, v, 31, 1), undefined)
    mesh.geometry.dispose()
    mesh.material.dispose()
  })
}

import { City } from '../src/city'
import { lowerFlight, porchFlight } from '../src/cathedralSteps'

test('the Tenth Street steps turn down the west side and lead to one raised porch', () => {
  const city = new City(world)
  const b = buildings.find((b) => b.id === cathedralId)!
  for (const near of [false, true]) {
    const g = new Batch()
    brazosTenthExterior(b, g, city.ground, near)
    const mesh = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide }))
    const check = (u: number, v: number) => {
      const [x, z] = avenue(u, v)
      const y = city.ground(x, z)
      const ray = new Raycaster(new Vector3(x, y + 0.51, z), new Vector3(0, -1, 0))
      const top = ray.intersectObject(mesh)[0]?.point.y
      assert.ok(Math.abs(y - top) < 0.012, [u, v, y, top].join())
      assert.ok(!city.blocked(x, z, 0.15))
    }
    for (let j = 0; j < lowerFlight.count; j++) {
      const d = lowerFlight.run * (j + 0.5)
      check(121.73, lowerFlight.front + d)
      check(lowerFlight.left + d, 361.39)
    }
    for (let j = 0; j < porchFlight.count; j++)
      check(121.73, porchFlight.front + porchFlight.run * (j + 0.5))
    for (let v = 361.8; v < 363.28; v += 0.17) check(121.73, v)
    assert.ok(city.blocked(...avenue(121.73, 363.52), 0.08))
    for (const u of [119.58, 123.88]) assert.ok(city.blocked(...avenue(u, 362.78), 0.08))
    // Probe the face horizontally. The doors sit behind both jambs and the
    // west lancet below the small spire sits behind its pointed moulding.
    const depth = (u: number, y: number) => {
      const [x, z] = avenue(u, 361),
        [dx, dz] = avenue(0, 1)
      const hit = new Raycaster(new Vector3(x, y, z), new Vector3(dx, 0, dz)).intersectObject(mesh)[0]
      return 361 + hit?.distance
    }
    assert.ok(Math.abs(depth(121.51, 35.04) - 363.38) < 0.04)
    assert.ok(depth(119.38, 35.04) < 363.04)
    if (near) {
      assert.ok(depth(115.52, 43.39) < depth(114.69, 43.39) - 0.12)
      assert.ok(depth(124.98, 45.09) < depth(123.75, 45.09) - 0.1)
    }
    for (const u of [114.5, 117.4, 121.73, 125, 129]) {
      let previous = city.ground(...avenue(u, 356.8))
      for (let j = 1; j <= 93; j++) {
        const current = city.ground(...avenue(u, 356.8 + j * 0.05))
        assert.ok(Math.abs(previous - current) < 0.17, [u, j, previous, current].join())
        previous = current
      }
    }
    mesh.geometry.dispose()
    mesh.material.dispose()
  }
})
