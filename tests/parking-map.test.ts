import assert from 'node:assert/strict'
import test from 'node:test'
import { countyGarage, garageAccess } from '../src/garagePlan'
import { parkingPins, parkingLabels } from '../src/parkingMap'
import { parkingSites, parkingPoint } from '../src/parkingSites'

test('parking pins use the open gates and only one surveyed county approach', () => {
  assert.equal(parkingPins.size, parkingSites.length + 1)
  assert.deepEqual(parkingPins.get(countyGarage), garageAccess)
  for (const p of parkingSites) assert.deepEqual(parkingPins.get(p.id), parkingPoint(p, p.gate, 0))
  assert.deepEqual(parkingLabels(1, 12, []), [])
  assert.deepEqual(parkingLabels(1.999, 6, []), [])
  assert.equal(parkingLabels(8, 0.75, []).filter((pin) => pin.tile).length, parkingPins.size)
})

test('parking labels stay anchored and clear on phone and desktop, including when a district or player covers a gate', () => {
  const [x, z] = garageAccess
  const blocked = [{ x, z, w: 41, h: 41 }]
  for (const [width, height] of [
    [330, 330],
    [490, 465],
    [400, 207],
  ]) {
    let previous = 0
    for (const zoom of [2, 4, 8]) {
      const unit = Math.max(4200 / width, 4950 / height) / zoom
      const pins = parkingLabels(zoom, unit, blocked)
      const count = pins.filter((pin) => pin.tile).length
      assert.ok(count > previous)
      previous = count
      for (const [i, p] of pins.entries()) {
        assert.deepEqual([p.x, p.z], parkingPins.get(p.id))
        assert.ok(Math.abs(p.x - x) >= 41 + p.r || Math.abs(p.z - z) >= 41 + p.r)
        if (p.tile) assert.ok(p.r / unit >= 5.99 && p.r / unit <= 7.01)
        for (const q of pins.slice(0, i))
          assert.ok(Math.abs(p.x - q.x) >= p.r + q.r || Math.abs(p.z - q.z) >= p.r + q.r)
      }
    }
  }
})
