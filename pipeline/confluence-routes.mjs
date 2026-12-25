// Lays the net of steps that src/confluenceRoute.ts sends the infected by: the
// banks and the bed of Waller Creek from East Fourth to the lake, the walks and
// the bridges, and which step leads to which. Run after pipeline/confluence.mjs
// and after any change to the walls, streets or buildings there:
//   node --import tsx pipeline/confluence-routes.mjs
import { readFileSync, writeFileSync } from 'node:fs'

const out = new URL('../src/data/confluenceRoutes.json', import.meta.url)
writeFileSync(out, '{"p":[],"l":[],"rim":[]}\n')
const { createSim } = await import('../src/sim.ts')
const { join } = await import('./step-net.mjs')
const { strips, confluenceDeck } = await import('../src/confluencePlan.ts')
const { shoalBarrier } = await import('../src/shoalSpans.ts')
const { latticeRail } = await import('../src/lattice.ts')
const { courses } = await import('../src/creekBeds.ts')
const world = JSON.parse(readFileSync(new URL('../public/data/world.json', import.meta.url), 'utf8'))
const sim = await createSim(world, ['walker'])

const pitch = 6,
  reach = 27
const spine = [
  ...strips.flatMap((s) => Array.from({ length: Math.ceil(s.length / 5) }, (_, i) => s.at(i * 5))),
  ...courses.flat().filter((s) => s.x > -95 && s.x < 330 && s.z > 1175 && s.z < 1605).map((s) => [s.x, s.z]),
]
const inside = (x, z) => spine.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < reach ** 2)
const nodes = []
const free = (x, z, y) =>
  !sim.blocked(x, z, 0.45) && !shoalBarrier(x, z, y, 0.45) && !latticeRail(x, z, y, 0.45) && !(y <= 0.05 && sim.wet(x, z))
const add = (x, z, y, rim = false, deck = false) => {
  // As it is stored, so that every step is tried from the very place.
  const [a, b] = [Math.round(x * 10) / 10, Math.round(z * 10) / 10],
    h = sim.ground(a, b, y)
  // Never on the brink of something, where a hair's breadth decides the level.
  const brink = !deck && Array.from({ length: 8 }, (_, k) => sim.ground(a + Math.cos((k * Math.PI) / 4) * 0.6, b + Math.sin((k * Math.PI) / 4) * 0.6, h)).some((g) => Math.abs(g - h) > 0.95)
  if (!brink && free(a, b, h)) nodes.push({ x: a, z: b, y: Math.round(h * 10) / 10, rim })
}
for (const s of strips) {
  const n = Math.ceil(s.length / 5)
  for (let i = 0; i <= n; i++) {
    const t = Math.min(s.length - 0.4, Math.max(0.4, (i * s.length) / n))
    add(...s.at(t), s.height(t), false, true)
  }
}
for (let x = -96; x < 354; x += pitch)
  for (let z = 1140; z < 1640; z += pitch) {
    if (!inside(x, z)) continue
    const rim = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => !inside(x + i * pitch, z + j * pitch))
    let level = 999
    for (let k = 0; k < 3; k++) {
      const y = sim.ground(x, z, level)
      if (k && level - y < 0.1) break
      const deck = confluenceDeck(x, z, y)
      if (deck === undefined || Math.abs(deck - y) > 0.05) add(x, z, y, rim && !k)
      level = y - 1.3
    }
  }
join(nodes, sim, out)
process.exit(0)
