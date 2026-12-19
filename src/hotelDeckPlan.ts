import { avenue, inAvenue } from './avenuePlan'
import type { Building, Point } from './world'
import deck from './data/hotelDeck.json'

// City impervious cover 555153 (patio) and 555873 (water). Coordinates
// follow the downtown axes. Use the measured curve rather than an ellipse.
export const deckPoints = deck.deck as Point[]
const waterline = deck.pool as Point[]
export const toWorld = (p: number[][]) => p.map(([u, v]) => avenue(u, v))
const u = 278.168,
  v = 1492.53
export const jacintoPool = { u, v, y: 9.16, water: 9.09, ring: toWorld(waterline) }
export const poolBox = [-210, 1470, -150, 1530] as const
export const nearPool = (x: number, z: number, size = 0) =>
  x + size >= poolBox[0] && z + size >= poolBox[1] && x <= poolBox[2] && z <= poolBox[3]

function distance(a: number, b: number, ring: Point[]) {
  let best = Infinity,
    inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x, z] = ring[j],
      [X, Z] = ring[i],
      dx = X - x,
      dz = Z - z
    const t = Math.max(0, Math.min(1, ((a - x) * dx + (b - z) * dz) / (dx * dx + dz * dz)))
    best = Math.min(best, (a - x - t * dx) ** 2 + (b - z - t * dz) ** 2)
    if (z > b !== Z > b && a < x + ((b - z) * dx) / dz) inside = !inside
  }
  return Math.sqrt(best) * (inside ? -1 : 1)
}
export function jacintoPoolContains(x: number, z: number, r = 0) {
  return distance(...inAvenue(x, z), waterline) <= r + 1e-8
}
export function poolRing(offset = 0) {
  return waterline.map(([x, z], i) => {
    const normal = (j: number) => {
      const [a, b] = waterline[(j + waterline.length) % waterline.length],
        [A, B] = waterline[(j + 1) % waterline.length]
      const n = Math.hypot(A - a, B - b)
      return [(B - b) / n, (a - A) / n]
    }
    const [a, b] = normal(i - 1),
      [A, B] = normal(i),
      d = offset / (1 + a * A + b * B)
    return avenue(x + (a + A) * d, z + (b + B) * d)
  })
}
export const front: Point[] = [
  [271, 1482.7],
  [274, 1483.6],
  [278, 1484.1],
  [281, 1484.1],
  [284, 1483.3],
  [286.6, 1482.45],
]
export const topDeck = 9.91
export function lowDeck(a: number, b: number) {
  // Drainage fall on the outer apron, level at the coping.
  const d = Math.hypot((a - u) / 8.65, (b - v) / 6.15)
  return 9.16 - Math.min(0.165, Math.max(0, (d - 1) * 0.18))
}
function deckGrade(a: number, b: number) {
  if (b <= 1482.05) return topDeck
  const base = lowDeck(a, b)
  if (b >= 1484.1) return base
  for (let i = 1; i < front.length; i++) {
    const [x, z] = front[i - 1],
      [X, Z] = front[i]
    if (a >= x && a <= X) return b <= z + ((Z - z) * (a - x)) / (X - x) ? topDeck : base
  }
  return base + (topDeck - base) * Math.max(0, (1483.68 - b) / 1.63)
}
export function poolGrade(x: number, z: number, base: number) {
  const [a, b] = inAvenue(x, z)
  const d = distance(a, b, deckPoints)
  if (d >= 1.75) return base
  const h = deckGrade(a, b)
  return h + (base - h) * Math.max(0, d / 1.75)
}
export function poolSoil(x: number, z: number, dem: number) {
  const [a, b] = inAvenue(x, z)
  const d = distance(a, b, deckPoints)
  if (d >= 2.5) return dem
  // The base grid must stay below both landings, including the
  // transition through the one-metre triangles under the stair faces.
  const h = b < 1480.7 ? topDeck : lowDeck(a, b)
  const target = Math.min(dem, h - 0.21)
  return target + (dem - target) * Math.max(0, (d - 0.75) / 1.75)
}
export const seats = [
  ...[268.1, 271.6, 275.1, 278.6, 282.1, 285.6, 289.1].map((x) => [x, 1500.36, -1]),
  ...[269, 273.4, 277.8, 282.2, 286.6].map((x) => [x, 1479.5, 1]),
]
export const daybeds = [
  [264.3, 1490],
  [264.3, 1495.5],
  [291.23, 1492.32],
]
export const fence: Point[] = [
  [262.13, 1499.27],
  [266.95, 1501.55],
  [289.99, 1501.76],
]
export function terraceFixtures(): Building[] {
  const box = (a: number, b: number, w: number, d: number, h: number): Building => ({
    id: 'hotel-patio',
    h,
    p: [avenue(a - w, b - d), avenue(a - w, b + d), avenue(a + w, b + d), avenue(a + w, b - d)],
  })
  const wall = (points: Point[], h: number) =>
    points.slice(1).map(([x, z], i) => {
      const [a, b] = points[i],
        n = 0.075 / Math.hypot(x - a, z - b),
        s = (x - a) * n,
        t = (z - b) * n
      return {
        id: 'hotel-patio',
        h,
        p: [avenue(a + t, b - s), avenue(a - t, b + s), avenue(x - t, z + s), avenue(x + t, z - s)],
      }
    })
  return [
    { id: 'jacinto-pool', p: poolRing(0.53), h: 0.077 },
    ...wall(front, 0.8),
    ...wall(fence, 1.02),
    ...seats.map(([x, z]) => box(x, z, 1.01, 1, 0.72)),
    ...daybeds.map(([x, z]) => box(x, z, 0.89, 0.99, 0.81)),
  ]
}
