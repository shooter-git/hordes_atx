import type { Batch, V } from './mesh'
import type { Ground } from './lavacaDetails'
import type { Point } from './world'
import type { Model } from './uptownModels'
import { siteFrame } from './siteFrame'
import { pairs, pressBox, sports, standPlan } from './sportsPlan'
import type { Stage } from './uptownKit'

// The stands of House Park and Myers Stadium: rows of aluminium benches on
// concrete terraces, open underneath where people walk behind them. Their
// rake is the 2017 flight's; src/data/sports.json has them as solid levels.
type Look = { fascia: number; frame: number; seat: number; tread: number; tall: number; open: boolean; aisle: number; bay: number; box?: number[]; store?: number }
const cream = 0xcdb58d,
  brick = 0x93493a,
  pale = 0xb3ada0,
  steel = 0x8f9493
const looks: Record<string, Look> = {
  'now-1301': { fascia: brick, frame: cream, seat: 0xb9b4a6, tread: 0x9b9484, tall: 1.7, open: true, aisle: 10.4, bay: 4.55, box: pressBox, store: 0xa8946a },
  'now-1302': { fascia: brick, frame: cream, seat: 0xb9b4a6, tread: 0x9b9484, tall: 1.7, open: true, aisle: 10.4, bay: 4.55, store: 0xa8946a },
  'now-1303': { fascia: 0xa5a39b, frame: steel, seat: 0xb4b8b8, tread: 0x9d9a92, tall: 1.2, open: true, aisle: 11.6, bay: 7.2 },
  'now-1304': { fascia: pale, frame: pale, seat: 0xb4b8b8, tread: 0x9d9a92, tall: 0.6, open: false, aisle: 12.3, bay: 6 },
}

function stand(s: Stage, look: Look) {
  const { g, near, ground } = s,
    { x, z, turn, half, deep, low, top, high, rows, bend, lo, hi, rise } = standPlan(s.b.id),
    f = siteFrame([x, z], turn)
  const at = (u: number, v: number, y: number): V => {
    const [a, b] = f.point(u, v)
    return [a, y, b]
  }
  const n = near ? rows : 7,
    step = top / n
  const stairs: number[] = []
  for (let u = look.aisle / 2; u < half - 2; u += look.aisle) stairs.push(-u, u)
  stairs.sort((a, b) => a - b)
  for (let k = 0; k < n; k++) {
    const v = k * step,
      V = k === n - 1 ? deep : v + step,
      y = rise(v + step),
      Y = k ? rise(v) : low - 0.2,
      [a, b] = [lo(V), hi(V)]
    g.quad(at(lo(v), v, Y), at(hi(v), v, Y), at(hi(v), v, y), at(lo(v), v, y), look.tread, 1, 1, 0.8)
    g.quad(at(lo(v), v, y), at(hi(v), v, y), at(b, V, y), at(a, V, y), near ? look.tread : k % 2 ? look.seat : 0xa8a59b)
    if (!near) continue
    const c = v + 0.36,
      h = y + 0.4,
      ends = [lo(c), ...stairs.filter((u) => u > lo(c) + 1 && u < hi(c) - 1), hi(c)]
    for (let i = 1; i < ends.length; i++) {
      const [p, q] = [ends[i - 1] + 0.6, ends[i] - 0.6]
      g.quad(at(p, c, h), at(q, c, h), at(q, c + 0.29, h), at(p, c + 0.29, h), look.seat)
      g.quad(at(p, c, h - 0.07), at(q, c, h - 0.07), at(q, c, h), at(p, c, h), look.seat, 1, 1, 0.72)
    }
  }
  const base = (u: number, v: number) => ground(...f.point(u, v)) - 0.3
  // Front wall with its rail.
  const wall = (u: number, v: number, U: number, V: number, y0: number, y1: number, Y0: number, Y1: number, c: number, ao = 1) =>
    g.quad(at(u, v, y0), at(U, V, Y0), at(U, V, Y1), at(u, v, y1), c, 1, 1, ao)
  wall(lo(0), 0, hi(0), 0, Math.min(base(lo(0), 0), low - 0.3), low, Math.min(base(hi(0), 0), low - 0.3), low, look.frame)
  const rail = (u: number, v: number, U: number, V: number, y: number, Y: number, c: number) => {
    const l = Math.hypot(U - u, V - v),
      m = Math.max(1, Math.round(l / 2.4))
    for (const h of [0.52, 1.02]) wall(u, v, U, V, y + h, y + h + 0.05, Y + h, Y + h + 0.05, c)
    for (let i = 0; i <= m; i++) {
      const t = i / m
      g.box(c, ...at(u + (U - u) * t, v + (V - v) * t, y + (Y - y) * t + 0.52), 0.05, 1.04, 0.05, -turn)
    }
  }
  // The back: a fascia under the last row, on columns or on a wall.
  const [a, b] = [lo(deep), hi(deep)],
    crown = high + 0.35
  g.quad(at(a, deep, high - look.tall), at(b, deep, high - look.tall), at(b, deep, crown), at(a, deep, crown), look.fascia)
  g.quad(at(a, deep, crown), at(b, deep, crown), at(b, deep + 0.12, crown + 0.12), at(a, deep + 0.12, crown + 0.12), look.frame)
  g.quad(at(a, deep - 0.25, crown), at(b, deep - 0.25, crown), at(b, deep, crown), at(a, deep, crown), look.frame)
  g.quad(at(a, deep - 0.25, high), at(b, deep - 0.25, high), at(b, deep - 0.25, crown), at(a, deep - 0.25, crown), look.frame, 1, 1, 0.85)
  const slab = (v: number) => rise(v) - 0.35
  const ends: ((v: number) => number)[] = [lo, hi]
  if (!look.open) {
    g.quad(at(a, deep, base(a, deep)), at(b, deep, base(b, deep)), at(b, deep, high), at(a, deep, high), look.frame)
    for (const e of ends) wall(e(0), 0, e(deep), deep, base(e(0), 0), low, base(e(deep), deep), high, look.frame, 0.92)
  } else {
    // Shade beneath, raking beams and their columns.
    const dark = 0x57503f
    g.quad(at(lo(1.5), 1.5, slab(1.5)), at(hi(1.5), 1.5, slab(1.5)), at(hi(deep), deep, slab(deep)), at(lo(deep), deep, slab(deep)), dark)
    // A closed store runs along the low side, where nobody could stand.
    const v = top * 0.36
    g.quad(at(lo(v), v, base(lo(v), v)), at(hi(v), v, base(hi(v), v)), at(hi(v), v, slab(v)), at(lo(v), v, slab(v)), look.store ?? look.frame, 1, 1, 0.75)
    for (const e of ends) {
      wall(e(0), 0, e(v), v, base(e(0), 0), low, base(e(v), v), rise(v), look.frame, 0.92)
      wall(e(v), v, e(deep), deep, rise(v) - 1.1, rise(v) + 0.1, high - 1.1, high + 0.1, look.fascia)
    }
    const bays = Math.round((b - a) / look.bay),
      m = near ? bays : Math.round(bays / 2)
    for (let i = 0; i <= m; i++) {
      const u = a + 0.3 + ((b - a - 0.6) * i) / m,
        y = base(u, deep - 0.4)
      g.box(look.frame, ...at(u, deep - 0.35, (y + high - 0.6) / 2), 0.42, high - 0.6 - y, 0.7, -turn)
      if (!near) continue
      for (const d of [-0.17, 0.17]) wall(u + d, v, u + d, deep - 0.5, slab(v) - 0.55, slab(v), slab(deep) - 0.6, slab(deep), look.frame, 0.8)
      g.quad(at(u - 0.17, v, slab(v) - 0.55), at(u + 0.17, v, slab(v) - 0.55), at(u + 0.17, deep - 0.5, slab(deep) - 0.6), at(u - 0.17, deep - 0.5, slab(deep) - 0.6), look.frame, 1, 1, 0.7)
      const c = (v + deep) / 2,
        Y = base(u, c)
      g.box(look.frame, ...at(u, c, (Y + slab(c) - 0.5) / 2), 0.34, slab(c) - 0.5 - Y, 0.4, -turn)
    }
  }
  if (near) {
    rail(lo(0) + 0.1, 0.06, hi(0) - 0.1, 0.06, low, low, steel)
    rail(a + 0.1, deep - 0.12, b - 0.1, deep - 0.12, crown, crown, look.box ? brick : steel)
    for (const e of ends) rail(e(0), 0.1, e(bend || deep - 0.3), bend || deep - 0.3, low, rise(bend || deep), steel)
  }
  if (look.box) {
    // The press box over the middle of the street side.
    const [u, U, v, V, y] = look.box,
      mid = (u + U) / 2
    const face = (p: V, q: V, c: number, lowest: number, tallest: number) => g.quad([p[0], lowest, p[2]], [q[0], lowest, q[2]], [q[0], tallest, q[2]], [p[0], tallest, p[2]], c)
    const [p, q, r, t] = [at(u, v, 0), at(U, v, 0), at(U, V + 0.4, 0), at(u, V + 0.4, 0)],
      under = rise(v) - 0.4
    face(p, q, cream, under, y - 0.3)
    face(q, r, cream, under, y - 0.3)
    face(r, t, cream, high - 1, y - 0.3)
    face(t, p, cream, under, y - 0.3)
    g.box(brick, ...at(mid, (v + V) / 2 + 0.2, y - 0.15), U - u + 0.9, 0.3, V - v + 1.3, -turn)
    // Windows along the field.
    const wide = (U - u) / 7
    for (let i = 0; i < 7; i++)
      g.quad(at(u + wide * i + 0.15, v - 0.03, y - 2.1), at(u + wide * (i + 1) - 0.15, v - 0.03, y - 2.1), at(u + wide * (i + 1) - 0.15, v - 0.03, y - 0.9), at(u + wide * i + 0.15, v - 0.03, y - 0.9), 0x2c373b)
    if (near) for (const [c, d, C, D] of [[u, v, U, v], [U, v, U, V], [U, V, u, V], [u, V, u, v]]) rail(c, d, C, D, y, y, brick)
  }
}

/**
 * The lower east stand of Myers Stadium, which lies on its slope: one walks up
 * it on the ground, over steps of concrete between low benches.
 */
export function bank(g: Batch, ground: Ground, near: boolean) {
  const [rows, ...q] = sports.bank,
    p = pairs(q),
    m = p.length / 2,
    n = near ? rows : 6
  // Along the edges in pieces of six metres, with an aisle at every other cut.
  const cuts: [number, number][] = []
  for (let i = 1; i < m; i++) {
    const k = Math.max(1, Math.round(Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) / 6))
    for (let j = 0; j < k; j++) cuts.push([i - 1, j / k])
  }
  cuts.push([m - 2, 1])
  const at = ([i, t]: [number, number], s: number): Point => {
    const e = (k: number): Point => [p[i + k][0] + (p[i + k + 1][0] - p[i + k][0]) * t, p[i + k][1] + (p[i + k + 1][1] - p[i + k][1]) * t],
      [a, b] = [e(0), e(m)]
    return [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s]
  }
  const up = near ? 0.03 : 0.2
  for (let c = 1; c < cuts.length; c++) {
    let last: [number, number] | undefined
    for (let k = 0; k < n; k++) {
      const [s, S] = [k / n, (k + 1) / n],
        [a, b, B, A] = [at(cuts[c - 1], s), at(cuts[c], s), at(cuts[c], S), at(cuts[c - 1], S)],
        // Each tread a little below its back edge, so that nobody sinks in.
        t = near ? 0.8 : 1,
        y = ground(a[0] + (A[0] - a[0]) * t, a[1] + (A[1] - a[1]) * t) + up,
        Y = ground(b[0] + (B[0] - b[0]) * t, b[1] + (B[1] - b[1]) * t) + up,
        [h, H] = last ?? [ground(...a) - 0.1, ground(...b) - 0.1]
      last = [y, Y]
      g.quad([a[0], h, a[1]], [b[0], H, b[1]], [b[0], Y, b[1]], [a[0], y, a[1]], 0x9d9a92, 1, 1, 0.8)
      g.quad([a[0], y, a[1]], [b[0], Y, b[1]], [B[0], Y, B[1]], [A[0], y, A[1]], near ? 0x9d9a92 : k % 2 ? 0xb4b8b8 : 0xa8a59b)
      if (!near) continue
      const seat = (w: number, d: number, e: number): V => {
        const u = c % 2 ? w : 1 - w,
          v = u === 0 ? (c % 2 ? 0.1 : 0) : u === 1 ? (c % 2 ? 1 : 0.9) : u,
          f = [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v],
          r = [A[0] + (B[0] - A[0]) * v, A[1] + (B[1] - A[1]) * v]
        return [f[0] + (r[0] - f[0]) * d, y + (Y - y) * v + e, f[1] + (r[1] - f[1]) * d]
      }
      g.quad(seat(0, 0.5, 0.26), seat(1, 0.5, 0.26), seat(1, 0.86, 0.26), seat(0, 0.86, 0.26), 0xb4b8b8)
      g.quad(seat(0, 0.5, 0.18), seat(1, 0.5, 0.18), seat(1, 0.5, 0.26), seat(0, 0.5, 0.26), 0xb4b8b8, 1, 1, 0.72)
    }
  }
}

export const terraces: Record<string, Model> = Object.fromEntries(
  Object.entries(looks).map(([id, look]) => [id, { exterior: (s: Stage) => stand(s, look) }])
)
