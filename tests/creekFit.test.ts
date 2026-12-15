import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { Batch } from '../src/mesh'
import { fitCreeks } from '../src/creekFit'

function landGrid() {
  const t = { x: -10, z: 0, cols: 7, rows: 4, heights: [] as number[], step: 10 }
  const land = new T.Group()
  for (let tile = 0; tile < 2; tile++) {
    const g = new T.PlaneGeometry(30, 30, 3, 3)
    for (let k = 0; k < 16; k++) {
      const x = tile * 3 + (k % 4),
        z = Math.floor(k / 4)
      g.attributes.position.setXYZ(k, x * 10 - 10, ((x + z) % 2) * 9, z * 10)
    }
    land.add(new T.Mesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide })))
  }
  return { t, land }
}
test('a bend across a tile seam follows the actual terrain planes at every triangle corner and centroid', () => {
  const { land, t } = landGrid()
  const b = new Batch()
  for (const [x, z] of [
    [-9, 3],
    [21, 27],
    [48, 2],
  ])
    b.vertex(x, 777, z, 0xffffff, 0, z / 30)
  b.idx.push(0, 1, 2)
  const { surface, refine } = fitCreeks(b, t, land)
  const ray = new T.Raycaster()
  const vertex = (n: number) => new T.Vector3().fromArray(surface.pos, 3 * surface.idx[n])
  let area = 0
  for (let i = 0; i < surface.idx.length; i += 3) {
    const a = vertex(i),
      b = vertex(i + 1),
      c = vertex(i + 2)
    const planar = Math.abs((b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x)) / 2
    assert.ok(planar > 0)
    area += planar
    for (const p of [a, b, c, new T.Triangle(a, b, c).getMidpoint(new T.Vector3())]) {
      ray.set(new T.Vector3(p.x, 50, p.z), new T.Vector3(0, -1, 0))
      const hit = ray.intersectObjects(land.children)[0]
      assert.ok(hit)
      assert.ok(Math.abs(p.y - hit.point.y - 0.025) < 1e-6)
    }
  }
  assert.ok(Math.abs(area - 699) < 1e-4)
  assert.ok(refine(0, 0) && refine(3, 0))
  for (let i = 0; i < surface.pos.length / 3; i++)
    assert.ok(Math.abs(surface.uv[2 * i + 1] - surface.pos[3 * i + 2] / 30) < 1e-7)
})
test('repeated vertices generate no water slivers or terrain refinements', () => {
  const { t, land } = landGrid()
  const b = new Batch()
  b.vertex(-2, 0, 2, 0)
  b.vertex(2, 0, 2, 0)
  b.idx.push(0, 1, 1)
  const { surface, refine } = fitCreeks(b, t, land)
  assert.equal(surface.idx.length, 0)
  assert.equal(refine(0, 0), false)
})
