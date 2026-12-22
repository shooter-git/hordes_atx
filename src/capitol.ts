import { northPortico } from './northPortico'
import { cupola } from './cupola'
import { portico } from './portico'
import { datum, facadeWalls, statePoint, wingRidge, wingDeck } from './capitolPlan'
import type { Point, Building } from './world'
import { random, type Batch, type V } from './mesh'
import { wall, type Face } from './frontage'
const red = 0xc28f78,
  ash = 0x986955,
  sill = 0xe3b199,
  highlight = 0xe7bea4,
  edge = 0x6f4b3e
const flashing = 0x62635e,
  slate = 0x747774,
  rail = 0x514c47
const point = (u: number, y: number, v: number): V => [u, y - datum, v]
function opening(f: Face, t: number, base: number, w: number, h: number, level: number, near: boolean) {
  const mid = base + h / 2
  f.plate(edge, t, mid, 0.073, w + 0.357, h + 0.41)
  f.plate(level === 0 ? 0x303131 : level === 2 ? 0x453f38 : 0x334246, t, mid, 0.089, w, h)
  if (!near) return
  f.box(sill, t, base - 0.083, 0.21, w + 0.69, 0.205, 0.469)
  for (const s of [-1, 1]) {
    f.box(red, t + s * (w / 2 + 0.101), mid, 0.197, 0.202, h + 0.17, 0.261)
    if (near) f.plate(0xd39a80, t + s * (w / 2 - 0.121), mid, 0.116, 0.075, h)
  }
  f.box(level === 2 ? sill : red, t, base + h + 0.145, 0.253, w + 0.581, 0.263, 0.453)
  f.plate(rail, t, mid, 0.129, w - 0.167, h - 0.217)
  f.plate(level === 2 ? 0x26363e : 0x343338, t, mid, 0.134, w - 0.251, h - 0.349)
  for (let i = 0; i < 3; i++)
    f.plate(i === 2 ? 0x3c4b52 : 0x2a3032, t, base + ((i + 0.5) * h) / 3, 0.14, w - 0.184, h / 3 - 0.093)
  f.plate(0x846858, t, mid, 0.147, 0.091, h - 0.091)
  f.plate(0xb09277, t, mid, 0.148, w, 0.093)
  if (level === 2) {
    for (const s of [-1, 1])
      f.box(highlight, t + s * w * 0.339, base + h + 0.38, 0.291, w * 0.84, 0.159, 0.442, 0, -s * 0.269)
    f.box(highlight, t, base + h + 0.159, 0.234, 0.319, 0.459, 0.421)
  }
}
// Use the street-level outline for the perimeter. Build belt courses as
// returns around each step, keeping the recessed portals free of walls.
function* fronts(g: Batch, ring: Point[], near: boolean): Generator<void, void> {
  const rng = random(533822)
  for (let i = 0; i < ring.length; i++) {
    if (i % 4 === 0) yield
    const a = ring[i],
      b = ring[(i + 1) % ring.length],
      u = (a[0] + b[0]) / 2,
      v = (a[1] + b[1]) / 2
    const f = wall(g, a, b, -datum),
      l = f.length
    const core = Math.abs(u) < 23.8 && Math.abs(v) > 17.15
    const upper = core ? 64.81 : 58.77
    const portal = Math.abs(v) > 35 && Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) && Math.abs(u) < 23
    let left = 0,
      right = l
    if (portal) {
      const sign = (b[0] - a[0]) / l
      const lo = ((v > 0 ? 0.12 : -0.24) - 9.885 - a[0]) / sign,
        hi = ((v > 0 ? 0.12 : -0.24) + 9.885 - a[0]) / sign
      left = Math.max(0, Math.min(l, Math.min(lo, hi)))
      right = Math.max(0, Math.min(l, Math.max(lo, hi)))
    }
    const build = (start: number, end: number) => {
      const w = end - start,
        t = (start + end) / 2
      if (w < 0.002) return
      f.plate(red, t, (upper + 32) / 2, 0, w, upper - 32)
      f.box(ash, t, 36.77, 0.059, w + 0.026, 1.34, 0.317)
      if (near && w > 1.25) {
        // The base courses are deeper and darker than the dressed wall above.
        let y = 37.31
        for (let j = 0; y < upper - 0.164; j++) {
          const h = Math.min(upper - y, j < 7 ? 0.779 : j < 21 ? 0.693 : 0.607)
          const count = Math.ceil(w / (j < 7 ? 1.71 : 1.37))
          const pitch = w / count
          for (let k = 0; k < count + (j % 2); k++) {
            const x0 = Math.max(start, start + (k - 0.5 * (j % 2)) * pitch),
              x1 = Math.min(end, start + (k + 1 - 0.5 * (j % 2)) * pitch)
            const stone = [0xbf8971, 0xc08b74, 0xc9947c, 0xc59077, 0xce9b84][Math.floor(rng() * 5)]
            f.plate(stone, (x0 + x1) / 2, y + h / 2, 0.029, x1 - x0 - 0.034, h - 0.031)
          }
          y += h
        }
      }
      const ledge = (y: number, h: number, d: number, c: number) =>
        f.box(c, t, y, d * 0.191, w + 0.084, h, d)
      ledge(37.75, 0.31, 0.7, sill)
      if (portal && v < -45) return // paired north sashes replace the standard grid
      if (near)
        for (const y of [41.84, 48.27, 54.44]) {
          ledge(y - 0.141, 0.185, 0.59, ash)
          ledge(y + 0.095, 0.279, 0.81, sill)
        }
      ledge(upper - 1.34, 0.264, 0.65, ash)
      ledge(upper - 0.93, 0.327, 0.94, sill)
      ledge(upper - 0.41, 0.615, 0.71, red)
      ledge(upper - 0.076, 0.162, 0.951, highlight)
      if (w < 2.33) return
      const broad = Math.abs(u) > 51 && w > 17
      // Three paired bays on the end pavilions and nine openings on
      // the long outer return. The middle of the recessed wing is wider.
      const outward = broad && Math.abs(a[1] - b[1]) > Math.abs(a[0] - b[0])
      const n = broad ? (outward ? 9 : 6) : Math.max(1, Math.round(w / 3.328))
      const pitch = w / n
      for (let j = 0; j < n; j++) {
        const x = start + (j + 0.5) * pitch + (broad && !outward ? (j % 2 ? -0.295 : 0.295) : 0)
        const r = Math.min(1.68, pitch * 0.498)
        opening(f, x, 38.57, r, 2.2, 0, near)
        opening(f, x, 42.88, r, 4.11, 1, near)
        opening(f, x, 49.09, r, 3.83, 2, near)
        if (core) {
          opening(f, x, 55.29, r, 3.31, 3, near)
          f.plate(ash, x, 61.23, 0.063, r + 0.46, 2.41)
          f.plate(red, x, 61.23, 0.083, r + 0.323, 2.27)
        } else {
          f.plate(ash, x, 55.91, 0.076, r, 1.46)
          f.plate(0x504440, x, 55.91, 0.09, r - 0.243, 1.251)
          f.plate(sill, x, 55.91, 0.12, 0.099, 1.34)
        }
      }
      if (near)
        for (let j = 0; j <= n; j++) {
          if (broad && !outward && j % 2) continue
          if (!broad && j > 0 && j < n && j !== Math.floor(n / 2)) continue
          const x = start + Math.max(0.362, Math.min(w - 0.362, pitch * j))
          f.box(red, x, 48.241, 0.354, 0.672, 11.78, 0.616)
          f.box(highlight, x, 53.83, 0.422, 0.92, 0.519, 0.73)
          f.box(sill, x, 42.81, 0.477, 0.89, 0.63, 0.65)
        }
      if (near)
        for (let j = 0; j < Math.floor(w / 0.51); j++)
          f.box(sill, start + 0.261 + j * 0.51, upper - 1.22, 0.511, 0.25, 0.427, 0.26)
    }
    if (portal) {
      build(0, left)
      build(right, l)
    } else build(0, l)
  }
}
function wing(g: Batch, sign: number, near: boolean) {
  const y = (v: number) => wingRidge(v)
  // Main roof and the four sloped surfaces at its outer end.
  for (const s of [-1, 1]) {
    const v = 0.96 + s * 14.64
    const a = point(18 * sign, y(0.96), 0.96),
      b = point(69.88 * sign, y(0.96), 0.96)
    const d = point(18 * sign, y(v), v),
      c = point(83.14 * sign, y(v), v)
    g.quad(a, b, c, d, slate)
    g.quad(b, c, point(83.14 * sign, y(v), 0.96), point(82.91 * sign, y(v) + 0.065, 0.96), flashing)
    g.quad(d, c, point(83.14 * sign, 58.6, v), point(18 * sign, 58.6, v), flashing)
    if (near) {
      for (let j = 0; j < 53; j++) {
        const t = j / 53
        const p = (t: number, r: number) =>
          point(sign * (18 + (r ? 65.14 : 51.88) * t), y(r ? v : 0.96) + 0.038, r ? v : 0.96)
        g.quad(p(t, 0), p(t, 1), p(t + 0.00079, 1), p(t + 0.00079, 0), 0x979b95)
      }
    }
  }
  g.box(flashing, sign * 43.86, 64.428 - datum, 0.96, 51.91, 0.113, 0.42)
  g.box(flashing, sign * 83.14, 59.59 - datum, 0.96, 0.091, 2.49, 29.3)
  for (const [u, v] of sign > 0
    ? [
        [67.25, 19.34],
        [66.89, -18.27],
      ]
    : [
        [-66.48, 20.42],
        [-66.8, -17.11],
      ]) {
    const ring = (a: number, b: number, h: number): V[] =>
      [
        [-a, -b],
        [a, -b],
        [a, b],
        [-a, b],
      ].map(([x, z]) => point(u + x, h, v + z))
    const levels = [
      ring(10.28, 7.03, 58.4),
      ring(10.28, 7.03, 60.94),
      ring(8.96, 3.45, 64.25),
      ring(0.13, 0.06, 67.86),
    ]
    const cap = levels[3]
    g.quad(cap[0], cap[1], cap[2], cap[3], flashing)
    for (let j = 1; j < levels.length; j++)
      for (let i = 0; i < 4; i++) {
        const a = levels[j - 1],
          b = levels[j],
          k = (i + 1) % 4
        g.quad(a[i], a[k], b[k], b[i], j === 3 ? 0x656660 : slate)
      }
  }
  const u = sign > 0 ? 71 : -70.5,
    v = sign > 0 ? 10 : 10.65
  g.box(red, u, 64.37 - datum, v, 4.18, 6.52, 4.18)
  for (const y of [62.88, 66.97, 67.55]) g.box(sill, u, y - datum, v, 4.54, 0.284, 4.54)
  for (let j = 0; j < 4; j++) {
    const a = j * Math.PI * 0.5
    for (let k = -1; k <= 1; k++) {
      const t = k * 0.954
      g.box(
        edge,
        u + 2.1 * Math.sin(a) + t * Math.cos(a),
        65 - datum,
        v + 2.1 * Math.cos(a) - t * Math.sin(a),
        0.592,
        2.89,
        0.133,
        a
      )
    }
  }
  const radial = [
    [2.15, 67.8],
    [1.7, 68.3],
    [1.25, 69.8],
    [0.75, 70.4],
    [0.36, 70.56],
    [0.22, 71.8],
  ]
  for (let j = 1; j < radial.length; j++)
    for (let i = 0; i < 16; i++) {
      const p = (n: number, k: number) =>
        point(
          u + radial[k][0] * Math.sin((n * Math.PI) / 8),
          radial[k][1],
          v + radial[k][0] * Math.cos((n * Math.PI) / 8)
        )
      g.quad(p(i, j - 1), p(i + 1, j - 1), p(i + 1, j), p(i, j), j < 4 ? 0xc78e75 : sill)
    }
  g.cyl(sill, u, 67.668 - datum, v, 2.186, 0.318)
  g.oval(sill, u, 71.77 - datum, v, 0.239, 0.239, 0.239)
}
function center(g: Batch) {
  // The drum stands on a wider hipped shoulder running across both
  // galleries. Stay inside the west edge of the playable east landing.
  for (const sign of [-1, 1]) {
    const lip = sign > 0 ? 21.68 : 22.2
    const profile = (u: number, v: number) =>
      point(sign * u, Math.min(73.2 - 0.3 * u, 71.16 - 0.295 * Math.abs(v - 0.95)), v)
    g.box(flashing, sign * 19.83, 61.69 - datum, 0.3, 6.98, 6.02, 32.4)
    for (let j = 0; j < 12; j++) {
      const v = -14.2 + j * 2.525,
        V = v + 2.525
      g.quad(profile(12, v), profile(12, V), point(sign * 12, 64.6, V), point(sign * 12, 64.6, v), ash)
      const edge = profile(lip, v),
        upper = profile(lip, V)
      g.quad(edge, upper, point(sign * lip, 64.6, V), point(sign * lip, 64.6, v), ash)
      for (const [u, U] of [
        [12, 16],
        [16, 18],
        [18, lip],
      ]) {
        g.quad(profile(u, v), profile(U, v), profile(U, V), profile(u, V), slate)
        if (j === 0 || j === 11) {
          const end = j === 0 ? v : V
          g.quad(
            profile(u, end),
            profile(U, end),
            point(sign * U, 64.6, end),
            point(sign * u, 64.6, end),
            ash
          )
        }
      }
    }
  }
  g.box(flashing, 0, 61.6 - datum, 0.3, 35.93, 6.2, 32.4)
  for (const sign of [-1, 1]) {
    const slope = (u: number, v: number) => point(u * sign, 70.3 - 0.298 * u, v)
    g.quad(slope(0, -13), slope(8.43, -13), slope(8.43, -26.8), slope(0, -26.8), slate)
    g.quad(
      slope(8.43, -13),
      slope(8.43, -26.8),
      point(8.43 * sign, 66.5, -26.8),
      point(8.43 * sign, 66.5, -13),
      flashing
    )
    g.quad(slope(0, -13), slope(8.43, -13), point(8.43 * sign, 66.5, -13), point(0, 66.5, -13), slate)
  }
  // Independent north and south hips. The upper rectangle on the
  // north pitches out to a lower roof on all four sides.
  const height = (u: number, v: number) =>
    v >= 0
      ? Math.max(66.6, Math.min(71.54 - 0.304 * Math.abs(u - 0.42), 77.8 - 0.297 * v))
      : Math.max(66.6, Math.min(72.45 - 0.292 * Math.abs(u + 0.054), 70.3 - 0.282 * Math.abs(v + 32)))
  for (const sign of [-1, 1]) {
    const outer = sign > 0 ? 38.3 : -46.26,
      stations = sign > 0 ? [0, 16, 21, 26, 31, 36, outer] : [0, -15, -21, -26.8, -32, -37.51, -42, outer]
    for (let j = 1; j < stations.length; j++) {
      const v = stations[j - 1],
        V = stations[j]
      for (let i = -9; i < 9; i++) {
        const u = i * 2,
          U = u + 2
        g.quad(
          point(u, height(u, v), v),
          point(U, height(U, v), v),
          point(U, height(U, V), V),
          point(u, height(u, V), V),
          slate
        )
      }
    }
    for (const side of [-1, 1]) {
      const v = outer / 2
      g.box(flashing, side * 18, 65.39 - datum, v, 0.245, 2.59, Math.abs(outer))
      g.box(sill, side * 18, 66.46 - datum, v, 0.341, 0.214, Math.abs(outer))
    }
    g.box(red, 0, 65.49 - datum, outer, 36.02, 2.22, 0.156)
  }
  g.box(slate, 0, 70.19 - datum, -32.15, 16.8, 5.74, 10.7)
  g.cyl(flashing, 0, 75.38 - datum, -32.2, 1.09, 4.62)
  g.cyl(sill, 0, 77.61 - datum, -32.2, 1.32, 0.45)
  // North flag in folds across the roof. Split panels follow a common
  // cloth profile so the star and fields join on the creases.
  const flag = (t: number, y: number): V =>
    point(
      -0.03 - t * 4.22,
      79.91 - y * 2.81 - 0.51 * t + 0.16 * t * Math.sin(t * 8),
      -43.58 + 0.426 * t * Math.sin(t * 12)
    )
  for (let i = 0; i < 24; i++) {
    const a = i / 24,
      b = (i + 1) / 24
    for (let j = 0; j < 2; j++) {
      const lo = j / 2,
        hi = lo + 0.5
      g.quad(
        flag(a, lo),
        flag(a, hi),
        flag(b, hi),
        flag(b, lo),
        i < 8 ? 0x19355f : j ? 0xb73939 : 0xf9eee4
      )
    }
  }
  const star = (i: number) => {
    const a = (i * Math.PI) / 5,
      r = i % 2 ? 0.073 : 0.163
    const v = flag(1 / 6 + Math.sin(a) * r * 0.685, 0.5 - Math.cos(a) * r)
    v[2] -= 0.054
    return v
  }
  const core = flag(1 / 6, 0.5)
  core[2] -= 0.059
  for (let i = 0; i < 10; i += 2) g.quad(core, star(i - 1), star(i), star(i + 1), 0xf9eee4)
  g.cyl(rail, -0.03, 74 - datum, -43.58, 0.091, 12.26)
  g.cyl(rail, 1.26, 73.41 - datum, 34.38, 0.092, 9)
}
/** Yields between its parts. */
export function* stateHouse(b: Building, g: Batch, light: Batch, near: boolean): Generator<void, number> {
  const ring = facadeWalls(b).p.map(([x, z]) => statePoint(x, z))
  yield* fronts(g, ring, near)
  // Close the parapet on the actual outline. Keep the middle of the
  // south arch free below the roof.
  g.cap(ring, 58.642 - datum, flashing)
  // Close the setbacks between the taller north/south walls and hips.
  for (const sign of [-1, 1]) {
    const lip = ring.filter(([u, v]) => sign * v >= 15.74 && Math.abs(u) < 23.8)
    if (lip.length > 2) g.cap(lip, 64.72 - datum, flashing)
  }
  for (const sign of [-1, 1]) {
    yield
    wing(g, sign, near)
    if (sign > 0) portico(g, near)
    else northPortico(g, near)
  }
  yield
  center(g)
  cupola(g, light, near)
  // The existing nine-metre gameplay landing is aligned to map north.
  const [u, v] = statePoint(-7.155, 10.845)
  g.box(0x777c79, u, wingDeck - datum - 0.129, v, 9.04, 0.258, 9.04, 0.32)
  return wingDeck - datum
}
