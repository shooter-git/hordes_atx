import { countyPoint as p } from './civicGrade'
import { wall, type Face } from './frontage'
import { random, type Batch, type V } from './mesh'
import type { Planting } from './trees'
import type { Point } from './world'
import { title } from './woodmansee'
import { floodWall } from './windowGrid'
import {
  bankRail,
  barriers,
  bay,
  bays,
  bed,
  bedCurb,
  beds,
  bedTop,
  bench,
  boxes,
  cheekFoot,
  courtBed,
  deck,
  deckRing,
  edging,
  edgingAt,
  edgingTop,
  floodlights,
  guards,
  lip,
  lowWall,
  middleRail,
  monument,
  northLip,
  pathRail,
  pylon,
  southLip,
  southWall,
  steps,
  tub,
  turned,
  upper,
} from './justiceCourtPlan'

const pale = 0xc9c5ba,
  tread = 0xbfbaae,
  riser = 0x9b968b,
  cast = 0xb3ab9a,
  slab = 0xc4beb1,
  white = 0xdedbd2,
  pipe = 0x6f8695,
  timber = 0x4b453b,
  weathered = 0x5d564a,
  mulch = 0x5b4634,
  iron = 0x24272a,
  seam = 0x7d786d
type Grade = (x: number, z: number) => number
const at = (u: number, v: number, h: number): V => {
  const [x, z] = p(u, v)
  return [x, h, z]
}
const angle = -0.306

// The painted city material reads these reserved UV ranges: formed concrete
// with pores and streaks from 11000, coarse aggregate from 22000. Everything
// here is laid four vertices at a time, so each face can be projected on its own.
function skin(g: Batch, first: number, from = 11050, floor = false) {
  const { pos, uv } = g
  for (let i = first; i + 3 < pos.length / 3; i += 4) {
    const y = [0, 1, 2, 3].map((k) => pos[3 * (i + k) + 1])
    const flat = floor || Math.max(...y) - Math.min(...y) < 0.12
    const dx = Math.abs(pos[3 * i] - pos[3 * i + 6]) + Math.abs(pos[3 * i] - pos[3 * i + 3]),
      dz = Math.abs(pos[3 * i + 2] - pos[3 * i + 8]) + Math.abs(pos[3 * i + 2] - pos[3 * i + 5])
    for (let k = i; k < i + 4; k++) {
      const x = pos[3 * k] + 560,
        z = pos[3 * k + 2] - 120
      uv[2 * k] = from + (flat ? x : dx > dz ? x : z)
      uv[2 * k + 1] = flat ? z : pos[3 * k + 1]
    }
  }
}
function tube(g: Batch, a: V, b: V, r: number, color: number, n = 6) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    l = Math.hypot(...d) || 1
  const [x, y, z] = d.map((c) => c / l)
  // Two directions square to the pipe. Pipes here are never quite vertical
  // and level at once, so one of the two guides always works.
  const guide = Math.abs(y) > 0.9 ? [1, 0, 0] : [0, 1, 0]
  let s = [y * guide[2] - z * guide[1], z * guide[0] - x * guide[2], x * guide[1] - y * guide[0]]
  const m = Math.hypot(...s)
  s = s.map((c) => c / m)
  const t = [y * s[2] - z * s[1], z * s[0] - x * s[2], x * s[1] - y * s[0]]
  const ring = (o: V, k: number): V => {
    const c = r * Math.cos((2 * Math.PI * k) / n),
      e = r * Math.sin((2 * Math.PI * k) / n)
    return [o[0] + c * s[0] + e * t[0], o[1] + c * s[1] + e * t[1], o[2] + c * s[2] + e * t[2]]
  }
  for (let k = 0; k < n; k++) g.quad(ring(a, k), ring(a, k + 1), ring(b, k + 1), ring(b, k), color)
}
/** A welded handrail: a sloping pipe on posts, turned down at both ends. */
function handrail(g: Batch, a: V, b: V, near: boolean, height = 0.92, mid = false) {
  const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.5)),
    sides = near ? 6 : 4
  const on = (t: number, h: number): V => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t + h,
    a[2] + (b[2] - a[2]) * t,
  ]
  tube(g, on(0, height), on(1, height), 0.028, pipe, sides)
  if (mid) tube(g, on(0, height * 0.52), on(1, height * 0.52), 0.02, pipe, sides)
  for (let i = 0; i <= n; i++) tube(g, on(i / n, -0.05), on(i / n, height), 0.026, pipe, near ? 5 : 3)
}

/** Blocks of the seasoned guard: posts and beams with crossed laths between. */
function guard(f: Face, near: boolean, high: boolean) {
  const { box, m, length: l } = f
  const top = high ? 34.66 : 34.05
  box(timber, m, 34.03, -0.1, l, 0.1, 0.2)
  if (high) box(timber, m, top, -0.04, l + 0.04, 0.09, 0.16)
  const n = Math.max(1, Math.round(l / 1.22))
  for (let i = 0; i <= n; i++) {
    const first = f.g.pos.length / 3
    const t = Math.min(l - 0.1, Math.max(0.1, (l * i) / n))
    box(0xa39c8c, t, 33.63, -0.1, 0.2, 0.74, 0.21)
    skin(f.g, first)
    if (high) box(timber, t, 34.36, -0.06, 0.09, 0.6, 0.09)
  }
  for (const [lo, hi, d] of high
    ? [
        [33.3, 33.97, -0.09],
        [34.1, 34.61, -0.05],
      ]
    : [[33.3, 33.97, -0.09]]) {
    if (!near) {
      f.plate(0x7b7263, m, (lo + hi) / 2, d, l, hi - lo)
      continue
    }
    const run = hi - lo,
      pitch = 0.17
    for (const s of [-1, 1])
      for (let t = -run; t < l; t += pitch) {
        // Clip each lath to the ends of the panel.
        const a = Math.max(0, t),
          b = Math.min(l, t + run)
        if (b - a < 0.04) continue
        const y = (x: number) => (s > 0 ? lo + (x - t) : hi - (x - t))
        const e = d + s * 0.008
        f.g.quad(
          f.at(a, y(a) - 0.026, e),
          f.at(b, y(b) - 0.026, e),
          f.at(b, y(b) + 0.026, e),
          f.at(a, y(a) + 0.026, e),
          s > 0 ? timber : weathered
        )
      }
  }
}

function terrace(g: Batch, near: boolean) {
  const first = g.pos.length / 3
  // The floor, cut back for the steps that climb into it.
  const notch = [turned(5.5, 21.3), turned(8.25, 21.3), turned(8.25, 18.5)]
  const ring = [...deckRing.slice(0, 6), ...notch, deckRing[6]]
  g.cap(
    ring.map(([u, v]) => p(u, v)),
    deck + 0.03,
    slab
  )
  for (let i = first; i < g.pos.length / 3; i++) {
    g.uv[2 * i] = 11050 + g.pos[3 * i] + 560
    g.uv[2 * i + 1] = g.pos[3 * i + 2] - 120
  }
  // Slab edge and its sloping soffit, back to the wall that carries it.
  const back = 1.3 * Math.SQRT2
  const seat = { s: southLip + back, n: northLip + back }
  const corner = [(seat.s + seat.n) / 2, (seat.n - seat.s) / 2]
  const cut = 0.62
  const foot: Point[] = [
    turned(seat.s / Math.SQRT2, 18.5),
    [corner[0] + cut, corner[1] + cut],
    [corner[0] + cut, corner[1] - cut],
    [seat.n + 2.05, -2.05],
  ]
  const lips: Point[] = [turned(southLip / Math.SQRT2, 18.5), deckRing[0], deckRing[0], [18.11, -3.3]]
  for (let i = 0; i < 3; i++) {
    const k = g.pos.length / 3
    const a = foot[i],
      b = foot[i + 1]
    const low = (q: Point) => Math.min(bed(...q), 32) - 0.5
    g.quad(at(...b, low(b)), at(...a, low(a)), at(...a, 32.62), at(...b, 32.62), cast)
    g.quad(at(...lips[i + 1], lip), at(...lips[i], lip), at(...a, 32.6), at(...b, 32.6), 0x8f887a)
    skin(g, k)
    if (near && i !== 1) {
      // Lift lines and form ties in the wall under the slab.
      const f = wall(g, p(...b), p(...a), 0)
      for (let t = 1.2; t < f.length; t += 2.4) f.plate(0x8a8274, t, 31.9, 0.012, 0.022, 1.5)
    }
  }
  for (const [i, { a, b, high }] of guards.entries()) {
    const f = wall(g, p(...a), p(...b), 0),
      k = g.pos.length / 3
    const over = i < 2
    // Lips over the bank and steps are slab edges; the others are kerbs.
    f.box(cast, f.m, over ? (lip + 33.3) / 2 : 32.85, -0.12, f.length, over ? 33.3 - lip : 0.92, 0.24)
    f.box(slab, f.m, 33.46, -(bench + 0.24) / 2, f.length, 0.46, bench - 0.24)
    skin(g, k)
    if (near) f.box(0x8d8677, f.m, 33.29, -bench + 0.03, f.length, 0.1, 0.03)
    guard(f, near, high)
  }
  // Kerbs across the openings, a step down to the walk on the north.
  for (const [a, b] of [
    [
      [24.3, -3.3],
      [21.1, -3.3],
    ],
    [
      [29.45, 9],
      [29.45, 3.1],
    ],
    [
      [23.5, 9.2],
      [28.2, 9.2],
    ],
  ] as [Point, Point][]) {
    const f = wall(g, p(...a), p(...b), 0),
      k = g.pos.length / 3
    f.box(tread, f.m, 32.95, -0.14, f.length, 0.62, 0.3)
    skin(g, k)
  }
  for (const ringed of boxes) {
    const k = g.pos.length / 3
    for (let i = 0; i < 4; i++) {
      const f = wall(g, p(...ringed[i]), p(...ringed[(i + 1) % 4]), 0)
      const d = f.length
      // The rings run either way round, so faces are set back on both sides.
      f.plate(pale, d / 2, 33.3, 0, d, 2.2)
      f.box(cast, d / 2, 34.34, 0, d + 0.06, 0.16, 0.07)
    }
    skin(g, k)
    g.cap(
      ringed.map(([u, v]) => p(u, v)),
      34.31,
      mulch
    )
  }
  if (!near) return
  // Sawn joints in the terrace floor.
  const line = (a: Point, b: Point) => {
    const f = wall(g, p(...a), p(...b), 0)
    const e = deck + 0.034
    g.quad(
      f.at(0, e, -0.012),
      f.at(f.length, e, -0.012),
      f.at(f.length, e, 0.012),
      f.at(0, e, 0.012),
      seam
    )
  }
  for (let v = -0.8; v < 9; v += 2.45) {
    const u0 = Math.max(southLip + v, northLip - v) + 1.35
    if (u0 < 28.4 && (v < 6 || v > 9)) line([u0, v], [v < 2.2 ? 28.5 : 29.4, v])
  }
  for (let u = 16.2; u < 29; u += 2.45)
    line([u, Math.max(-2.3, northLip - u + 1.35)], [u, Math.min(8.8, u - southLip - 1.35)])
}

function flights(g: Batch, near: boolean) {
  const north = (u: number) => (u < 13.2 ? u - southLip : u - southLip - 1.3 * Math.SQRT2)
  const south = (u: number) => (u < 10.5 ? 16.35 : 26.85 - u)
  const first = g.pos.length / 3
  const treadLine = (a: V, b: V, c: V, d: V, k: number) => {
    // Riser on the near edge, then the tread with a worn, lighter nose.
    const drop = (q: V): V => [q[0], q[1] - 0.15, q[2]]
    g.quad(drop(a), drop(b), b, a, k % 3 ? riser : 0x938e83)
    g.quad(a, b, c, d, [tread, 0xbab5a9, 0xc4bfb3][(k * 5) % 3])
  }
  for (let k = 0; k < steps.risers; k++) {
    const u0 = steps.foot + k * steps.tread,
      u1 = k === steps.risers - 1 ? 14.45 : u0 + steps.tread + 0.01,
      y = steps.low + 0.149 * (k + 1)
    treadLine(
      at(u0, south(u0), y),
      at(u0, Math.max(0.95, north(u0)), y),
      at(u1, Math.max(0.95, north(u1)), y),
      at(u1, south(u1), y),
      k
    )
  }
  const side = (t: number, n: number, h: number) => at(...turned(t, n), h)
  for (let k = 0; k < upper.risers; k++) {
    const t = upper.foot + k * upper.tread,
      y =
        upper.low +
        ((upper.high - upper.low) * (k + 1)) / upper.risers +
        (k === upper.risers - 1 ? 0.03 : 0)
    treadLine(
      side(t, 21.32, y),
      side(t, 18.48, y),
      side(t + upper.tread + 0.01, 18.48, y),
      side(t + upper.tread + 0.01, 21.32, y),
      k
    )
  }
  // The landing falls a little toward the lower flight.
  const rows: [Point, Point][] = [
    [
      [14.4, 4.5],
      [14.4, 12.45],
    ],
    [
      [15.28, 5.4],
      [15.28, 11.57],
    ],
    [turned(6.94, 16.6), [17.26, 13.42]],
    [turned(6.94, 18.0), turned(4.2, 21.9)],
    [turned(upper.foot + 0.02, 18.48), turned(upper.foot + 0.02, 21.32)],
  ]
  const floor = ([u, v]: Point): V =>
    at(u, v, steps.high + 0.012 + 0.1 * Math.max(0, Math.min(1, ((u - v) / Math.SQRT2 - 2) / 4)))
  for (let i = 1; i < rows.length; i++)
    g.quad(floor(rows[i - 1][1]), floor(rows[i - 1][0]), floor(rows[i][0]), floor(rows[i][1]), tread)
  g.quad(
    floor(turned(upper.foot, 21.3)),
    floor(turned(5.4, 21.3)),
    floor([19.3, 11.37]),
    floor(turned(4.2, 21.9)),
    tread
  )
  // Cheek wall on the north and the low wall round the south of the landing.
  const walling = (a: Point, b: Point, A: number, B: number, width: number) => {
    const f = wall(g, p(...a), p(...b), 0),
      l = f.length,
      w = width / 2
    const low = Math.min(bed(...a), bed(...b), 31) - 0.6
    for (const s of [-1, 1])
      g.quad(f.at(0, low, s * w), f.at(l, low, s * w), f.at(l, B, s * w), f.at(0, A, s * w), cast)
    g.quad(f.at(0, A, w), f.at(l, B, w), f.at(l, B, -w), f.at(0, A, -w), 0xc8c1b2)
    g.quad(f.at(0, low, -w), f.at(0, low, w), f.at(0, A, w), f.at(0, A, -w), cast)
    g.quad(f.at(l, low, -w), f.at(l, low, w), f.at(l, B, w), f.at(l, B, -w), cast)
  }
  const cheekEnd: Point = [13.2, 13.2 - southLip]
  walling(cheekFoot, [9.35, 9.35 - southLip], 29.7, 29.86, 0.3)
  walling([9.35, 9.35 - southLip], [12.6, 12.6 - southLip], 29.86, 31.45, 0.3)
  walling([12.6, 12.6 - southLip], cheekEnd, 31.45, 31.62, 0.3)
  walling(cheekEnd, [13.95, 3.98], 31.62, 31.62, 0.3)
  for (let i = 1; i < southWall.length; i++) {
    if (i === 5) continue
    walling(southWall[i - 1].p, southWall[i].p, southWall[i - 1].top, southWall[i].top, 0.32)
  }
  skin(g, first)
  const y = (u: number) => steps.low + (0.149 * (u - steps.foot)) / steps.tread
  handrail(g, at(9.15, 9.15 - southLip, 29.78), at(13.0, 13.0 - southLip, 31.5), near, 0.86)
  handrail(g, at(...middleRail[0], 29.24), at(9.2, middleRail[0][1], 29.32), near)
  handrail(
    g,
    at(9.2, middleRail[0][1], 29.32),
    at(middleRail[1][0], middleRail[1][1], y(middleRail[1][0])),
    near
  )
  handrail(g, at(10.6, 16.2, 30.5), at(13.9, 12.9, 32.3), near, 0.62)
}

function pylonBody(g: Batch, near: boolean) {
  const first = g.pos.length / 3,
    { u0, u1, v0, v1, top } = pylon
  const m = (u0 + u1) / 2,
    n = (v0 + v1) / 2
  g.box(pale, ...at(m, n, (top + 29) / 2), u1 - u0, top - 29, v1 - v0, angle)
  skin(g, first)
  g.box(0xaaa69b, ...at(m, n, top + 0.03), u1 - u0 + 0.05, 0.08, v1 - v0 + 0.05, angle)
  for (const south of [false, true]) {
    const f = south ? wall(g, p(u0, v1), p(u1, v1), 0) : wall(g, p(u1, v0), p(u0, v0), 0)
    // wall() faces to the right of its line; these run so that is outward.
    const s = 1
    const face = g.pos.length / 3
    f.box(0xb9bdbb, f.m, 36.5, s * 0.03, 2.62, 4.3, 0.07)
    // After dark the floodlight on the bank washes the panel.
    for (let i = face; i < g.pos.length / 3; i++) {
      g.uv[2 * i] = floodWall + 1.3
      g.uv[2 * i + 1] = (g.pos[3 * i + 1] - 34.9) * 0.55
    }
    for (const h of [32.92, 34.05]) f.plate(0x908c82, f.m, h, s * 0.006, f.length, 0.05)
    for (const t of [0.3, f.length - 0.3]) f.plate(0x98948a, t, 34.6, s * 0.007, 0.035, 9.6)
    if (!near) {
      f.plate(0x7d8585, f.m, 36.05, s * 0.075, 1.7, 0.62)
      continue
    }
    title(f, 'TRAVIS COUNTY', f.m, 36.72, 0.172, 0.075, 0x596266)
    title(f, 'JUSTICE', f.m, 36.18, 0.32, 0.075, 0x596266)
    title(f, 'COMPLEX', f.m, 35.62, 0.31, 0.075, 0x596266)
    // A plain ringed star stands in for the county's seal.
    const spin = (i: number, r: number, c = 0) =>
      f.at(f.m + r * Math.sin(i + c), 37.72 + r * Math.cos(i + c), 0.078)
    for (const [r, w] of [
      [0.46, 0.035],
      [0.35, 0.018],
    ])
      for (let i = 0; i < 28; i++) {
        const a = (i * Math.PI) / 14,
          b = ((i + 1) * Math.PI) / 14
        g.quad(spin(a, r), spin(b, r), spin(b, r - w), spin(a, r - w), 0x6b7375)
      }
    const k = g.pos.length / 3
    g.vertex(...f.at(f.m, 37.72, 0.09), 0x858d8e)
    for (let i = 0; i < 10; i++) g.vertex(...spin((i * Math.PI) / 5, i % 2 ? 0.11 : 0.27), 0x596266)
    for (let i = 0; i < 10; i++) g.idx.push(k, k + 1 + i, k + 1 + ((i + 1) % 10))
    // Rain has run down the concrete from under the panel.
    for (const [t, w, h] of [
      [0.5, 0.09, 0.8],
      [0.78, 0.14, 1.15],
      [1.12, 0.07, 0.55],
    ])
      f.plate(0xa29e93, 0.6 + t, 34.33 - h / 2, 0.009, w, h)
  }
}

function ground(g: Batch, near: boolean) {
  const pitch = near ? 0.95 : 2.2
  const first = g.pos.length / 3
  // Mulch, one row at a time between the edging or wall and the far side.
  const strip = (
    from: number,
    to: number,
    left: (v: number) => number,
    right: (v: number) => number,
    color = mulch
  ) => {
    const n = Math.max(1, Math.ceil((to - from) / pitch))
    const across = Math.max(
      1,
      Math.ceil(Math.max(right(from) - left(from), right(to) - left(to)) / pitch)
    )
    for (let j = 0; j < n; j++) {
      const a = from + ((to - from) * j) / n,
        // A small lap hides the joint where two strips meet.
        b = from + ((to - from) * (j + 1)) / n + (j === n - 1 ? 0.06 : 0)
      const q = (v: number, k: number): V => {
        const u = left(v) + ((right(v) - left(v)) * k) / across
        return at(u, v, bed(u, v) + 0.075)
      }
      for (let k = 0; k < across; k++) {
        g.quad(
          q(a, k),
          q(b, k),
          q(b, k + 1),
          q(a, k + 1),
          color,
          1,
          1,
          0.9 + 0.1 * ((j * 7 + k * 3) % 4) * 0.33
        )
      }
    }
  }
  const edge = (v: number) => (edgingAt(v) ?? 8.5) + 0.14
  const stops = [-15.3, ...edging.map((q) => q[1]).reverse()].filter((v, i, a) => !i || v > a[i - 1])
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1],
      b = stops[i]
    const l = (v: number) =>
      v < -10.05 ? 8.5 + 0.05 * (v + 10.05) : edge(Math.max(a + 1e-4, Math.min(b - 1e-4, v)))
    if (b <= -3.3) strip(a, b, l, () => 21.36)
    else if (a >= -3.3) strip(a, b, l, (v) => 16.75 - v)
    else {
      strip(a, -3.3, l, () => 21.36)
      strip(-3.3, b, l, (v) => 16.75 - v)
    }
  }
  strip(
    0.92,
    4.1,
    (v) => v + southLip + 0.1,
    (v) => Math.min(16.75 - v, 14.2)
  )
  // South of the steps the bank runs down to the memorial garden.
  strip(
    10.1,
    11.6,
    (v) => 31.4 - v,
    () => 23.5
  )
  strip(
    11.6,
    13.42,
    (v) => 26.95 - v,
    (v) => v + 3.6
  )
  strip(
    11.6,
    13.42,
    (v) => 30.75 - v,
    () => 23.5
  )
  strip(
    13.42,
    16.4,
    (v) => 26.95 - v,
    () => 23.5
  )
  strip(
    16.4,
    20.9,
    (v) => 9.3 + 0.58 * (v - 16.4),
    () => 23.5
  )
  skin(g, first, 22000, true)
  const floor = g.pos.length / 3
  const paved = (u0: number, v0: number, u1: number, v1: number, color = slab) => {
    const cols = Math.ceil((u1 - u0) / (pitch * 1.9)),
      rows = Math.ceil((v1 - v0) / (pitch * 1.9))
    const q = (i: number, j: number): V => {
      const u = u0 + ((u1 - u0) * i) / cols,
        v = v0 + ((v1 - v0) * j) / rows
      return at(u, v, bed(u, v) + 0.06)
    }
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++)
        g.quad(q(i, j), q(i, j + 1), q(i + 1, j + 1), q(i + 1, j), (i + j) % 3 ? color : 0xbfb9ab)
  }
  paved(21.4, -14.6, 26.62, -4.92)
  paved(21.1, -4.92, 35.5, -3.2)
  paved(29.4, -3.2, 35.5, 10.1)
  paved(23.6, 9.1, 27.75, 25.6)
  paved(27.75, 9.1, 29.5, 10.1)
  skin(g, floor, 11050, true)
  if (!near) return
  // A paler band and covers in the walk, which has its own joints.
  const line = (a: Point, b: Point, w: number, c: number, up: number) => {
    const f = wall(g, p(...a), p(...b), 0),
      n = Math.ceil(f.length / 1.5)
    for (let i = 0; i < n; i++) {
      const y = (t: number) => {
        const u = a[0] + (b[0] - a[0]) * t,
          v = a[1] + (b[1] - a[1]) * t
        return walkLevel(u, v) + up
      }
      const s = (f.length * i) / n,
        e = (f.length * (i + 1)) / n
      g.quad(
        f.at(s, y(i / n), -w / 2),
        f.at(e, y((i + 1) / n), -w / 2),
        f.at(e, y((i + 1) / n), w / 2),
        f.at(s, y(i / n), w / 2),
        c
      )
    }
  }
  const strips = g.pos.length / 3
  line([7.75, 1.2], [7.75, 24], 0.92, 0xd2cec4, 0.064)
  skin(g, strips)
  line([7.28, 1.2], [7.28, 24], 0.02, seam, 0.068)
  line([8.22, 1.2], [8.22, 24], 0.02, seam, 0.068)
  const cover = (u: number, v: number, r: number, c: number) => {
    g.cyl(c, ...at(u, v, walkLevel(u, v) + 0.066), r, 0.02, 0, 0, 16)
  }
  cover(6.4, 8.9, 0.42, 0x6d6a63)
  cover(6.4, 8.9, 0.34, 0x56544f)
  g.box(0xdadbd8, ...at(6.1, 14.1, walkLevel(6.1, 14.1) + 0.07), 1.35, 0.014, 0.72, angle)
  g.box(0x54524c, ...at(4.7, -4.4, walkLevel(4.7, -4.4) + 0.064), 0.66, 0.012, 0.66, angle)
}
let walkLevel = (_u: number, _v: number) => steps.low

function edgeBlocks(g: Batch, near: boolean) {
  const rnd = random(2117)
  for (let i = 1; i < edging.length; i++) {
    const f = wall(g, p(...edging[i - 1]), p(...edging[i]), 0)
    const v = (edging[i - 1][1] + edging[i][1]) / 2
    const top = edgingTop(v),
      low = 29.02
    if (!near) {
      f.box(0xa3937c, f.m, (top + low) / 2, 0, f.length + 0.1, top - low, 0.28)
      continue
    }
    const n = Math.max(1, Math.round(f.length / 0.42)),
      course = 0.2
    for (let k = 0; k < 3; k++) {
      const y = top - course * (k + 0.5)
      for (let j = 0; j < n; j++) {
        const c = [0xa99a83, 0x9d8d77, 0xb3a48d, 0xa1937e][Math.floor(rnd() * 4)]
        const t = ((j + 0.5 + (k % 2 ? 0.28 : 0)) * f.length) / n
        f.box(c, t, y, 0.03 * k + rnd() * 0.02, f.length / n - 0.016, course - 0.014, 0.28, 0, 0)
      }
    }
  }
}

function plants(g: Batch) {
  const rnd = random(90417)
  // Strap-leaved clumps. Each blade is two bent quads, dark at the root.
  const clump = (u: number, v: number, r: number, base: number) => {
    const y = bed(u, v) + base,
      n = 13 + Math.floor(rnd() * 5),
      turn = rnd() * 6
    for (let i = 0; i < n; i++) {
      const a = turn + i * 2.4 + rnd() * 0.5,
        lean = r * (0.45 + 0.55 * rnd()),
        h = r * (0.72 + 0.5 * rnd()),
        w = 0.016 + 0.014 * rnd()
      const c = Math.cos(a),
        s = Math.sin(a)
      const q = (d: number, k: number, up: number): V =>
        at(u + d * c - k * w * s, v + d * s + k * w * c, y + up)
      const tone = [0x4d6232, 0x3f5530, 0x5d7338, 0x38492b][i % 4]
      g.quad(
        q(0.03, -1, 0),
        q(0.03, 1, 0),
        q(lean * 0.52, 1.5, h),
        q(lean * 0.52, -1.5, h),
        tone,
        1,
        1,
        0.62
      )
      g.quad(
        q(lean * 0.52, -1.5, h),
        q(lean * 0.52, 1.5, h),
        q(lean, 0.25, h * 0.62),
        q(lean, -0.25, h * 0.62),
        tone
      )
    }
  }
  // Rows up the bank as they were set out, each a little off its mark.
  for (let row = 0; row < 9; row++)
    for (let k = 0; k < 13; k++) {
      const v = -13.6 + k * 1.32 + (row % 2) * 0.66 + (rnd() - 0.5) * 0.5,
        u = 9.1 + row * 1.42 + (rnd() - 0.5) * 0.55
      const skip = rnd() < 0.24
      const line = v < -10 ? 9 : (edgingAt(v) ?? 9) + 0.5
      if (
        skip ||
        u < line ||
        u > 20.8 ||
        (v > -3.8 && u + v > northLip - 0.5) ||
        (v > 0.6 && u - v < southLip + 0.7)
      )
        continue
      if (floodlights.some(([a, b]) => Math.hypot(u - a, v - b) < 0.8)) continue
      if (Math.hypot(u - 10.96, v + 6.6) < 0.7) continue
      clump(u, v, 0.3 + 0.012 * row * row * 0.3 + 0.2 * rnd(), 0.07)
    }
  for (let k = 0; k < 26; k++) {
    const v = 13.9 + rnd() * 6.4,
      u = 27.9 - v + rnd() * 9
    if (u > 22.8 || u < 9.9 + 0.58 * (v - 16.4)) continue
    clump(u, v, 0.28 + 0.2 * rnd(), 0.07)
  }
  // A sago palm by the head of the bank.
  const [su, sv] = [19.7, -5.2],
    sy = bed(su, sv)
  g.cyl(0x55432f, ...at(su, sv, sy + 0.32), 0.17, 0.66, 0, 0, 8)
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4,
      up = 0.5 + 0.55 * ((i * 7) % 26) * 0.038
    const q = (d: number, k: number, h: number): V =>
      at(su + d * Math.cos(a) - k * Math.sin(a), sv + d * Math.sin(a) + k * Math.cos(a), sy + 0.6 + h)
    g.quad(
      q(0.05, -0.03, 0),
      q(0.05, 0.03, 0),
      q(0.5, 0.13, up * 0.72),
      q(0.5, -0.13, up * 0.72),
      0x3d5a2c
    )
    g.quad(
      q(0.5, -0.13, up * 0.72),
      q(0.5, 0.13, up * 0.72),
      q(1.02, 0.03, up * 0.45),
      q(1.02, -0.03, up * 0.45),
      0x4e6d35
    )
  }
  // Fallen leaves gather against the edging and in the corners of the steps.
  for (let k = 0; k < 130; k++) {
    const v = -9 + rnd() * 9.6
    const u = (edgingAt(v) ?? 8) - 0.18 - rnd() * rnd() * 0.9,
      a = rnd() * 6
    const y = walkLevel(u, v) + 0.072,
      r = 0.035 + 0.035 * rnd()
    const q = (e: number): V => at(u + r * Math.cos(a + e), v + r * Math.sin(a + e), y)
    g.quad(q(0), q(1.3), q(3.1), q(4.4), [0x6d4526, 0x7d5730, 0x5a3c22][k % 3])
  }
}
/** A sheared shrub: a dark body with leaves standing off every face. */
function sheared(
  g: Batch,
  u: number,
  v: number,
  y: number,
  w: number,
  d: number,
  h: number,
  tones: number[],
  n: number,
  seed: number
) {
  const rnd = random(seed)
  g.box(tones[0], ...at(u, v, y + h * 0.52), w * 0.86, h * 0.86, d * 0.86, angle)
  for (let i = 0; i < n; i++) {
    const side = i % 5
    const a = (rnd() - 0.5) * w,
      b = (rnd() - 0.5) * d,
      c = 0.06 + rnd() * (h - 0.06)
    const o = [side === 0 ? w / 2 : side === 1 ? -w / 2 : a, side === 2 ? d / 2 : side === 3 ? -d / 2 : b]
    const top = side === 4 ? h : c,
      r = 0.045 + 0.05 * rnd(),
      t = rnd() * 6
    const q = (e: number, k: number): V =>
      at(
        u + o[0] * 0.94 + r * Math.cos(t + e),
        v + o[1] * 0.94 + r * Math.sin(t + e * 0.7),
        y + top + r * k
      )
    g.quad(
      q(0, -0.6),
      q(1.6, 0.5),
      q(3.1, 0.7),
      q(4.7, -0.5),
      tones[1 + Math.floor(rnd() * (tones.length - 1))]
    )
  }
}

function floodlight(g: Batch, light: Batch, u: number, v: number, near: boolean, turn: number) {
  const y = bed(u, v),
    k = g.pos.length / 3
  g.box(0xa09a8c, ...at(u, v, y + 0.16), 0.88, 0.46, 0.58, angle)
  skin(g, k)
  if (!near) return
  const lean = 0.12,
    c = Math.cos(turn),
    s = Math.sin(turn)
  const o = (d: number, h: number): V => at(u + d * c, v + d * s, y + h)
  g.box(iron, ...at(u, v, y + 0.4), 0.26, 0.03, 0.26, angle)
  tube(g, o(0, 0.38), o(-lean, 0.98), 0.055, iron, 8)
  // A drum on a yoke, with its flat visor tipped up the wall.
  const side = (d: number, k2: number, h: number): V => at(u + d * c - k2 * s, v + d * s + k2 * c, y + h)
  tube(g, side(-lean, -0.17, 1.12), side(-lean, 0.17, 1.12), 0.17, 0x1d2022, 10)
  for (const e of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const w = (j: number) =>
        side(
          -lean + 0.17 * Math.cos((j * Math.PI) / 5),
          e * 0.17,
          1.12 + 0.17 * Math.sin((j * Math.PI) / 5)
        )
      g.quad(w(i), w(i + 1), w(9 - i), w(10 - i), 0x25292b)
    }
  light.quad(
    side(0.09, -0.12, 1.04),
    side(0.09, 0.12, 1.04),
    side(0.05, 0.12, 1.16),
    side(0.05, -0.12, 1.16),
    0xffe9c4
  )
  g.quad(
    side(-0.16, -0.23, 1.32),
    side(-0.16, 0.23, 1.32),
    side(0.24, 0.23, 1.12),
    side(0.24, -0.23, 1.12),
    0x2a2e30
  )
}

/** The jail's upper floors stand out over a planted strip and dark glass. */
function overhang(g: Batch, light: Batch, near: boolean) {
  for (const [i, { v0, v1 }] of bays.entries()) {
    const { back, front, soffit } = bay
    const m = (v0 + v1) / 2,
      l = v1 - v0
    g.quad(
      at(back, v0, soffit),
      at(front, v0, soffit),
      at(front, v1, soffit),
      at(back, v1, soffit),
      0xd3cfc4
    )
    const first = g.pos.length / 3
    // Square white columns take the corners down to the walk.
    for (const v of [v0 + 0.72, v1 - 0.72])
      g.box(white, ...at(front - 0.68, v, (soffit + 29) / 2), 1.32, soffit - 29, 1.36, angle)
    const { v0: a, v1: b } = beds[i]
    const M = (a + b) / 2,
      L = b - a
    // Low wall, open under its foot, and the kerb of the bed before it.
    g.box(white, ...at(lowWall - 0.02, M, 30.47), 0.26, 0.62, L, angle)
    g.box(0x8c877c, ...at(lowWall - 0.2, M, 29.98), 0.12, 0.42, L, angle)
    for (let v = a + 0.3; v < b; v += 4.9)
      g.box(white, ...at(lowWall - 0.12, v, 30.0), 0.3, 0.42, 0.42, angle)
    g.box(white, ...at(bedCurb - 0.14, M, 29.47), 0.28, 0.9, L, angle)
    for (const v of [a + 0.13, b - 0.13])
      g.box(white, ...at((bedCurb + lowWall) / 2, v, 29.47), bedCurb - lowWall, 0.88, 0.26, angle)
    skin(g, first)
    const k = g.pos.length / 3
    g.quad(
      at(lowWall, a, bedTop),
      at(bedCurb - 0.2, a, bedTop),
      at(bedCurb - 0.2, b, bedTop),
      at(lowWall, b, bedTop),
      0xb79f7c
    )
    g.quad(at(back, v0, 29.3), at(lowWall, v0, 29.3), at(lowWall, v1, 29.3), at(back, v1, 29.3), 0x6d675c)
    skin(g, k, 22000)
    // Near-black glazing in five courses, one of them a paler spandrel.
    const f = wall(g, p(back, v1), p(back, v0), 0)
    f.plate(0x14181a, l / 2, 31.9, 0.12, l - 0.2, 4.8)
    f.plate(0x474d50, l / 2, 32.55, 0.13, l - 0.2, 0.86)
    if (near) {
      for (const h of [30.24, 31.18, 32.11, 32.99, 33.7])
        f.box(0x4b443a, l / 2, h, 0.15, l - 0.2, 0.06, 0.07)
      const n = Math.round(l / 2.2)
      for (let j = 0; j <= n; j++) f.box(0x4b443a, 0.1 + ((l - 0.2) * j) / n, 31.9, 0.15, 0.06, 4.8, 0.07)
      // Fine joints across the soffit and recessed fittings along it.
      for (let v = v0 + 2.4; v < v1 - 1; v += 2.4)
        g.box(0x9b978d, ...at(0.2, v, soffit - 0.004), 3.6, 0.012, 0.03, angle)
      for (const v of [m - 3.6, m, m + 3.6])
        light.box(0xffe9c4, ...at(1.1, v, soffit - 0.012), 0.24, 0.02, 0.24, angle)
    }
    g.quad(at(back, v0, 52.62), at(front, v0, 52.62), at(front, v1, 52.62), at(back, v1, 52.62), 0xa39c8d)
  }
  if (!near) {
    for (const [u, v, y, w, d, h, c] of [
      [2.98, 19.75, bedTop, 1, 1.1, 0.9, 0x6d3040],
      [2.78, 12.35, 29.24, 1.25, 1.1, 1.05, 0x55752c],
      [2.95, 41.3, bedTop, 1.05, 4.75, 0.6, 0x4d6a2b],
    ])
      g.box(c, ...at(u, v, y + h / 2), w, h, d, angle)
    return
  }
  // The lamp post and red-leaved shrub in the north bed, and its end hedge.
  const [lu, lv] = [3.02, 18.2]
  g.box(0x8d8a82, ...at(lu, lv, bedTop + 0.02), 0.8, 0.06, 0.8, angle)
  g.cyl(iron, ...at(lu, lv, bedTop + 0.12), 0.17, 0.2, 0, 0, 10)
  g.cyl(iron, ...at(lu, lv, bedTop + 2.1), 0.065, 4.1, 0, 0, 10)
  g.cyl(iron, ...at(lu, lv, bedTop + 4.2), 0.22, 0.08, 0, 0, 12)
  light.cyl(0xffe6b7, ...at(lu, lv, bedTop + 4.42), 0.14, 0.38, 0, 0, 10)
  g.cyl(iron, ...at(lu, lv, bedTop + 4.64), 0.25, 0.07, 0, 0, 12)
  sheared(
    g,
    2.98,
    19.75,
    bedTop,
    1.05,
    1.15,
    0.95,
    [0x3b2226, 0x7a2f45, 0x8d3f50, 0x5e2634, 0x9a5a4a, 0x55602f],
    430,
    4031
  )
  sheared(
    g,
    2.78,
    12.35,
    29.24,
    1.3,
    1.15,
    1.08,
    [0x2c3d1c, 0x5f8130, 0x76973c, 0x4b6b27, 0x86a648],
    430,
    877
  )
  sheared(g, 2.95, 41.3, bedTop, 1.1, 4.8, 0.62, [0x28381c, 0x4f6f2b, 0x668538, 0x3f5b26], 520, 91)
}

function furnish(g: Batch, near: boolean) {
  const first = g.pos.length / 3
  const { u, v, w, d } = monument,
    y = walkLevel(u, v)
  g.box(iron, ...at(u, v, y + 0.13), w - 0.1, 0.3, d - 0.08, angle)
  g.box(0xd9d8d2, ...at(u, v, y + 0.76), w, 0.98, d, angle)
  skin(g, first)
  if (near)
    for (const f of [
      wall(g, p(u + w / 2, v - d / 2), p(u - w / 2, v - d / 2), 0),
      wall(g, p(u - w / 2, v + d / 2), p(u + w / 2, v + d / 2), 0),
    ]) {
      title(f, 'BLACKWELL', f.m, y + 0.98, 0.15, 0.012, 0x6d7473)
      title(f, 'THURMAN', f.m, y + 0.68, 0.15, 0.012, 0x6d7473)
    }
  for (const [a, b] of barriers) {
    const f = wall(g, p(...a), p(...b), 0),
      n = Math.round(f.length / 1.35)
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) * f.length) / n,
        s = f.length / n - 0.06
      const [x, , z] = f.at(t, 0, 0),
        h = lay(x, z)
      const c = i % 2 ? 0xd4602c : 0xdb6b33
      f.box(c, t, h + 0.22, 0, s, 0.44, 0.52)
      f.box(c, t, h + 0.62, 0, s, 0.44, 0.24)
      if (!near) continue
      f.box(0xb24e22, t, h + 0.86, 0, s * 0.92, 0.08, 0.17)
      for (const e of [-1, 1]) {
        f.box(0xb24e22, t + e * s * 0.25, h + 0.13, 0.262, 0.24, 0.13, 0.02)
        f.box(0xe9e4d8, t, h + 0.62, e * 0.123, s * 0.7, 0.12, 0.01)
      }
    }
  }
  const planter = (u: number, v: number, w: number, d: number, y: number, h: number, rim: number) => {
    const k = g.pos.length / 3
    for (const s of [-1, 1]) {
      g.box(pale, ...at(u + (s * (w - rim)) / 2, v, y + h / 2 - 0.2), rim, h + 0.4, d, angle)
      g.box(pale, ...at(u, v + (s * (d - rim)) / 2, y + h / 2 - 0.2), w - 2 * rim, h + 0.4, rim, angle)
    }
    skin(g, k)
    const s = g.pos.length / 3
    g.box(mulch, ...at(u, v, y + h * 0.4), w - rim * 1.5, h * 0.8, d - rim * 1.5, angle)
    skin(g, s, 22000)
  }
  planter(tub.u, tub.v, tub.w, tub.d, lay(...p(tub.u, tub.v)), tub.h, 0.3)
  const c = courtBed
  planter((c.u0 + c.u1) / 2, (c.v0 + c.v1) / 2, c.u1 - c.u0, c.v1 - c.v0, bed(31.2, 0), 0.24, 0.16)
}
let lay: Grade = () => steps.low

/** Woodmansee Plaza between Tenth and Eleventh, except the memorial's south end. */
export function justiceCourt(g: Batch, light: Batch, grade: Grade, near: boolean) {
  lay = grade
  walkLevel = (u, v) => grade(...p(u, v))
  ground(g, near)
  terrace(g, near)
  flights(g, near)
  pylonBody(g, near)
  edgeBlocks(g, near)
  for (const [i, [u, v]] of floodlights.entries()) floodlight(g, light, u, v, near, i ? 2.4 : 1.2)
  overhang(g, light, near)
  furnish(g, near)
  const rail = ([a, b]: Point[], n: number) => {
    for (let i = 0; i < n; i++) {
      const q = (t: number): V => {
        const u = a[0] + (b[0] - a[0]) * t,
          v = a[1] + (b[1] - a[1]) * t
        return at(u, v, walkLevel(u + 0.1, v) + 0.05)
      }
      handrail(g, q(i / n), q((i + 1) / n), near, 0.86, true)
    }
  }
  rail(bankRail, 4)
  rail(pathRail, 6)
  if (near) plants(g)
}
/** Leafy shrubs in the terrace planters and the bed before the courthouse. */
export function courtShrubs(planting: Planting) {
  for (const ring of boxes) {
    const u = (ring[0][0] + ring[2][0]) / 2,
      v = (ring[0][1] + ring[2][1]) / 2
    const du = (ring[1][0] - ring[0][0]) / 4,
      dv = (ring[1][1] - ring[0][1]) / 4
    for (const s of [-1, 0, 1]) planting.shrub(at(u + s * du, v + s * dv, 34.28), 0.42, 0.55)
  }
  for (let v = courtBed.v0 + 0.5; v < courtBed.v1; v += 0.95)
    for (const u of [30.7, 31.8]) planting.shrub(at(u, v, bed(u, v) + 0.2), 0.5, 0.42)
  for (const [a, b] of [
    [-1.1, -0.8],
    [0.9, 0.75],
    [1.1, -0.7],
    [-0.9, 0.8],
  ])
    planting.shrub(at(tub.u + a, tub.v + b, 30.4), 0.5, 0.45)
}
