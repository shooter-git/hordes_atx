import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import { avenue } from '../src/avenuePlan'

import {
  secondEastPlates,
  isSecondEast,
  arrival,
  hotelId,
  galleryId,
  smokehouseId,
  roofPeak,
} from '../src/secondEastPlan'
import { secondEastExterior, secondEastDisplays } from '../src/secondEast'
import type { Point, World } from '../src/world'

const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(w)
const buildings = w.buildings.filter((b) => isSecondEast(b.id))
const plates = buildings.flatMap(secondEastPlates)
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

// OSM service sections 1034698227, 1034698225 and 1034698228.
const path = [
  [59.61, 1221.02],
  [58.37, 1215.31],
  [57.84, 1214.18],
  [57.09, 1212.58],
  [56.44, 1211.93],
  [55.24, 1211],
  [54.11, 1210.55],
  [8.66, 1209.69],
  [6.38, 1209.87],
  [4.46, 1211.07],
  [2.73, 1214.09],
  [0.32, 1220.67],
]
test('Second east separates three city records and leaves the full drive and its two turns open', () => {
  assert.deepEqual(buildings.map((b) => b.id).sort(), [hotelId, galleryId, smokehouseId].sort())
  const other = w.buildings.find((b) => b.id === '570352')!
  const g = new Batch()
  secondEastExterior(other, g, city.ground, true)
  secondEastDisplays(other, g, city.ground)
  assert.equal(g.idx.length, 0)
  assert.deepEqual(secondEastPlates(other), [])
  for (const [p, base, top] of plates) {
    const signed = p.reduce((a, [x, z], i) => {
      const [u, v] = p[(i + 1) % p.length]
      return a + x * v - z * u
    }, 0)
    assert.ok(signed < 0 && top > (base ?? 0))
  }
  for (const [u, v, h] of [
    [64, 1170, roofPeak],
    [73, 1149, 137.73],
    [71, 1207, 127.4],
    [48, 1138, 91.7],
    [48, 1144.5, 47.07],
    [39, 1144.5, 51.62],
    [31, 1185, 46.92],
    [-2, 1127, 24.11],
    [-10, 1136, 23.1],
  ]) {
    assert.ok(contains(avenue(u, v), h - 0.04), String(u))
    assert.ok(!contains(avenue(u, v), h + 0.04))
  }
  for (let i = 1; i < path.length; i++) {
    const [u, v] = path[i - 1],
      [U, V] = path[i],
      L = Math.hypot(U - u, V - v)
    for (let x = 0; x <= L; x += 0.31)
      for (const d of [-1.36, 0, 1.36]) {
        const p = avenue(u + ((U - u) * x - (V - v) * d) / L, v + ((V - v) * x + (U - u) * d) / L)
        for (const h of [13.66, 15.31, 17.09]) assert.ok(!contains(p, h), [i, x, d, h].join())
      }
  }
  for (const [u, v] of [
    [18.5, 1210],
    [28, 1215],
    [11, 1143],
    [19, 1143],
  ]) {
    assert.ok(!contains(avenue(u, v), 16.76))
    assert.ok(contains(avenue(u, v), u === 19 ? 18.51 : u === 11 ? 22.13 : u === 28 ? 22.35 : 21.6))
  }
  for (const b of buildings) secondEastDisplays(b, g, city.ground)
  assert.ok(g.idx.length / 3 > 52 && g.idx.length / 3 < 96)
  assert.ok(g.uv.every((u, i) => i % 2 === 1 || (u >= -512 && u < -480)))
})
for (const near of [true, false])
  test(
    (near ? 'Near' : 'Distant') +
      ' hotel crown, roof pool and soffits, street clearances and window tags',
    () => {
      const g = new Batch(),
        light = new Batch()
      for (const b of buildings) secondEastExterior(b, g, city.ground, near, 0.625, light)
      assert.ok(g.idx.length / 3 < (near ? 15500 : 5600))
      assert.ok(light.idx.length / 3 > 120 && light.idx.length / 3 < 480)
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
        [-4, 1126, 24.11],
        [-11, 1142, 23.1],
        [10, 1142, 22.39],
        [20, 1142.65, 19.32],
        [25, 1208, 40.756],
        [16, 1183, 46.36],
        [53, 1177, 46.92],
        [39, 1149, 51.62],
        [42, 1130, 91.7],
        [67, 1127, 91.7],
        [62, 1139, 138.07],
        [71, 1132, 127.4],
        [70, 1210, 127.4],
        [71, 1155, 137.73],
        [63.91, 1166, roofPeak],
      ]) {
        const hit = first(avenue(u, v), 150)
        assert.ok(hit && Math.abs(hit.point.y - h) < 0.13, [u, v, h, hit?.point.y].join())
      }
      const up = new Vector3(0, 1, 0)
      for (const [u, v, y] of [
        [20, 1210, arrival.soffit],
        [46, 1215, 21.8],
        [-4, 1210.8, 17.859],
        [-20.2, 1160.1, 16.571],
        [-20.95, 1203.62, 17.874],
      ]) {
        const hit = first(avenue(u, v), 15.111, up)
        assert.ok(hit && Math.abs(hit.point.y - y) < 0.264, [u, v, hit?.point.y].join())
      }
      const step = first(avenue(-4, 1210.8), 21.4, up)
      assert.ok(step && Math.abs(step.point.y - 24.93) < 0.08)
      for (let i = 1; i < path.length; i++) {
        const [a, b] = avenue(...(path[i - 1] as Point)),
          [x, z] = avenue(...(path[i] as Point))
        const dir = new Vector3(x - a, 0, z - b)
        const len = dir.length()
        dir.normalize()
        for (const d of [-1.25, 0, 1.25])
          for (const y of [13.74, 16.62]) {
            const hit = first([a - dir.z * d, b + dir.x * d], y, dir)
            assert.ok(!hit || hit.distance > len, [i, d, y, hit?.distance].join())
          }
      }
      const south = new Vector3(-Math.sin(0.306), 0, Math.cos(0.306))
      for (const u of [-23.3, 86.24]) assert.ok(!first(avenue(u, 1118), 15.7, south))
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  )
