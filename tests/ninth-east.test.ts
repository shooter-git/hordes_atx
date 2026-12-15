import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Vector3 } from 'three'
import { avenue } from '../src/avenuePlan'
import { wall } from '../src/frontage'
import { Batch } from '../src/mesh'
import { ninthEastWall } from '../src/ninthEast'
import { setbacks } from '../src/roofPlan'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const ring = world.buildings.find((b) => b.id === '505265')!.p
const layers = setbacks['505265']

test('Ninth and Congress keeps a folded tower, pitched crown, and two balcony clearances at both distances', () => {
  for (const near of [false, true]) {
    const g = new Batch(),
      light = new Batch()
    for (const [index, { p = ring, top, parent }] of layers.entries()) {
      const low = index === 0 ? 24.2 : layers[parent].top
      for (let j = 0; j < p.length; j++) {
        const face = wall(g, p[j], p[(j + 1) % p.length], 0)
        const owns = ninthEastWall(face, light, index, j, low, top, near, () => 24, 0.5)
        if (index === 0 && [0, 2, 4, 5, 11].includes(j)) assert.ok(owns)
      }
    }
    assert.ok(g.pos.every(Number.isFinite))
    assert.ok((g.idx.length + light.idx.length) / 3 < (near ? 6000 : 3000))
    let panes = 0
    for (let i = 0; i < g.uv.length; i += 2)
      if (g.uv[i] < -5000) {
        assert.equal(Math.floor(g.uv[i + 1] / 128), 32769)
        panes++
      }
    assert.ok(panes > 1200)
    const mesh = g.mesh()
    const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
    const roof = (u: number, v: number) => {
      const [x, z] = avenue(u, v)
      ray.ray.origin.set(x, 130, z)
      return ray.intersectObject(mesh)[0].point.y
    }
    assert.ok(Math.abs(roof(1, 376.94) - 90.1) < 0.06)
    assert.ok(Math.abs(roof(1, 371) - 85.52) < 0.1)
    assert.ok(Math.abs(roof(-16.2, 441) - 29.26) < 0.04)
    assert.ok(Math.abs(roof(-2.3, 446.93) - 29.26) < 0.04)
    assert.ok(Math.abs(roof(-8, 440) - 50.3) < 0.04)
    const [x, z] = avenue(1, 0)
    ray.ray.direction.set(x, 0, z)
    const front = (v: number) => {
      const [x, z] = avenue(-30, v)
      ray.ray.origin.set(x, 55, z)
      return ray.intersectObject(mesh)[0].distance
    }
    assert.ok(front(373.55) > front(366.1) + 1.29)
    // From within the Ninth Street balcony, a ray looking north must hit
    // the party wall before reaching the previous storefront's interior.
    const [dx, dz] = avenue(0, -1)
    ray.ray.direction.set(dx, 0, dz)
    for (const u of [-17.96, -16.21, -14.71]) {
      const [x, z] = avenue(u, 434.5)
      for (const y of [23.94, 25, 28.42, 32.1]) {
        ray.ray.origin.set(x, y, z)
        const d = ray.intersectObject(mesh)[0]?.distance
        assert.ok(Math.abs(d - 1.66) < 0.025)
      }
    }
    assert.ok(g.uv.some((v, i) => i % 2 === 0 && v === 1000))
    assert.ok(g.uv.some((v, i) => i % 2 === 0 && v === 3000))
    mesh.geometry.dispose()
  }
})
