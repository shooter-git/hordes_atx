import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { clearRoads } from '../src/clearance'
import { cut, joinShift } from '../src/roadJoin'
import { profileStreets } from '../src/streetProfiles'
import type { Road, World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const display = profileStreets(clearRoads(world), world)

function segment(road: Road, i: number) {
  const [x, z] = road.p[i - 1],
    [X, Z] = road.p[i]
  const length = Math.hypot(X - x, Z - z)
  const u = (X - x) / length,
    v = (Z - z) / length
  const shift = cut(road, i)
  function point(a: number, b: number) {
    const along = a + shift(a, b)
    return { x: x + along * u + v * b, z: z + along * v - u * b }
  }
  return { point, length, shift }
}

test('both sides of each Rainey taper meet at the same cut across the pavement', () => {
  const r = display.roads.find(
    (r) => r.name === 'RAINEY ST' && r.p[0][0] === 82.2 && r.p[0][1] === 1868.4
  )
  assert.ok(r && r.p.length === 4)
  for (let i = 1; i < r.p.length - 1; i++) {
    const left = segment(r, i),
      right = segment(r, i + 1)
    for (let step = -42; step <= 42; step++) {
      const lateral = step * 0.1
      const a = left.point(left.length, lateral)
      const b = right.point(0, lateral)
      const width = Math.hypot(a.x - b.x, a.z - b.z)
      assert.ok(width < 1e-6, 'join ' + i + ' gap ' + width + ' at offset ' + lateral)
      assert.equal(left.shift(left.length, lateral), joinShift(r, i, left.length, lateral))
    }
  }
})

test('projected street and walk edges advance without folding or displacing bridge edges', () => {
  const check = (r: Road) => {
    for (let i = 1; i < r.p.length; i++) {
      const { length, shift } = segment(r, i)
      if (length < 0.05) continue
      for (const offset of [-r.w / 2, r.w / 2]) {
        const start = shift(0, offset),
          end = length + shift(length, offset)
        assert.ok(Number.isFinite(end) && Number.isFinite(start) && end > start, r.name)
        if (i === 1 || r.bridge != null) assert.equal(Math.abs(start), 0)
        if (i === r.p.length - 1 || r.bridge != null) assert.equal(end, length)
      }
    }
  }
  for (const r of [...display.roads, ...(display.sidewalks ?? [])]) check(r)
  // A very short hairpin would fold the inside edge under an unlimited miter.
  const hairpin: Road = {
    p: [
      [0, 0],
      [0, 25],
      [0.2, 24.92],
      [0, 0],
    ],
    w: 10,
  }
  check(hairpin)
  check({ ...hairpin, bridge: 8 })
})
