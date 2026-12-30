import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { City, within } from '../src/city'
import { Rows } from '../src/rows'
import type { Point, World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
// Numbers that are the same every time.
let seed = 7
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647

test('looked up in rows, the lake and the edge of the city are where they were', () => {
  const lists: [string, Point[][]][] = [
    ['lake', world.water],
    ['edge', [world.boundary!]],
    // Outlines one in another, with sides that lie on a row's own line.
    ['steps', [[[0, 0], [8, 0], [8, 8], [16, 8], [16, 16], [0, 16]], [[4, 4], [12, 4], [12, 12], [4, 12]]]],
  ]
  for (const [name, rings] of lists) {
    const rows = new Rows(rings),
      corners = rings.flat()
    const before = (x: number, z: number) => rings.reduce((wet, p) => wet !== within(x, z, p), false)
    let inside = 0
    for (let i = 0; i < 20000; i++) {
      // Beside the corners for the most part, right on their lines too, and well away from them.
      const [a, b] = corners[Math.floor(random() * corners.length)],
        far = i % 3 ? 6 : 400,
        x = i % 5 ? a + (random() - 0.5) * far : a,
        z = i % 7 ? b + (random() - 0.5) * far : b
      if (rows.has(x, z)) inside++
      assert.equal(rows.has(x, z), before(x, z), `${name} at ${x}, ${z}`)
    }
    assert(inside > 500, `${name}: ${inside} inside`)
  }
})

test('with another edge set, walls follow it', () => {
  const city = new City({ terrain: { x: -200, z: -200, step: 500, cols: 2, rows: 2, heights: [4, 4, 4, 4] }, buildings: [], water: [], roads: [], boundary: [[0, 0], [50, 0], [50, 50], [0, 50]] })
  assert(!city.blocked(20, 20) && city.blocked(80, 20))
  city.boundary = [[0, 0], [100, 0], [100, 50], [0, 50]]
  assert(!city.blocked(80, 20) && city.blocked(120, 20))
})
