import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { avenue } from '../src/avenuePlan'
import { City } from '../src/city'
import { coloradoExterior } from '../src/colorado'
import { coloradoBlock, coloradoPlates, isColorado } from '../src/coloradoPlan'
import { Batch } from '../src/mesh'
import type { Point, World } from '../src/world'

const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(w)
const block = w.buildings.find((b) => b.id === coloradoBlock)!
const area = (p: Point[]) =>
  p.reduce((s, [x, z], i) => {
    const [X, Z] = p[(i + 1) % p.length]
    return s + (x * Z - X * z) * 0.5
  }, 0)
test('the two Colorado foundations exactly partition the original ring', () => {
  assert.deepEqual(
    w.buildings
      .filter((b) => isColorado(b.id))
      .map((b) => b.id)
      .sort(),
    ['488208', '615189', '698845']
  )
  const q = coloradoPlates(block)
  const bottom = q.filter(([, base]) => base === null)
  assert.equal(bottom.length, 2)
  assert.ok(Math.abs(area(block.p) - area(bottom[0][0]) - area(bottom[1][0])) < 1e-5)
  for (const corner of block.p) assert.ok(bottom.some(([p]) => p.includes(corner)))
  assert.equal(q.length, 8)
  assert.deepEqual(
    q.map(([, base]) => base),
    [null, null, 70.09, 70.09, 50.77, 50.77, 50.77, 50.77]
  )
})

test('both LODs agree with measured planes, including the seam and raised volumes', () => {
  for (const near of [false, true]) {
    const g = new Batch()
    const row = 2345 / 65536
    coloradoExterior(block, g, city.ground, near, row)
    assert.ok(g.idx.length / 3 < (near ? 1550 : 500))
    const obj = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide }))
    const ray = new Raycaster()
    for (const [u, v, y] of [
      [-131, 378, 70.09],
      [-131, 405, 50.77],
      [-150, 393.12, 72.56],
      [-150, 393.29, 50.77],
      [-111, 393.12, 70.09],
      [-111, 393.29, 72.56],
      [-152, 373, 74.35],
      [-110, 373, 74.25],
      [-128, 430, 55.98],
      [-124, 402, 55.47],
      [-142, 410, 57.11],
      [-145, 431, 53.88],
    ]) {
      const [x, z] = avenue(u, v)
      ray.set(new Vector3(x, 95, z), new Vector3(0, -1, 0))
      const hit = ray.intersectObject(obj)[0]
      assert.ok(hit && Math.abs(hit.point.y - y) < 0.01, [u, v, y, hit?.point.y].join())
    }
    let panes = 0
    for (let i = 0; i < g.uv.length; i += 2) {
      if (g.uv[i] >= -5000) continue
      assert.equal(Math.floor(g.uv[i + 1] / 128), 2346)
      panes++
    }
    assert.ok(panes > 0)
    obj.geometry.dispose()
    obj.material.dispose()
  }
})

test('back court structures take surveyed heights above the local grade', () => {
  for (const b of w.buildings.filter((b) => b.id === '488208' || b.id === '615189')) {
    const h = b.id === '615189' ? 1.13 : 3.73
    const [x, z] = b.p.reduce(([u, v], [a, d]) => [u + a / b.p.length, v + d / b.p.length], [0, 0])
    const [[p, base, top]] = coloradoPlates(b)
    assert.equal(p, b.p)
    assert.equal(base, null)
    assert.ok(Math.abs(top - city.ground(x, z) - h) < 0.015)
    const g = new Batch()
    coloradoExterior(b, g, city.ground, true)
    const ys = g.pos.filter((_, i) => i % 3 === 1)
    assert.ok(Math.abs(Math.max(...ys) - top) < 0.001)
    assert.ok(!g.uv.some((v) => v < -5000))
  }
})
