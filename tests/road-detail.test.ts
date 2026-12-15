import { bevel } from '../src/roadJoin'
import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { bridgeFixtures, lampSites } from '../src/lampSites'
import { pools } from '../src/pools'
import type { World } from '../src/world'

test('deck lights and their illumination share only the bridge station pattern', () => {
  const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
  const roads = w.roads.filter(bridgeFixtures)
  assert.deepEqual(roads.map((r) => r.name).sort(), [
    'CONGRESS AVE',
    'S 1ST ST',
    'S CONGRESS AVE',
    'S LAMAR BLVD',
  ])
  const deck = { ...w, roads }
  const atlas = pools(deck)
  const { width, height, data } = atlas.image
  assert.ok(data)
  let total = 0
  for (const road of roads) {
    for (let i = 1; i < road.p.length; i++) {
      const [x, z] = road.p[i - 1],
        [X, Z] = road.p[i]
      const length = Math.hypot(X - x, Z - z)
      let lamps = 0
      lampSites(deck, road, i, (station, lateral, side, reach) => {
        if (road.name === 'S 1ST ST') {
          assert.equal(reach, lamps < 48 ? 1.3 : 3.15)
        } else {
          assert.equal(reach, road.name === 'S LAMAR BLVD' ? 2.21 : 2.62)
          assert.equal(side, lamps % 2 ? -1 : 1)
        }
        const u = (X - x) / length,
          v = (Z - z) / length,
          b = lateral - side * reach
        const px = Math.round((x + u * station + v * b + 2100) / 2)
        const pz = Math.round((z + v * station - u * b + 1500) / 2)
        assert.ok(pz >= 0 && pz < height && px >= 0 && px < width)
        assert.ok(Number(data[pz * width + px]) > 220)
        lamps++
      })
      assert.equal(
        lamps,
        i !== 1
          ? 0
          : road.name === 'S 1ST ST'
            ? 60
            : road.name === 'CONGRESS AVE'
              ? 9
              : road.name === 'S LAMAR BLVD'
                ? 7
                : 0
      )
      total += lamps
    }
  }
  assert.ok(total > 40)
  atlas.dispose()
})

test('sharp bends cap the outside gap with upward-facing faces', () => {
  const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
  let count = 0
  for (const r of [...w.roads, ...(w.sidewalks ?? [])]) {
    for (let i = 2; i < r.p.length; i++) {
      const patch = bevel(r, i)
      if (!patch) continue
      const [[x, z], [a, b], [c, d]] = patch
      assert.ok((b - z) * (c - x) - (a - x) * (d - z) > 0)
      count++
    }
  }
  assert.ok(count > 30)
})
