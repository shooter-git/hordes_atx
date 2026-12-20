import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster } from 'three'
import { city, pos, down } from './lavacaChecks'
import { Batch } from '../src/mesh'
import { crow } from '../src/nuecesPlan'
import { nuecesExterior } from '../src/nueces'

for (const near of [false, true])
  test(
    '805 Rio Grande keeps the inset porch, stepped hips and low north shed, near=' + near,
    () => {
      const b = city.world.buildings.find((b) => b.id === crow)!
      const g = new Batch()
      nuecesExterior(b, g, city.ground, near)
      const mesh = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide }))
      const ray = new Raycaster()
      function surface(u: number, v: number, h = 34) {
        ray.set(pos(u, v, h), down)
        const hit = ray.intersectObject(mesh)[0]
        assert.ok(hit, [u, v, h].join())
        return hit.point.y
      }
      // Distinguish the porch, broad high crown, sloped bay, rear ridge,
      // flat rear extension and the low, north-draining lean-to.
      for (const [u, v, h] of [
        [-693.4, 514.8, 23.5],
        [-687, 516, 29.17],
        [-691.1, 517.2, 27.69],
        [-681, 516.27, 28.55],
        [-687, 522, 26.47],
        [-680.2, 510.8, 22.95],
        [-680.2, 513.6, 23.72],
      ]) {
        const top = surface(u, v)
        assert.ok(Math.abs(top - h) < 0.06, [u, v, top, h].join())
        const p = pos(u, v, h)
        // The 19 cm canopy has open air below the slab. The hips use
        // eight collision layers beneath the continuously sloping mesh.
        const depth = h === 23.5 ? 0.1 : 0.32
        assert.ok(city.solid(p.x, h - depth, p.z), [u, v, 'unsupported'].join())
        assert.ok(!city.solid(p.x, h + 0.32, p.z), [u, v, 'blocked above'].join())
      }
      for (const u of [-694.05, -693.23, -692.12])
        for (const v of [512.4, 514.4, 516.3, 518.43]) {
          const p = pos(u, v, 20.51)
          assert.equal(city.blocked(p.x, p.z, 0.35), false)
          assert.ok(!city.solid(p.x, p.y + 1.62, p.z))
          assert.ok(Math.abs(city.ground(p.x, p.z) - surface(u, v, 21.1)) < 0.025)
        }
      const post = pos(-694.54, 514.38, 20)
      assert.ok(city.blocked(post.x, post.z))
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  )
