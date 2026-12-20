import { test } from 'node:test'
import assert from 'node:assert/strict'
import { city } from './lavacaChecks'
import { Batch } from '../src/mesh'
import { churchGarden, churchDisplay } from '../src/churchGarden'
import { inAvenue } from '../src/avenuePlan'

// Convex rectangles cut inside the surveyed grass after subtracting
// building 732323, sidewalk 471129 and the two corner approaches.
const grass = [
  [-397.34, 121.51, -396.27, 125.66],
  [-397.36, 138.34, -396.22, 142.71],
  [-417.35, 140.2, -402.28, 141.69],
  [-406.32, 156.12, -405.39, 160.27],
  [-406.32, 164.08, -405.39, 168.75],
  [-397.84, 146.87, -397.27, 149.46],
]

test('Central Christian hedges and monument fit the Guadalupe lawn fragments', () => {
  const g = new Batch()
  churchGarden(g, city.ground)
  assert.ok(g.idx.length / 3 <= 1100)
  const lo = grass.map(() => Infinity),
    hi = grass.map(() => -Infinity)
  const beds: number[] = []
  const trees = city.world.trees!.filter(
    ([x, z]) => Math.hypot(x - churchDisplay[2][0], z - churchDisplay[2][1]) < 50
  )
  for (let j = 0; j < g.pos.length; j += 3) {
    const [x, y, z] = g.pos.slice(j, j + 3)
    const [u, v] = inAvenue(x, z)
    const i = grass.findIndex(([l, t, r, b]) => l < u && u < r && t < v && v < b)
    assert.ok(i >= 0, [u, v].join())
    beds.push(i)
    lo[i] = Math.min(lo[i], y - city.ground(x, z))
    hi[i] = Math.max(hi[i], y - city.ground(x, z))
    assert.ok(trees.every(([X, Z]) => Math.hypot(x - X, z - Z) > 0.93))
  }
  for (let i = 0; i < g.idx.length; i += 3)
    assert.equal(new Set(g.idx.slice(i, i + 3).map((j) => beds[j])).size, 1)
  for (let j = 0; j < 5; j++) {
    assert.ok(lo[j] < 0.054)
    assert.ok(0.8 < hi[j] && hi[j] < 1.51)
  }
  assert.ok(
    Math.abs(Math.max(...g.pos.filter((_, j) => j % 3 === 1 && beds[(j - 1) / 3] === 5)) - 39.86) < 0.001
  )
})

test('The five monument contacts form one continuous row on its centreline', () => {
  assert.equal(churchDisplay.length, 5)
  for (let j = 0; j < churchDisplay.length; j++) {
    const [u, v] = inAvenue(...churchDisplay[j])
    assert.ok(Math.abs(u + 397.55) < 0.005)
    assert.ok(Math.abs(v - (147.16 + 0.5 * j)) < 0.005)
  }
})
