import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { avenue } from '../src/avenuePlan'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import { eighth, terraceColumns } from '../src/eighthPlan'
import { northExterior } from '../src/northExterior'
import { northPlan } from '../src/northPlan'
import type { Point, World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
const area = (p: Point[]) =>
  p.reduce((sum, [x, z], i) => {
    const [X, Z] = p[(i + 1) % p.length]
    return sum + (x * Z - X * z) / 2
  }, 0)
test('Eighth street cuts partition both City roof outlines and retain all corners', () => {
  for (const id of Object.keys(eighth)) {
    const b = world.buildings.find((v) => v.id === id)!
    const ground = eighth[id].filter(
      ([name, base]) => base === null || ['shade', 'terrace', 'tower', 'wing', 'podium'].includes(name)
    )
    assert.ok(Math.abs(ground.reduce((sum, [, , , p]) => sum + area(p), 0) - area(b.p)) < 0.015)
    for (const [x, z] of b.p)
      assert.ok(ground.some(([, , , p]) => p.some(([X, Z]) => Math.hypot(x - X, z - Z) < 0.0001)))
    const plates = northPlan(id)!(b)
    assert.equal(plates.length, eighth[id].length)
    for (const [ring, base, top] of plates) {
      assert.ok(area(ring) < 0)
      assert.ok(top > (base ?? 0))
    }
  }
})
test('The 816 passage stays clear below the tower, as do the terrace and covered shop windows', () => {
  for (let j = 0; j <= 1000; j++) {
    const v = 462 + j * 0.095
    const u = -103.1 - 0.8 * Math.min(1, Math.max(0, (v - 470) / 39.5))
    for (const offset of [-1.25, 0, 1.25])
      assert.equal(city.blocked(...avenue(u + offset, v), 0.35), false, [u, v, offset].join())
  }
  for (const pos of [
    avenue(-107.2, 485),
    avenue(-100, 486),
    avenue(-60, 550),
    avenue(-16, 530),
    ...terraceColumns,
  ])
    assert.equal(city.blocked(...pos), true)
  for (const pos of [avenue(-55, 550), avenue(-18, 530), avenue(-18, 552), avenue(-18.4, 516)])
    assert.equal(city.blocked(...pos), false)
})
test('High and low detail match measured shoulders, awnings and raised mechanical caps', () => {
  const samples: Record<string, number[][]> = {
    '733229': [
      [-151, 474, 53.1],
      [-120, 472, 91.6],
      [-118, 480, 95],
      [-119, 490, 99.75],
      [-74, 509, 74.17],
      [-82, 483, 74.17],
      [-55, 514, 42.9],
      [-55, 519, 39.13],
      [-55, 530, 38.1],
      [-55, 533, 40.8],
      [-60, 532, 53.2],
      [-78, 534, 50.2],
      [-84, 547, 29.3],
      [-54, 548, 29.3],
      [-140, 550, 46.6],
      [-145, 533, 44.1],
      [-118, 535, 34],
    ],
    '655370': [
      [-5, 480, 85.48],
      [-5, 495, 89.4],
      [20, 479, 93.4],
      [30, 490, 93.4],
      [20, 490, 34],
      [13, 495, 30.5],
      [24, 503, 38.18],
      [-18, 516, 26.91],
      [-12, 516, 37.5],
      [-10, 523, 27.8],
      [-16.2, 523, 31],
      [-12, 530, 32],
      [-18, 539, 26.56],
      [-14, 539, 36],
      [-12, 548, 37.92],
      [11, 548, 37.4],
    ],
  }
  for (const [id, sheet] of Object.entries(samples))
    for (const near of [true, false]) {
      const g = new Batch()
      northExterior(id)!(
        world.buildings.find((b) => b.id === id)!,
        g,
        city.ground,
        near
      )
      assert.ok(g.idx.length / 3 < (near ? 10500 : 3500))
      assert.ok(g.pos.every(Number.isFinite) && g.uv.every(Number.isFinite))
      assert.equal(g.uv.length * 3, g.pos.length * 2)
      const mesh = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide }))
      for (const [u, v, y] of sheet) {
        const [x, z] = avenue(u, v)
        const hit = new Raycaster(new Vector3(x, 120, z), new Vector3(0, -1, 0)).intersectObject(mesh)[0]
        assert.ok(hit && Math.abs(hit.point.y - y) < 0.02, [u, v, y, hit?.point.y].join())
      }
    }
})

test('The 816 soffit keeps the view open down the alley and closes it between the upper walls', () => {
  const at = (v: number, y: number) => {
    const [x, z] = avenue(-103.7, v)
    return { x, y, z }
  }
  assert.ok(city.visible(at(463, 32), at(514, 32)))
  for (const y of [34.01, 55, 75, 85]) assert.ok(!city.visible(at(463, y), at(514, y)))
  assert.ok(city.visible(at(463, 104), at(514, 104)))
  assert.ok(city.visible(at(463, 75), at(514, 75), '733229'))
})
