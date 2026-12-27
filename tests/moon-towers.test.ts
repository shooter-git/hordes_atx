import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Batch } from '../src/mesh'
import { byMoonTower, lampHeight, moonlight, moonPosts, moonTowers } from '../src/moonTowers'
import { createSim } from '../src/sim'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))

test('four moonlight towers stand clear of streets and walls, and their wires come down clear of both', async () => {
  const sim = await createSim(world, ['visitor'])
  sim.plant(moonPosts())
  const solid = (x: number, z: number) =>
    sim.blocked(x, z, 0.35) || sim.snag(x, z, 0.35, sim.ground(x, z)) > 0
  const edge = (x: number, z: number) => {
    let best = Infinity
    for (const r of world.roads)
      for (let i = 1; i < r.p.length; i++) {
        const [a, b] = r.p[i - 1],
          [c, d] = r.p[i]
        if (Math.min(Math.hypot(a - x, b - z), Math.hypot(c - x, d - z)) > 400) continue
        const l = (c - a) ** 2 + (d - b) ** 2 || 1,
          t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l))
        best = Math.min(best, Math.hypot(x - a - t * (c - a), z - b - t * (d - b)) - r.w / 2)
      }
    return best
  }
  assert.equal(moonTowers.length, 4)
  for (const t of moonTowers) {
    assert.ok(edge(t.x, t.z) > 1, `${t.name} ${edge(t.x, t.z)}`)
    assert.equal(sim.blocked(t.x, t.z, 0.8), false, t.name)
    assert.equal(solid(t.x + 0.9, t.z), true, t.name)
    for (let a = 0; a < 6.28; a += 0.5)
      assert.equal(solid(t.x + Math.sin(a) * 1.3, t.z + Math.cos(a) * 1.3), false, t.name)
    for (const [x, z] of t.stays) {
      assert.ok(edge(x, z) > 1, `${t.name} ${x},${z} ${edge(x, z)}`)
      assert.equal(sim.blocked(x, z, 0.8), false, `${t.name} ${x},${z}`)
      assert.equal(solid(x + 0.3, z), true, `${t.name} ${x},${z}`)
      const far = Math.hypot(x - t.x, z - t.z)
      assert.ok(far > 20 && far < 36, `${t.name} ${far}`)
    }
    // Its three sides are each held.
    const sides = t.stays.map(
      ([x, z]) => ((Math.round(Math.atan2(x - t.x, z - t.z) / 2.0944) % 3) + 3) % 3
    )
    assert.equal(new Set(sides).size, 3, t.name)
  }
  assert.ok(byMoonTower(moonTowers[0].x + 1, moonTowers[0].z, 0.35))
  assert.equal(moonPosts().length, 16)
})

test('a tower is drawn once, in the square it stands in, and more simply far away', () => {
  for (const [near, most] of [
    [true, 1500],
    [false, 520],
  ] as const) {
    const b = new Batch(),
      lamps = new Batch()
    for (let x = -960; x <= 960; x += 240)
      for (let z = -960; z <= 960; z += 240) moonlight(x, z, 120, b, lamps, () => 10, near)
    const each = b.idx.length / 3 / moonTowers.length
    assert.ok(each > 100 && each < most, `${near} ${each}`)
    const top = Math.max(...b.pos.filter((_, i) => i % 3 === 1))
    assert.ok(Math.abs(top - 10 - lampHeight) < 0.2, String(top))
    assert.ok(lamps.pos.length > 0)
    assert.ok([...b.pos, ...lamps.pos].every(Number.isFinite))
  }
})
