import { landHere, reach, tooHigh } from './springsGround'
import { awningPosts, bareFrame, courtPosts, drumRoof, eliza, fences, frame, glass, heads, house, inHouse, inner, inside, lows, masts, outer, playPosts, plinth, porchPosts, porchRing, roofs, sheds, shelter, shelterPosts, stands, train, trainTurn, wallThick } from './springsPlan'
import type { Point } from './world'

// What stops a body, a look or a shot at Barton Springs. The walls of the
// bathhouse are volumes like any building's, with doors left open between them;
// glass, fences and benches stop a body only.

type Volume = { id: string; p: Point[]; h: number; underside?: number }
export const inSprings = (id: string) => id.startsWith('springs-')
const block = ([a, b, c, d]: readonly number[], thick: number): Point[] => {
  const l = Math.hypot(c - a, d - b),
    u = ((c - a) / l) * (thick / 2),
    v = ((d - b) / l) * (thick / 2)
  // A little past each end, so that corners close.
  return ([[a - u - v, b - v + u], [c + u - v, d + v + u], [c + u + v, d + v - u], [a - u + v, b - v - u]] as Point[]).map(([x, z]) => house(x, z))
}
const partition = 0.16
export const wallBlocks = [...outer.map((w) => ({ w, thick: wallThick, look: 'stone' as const })), ...inner.map((w) => ({ w, thick: partition, look: 'plaster' as const }))]
export const springsVolumes: Volume[] = [
  ...wallBlocks.map(({ w, thick }, i): Volume => ({ id: 'springs-wall-' + i, p: block(w, thick), h: w[4] })),
  ...[...roofs, drumRoof].map(({ p, lo, hi }, i): Volume => ({ id: 'springs-roof-' + i, p: p.map(([a, b]) => house(a, b)), h: hi, underside: lo })),
  { id: 'springs-porch', p: porchRing.map(([a, b]) => house(a, b)), h: 11.3, underside: 10.95 },
  ...heads.map((w, i): Volume => ({ id: 'springs-head-' + i, p: block(w, wallThick), h: w[4], underside: w[5] })),
  ...sheds.map(({ id, p, h }): Volume => ({ id: 'springs-' + id, p, h })),
  { id: 'springs-shelter', p: shelter.p, h: shelter.hi, underside: shelter.lo },
  ...train.map(({ at: [x, z], half, wide, h, y }, i): Volume => {
    const [u, v] = [Math.cos(trainTurn), Math.sin(trainTurn)]
    return { id: 'springs-train-' + i, p: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]): Point => [x + u * half * a - v * wide * b, z + v * half * a + u * wide * b]), h: y + h }
  }),
]
/** The lowest roof over a head there. */
export function springsCeiling(x: number, z: number, y: number) {
  if (x < frame.x || z < frame.z || x >= frame.X || z >= frame.Z || y > 13) return
  const [a, b] = inHouse(x, z)
  if (a < -1 || a > 91 || b < -2 || b > 36) return
  let low: number | undefined
  for (const r of roofs) if (r.lo > y + 1 && inside(a, b, r.p) && (low === undefined || r.lo < low)) low = r.lo
  return low
}

/** A thin thing to walk round: a line, its top above the ground or, if it stands on the house's floor, absolute. */
type Bar = { ax: number; az: number; bx: number; bz: number; h: number; half: number }
const bars: Bar[] = []
const bar = (p: Point[], h: number, half: number) => p.slice(1).forEach((q, i) => bars.push({ ax: p[i][0], az: p[i][1], bx: q[0], bz: q[1], h, half }))
for (const f of fences) bar(f.closed ? [...f.p, f.p[0]] : f.p, f.h, 0.04)
for (const g of glass) bar(g.map(([a, b]) => house(a, b)), 4, 0.05)
for (const [a, b] of [...porchPosts, ...awningPosts, ...courtPosts]) bar([house(a - 0.01, b), house(a + 0.01, b)], 4, 0.07)
for (const [x, z] of [...masts, ...bareFrame, ...shelterPosts, ...playPosts]) bar([[x - 0.01, z], [x + 0.01, z]], 4, 0.09)
for (const [x, z] of stands) bar([[x - 0.01, z], [x + 0.01, z]], 2, 0.42)
for (const { a, b, u, v, h } of lows) bar(u > v ? [house(a - u + v, b), house(a + u - v, b)] : [house(a, b - v + u), house(a, b + v - u + 0.001)], h, Math.min(u, v))

const cell = 8,
  key = (x: number, z: number) => Math.floor(x / cell) * 4096 + Math.floor(z / cell),
  cells = new Map<number, Bar[]>()
for (const b of bars) {
  const [x0, x1, z0, z1] = [Math.min(b.ax, b.bx) - 1.5, Math.max(b.ax, b.bx) + 1.5, Math.min(b.az, b.bz) - 1.5, Math.max(b.az, b.bz) + 1.5]
  for (let x = Math.floor(x0 / cell); x <= Math.floor(x1 / cell); x++)
    for (let z = Math.floor(z0 / cell); z <= Math.floor(z1 / cell); z++) {
      const k = x * 4096 + z
      cells.set(k, [...(cells.get(k) ?? []), b])
    }
}
/** By the pool, the bathhouse and their fences, where walls of one's own height count. */
export const bySprings = (x: number, z: number) => x > frame.x && x < frame.X && z > 1146 && z < frame.Z
/** Wherever the place has changed: the pool, the train and the playground above it, and the creek that runs on up to the dam. */
export const rebuiltHere = (x: number, z: number) => x > frame.x && x < -2672 && z > 1100 && z < frame.Z
/** Where the map of the water runs a hand's breadth on under the top of a bank: who comes to the edge there still stands. */
export const ashore = (x: number, z: number) => rebuiltHere(x, z) && landHere(x, z) > reach
const indoors = (x: number, z: number) => {
  const [a, b] = inHouse(x, z)
  return b > 4.5 && inside(a, b, plinth)
}
export function springsBarrier(x: number, z: number, y: number, r: number) {
  if (x < frame.x || x > frame.X || z < 1100 || z > frame.Z) return false
  // Within the ring of the spring no one is to come at all.
  if (tooHigh(x, z, y) || (x > -2908 && x < -2870 && inside(x, z, eliza))) return true
  // The doors stand open, but not to a car.
  if (r > 0.6 && indoors(x, z)) return true
  const near = cells.get(key(x, z))
  if (!near) return false
  for (const { ax, az, bx, bz, h, half } of near) {
    const u = bx - ax,
      v = bz - az,
      t = Math.max(0, Math.min(1, ((x - ax) * u + (z - az) * v) / (u * u + v * v || 1))),
      d = Math.hypot(ax + u * t - x, az + v * t - z)
    if (d < half + r && y < landHere(ax + u * t, az + v * t) + h) return true
  }
  return false
}
