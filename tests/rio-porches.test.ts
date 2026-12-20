import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { avenue } from '../src/avenuePlan'
import { Batch } from '../src/mesh'
import { nuecesExterior } from '../src/nueces'
import { thresholds } from '../src/nuecesPlan'
import { rioExterior } from '../src/rio'
import { rioGrounds } from '../src/rioGrounds'
import { city, down } from './lavacaChecks'

// Approach along the stair axis. Positive run is towards the street.
// Sayers and Gilfillan have usable decks beyond the top step. Martin's
// upper gallery is inside the closed building, so stop at its outer wall.
const porches = [
  { id: '675245', u: -690.28, v: 580.18, a: -1, b: 0, run: 2.94, top: 20.38, end: -1.55 },
  { id: '588017', u: -640.83, v: 579.1, a: 0, b: -1, run: 3.23, top: 25.51, end: -1.95 },
  { id: '568273', u: -630.25, v: 650.71, a: 0, b: 1, run: 3.83, top: 23.48, end: 0.45 },
]
for (const { id, u, v, a, b, run, top, end } of porches)
  test('Rio Grande exterior walk and visible stairs agree to the wall ' + id, () => {
    const building = city.world.buildings.find((b) => b.id === id)!
    assert.ok(building)
    const at = (t: number, d = 0) => avenue(u + a * t - b * d, v + b * t + a * d)
    for (const near of [false, true]) {
      const g = new Batch()
      rioExterior(building, g, city.ground, near)
      rioGrounds(id, g, city.ground, near)
      const mesh = new Mesh(g.geo(), new MeshBasicMaterial())
      const ray = new Raycaster()
      function check(t: number, d: number) {
        const [x, z] = at(t, d)
        const y = city.ground(x, z)
        const label = [id, near, t, d, y].join()
        assert.ok(!city.blocked(x, z, 0.34), label)
        ray.set(new Vector3(x, top + 0.5, z), down)
        const hit = ray.intersectObject(mesh)[0]?.point.y
        // Foot support interpolates risers. The next tread is up to
        // one step higher than the ramp, but the deck itself is flat.
        assert.ok(Math.abs(hit - y) < (t <= 0 ? 0.035 : 0.21), label + ' tread ' + hit)
        if (t <= 0) assert.ok(Math.abs(y - top) < 0.02, label)
        return y
      }
      for (const d of [-0.63, 0, 0.63]) {
        let prev = city.ground(...at(run + 0.1, d))
        for (let t = run - 0.01; t >= end; t -= 0.05) {
          const y = check(t, d)
          assert.ok(Math.abs(y - prev) < 0.2, id + ' discontinuity at ' + t)
          prev = y
        }
      }
      if (end < 0) for (const t of [-0.55, -1.3]) for (const d of [-1.92, 1.92]) check(t, d)
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  })

// Sample the actual City entry point, including its regional guard.
// Two western staircases cross the former x = -820 boundary mid-flight.
test('Nueces entrances keep continuous support over each visible tread', () => {
  assert.ok(Object.keys(thresholds).length >= 11)
  for (const [id, [u, v, a, b, depth, top, , run]] of Object.entries(thresholds)) {
    const building = city.world.buildings.find((b) => b.id === id)!
    assert.ok(building)
    for (const near of [false, true]) {
      const g = new Batch()
      nuecesExterior(building, g, city.ground, near)
      const mesh = new Mesh(g.geo(), new MeshBasicMaterial())
      const ray = new Raycaster()
      for (const d of [-0.64, 0, 0.64]) {
        let previous
        for (let t = depth + run + 0.37; t > 0.37; t -= 0.05) {
          const [x, z] = avenue(u + a * t - b * d, v + b * t + a * d)
          const y = city.ground(x, z)
          const label = [id, near, t, d, y].join()
          assert.ok(!city.blocked(x, z, 0.34), label)
          if (previous !== undefined) assert.ok(Math.abs(y - previous) < 0.12, label)
          previous = y
          if (t >= depth + run - 0.035) continue
          ray.set(new Vector3(x, top + 0.33, z), down)
          const hit = ray.intersectObject(mesh)[0]?.point.y
          assert.ok(Math.abs(hit - y) < 0.18, label + ' tread ' + hit)
        }
      }
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }
})
