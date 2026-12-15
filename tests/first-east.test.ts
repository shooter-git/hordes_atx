import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import { avenue } from '../src/avenuePlan'

import {
  firstEastPlates,
  isFirstEast,
  firstEastGrade,
  lakePool,
  lakePoolY,
  gardenStairs,
  lawnRamp,
  stairAt,
} from '../src/firstEastPlan'
import { firstEastExterior, firstEastDisplays } from '../src/firstEast'
import { inAvenue } from '../src/avenuePlan'

import type { Point, World } from '../src/world'

const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(w)
const buildings = w.buildings.filter((b) => isFirstEast(b.id))
const plates = buildings.flatMap(firstEastPlates)
function contains([x, z]: Point, y: number) {
  return plates.some(([p, base, top]) => {
    if ((base !== null && y < base) || y > top) return false
    let inside = false
    for (let i = 0; i < p.length; i++) {
      const [a, b] = p[i],
        [A, B] = p[(i + 1) % p.length]
      if (b > z !== B > z && x < a + ((A - a) * (z - b)) / (B - b)) inside = !inside
    }
    return inside
  })
}

function ground(x: number, z: number) {
  return firstEastGrade(...inAvenue(x, z)) ?? city.ground(x, z)
}
test('East First separates four City records and protects entrances, public drives, stair links and the hotel pool', () => {
  assert.deepEqual(buildings.map((b) => b.id).sort(), ['462758', '507616', '527480', '589044'])
  const other = w.buildings.find((b) => b.id === '570352')!
  const g = new Batch()
  firstEastExterior(other, g, ground, true)
  firstEastDisplays(other, g, ground)
  assert.equal(g.idx.length, 0)
  assert.deepEqual(firstEastPlates(other), [])
  for (const [p, base, top] of plates) {
    const signed = p.reduce((a, [x, z], i) => {
      const [u, v] = p[(i + 1) % p.length]
      return a + x * v - z * u
    }, 0)
    assert.ok(signed < 0 && top > (base ?? 0))
  }
  for (const [u, v, h] of [
    [15, 1254, 73.07],
    [20, 1259, 84.94],
    [24, 1263, 96.8],
    [28, 1268, 108.66],
    [33, 1272, 120.57],
    [38, 1276, 132.32],
    [48, 1281, 134.21],
    [63, 1270, 17.86],
    [17, 1385, 26.26],
    [41, 1374, 53.91],
    [65, 1349, 26.08],
    [-14, 1364, 47.45],
    [55, 1397, 26.24],
    [79, 1395, 47.45],
  ]) {
    assert.ok(contains(avenue(u, v), h - 0.04), String(u))
    assert.ok(!contains(avenue(u, v), h + 0.04))
  }
  for (const [u, v] of [
    [8, 1268.8],
    [12, 1282],
    [16.67, 1248.8],
    [11.12, 1359.5],
    [11.12, 1353.3],
    [-13, 1256.8],
    [-18.6, 1388.7],
    [-10.3, 1391.8],
  ]) {
    assert.ok(!contains(avenue(u, v), ground(...avenue(u, v)) + 1.54), [u, v].join())
  }
  for (const [u, v, U, V] of [
    [-10, 1348.7, 34, 1348.7],
    [41.4, 1225, 41.4, 1250],
    [46.34, 1256.81, 87.78, 1256.86],
    [77.08, 1243.37, 41.41, 1242.37],
  ]) {
    const L = Math.hypot(U - u, V - v)
    for (let t = 0; t <= L; t += 0.282)
      for (const d of [-1.5, 0, 1.5]) {
        const p = avenue(u + ((U - u) * t - (V - v) * d) / L, v + ((V - v) * t + (U - u) * d) / L)
        for (const y of [13.7, 16.1]) assert.ok(!contains(p, y), [u, v, t, d].join())
      }
  }
  for (const b of buildings) firstEastDisplays(b, g, ground)
  assert.ok(g.idx.length / 3 > 52 && g.idx.length / 3 < 126)
  assert.ok(g.uv.every((u, i) => i % 2 === 1 || (u >= -512 && u < -480)))
})
test('Sunken court has a continuous ramp, flat landings and a separately registered terrace', () => {
  assert.equal(firstEastGrade(-20.01, 1252), undefined)
  assert.equal(firstEastGrade(33, 1316.01), undefined)
  assert.equal(firstEastGrade(16, 1332), undefined)
  assert.equal(firstEastGrade(-15, 1398), undefined)
  assert.equal(firstEastGrade(20, 1300), 8.8)
  for (const p of lakePool) assert.equal(firstEastGrade(...inAvenue(...p)), 12.78)
  for (const [u, v, y] of lawnRamp) assert.ok(Math.abs(firstEastGrade(u, v)! - y) < 0.021)
  for (const f of gardenStairs) {
    const L = Math.hypot(f.u - f.a, f.v - f.b)
    for (let x = 0.021; x < L; x += 0.211) {
      const u = f.a + ((f.u - f.a) * x) / L,
        v = f.b + ((f.v - f.b) * x) / L
      assert.ok(Math.abs(firstEastGrade(u, v)! - stairAt(f, x)) < 0.001)
    }
  }
})
for (const near of [true, false])
  test(
    (near ? 'Near' : 'Distant') +
      ' stepped skyline, curved window bays, lobby clearance and walk alignment',
    () => {
      const g = new Batch(),
        light = new Batch()
      for (const b of buildings) firstEastExterior(b, g, ground, near, 0.625, light)
      assert.ok(g.idx.length / 3 < (near ? 17500 : 7200))
      assert.ok(light.idx.length / 3 > 120 && light.idx.length / 3 < 780)
      let tags = 0
      for (const batch of [g, light]) {
        assert.ok(batch.pos.every(Number.isFinite))
        assert.equal(batch.pos.length, batch.rgb.length)
        assert.equal(batch.pos.length * 2, batch.uv.length * 3)
        for (let j = 0; j < batch.idx.length; j += 3) {
          const ids = batch.idx.slice(j, j + 3)
          assert.ok(ids.every((id) => id >= 0 && id * 3 < batch.pos.length))
          const [a, b, c] = ids.map((id) => new Vector3().fromArray(batch.pos, id * 3))
          assert.ok(b.sub(a).cross(c.sub(a)).lengthSq() > 1e-14)
          const marked = ids.filter((id) => batch.uv[id * 2] < -5000)
          if (!marked.length) continue
          assert.equal(marked.length, 3)
          const h = marked.map((id) => batch.pos[id * 3 + 1])
          assert.ok(Math.max(...h) - Math.min(...h) > 1)
          assert.ok(marked.every((id) => Math.floor(batch.uv[id * 2 + 1] / 128) === 40961))
          tags++
        }
      }
      assert.ok(tags > 400)

      const mesh = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide })),
        ray = new Raycaster()
      function first([x, z]: Point, y: number, dir = new Vector3(0, -1, 0)) {
        ray.set(new Vector3(x, y, z), dir)
        return ray.intersectObject(mesh)[0]
      }

      for (const [u, v, h] of [
        [15, 1254, 73.07],
        [20, 1259, 84.94],
        [24, 1263, 96.8],
        [28, 1268, 108.66],
        [33, 1272, 120.57],
        [38, 1276, 132.32],
        [48, 1281, 134.21],
        [63, 1270, 17.86],
        [-11, 1251, 18.21],
        [17, 1385, 26.26],
        [41, 1374, 53.91],
        [65, 1349, 26.08],
        [-14, 1364, 47.45],
        [55, 1397, 26.24],
        [79, 1395, 47.45],
        [11, 1353, 18.01],
        [-7.11, 1392.45, lakePoolY],
        [-7.11, 1386.41, 12.89],
      ]) {
        const hit = first(avenue(u, v), 150)
        assert.ok(hit && Math.abs(hit.point.y - h) < 0.015, [u, v, h, hit?.point.y].join())
      }
      const paths = [
        ...gardenStairs.map(({ a, b, u, v }) => [
          [a, b],
          [u, v],
        ]),
        lawnRamp,
      ]
      for (const path of paths)
        for (let i = 1; i < path.length; i++) {
          const [a, b] = path[i - 1],
            [u, v] = path[i],
            L = Math.hypot(u - a, v - b)
          for (let t = 0.071; t < L; t += 0.671)
            for (let d of [-0.58, 0, 0.58]) {
              const p = avenue(a + ((u - a) * t - (v - b) * d) / L, b + ((v - b) * t + (u - a) * d) / L)
              const y = ground(...p)
              assert.ok(!contains(p, y + 1.61), [t, d, i].join())
              const hit = first(p, y + 2)
              assert.ok(hit && Math.abs(hit.point.y - y) < 0.25, [a, b, i, d, t, y, hit?.point.y].join())
            }
        }
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  )
