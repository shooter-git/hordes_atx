import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { City, within } from '../src/city'
import { Batch } from '../src/mesh'
import { blocks, parkPosts, parks, underSail } from '../src/parksPlan'
import { createSim } from '../src/sim'
import { inside } from '../src/siteFrame'
import { playing } from '../src/sports'
import { pairs } from '../src/sportsPlan'
import { inYard, isShed, powerPosts, walls, yard, yardWay } from '../src/substationPlan'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
const cells = [...new Set([...yard, ...pairs(parks.lamps), ...parks.walls.flatMap(([, , ...q]) => pairs(q)), ...parks.areas.map(([, x, z]) => [x, z])].map(([x, z]) => `${Math.floor(x / 240)},${Math.floor(z / 240)}`))].map((k) => k.split(',').map(Number))

test('the substation and the parks draw near and far, and stay light', () => {
  for (const [i, j] of cells) {
    const count = [true, false].map((near) => {
      const g = new Batch()
      playing(i * 240 + 1, j * 240 + 1, g, city.ground, near, city.ground)
      assert.ok(g.pos.every(Number.isFinite) && g.idx.every((k) => k < g.pos.length / 3), [i, j].join())
      return g.idx.length / 3
    })
    assert.ok(count[0] < 60_000 && count[1] < 9_000, [i, j, ...count].join())
  }
})

test('everything solid stands on open ground inside the map', () => {
  const posts = [...powerPosts(), ...parkPosts()]
  assert.ok(posts.length < 1500, String(posts.length))
  for (const { x, z, r } of posts) assert.ok([x, z, r].every(Number.isFinite) && r > 0 && within(x, z, city.boundary), [x, z, r].join())
  for (const [x, z, l, d, h] of blocks) assert.ok(l > 0.8 && l < 2.2 && d < 0.6 && h < 0.6 && Number.isFinite(x + z))
  assert.ok(underSail(-1214.5, -788.5) && !underSail(-1160, -700))
})

test('the way through the substation wall leads by an open gate', () => {
  const posts = powerPosts(),
    gates = walls.filter((w) => w.gate)
  assert.equal(gates.length, 3)
  for (const { a, b } of gates)
    for (const t of [0.4, 0.5, 0.6]) {
      const [x, z] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
      assert.ok(posts.every((p) => Math.hypot(p.x - x, p.z - z) > p.r + 0.4), [x, z].join())
    }
  // From outside towards the middle, the next corner is never through a wall.
  const crosses = (a: number[], b: number[]) =>
    walls.filter(({ a: c, b: d }) => {
      const side = (p: number[], q: number[], r: number[]) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
      return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0
    })
  for (let k = 0; k < 24; k++) {
    const from = { x: -1092 + Math.cos((k * Math.PI) / 12) * 75, z: 870 + Math.sin((k * Math.PI) / 12) * 75 }
    const way = yardWay(from, { x: -1094, z: 873 }) ?? [-1094, 873]
    assert.ok(crosses([from.x, from.z], way).every((w) => w.gate), [from.x, from.z, way].join())
  }
  assert.ok(inYard(-1094, 873) && !inYard(-1094, 790) && isShed('127946') && inside(-1094, 873, yard))
})

test('the garden can be walked, and its towers cannot be walked through', async () => {
  const sim = await createSim(world, ['p'], 'runner')
  for (const [x, z] of [[-1440, 1425], [-1436, 1450], [-1420, 1465], [-1455, 1490], [-1429, 1539]]) assert.ok(!sim.blocked(x, z, 0.35), [x, z].join())
  sim.plant(parkPosts())
  for (const [x, z] of pairs(parks.tower)) assert.ok(sim.snag(x, z, 0.35, sim.ground(x, z)) > 0, [x, z].join())
  for (const [x, z] of [[-1440, 1425], [-1455, 1490], [-1429, 1539]]) assert.ok(sim.snag(x, z, 0.35, sim.ground(x, z)) <= 0, [x, z].join())
  // Kingsbury Commons is scenery beyond the edge.
  assert.ok(!within(parks.orb[0], parks.orb[1], city.boundary))
})

test('whoever was saved inside something solid of the garden can leave it', async () => {
  const sim = await createSim(world, ['p'], 'runner')
  sim.plant([...powerPosts(), ...parkPosts()])
  for (const [x, z] of [parks.tower, parks.tennis, walls[3].a]) {
    const y = sim.ground(x, z)
    assert.ok(sim.snag(x, z, 0.35, y) > 0.3, [x, z].join())
    // Some straight way out never sinks deeper than where it began.
    assert.ok(
      Array.from({ length: 16 }, (_, k) => (k * Math.PI) / 8).some((a) => {
        let last = sim.snag(x, z, 0.35, y)
        for (let d = 0.2; d < 5; d += 0.2) {
          const n = sim.snag(x + Math.cos(a) * d, z + Math.sin(a) * d, 0.35, y)
          if (n > last + 0.25) return false
          last = n
        }
        return last <= 0
      }),
      [x, z].join()
    )
  }
})
