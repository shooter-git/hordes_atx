// Lays the net of steps that src/springsWay.ts sends the infected by: the
// lawns, walks, stairs, rooms and water of Barton Springs Pool and the ground
// round it. Run after any change to src/springsPlan.ts, src/springsWalls.ts or
// pipeline/springs-ground.mjs:
//   node --import tsx pipeline/springs-routes.mjs
import { readFileSync, writeFileSync } from 'node:fs'

const out = new URL('../src/data/springsRoutes.json', import.meta.url)
writeFileSync(out, '{"p":[],"l":[],"rim":[]}\n')
const { createSim } = await import('../src/sim.ts')
const { join } = await import('./step-net.mjs')
const { shoalBarrier } = await import('../src/shoalSpans.ts')
const { joinZilker, unpackZilker } = await import('../src/zilker.ts')
const { swum } = await import('../src/springsWay.ts')
const { inPool, shapeAt } = await import('../src/springsGround.ts')
const { house, lawnStairs, mainGate, poolStairs, shelf, frame } = await import('../src/springsPlan.ts')
const file = readFileSync(new URL('../public/data/zilker.bin', import.meta.url))
const park = await unpackZilker(file.buffer.slice(file.byteOffset, file.byteOffset + file.length))
const sim = await createSim(joinZilker(JSON.parse(readFileSync(new URL('../public/data/world.json', import.meta.url), 'utf8')), park), ['walker'])
const swims = swum(sim)
// Nor by a step that is almost too high: a hand's breadth to the side it might be.
const sheer = (x, z) => {
  const y = swims.ground(x, z)
  return Array.from({ length: 8 }, (_, k) => swims.ground(x + Math.cos((k * Math.PI) / 4) * 0.4, z + Math.sin((k * Math.PI) / 4) * 0.4)).some((g) => Math.abs(g - y) > 0.72)
}
const world = { ground: swims.ground, blocked: (x, z, r) => swims.blocked(x, z, r) || sheer(x, z) }

const nodes = []
const add = (x, z, near = 2.4, rim = false) => {
  // As it is stored, so that every step is tried from the very place.
  const [a, b] = [Math.round(x * 10) / 10, Math.round(z * 10) / 10],
    y = world.ground(a, b)
  if (world.blocked(a, b, 0.45) || shoalBarrier(a, b, y, 0.45)) return
  if (nodes.some((n) => Math.hypot(n.x - a, n.z - b) < near)) return
  // Never on the brink of something, where a hair's breadth decides the level.
  if (Array.from({ length: 8 }, (_, k) => world.ground(a + Math.cos((k * Math.PI) / 4) * 0.45, b + Math.sin((k * Math.PI) / 4) * 0.45)).some((g) => Math.abs(g - y) > 0.8)) return
  nodes.push({ x: a, z: b, y: Math.round(y * 10) / 10, rim })
}
// The narrow ways first: gates, the stairs, and every door of the house.
const mid = ([a, b], [c, d], k = 0.5) => [a + (c - a) * k, b + (d - b) * k]
add(...mid(...mainGate), 0.8)
for (const [x, z] of [[-3125.3, 1202.2], [-2830.4, 1159], [-2817.8, 1216.6], [-2830.4, 1161.6], [-2830.4, 1156.2]]) add(x, z, 0.8)
for (const { line } of [...lawnStairs, ...poolStairs]) {
  const [[ax, az], [bx, bz]] = line,
    l = Math.hypot(bx - ax, bz - az),
    end = line.at(-1),
    before = line.at(-2),
    k = Math.hypot(end[0] - before[0], end[1] - before[1])
  for (const o of [1.4, 3.4]) add(ax - ((bx - ax) / l) * o, az - ((bz - az) / l) * o, 0.8)
  for (let i = 0; i < line.length; i++) {
    add(...line[i], 0.8)
    if (i) for (const t of [1 / 3, 2 / 3]) add(...mid(line[i - 1], line[i], t), 2.2)
  }
  for (const o of [1.2, 3.2]) add(end[0] + ((end[0] - before[0]) / k) * o, end[1] + ((end[1] - before[1]) / k) * o, 0.8)
}
const doors = [
  [21.6, 18, 0, 1], [26.4, 9, 1, 0], [35, 14, 0, 1], [50.6, 14, 0, 1], [58.5, 19.8, 1, 0], [46.8, 17.3, 1, 0], [52.7, 31, 0, 1], [75.8, 30.4, 0, 1], [62.9, 28.5, 0, 1],
  [61.8, 17, 0, 1], [71.8, 23.5, 0, 1], [50.6, 4.9, 0, 1], [54.4, 7, 0.86, -0.5], [47, 9.4, 1, 0],
]
for (const [a, b, u, v] of doors) for (const o of [0, -1.3, 1.3, -2.8, 2.8]) add(...house(a + u * o, b + v * o), 0.8)

// Round the end of the showers in the east court.
for (const [a, b] of [[79, 14.5], [79, 17.4], [78.6, 20.2]]) add(...house(a, b), 0.8)
for (let i = 1; i < shelf.length; i++) for (const t of [0, 0.5]) add(...mid(shelf[i - 1], shelf[i], t), 2)
// Along the walks and dams, down the middle of each.
for (let x = -3108; x < -2824; x += 6)
  for (const id of ['north walk', 'south walk', 'shoulder']) {
    const on = []
    for (let z = 1160; z < 1250; z += 0.5) if (shapeAt(x, z)?.floor?.id === id) on.push(z)
    if (on.length) add(x, (on[0] + on.at(-1)) / 2, 2)
  }
for (let z = 1163; z < 1212; z += 5) add(-2828.2 + (z - 1164.9) * 0.1159 + 0.8, z, 2)
for (let z = 1214; z < 1251; z += 5) add(-3110.2, z, 2)
// Up beside the east gate to the lawn between it and the spring's stream.
for (const [x, z] of [[-2830.6, 1159.8], [-2832.6, 1160.2], [-2835, 1160.5], [-2838.4, 1161.1], [-2843, 1162.4], [-2849.4, 1161.6]]) add(x, z, 0.8)
// The rooms and courts, and then everything on a grid.
for (let a = 1; a < 92; a += 1.5) for (let b = 1; b < 36; b += 1.5) if (['house', 'terrace'].includes(shapeAt(...house(a, b))?.floor?.id)) add(...house(a, b), 3.1)
const pitch = 7.4
for (let x = -3164; x < frame.X + 12; x += pitch)
  for (let z = 1130; z < 1302; z += pitch) {
    if (x > -2790 && z > 1212) continue
    add(x, z, inPool(x, z) ? 5 : 4.2, z < 1146 || x < -3140 || x > -2792)
    // Between them where the first was no good.
    for (const [i, j] of [[2.5, 0], [0, 2.5], [2.5, 2.5]]) add(x + i, z + j, 5)
  }
console.log(nodes.length, 'places tried')
join(nodes, world, out)
process.exit(0)
