import type { Batch, V } from './mesh'
import type { Road, World, Point } from './world'
import {
  firstAt,
  firstEnd,
  firstLocal,
  firstRoadHalf,
  firstRoadY,
  firstStart,
  isFirst,
} from './firstPlan'
import { firstDeck, forkEdge } from './firstGrade'

type Ground = (x: number, z: number) => number
type Cross = (d: number, raise: number) => V
const white = 0xe4e1d5,
  yellow = 0xe0b344
const southStart: Point = [-822.8, 1467.2]
const same = (a: Point, b: Point) => a[0] === b[0] && a[1] === b[1]
function southCut(r: Road): Point {
  const [x, z] = r.p[1]
  return [southStart[0] + (x - southStart[0]) * 0.35, southStart[1] + (z - southStart[1]) * 0.35]
}

// Keep the source network for simulation. Replace only the overlapping
// display lines. The fork and the south taper now meet the surveyed deck.
export function firstDisplay(world: World): World {
  if (!world.roads.some(isFirst)) return world
  const roads = world.roads.map((r) => {
    if (r.name === 'S 1ST ST' && same(r.p[0], southStart))
      return { ...r, p: [southCut(r), ...r.p.slice(1)] }
    if ((r.name === 'GUADALUPE ST' || r.name === 'LAVACA ST') && same(r.p[0], [-741.8, 1226.5]))
      return { ...r, p: r.p.slice(5) }
    return r
  })
  const sidewalks = world.sidewalks?.flatMap((r) => {
    if (r.p.some((p) => same(p, [-754, 1219.8]))) return []
    if (r.p.some((p) => same(p, [-728.3, 1229.4]))) return [{ ...r, p: r.p.slice(0, 3) }]
    return [r]
  })
  const trees = world.trees?.filter(([x, z]) => firstDeck(x, z) === undefined)
  return { ...world, roads, sidewalks, trees }
}

function strip(b: Batch, from: Cross, to: Cross, l: number, r: number, c = 0xededef, raise = 0) {
  const i = b.pos.length / 3
  for (const [x, y, z] of [from(l, raise), to(l, raise), to(r, raise), from(r, raise)])
    b.vertex(x, y, z, c, x / 6, z / 6)
  b.idx.push(i, i + 1, i + 2, i, i + 2, i + 3)
}

function section(s: number): Cross {
  const p = firstAt(s)
  return (d, h) => {
    const u = (d * firstRoadHalf(s)) / 11.5
    return [p.x + p.dz * u, firstRoadY(s, u) + h, p.z - p.dx * u]
  }
}
function paint(b: Batch, from: Cross, to: Cross, dash: boolean) {
  for (const sign of [-1, 1]) {
    const c = 0.12 * sign
    strip(b, from, to, c - 0.055, c + 0.055, yellow, 0.02)
    if (dash)
      for (const d of [3.1 * sign, 6.15 * sign]) strip(b, from, to, d - 0.062, d + 0.062, white, 0.02)
  }
}

// Interpolate cross sections between the fork and the first unaltered
// City segment. The end cut is perpendicular to that segment. A curved
// centerline keeps the two halves tangent to the bridge at the split.
function approach(paving: Batch, lines: Batch, r: Road, side: number, ground: Ground) {
  const north = side !== 0
  const s = north ? firstStart : firstEnd
  const p = firstAt(s),
    w = north ? 7.4 : firstRoadHalf(firstEnd),
    mid = side * w
  const [[x, z], [X, Z]] = r.p,
    len = Math.hypot(X - x, Z - z)
  const u = (X - x) / len,
    v = (Z - z) / len
  const steps = north ? 38 : 54
  const row = (i: number): Cross => {
    const t = i / steps
    return (l, h) => {
      const off = mid + (l * w) / 11.5
      const a = p.x + p.dz * off,
        b = p.z - p.dx * off
      const d = ((l * r.w) / 23) * (north ? -1 : 1)
      const A = x + v * d,
        B = z - u * d
      const bend = t * (1 - t),
        distance = Math.hypot(A - a, B - b)
      const m = (north ? -1 : 1) * distance * 0.53
      const xx = a * (1 - t) + A * t + bend * (p.dx * m + (a - A) * 0.5)
      const zz = b * (1 - t) + B * t + bend * (p.dz * m + (b - B) * 0.5)
      const q = Math.min(1, t * 5)
      const y = firstRoadY(s, off) * (1 - q) + (ground(xx, zz) + 0.073) * q
      return [xx, y + h, zz]
    }
  }
  for (let i = 0; i < steps; i++) {
    const a = row(i),
      b = row(i + 1),
      from = north ? b : a,
      to = north ? a : b
    for (let k = -4; k < 4; k++) strip(paving, from, to, (k * 11.5) / 4, ((k + 1) * 11.5) / 4)
    if (north) {
      if (i % 11 < 3) for (const d of [-3.6, 3.6]) strip(lines, from, to, d - 0.09, d + 0.09, white, 0.02)
      for (const d of [-11.1, 11.1])
        strip(lines, from, to, d - 0.09, d + 0.09, d * side > 0 ? white : yellow, 0.02)
    } else paint(lines, from, to, i % 11 < 3)
  }
}

function forkWalk(g: Batch, side: number, ground: Ground) {
  const row =
    (s: number): Cross =>
    (d, h) => {
      const p = firstAt(s),
        offset = side * (forkEdge(s, side) + d)
      const x = p.x + p.dz * offset,
        z = p.z - p.dx * offset
      return [x, ground(x, z) + h, z]
    }
  for (let i = 0; i < 24; i++) {
    const s = firstStart - i,
      a = row(s - 1),
      b = row(s)
    const ends = side > 0 ? [a, b] : [b, a]
    const [from, to] = ends
    const y = (s: number) => 8.69 + (firstStart - s) * 0.065
    const w =
      (c: Cross, t: number): Cross =>
      (d, h) => {
        const [x, H, z] = c(d, h)
        return [x, t < -40 ? H : y(t) + h, z]
      }
    const f = w(from, side > 0 ? s - 1 : s),
      t = w(to, side > 0 ? s : s - 1)
    strip(g, f, t, 0.15, 3.52, i % 3 ? 0xb6b1a7 : 0xbab4a9, 0.05)
    for (const d of [0.15, 3.52]) g.quad(f(d, 0.05), t(d, 0.05), t(d, -0.89), f(d, -0.89), 0x847d70)
    g.quad(f(0.15, 0.05), t(0.15, 0.05), to(0, 0.14), from(0, 0.14), 0x9b978c)
    g.quad(from(0, 0.14), to(0, 0.14), to(-0.25, 0.14), from(-0.25, 0.14), 0xc0b9a9)
  }
}

// Ambient shelter under the deck. Trail vertices share a continuous
// falloff, including the segment joins on either side of the river.
export function firstShade(x: number, z: number) {
  const { s, d } = firstLocal(x, z)
  if (s < -19 || s > 220) return 1
  return 1 - 0.53 * Math.min(1, Math.max(0, (firstAt(s).w / 2 + 2 - Math.abs(d)) / 7))
}

// Formwork seams, sheltered upper concrete and a darker splash zone.
// The face is set just in front of the north abutment, within its lip.
function abutment(g: Batch) {
  const p = firstAt(firstStart + 0.515)
  const n = 12,
    w = firstAt(firstStart).w / n
  const at = (d: number, y: number): V => [p.x + p.dz * d, y, p.z - p.dx * d]
  for (let j = 0; j < n; j++) {
    const left = (j - n / 2) * w,
      right = left + w
    const color = [0xb7b1a4, 0xb2ab9e, 0xb6b0a0, 0xb1ac9f][j % 4]
    const fit = (d: number, y: number, k: number) => g.vertex(...at(d, y), color, d * 0.32, y * 0.32, k)
    let prev = 0
    for (const [y, k] of [
      [1, 0.22],
      [2.19, 0.37],
      [2.34, 0.44],
      [2.41, 0.72],
      [3.4, 0.84],
      [5.32, 0.75],
      [7.1, 0.43],
      [8.01, 0.24],
    ]) {
      const i = g.pos.length / 3
      fit(left + 0.012, y, k)
      fit(right - 0.012, y, k)
      if (prev) g.idx.push(i - 2, i - 1, i, i, i - 1, i + 1)
      prev = y
    }
    g.quad(at(left - 0.012, 1), at(left + 0.012, 1), at(left + 0.012, 8), at(left - 0.012, 8), 0x514f49)
  }
}

export function firstSurface(paving: Batch, lines: Batch, w: World, ground: Ground) {
  abutment(lines)
  for (const side of [-1, 1]) forkWalk(lines, side, ground)
  for (let s = firstStart; s < firstEnd; s++) {
    const a = section(s),
      b = section(s + 1)
    strip(paving, a, b, -11.5, 0)
    strip(paving, a, b, 0, 11.5)
    paint(lines, a, b, (s + 24) % 12 < 3)
  }
  for (const r of w.roads) {
    if (r.name === 'LAVACA ST' && same(r.p[0], [-701.8, 1190.5])) approach(paving, lines, r, 1, ground)
    if (r.name === 'GUADALUPE ST' && same(r.p[0], [-755, 1172.6])) approach(paving, lines, r, -1, ground)
    if (r.name === 'S 1ST ST' && same(r.p[1], [-893.1, 1657.7])) approach(paving, lines, r, 0, ground)
  }
}
