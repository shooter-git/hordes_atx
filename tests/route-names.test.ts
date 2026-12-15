import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { City } from '../src/city'
import districts from '../src/data/districts.json'
import type { World } from '../src/world'

test('district waypoints on named streets resolve to the matching road centerline', () => {
  const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
  const city = new City(world)
  for (const [label, road] of Object.entries({
    'Sixth Street': 'E 6TH ST',
    'Red River': 'RED RIVER ST',
    Rainey: 'RAINEY ST',
    'South First': 'S 1ST ST',
    SoCo: 'S CONGRESS AVE',
    Congress: 'CONGRESS AVE',
  })) {
    const [, x, z] = districts.sectors.find((a) => a[0] === label)!
    const nearest = city.road(+x, +z)
    const named = city.road(+x, +z, road)
    assert.ok(world.roads.some((r) => r.name === road))
    assert.ok(Math.hypot(nearest.x - named.x, nearest.z - named.z) < 0.1, label)
  }
})
