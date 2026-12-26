import { CylinderGeometry } from 'three'
import type { Ground } from './lavacaDetails'
import { shade, type Batch, type V } from './mesh'
import { inside } from './stadiumKit'
import { block, dice, face, flight, legend, level, stow, tube, tubes, sleek } from './springsKit'
import type { Face } from './frontage'
import type { Point } from './world'
import {
  at, banks, boards, columns, cone, cranes, deck, drums, eaves, fences, flights, floor, hall, heaps, inSite, lane, layer, machines, names, nets, pads, parapet, pit, pools, posts, rim, rows, sizes, soffit, tall, trusses, way, weights,
  type Crane, type Machine,
} from './worksPlan'

// Draws the dig for the new convention center from the plan that is walked in:
// docs/convention-site.md. `far` is always there, `close` only near by.
const raw = 0x9c958a,
  beam = 0xb3aea3,
  fresh = 0xaeaca5,
  lime = 0x9f9b90,
  slate = 0x86867e,
  tan = 0x9c8068,
  clay = 0x7f604a,
  haul = 0xb0a28d,
  mud = 0x8f7c60,
  steel = 0x666c72,
  rust = 0x7a4a33,
  bars = 0x5b4437,
  pine = 0xc0935a,
  ply = 0xb98538,
  waler = 0x2f4f9c,
  net = 0xd2551f,
  blue = 0x1f3a6e,
  yellow = 0xd9a021,
  dark = 0x2b2f31,
  white = 0xd9d7cf
/** Marks of the city's paint: a rough aggregate, by metres. */
const pebbles = 22000
const lift = (u: number, v: number, y: number): V => {
  const [x, z] = at(u, v)
  return [x, y, z]
}
const square = (u: number, v: number, w: number, d: number): Point[] => [at(u - w / 2, v - d / 2), at(u + w / 2, v - d / 2), at(u + w / 2, v + d / 2), at(u - w / 2, v + d / 2)]
/** A sheet over a grid of the site, coloured and raised place by place. */
export function sheet(g: Batch, us: number[], vs: number[], y: (u: number, v: number) => number, tone: (u: number, v: number) => [number, number], keep: (u: number, v: number) => boolean = () => true) {
  stow(g)
  // From north to south and from west to east: then every face looks up, as its shadow needs.
  us = [...us].sort((a, b) => a - b)
  vs = [...vs].sort((a, b) => a - b)
  const first = g.pos.length / 3
  for (const v of vs)
    for (const u of us) {
      const [x, z] = at(u, v),
        [c, k] = tone(u, v)
      g.vertex(x, y(u, v), z, c, pebbles + x + 300, z, k)
    }
  const n = us.length
  for (let j = 1; j < vs.length; j++)
    for (let i = 1; i < n; i++) {
      if (!keep((us[i - 1] + us[i]) / 2, (vs[j - 1] + vs[j]) / 2)) continue
      const a = first + (j - 1) * n + i - 1
      g.triangle(a, a + n, a + 1)
      g.triangle(a + 1, a + n, a + n + 1)
    }
}
export const steps = (a: number, b: number, by: number) => {
  const n = Math.max(1, Math.round(Math.abs(b - a) / by))
  return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n)
}
/** Soft patches of light and dark, the same for the same place. */
export function mottle(u: number, v: number, size: number) {
  const [p, q] = [u / size, v / size],
    [i, j] = [Math.floor(p), Math.floor(q)],
    f = (t: number) => t * t * (3 - 2 * t),
    [s, t] = [f(p - i), f(q - j)]
  return (dice(i, j) * (1 - s) + dice(i + 1, j) * s) * (1 - t) + (dice(i, j + 1) * (1 - s) + dice(i + 1, j + 1) * s) * t
}
/** Where the trucks go, from one ramp to the other. */
const route: Point[] = [[43, 4], [41, -14], [30, -36], [6, -40], [-30, -38], [-52, -14], [-58, 30], [-70, 52], [-76, 66]]
const off = (u: number, v: number) => {
  let best = Infinity
  for (let i = 1; i < route.length; i++) {
    const [a, b] = route[i - 1],
      [c, d] = [route[i][0] - a, route[i][1] - b],
      t = Math.max(0, Math.min(1, ((u - a) * c + (v - b) * d) / (c * c + d * d)))
    best = Math.min(best, Math.hypot(u - a - c * t, v - b - d * t))
  }
  return best
}

// ---- The ground of the dig ------------------------------------------------------------------------
function ground(g: Batch) {
  const bare = (u: number, v: number): [number, number] => {
    const m = mottle(u, v, 13),
      k = 0.8 + 0.3 * mottle(u + 90, v, 5)
    return off(u, v) < 5.5 ? [haul, 0.9 + 0.16 * m] : m > 0.68 ? [tan, k] : m > 0.44 ? [lime, k] : [slate, k]
  }
  sheet(g, steps(-82, 96, 4), steps(-140, 144, 4), () => floor, bare, (u, v) => [[-2, -2], [2, -2], [2, 2], [-2, 2]].some(([a, b]) => inside(...at(u + a, v + b), pit)))
  // Both ramps, and the banks they lie on.
  const track = (us: readonly number[], vs: number[], y: (v: number) => number) =>
    sheet(g, steps(us[0], us[1], 2.4), vs, (_, v) => y(v), (u, v) => [haul, 0.84 + 0.2 * mottle(u, v, 4)])
  const [v0, v1, v2] = lane.v,
    [y0, y1, y2] = lane.y
  track(lane.u, steps(v0, v1, 5), (v) => y0 + ((y1 - y0) * (v - v0)) / (v1 - v0))
  track(lane.u, steps(v1, v2, 5), (v) => y1 + ((y2 - y1) * (v - v1)) / (v2 - v1))
  track(way.u, steps(way.v[0], way.v[1], 6), (v) => way.y[0] + ((way.y[1] - way.y[0]) * (v - way.v[0])) / (way.v[1] - way.v[0]))
  for (const [a, b, c] of banks) {
    // From the thin end to the high one: gullies where the rain has run down.
    const [n, m] = [30, 6],
      first = g.pos.length / 3
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        const [p, q] = [i / n, j / m],
          gully = j && j < m && i && i < n ? (dice(i, j, a[0]) - 0.5) * 0.36 * p : 0,
          [u, v, y] = [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * p * (1 - q) + (c[k] - a[k]) * p * q),
          [x, , z] = lift(u, v, y)
        g.vertex(x, y + gully, z, q > 0.8 ? tan : mottle(u, v + y * 3, 9) > 0.5 ? clay : tan, pebbles + x + 300, z + y * 0.7, 0.78 + 0.34 * dice(i, a[0]) * (1 - q * 0.6) + 0.1 * q)
      }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const k = first + i * (m + 1) + j
        g.triangle(k, k + m + 1, k + 1)
        g.triangle(k + 1, k + m + 1, k + m + 2)
      }
    stow(g)
  }
  for (const [u, v, r, h] of heaps)
    for (let k = 0; k < 8; k++) {
      const [a, b] = [cone(u, v, r, k), cone(u, v, r, k + 1)],
        m = (p: Point, t: number, y: number): V => lift(u + (p[0] - u) * t, v + (p[1] - v) * t, y)
      rough(g, [m(a, 1, floor), m(b, 1, floor), m(b, 0.45, floor + h * 0.6), m(a, 0.45, floor + h * 0.6)], clay, 0.75 + 0.3 * dice(k, u))
      rough(g, [m(a, 0.45, floor + h * 0.6), m(b, 0.45, floor + h * 0.6), lift(u, v, floor + h)], tan, 0.8 + 0.3 * dice(u, k))
    }
}
/** A piece of bare soil, whichever way its corners run. */
function rough(g: Batch, p: V[], c: number, k: number) {
  stow(g)
  const n = g.pos.length / 3,
    up = (p[1][2] - p[0][2]) * (p[2][0] - p[0][0]) - (p[1][0] - p[0][0]) * (p[2][2] - p[0][2]) > 0
  for (const [x, y, z] of p) g.vertex(x, y, z, c, pebbles + x + 300, z + y * 0.7, k)
  for (let i = 2; i < p.length; i++) g.triangle(n, up ? n + i - 1 : n + i, up ? n + i : n + i - 1)
}

// ---- The wall ----------------------------------------------------------------------------------------
/** One panel of the wall is as wide as the grab that dug it: twenty-two feet. */
const panel = 6.7,
  thick = 0.95
/** Where the wall stops short for a way in, by its stretches: how high it stands there. */
const openings: Record<number, number> = { 3: 10.8, 11: 1.2, 23: deck, 32: 13.45 }
function wall(g: Batch) {
  const n = rim.length,
    // The outward side of each stretch, and corners set out by the wall's own thickness.
    out = rim.map(([u, v], i) => {
      const side = (a: number, b: number): Point => {
        const [p, q] = [rim[(a + n) % n], rim[(b + n) % n]],
          l = Math.hypot(q[0] - p[0], q[1] - p[1])
        return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]
      }
      const [a, b] = [side(i - 1, i), side(i, i + 1)],
        k = thick / Math.max(0.35, 1 + a[0] * b[0] + a[1] * b[1])
      return [u + (a[0] + b[0]) * k, v + (a[1] + b[1]) * k] as Point
    })
  rim.forEach(([u, v, y], i) => {
    const j = (i + 1) % n,
      [U, V, Y] = rim[j],
      l = Math.hypot(U - u, V - v),
      through = openings[i],
      m = Math.max(1, Math.round(l / panel)),
      on = (p: Point, q: Point, t: number): Point => at(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)
    const high = (t: number) => (through === undefined ? y + (Y - y) * t + parapet : through - 0.02)
    for (let k = 0; k < m; k++) {
      const [s, t] = [k / m, (k + 1) / m],
        [a, b] = [on([u, v], [U, V], s), on([u, v], [U, V], t)],
        [A, B] = [on(out[i], out[j], s), on(out[i], out[j], t)],
        [h, H] = [high(s), high(t)],
        shadeOf = 0.86 + 0.2 * dice(i, k)
      upright(g, a, b, floor - 0.3, floor - 0.3, h - 1.5, H - 1.5, raw, shadeOf)
      upright(g, a, b, h - 1.5, H - 1.5, h, H, beam, 1)
      stow(g)
      g.quad([a[0], h, a[1]], [A[0], h, A[1]], [B[0], H, B[1]], [b[0], H, b[1]], beam)
      if (through === undefined) upright(g, B, A, H - parapet - 0.6, h - parapet - 0.6, H, h, beam, 0.94)
    }
    // The ends of the beam on both sides of an opening.
    if (through === undefined)
      for (const [e, o, k] of [[[u, v], out[i], (i + n - 1) % n], [[U, V], out[j], j]] as [Point, Point, number][])
        if ([3, 11, 23, 32].includes(k)) {
          const [a, b] = [at(...e), at(...o)],
            h = k === j ? Y : y
          face(g, a, b, h - 1.4, h + parapet, beam, 'cast')
        }
  })
  // The ramp from Cesar Chavez runs between two walls of its own, and from their
  // ends to the street between two kerbs level with the grass.
  const y = (v: number) => 1.2 + ((v - 56) * 6.55) / 110,
    t = (v: number) => 10.5 - ((v - 56) * 1.3) / 102
  for (const [u, s, k0, k1] of [[lane.u[0], -1, 8.39, 8.1], [lane.u[1], 1, 7.84, 7.7]] as [number, number, number, number][]) {
    // One face looks at the ramp, one at the earth, and the top looks up.
    const piece = (a: number, b: number, lo: Point, hi: Point, back: Point) => {
      const [p, q, P, Q] = [at(u, a), at(u, b), at(u + 0.5 * s, a), at(u + 0.5 * s, b)],
        turn = <T>(m: T, n: T): [T, T] => (s > 0 ? [m, n] : [n, m])
      upright(g, ...turn(p, q), ...turn(lo[0], lo[1]), ...turn(hi[0], hi[1]), raw, 0.95)
      upright(g, ...turn(Q, P), ...turn(back[1], back[0]), ...turn(hi[1], hi[0]), beam, 0.9)
      const [c, d] = turn(q, P),
        [h, l] = turn(hi[1], hi[0])
      g.quad([p[0], hi[0], p[1]], [c[0], h, c[1]], [Q[0], hi[1], Q[1]], [d[0], l, d[1]], beam)
    }
    for (const [a, b] of [[56, 82], [82, 108], [108, 134], [134, 158]]) piece(a, b, [y(a) - 0.4, y(b) - 0.4], [t(a), t(b)], [t(a) - 2, t(b) - 2])
    piece(158, 164.6, [y(158) - 0.4, y(164.6) - 0.4], [k0, k1], [k0 - 1, k1 - 1])
    const ends = [at(u, 158), at(u + 0.5 * s, 158)]
    if (s < 0) ends.reverse()
    upright(g, ends[0], ends[1], y(158) - 0.4, y(158) - 0.4, t(158), t(158), beam, 0.9)
  }
}
/** An upright sheet with sloping ends, of concrete that was cast against earth. */
export function upright(g: Batch, a: Point, b: Point, y0: number, y1: number, h0: number, h1: number, c: number, k: number) {
  stow(g)
  const n = g.pos.length / 3,
    l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    from = 11000 + Math.floor(dice(a[0], a[1]) * 150)
  g.vertex(a[0], y0, a[1], c, from, y0, k * 0.74)
  g.vertex(b[0], y1, b[1], c, from + l, y1, k * 0.74)
  g.vertex(b[0], h1, b[1], c, from + l, h1, k)
  g.vertex(a[0], h0, a[1], c, from, h0, k)
  g.triangle(n, n + 1, n + 2)
  g.triangle(n, n + 2, n + 3)
}
/** Joints between the panels, and the heads of the anchors that hold them, two rows deep. */
function anchors(g: Batch) {
  rim.forEach(([u, v, y], i) => {
    const [U, V, Y] = rim[(i + 1) % rim.length],
      l = Math.hypot(U - u, V - v)
    if (l < 8 || (i > 12 && i < 18) || openings[i] < 2 || openings[i] > 13) return
    const m = Math.max(1, Math.round(l / panel)),
      [p, q] = [(V - v) / l, -(U - u) / l]
    for (let k = 0; k < m; k++) {
      const s = k / m,
        t = (k + 0.5) / m,
        spot = (f: number, d: number): Point => [u + (U - u) * f - p * d, v + (V - v) * f - q * d]
      const [a, b] = [at(...spot(s, 0.02)), at(...spot(s + 0.09 / l, 0.02))]
      upright(g, a, b, floor, floor, y + (Y - y) * s - 0.5, y + (Y - y) * s - 0.5, 0x6d665b, 0.9)
      for (const h of [2.2, 7.4]) {
        const [x, z] = at(...spot(t, 0.12))
        if (h > y - 2.4) continue
        g.box(0x8a8880, x, h, z, 0.5, 0.5, 0.26, Math.atan2(-(U - u), V - v) - 0.312)
        g.cyl(rust, x, h, z, 0.07, 0.6, Math.PI / 2, 0, 5)
      }
    }
  })
}

// ---- Columns and the deck ------------------------------------------------------------------------------
function structure(g: Batch, near: boolean) {
  const [w, e] = hall.u,
    [n, s] = hall.v,
    plate = [at(w, n), at(e, n), at(e, s), at(w, s)]
  if (!near) {
    // Pours of different ages.
    for (const [i, u] of steps(w, e, 14.8).slice(0, -1).entries())
      for (const [j, v] of steps(n, s, 15.8).slice(0, -1).entries()) {
        const [U, V] = [u + (e - w) / 4, v + (s - n) / 5],
          p = [at(u, v), at(U, v), at(U, V), at(u, V)]
        sheet(g, [u, U], [v, V], () => deck, () => [fresh, 0.86 + 0.2 * dice(i, j, 5)])
        level(g, p.reverse(), soffit, 0x86837b, false)
      }
    plate.forEach((a, i) => face(g, a, plate[(i + 1) % 4], soffit, deck, fresh, 'cast'))
    // Beams under the plate, from column to column.
    // Joints between the pours, and lines snapped for the walls to come.
    for (const u of steps(w, e, 14.8).slice(1, -1)) sheet(g, [u - 0.03, u + 0.03], [n, s], () => deck + 0.012, () => [0x6f6c66, 0.8])
    for (const v of steps(n, s, 15.8).slice(1, -1)) sheet(g, [w, e], [v - 0.03, v + 0.03], () => deck + 0.012, () => [0x6f6c66, 0.8])
    for (const u of [-62, -42.5, -23]) block(g, square(u, (n + s) / 2, 1, s - n - 1), soffit - 0.7, soffit, raw, 'cast', raw, true)
  }
  for (const { u, v, lo, hi, wide, kind } of columns) {
    const p = square(u, v, wide, wide)
    if (kind === 'steel') {
      if (!near) for (const d of [-1, 1]) block(g, square(u, v + d * 0.25, wide, 0.05), lo, hi, steel)
      if (!near) block(g, square(u, v, 0.05, 0.5), lo, hi, steel)
      else block(g, square(u, v, 1, 1), lo, lo + 0.08, 0x8f9294)
      continue
    }
    const pad = v < 62 || u > -20
    if (!near) {
      if (kind !== 'bars') block(g, p, lo, hi, kind === 'form' ? ply : fresh, kind === 'form' ? 'plain' : 'cast')
      if (pad) block(g, square(u, v, 4.4, 4.4), floor - 0.1, floor + 0.16, fresh, 'cast')
      continue
    }
    const reach = kind === 'cast' ? (hi < soffit ? 2.6 : 0) : kind === 'form' ? 1.8 : 0
    // Bars that wait for the next pour.
    if (reach || kind === 'bars') {
      const [a, b] = kind === 'bars' ? [floor, hi] : [hi, hi + reach],
        r = wide * 0.38
      for (const [i, j] of [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]]) tube(g, lift(u + i * r, v + j * r, a), lift(u + i * r, v + j * r, b), 0.05, bars)
      for (let y = a + 0.3; y < b - 0.1; y += 0.42) tubes(g, 0.03, bars, lift(u - r, v - r, y), lift(u + r, v - r, y), lift(u + r, v + r, y), lift(u - r, v + r, y), lift(u - r, v - r, y))
    }
    if (kind === 'form') {
      for (let y = lo + 0.35; y < hi; y += 0.72) block(g, square(u, v, wide + 0.22, wide + 0.22), y, y + 0.1, waler, 'plain', waler, true)
      for (const [i, j] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) tube(g, lift(u + i * (wide / 2 + 0.1), v + j * (wide / 2 + 0.1), lo + 4.6), lift(u + i * 4, v + j * 4, floor + 0.7), 0.11, 0x9aa0a4)
    }
  }
  // The steel of the ballroom: girders along both rows, and crossed rods in two bays of each.
  if (!near)
    for (const u of rows) {
      for (const y of [eaves - 0.35, deck + 6.2]) block(g, square(u, (posts[0] + posts[8]) / 2, 0.36, posts[8] - posts[0] + 0.5), y - 0.3, y + 0.3, steel, 'plain', steel, true)
      for (const k of [1, 6]) for (const [y, Y] of [[deck + 0.3, deck + 6], [deck + 6.4, eaves - 0.6]]) for (const [p, q] of [[y, Y], [Y, y]]) tube(g, lift(u, posts[k], p), lift(u, posts[k + 1], q), 0.16, steel)
    }
  if (!near) for (const v of [posts[0], posts[8]]) for (const u of steps(rows[0], rows[1], 13.9).slice(1, -1)) block(g, square(u, v, 0.4, 0.4), deck, deck + 6.2, steel)
  if (!near) for (const v of [posts[0], posts[8]]) block(g, square((rows[0] + rows[1]) / 2, v, rows[1] - rows[0], 0.34), deck + 5.9, deck + 6.4, steel, 'plain', steel, true)
}
function stairs(g: Batch, near: boolean) {
  for (const { u, landing, foot, top } of flights) {
    const m = (u[0] + u[1]) / 2,
      half = (u[1] - u[0]) / 2,
      down = (v: number) => (v < landing[1] ? top : top + ((floor - top) * (v - landing[1])) / (foot - landing[1]))
    if (!near) {
      level(g, [at(u[0], landing[0]), at(u[1], landing[0]), at(u[1], landing[1]), at(u[0], landing[1])], top, 0x8b8f90, false)
      const [a, b, c, d] = [lift(u[0], landing[1], top), lift(u[1], landing[1], top), lift(u[1], foot, floor), lift(u[0], foot, floor)]
      g.quad(a, d, c, b, 0x777c7e)
      continue
    }
    const [a, b] = [at(m, landing[1]), at(m, foot)]
    flight(g, [[...a, top], [...b, floor]], half, 0x8f9394, yellow)
    for (const e of [u[0], u[1]]) {
      for (let v = landing[0]; v <= foot; v += 2.4) {
        const y = down(v)
        tube(g, lift(e, v, floor), lift(e, v, y + 1.1), 0.07, 0x9a9fa1)
        if (y - floor > 3 && v + 2.4 <= foot) tube(g, lift(e, v, floor + 0.2), lift(e, v + 2.4, down(v + 2.4) - 0.3), 0.05, 0x9a9fa1)
      }
      for (const h of [0.55, 1.1]) tubes(g, 0.05, yellow, lift(e, landing[0], top + h), lift(e, landing[1], top + h), lift(e, foot, floor + h))
    }
  }
  if (!near) return
  // Orange net on posts along the open sides of the deck.
  for (const [a, b] of nets) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.round(l / 2.4),
      p = (k: number, y: number): V => lift(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, y)
    for (let k = 0; k <= n; k++) tube(g, p(k, deck), p(k, deck + 1.15), 0.06, 0x9a9fa1)
    for (const h of [0.08, 0.3, 0.52, 0.74, 0.96]) tube(g, p(0, deck + h), p(n, deck + h), 0.07, net)
    for (let k = 0; k < n; k++) for (const t of [0.25, 0.5, 0.75]) tube(g, p(k + t, deck + 0.05), p(k + t, deck + 1), 0.03, net)
  }
}

// ---- Trusses, cranes and machines -----------------------------------------------------------------------
function timber(g: Batch, near: boolean) {
  for (const t of trusses)
    for (let k = 0; k < t.count; k++) {
      const y = floor + 0.5 + k * layer,
        last = k === t.count - 1
      for (const s of [-1, 1]) block(g, square(t.u, t.v + s * (t.deep / 2 - 0.35), t.long, 0.7), y + 0.04, y + layer - 0.04, k % 2 ? pine : 0xb4874f, 'plain', pine, k === 0)
      if (!last && !near) continue
      // Posts and slanting members: of the top one from afar, of all of them close by.
      if (near === last) continue
      const n = 12
      for (let i = 0; i <= n; i++) {
        const u = t.u - t.long / 2 + 0.35 + ((t.long - 0.7) * i) / n
        block(g, square(u, t.v, 0.5, t.deep - 1.4), y + 0.08, y + layer - 0.08, 0xaa7d48, 'plain', pine)
        if (i === n) continue
        const U = u + (t.long - 0.7) / n,
          [a, b] = i < n / 2 ? [-1, 1] : [1, -1],
          d = t.deep / 2 - 0.8
        const [p, q] = [at(u, t.v + a * d), at(U, t.v + b * d)],
          l = Math.hypot(q[0] - p[0], q[1] - p[1]),
          [r, s] = [(-(q[1] - p[1]) / l) * 0.22, ((q[0] - p[0]) / l) * 0.22]
        block(g, [[p[0] - r, p[1] - s], [q[0] - r, q[1] - s], [q[0] + r, q[1] + s], [p[0] + r, p[1] + s]], y + 0.1, y + layer - 0.1, 0xa87a45, 'plain', pine)
      }
    }
  if (near) for (const t of trusses) for (const s of steps(-24, 24, 8)) block(g, square(t.u + s, t.v, 0.4, t.deep + 0.6), floor, floor + 0.5, 0x8d6a42)
}
function crane(g: Batch, lamps: Batch, { u, v, height, jib, turn }: Crane, near: boolean) {
  const [X, Z] = at(u, v),
    [c, s] = [Math.cos(turn), Math.sin(turn)],
    top = floor + height,
    // Along the jib, across it, and up.
    on = (t: number, d: number, y: number): V => [X + c * t - s * d, y, Z + s * t + c * d],
    rod = (a: V, b: V, w: number, col = blue) => tube(g, a, b, w, col)
  const n = Math.round((height - 1) / 3)
  if (!near) {
    block(g, square(u, v, 5.6, 5.6), floor, floor + 1.2, fresh, 'cast')
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) rod([X + a, floor + 1, Z + b], [X + a, top, Z + b], 0.24)
    // The jib: two rails below, one above, nowhere higher than the joint.
    for (const d of [-0.75, 0.75]) rod(on(-1, d, top + 1), on(jib, d, top + 1), 0.22)
    rod(on(-1, 0, top + 2.7), on(jib - 1, 0, top + 2.3), 0.24)
    for (let t = 0; t < jib - 2; t += 2.6) for (const d of [-0.75, 0.75]) {
      rod(on(t, d, top + 1), on(t + 1.3, 0, top + 2.6), 0.11)
      rod(on(t + 1.3, 0, top + 2.6), on(t + 2.6, d, top + 1), 0.11)
    }
    for (const d of [-0.8, 0.8]) rod(on(-17, d, top + 1), on(0, d, top + 1), 0.3)
    const slab = (t: number, w: number, d: number, lo: number, hi: number, col: number) => block(g, [on(t - w / 2, -d / 2, 0), on(t + w / 2, -d / 2, 0), on(t + w / 2, d / 2, 0), on(t - w / 2, d / 2, 0)].map((p): Point => [p[0], p[2]]), top + lo, top + hi, col, 'plain', col, true)
    slab(0, 2.6, 2.6, 0, 1.3, blue)
    for (const t of [-16.4, -15.2, -14]) slab(t, 1, 1.7, -1.4, 1.5, 0x8d8c86)
    slab(-7, 7, 1.7, 1, 1.15, 0x7f8587)
    slab(-9.4, 2.6, 1.5, 1.15, 2.3, dark)
    // The cab hangs beside the joint.
    slab(1.6, 1.9, 1, -0.9, 1.1, yellow)
    const [p, q] = [on(2.56, -0.5, 0), on(2.56, 0.5, 0)]
    face(g, [p[0], p[2]], [q[0], q[2]], top - 0.1, top + 0.95, dark)
    // The trolley with its rope and block.
    const reach = jib * 0.62
    slab(reach, 1.6, 1.5, 0.55, 0.9, dark)
    rod(on(reach, 0, top + 0.6), on(reach, 0, top - 17), 0.06, dark)
    slab(reach, 0.7, 0.5, -18.2, -17, yellow)
    for (const t of [-17, jib]) lamps.oval(0xff5631, ...on(t, 0, top + 2.6), 0.17, 0.2, 0.17)
  }
  for (let i = 0; i < n; i++) {
    const y = floor + 1 + ((height - 1) * i) / n,
      Y = floor + 1 + ((height - 1) * (i + 1)) / n
    for (const [a, b, A, B] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) {
      if (!near) rod([X + a, y, Z + b], [X + A, y, Z + B], 0.12)
      else rod([X + (i % 2 ? a : A), y, Z + (i % 2 ? b : B)], [X + (i % 2 ? A : a), Y, Z + (i % 2 ? B : b)], 0.12)
    }
  }
  if (!near) {
    // The builders' name on a board at the back.
    for (const d of [-1, 1]) {
      const at2 = (t: number, h: number, o: number) => on(-10.4 + t * d, d * (0.95 + o), top + 2.9 + h)
      const f: Face = { at: at2, box: () => {}, length: 0, m: 0, g, plate: (col, t, h, o, w, r, b = g) => b.quad(at2(t - w / 2, h - r / 2, o), at2(t + w / 2, h - r / 2, o), at2(t + w / 2, h + r / 2, o), at2(t - w / 2, h + r / 2, o), col) }
      f.plate(white, 0, 0, 0, 7, 1.5)
      legend(f, 'JE DUNN', 0, 0, 0.03, 1, 0x1c3f94)
    }
  }
}
const plant = 0xd6a017
function machine(g: Batch, lamps: Batch, kind: Machine, u: number, v: number, y: number, turn: number) {
  const [l, w, h] = sizes[kind],
    [c, s] = [Math.cos(turn), Math.sin(turn)],
    spot = (a: number, b: number): Point => at(u + a * c - b * s, v + a * s + b * c),
    slab = (a: number, b: number, d: number, e: number, lo: number, hi: number, col: number, top = col) =>
      block(g, [spot(a - d / 2, b - e / 2), spot(a + d / 2, b - e / 2), spot(a + d / 2, b + e / 2), spot(a - d / 2, b + e / 2)], y + lo, y + hi, col, 'plain', top, lo > 0.2),
    lift3 = (a: number, b: number, t: number): V => {
      const [x, z] = spot(a, b)
      return [x, y + t, z]
    },
    wheel = (a: number, b: number, r: number) => {
      const [x, z] = spot(a, b)
      stow(g)
      g.add(drum, 0x23211f, x, y + r, z, r, 0.42, r, Math.PI / 2, -(turn + 0.312), 0)
    }
  const wheels = (as: number[], r: number) => as.forEach((a) => [-1, 1].forEach((k) => wheel(a, k * (w / 2 - 0.2), r)))
  if (kind === 'lifter') {
    wheels([-1.9, 1.8], 0.62)
    slab(0, 0.35, 5.4, 1.5, 0.7, 1.4, plant)
    slab(-0.3, -0.75, 1.9, 0.95, 1.3, 2.5, dark, plant)
    tube(g, lift3(-2.7, 0.3, 1.9), lift3(3.6, 0.3, 2.2), 0.5, plant)
    tubes(g, 0.12, dark, lift3(3.6, 0, 2.2), lift3(3.7, 0, 0.7), lift3(4.7, 0, 0.7))
    tube(g, lift3(3.7, 0.6, 0.7), lift3(4.7, 0.6, 0.7), 0.12, dark)
  } else if (kind === 'digger') {
    for (const b of [-1.2, 1.2]) slab(0, b, 4.4, 0.7, 0, 0.95, 0x34322f)
    slab(-0.6, 0, 3.6, 2.7, 1.05, 2, 0xc9621e)
    slab(0.6, -0.9, 1.5, 1, 2, 3.05, dark, 0xc9621e)
    tubes(g, 0.46, 0xc9621e, lift3(1, 0.3, 1.9), lift3(4, 0.3, 4.6), lift3(6.6, 0.3, 2.4))
    slab(6.5, 0.3, 1.1, 1.2, 1.2, 2.4, dark)
  } else if (kind === 'tipper' || kind === 'mixer') {
    wheels([-2.9, -1.6, 2.9], 0.52)
    slab(0, 0, l, 1, 0.75, 1.05, dark)
    slab(3.2, 0, 2, 2.4, 0.9, 2.7, white, white)
    slab(3.9, 0, 0.7, 2.2, 1.8, 2.5, dark)
    if (kind === 'tipper') {
      slab(-1.2, 0, 5.4, 2.5, 1.1, 2.7, 0x7d3a2a, clay)
      slab(1.6, 0, 0.12, 2.5, 1.1, 3.1, 0x7d3a2a)
    } else {
      const a = lift3(-1.2, 0, 2.35)
      stow(g)
      g.oval(0xc5c3bb, ...a, 2.7, 1.25, 1.25, 0, -(turn + 0.312), 0.16)
      slab(-3.9, 0, 0.5, 1.1, 2.1, 3.5, 0x8d9294)
    }
  } else if (kind === 'lamp') {
    slab(0, 0, 1.7, 1.1, 0.4, 1.4, plant)
    wheels([0], 0.32)
    tube(g, lift3(0, 0, 1.4), lift3(0, 0, 8.2), 0.12, 0x9aa0a4)
    for (const b of [-0.5, 0.5]) slab(0.1, b, 0.25, 0.8, 7.8, 8.4, dark)
    for (const b of [-0.5, 0.5]) lamps.box(0xffe9c0, ...lift3(0.24, b, 8.1), 0.05, 0.45, 0.66, -(turn + 0.312))
  } else if (kind === 'lift') {
    wheels([-0.8, 0.8], 0.3)
    slab(0, 0, 2.4, 1, 0.3, 0.9, 0xb8501f)
    for (let k = 0; k < 4; k++) for (const [p, q] of [[-0.9, 0.9], [0.9, -0.9]]) for (const e of [-0.4, 0.4]) tube(g, lift3(p, e, 0.95 + k * 0.32), lift3(q, e, 1.27 + k * 0.32), 0.08, dark)
    slab(0, 0, 2.5, 1.1, 2.22, 2.34, 0x8d9294)
    for (const h of [2.85, 3.35]) tubes(g, 0.05, 0xb8501f, lift3(-1.2, -0.52, h), lift3(1.2, -0.52, h), lift3(1.2, 0.52, h), lift3(-1.2, 0.52, h), lift3(-1.2, -0.52, h))
    for (const [p, q] of [[-1.2, -0.52], [1.2, -0.52], [1.2, 0.52], [-1.2, 0.52]]) tube(g, lift3(p, q, 2.3), lift3(p, q, 3.35), 0.05, 0xb8501f)
  } else if (kind === 'sheets') {
    // Ribbed steel for the next floor, in bundles on battens.
    for (const a of [-2.2, 0, 2.2]) slab(a, 0, 0.12, w, 0, 0.12, ply)
    for (let k = 0; k < 7; k++) slab(0.06 * dice(k, u), 0.05 * dice(v, k), l - 0.2, w - 0.1, 0.12 + k * 0.08, 0.17 + k * 0.08, k % 2 ? 0x9da3a6 : 0x888f93)
    for (let k = 0; k < 6; k++) slab(0, -w / 2 + 0.16 + k * 0.17, l - 0.2, 0.08, 0.68, 0.74, 0xa9afb1)
  } else if (kind === 'beams') {
    for (const a of [-3.6, 3.6]) slab(a, 0, 0.16, w, 0, 0.16, ply)
    for (const b of [-0.55, 0, 0.55]) {
      for (const h of [0.16, 0.52]) slab(0.2 * dice(b, u), b, l - 0.4, 0.36, h, h + 0.04, steel)
      slab(0.2 * dice(b, u), b, l - 0.4, 0.04, 0.2, 0.52, steel)
    }
  } else if (kind === 'chest') {
    slab(0, 0, l, w, 0.12, h, 0x5a4a3a, 0x6d5a45)
    for (const a of [-0.55, 0.55]) slab(a, 0, 0.14, w, 0, 0.12, dark)
  } else if (kind === 'cabin') {
    slab(0, 0, l, w, 0.5, h, 0xb9b8b0, 0xc9c8c2)
    slab(0, 0, l - 0.4, w - 0.6, 0, 0.5, dark)
    for (const a of [-6.4, -2.1, 5.6]) for (const k of [-1, 1]) slab(a, k * (w / 2), 1.4, 0.06, 1.6, 2.6, dark)
    slab(2.4, w / 2, 1, 0.08, 0.6, 2.6, 0x5d6266)
  } else if (kind === 'box') slab(0, 0, l, w, 0.05, h, [0x9c2f24, 0x2c5a86, 0x51645a][Math.floor(dice(u, v) * 3)])
  else if (kind === 'forms') for (let k = 0; k < 5; k++) slab(0.1 * dice(k, u), 0.08 * dice(v, k), l - 0.2, w - 0.1, k * 0.25, k * 0.25 + 0.2, k % 2 ? ply : 0xa7793a)
  else if (kind === 'bars') for (let k = 0; k < 9; k++) tube(g, lift3(-l / 2 + 0.3 * dice(k, u), -0.5 + (k % 5) * 0.25, 0.2 + Math.floor(k / 5) * 0.3), lift3(l / 2 - 0.3 * dice(u, k), -0.5 + (k % 5) * 0.25, 0.2 + Math.floor(k / 5) * 0.3), 0.18, k % 3 ? bars : rust)
  else {
    const [x, z] = spot(0, 0)
    g.cyl(0x3f6f9a, x, y + h / 2, z, w / 2, h, 0, 0, 14)
  }
}

// ---- The streets round it ---------------------------------------------------------------------------------
const prints = [0x1d6a6e, 0x25325c, 0x2c3a39, 0x24705f, 0xa8562c, 0x84253a, 0x4c2459, 0x2a3468, 0x32343f]
/** One colour of the banners runs into the next. */
function printed(d: number) {
  const t = (((d / 13) % prints.length) + prints.length) % prints.length,
    i = Math.floor(t),
    k = Math.max(0, Math.min(1, (t - i - 0.3) / 0.6)),
    [a, b] = [shade(prints[i]), shade(prints[(i + 1) % prints.length])]
  return [0, 1, 2].map((n) => a[n] + (b[n] - a[n]) * k)
}
export function fence(g: Batch, ground: Ground, near: boolean) {
  fences.forEach(({ line, print }, i) => {
    let gone = 0
    const signs = names.filter(([k]) => k === i).map(([, d]) => d)
    for (let k = 1; k < line.length; k++) {
      const [a, b] = [line[k - 1], line[k]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.max(1, Math.round(l / 3.1)),
        p = (t: number, h: number): V => {
          const [x, z] = at(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
          return [x, ground(x, z) + h, z]
        }
      for (let j = 0; j < n; j++) {
        const [s, t] = [j / n, (j + 1) / n],
          [c, C] = print ? [printed(gone + l * s + i * 31), printed(gone + l * t + i * 31)] : [shade(0x3c4a43), shade(0x3c4a43)]
        if (!near) {
          stow(g)
          const m = g.pos.length / 3
          for (const [q, tone, k2] of [[p(s, 0.05), c, 0.7], [p(t, 0.05), C, 0.7], [p(t, tall - 0.06), C, 1.05], [p(s, tall - 0.06), c, 1.05]] as [V, number[], number][]) {
            g.pos.push(...q)
            g.rgb.push(tone[0] * k2, tone[1] * k2, tone[2] * k2)
            g.uv.push(sleek, 0)
          }
          g.idx.push(m, m + 1, m + 2, m, m + 2, m + 3)
          continue
        }
        tube(g, p(s, 0), p(s, tall + 0.05), 0.06, 0x9aa0a2)
        tube(g, p(s, tall), p(t, tall), 0.05, 0x9aa0a2)
        const [x, , z] = p(s, 0)
        g.box(0xa9a69c, x, p(s, 0)[1] + 0.08, z, 0.7, 0.16, 0.3, -0.312 + (Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) ? Math.PI / 2 : 0))
      }
      for (const d of signs) {
        if (d < gone || d >= gone + l || !near) continue
        const t = (d - gone) / l,
          [x, y, z] = p(t, 1.1),
          // Seen from the street: the site lies on the right of each stretch's way round.
          [e, f] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
          [mu, mv] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
          out = Math.sign(e * (0 - mv) - f * (0 - mu)) || 1,
          [cx, cz] = [at(e * -out, f * -out)[0] - at(0, 0)[0], at(e * -out, f * -out)[1] - at(0, 0)[1]],
          // The letters follow the slope of the street.
          rise = (p(Math.min(1, t + 4 / l), 0)[1] - p(Math.max(0, t - 4 / l), 0)[1]) / (8 * (out > 0 ? -1 : 1)),
          front = (q: number, h: number, o: number): V => [x + cx * q - cz * (0.1 + o), y + h + rise * q, z + cz * q + cx * (0.1 + o)]
        const face2: Face = { at: front, box: () => {}, length: 0, m: 0, g, plate: () => {} }
        legend(face2, 'UNCONVENTIONAL ATX', 0, 0.08, 0.01, 0.62, white, 8.6)
        legend(face2, 'JE DUNN AND TURNER', 0, -0.62, 0.01, 0.2, white, 4)
      }
      gone += l
    }
  })
}
/** Barrels and barred boards on the lanes that are closed, and the dusty strip behind the fence. */
export function lanes(g: Batch, ground: Ground) {
  for (const [u, v] of drums) {
    const [x, z] = at(u, v),
      y = ground(x, z) + 0.06
    stow(g)
    g.cyl(0x2a2826, x, y + 0.04, z, 0.34, 0.08, 0, 0, 8)
    for (let i = 0; i < 5; i++) g.cyl(i % 2 ? white : 0xd9541a, x, y + 0.17 + i * 0.18, z, 0.27 - i * 0.014, 0.18, 0, 0, 8)
  }
  for (const [u, v, turn] of boards) {
    const [c, s] = [Math.cos(turn), Math.sin(turn)],
      p = (a: number, b: number, h: number): V => {
        const [x, z] = at(u + a * c - b * s, v + a * s + b * c),
          [X, Z] = at(u, v)
        return [x, ground(X, Z) + 0.07 + h, z]
      }
    for (const a of [-1.3, 1.3]) {
      tube(g, p(a, -0.7, 0.05), p(a, 0.7, 0.05), 0.08, 0x9aa0a2)
      tube(g, p(a, 0, 0), p(a, 0, 1.6), 0.08, 0x9aa0a2)
    }
    for (const h of [0.5, 0.95, 1.4]) for (let i = 0; i < 8; i++) for (const d of [-0.04, 0.04]) {
      const [q, r] = [-1.6 + i * 0.4, -1.2 + i * 0.4]
      g.quad(p(d < 0 ? q : r, d, h - 0.13), p(d < 0 ? r : q, d, h - 0.13), p(d < 0 ? r : q, d, h + 0.13), p(d < 0 ? q : r, d, h + 0.13), i % 2 ? white : 0xd9541a)
    }
  }
}
export function verge(g: Batch, ground: Ground) {
  const on = (h: number) => (u: number, v: number) => ground(...at(u, v)) + h,
    soil = (u: number, v: number): [number, number] => [mottle(u, v, 7) > 0.5 ? tan : 0xa39a88, 0.8 + 0.3 * mottle(u, v + 40, 3)],
    paved = (u: number, v: number): [number, number] => [0xa7a297, 0.84 + 0.2 * mottle(u, v, 6)]
  sheet(g, steps(-98.9, -81.9, 3.4), steps(-139.3, 167.2, 5.1), on(0.09), soil)
  sheet(g, steps(-81.9, 94.9, 5), [-139.3, -137.6, -135.9], on(0.09), soil, (u, v) => v < -138.4 || u < 25)
  sheet(g, [94.9, 97.4, 100], steps(-139.3, 56, 5), on(0.09), soil)
  sheet(g, [100, 103.6, 107.2], steps(-139.3, 56, 5), on(0.13), paved)
  sheet(g, steps(-81.9, 37.4, 5), steps(141.9, 167.2, 5), on(0.09), soil)
}
/** Muddy water that stands in the hollows, roped off with red flags. */
function puddles(g: Batch) {
  for (const [u, v, a, b, turn] of pools) {
    const ring = (grow: number, n: number) =>
      Array.from({ length: n }, (_, k): Point => {
        const t = (k / n) * Math.PI * 2,
          r = grow * (0.78 + 0.3 * dice(k, u)),
          [x, y] = [Math.cos(t) * a * r, Math.sin(t) * b * r]
        return [u + x * Math.cos(turn) - y * Math.sin(turn), v + x * Math.sin(turn) + y * Math.cos(turn)]
      })
    level(g, ring(1.22, 14).map(([p, q]) => at(p, q)), floor + 0.02, 0x6b6457)
    level(g, ring(1, 14).map(([p, q]) => at(p, q)), floor + 0.04, mud, false)
    if (a > 5) roped(g, ring(1.6, 7))
  }
  for (const [u, v] of pads.filter((_, i) => i % 9 === 4)) roped(g, [[u - 6, v - 6], [u + 6, v - 5.6], [u + 6.2, v + 6], [u - 5.8, v + 6.2]])
}
function roped(g: Batch, p: Point[]) {
  p.forEach(([u, v], i) => {
    const [U, V] = p[(i + 1) % p.length],
      l = Math.hypot(U - u, V - v),
      n = Math.round(l / 0.62)
    for (let k = 0; k < 5; k++) tube(g, lift(u, v, floor + k * 0.22), lift(u, v, floor + 0.22 + k * 0.22), 0.09, i % 2 ? 0x2e6d8f : k % 2 ? white : 0xd9501c)
    tube(g, lift(u, v, floor + 0.05), lift(u, v, floor + 0.1), 0.4, dark)
    const on = (t: number, d = 0): V => lift(u + (U - u) * t, v + (V - v) * t, floor + 1 - 0.3 * Math.sin(Math.PI * t) - d)
    for (let k = 0; k < n; k++) {
      const [s, t] = [(k + 0.2) / n, (k + 0.62) / n]
      stow(g)
      const m = g.pos.length / 3
      for (const q of [on(s), on(t), on((s + t) / 2, 0.24)]) g.vertex(...q, 0xc2262b)
      g.triangle(m, m + 1, m + 2)
    }
    for (let k = 0; k < 6; k++) tube(g, on(k / 6), on((k + 1) / 6), 0.015, 0xc9c4b8)
  })
}
/** Black pipes for power and water along the inside of the fence, and what lies about: boards, blocks, short bars. */
function clutter(g: Batch, street: Ground) {
  for (const [a, b, wide] of [[[-68, -138.4], [92, -138.3], 0], [[96.5, -132], [96.8, 44], 1]] as [Point, Point, number][])
    for (let k = 0; k < 4; k++) {
      const n = 26,
        p = (i: number): V => {
          const t = i / n,
            d = (k - 1.5) * 0.24 + 0.3 * Math.sin(i * 0.9 + k) * dice(k, i),
            [u, v] = [a[0] + (b[0] - a[0]) * t + (wide ? d : 0), a[1] + (b[1] - a[1]) * t + (wide ? 0 : d)]
          return lift(u, v, street(...at(u, v)) + 0.2 + (k === 2 ? 0.1 : 0))
        }
      for (let i = 0; i < n; i++) tube(g, p(i), p(i + 1), k === 3 ? 0.12 : 0.2, k === 3 ? 0xb5551f : 0x24262a)
    }
  for (const [u, v] of weights) block(g, square(u, v, 1, 1), floor, floor + 0.85, 0xa5a299, 'cast', 0xb2afa6)
  pads.forEach(([u, v], i) => {
    for (let k = 0; k < 5; k++) {
      const [a, b, t] = [u + 3.6 + dice(i, k) * 2.6, v - 3 + dice(k, i, 2) * 6, dice(i, k, 3) * 3.2],
        long = 0.8 + dice(k, i) * 1.7
      if (off(a, b) < 5) continue
      tube(g, lift(a - Math.cos(t) * long, b - Math.sin(t) * long, floor + 0.06), lift(a + Math.cos(t) * long, b + Math.sin(t) * long, floor + 0.09), k ? 0.16 : 0.08, k ? (k % 2 ? 0xa98a5c : 0x8d6f48) : rust)
    }
  })
}
const drum = new CylinderGeometry(1, 1, 1, 12)

/** What is seen from afar and from the air. */
export function digFar(g: Batch, lamps: Batch, street: Ground) {
  ground(g)
  wall(g)
  structure(g, false)
  stairs(g, false)
  timber(g, false)
  for (const k of cranes) crane(g, lamps, k, false)
  verge(g, street)
  fence(g, street, false)
}
export function* digNear(g: Batch, lamps: Batch, street: Ground): Generator<void> {
  anchors(g)
  yield
  puddles(g)
  clutter(g, street)
  yield
  structure(g, true)
  yield
  stairs(g, true)
  timber(g, true)
  yield
  for (const k of cranes) crane(g, lamps, k, true)
  for (const [kind, u, v, y, turn] of machines) machine(g, lamps, kind, u, v, y, turn)
  yield
  fence(g, street, true)
  lanes(g, street)
}
export const outside = (x: number, z: number) => {
  const [u, v] = inSite(x, z)
  return Math.hypot(Math.max(-100 - u, 0, u - 108), Math.max(-140 - v, 0, v - 168))
}
