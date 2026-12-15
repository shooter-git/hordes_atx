import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Batch } from '../src/mesh'
import { City } from '../src/city'
import { ninthDisplays, ninthExterior, ninthPlates, ninthWest } from '../src/ninthWest'
import type { Point, World } from '../src/world'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'

const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(w)
const site = w.buildings.find((b) => b.id === ninthWest)!
function area(p: Point[]) {
  return (
    p.reduce((s, [x, z], i) => {
      const [a, b] = p[(i + 1) % p.length]
      return s + x * b - z * a
    }, 0) / 2
  )
}
test('900–922 Congress roof cuts preserve City polygon area and all perimeter steps', () => {
  const base = ninthPlates(site).filter(([, low]) => low === null)
  assert.equal(base.length, 11)
  assert.ok(Math.abs(base.reduce((s, [p]) => s + area(p), 0) - area(site.p)) < 0.0001)
  for (const [x, z] of site.p) assert.ok(base.some(([p]) => p.some(([a, b]) => x === a && z === b)))
  for (const [p] of base) assert.ok(area(p) < -150)
})
test('Congress west roofs and mechanical cores match the lighting plates at both distances', () => {
  for (const near of [true, false]) {
    const g = new Batch()
    ninthExterior(site, g, city.ground, near)
    assert.ok(g.idx.length / 3 < (near ? 2500 : 850))
    assert.equal(g.uv.filter((v) => v < -5000).length, 4 * (8 * 5 + 8 * 3))
    const object = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide }))
    const ray = new Raycaster()
    for (const [i, x, z] of [
      [0, 7, 9],
      [1, 10, 25],
      [3, 12, 39],
      [9, 12, 81],
      [10, 37, 81],
      [11, 34, 9],
      [12, 9, 18],
      [15, 8, 60],
      [16, 9, 72],
      [17, 41, 9],
      [18, 36, 17],
    ]) {
      const [x0, z0] = site.p[0]
      const c = Math.cos(0.321),
        s = Math.sin(0.321)
      ray.set(new Vector3(x0 - c * x + s * z, 70, z0 - s * x - c * z), new Vector3(0, -1, 0))
      const hit = ray.intersectObject(object)[0]
      assert.ok(hit && Math.abs(hit.point.y - ninthPlates(site)[i][2]) < 0.05, 'plate ' + i)
    }
    object.material.dispose()
    object.geometry.dispose()
  }
  const g = new Batch()
  ninthDisplays(site, g, city.ground)
  assert.equal(g.idx.length, 9 * 6)
  assert.ok(g.uv.every((v, i) => i % 2 === 1 || (v >= -512 && v < -488)))
})

test('Ninth and Congress glass sits inside the stone returns', () => {
  const g = new Batch()
  ninthExterior(site, g, city.ground, true)
  const object = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide }))
  for (const [a, b] of [
    [0, 1],
    [28, 0],
  ]) {
    const [x, z] = site.p[a]
    const dx = site.p[b][0] - x,
      dz = site.p[b][1] - z,
      length = Math.hypot(dx, dz)
    const u = dx / length,
      v = dz / length
    function surface(t: number) {
      const ray = new Raycaster(
        new Vector3(x + u * t - v * 2, 31.3, z + v * t + u * 2),
        new Vector3(v, 0, -u)
      )
      return ray.intersectObject(object)[0].distance
    }
    const offset = surface(length - 2.84) - surface(length - 0.24)
    assert.ok(offset > 0.14 && offset < 0.18)
  }
  object.material.dispose()
  object.geometry.dispose()
})
