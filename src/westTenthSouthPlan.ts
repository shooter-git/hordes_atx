import type { Building, Point } from './world'
import { avenue as a, inAvenue } from './avenuePlan'
import type { Plates } from './lavacaDetails'

// The same local frame locates each porch, door, landing and set of posts.
// Depth is positive towards the street. Heights use the game's lake datum.
function front(
  u: number,
  v: number,
  U: number,
  V: number,
  index: number,
  left: number,
  right: number,
  depth: number,
  door: number,
  w: number,
  y: number,
  n: number,
  rise: number,
  eave: number,
  ceiling: number,
  posts: number[]
) {
  const length = Math.hypot(U - u, V - v),
    du = (U - u) / length,
    dv = (V - v) / length
  const at = (t: number, d: number) => a(u + t * du - d * dv, v + t * dv + d * du)
  const local = (x: number, z: number): Point => {
    const [i, j] = inAvenue(x, z)
    return [(i - u) * du + (j - v) * dv, (j - v) * du - (i - u) * dv]
  }
  return { index, left, right, depth, door, w, y, n, rise, eave, ceiling, posts, length, at, local }
}
export type Porch = ReturnType<typeof front>
export const fronts: Record<string, Porch> = {
  '569734': front(
    -801.5718,
    325.4284,
    -786.8164,
    325.1295,
    9,
    5.83,
    14.75843,
    2.59,
    7.95,
    2.65,
    26.64,
    6,
    0.172,
    33.954,
    30.04,
    [5.99, 10.03, 14.56]
  ),
  '676753': front(
    -730.1433,
    326.6579,
    -730.3218,
    319.7193,
    9,
    0,
    6.94084,
    2.18,
    2.44,
    1.78,
    26.34,
    5,
    0.166,
    33.407,
    29.48,
    [0.18, 1.29, 3.59, 6.74]
  ),
  '718140': front(
    -730.4759,
    307.0156,
    -730.5964,
    294.1859,
    5,
    0,
    7.37,
    2.01,
    6.105,
    1.704,
    26.42,
    3,
    0.165,
    31.1,
    30.12,
    [0.16, 1.13, 2.71, 4.99, 7.18]
  ),
  '588672': front(
    -763.6644,
    316.6197,
    -756.6416,
    316.3097,
    2,
    0,
    0,
    0,
    4.49,
    1.28,
    26.16,
    4,
    0.158,
    29.44,
    29.6,
    []
  ),
}
export const isWestTenthSouth = (id: string) => Object.hasOwn(fronts, id)
export function southParts(b: Building) {
  const f = fronts[b.id],
    i = f.index,
    p = b.p
  if (!f.depth) return { body: p, porch: [] }
  const l = f.left === 0 ? p[i] : f.at(f.left, 0),
    r = f.right > f.length - 0.01 ? p[(i + 1) % p.length] : f.at(f.right, 0)
  const L = f.at(f.left, -f.depth),
    R = f.at(f.right, -f.depth)
  const body = [
    ...p.slice(0, i + 1),
    ...(l === p[i] ? [] : [l]),
    L,
    R,
    ...(r === p[(i + 1) % p.length] ? [] : [r]),
    ...p.slice(i + 1),
  ]
  return { body, porch: [l, r, R, L] }
}
// Creases are fitted to the 2017 roof returns. The west and east hips
// intersect independently of the street grid. The back house has a lean-to.
export const hips: Record<string, [number, number, number, number, number][]> = {
  '569734': [[-795.56, 318.005, 4.993, 4.797, 0.974]],
  '676753': [
    [-737.78, 319.783, 5.359, 5.423, 0.646],
    [-741.415, 317.402, 4.043, 2.9, 0.651],
  ],
  '718140': [
    [-743.885, 296.965, 3.075, 4.144, 0.872],
    [-736.412, 301.66, 6.906, 6.772, 0.739],
  ],
  '588672': [[-761.111, 312.073, 3.64, 5.802, 0.54]],
}
export function southTop(id: string, u: number, v: number) {
  const hip = (x: number, z: number, dx: number, dz: number, pitch: number) =>
    pitch * Math.max(0, Math.min(dx - Math.abs(u - x), dz - Math.abs(v - z)))
  if (id === '569734') {
    const west = 2.704 - 0.993 * Math.abs(u + 799.069)
    const cross = 2.671 - 0.979 * Math.abs(v - 315.981)
    return 33.954 + Math.max(west, cross, hip(...hips[id][0]))
  }
  if (id === '676753') {
    const ridge = 1.187 - 0.669 * Math.abs(u + 739.26)
    return 33.407 + Math.max(ridge, hip(...hips[id][0]), hip(...hips[id][1]))
  }
  if (id === '718140') {
    const rear = u < -742.1 && v > 301 ? 30.506 - 0.031 * (v - 301) : 31.1
    return rear + Math.max(hip(...hips[id][0]), hip(...hips[id][1]))
  }
  return 29.44 + Math.max(hip(...hips[id][0]), -0.25 * (u + 759.81))
}
export function westTenthSouthPlates(b: Building): Plates {
  const f = fronts[b.id],
    { body, porch } = southParts(b)
  const p: Plates = [[body, null, f.eave]]
  if (porch.length) {
    if (b.id === '718140') p.push([porch, f.ceiling, f.eave])
    else p.push([porch, f.ceiling, f.ceiling + 0.27], [porch, f.eave - 0.33, f.eave])
  }
  return p
}
export const tread = 0.323
const houses = Object.values(fronts)
export const decks: [Point[], number][] = [
  [
    [
      a(-745.144, 313.557),
      a(-744.817, 326.572),
      a(-742.799, 326.523),
      a(-742.83, 327.634),
      a(-748.856, 327.415),
      a(-749.017, 313.545),
    ],
    25.93,
  ],
  [[a(-747.578, 295.552), a(-747.545, 298.904), a(-749.985, 298.842), a(-750.067, 295.51)], 26.06],
]
// Leave headroom for the slope of the asphalt across the landing.
export const gardenStep = (i: number, u = -794.8) =>
  25.17 - 0.15 * i - Math.max(0, i - 2) * 0.026 * (u + 794.8)
function onDeck(p: Point[], x: number, z: number) {
  let inside = false
  for (let j = 0, i = p.length - 1; j < p.length; i = j++) {
    const [a, b] = p[i],
      [c, d] = p[j]
    if (b > z !== d > z && x < a + ((z - b) * (c - a)) / (d - b)) inside = !inside
  }
  return inside
}
export function southWalk(x: number, z: number, h: number) {
  for (const f of houses) {
    const [t, d] = f.local(x, z)
    if (f.depth && t >= f.left && t <= f.right && d >= -f.depth && d <= 0) return f.y
    if (Math.abs(t - f.door) < f.w / 2 && d >= 0 && d < f.n * tread)
      return f.y - Math.floor(d / tread) * f.rise
  }
  const [u, v] = inAvenue(x, z)
  if (u >= -803.52 && u <= -796.08 && v >= 306.11 && v < 307.52) return basement(u)
  if (v >= 326.95 && v < 334.84 && Math.abs(u - gardenCenter(v)) < gardenWidth(v) / 2) return pathY(v)
  if (v >= 334.84 && v < 336.64 && Math.abs(u + 794.8) < 0.91)
    return gardenStep(Math.floor((v - 334.84) / 0.36), u)
  if (u >= -751 && u <= -742 && v >= 295 && v < 328)
    for (const [p, y] of decks) if (onDeck(p, x, z)) return y
  return h
}
export function westTenthSouthPosts(b: Building) {
  const f = fronts[b.id]
  const list = f.posts.map((t) => f.at(t, -0.16))
  if (f.depth)
    for (let t = f.left + 0.26; t < f.right; t += 0.37)
      if (Math.abs(t - f.door) > f.w / 2 + 0.1) list.push(f.at(t, -0.17))
  const posts = list.map(([x, z]) => ({ x, z, r: 0.142 }))
  const row = (p: Point, q: Point, r = 0.06) => {
    const n = Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / 0.247)
    for (let i = 0; i <= n; i++)
      posts.push({ x: p[0] + ((q[0] - p[0]) * i) / n, z: p[1] + ((q[1] - p[1]) * i) / n, r })
  }
  if (f.depth) for (const t of [f.left, f.right]) row(f.at(t, -0.17), f.at(t, -f.depth))
  if (b.id === '569734') {
    for (const t of [f.door - f.w * 0.5, f.door, f.door + f.w * 0.5])
      row(f.at(t, 0), f.at(t, f.n * tread), 0.046)
    row(a(-803.52, 306.077), a(-796.08, 306.077), 0.092)
    row(a(-795.71, 334.91), a(-795.71, 336.59))
    row(a(-806, 336.14), a(-795.74, 336.14), 0.132)
    row(a(-793.86, 336.14), a(-784.9, 336.14), 0.132)
  }
  if (b.id === '676753' || b.id === '718140') {
    const [p] = decks[b.id === '676753' ? 0 : 1]
    if (b.id === '676753') row(p[3], p[4])
    row(p[p.length - 2], p[p.length - 1])
  }
  return posts
}

export const gardenCenter = (v: number) => -793.6 - 1.2 * Math.min(1, Math.max(0, (v - 328.7) / 4.73))
export const gardenWidth = (v: number) => (v < 328.65 ? 2.69 : 1.82)
export const pathY = (v: number) => 25.61 - 0.38 * Math.min(1, Math.max(0, (v - 327.59) / 7.25))
export const basement = (u: number) =>
  25.86 - 0.174 * Math.min(11, Math.max(0, Math.floor((u + 803.52) / 0.31)))
