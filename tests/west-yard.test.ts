import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import { westYardExterior } from '../src/westYard'
import {
  centre,
  gazebo,
  isWestYard,
  northRoof,
  sideRoof,
  smallRoof,
  westGreenhouse,
  westYardPlates,
} from '../src/westYardPlan'
import type { World } from '../src/world'

const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(w)
const units = w.buildings.filter((b) => isWestYard(b.id) && b.id !== westGreenhouse.id)
const yard = units.concat(westGreenhouse)
test('the four City outlines survive unchanged and the later glasshouse stands separately', () => {
  assert.deepEqual(units.map((b) => b.id).sort(), ['464701', '591121', '700443', '733184'])
  assert.ok(isWestYard(westGreenhouse.id))
  for (const b of yard) {
    const q = westYardPlates(b)
    const foundations = q.filter(([, base]) => base === null)
    assert.equal(foundations.length, 1)
    assert.equal(foundations[0][0], b.p)
    for (const [, base, top] of q) if (base !== null) assert.ok(top > base)
  }
  const other = units.find((b) => b.id === northRoof)!
  const [x, z] = centre(other.p)
  assert.ok(westGreenhouse.p.every(([a, d]) => Math.hypot(a - x, d - z) > 8))
  assert.ok(!isWestYard('465443'))
})

test('projected roof surfaces, open pavilion, lighting and budgets survive both detail levels', () => {
  const peaks: Record<string, number> = {
    [gazebo]: 40.62,
    [northRoof]: 40.68,
    [sideRoof]: 37.42,
    [smallRoof]: 40.56,
    [westGreenhouse.id]: 40.64,
  }
  for (const near of [false, true]) {
    let triangles = 0
    for (const b of yard) {
      const g = new Batch()
      westYardExterior(b, g, city.ground, near, 1125 / 65536)
      triangles += g.idx.length / 3
      assert.ok(g.pos.every(Number.isFinite))
      assert.equal(g.pos.length / 3, g.uv.length / 2)
      const mesh = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide }))
      const [x, z] = b.id === westGreenhouse.id ? centre([b.p[0], b.p[6]]) : centre(b.p)
      const ray = new Raycaster(new Vector3(x, 56, z), new Vector3(0, -1, 0))
      const hit = ray.intersectObject(mesh)[0]
      assert.ok(hit && Math.abs(hit.point.y - peaks[b.id]) < 0.02, b.id)
      if (b.id === gazebo) {
        ray.set(new Vector3(x, 38.22, z), new Vector3(1, 0, 0))
        assert.equal(ray.intersectObject(mesh).length, 0)
      }
      let panes = 0
      for (let i = 0; i < g.uv.length; i += 2) {
        if (g.uv[i] >= -5000) continue
        panes++
        assert.equal(Math.floor(g.uv[i + 1] / 128), 1126)
      }
      assert.equal(panes, b.id === westGreenhouse.id ? 32 : 0)
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
    assert.ok(triangles < (near ? 2550 : 900))
  }
})
