import assert from 'node:assert/strict'
import test from 'node:test'
import { survey } from '../src/uptownPlan'

test('no steep roof north of 15th Street comes down to the ground', () => {
  for (const [id, row] of Object.entries(survey))
    for (const [, , , half, , eave, ridge] of row.r ?? [])
      assert.ok(eave - row.y > 2.4 || ridge - eave <= 1.2 * half + 0.01, `${id}: eave ${(eave - row.y).toFixed(1)} m up`)
})
