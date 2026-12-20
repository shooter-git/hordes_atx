import assert from 'node:assert/strict'
import { test } from 'node:test'
import { clearRoads } from '../src/clearance'
import { registerPedestrians } from '../src/junction'
import { parkingFor } from '../src/parkingCuts'
import { parkingSites, parkingLocal, parkingPoint } from '../src/parkingSites'
import { profileStreets } from '../src/streetProfiles'
import { city } from './lavacaChecks'
import type { Point } from '../src/world'

test('West Twelfth and Lavaca share one City footprint with two independent garages', () => {
  const both = parkingFor([{ id: '465780' }])
  assert.deepEqual(both.map((p) => p.id).sort(), ['465780', '465780w'])
  for (const site of both) {
    for (const u of [-site.width / 2 + 0.18, 0, site.width / 2 - 0.18]) {
      for (const v of [1, site.length - 0.18])
        assert.equal(city.parking.at(...parkingPoint(site, u, v)), site)
    }
  }
})

test('No lamppost obstructs the first eight metres of a fitted garage approach', () => {
  const lamps: Point[] = []
  const w = profileStreets(clearRoads(city.world), city.world)
  registerPedestrians(w, [], lamps)
  assert.ok(lamps.length > 100)
  for (const site of parkingSites) {
    const [X, Z] = parkingPoint(site, site.gate, 0)
    for (const [x, z] of lamps) {
      if (Math.abs(x - X) > 10 || Math.abs(z - Z) > 10) continue
      const [u, v] = parkingLocal(site, x, z)
      if (v >= -8 && v <= 0.25) assert.ok(Math.abs(u - site.gate) > site.span / 2 + 0.19, site.id)
    }
  }
})

test('Each corner street agrees with the class 2 survey at both ends', () => {
  for (const [id, start, end] of [
    [57, 35.92, 37.97],
    [60, 35.01, 36.41],
    [61, 36.41, 37.97],
    [833, 35.01, 35.92],
  ]) {
    const points = city.world.roads[id].p
    assert.ok(Math.abs(city.ground(...points[0]) - start) < 0.035)
    assert.ok(Math.abs(city.ground(...points[points.length - 1]) - end) < 0.035)
  }
})
