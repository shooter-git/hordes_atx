import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { TowerTime } from '../src/towerTime'

test('all four tower faces show the same local time after advances, midnight and rewinds', () => {
  const clock = new TowerTime(60, 2, -1200)
  const matrix = new T.Matrix4()
  for (const [hour, h, m] of [
    [10, 300, 0],
    [10.5, 315, 180],
    [23.75, 352.5, 270],
    [24, 0, 0],
    [25.25, 37.5, 90],
    [3, 90, 0],
  ]) {
    clock.setTime(hour)
    for (let side = 0; side < 4; side++) {
      for (const hand of [0, 1]) {
        clock.getMatrixAt(side * 2 + hand, matrix)
        const angle = ((hand ? m : h) * Math.PI) / 180
        const v = new T.Vector3(0, 1, 0)
          .transformDirection(matrix)
          .applyAxisAngle(new T.Vector3(0, 1, 0), (-side * Math.PI) / 2)
        assert.ok(v.distanceTo(new T.Vector3(Math.sin(angle), Math.cos(angle), 0)) < 1e-5)
      }
    }
  }
})
