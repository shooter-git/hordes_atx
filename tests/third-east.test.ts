import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import { avenue } from '../src/avenuePlan'

import {
  thirdEastId,
  thirdEastPlates,
  isThirdEast,
  atriumCenter,
  ridge301,
  roof301,
} from '../src/thirdEastPlan'
import { thirdEastExterior, thirdEastDisplays } from '../src/thirdEast'
import type { Point, World } from '../src/world'

const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8')),
  city = new City(w)
const block = w.buildings.find((b) => isThirdEast(b.id))!
const plates = thirdEastPlates(block)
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

test('570352 separates the Congress row, stepped offices, alley and garage', () => {
  assert.equal(block.id, thirdEastId)
  assert.deepEqual(
    w.buildings.filter((b) => isThirdEast(b.id)),
    [block]
  )
  const next = w.buildings.find((b) => b.id === '593735')!
  const g = new Batch()
  thirdEastExterior(next, g, city.ground, true)
  thirdEastDisplays(next, g, city.ground)
  assert.equal(g.idx.length, 0)
  assert.deepEqual(thirdEastPlates(next), [])
  for (const [p, base, top] of plates) {
    assert.ok(top > (base ?? 0))
    const area = p.reduce((s, [x, z], i) => {
      const [a, b] = p[(i + 1) % p.length]
      return s + x * b - z * a
    }, 0)
    assert.ok(area < 0)
  }
  for (const [u, v, h] of [
    [-11, 1019, 39.85],
    [-11, 1033, 30.84],
    [-11, 1047, 25.57],
    [-11, 1061, 23.34],
    [43, 1094, 82.51],
    [43, 1091, 94.31],
    [43, 1072, 102.26],
    [43, ridge301, roof301],
  ]) {
    assert.ok(contains(avenue(u, v), h - 0.05))
    assert.ok(!contains(avenue(u, v), h + 0.05))
  }
  for (let v = 1013; v < 1064; v += 0.83)
    for (const u of [31, 34, 37, 41]) assert.ok(!contains(avenue(u, v), 18.3))
  assert.ok(contains(avenue(34, 1062), 19.37))
  assert.ok(!contains(avenue(11, ridge301), 55))
  assert.ok(contains(avenue(11, ridge301 + 4), 55))
  assert.ok(contains(avenue(-18.75, atriumCenter), 17))
  thirdEastDisplays(block, g, city.ground)
  assert.ok(g.idx.length / 3 > 54 && g.idx.length / 3 < 108)
  assert.ok(g.uv.every((u, i) => i % 2 === 1 || (u >= -512 && u < -480)))
})

for (const near of [true, false])
  test((near ? 'Near' : 'Distant') + ' panes, grade clearance, roofs, gables and parking decks', () => {
    const g = new Batch(),
      light = new Batch()
    thirdEastExterior(block, g, city.ground, near, 0.625, light)
    assert.ok(g.idx.length / 3 < (near ? 17000 : 6000), String(g.idx.length / 3))
    assert.ok(light.idx.length / 3 > 100 && light.idx.length / 3 < 300)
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
      [-16, 1016, 43.56],
      [-11, 1022, 39.85],
      [22, 1025, 43.69],
      [-6, 1034, 30.84],
      [3, 1034, 33.13],
      [21, 1045, 30.31],
      [1, 1047, 25.57],
      [11, 1052, 28.03],
      [2, 1062, 23.34],
      [44, 1053, 38.24],
      [53, 1017, 34.19],
      [53, 1052, 32.06],
      [72, 1051, 34.68],
      [40, 1094, 82.51],
      [40, 1091, 94.31],
      [40, 1072.6, 102.26],
      [0, 1071.5, 27.65],
      [8, 1097, 23.6],
      [-17.7, 1069, 23.6],
    ]) {
      const hit = first(avenue(u, v), 120)
      assert.ok(hit && Math.abs(hit.point.y - h) < 0.14, [u, v, h, hit?.point.y].join())
    }
    for (const s of [-1, 1])
      for (const k of [0, 1.32, 2.57, 4.35]) {
        for (const [u, v, peak] of [
          [36, ridge301, roof301],
          [-4, atriumCenter, 32.99],
        ]) {
          const hit = first(avenue(u, v + s * k), 120)
          assert.ok(hit && Math.abs(hit.point.y - (peak - k)) < 0.13, [u, v, k, hit?.point.y].join())
        }
      }
    const east = new Vector3(Math.cos(0.306), 0, Math.sin(0.306)),
      south = new Vector3(-Math.sin(0.306), 0, Math.cos(0.306))
    for (const u of [31, 34, 37, 41]) {
      const h = first(avenue(u, 1012), 18.25, south)
      assert.ok(h && h.distance > 51.85, String(h?.distance))
    }
    for (const u of [-21.3, 86.35]) assert.ok(!first(avenue(u, 1010), 17.2, south))
    for (const v of [1012.91, 1099.37]) assert.ok(!first(avenue(-25, v), 17.2, east))
    const entry = first(avenue(-22, atriumCenter + 1.1), 16.26, east)
    assert.ok(entry && entry.distance > 18)
    mesh.geometry.dispose()
    mesh.material.dispose()
  })
