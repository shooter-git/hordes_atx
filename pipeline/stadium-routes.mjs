// Lays the net of steps that src/stadiumRoute.ts sends the infected by: the
// grass, the rows, tunnels, concourses, ramps and stairs of Memorial Stadium
// and the ground round it. Run after any change to src/stadiumPlan.ts or
// pipeline/stadium-ground.mjs:
//   node --import tsx pipeline/stadium-routes.mjs
import { readFileSync, writeFileSync } from 'node:fs'

const out = new URL('../src/data/stadiumRoutes.json', import.meta.url)
writeFileSync(out, '{"p":[],"l":[],"rim":[]}\n')
const { createSim } = await import('../src/sim.ts')
const { join } = await import('./step-net.mjs')
const { shoalBarrier } = await import('../src/shoalSpans.ts')
const { mouths, onStack, stacks, steps, yard } = await import('../src/stadiumPlan.ts')
const { over } = await import('../src/stadiumKit.ts')
const world = JSON.parse(readFileSync(new URL('../public/data/world.json', import.meta.url), 'utf8'))
const sim = await createSim(world, ['walker'])

const nodes = []
const add = (x, z, y, rim = false, near = 2.4) => {
  // As it is stored, so that every step is tried from the very place.
  const [a, b] = [Math.round(x * 10) / 10, Math.round(z * 10) / 10],
    h = sim.ground(a, b, y)
  if (Math.abs(h - y) > 0.9 || sim.blocked(a, b, 0.45) || shoalBarrier(a, b, h, 0.45)) return
  if (nodes.some((n) => Math.abs(n.x - a) < near && Math.abs(n.z - b) < near && Math.abs(n.y - h) < 1 && Math.hypot(n.x - a, n.z - b) < near)) return
  // Never on the brink of something, where a hair's breadth decides the level.
  const brink = Array.from({ length: 8 }, (_, k) => sim.ground(a + Math.cos((k * Math.PI) / 4) * 0.5, b + Math.sin((k * Math.PI) / 4) * 0.5, h)).some((g) => Math.abs(g - h) > 0.95)
  if (!brink) nodes.push({ x: a, z: b, y: Math.round(h * 10) / 10, rim })
}
// The narrow ways first: through the tunnels, up the stairs and round the ramps.
for (const { track, t, d, y } of mouths) {
  const m = (t[0] + t[1]) / 2,
    i = track.sector(m),
    metre = track.at(m, 1, i).reduce((s, v, k) => Math.hypot(s, v - track.at(m, 0, i)[k]), 0)
  for (const [k, by] of [[d[0], 0.9], [(d[0] + d[1]) / 2, 0], [d[1], 1.6]]) add(...track.at(m, k + by / metre, i), y, false, 1)
}
for (const { track, t, d, y } of steps) {
  const m = (t[0] + t[1]) / 2,
    i = track.sector(m)
  for (const [k, h] of [[d[0] - 1, y[0]], [(d[0] + d[1]) / 2, (y[0] + y[1]) / 2], [d[1] + 1, y[1]]]) add(...track.at(m, k, i), h, false, 1)
}
for (const s of stacks)
  for (let k = 0; k < s.turns; k++) {
    const top = s.top - s.fall * k,
      turn = top - s.fall / 2,
      foot = k === s.turns - 1 ? s.ground : top - s.fall,
      [h, w] = [s.half, s.lane]
    add(...onStack(s, -h - s.land / 2, 0), top, false, 1)
    const n = Math.ceil((2 * h - 1.2) / 6)
    for (let i = 0; i <= n; i++) {
      const a = -h + 0.6 + ((2 * h - 1.2) * i) / n
      add(...onStack(s, a, -w), top + ((turn - top) * (a + h)) / (2 * h), false, 1)
      add(...onStack(s, a, w), foot + ((turn - foot) * (a + h)) / (2 * h), false, 1)
    }
    add(...onStack(s, h + s.tower / 2, 0), turn, false, 1)
    // Off the landings that join a floor, and off the foot.
    if (s.joins.includes(k)) for (const b of [-1, 1]) for (const o of [1.4, 4]) add(...onStack(s, -h - s.land / 2, b * (w * 2 + o)), top, false, 1)
    if (k === s.turns - 1) for (const o of [1.2, 4]) add(...onStack(s, -h - o, w), foot, false, 1)
  }
// The slopes and stairs that lead out, along their middle, and the broad floors on a grid.
for (const f of yard.slabs) {
  if (f.look !== 'stair' && f.look !== 'ramp') continue
  const [a, b, c, d] = f.v
  if (!d) continue
  for (const k of [-0.12, 0.1, 0.5, 0.9, 1.12]) for (const [p, q, r, s] of [[a, b, c, d], [b, c, d, a]]) {
    const at = (i) => ((p[i] + q[i]) / 2) * (1 - k) + ((r[i] + s[i]) / 2) * k
    const [x, z] = [at(0), at(2)]
    for (const y of yard.decks(x, z)) if (Math.abs(y - over(f, x, z)) < 0.6) add(x, z, y, false, 1.4)
  }
}
const pitch = 6.4,
  [x0, x1, z0, z1] = yard.box,
  inside = (x, z) => [[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9]].some(([i, j]) => yard.shelf(x + i, z + j))
for (let x = x0 - 10; x < x1 + 10; x += pitch)
  for (let z = z0 - 10; z < z1 + 10; z += pitch) {
    if (!inside(x, z)) continue
    const rim = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => !inside(x + i * pitch, z + j * pitch))
    let level = 999
    for (let k = 0; k < 6; k++) {
      const y = sim.ground(x, z, level)
      if (k && level - y < 0.1) break
      add(x, z, y, rim && !yard.decks(x, z).length)
      level = y - 1.3
    }
  }
console.log(nodes.length, 'places tried')
join(nodes, sim, out)
process.exit(0)
