import type { Point } from './world'
import data from './data/parks.json'
import { pairs } from './sportsPlan'
import { inside } from './siteFrame'

// Kingsbury Commons in Pease Park and the Alliance Children's Garden beside
// Butler Park, traced from the City's aerial of early 2025 (docs/parks.md).
// Nothing here may import the renderer.
export const parks = data as unknown as {
  /** Kind and outline of a patch of ground. */
  areas: [string, ...number[]][]
  /** Height, width and line of a wall of limestone. */
  walls: number[][]
  /** Outlines filled with rows of limestone blocks. */
  steps: number[][]
  /** Shade sails: colour and corners; the first and third hang from the beam. */
  sails: number[][]
  swings: number[][]
  ants: number[][]
  lamps: number[]
  /** Middle and reach of the painted rings; the last is the labyrinth. */
  rings: number[][]
  tables: number[][]
  tennis: number[]
  chess: number[]
  balance: number[]
  tower: number[]
  fossil: number[]
  slide: number[]
  /** The treehouse: middle and reach, and the bridge to it. */
  orb: number[]
  bridge: number[]
  shell: number[]
}

/** The blocks of the seat steps: middle, length, depth, height. */
export const blocks: number[][] = parks.steps.flatMap((q, k) => {
  const p = pairs(q),
    out: number[][] = [],
    [x0, x1, z0, z1] = [Math.min(...p.map((a) => a[0])), Math.max(...p.map((a) => a[0])), Math.min(...p.map((a) => a[1])), Math.max(...p.map((a) => a[1]))]
  let n = k * 7
  for (let z = z0 + 0.35; z < z1; z += 0.78)
    for (let x = x0 + ((n * 5) % 7) * 0.12; x < x1; n++) {
      const l = 0.95 + ((n * 37) % 11) * 0.11
      // They climb towards the middle of the mound.
      if (inside(x + l / 2, z, p) && (n * 13) % 9) out.push([x + l / 2, z + (((n * 17) % 5) - 2) * 0.03, l - 0.06, 0.52, 0.36 + ((n * 29) % 4) * 0.05])
      x += l
    }
  return out
})
const middle = ([x, z, X, Z]: number[]): Point => [(x + X) / 2, (z + Z) / 2]
/** A step above this stops a walker; lower ones are stepped over. */
const knee = 0.8

/** What stops a walker or a car. Kingsbury Commons lies beyond the edge of the map. */
export function parkPosts() {
  const out: { x: number; z: number; r: number }[] = []
  const add = (x: number, z: number, r: number) => out.push({ x, z, r })
  const row = (line: Point[], r: number) =>
    line.forEach(([x, z], i) => {
      if (!i) return
      const [a, b] = line[i - 1],
        l = Math.hypot(x - a, z - b),
        n = Math.max(1, Math.round(l / (1.6 * r)))
      for (let k = 0; k <= n; k++) add(a + ((x - a) * k) / n, b + ((z - b) * k) / n, r)
    })
  for (const [high, wide, ...q] of parks.walls) if (high > knee && q[1] > 0) row(pairs(q), Math.max(0.24, wide / 2))
  for (const [, ...q] of parks.sails) add(...sailMast(q), 0.13)
  for (const [x, z, X, Z] of parks.swings) for (const [a, b] of [[x, z], [X, Z], middle([x, z, X, Z])]) add(a, b, 0.2)
  for (const q of parks.ants) add(...middle(q), 0.45)
  for (const [x, z] of pairs(parks.lamps)) add(x, z, 0.12)
  for (const [x, z] of pairs(parks.tennis)) for (const s of [-0.7, 0.7]) add(x + s * Math.sin(0.35), z + s * Math.cos(0.35), 0.75)
  for (const [x, z] of pairs(parks.tower)) add(x, z, 1.7)
  for (const [x, z] of pairs(parks.balance)) add(x, z, 0.14)
  row(pairs(parks.shell), 0.25)
  return out
}
export const sailMast = (q: number[]): Point => {
  const p = pairs(q)
  return [(p[0][0] + p[2][0]) / 2, (p[0][1] + p[2][1]) / 2]
}

/** Where no tree may stand: under the sails, on the tables and in the treehouse. */
const bare: [number, number, number][] = [
  ...parks.sails.map(([, ...q]): [number, number, number] => [...sailMast(q), 3.6]),
  ...pairs(parks.tower).map(([x, z]): [number, number, number] => [x, z, 3]),
  ...pairs(parks.tennis).map(([x, z]): [number, number, number] => [x, z, 2]),
  ...parks.swings.map((q): [number, number, number] => [...middle(q), 3.4]),
  ...parks.tables.flatMap((q) => [0.1, 0.5, 0.9].map((t): [number, number, number] => [q[0] + (q[2] - q[0]) * t, q[1] + (q[3] - q[1]) * t, 1.4])),
  [parks.orb[0], parks.orb[1], parks.orb[2] - 0.5],
]
export const underSail = (x: number, z: number) => bare.some(([a, b, r]) => Math.hypot(x - a, z - b) < r)
