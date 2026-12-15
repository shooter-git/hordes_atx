import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import { avenue } from '../src/avenuePlan'
import {
  fourthEastPlates,
  isFourthEast,
  frostLanding,
  frostDeckY,
  frostDoor,
  frostId,
  frostPoint,
  frostApex,
} from '../src/fourthEastPlan'
import { fourthEastExterior, fourthEastDisplays } from '../src/fourthEast'
import type { Point, World } from '../src/world'

const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8')),
  city = new City(w)
const landmark = w.buildings.find((b) => b.landmark === 'frost')!
const plates = fourthEastPlates(landmark)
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
test('Frost takes one City outline, preserves published height, separates the covered alley and entrance recess', () => {
  assert.equal(landmark.id, frostId)
  assert.deepEqual(
    w.buildings.filter((b) => isFourthEast(b.id)),
    [landmark]
  )
  const other = w.buildings.find((b) => b.id === '505100')!
  assert.deepEqual(fourthEastPlates(other), [])
  const g = new Batch()
  fourthEastExterior(other, g, city.ground, true)
  fourthEastDisplays(other, g, city.ground)
  assert.equal(g.idx.length, 0)
  assert.ok(Math.abs(frostApex - 16.86 - landmark.h) < 0.02)
  for (const [p, base, top] of plates) {
    assert.ok(top > (base ?? 0))
    const area = p.reduce((s, [x, z], i) => {
      const [a, b] = p[(i + 1) % p.length]
      return s + x * b - z * a
    }, 0)
    assert.ok(area < 0)
  }
  assert.ok(!contains(frostDoor, 18.6))
  assert.ok(!contains(frostLanding, frostDeckY + 0.04) && contains(frostLanding, frostDeckY - 0.04))
  for (let v = 906; v < 990; v += 1.4) {
    for (const u of [31.75, 34.3, 36.83]) assert.equal(contains(avenue(u, v), 19), false)
    if (v > 935 && v < 989.8) assert.ok(contains(avenue(34, v), 25))
  }
  for (const v of [953.1, 961.3, 969.2]) {
    assert.ok(!contains(avenue(-16, v), 20))
    assert.ok(contains(avenue(-16, v), 24.6))
  }
  for (const v of [956.69, 965.89]) assert.ok(contains(avenue(-17.87, v), 18.8))
})
test('Fourth Street displays use the shared shop atlas', () => {
  const g = new Batch()
  fourthEastDisplays(landmark, g, city.ground)
  assert.ok(g.idx.length / 3 > 60 && g.idx.length / 3 < 120)
  assert.equal(g.pos.length * 2, g.uv.length * 3)
  assert.ok(g.uv.every((u, i) => i % 2 === 1 || (u >= -512 && u < -480)))
})
for (const near of [true, false])
  test((near ? 'Near' : 'Far') + ' crown, stepped office floors, street clearances and landing', () => {
    const g = new Batch(),
      light = new Batch()
    fourthEastExterior(landmark, g, city.ground, near, 0.625, light)
    assert.ok(g.idx.length / 3 < (near ? 15500 : 5600), String(g.idx.length / 3))
    assert.ok(light.idx.length / 3 > 100 && light.idx.length / 3 < 320)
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
    const highest = g.pos.filter((v, i) => i % 3 === 1 && v > 174)
    assert.ok(highest.length > 4 && Math.max(...highest) < frostApex + 0.01)
    const mesh = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide })),
      ray = new Raycaster()
    function first([x, z]: Point, y: number, dir = new Vector3(0, -1, 0)) {
      ray.set(new Vector3(x, y, z), dir)
      return ray.intersectObject(mesh)[0]
    }
    for (const [u, v, y] of [
      [0, 914, 30.96],
      [48, 919, 26.89],
      [68, 916, 29.49],
      [76, 913, 24.71],
      [84, 918, 22.3],
      [44, 978, 88.33],
      [52, 978, 48.56],
      [64, 959, 54.01],
      [17, 990.12, 39.49],
      [-14, 945, 36.43],
    ]) {
      const hit = first(avenue(u, v), 181)
      assert.ok(hit && Math.abs(hit.point.y - y) < 0.06, [u, v, y, hit?.point.y].join())
    }
    for (const [a, b, y] of [
      [28.4, 17, 88.33],
      [28.4, -17, 88.33],
      [28.4, 0, 96.29],
      [21.38, 21.36, 112.11],
      [23, 2, 120.64],
      [0, 0, 151.89],
    ]) {
      const hit = first(frostPoint(a, b), 181)
      assert.ok(hit && Math.abs(hit.point.y - y) < 0.064, [a, b, y, hit?.point.y].join())
    }
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        const hit = first(frostPoint(4.74 * x, 4.63 * z), 181)
        assert.ok(hit && hit.point.y >= 173.38 && hit.point.y <= 174.16)
      }
    for (let j = 0; j < 24; j++) {
      const a = (j * Math.PI) / 12
      const hit = first(frostPoint(28.48 + 3.5 * Math.cos(a), 3.5 * Math.sin(a)), 103)
      assert.ok(hit && Math.abs(hit.point.y - frostDeckY) < 0.02)
    }
    const east = new Vector3(Math.cos(0.306), 0, Math.sin(0.306)),
      south = new Vector3(-Math.sin(0.306), 0, Math.cos(0.306))
    for (const v of [953.1, 961.3, 969.2]) {
      const hit = first(avenue(-21, v), 18.7, east)
      assert.ok(hit && hit.distance > 10.5)
    }
    for (const v of [956.69, 965.89]) {
      const hit = first(avenue(-21, v), 18.7, east)
      assert.ok(hit && hit.distance < 3)
    }
    for (const u of [31.74, 34.1, 36.76]) {
      const along = first(avenue(u, 899.5), 18.84, south)
      assert.ok(!along || along.distance > 91)
      for (const v of [937, 959, 986]) {
        const underside = first(avenue(u, v), 17.4, new Vector3(0, 1, 0))
        assert.ok(underside && Math.abs(underside.point.y - 23.95) < 0.013)
      }
    }
    const fixtures = new Mesh(light.geo(), mesh.material)
    for (const v of [934.67, 988.63]) {
      const hit = first(avenue(34.275, v), 17.4, new Vector3(0, 1, 0))
      assert.ok(hit && hit.point.y > 23.16 && hit.point.y < 23.22)
      const lamp = ray.intersectObject(fixtures)[0]
      assert.ok(lamp && lamp.point.y < hit.point.y && lamp.point.y > 23.14)
    }
    fixtures.geometry.dispose()
    for (const u of [-5.7, 0, 9, 15.5]) {
      const clearance = first(avenue(u, 991.2), 18.3, south.clone().negate())
      assert.ok(clearance && clearance.distance > 1.45)
    }
    mesh.material.dispose()
    mesh.geometry.dispose()
  })
