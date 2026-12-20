import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster } from 'three'
import { Batch } from '../src/mesh'
import { city, pos, down } from './lavacaChecks'
import { entrySteps, patio, awning, posada, stratford } from '../src/nuecesPlan'
import { guadStack, officeFloor, poolDeck, shoulder, cap } from '../src/guadStackPlan'
import { northExterior } from '../src/northExterior'

function exterior(id: string, near: boolean) {
  const b = city.world.buildings.find((b) => b.id === id)!
  const g = new Batch()
  northExterior(id)!(b, g, city.ground, near)
  return new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide }))
}
for (const near of [false, true]) {
  test('Open canopy floors and solid roof decks on Nueces and Rio Grande, near=' + near, () => {
    for (const [id, u, v, top] of [
      [patio, -591, 760, 18.44],
      [awning, -681, 550.5, 22.94],
    ] as const) {
      const mesh = exterior(id, near)
      const p = pos(u, v, top)
      const ground = city.ground(p.x, p.z)
      assert.ok(!city.blocked(p.x, p.z, 0.34), id)
      assert.ok(!city.solid(p.x, ground + 1.62, p.z))
      assert.ok(city.solid(p.x, top - 0.1, p.z))
      const hit = new Raycaster(pos(u, v, top + 1), down).intersectObject(mesh)[0]
      assert.ok(Math.abs(hit.point.y - top) < 0.01, id)
      const [x, z] = city.world.buildings.find((b) => b.id === id)!.p[0]
      assert.ok(city.blocked(x, z, 0.11))
    }
  })
  test(
    'Sixth and Guadalupe keeps the diagonal, pool terrace and stepped crown open to the sky, near=' +
      near,
    () => {
      const mesh = exterior(guadStack, near)
      for (const [u, v, y] of [
        [-462, 710, officeFloor],
        [-438, 761, poolDeck],
        [-438, 732, cap],
        [-408, 749, shoulder],
      ]) {
        const p = pos(u, v, cap + 3)
        const hit = new Raycaster(p, down).intersectObject(mesh)[0]
        assert.ok(hit && Math.abs(hit.point.y - y) < 0.2, [u, v, y, hit?.point.y].join())
        assert.ok(city.solid(p.x, y - 0.1, p.z))
        assert.ok(!city.solid(p.x, y + 0.2, p.z))
      }
    }
  )
  test('Front steps on Sixth and Seventh support the player to the wall, near=' + near, () => {
    for (const [i, [u, v, a, b, , top, , run]] of entrySteps.entries()) {
      const mesh = exterior(i === 0 ? posada : stratford, near)
      for (const d of [-0.64, 0, 0.64]) {
        let previous
        for (let t = run + 0.37; t > 0.37; t -= 0.05) {
          const p = pos(u + a * t - b * d, v + b * t + a * d, top + 0.33)
          const y = city.ground(p.x, p.z)
          assert.ok(!city.blocked(p.x, p.z, 0.34), [i, d, t].join())
          if (previous !== undefined) assert.ok(Math.abs(y - previous) < 0.12)
          previous = y
          if (t >= run - 0.035) continue
          const hit = new Raycaster(p, down).intersectObject(mesh)[0]
          assert.ok(hit && Math.abs(hit.point.y - y) < 0.16, [i, t, d, hit?.point.y, y].join())
        }
      }
    }
  })
}
