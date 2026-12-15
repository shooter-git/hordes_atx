import { readFileSync } from 'node:fs'
import { Raycaster, Vector3 } from 'three'
import assert from 'node:assert/strict'
import test from 'node:test'
import { icon } from '../src/landmarks'
import { Batch } from '../src/mesh'
import type { World } from '../src/world'

const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))

test('the Frost tower closes the underside of its projecting first tier', () => {
  const b = w.buildings.find((v) => v.landmark === 'frost')!
  const shell = new Batch()
  const base = icon(b, 0, 0, 0, shell, new Batch())
  const tower = shell.mesh()
  const ray = new Raycaster(new Vector3(), new Vector3(0, 1, 0))
  // Probe the entire clipped outline, including the four cantilevered corners.
  let samples = 0
  for (let x = -33.75; x < 34; x += 1.5) {
    for (let z = -30.75; z < 31; z += 1.5) {
      if (Math.abs(x) + Math.abs(z) > 57.95) continue
      const a = -0.32
      ray.ray.origin.set(x * Math.cos(a) + z * Math.sin(a), base - 1, z * Math.cos(a) - x * Math.sin(a))
      const hit = ray.intersectObject(tower, false)[0]
      assert.ok(hit && Math.abs(hit.point.y - base) < 0.001, 'open underside at ' + x + ', ' + z)
      samples++
    }
  }
  assert.ok(samples > 1700)
  tower.geometry.dispose()
})

test('the Waterline upper gallery has an inset wall behind its outer colonnade', () => {
  const b = w.buildings.find((v) => v.landmark === 'waterline')!
  const shell = new Batch()
  icon(b, 0, 0, 0, shell, new Batch())
  const tower = shell.mesh()
  for (const a of [-.32, Math.PI - .32]) {
    const distance = (x: number) => {
      const ray = new Raycaster(
        new Vector3(x * Math.cos(a) + 40 * Math.sin(a), b.h - 7, 40 * Math.cos(a) - x * Math.sin(a)),
        new Vector3(-Math.sin(a), 0, -Math.cos(a))
      )
      return ray.intersectObject(tower, false)[0].distance
    }
    assert.ok(distance(4) - distance(0) > 4)
  }
  tower.geometry.dispose()
})
