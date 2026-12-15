import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { City } from '../src/city'
import { crossing } from '../src/landingPlan'
import { latticeRail } from '../src/lattice'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
// End and first point inboard, deck elevation and half-width. A small
// centreline drop can hide a much larger one at the downhill corner.
const [west, , east] = crossing
const ends = [
  ['North crossing, west', -31.14, 1482.648, -28.966, 1486.744, 5.85, 1.21],
  ['North crossing, east', 7.667, 1521.88, 3.848, 1518.451, 6.52, 1.21],
  ['Corgan, west', west.x, west.z, west.a, west.b, 7.87, 1.21],
  ['Corgan, east', east.a, east.b, east.x, east.z, 7.04, 1.21],
  ['Hartman, north', -109.74, 1622.24, -109.01, 1625.79, 2.8, 2.23],
  ['Hartman, south', -87.15, 1676.21, -89.47, 1671.89, 3.65, 2.23],
] as const

for (const [name, x, z, a, b, deck, r] of ends) {
  test(name + ' approach meets dry land at both sides of the walk', () => {
    const length = Math.hypot(a - x, b - z)
    const u = (x - a) / length,
      v = (z - b) / length
    for (const d of [0, 0.4 - r, r - 0.4]) {
      for (const direction of [-1, 1]) {
        let prev: number | undefined
        for (let j = 0; j <= 36; j++) {
          const t = direction === 1 ? -0.5 + j / 8 : 4 - j / 8
          const X = x + u * t - v * d,
            Z = z + v * t + u * d
          const y = city.ground(X, Z, prev)
          const location = [X, Z, d, t].map((p) => p.toFixed(3)).join(', ')
          assert.ok(!city.wet(X, Z) && !city.blocked(X, Z) && !latticeRail(X, Z, y, 0.32), location)
          if (t === 0) assert.ok(Math.abs(y - deck) < 0.001, location)
          if (prev !== undefined)
            assert.ok(Math.abs(y - prev) < 0.08, `${location} step from ${prev} to ${y}`)
          prev = y
        }
      }
    }
  })
}
