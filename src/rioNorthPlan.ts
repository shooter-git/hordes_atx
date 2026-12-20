import { avenue as a, inAvenue } from './avenuePlan'
import type { Building, Point } from './world'
import type { Plates } from './lavacaDetails'

export const shed = '551856',
  quarters = '552344',
  duplex = '624005',
  craftsman = '654672',
  office = '656262'
export function isRioNorth(id: string) {
  return id === shed || id === quarters || id === duplex || id === craftsman || id === office
}
function roof(u: number, v: number, U: number, V: number, y: number, Y: number): Plates[number] {
  return [[a(u, v), a(u, V), a(U, V), a(U, v)], y, Y]
}
function lerp(A: Point, B: Point, t: number): Point {
  return [A[0] + t * (B[0] - A[0]), A[1] + t * (B[1] - A[1])]
}
export function rioNorthPlates(b: Building): Plates {
  const p = b.p
  if (b.id === quarters) {
    // Fifth floor steps back on the northeast to leave a terrace.
    const e = lerp(p[4], p[3], 0.433),
      n = lerp(p[4], p[5], 0.346),
      sw = a(-620.29, 154.546)
    return [
      [p, null, 38.63],
      [[p[0], p[1], p[2], p[3], e, sw, n, p[5], p[6], p[7]], 38.63, 43.69],
    ]
  }
  if (b.id === office) {
    const s = lerp(p[1], p[2], 0.799)
    return [
      [[p[0], p[1], s, p[4], p[5]], null, 35.61],
      [[s, p[2], p[3], p[4]], null, 35.91],
      roof(-687.62, 122.48, -685.64, 124.09, 35.61, 36.9),
      roof(-684.74, 128.24, -683.15, 130.21, 35.61, 36.84),
      roof(-695.19, 131.59, -693.5, 133.49, 35.61, 36.94),
      roof(-687.46, 135.78, -685.13, 137.08, 35.61, 36.65),
    ]
  }
  if (b.id === shed) return [[p, null, 28.68]]
  if (b.id === craftsman)
    return [
      [p.slice(1, 7), null, 28.79],
      [[p[0], p[1], p[6], p[7]], 28.53, 28.79],
      roof(-639.11, 119.15, -634.07, 134.6, 28.79, 30.35),
      roof(-641.96, 125.4, -639.11, 130.94, 28.79, 30.35),
      roof(-634.07, 125.4, -631.32, 130.94, 28.79, 30.35),
      roof(-637.56, 119.16, -635.74, 132.75, 30.35, 31.15),
      roof(-641.96, 127.02, -637.56, 129.22, 30.35, 31.53),
      roof(-635.74, 127.02, -631.31, 129.22, 30.35, 31.53),
    ]
  if (b.id === duplex) {
    // The small room projecting beyond the porch is part of the City ring.
    const l = a(-653.58, 122.39),
      r = a(-648.52, 122.39),
      corner = lerp(p[0], p[13], 0.627)
    return [
      [[p[0], ...p.slice(1), corner, r, l], null, 29.91],
      [[p[0], l, r, corner], 29.41, 29.91],
      roof(-655.25, 122.48, -647.59, 134.95, 29.91, 31.48),
      roof(-653.3, 124.81, -649.45, 132.79, 31.48, 32.48),
      roof(-652.01, 126.24, -650.36, 131.57, 32.48, 33.53),
    ]
  }
  return []
}

// Mapped front walks and inferred stair heights at two recessed porches.
// The porch depth is positive toward the street.
export const porches = [
  {
    id: craftsman,
    left: -641.22,
    right: -631.88,
    front: 119,
    back: 121.56,
    door: -636.36,
    w: 2.5,
    y: 25.958,
    n: 3,
    rise: 0.155,
    run: 1.019,
  },
  {
    id: duplex,
    left: -653.58,
    right: -648.52,
    front: 119.83,
    back: 122.39,
    door: -650.73,
    w: 1.685,
    y: 26.384,
    n: 4,
    rise: 0.171,
    run: 1.316,
  },
]
export function rioNorthWalk(x: number, z: number, h: number) {
  if (x < -664 || x > -637 || z < -89 || z > -72) return h
  const [u, v] = inAvenue(x, z)
  const { left, right, front, back, door, w, y, n, rise, run } = porches[u < -646 ? 1 : 0]
  if (v < front - run || v > back || u < left || u > right) return h
  if (v >= front) return Math.max(h, y)
  return Math.abs(u - door) <= w / 2 ? Math.max(h, y - rise * Math.ceil((n * (front - v)) / run)) : h
}
export function rioNorthPosts(b: Building) {
  const result: { x: number; z: number; r: number }[] = []
  const p = porches.find((p) => p.id === b.id)
  if (!p) return result
  const { left, right, front, back, door, w, run } = p
  const add = (u: number, v: number, r: number) => {
    const [x, z] = a(u, v)
    result.push({ x, z, r })
  }
  function edge(u: number, v: number, U: number, V: number) {
    const n = Math.ceil(Math.hypot(u - U, v - V) / 0.423)
    for (let i = 0; i < n; i++) add(u + ((U - u) * (i + 0.5)) / n, v + ((V - v) * (i + 0.5)) / n, 0.092)
  }
  for (const s of [-1, 1]) {
    const x = s < 0 ? left : right,
      t = door + s * (w / 2 + 0.087)
    add(x - s * 0.325, front + 0.274, 0.334)
    edge(x - s * 0.148, front + 0.14, x - s * 0.148, back)
    edge(x - s * 0.15, front + 0.14, t, front + 0.14)
    edge(t, front + 0.14, t, front - run)
  }
  return result
}
