import { test } from 'node:test'
import assert from 'node:assert/strict'
import { city } from './lavacaChecks'
import { grangerPosts, grangerPanels, grangerStreet } from '../src/grangerStreet'
import { Batch } from '../src/mesh'
import { signsFor } from '../src/streetSigns'
import { registerPedestrians } from '../src/junction'
import { streetTrees } from '../src/trees'
import { inLane } from '../src/clearance'
import { readFileSync } from 'node:fs'
import type { World } from '../src/world'

test('Guadalupe payment posts avoid trunks, street lanes, walls, lamps and existing signs', () => {
  const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
  const planted = streetTrees(w, city),
    occupied = planted.slice()
  registerPedestrians(w, planted, occupied)
  const signs = signsFor(w, city, occupied)
  assert.equal(grangerPosts.length, 4)
  for (const [x, z] of grangerPosts) {
    assert.equal(city.blocked(x, z, 0.4), false)
    assert.equal(inLane(w, x, z), false)
    assert.ok(
      [...occupied, ...(w.trees ?? []), ...signs].every(([u, v]) => Math.hypot(x - u, z - v) > 0.78)
    )
  }
  for (const [x, z] of grangerPanels) assert.equal(signs.filter(([u, v]) => x === u && z === v).length, 1)
})
test('Granger signs are unlit, topped at road-sign height and use the existing posts on Eleventh', () => {
  const g = new Batch(),
    light = new Batch()
  grangerStreet(g, city.ground, light)
  assert.equal(light.idx.length, 0)
  assert.ok(g.pos.every(Number.isFinite) && g.idx.length / 3 < 570)
  for (const p of [...grangerPosts, ...grangerPanels]) {
    const ys = []
    for (let i = 0; i < g.pos.length; i += 3)
      if (Math.hypot(g.pos[i] - p[0], g.pos[i + 2] - p[1]) < 0.33)
        ys.push(g.pos[i + 1] - city.ground(...p))
    const mounted = grangerPanels.includes(p)
    assert.ok(ys.length > 10)
    assert.ok(Math.min(...ys) > (mounted ? 1.7 : -0.1) && Math.min(...ys) < (mounted ? 1.9 : 0.15))
    assert.ok(Math.max(...ys) < (mounted ? 2.31 : 2.95))
  }
})
