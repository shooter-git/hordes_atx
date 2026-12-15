import { avenue } from '../src/avenuePlan'
import { fourthEastExterior } from '../src/fourthEast'
import { readFileSync } from 'node:fs'
import { Raycaster, Vector3 } from 'three'
import assert from 'node:assert/strict'
import test from 'node:test'
import { icon } from '../src/landmarks'
import { Batch } from '../src/mesh'
import type { World } from '../src/world'

const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))

test('Frost closes the soffit across the arcade and the entire covered alley', () => {
  const b = w.buildings.find((v) => v.landmark === 'frost')!
  const shell = new Batch()
  fourthEastExterior(b, shell, () => 16.86, true)
  const tower = shell.mesh()
  const ray = new Raycaster(new Vector3(), new Vector3(0, 1, 0))
  for (const [left, right, start, end] of [
    [31.4, 37.1, 934.4, 989.6],
    [-18.1, -9.8, 950.8, 972],
  ]) {
    for (let u = left; u < right; u += 0.51)
      for (let v = start; v < end; v += 0.53) {
        const [x, z] = avenue(u, v)
        ray.ray.origin.set(x, 22, z)
        const hit = ray.intersectObject(tower, false)[0]
        assert.ok(hit && hit.point.y <= 23.96, 'open underside at ' + u + ', ' + v)
      }
  }
  tower.geometry.dispose()
})

test('the Waterline upper gallery has an inset wall behind its outer colonnade', () => {
  const b = w.buildings.find((v) => v.landmark === 'waterline')!
  const shell = new Batch()
  icon(b, 0, 0, 0, shell, new Batch())
  const tower = shell.mesh()
  for (const a of [-0.32, Math.PI - 0.32]) {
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
