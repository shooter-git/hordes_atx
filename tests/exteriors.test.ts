import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { exterior, pitched } from '../src/exteriors'
import { Batch } from '../src/mesh'
import type { World } from '../src/world'

test('parcel crosswalk retains roof extents and finite geometry on every marked outline', () => {
  const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
  const matched = world.buildings.filter((b) => exterior(b))
  assert.equal(matched.length, 195)
  const roofs = matched.filter((b) => exterior(b).roof === 'hipped')
  assert.equal(roofs.length, 5)
  for (const b of roofs) {
    const mesh = new Batch()
    const rise = Math.min(4.2, b.h * 0.175)
    pitched(mesh, b, b.h - rise, rise)
    assert.ok(mesh.idx.length > 0)
    assert.ok(mesh.pos.every(Number.isFinite))
    assert.ok(mesh.idx.every((v) => v >= 0 && 3 * v < mesh.pos.length))
    const heights = mesh.pos.filter((_, i) => i % 3 === 1)
    assert.ok(Math.abs(Math.min(...heights) - (b.h - rise)) < 1e-5)
    assert.ok(Math.max(...heights) <= b.h + 1e-5)
    assert.ok(Math.max(...heights) > b.h - rise / 2)
  }
})
