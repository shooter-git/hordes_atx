import type { Building, Point } from './world'

// Retain the municipal perimeter. Project party lines from frontage breaks
// to the opposite wall. Interior boundaries are render subdivisions only.
export function congressLots(p: Point[]) {
  const [x, z] = p[15],
    [X, Z] = p[14],
    dx = X - x,
    dz = Z - z
  function rear(i: number): Point {
    if (i === 0) return p[15]
    if (i === 13) return p[14]
    const t = ((p[i][0] - x) * dx + (p[i][1] - z) * dz) / (dx * dx + dz * dz)
    return [x + dx * t, z + dz * t]
  }
  const seams = [0, 3, 8, 10, 11, 13]
  return seams.slice(1).map((b, i) => [...p.slice(seams[i], b + 1), rear(b), rear(seams[i])])
}
// The City roof outline includes overhangs. Follow the shared party lines
// back to the shop walls. OSM and the 2017 flight constrain these insets.
export function groundLots(p: Point[]) {
  return congressLots(p).map((ring, i) => {
    if (i === 0) {
      // The municipal overhang at Eighth extends beyond the lobby. Project
      // the corner to the next party line without changing the rear.
      const [a, b, , end, back, other] = ring
      const t =
        ((end[0] - a[0]) * (back[1] - end[1]) - (end[1] - a[1]) * (back[0] - end[0])) /
        ((b[0] - a[0]) * (back[1] - end[1]) - (b[1] - a[1]) * (back[0] - end[0]))
      const side: Point = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
      return [a, side, back, other]
    }
    const a = p[[0, 4, 8, 10, 12][i]],
      b = p[[1, 5, 9, 11, 13][i]]
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      L = Math.hypot(dx, dz)
    const depth = ([x, z]: Point) => ((x - a[0]) * dz - (z - a[1]) * dx) / L
    const d = [0, 3.5, 3.63, 0.19, 3.56][i]
    function inset(front: Point, rear: Point): Point {
      const ratio = (d - depth(front)) / (depth(rear) - depth(front))
      return [front[0] + ratio * (rear[0] - front[0]), front[1] + ratio * (rear[1] - front[1])]
    }
    const n = ring.length,
      r = ring[n - 1],
      s = ring[n - 2]
    const front = inset(ring[0], r),
      end = inset(ring[n - 3], s)
    // Along East Seventh the survey returns change from the hotel roof
    // to a low canopy near v664. Ground returns continue underneath.
    if (i === 4) {
      const shorten = (a: Point, b: Point): Point => {
        const t = 2.09 / Math.hypot(b[0] - a[0], b[1] - a[1])
        return [b[0] + (a[0] - b[0]) * t, b[1] + (a[1] - b[1]) * t]
      }
      return [front, shorten(front, end), shorten(r, s), r]
    }
    return [front, end, s, r]
  })
}
export function takeoutWalls(p: Point[]): Point[] {
  const [x, z] = p[2],
    dx = p[3][0] - x,
    dz = p[3][1] - z,
    L = Math.hypot(dx, dz)
  const depth = ([a, b]: Point) => ((a - x) * dz - (b - z) * dx) / L
  function skip(a: Point, b: Point): Point {
    const q = (1.56 - depth(a)) / (depth(b) - depth(a))
    return [a[0] + q * (b[0] - a[0]), a[1] + q * (b[1] - a[1])]
  }
  return [p[0], p[1], skip(p[2], p[1]), skip(p[3], p[4]), ...p.slice(4)]
}
export function onFront([a, b]: Point[], t: number, d: number): Point {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    L = Math.hypot(dx, dz)
  return [a[0] + (t * dx - d * dz) / L, a[1] + (t * dz + d * dx) / L]
}

function width([a, b]: Point[]) {
  return Math.hypot(b[0] - a[0], b[1] - a[1])
}
function fixture(b: Building, p: Point[], t: number, w: number, d: number, depth: number, h: number) {
  return {
    ...b,
    h,
    p: [
      onFront(p, t - w / 2, d),
      onFront(p, t - w / 2, d + depth),
      onFront(p, t + w / 2, d + depth),
      onFront(p, t + w / 2, d),
    ],
  }
}
export function seventhShade(lot: Point[]) {
  const edge = [lot[1], lot[2]],
    length = width(edge)
  return {
    id: 'seventh-canopy',
    underside: 25.04,
    h: 25.43,
    p: [...edge, onFront(edge, length, 3.39), onFront(edge, 0, 3.39)],
  }
}
export function theatreObstacles(b: Building): Building[] {
  const lots = groundLots(b.p)
  const walls = lots.map((p, i) => ({ ...b, p, h: [105.461, 12.2, 19.2024, 10.15, b.h][i] }))
  const [, state, main, porch, hotel] = lots
  const m = width(main) / 2,
    L = width(porch),
    H = width(hotel)
  walls.push(
    fixture(b, main, m, 2, 0, 1.62, 3.04),
    fixture(b, main, m, 17.4, 0, 0.29, 3.14),
    fixture(b, state, 5.4, 9.95, 0, 0.29, 2.82)
  )
  for (const s of [-1, 1]) walls.push(fixture(b, main, m + s * (m - 0.56), 1, 0, 0.69, 14.14))
  walls.push(fixture(b, porch, L / 2, L, 0, 0.34, 4.4))
  for (let i = 0; i <= 3; i++)
    walls.push(fixture(b, porch, 0.11 + (i * (L - 0.22)) / 3, 0.28, 2.59, 0.3, 4.38))
  walls.push(fixture(b, hotel, H / 2, H, 0, 0.65, 8.5))
  for (let i = 0; i <= 6; i++)
    walls.push(fixture(b, hotel, 0.65 + (i * (H - 1.3)) / 6, 0.64, 0.21, 0.835, 9.1))
  walls.push(seventhShade(hotel))
  return walls
}
export function takeoutObstacles(b: Building): Building[] {
  const p = takeoutWalls(b.p),
    front = p.slice(2, 4)
  return [{ ...b, p }, fixture(b, front, width(front) / 2 + 0.18, 4.48, 0, 0.89, 1.84)]
}
export const tables = [5.44, 10.46]
export function patioObstacles(b: Building): Building[] {
  const f = [b.p[5], b.p[0]],
    L = width(f)
  const chairs = tables.flatMap((t) => [
    fixture(b, f, t, 0.89, 2.11, 0.92, 0.93),
    ...[-1, 1].map((s) => fixture(b, f, t + s * 0.81, 0.46, 2.34, 0.46, 1.07)),
  ])
  const seats = Array.from({ length: 7 }, (_, i) =>
    fixture(b, f, 3.62 + ((i + 0.5) * (L - 4.2)) / 7, 0.42, 0.94, 0.42, 0.68)
  )
  return [fixture(b, f, L / 2 + 1.52, L - 3.2, 0, 0.86, 1.01), ...seats, ...chairs]
}
