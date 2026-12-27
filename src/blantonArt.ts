import { ShapeUtils, Vector2 } from 'three'
import { hash, random, type Batch, type V } from './mesh'
import type { Building, Point } from './world'
import type { Ground } from './lavacaDetails'
import type { Planting } from './trees'
import { wall, type Face } from './frontage'
import { drape } from './eastAvenueGround'
import { lettering } from './rioLetters'
import { roofTone } from './roofTones'
import { curb, slopes } from './skirts'
import { outline } from './rings'
import { edgeFace, facing, ledge, longest, pane, post, reveal, skin, slope, tint, type Stage } from './uptownKit'
import { panels, reach } from './blantonShell'
import {
  along, blanton, box, combs, combThick, court, doorway, drive, driveBeds, driveWalks, gravel, inBed, isLarge, kerbs, mulch, museumPiers, museumRoof, museumWall,
  openArches, petal, petals, platforms, sideOf, slabs, walks, type Side,
} from './blantonPlan'

// The Blanton Museum of Art: two stone halls under deep tiled roofs, the
// yellow window and the yellow arch, the pierced canopies and the ground
// between them. Where each thing stands is in blantonPlan.ts.
const lime = 0xd2c6ae,
  pale = 0xdccfb6,
  band = 0x85776f,
  dusk = 0x232a2e,
  steel = 0x2b2e30,
  boards = 0xa56c52,
  yellow = 0xd9c217,
  green = 0x1f4a36
const { spring, head, eave, stone, thick, arch } = blanton
const cornice = 42.1

type Hole = { m: number; r: number; round: boolean }
/** Wall over a row of openings, from where their heads begin to spring. */
function heads(f: Face, holes: Hole[], y: number, Y: number, T: number, near: boolean, d = 0, t0 = 0) {
  const { g, at } = f
  let from = t0
  for (const { m, r, round } of [...holes].sort((p, q) => p.m - q.m)) {
    skin(f, 'stone', lime, from, m - r, y, Y, d)
    from = m + r
    if (!round) {
      skin(f, 'stone', lime, m - r, m + r, y, Y, d)
      continue
    }
    const n = near ? 10 : 5
    for (let i = 0; i < n; i++) {
      const [a, b] = [i, i + 1].map((k) => (k * Math.PI) / n),
        [t, u] = [m - r * Math.cos(a), m - r * Math.cos(b)],
        [h, v] = [y + r * Math.sin(a), y + r * Math.sin(b)],
        k = g.pos.length / 3
      for (const [p, q] of [[t, h], [u, v], [u, Y], [t, Y]]) g.vertex(...at(p, q, d), lime, 3000 + (p % 190) / 1.21, q / 0.57)
      g.idx.push(k, k + 1, k + 2, k, k + 2, k + 3)
    }
  }
  skin(f, 'stone', lime, from, T, y, Y, d)
}
/** The underside of an arch, through the thickness of its wall. */
function soffit(f: Face, m: number, r: number, y: number, d: number, D: number, c: number, near: boolean) {
  const n = near ? 10 : 5
  const p = (i: number, e: number): V => f.at(m - r * Math.cos((i * Math.PI) / n), y + r * Math.sin((i * Math.PI) / n), e)
  for (let i = 0; i < n; i++) f.g.quad(p(i, d), p(i + 1, d), p(i + 1, D), p(i, D), tint(c, 0.72 + 0.28 * Math.abs(Math.cos(((i + 0.5) * Math.PI) / n))))
}
/** An upright or level bar on a wall. */
const bar = (f: Face, c: number, t: number, T: number, y: number, Y: number, d = 0.03) => f.g.quad(f.at(t, y, d), f.at(T, y, d), f.at(T, Y, d), f.at(t, Y, d), c)

/** The walk behind the arches, with everything that stands in it. */
function arcade(s: Stage, f: Face, side: Side) {
  const { b, g, near } = s,
    L = f.length,
    { at } = f,
    [lo, hi] = slope(s, f),
    on = (t: number) => along(b, side, L, t),
    large = isLarge(b),
    patio = side === 'patio',
    { at: door, half } = box[b.id]
  const holes: Hole[] = openArches(b, side).map((t) => ({ m: on(t), r: arch, round: true }))
  if (patio) holes.push({ m: on(door), r: large ? doorway.half : half, round: false })
  const [from, to] = patio ? [0, L] : on(0) < on(1) ? [0, blanton.walk + 0.2] : [L - blanton.walk - 0.2, L]
  heads(f, holes, spring, head + 0.3, to, near, 0, from)
  if (near) heads(f, holes, spring, head, to, near, -thick, from)
  for (const { m, r, round } of holes) if (round) soffit(f, m, r, spring, 0, -thick, 0xcdbd9f, near)
  // Piers and round columns, each under a grey band that the arches spring from.
  for (const { t, T, round } of museumPiers(b, side, L)) {
    const [u, U] = [on(t), on(T)].sort((p, q) => p - q),
      m = (u + U) / 2
    if (round) {
      const [x, , z] = at(m, 0, -thick / 2),
        y = s.ground(x, z) - 0.2
      g.cyl(0xe0d3b9, x, (y + spring - 0.25) / 2, z, 0.525, spring - 0.25 - y, 0, 0, near ? 14 : 7)
    } else {
      post(f, 'stone', pale, u, U, 31.2, spring - 0.25, 0, -thick)
      post(f, 'plain', band, u, U, lo - 0.6, 31.2, 0.02, -thick)
      if (near) for (const [c, y, Y] of [[pale, 31.2, spring - 0.25], [band, lo - 0.6, 31.2]]) bar(f, c, u, U, y, Y, -thick)
    }
    post(f, 'plain', band, u - 0.03, U + 0.03, spring - 0.25, spring, 0.04, -thick - 0.04)
    g.quad(at(u, spring - 0.25, 0.04), at(U, spring - 0.25, 0.04), at(U, spring - 0.25, -thick), at(u, spring - 0.25, -thick), tint(band, 0.6))
    if (near) bar(f, band, u, U, spring - 0.25, spring, -thick - 0.04)
  }
  if (patio && large) g.quad(at(on(door) - half, spring, 0), at(on(door) + half, spring, 0), at(on(door) + half, spring, -thick), at(on(door) - half, spring, -thick), tint(lime, 0.6))
  if (!patio) return
  const deep = -blanton.walk
  g.quad(at(0, head, 0), at(L, head, 0), at(L, head, deep), at(0, head, deep), 0xb9a98b)
  // The far wall: green boards from pier to pier in the larger hall, stone in the smaller.
  const y = lo - 0.6
  skin(f, 'stone', 0xcabda1, 0, L, y, head, deep)
  bar(f, band, 0, L, y, hi + 0.5, deep + 0.02)
  if (large) {
    const [a, c] = [on(25), on(57.5)].sort((p, q) => p - q),
      [e, i] = [on(0.4), on(19.4)].sort((p, q) => p - q)
    for (const [t, T] of [[a, c], [e, i]]) bar(f, green, t, T, hi + 0.12, head - 0.35, deep + 0.05)
  }
  const doors = (m: number, w: number, d: number) => {
    bar(f, 0x3a3d3e, m - w / 2 - 0.06, m + w / 2 + 0.06, lo - 0.1, lo + 3.06, d)
    const n = Math.round(w / 0.95)
    for (let k = 0; k < n; k++) {
      const t = m - w / 2 + ((k + 0.5) * w) / n
      pane(f, dusk, t - w / n / 2 + 0.04, t + w / n / 2 - 0.04, lo + 0.1, lo + 2.3, d + 0.03, 1, 0, 4600 + k)
      pane(f, dusk, t - w / n / 2 + 0.04, t + w / n / 2 - 0.04, lo + 2.38, lo + 3, d + 0.03, 1, 1, 4610 + k)
      if (near) f.box(0xb9b7b0, t + (k % 2 ? -0.28 : 0.28), lo + 1.1, d + 0.07, 0.04, 0.7, 0.05)
    }
  }
  if (large) doors(on(door), 2.8, deep + 0.03)
  for (let t = 5; t < L - 3; t += 7.5) s.light.quad(at(t - 0.16, head - 0.02, deep * 0.6 - 0.16), at(t + 0.16, head - 0.02, deep * 0.6 - 0.16), at(t + 0.16, head - 0.02, deep * 0.6 + 0.16), at(t - 0.16, head - 0.02, deep * 0.6 + 0.16), 0xffdfa8)
  if (!large) standing(s, f, on(door), lo, doors)
}
/** The outline of a yellow box: straight sides with a half round at one end. */
const rounded = (m: number, r: number, low: number, high: number, up: boolean, n: number): [number, number][] => {
  const c = up ? high - r : low + r,
    turn = Array.from({ length: n + 1 }, (_, i): [number, number] => [m - r * Math.cos((i * Math.PI) / n), c + (up ? 1 : -1) * r * Math.sin((i * Math.PI) / n)])
  return [[m - r, up ? low : high], ...turn, [m + r, up ? low : high]]
}
function tube(f: Face, m: number, r: number, low: number, high: number, up: boolean, d: number, D: number, n: number, glass: number, close: boolean) {
  const { g, at } = f,
    lip = 0.075,
    out = rounded(m, r, low, high, up, n),
    within = rounded(m, r - lip, low + (up ? 0 : lip), high - (up ? lip : 0), up, n)
  for (let i = 1; i < out.length; i++) {
    const [a, b, p, q] = [out[i - 1], out[i], within[i - 1], within[i]]
    g.quad(at(...a, D), at(...b, D), at(...b, d), at(...a, d), yellow)
    g.quad(at(...a, d), at(...b, d), at(...q, d), at(...p, d), yellow)
    g.quad(at(...p, d), at(...q, d), at(...q, glass), at(...p, glass), yellow)
  }
  // The straight end, open only where the arch stands on the ground.
  if (!up) {
    const [a, b, p, q] = [out[0], out[out.length - 1], within[0], within[within.length - 1]]
    g.quad(at(...a, D), at(...b, D), at(...b, d), at(...a, d), yellow)
    g.quad(at(...a, d), at(...b, d), at(...q, d), at(...p, d), yellow)
  }
  if (!close) return
  // One sheet of glass: every strip of it shares one pane's tilt.
  for (let i = 1; i <= (within.length - 1) / 2; i++) {
    const [a, b] = [within[i - 1], within[within.length - i]],
      [p, q] = [within[i], within[within.length - 1 - i]]
    if (Math.abs(a[1] - p[1]) < 1e-4) continue
    const quad = a[1] < p[1] ? [a, b, q, p] : [p, q, b, a]
    g.quad(...(quad.map((v) => at(...v, glass)) as [V, V, V, V]), 0x2a3438)
    const cell = (h: number) => 0.1 + (0.8 * (h - low)) / (high - low),
      side = (t: number) => -10000 + 4642 + 0.1 + (0.8 * (t - m + r)) / (2 * r)
    g.uv.splice(-8, 8, ...quad.flatMap(([t, h]) => [side(t), cell(h)]))
  }
}
/** The arch that stands on the ground before the smaller hall: a yellow lobby with doors near its front, under a bay of plain stone. */
function standing(s: Stage, f: Face, m: number, lo: number, doors: (m: number, w: number, d: number) => void) {
  const { half, out } = box[s.b.id],
    top = lo + 6.1,
    d = out - 0.24
  tube(f, m, half, lo - 0.3, top, true, out, -blanton.walk, s.near ? 14 : 6, d, false)
  doors(m, 2 * half - 0.3, d)
  const { g, at } = f,
    r = half - 0.075,
    path = rounded(m, r, lo + 3.06, top - 0.075, true, s.near ? 14 : 6)
  for (let i = 1; i <= (path.length - 1) / 2; i++) {
    const [a, b, q, p] = [path[i - 1], path[path.length - i], path[path.length - 1 - i], path[i]]
    if (Math.abs(a[1] - p[1]) < 1e-4) continue
    // A pane to each side of the middle bar.
    for (const k of [0, 1]) {
      const pane: [number, number][] = k ? [[m, a[1]], b, q, [m, p[1]]] : [a, [m, a[1]], [m, p[1]], p]
      g.quad(...(pane.map((v) => at(...v, d)) as [V, V, V, V]), 0x2a3438)
      g.uv.splice(-8, 8, ...pane.flatMap(([t, h]) => [-10000 + 4650.9 + k * 0.2 + (0.8 * (t - m)) / r, 0.1 + (0.8 * (h - lo - 3.06)) / 3.1]))
    }
  }
  bar(f, 0x35383a, m - 0.04, m + 0.04, lo + 3.06, top - 0.1, d + 0.02)
  // The bay rests on the crown of the arch and runs up to the steel.
  const [l, u, y, e] = [m - half + 0.04, m + half - 0.04, top - 0.02, 1.2]
  skin(f, 'stone', lime, l, u, y, cornice, e)
  for (const t of [l, u]) g.quad(at(t, y, 0), at(t, y, e), at(t, stone, e), at(t, stone, 0), tint(lime, 0.86))
  g.quad(at(l, y, 0), at(u, y, 0), at(u, y, e), at(l, y, e), tint(lime, 0.95))
  for (const [h, H, k] of [[cornice, 42.5, 0.12], [42.5, 42.95, 0.26], [42.95, stone, 0.42]]) ledge(f, pale, l - (k > 0.2 ? k - 0.12 : 0), u + (k > 0.2 ? k - 0.12 : 0), h, H, e + k)
}

/** A carved panel in a grey border: slabs scored with straight lines, in a pattern of our own. */
function carved(f: Face, m: number, near: boolean, turn: number) {
  const [l, r, y, Y] = [m - 2.95, m + 2.95, 35.5, 41.95]
  if (near) {
    for (const [t, T, h, H] of [[l, r, y, y + 0.12], [l, r, Y - 0.12, Y], [l, l + 0.12, y, Y], [r - 0.12, r, y, Y]]) bar(f, band, t, T, h, H)
    const e = 0.5
    for (const [t, T, h, H] of [[l + e, r - e, y + e, y + e + 0.07], [l + e, r - e, Y - e - 0.07, Y - e], [l + e, l + e + 0.07, y + e, Y - e], [r - e - 0.07, r - e, y + e, Y - e]]) bar(f, band, t, T, h, H, 0.035)
  }
  const [a, b, c, d] = [l + 0.57, r - 0.57, y + 0.57, Y - 0.57]
  bar(f, 0xc9b99a, a, b, c, d, 0.02)
  if (!near) return
  const at = (u: number, v: number): [number, number] => [a + (b - a) * u, c + (d - c) * v]
  const line = (u: number, v: number, U: number, W: number) => scratch(f, ...at(u, v), ...at(U, W))
  for (const k of [0.25, 0.5, 0.75]) {
    line(k, 0, k, 1)
    line(0, k, 1, k)
  }
  const flip = (u: number, v: number): [number, number] => [turn & 1 ? 1 - u : u, turn & 2 ? 1 - v : v]
  for (const [p, q] of [[[0, 0], [1, 1]], [[0, 0.5], [0.5, 0]], [[0.25, 1], [1, 0.25]], [[0, 0.75], [0.75, 0]], [[0.5, 1], [0.5, 0.25]], [[0.25, 0.25], [1, 0.5]], [[0, 0.25], [0.5, 1]]] as [Point, Point][])
    line(...flip(...p), ...flip(...q))
}
function scratch(f: Face, t: number, h: number, T: number, H: number) {
  const l = Math.hypot(T - t, H - h) || 1,
    u = ((H - h) / l) * 0.018,
    v = ((T - t) / l) * 0.018
  f.g.quad(f.at(t + u, h - v, 0.03), f.at(T + u, H - v, 0.03), f.at(T - u, H + v, 0.03), f.at(t - u, h + v, 0.03), 0x97876d)
}
/** A tall dark window in a steel frame, or a small one in a frame of grey stone. */
function light(s: Stage, f: Face, m: number, w: number, y: number, Y: number, key: number, cols: number, transom?: number) {
  const metal = transom !== undefined
  if (s.near) {
    if (!metal) for (const [t, T, h, H] of [[m - w / 2 - 0.16, m + w / 2 + 0.16, y - 0.2, y], [m - w / 2 - 0.16, m + w / 2 + 0.16, Y, Y + 0.16], [m - w / 2 - 0.16, m - w / 2, y, Y], [m + w / 2, m + w / 2 + 0.16, y, Y]]) bar(f, band, t, T, h, H, 0.05)
    reveal(f, metal ? 0x4d5052 : 0x9a8d83, m - w / 2, m + w / 2, y, Y, 0.012, 0.06)
  }
  pane(f, dusk, m - w / 2, m + w / 2, y, Y, 0.02, cols, 0, 4600 + (key % 100))
  if (!s.near) return
  for (let k = 0; k <= cols; k++) bar(f, 0x35383a, m - w / 2 + (k * w) / cols - 0.035, m - w / 2 + (k * w) / cols + 0.035, y, Y, 0.045)
  if (transom) bar(f, 0x35383a, m - w / 2, m + w / 2, transom - 0.05, transom + 0.05, 0.05)
}

/** Where the leaders come down a wall and what stands between them, from the corner of the boulevard and the patio. */
function rhythm(b: Building, side: Side, L: number) {
  if (isLarge(b)) {
    if (side === 'patio') return { drains: [4.8, 12.55, 31.4, 38.85, 46.3, 53.75], panels: [8.8, 16.27, 27.7, 35.15, 42.6, 50], corners: [2.7, 55.6] }
    const n = Math.round((L - 10.2) / 7.44),
      w = (L - 10.2) / n
    return { drains: Array.from({ length: n + 1 }, (_, k) => 5.1 + k * w), panels: Array.from({ length: n }, (_, k) => 5.1 + (k + 0.5) * w), corners: [2.7, L - 2.7] }
  }
  if (side === 'patio') return { drains: [5.25, 12.8, 20.4, 26, 33.25, 40.65, 48.05], panels: [], corners: [] }
  const n = Math.round((L - 10.2) / 7.4),
    w = (L - 10.2) / n
  return { drains: Array.from({ length: n + 1 }, (_, k) => 5.1 + k * w), panels: Array.from({ length: n }, (_, k) => 5.1 + (k + 0.5) * w), corners: [2.75, L - 2.75] }
}

/** One wall of either hall. */
function side(s: Stage, f: Face, i: number) {
  const { b, near } = s,
    which = sideOf(b, i),
    L = f.length,
    large = isLarge(b),
    on = (t: number) => along(b, which, L, t),
    [lo] = slope(s, f),
    { drains, panels: bays, corners } = rhythm(b, which, L)
  if (which === 'patio') arcade(s, f, which)
  else {
    let [t, T] = [0, L]
    if (which === 'street') {
      arcade(s, f, which)
      const w = blanton.walk + 0.2
      ;[t, T] = on(0) < on(1) ? [w, L] : [0, L - w]
    }
    skin(f, 'stone', lime, t, T, lo - 0.6, head + 0.3)
    bar(f, band, t, T, lo - 0.6, 31.2, 0.02)
    bar(f, band, t, T, spring - 0.25, spring, 0.04)
    if (large && which === 'street') {
      // Two pairs of doors in grey metal, and one the colour of the stone.
      for (const [m, w, c] of [[7.6, 1.6, 0x66727b], [10.4, 1.6, 0x66727b], [16.5, 1.8, 0xc2b698]]) {
        bar(f, c, on(m) - w / 2, on(m) + w / 2, lo - 0.1, spring - 0.25, 0.06)
        if (near) bar(f, tint(c, 0.6), on(m) - 0.02, on(m) + 0.02, lo - 0.1, spring - 0.25, 0.07)
      }
    } else if (!large)
      for (const m of bays) light(s, f, on(m), 1.9, 31.75, spring - 0.45, i * 11 + Math.round(m), 2)
  }
  skin(f, 'stone', lime, 0, L, head + 0.3, stone)
  if (large) {
    bays.forEach((m, k) => carved(f, on(m), near, k + i))
    corners.forEach((m, k) => light(s, f, on(m), 2.7, 37.25, 43.35, i * 7 + k, 2, 38.8))
    if (which === 'patio') hanging(s, f, on(box[b.id].at))
  } else {
    const above = which === 'patio' ? openArches(b, which).map((t) => [t, 1.6, 1.6]) : [...corners.map((t) => [t, 1.6, 1.6]), ...bays.map((t) => [t, 3.9, 1.95])]
    above.forEach(([t, w, v], k) => {
      light(s, f, on(t), w, 40.6, 43.35, i * 17 + k, w > 2 ? 4 : 2)
      light(s, f, on(t), v, 36.5, 38.8, i * 19 + k, 2)
      if (!near) return
      // Scored slabs between the two windows.
      bar(f, 0xc9b99a, on(t) - v / 2, on(t) + v / 2, 39.05, 40.3, 0.02)
      scratch(f, on(t) - v / 2, 39.05, on(t) + v / 2, 40.3)
      scratch(f, on(t) + v / 2, 39.05, on(t) - v / 2, 40.3)
    })
  }
  // The stone steps out below the steel.
  if (near) {
    const gaps = [...corners.map((m) => [on(m), 1.5]), ...(large ? [] : openArches(b, which).map((m) => [on(m), 1])), ...(large ? [] : bays.map((m) => [on(m), 2.15]))].sort((p, q) => p[0] - q[0])
    let t = 0
    for (const [m, r] of [...gaps, [L + 1, 1]]) {
      if (m - r > t + 0.05) for (const [y, Y, d] of [[cornice, 42.5, 0.12], [42.5, 42.95, 0.26], [42.95, stone, 0.42]]) ledge(f, pale, t, Math.min(L, m - r), y, Y, d)
      t = m + r
    }
    for (const m of drains) bar(f, 0x54493f, on(m) - 0.05, on(m) + 0.05, head + 0.35, cornice, 0.03)
  }
  bar(f, steel, 0, L, stone, 44.05, 0.05)
  roofEdge(s, f, i, drains.map(on), (large ? bays : [...bays, ...corners]).map(on))
}
/** The window that hangs over the doorway of the larger hall. */
function hanging(s: Stage, f: Face, m: number) {
  const { half, out, foot, top } = box[s.b.id]
  tube(f, m, half, foot!, top, false, out, 0, s.near ? 16 : 8, out - 0.05, true)
  if (!s.near) return
  lettering(f, 'BLANTON', m, top - 0.75, out - 0.02, 0.26, 0xe9e7df)
  lettering(f, 'MUSEUM OF ART', m, top - 1.08, out - 0.02, 0.14, 0xe9e7df)
  lettering(f, 'GALLERIES', m, spring - 0.02, 0.03, 0.2, 0x6b635c)
}
/** Red-brown boards under the roof, on steel brackets, with a dark edge. */
function roofEdge(s: Stage, f: Face, i: number, pairs: number[], single: number[]) {
  const { b, g, near } = s,
    { at } = f,
    o = outline(b),
    w = museumWall(b),
    j = (i + 1) % o.length,
    n = near ? 9 : 1,
    under = (k: number, [x, z]: Point, [X, Z]: Point): V => [x + (X - x) * k, 44.02 - 0.03 * k, z + (Z - z) * k]
  for (let k = 0; k < n; k++) {
    const [p, q] = [k / n, (k + 1) / n]
    g.quad(under(p, w[i], o[i]), under(p, w[j], o[j]), under(q, w[j], o[j]), under(q, w[i], o[i]), tint(boards, near ? [1, 0.93, 1.05, 0.97, 1.03, 0.91, 1.06, 0.95, 1][k] : 1))
  }
  g.quad([o[i][0], 43.93, o[i][1]], [o[j][0], 43.93, o[j][1]], [o[j][0], eave + 0.02, o[j][1]], [o[i][0], eave + 0.02, o[i][1]], steel)
  if (!near) return
  const out = Math.abs(Math.min(...[o[i], o[j]].map(([x, z]) => (x - w[i][0]) * (at(0, 0, 1)[0] - at(0, 0, 0)[0]) + (z - w[i][1]) * (at(0, 0, 1)[2] - at(0, 0, 0)[2])))) - 0.12
  for (const t of [...pairs.flatMap((t) => [t - 0.36, t + 0.36]), ...single]) {
    const [l, r] = [t - 0.09, t + 0.09]
    for (const c of [l, r]) g.quad(at(c, 43.05, 0.3), at(c, 43.72, out), at(c, 44, out), at(c, 44, 0.3), steel)
    g.quad(at(l, 43.05, 0.3), at(r, 43.05, 0.3), at(r, 43.72, out), at(l, 43.72, out), tint(steel, 0.8))
  }
}

export function museum(s: Stage) {
  const { b, g } = s,
    walls = museumWall(b)
  walls.forEach((_, i) => side(s, edgeFace(g, walls, i), i))
  crown(s)
  if (!isLarge(b)) return
  patio(g, s.ground, s.near)
  if (!s.near) for (const p of petals) shape(g, s.ground, p, 12, 0xcfc5ad, false)
}
/** A tiled hip roof over any four-sided plan, its ridge along the long axis. */
function crown({ b, g, near }: Stage) {
  const { slope: tiles, band: over, flat, top } = museumRoof(b),
    clay = roofTone(b.id) ?? 0x7d5a4d,
    metal = 0x3f4147
  slopes(g, tiles, (k) => tint(clay, [1, 0.92, 0.96, 0.9][k % 4]), true)
  if (!over) {
    curb(g, flat, blanton.eave + 2, top, tint(metal, 0.8))
    g.cap(tiles.i, tiles.Y, tint(clay, 0.96))
    g.cap(flat, top, metal)
    // A flat wedge between the two leaves of metal.
    if (near) g.cap([[174.4, -727.8], [178.9, -727], [172.4, -705.4]], top + 0.06, 0x85868a)
    return
  }
  // A band of glass runs round the top of the tiles.
  const ring = facing(tiles.i)
  ring.forEach((_, i) => {
    const f = edgeFace(g, ring, i),
      n = Math.round(f.length / 1.6)
    bar(f, tint(metal, 0.8), 0, f.length, tiles.Y - 0.3, over.y, 0)
    pane(f, 0x4b5b62, 0.2, f.length - 0.2, tiles.Y + 0.28, over.y - 0.22, 0.03, n, 0, 4660)
    if (near) for (let k = 0; k <= n; k++) bar(f, 0xb9b7ae, 0.2 + (k * (f.length - 0.4)) / n - 0.05, 0.2 + (k * (f.length - 0.4)) / n + 0.05, tiles.Y + 0.28, over.y - 0.22, 0.05)
  })
  slopes(g, over, (k) => tint(metal, [1, 0.94, 0.97, 0.92][k % 4]), false)
  curb(g, flat, top, over.Y, 0x8d8e8f, true)
  g.cap(flat, top, 0xa9a7a3)
  // White machines stand along the four sides of the well and ducts cross it.
  const north = flat.reduce((m, [x, z], i) => (x + z < flat[m][0] + flat[m][1] ? i : m), 0),
    [a, c] = [flat[north], flat[(north + 2) % 4]],
    [d, e] = [flat[(north + 1) % 4], flat[(north + 3) % 4]],
    [w, o] = d[0] < e[0] ? [d, e] : [e, d]
  const at = (u: number, v: number): Point => [0, 1].map((k) => (a[k] * (1 - u) + o[k] * u) * (1 - v) + (w[k] * (1 - u) + c[k] * u) * v) as Point
  const white = 0xd8d6d0
  const unit = (u: number, v: number, l: number, h: number, deep: number) => {
    const [x, z] = at(u, v)
    g.box(white, x, top + h / 2, z, l, h, deep, -0.09)
  }
  for (const v of [0.14, 0.36, 0.58, 0.8]) {
    unit(0.09, v, 3.6, 3.8, 2.8)
    unit(0.91, v, 3.6, 3.8, 2.8)
  }
  for (const u of [0.24, 0.41, 0.58, 0.75]) {
    unit(u, 0.07, 3, 3.2, 2.8)
    unit(u, 0.93, 3, 3.2, 2.8)
  }
  if (near)
    for (const [i, v] of [0.24, 0.36, 0.48, 0.6, 0.72].entries()) {
      const [p, q] = [at(0.2, v + (i % 2 ? 0.06 : -0.03)), at(0.8, v + (i % 2 ? -0.03 : 0.06))]
      g.box(white, (p[0] + q[0]) / 2, top + 2.2, (p[1] + q[1]) / 2, Math.hypot(q[0] - p[0], q[1] - p[1]), 1.3, 1.5, -Math.atan2(q[1] - p[1], q[0] - p[0]))
    }
}

/** One canopy: a stem that widens like a trumpet into a shell with a swaying rim. */
function shape(g: Batch, ground: Ground, [x, z]: Point, n: number, color: number, fine: boolean) {
  const y = ground(x, z) - 0.15,
    { profile, radius, sway, turn } = petal,
    rows = [[profile[0][0], y, reach[0] - profile[0][1] + y], ...profile.map(([r, h], i) => [r, h, reach[i]])].filter((_, i, all) => fine || i % 3 === 0 || i === all.length - 1),
    first = g.pos.length / 3
  for (const [r, h, s] of rows)
    for (let k = 0; k <= n; k++) {
      const a = (k * 2 * Math.PI) / n
      g.vertex(x + r * Math.cos(a), h + sway * (r / radius) ** 2 * Math.cos(2 * (a + Math.PI / 2 - turn)), z + r * Math.sin(a), color, fine ? (k * panels) / n : 0, fine ? s : 0)
    }
  for (let j = 1; j < rows.length; j++)
    for (let k = 0; k < n; k++) {
      const a = first + (j - 1) * (n + 1) + k,
        b = a + n + 1
      g.idx.push(a, a + 1, b + 1, a, b + 1, b)
    }
}
/** All twelve canopies as seen from near by, for the pierced material. */
export function canopies(g: Batch, ground: Ground) {
  for (const p of petals) shape(g, ground, p, 36, 0xd6ccb4, true)
}

/** A sheet on the ground, bent where the ground bends. */
function sheet(g: Batch, ground: Ground, ring: Point[], lift: number, paint: (x: number, z: number) => [number, number, number]) {
  for (const t of ShapeUtils.triangulateShape(ring.map(([x, z]) => new Vector2(x, z)), []))
    for (const q of drape(t.map((i) => ring[i]), 10)) {
      const k = g.pos.length / 3,
        turn = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0])
      for (const [x, z] of q) {
        const [c, u, v] = paint(x, z)
        g.vertex(x, ground(x, z) + lift, z, c, u, v)
      }
      for (let i = 2; i < q.length; i++) g.idx.push(k, ...(turn < 0 ? [k + i - 1, k + i] : [k + i, k + i - 1]))
    }
}
const beds = [...mulch, ...driveBeds]
const [cos, sin] = [Math.cos(0.29), Math.sin(0.29)]
/** The paving, beds and low walls between the two halls. */
function patio(g: Batch, ground: Ground, near: boolean) {
  const grain = (c: number, from: number) => (x: number, z: number): [number, number, number] => [c, from + (x - 140), z + 780]
  for (const p of [...walks, ...driveWalks]) sheet(g, ground, p, 0.06, grain(0xb7b0a0, 11000))
  sheet(g, ground, drive, 0.058, grain(0xa39d90, 11000))
  sheet(g, ground, court, 0.06, grain(0x85868a, 11000))
  sheet(g, ground, gravel, 0.062, grain(0xb9a88b, 22100))
  for (const { p } of mulch) sheet(g, ground, p, 0.055, grain(0x4d3b2d, 22100))
  for (const { p } of driveBeds) sheet(g, ground, p, 0.075, grain(0x4d3b2d, 22100))
  for (const p of slabs) sheet(g, ground, p, 0.064, grain(0xb3a892, 11000))
  if (!near) return
  flags(g, ground)
  for (const line of kerbs)
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]],
        [x, z] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
        f = wall(g, a, b, ground(x, z))
      f.box(0xcabfa9, f.m, 0.1, 0, f.length + 0.1, 0.3, 0.2)
    }
  for (const line of combs)
    for (let i = 1; i < line.length; i++) {
      const [[x, z, h], [X, Z, H]] = [line[i - 1], line[i]],
        f = wall(g, [x, z], [X, Z], 0),
        lo = Math.min(ground(x, z), ground(X, Z)) - 0.2,
        n = Math.max(1, Math.round(f.length / 0.16)),
        half = combThick / 2,
        top = (t: number) => h + ((H - h) * t) / f.length
      // Upright ribs, like the teeth of a comb.
      for (const s of [-1, 1])
        for (let k = 0; k < n; k++) {
          const [t, m, T] = [k, k + 0.62, k + 1].map((v) => (v * f.length) / n)
          g.quad(f.at(t, lo, s * half), f.at(m, lo, s * half), f.at(m, top(m), s * half), f.at(t, top(t), s * half), 0xd6ccb6)
          g.quad(f.at(m, lo, s * half), f.at(T, lo, s * half), f.at(T, top(T), s * half), f.at(m, top(m), s * half), 0xb9af9a)
        }
      g.quad(f.at(-0.06, h, half), f.at(f.length + 0.06, H, half), f.at(f.length + 0.06, H, -half), f.at(-0.06, h, -half), 0xdbd2bd)
    }
  // The museum's name stands on the wall at the corner of the patio.
  const name = wall(g, [192.35, -671.85], [195.75, -669.5], 0)
  lettering(name, 'BLANTON', name.m, 31.44, 0.2, 0.52, 0xeeebe2, undefined, 0.62)
  // The line below is fixed to its face, which turns between the words.
  for (const [word, p, q, end] of [['MUSEUM', [192.7, -671.7], [194.2, -670.4], true], ['OF ART', [194.2, -670.4], [197.6, -668.5], false]] as [string, Point, Point, boolean][]) {
    const f = wall(g, p, q, 0)
    lettering(f, word, end ? f.length - 1.02 : 1.02, 30.88, combThick / 2 + 0.05, 0.29, 0xf7f5ee, undefined, 0.62)
  }
  decks(g, ground)
  chairs(g, ground)
  palmettos(g, ground)
}
/** Large slabs of limestone, each its own tone, laid askew over the paving. */
function flags(g: Batch, ground: Ground) {
  const tones = [0xb9ad95, 0xa89d8a, 0xc4b99f, 0xb0a58d, 0x9f968a, 0xbdb097, 0xc9bda2]
  for (const ring of slabs)
    for (let i = -40; i < 40; i++)
      for (let j = -30; j < 30; j++) {
        const [w, h] = [2.05, 1.3],
          u = i * w + (j & 1 ? w * 0.42 : 0),
          v = j * h
        const c = [[0, 0], [w, 0], [w, h], [0, h]].map(([a, b]): Point => [200 + (u + a - 0.03) * cos - (v + b) * sin, -690 + (u + a) * sin + (v + b - 0.03) * cos])
        const m: Point = [(c[0][0] + c[2][0]) / 2, (c[0][1] + c[2][1]) / 2]
        if (![m, ...c].every(([x, z]) => inBed(x, z, ring))) continue
        const small = c.map(([x, z]): V => {
          const [a, b] = [m[0] + (x - m[0]) * 0.975, m[1] + (z - m[1]) * 0.965]
          return [a, ground(a, b) + 0.071, b]
        }) as [V, V, V, V]
        g.quad(...small, tones[hash(i + ',' + j) % tones.length])
        g.uv.splice(-8, 8, ...small.flatMap(([x, , z]) => [11000 + (x - 140), z + 780]))
      }
}
/** The wooden platforms: upright boards round the edge and level ones on top. */
function decks(g: Batch, ground: Ground) {
  const wood = 0x8a6b4d
  for (const { p, top } of platforms) {
    const ring = facing(p),
      y = Math.min(...ring.map(([x, z]) => ground(x, z))) - 0.2
    ring.forEach((_, i) => {
      const f = edgeFace(g, ring, i),
        n = Math.max(1, Math.round(f.length / 0.28))
      for (let k = 0; k < n; k++) bar(f, tint(wood, [0.74, 0.66, 0.78, 0.7][(k * 7 + i) % 4]), (k * f.length) / n, ((k + 1) * f.length) / n, y, top, 0)
    })
    g.cap(ring, top, 0x94826c)
    // Dark joints between the boards, along the length of the platform.
    const [[a, b], [c, d]] = longSide(ring),
      l = Math.hypot(c - a, d - b),
      [u, v] = [(c - a) / l, (d - b) / l],
      off = ring.map(([x, z]) => (z - b) * u - (x - a) * v)
    for (let k = Math.ceil(Math.min(...off) / 0.29); k * 0.29 < Math.max(...off); k++) {
      const e = k * 0.29,
        cuts = ring.flatMap(([x, z], i) => {
          const j = (i + 1) % ring.length
          if (off[i] < e === off[j] < e) return []
          const w = (e - off[i]) / (off[j] - off[i]),
            [X, Z] = ring[j]
          return [(x + (X - x) * w - a) * u + (z + (Z - z) * w - b) * v]
        }).sort((m, n) => m - n)
      for (let i = 1; i < cuts.length; i += 2) {
        const at = (t: number, h: number): V => [a + u * t - v * (e + h), top + 0.005, b + v * t + u * (e + h)]
        g.quad(at(cuts[i - 1], 0.011), at(cuts[i], 0.011), at(cuts[i], -0.011), at(cuts[i - 1], -0.011), 0x54402f)
      }
    }
  }
}
const longSide = (ring: Point[]): [Point, Point] => {
  const k = longest(ring)
  return [ring[k], ring[(k + 1) % ring.length]]
}
/** Low metal chairs on the lawns, red and green, where the aerial of 2025 has them. */
const seats: [number, number, number, number][] = [
  [202.2, -721.5, 0.4, 0], [203.4, -720.4, 1.5, 0], [202.9, -722.9, -0.6, 0], [208.3, -720.6, 2.2, 0], [208.6, -718.9, 0.9, 0],
  [203.1, -716.4, 0.2, 1], [203.9, -715, 1.7, 1], [197.8, -712.2, 2.6, 1], [198.9, -711.9, -0.4, 1], [199.6, -735.4, 0.3, 0], [193.4, -720.3, 1.1, 0],
]
function chairs(g: Batch, ground: Ground) {
  for (const [x, z, turn, kind] of seats) {
    const y = ground(x, z),
      c = kind ? 0x3f6b57 : 0xb23a30,
      [u, v] = [Math.cos(turn), Math.sin(turn)],
      at = (a: number, b: number, h: number): V => [x + a * u - b * v, y + h, z + a * v + b * u]
    g.quad(at(-0.3, -0.28, 0.36), at(0.3, -0.28, 0.36), at(0.3, 0.26, 0.31), at(-0.3, 0.26, 0.31), c)
    g.quad(at(-0.3, 0.26, 0.31), at(0.3, 0.26, 0.31), at(0.3, 0.5, 0.82), at(-0.3, 0.5, 0.82), c)
    for (const a of [-0.3, 0.3]) {
      g.quad(at(a, -0.26, 0), at(a + 0.03, -0.26, 0), at(a + 0.03, -0.26, 0.55), at(a, -0.26, 0.55), tint(c, 0.8))
      g.quad(at(a, 0.38, 0), at(a + 0.03, 0.38, 0), at(a + 0.03, 0.38, 0.55), at(a, 0.38, 0.55), tint(c, 0.8))
      g.quad(at(a - 0.02, -0.28, 0.55), at(a + 0.05, -0.28, 0.55), at(a + 0.05, 0.42, 0.55), at(a - 0.02, 0.42, 0.55), c)
    }
  }
}
type Plant = { x: number; z: number; kind: number }
let grown: Plant[] | undefined
/** What grows in the beds: a third of it dwarf palmetto, with soft shrubs and grasses between. */
export function plants() {
  if (grown) return grown
  const rng = random(568540)
  grown = beds.flatMap(({ p, many }) => {
    const [X, Z] = [p.map((q) => q[0]), p.map((q) => q[1])],
      [x0, x1, z0, z1] = [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)],
      out: Plant[] = []
    for (let i = 0; i < many * 14 && out.length < many; i++) {
      const [x, z] = [x0 + (x1 - x0) * rng(), z0 + (z1 - z0) * rng()],
        clear = [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].every(([a, b]) => inBed(x + a, z + b, p))
      if (clear && !petals.some(([a, b]) => Math.hypot(a - x, b - z) < 0.6) && out.every((q) => Math.hypot(q.x - x, q.z - z) > 0.75)) out.push({ x, z, kind: Math.floor(rng() * 3) })
    }
    return out
  })
  return grown
}
/** Fans of stiff leaves. */
function palmettos(g: Batch, ground: Ground) {
  for (const { x, z, kind } of plants()) {
    if (kind) continue
    const y = ground(x, z) + 0.04,
      turn = (hash(x + ',' + z) % 628) / 100
    for (let k = 0; k < 9; k++) {
      const a = turn + k * 2.4,
        [u, v] = [Math.cos(a), Math.sin(a)],
        [l, h] = [0.36 + 0.06 * (k % 4), 0.42 + 0.075 * (k % 5)],
        i = g.pos.length / 3
      g.vertex(x + u * 0.05, y, z + v * 0.05, 0x4a5a38)
      g.vertex(x + u * l * 0.8 - v * 0.2, y + h * 0.86, z + v * l * 0.8 + u * 0.2, 0x6d8152)
      g.vertex(x + u * l * 1.25, y + h, z + v * l * 1.25, 0x7f935f)
      g.vertex(x + u * l * 0.8 + v * 0.2, y + h * 0.86, z + v * l * 0.8 - u * 0.2, 0x6d8152)
      g.idx.push(i, i + 1, i + 2, i, i + 2, i + 3)
    }
  }
}
export function blantonShrubs(planting: Planting, ground: Ground) {
  for (const { x, z, kind } of plants()) if (kind) planting.shrub([x, ground(x, z), z], kind === 1 ? 0.5 : 0.38, kind === 1 ? 0.62 : 0.44)
}
