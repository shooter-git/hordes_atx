import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { StreamRange } from '../src/streamRange'
import { clearRoads } from '../src/clearance'
import { profileStreets } from '../src/streetProfiles'
import type { World } from '../src/world'

test('cold Low loads include ends and midpoints of every City road, path and parcel', () => {
  const source: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
  const world = profileStreets(clearRoads(source), source)
  let misses = 0
  for (const features of [world.roads, world.sidewalks!, world.buildings]) {
    for (const feature of features) {
      const { p } = feature
      if (!p.length) continue
      const [a, b] = p[features === world.roads ? Math.floor(p.length / 2) : 0]
      const range = new StreamRange((Math.floor(a / 240) + 0.5) * 240, (Math.floor(b / 240) + 0.5) * 240)
      range.add(p, 'w' in feature ? feature.w / 2 : 0)
      for (let i = 0; i < p.length; i++) {
        const [x, z] = p[i],
          [u, v] = p[(i + 1) % p.length]
        if (Math.hypot(x - range.x, z - range.z) >= 440) misses++
        assert.ok(range.distance(x, z) <= 120)
        assert.ok(range.distance((x + u) / 2, (z + v) / 2) <= 120)
        assert.ok(range.distance(x + 50, z) < 175)
      }
      assert.ok(range.distance(1e6, -1e6) > 5000)
    }
  }
  assert.ok(misses > 0)
})
