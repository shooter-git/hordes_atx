// Lays the net of steps that src/siteWay.ts sends the infected by: the floor,
// ramps and stairs of the convention center's dig, Downtown Station with its
// train, and the streets round them. Run after any change to src/worksPlan.ts,
// src/railPlan.ts or public/data/world.json near by:
//   node --import tsx pipeline/site-routes.mjs
import { readFileSync, writeFileSync } from 'node:fs'

const out = new URL('../src/data/siteRoutes.json', import.meta.url)
writeFileSync(out, '{"p":[],"l":[],"rim":[]}\n')
const { createSim } = await import('../src/sim.ts')
const { join } = await import('./step-net.mjs')
const { shoalBarrier } = await import('../src/shoalSpans.ts')
const { at, deck, flights, floor, lane, way } = await import('../src/worksPlan.ts')
const { ramps, top, train, carFloor } = await import('../src/railPlan.ts')
const world = JSON.parse(readFileSync(new URL('../public/data/world.json', import.meta.url), 'utf8'))
const sim = await createSim(world, ['walker'])

const nodes = []
const add = (u, v, y, near = 2.4, rim = false) => {
  // As it is stored, so that every step is tried from the very place.
  const [a, b] = at(u, v).map((k) => Math.round(k * 10) / 10),
    h = sim.ground(a, b, y)
  if (Math.abs(h - y) > 0.9 || sim.blocked(a, b, 0.45) || shoalBarrier(a, b, h, 0.45)) return
  if (nodes.some((n) => Math.abs(n.y - h) < 1 && Math.hypot(n.x - a, n.z - b) < near)) return
  // Never on the brink of something, where a hair's breadth decides the level.
  if (Array.from({ length: 8 }, (_, k) => sim.ground(a + Math.cos((k * Math.PI) / 4) * 0.45, b + Math.sin((k * Math.PI) / 4) * 0.45, h)).some((g) => Math.abs(g - h) > 0.85)) return
  nodes.push({ x: a, z: b, y: Math.round(h * 10) / 10, rim })
}
const street = (u, v) => sim.ground(...at(u, v))
const line = (a, b, n, y, near = 1.6) => {
  for (let k = 0; k <= n; k++) add(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, y === undefined ? street(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n) : y(k / n), near)
}
// The narrow ways first. Gates in the fence, straight through.
line([-75.9, -146], [-75.9, -132], 5)
line([112, -33.9], [97, -33.9], 6)
line([112, 52.5], [97, 52.5], 6)
line([46, 174], [46, 162], 5)
line([-106, 134], [-92, 134], 5)
line([-106, -42], [-92, -42], 5)
// Stairs and what they come from.
for (const { u, landing, foot, top: head } of flights) {
  const m = (u[0] + u[1]) / 2
  add(m, (landing[0] + landing[1]) / 2, head, 1)
  add(m, landing[1], head, 1)
  line([m, landing[1]], [m, foot], 7, (t) => head + (floor - head) * t, 1)
  for (const o of [1, 2.8]) add(m, foot + o, floor, 1)
}
line([97, -33.9], [92.7, -33.9], 4, () => street(96, -33.9), 1)
for (const v of [66, 70, 80, 134]) line([-86, v], [-78, v], 5, () => deck, 1)
line([-24, 66], [-20.6, 66], 3, () => deck, 1)
// Ramps, down their middle.
const slope = (u, a, y) => {
  for (let i = 1; i < a.length; i++) line([u, a[i - 1]], [u, a[i]], Math.ceil(Math.abs(a[i] - a[i - 1]) / 6), (t) => y[i - 1] + (y[i] - y[i - 1]) * t, 3)
}
slope((lane.u[0] + lane.u[1]) / 2 + 2, lane.v, lane.y)
slope((way.u[0] + way.u[1]) / 2 - 2, way.v, way.y)
// The platforms with their ramps, and the train.
for (const { u, v, y } of ramps) line([u[1] + Math.sign(u[1] - u[0]) * 2, (v[0] + v[1]) / 2], [u[0] - Math.sign(u[1] - u[0]), (v[0] + v[1]) / 2], 5, (t) => y[1] + (y[0] - y[1]) * Math.min(1, Math.max(0, t * 1.15 - 0.1)), 1.2)
for (let u = 3; u < 91; u += 5) for (const v of [-150.9, -148.4]) add(u, v, top(u), 1.8)
for (const [a, b] of train.doors) line([(a + b) / 2, -148.6], [(a + b) / 2, -145.2], 3, () => carFloor(a), 0.9)
for (let u = 57; u < 91; u += 3) add(u, -145.2, carFloor(u), 1.4)
// Everything else on a grid, level by level: at the edge of it one goes straight on.
const pitch = 7
for (let u = -113; u < 119; u += pitch)
  for (let v = -170; v < 182; v += pitch) {
    if (u > 74 && v > 60) continue
    const rim = u < -103 || u > 110 || v < -163 || v > 171
    let level = 999
    for (let k = 0; k < 5; k++) {
      const [x, z] = at(u, v),
        y = sim.ground(x, z, level)
      if (k && level - y < 0.1) break
      for (const [i, j] of [[0, 0], [2.4, 0], [0, 2.4], [2.4, 2.4]]) add(u + i, v + j, y, i || j ? 5 : 2.8, rim)
      level = y - 1.3
    }
  }
console.log(nodes.length, 'places tried')
join(nodes, sim, out)
process.exit(0)
