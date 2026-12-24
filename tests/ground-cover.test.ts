import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { City } from '../src/city'
import { coverCells, coverRings, lotSheets } from '../src/eastAvenueGround'
import { Batch } from '../src/mesh'
import { within } from '../src/uptownPlan'
import type { Point, World } from '../src/world'

const world = JSON.parse(readFileSync('public/data/world.json', 'utf8')) as World
const city = new City(world)
const centre = (key: string) => key.split(',').map((v) => (Number(v) + 0.5) * 240) as Point

const toWall = ([x, z]: number[], ring: Point[]) =>
  Math.min(
    ...ring.map(([ax, az], i) => {
      const [bx, bz] = ring[(i + 1) % ring.length],
        l = (bx - ax) ** 2 + (bz - az) ** 2 || 1,
        t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l))
      return Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t)
    })
  )

test('the surveyed ground faces up, close to the ground, within its budget', () => {
  assert.ok(coverCells.length > 100, `${coverCells.length} cells`)
  let triangles = 0,
    down = 0
  for (const key of coverCells) {
    const [walk, parking, paint] = [new Batch(), new Batch(), new Batch()]
    lotSheets(...centre(key), walk, parking, paint, city.ground)
    for (const g of [walk, parking, paint]) {
      assert.ok(g.pos.every(Number.isFinite), key)
      triangles += g.idx.length / 3
    }
    for (const g of [walk, parking])
      for (let i = 0; i < g.idx.length; i += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => g.idx[i + k] * 3),
          turn =
            (g.pos[b + 2] - g.pos[a + 2]) * (g.pos[c] - g.pos[a]) -
            (g.pos[b] - g.pos[a]) * (g.pos[c + 2] - g.pos[a + 2])
        if (turn < 0) down -= turn / 2
      }
  }
  // Slivers left by rounding to a decimetre.
  assert.ok(down < 0.1, `${down} m2 face down`)
  assert.ok(triangles < 1100000, `${triangles} triangles`)
})

test('no lot, drive or plaza runs into a building', () => {
  const boxes = world.buildings.map((b) => {
    const [xs, zs] = [0, 1].map((k) => b.p.map((q) => q[k]))
    return { b, x: Math.min(...xs), X: Math.max(...xs), z: Math.min(...zs), Z: Math.max(...zs) }
  })
  let checked = 0
  for (const key of coverCells) {
    const [x, z] = centre(key),
      near = boxes.filter((q) => q.X > x - 420 && q.x < x + 420 && q.Z > z - 420 && q.z < z + 420)
    for (const ring of coverRings(key)) {
      const p = [0, 1].map((k) => ring.reduce((s, q) => s + q[k], 0) / ring.length)
      // Outlines are kept to a decimetre, so a piece may touch a wall but not pass it.
      const hit = near.find(
        (q) =>
          p[0] > q.x &&
          p[0] < q.X &&
          p[1] > q.z &&
          p[1] < q.Z &&
          within(p[0], p[1], q.b.p) &&
          toWall(p, q.b.p) > 0.15
      )
      assert.equal(hit?.b.id, undefined, `${key} at ${p}`)
      checked++
    }
  }
  assert.ok(checked > 10000, `${checked} pieces`)
})
