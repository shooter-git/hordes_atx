import assert from 'node:assert/strict'
import { test } from 'node:test'
import { avenue, inAvenue } from '../src/avenuePlan'
import { Batch } from '../src/mesh'
import { peaseCourt } from '../src/peaseCourt'
import { Mesh, MeshBasicMaterial, Vector3, Raycaster } from 'three'

test('North court follows crossfall and keeps stripes inside the shade posts', () => {
  const h = (x: number, z: number) => {
    const [u, v] = inAvenue(x, z)
    return 27.53 - 0.0015 * (u + 756.2) + 0.01 * (v - 140) + 0.003 * Math.sin(u)
  }
  const g = new Batch()
  peaseCourt(g, h)
  assert.ok(g.idx.length > 1800 && g.idx.length < 3900)
  assert.equal(g.pos.length, g.rgb.length)
  for (let i = 0; i < g.pos.length; i += 3) {
    const [x, y, z] = g.pos.slice(i, i + 3),
      [u, v] = inAvenue(x, z),
      rise = y - h(x, z)
    assert.ok(Math.abs(u + 756.2) < 10.76 && Math.abs(v - 140) < 6.8)
    assert.ok(rise > 0.073 && rise < 0.079)
  }
  const mesh = new Mesh(g.geo(), new MeshBasicMaterial())
  function stripe(u: number, v: number) {
    const [x, z] = avenue(-756.2 + u, 140 + v)
    const hits = new Raycaster(new Vector3(x, 40, z), new Vector3(0, -1, 0)).intersectObject(mesh)
    assert.ok(hits.length > 0, [u, v].join())
  }
  for (const s of [-1, 1]) {
    stripe(s * 10.72, 0.5)
    stripe(s * 5.28, 0.5)
    stripe(s * 7.92, -1.823)
    stripe(s * 7.92, 1.823)
    stripe(s * (5.28 - 1.823), 0)
    stripe(s * 1.56, 0)
    stripe(s * 3.5, -6.76)
  }
  stripe(-8.1, 4.8)
  mesh.geometry.dispose()
  mesh.material.dispose()
})
