import { ShapeUtils, Vector2 } from 'three'
import type { Point } from './world'
import type { Ground } from './lavacaDetails'
import { hash, type Batch, type V } from './mesh'
import { capitals } from './capitals'
import { drape } from './eastAvenueGround'
import { inBed, pitch } from './creekBeds'
import { siteFrame } from './siteFrame'
import { bank } from './stands'
import { corners, goalBack, pairs, sports } from './sportsPlan'
import { parkWorks } from './parks'
import { confluenceWorks } from './confluence'
import { lbjWorks } from './lbj'
import { stadiumWorks } from './stadium'
import { groundsWorks } from './stadiumGrounds'
import { substation } from './substation'
import { yard } from './substationPlan'
import { unionWorks } from './unionArt'

// Sports grounds as they stand today: turf and tracks, courts with their nets
// and hoops, greens, diamonds, fences and light masts. Filed under the 240 m
// cell that draws it, like the works beside the freeway.
type Work = (g: Batch, ground: Ground, near: boolean, bare: Ground) => void
let works: Map<string, Work[]> | undefined
const size = 240
const keyOf = (x: number, z: number) => `${Math.floor(x / size)},${Math.floor(z / size)}`
const file = (x: number, z: number, work: Work) => {
  const k = keyOf(x, z)
  works!.set(k, [...(works!.get(k) ?? []), work])
}
/** `bare` is the ground without its decks and bridges. */
export function playing(x: number, z: number, g: Batch, ground: Ground, near: boolean, bare: Ground) {
  if (!works) collect()
  for (const work of works!.get(keyOf(x, z)) ?? []) work(g, ground, near, bare)
}

const line = 0xd9dcd2
// Colour and height above the ground: what is painted on lies above what it covers.
const surfaces: Record<string, [number[], number]> = {
  turf: [[0x4a5f45, 0x4d6348], 0.08],
  grass: [[0x4b6340, 0x4e6643], 0.084],
  lawn: [[0x7c8052, 0x787c4e], 0.076],
  track: [[0x7f574c, 0x7b5449, 0x835b50], 0.072],
  court: [[0x67785f, 0x64745c], 0.075],
  wall: [[0x4d5a4c], 0.078],
  slab: [[0xb3aca0, 0xaca599, 0xb8b1a5], 0.075],
  sand: [[0xb9aa8c, 0xb5a587, 0xbeaf91], 0.082],
  dirt: [[0x937761, 0x8d725c], 0.076],
  fairway: [[0x6d7a4b, 0x697647], 0.072],
  green: [[0x5f7a50, 0x5c764d], 0.082],
  tee: [[0x647b4e], 0.082],
  water: [[0x27424b], 0.08],
  blue: [[0x505c6e, 0x4d596b], 0.09],
  gravel: [[0xada18d, 0xa79b88, 0xb3a895], 0.079],
  mulch: [[0x8a6a50, 0x83654c, 0x907056], 0.076],
  granite: [[0xa8906f, 0xa28b6b, 0xae9675], 0.077],
  rubber: [[0x3d403f, 0x414443], 0.08],
  play: [[0x5d6883, 0x616c87], 0.081],
  leaf: [[0x71906a], 0.081],
  maze: [[0x86766b, 0x807066], 0.08],
  tar: [[0x5b5a58, 0x575655], 0.07],
  bike: [[0x8f5442, 0x88503f], 0.08],
  yellow: [[0xc9a227], 0.08],
  pit: [[0x7b7870, 0x75726a], 0.1],
}
const middle = (q: Point[]): Point => [q.reduce((s, p) => s + p[0], 0) / q.length, q.reduce((s, p) => s + p[1], 0) / q.length]

/** The ground as it is drawn: in a bed, two flat triangles to every 2.5 m. */
const drawn = (ground: Ground) => (x: number, z: number) => {
  if (!inBed(x, z)) return ground(x, z)
  const [a, b] = [Math.floor(x / pitch) * pitch, Math.floor(z / pitch) * pitch],
    [s, t] = [(x - a) / pitch, (z - b) / pitch],
    [p, q] = [ground(a, b + pitch), ground(a + pitch, b)]
  if (s + t < 1) return ground(a, b) * (1 - s - t) + q * s + p * t
  return ground(a + pitch, b + pitch) * (s + t - 1) + p * (1 - s) + q * (1 - t)
}
/** Lay an outline on the ground, cut where the ground bends. */
function lay(g: Batch, ground: Ground, near: boolean, ring: Point[], kind: string, more = 0) {
  const [colours, up] = surfaces[kind],
    // Far off the ground itself is drawn more coarsely.
    lift = up + more + (near ? 0 : 0.16)
  const seen = new Map<string, number>(),
    height = drawn(ground)
  const put = ([x, z]: Point) => {
    const k = x.toFixed(2) + ',' + z.toFixed(2)
    let i = seen.get(k)
    if (i === undefined) {
      seen.set(k, (i = g.pos.length / 3))
      g.vertex(x, height(x, z) + lift, z, colours[hash(`${Math.round(x / 7)}/${Math.round(z / 7)}`) % colours.length])
    }
    return i
  }
  const p = ring.map(([x, z]) => new Vector2(x, z))
  for (const t of ShapeUtils.triangulateShape(p, [])) {
    const [a, b, c] = t.map((i) => ring[i]),
      turn = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    if (Math.abs(turn) < 1e-6) continue
    for (const q of drape(turn < 0 ? [a, b, c] : [a, c, b], 10))
      for (const r of near && inBed(...middle(q)) ? drape(q, pitch) : [q]) {
        const k = r.map(put)
        for (let n = 2; n < k.length; n++) if (k[0] !== k[n - 1] && k[n - 1] !== k[n] && k[n] !== k[0]) g.idx.push(k[0], k[n - 1], k[n])
      }
  }
}

type Frame = ReturnType<typeof siteFrame>
/** Paint and fixtures in the frame of one pitch: u along it, v across. */
function marker(g: Batch, soil: Ground, f: Frame, lift = 0.11) {
  const ground = drawn(soil)
  const at = (u: number, v: number, h = lift): V => {
    const [x, z] = f.point(u, v)
    return [x, ground(x, z) + h, z]
  }
  /** A painted line that follows the folds of the ground; `over` runs it past its ends, to close a bend. */
  function stroke(u: number, v: number, U: number, V: number, wide = 0.08, c = line, over = 0) {
    const l = Math.hypot(U - u, V - v),
      [a, b] = [((U - u) / l) * wide, ((V - v) / l) * wide],
      ring = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([s, t]) => f.point((s < 0 ? u : U) + a * over * s - (b * t) / 2, (s < 0 ? v : V) + b * over * s + (a * t) / 2))
    for (const q of drape(ring, 10))
      for (const r of inBed(...middle(q)) ? drape(q, pitch) : [q]) {
        const start = g.pos.length / 3
        for (const [x, z] of r) g.vertex(x, ground(x, z) + lift, z, c)
        for (let n = 2; n < r.length; n++) g.idx.push(start, start + n - 1, start + n)
      }
  }
  const box = (u: number, v: number, U: number, V: number, wide?: number, c?: number) => {
    stroke(u, v, U, v, wide, c, 0.5)
    stroke(u, V, U, V, wide, c, 0.5)
    stroke(u, v, u, V, wide, c)
    stroke(U, v, U, V, wide, c)
  }
  function arc(u: number, v: number, r: number, from = 0, to = Math.PI * 2, wide?: number, n = 20) {
    for (let k = 0; k < n; k++) {
      const [s, t] = [from + ((to - from) * k) / n, from + ((to - from) * (k + 1)) / n]
      stroke(u + r * Math.cos(s), v + r * Math.sin(s), u + r * Math.cos(t), v + r * Math.sin(t), wide)
    }
  }
  /** Letters and numbers painted flat, to be read from the side that v runs towards. */
  function word(text: string, u: number, v: number, high: number, wide: number, way: 1 | -1 = 1, along: 'u' | 'v' = 'u', c = line) {
    const s = high / 6
    for (let i = 0; i < text.length; i++)
      for (const run of (figures[text[i]] ?? capitals[text[i]] ?? '').split(' '))
        for (let j = 2; j < run.length; j += 2) {
          const place = (k: number): Point => {
            const a = way * ((i - (text.length - 1) / 2) * high * 0.95 + (Number(run[k]) - 2) * s),
              b = way * (3 - Number(run[k + 1])) * s
            return along === 'u' ? [u + a, v + b] : [u - b, v + a]
          }
          stroke(...place(j - 2), ...place(j), wide, c, 0.21)
        }
  }
  const pole = (c: number, u: number, v: number, high: number, r: number, n = 6) => {
    const [x, y, z] = at(u, v, 0)
    g.cyl(c, x, y + high / 2 - 0.1, z, r, high + 0.2, 0, 0, n)
  }
  const beam = (c: number, u: number, h: number, v: number, w: number, t: number, d: number) => g.box(c, ...at(u, v, h), w, t, d, -f.angle)
  return { at, stroke, box, arc, word, pole, beam }
}
const figures: Record<string, string> = { '0': '010516364541301001', '1': '142620 1030', '2': '05163645440040', '3': '06364543334241403000 1333', '4': '4046 460242', '5': '460603334241301001' }

function net(m: ReturnType<typeof marker>, g: Batch, half: number, low: number, high: number, posts: number, far = 0) {
  for (const s of [-1, 1]) m.pole(0x2f3534, far, s * half, high + 0.08, posts)
  const row = (a: number, b: number, c: number) => {
    const [p, q, P, Q] = [m.at(far, -half, a), m.at(far, half, a), m.at(far, half, b), m.at(far, -half, b)]
    g.quad(p, q, P, Q, c)
  }
  row(high - 0.07, high, line)
  // Cords, so that one sees through it.
  for (let h = low; h < high - 0.1; h += 0.15) row(h, h + 0.018, 0x3b413f)
  for (let v = -half; v < half; v += 0.45) {
    const [p, q, P, Q] = [m.at(far, v, low), m.at(far, v + 0.018, low), m.at(far, v + 0.018, high), m.at(far, v, high)]
    g.quad(p, q, P, Q, 0x3b413f)
  }
}

const pitches: Record<string, (g: Batch, ground: Ground, near: boolean, f: Frame, l: number, w: number) => void> = {
  football(g, ground, near, f, l, w) {
    const m = marker(g, ground, f, near ? 0.105 : 0.3),
      end = 54.86,
      side = 24.38,
      yard = 0.9144
    // The white border, the field, and the coaches' boxes.
    for (const s of [-1, 1]) {
      m.stroke(-l, s * ((w + side) / 2), l, s * ((w + side) / 2), w - side, 0xbfc3bb)
      m.stroke(s * ((l + end) / 2), -side, s * ((l + end) / 2), side, l - end, 0xbfc3bb)
      m.stroke(-25 * yard, s * (w + 0.8), 25 * yard, s * (w + 0.8), 1.5, 0x9fa6a4)
      m.word('AISD', s * 50 + 0, 0, 3.6, near ? 0.62 : 0.8, s as 1 | -1, 'v', 0xc4c8c0)
    }
    for (let k = -10; k <= 10; k++) if (near || k % 2 === 0) m.stroke(k * 5 * yard, -side, k * 5 * yard, side, near ? 0.15 : 0.3)
    if (near) {
      for (let k = -49; k < 50; k++) if (k % 5) for (const v of [-8.13, 8.13]) m.stroke(k * yard, v - 0.3, k * yard, v + 0.3, 0.1)
      for (let k = -4; k <= 4; k++) for (const s of [-1, 1] as const) m.word(String(50 - Math.abs(k) * 10), k * 10 * yard, s * 15.2, 1.83, 0.24, s, 'u', 0xc4c8c0)
    }
    // Goals: 7.1 m between the uprights, the bar 3 m up.
    for (const s of [-1, 1]) {
      const u = s * (l + goalBack)
      m.pole(0xc9a227, u, 0, 3.05, 0.09)
      m.beam(0xc9a227, u - s * 0.75, 3.05, 0, 1.5, 0.13, 0.13)
      m.beam(0xc9a227, u - s * 1.5, 3.05, 0, 0.12, 0.12, 7.1)
      for (const v of [-3.55, 3.55]) m.beam(0xc9a227, u - s * 1.5, 6.1, v, 0.09, 6.1, 0.09)
    }
  },
  goals(g, ground, near, f, l, w) {
    lay(g, ground, near, [f.point(-l, -w), f.point(l, -w), f.point(l, w), f.point(-l, w)], 'grass')
    const m = marker(g, ground, f, near ? 0.11 : 0.32)
    if (near) {
      const [L, W] = [l - 2.4, w - 2]
      m.box(-L, -W, L, W, 0.12)
      m.stroke(0, -W, 0, W, 0.12)
      m.arc(0, 0, 9.15, 0, Math.PI * 2, 0.12, 28)
      for (const s of [-1, 1]) {
        m.box(s * L, -20.15, s * (L - 16.5), 20.15, 0.12)
        m.box(s * L, -9.16, s * (L - 5.5), 9.16, 0.12)
        for (const v of [-3.66, 3.66]) m.beam(line, s * L, 1.22, v, 0.12, 2.44, 0.12)
        m.beam(line, s * L, 2.44, 0, 0.12, 0.12, 7.44)
        for (const v of [-3.66, 3.66]) m.beam(0xa7aba6, s * (L + 0.9), 1.2, v, 1.9, 0.06, 0.06)
      }
    }
    // Eight lanes round it: two straights of 84.4 m and two half circles.
    const lane = 1.22,
      inner = 36.5,
      run = 42.2
    for (let k = near ? 0 : 8; k <= 8; k += near ? 1 : 8) {
      const r = inner + k * lane,
        n = near ? 26 : 14,
        wide = near ? 0.11 : 0.2
      for (const s of [-1, 1]) {
        m.stroke(-run, s * r, run, s * r, wide, 0xcfc9bf)
        for (let i = 0; i < n; i++) {
          const [a, b] = [-Math.PI / 2 + (Math.PI * i) / n, -Math.PI / 2 + (Math.PI * (i + 1)) / n]
          m.stroke(s * (run + r * Math.cos(a)), r * Math.sin(a), s * (run + r * Math.cos(b)), r * Math.sin(b), wide, 0xcfc9bf)
        }
      }
    }
    if (near) m.stroke(run, inner, run, inner + 8 * lane, 0.12)
  },
  field(g, ground, near, f, l, w) {
    const m = marker(g, ground, f, near ? 0.105 : 0.3),
      wide = near ? 0.15 : 0.24
    m.box(-l, -w, l, w, wide)
    m.stroke(0, -w, 0, w, wide)
    if (!near) return
    for (const s of [-1, 1]) {
      m.stroke(s * l * 0.5, -w, s * l * 0.5, w, 0.07, 0x9aa69a)
      m.arc(s * l * 0.72, 0, 2.7, 0, Math.PI * 2, 0.08, 16)
    }
  },
  tennis(g, ground, near, f, l, w) {
    lay(g, ground, near, [f.point(-l, -w), f.point(l, -w), f.point(l, w), f.point(-l, w)], 'blue')
    if (!near) return
    const m = marker(g, ground, f, 0.112),
      alley = w - 1.37
    m.box(-l, -w, l, w, 0.07)
    for (const v of [-alley, alley]) m.stroke(-l, v, l, v, 0.06)
    for (const u of [-6.4, 6.4]) m.stroke(u, -alley, u, alley, 0.06)
    m.stroke(-6.4, 0, 6.4, 0, 0.06)
    net(m, g, w + 0.9, 0.1, 0.95, 0.045)
  },
  hoops(g, ground, near, f, l, w) {
    if (near) {
      const m = marker(g, ground, f, 0.112)
      m.box(-l, -w, l, w, 0.1)
      m.stroke(0, -w, 0, w, 0.1)
      m.arc(0, 0, 1.8, 0, Math.PI * 2, 0.07, 16)
      for (const s of [-1, 1]) {
        m.box(s * l, -1.83, s * (l - 5.8), 1.83, 0.07)
        m.arc(s * (l - 5.8), 0, 1.8, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? 1.5 * Math.PI : Math.PI / 2, 0.07, 9)
        const r = Math.min(6.6, w - 0.4)
        m.arc(s * (l - 1.6), 0, r, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? 1.5 * Math.PI : Math.PI / 2, 0.07, 14)
      }
    }
    const m = marker(g, ground, f)
    for (const s of [-1, 1]) {
      const u = s * (l + 0.9)
      m.pole(0x3f4648, u, 0, 3.5, 0.08)
      m.beam(0x3f4648, u - s * 0.8, 3.45, 0, 1.6, 0.09, 0.09)
      m.beam(0xd7dad6, u - s * 1.6, 3.5, 0, 0.05, 1.05, 1.8)
      if (!near) continue
      m.beam(0x9b3a2a, u - s * 1.63, 3.28, 0, 0.03, 0.46, 0.6)
      for (let k = 0; k < 8; k++) {
        const [a, b] = [(k * Math.PI) / 4, ((k + 1) * Math.PI) / 4],
          c = u - s * 1.95,
          p = (t: number, h: number, r = 0.23): V => m.at(c + r * Math.cos(t), r * Math.sin(t), h)
        g.quad(p(a, 3.03), p(b, 3.03), p(b, 3.07), p(a, 3.07), 0xc0532d)
        g.quad(p(a, 2.62, 0.14), p(a + 0.12, 2.62, 0.14), p(a + 0.08, 3.04), p(a, 3.04), 0xd9dbd6)
      }
    }
  },
  sand(g, ground, near, f, l, w) {
    // The edge of the sand is never quite straight.
    const ring: Point[] = []
    const [a, b] = [l + 0.7, w + 0.7]
    for (const [u, v, U, V] of [[-a, -b, a, -b], [a, -b, a, b], [a, b, -a, b], [-a, b, -a, -b]])
      for (let k = 0; k < 6; k++) {
        const t = k / 6,
          [x, z] = f.point(u + (U - u) * t, v + (V - v) * t),
          n = ((hash(`${Math.round(x * 10)}:${Math.round(z * 10)}`) % 100) / 100 - 0.5) * 0.9
        ring.push(k ? f.point(u + (U - u) * t + (V > v ? n : V < v ? -n : 0), v + (V - v) * t + (U > u ? -n : U < u ? n : 0)) : f.point((u * (a - 0.8)) / a, (v * (b - 0.8)) / b))
      }
    lay(g, ground, near, ring, 'sand')
    if (!near) return
    const m = marker(g, ground, f, 0.112)
    m.box(-8, -4, 8, 4, 0.05, 0x3c5f86)
    net(m, g, w - 0.6, 1.43, 2.43, 0.06)
  },
  sands(g, ground, near, f, l, w) {
    lay(g, ground, near, [f.point(-l, -w), f.point(l, -w), f.point(l, w), f.point(-l, w)], 'sand')
    if (!near) return
    const m = marker(g, ground, f, 0.112)
    for (const v of [-w / 2, w / 2]) {
      m.box(-8, v - 4, 8, v + 4, 0.05, 0x3c5f86)
      const [x, z] = f.point(0, v)
      net(marker(g, ground, siteFrame([x, z], f.angle), 0.112), g, 5, 1.43, 2.43, 0.06)
    }
  },
}
// The half court in Pease Park is painted green.
pitches.hoop = (g, ground, near, f, l, w, ...more) => {
  lay(g, ground, near, [f.point(-l, -w), f.point(l, -w), f.point(l, w), f.point(-l, w)], 'wall')
  pitches.hoops(g, ground, near, f, l, w, ...more)
}

export function chainLink(g: Batch, ground: Ground, tall: number, [x, z]: Point, [X, Z]: Point) {
  const l = Math.hypot(X - x, Z - z)
  if (l < 0.3) return
  const n = Math.max(1, Math.round(l / (tall > 5 ? 6 : 3))),
    [ux, uz] = [(X - x) / l, (Z - z) / l],
    c = tall > 5 ? 0x363c3b : 0x7d8482
  const at = (t: number, h: number): V => [x + ux * t, ground(x + ux * t, z + uz * t) + h, z + uz * t]
  for (let i = 0; i < n; i++) {
    const [t, T] = [(i * l) / n, ((i + 1) * l) / n],
      bar = (h: number, thick: number) => g.quad(at(t, h), at(T, h), at(T, h + thick), at(t, h + thick), c)
    g.box(c, ...at(t, tall / 2), 0.07, tall + 0.1, 0.07, -Math.atan2(uz, ux))
    bar(tall - 0.05, 0.05)
    for (let h = 0.1; h < tall - 0.2; h += tall > 3 ? 0.62 : 0.4) bar(h, 0.013)
    for (let k = 1; k < 7; k++) {
      const s = t + ((T - t) * k) / 7
      g.quad(at(s, 0.05), at(s + 0.014, 0.05), at(s + 0.014, tall), at(s, tall), c)
    }
  }
  g.box(c, ...at(l, tall / 2), 0.07, tall + 0.1, 0.07, -Math.atan2(uz, ux))
}

function lamps(g: Batch, ground: Ground, near: boolean, kind: string, x: number, z: number, tall: number, turn: number) {
  const y = ground(x, z)
  if (kind !== 'mast') {
    g.cyl(0x6b7170, x, y + tall / 2, z, 0.09, tall, 0, 0, near ? 7 : 4)
    for (const s of [-1, 1]) {
      g.box(0x6b7170, x + s * 0.6, y + tall - 0.1, z, 1.2, 0.07, 0.07)
      g.box(0x3f4546, x + s * 1.25, y + tall - 0.1, z, 0.5, 0.18, 0.75)
    }
    return
  }
  const c = Math.cos(turn),
    s = Math.sin(turn)
  g.cyl(0x8d9391, x, y + tall * 0.25, z, 0.26, tall * 0.5 + 0.4, 0, 0, near ? 9 : 5)
  g.cyl(0x8d9391, x, y + tall * 0.74, z, 0.17, tall * 0.5, 0, 0, near ? 8 : 4)
  // Three rows of floodlights on cross arms, looking down on the field.
  for (let r = 0; r < 3; r++) {
    const h = y + tall - 0.4 - r * 1.15
    g.box(0x7d8482, x, h, z, 4.2, 0.12, 0.12, -turn - Math.PI / 2)
    if (!near) {
      g.box(0x4b5152, x + c * 0.3, h, z + s * 0.3, 4.2, 0.62, 0.3, -turn - Math.PI / 2)
      continue
    }
    for (let k = -2; k <= 2; k++) g.box(k % 2 ? 0x565c5d : 0x4b5152, x + c * 0.34 - s * k * 0.86, h - 0.05, z + s * 0.34 + c * k * 0.86, 0.62, 0.6, 0.42, -turn - Math.PI / 2, 0.35)
  }
}

function diamond(g: Batch, ground: Ground, near: boolean, [x, z, mx, mz, reach, base]: number[]) {
  const f = siteFrame([x, z], Math.atan2(mz - z, mx - x)),
    m = Math.hypot(mx - x, mz - z)
  const disc = (u: number, v: number, r: number, n = 14) => Array.from({ length: n }, (_, k) => f.point(u + r * Math.cos((k * 2 * Math.PI) / n), v + r * Math.sin((k * 2 * Math.PI) / n)))
  if (!base) return lay(g, ground, near, disc(m, 0, reach, 26), 'dirt')
  // Dirt from the base lines out to an arc about the mound.
  const ring: Point[] = [f.point(-1.2, 0), f.point(0.4, -1.8)]
  const edge = 0.707 * (m + Math.sqrt(2 * reach * reach - m * m)) * 0.707
  const from = Math.atan2(-edge - 1.6, edge - m)
  for (let k = 0; k <= 16; k++) ring.push(f.point(m + reach * Math.cos(from - (from * 2 * k) / 16), reach * Math.sin(from - (from * 2 * k) / 16)))
  ring.push(f.point(0.4, 1.8))
  lay(g, ground, near, ring, 'dirt')
  const d = base * 0.7071,
    i = 2.6
  lay(g, ground, near, [f.point(i * 1.6, 0), f.point(d, -d + i), f.point(2 * d - i * 1.2, 0), f.point(d, d - i)], 'lawn', 0.012)
  lay(g, ground, near, disc(m, 0, 2.7), 'dirt', 0.025)
  lay(g, ground, near, disc(0, 0, 3.9), 'dirt', 0.025)
}

function scoreboard(g: Batch, ground: Ground, near: boolean) {
  const [x, z, wide, top] = sports.board,
    y = ground(x, z)
  for (const s of [-0.36, 0.36]) g.box(0x4a4f50, x + s * wide, y + top / 2, z, 0.3, top, 0.3)
  g.box(0x232a2c, x, y + top - 2.3, z, wide, 4.6, 0.5)
  g.box(brick, x, y + top + 0.45, z, wide, 0.9, 0.4)
  if (!near) return
  const text = (word: string, a: number, h: number, high: number, c: number) => {
    // It faces the field, to the north, so that letters run towards the west.
    const s = high / 6
    for (let i = 0; i < word.length; i++)
      for (const run of (figures[word[i]] ?? capitals[word[i]] ?? '').split(' '))
        for (let j = 2; j < run.length; j += 2) {
          const p = (k: number): Point => [a - (i - (word.length - 1) / 2) * high * 0.86 - (Number(run[k]) - 2) * s, h + (Number(run[k + 1]) - 3) * s]
          const [q, r] = [p(j - 2), p(j)],
            l = Math.hypot(r[0] - q[0], r[1] - q[1]),
            [u, v] = [((r[1] - q[1]) / l) * s * 0.42, ((q[0] - r[0]) / l) * s * 0.42]
          g.quad([q[0] + u, q[1] + v, z - 0.27], [r[0] + u, r[1] + v, z - 0.27], [r[0] - u, r[1] - v, z - 0.27], [q[0] - u, q[1] - v, z - 0.27], c)
        }
  }
  text('HOUSE PARK', x, y + top + 0.45, 0.56, 0xe6dcc4)
  for (const [word, s] of [['HOME', 1], ['GUEST', -1]] as const) {
    text(word, x + s * 2.9, y + top - 0.6, 0.42, 0xdfe2dc)
    g.box(0x0f1415, x + s * 2.9, y + top - 1.75, z - 0.24, 1.9, 1.35, 0.06)
    text('00', x + s * 2.9, y + top - 1.75, 0.95, 0x7a4a24)
  }
  g.box(0x0f1415, x, y + top - 1.75, z - 0.24, 2.7, 1.35, 0.06)
  text('00', x + 0.7, y + top - 1.75, 0.95, 0x7a4a24)
  text('00', x - 0.7, y + top - 1.75, 0.95, 0x7a4a24)
  for (const s of [-3, -1, 1, 3]) g.box(0x0f1415, x + s * 1.05, y + top - 3.6, z - 0.24, 0.9, 0.9, 0.06)
}
const brick = 0x93493a

function collect() {
  works = new Map()
  file(...middle(yard), (g, ground, near) => substation(g, ground, near, lay))
  parkWorks(file, lay)
  confluenceWorks(file, lay)
  lbjWorks(file)
  stadiumWorks(file)
  groundsWorks(file, lay)
  unionWorks(file)
  for (const [kind, ...q] of sports.areas) {
    const p = pairs(q)
    file(...middle(p), (g, ground, near) => lay(g, ground, near, p, kind, kind === 'fairway' ? 0 : 0.004))
  }
  for (const [kind, wide, ...q] of sports.strips) {
    const p = pairs(q)
    // One band with its corners cut to fit.
    const side = (i: number, s: number): Point => {
      const loop = Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]) < 0.5,
        a = p[i ? i - 1 : loop ? p.length - 2 : 0],
        b = p[i + 1 < p.length ? i + 1 : loop ? 1 : i],
        l = Math.hypot(b[0] - a[0], b[1] - a[1])
      return [p[i][0] - ((b[1] - a[1]) / l) * s, p[i][1] + ((b[0] - a[0]) / l) * s]
    }
    for (let i = 1; i < p.length; i++) {
      const r = [side(i - 1, -wide / 2), side(i, -wide / 2), side(i, wide / 2), side(i - 1, wide / 2)]
      file(...middle(r), (g, ground, near) => lay(g, ground, near, r, kind, 0.006))
    }
  }
  for (const [kind, x, z, l, w, turn] of sports.rects) file(x, z, (g, ground, near) => pitches[kind](g, ground, near, siteFrame([x, z], turn), l, w))
  for (const d of sports.diamonds) file(d[0], d[1], (g, ground, near) => diamond(g, ground, near, d))
  for (const [tall, ...q] of sports.fences) {
    const p = pairs(q)
    for (let i = 1; i < p.length; i++) file((p[i][0] + p[i - 1][0]) / 2, (p[i][1] + p[i - 1][1]) / 2, (g, ground, near) => near && chainLink(g, ground, tall, p[i - 1], p[i]))
  }
  for (const [kind, x, z, tall, turn = 0] of sports.poles) file(x, z, (g, ground, near) => lamps(g, ground, near, kind, x, z, tall, turn))
  for (const [x, z] of pairs(sports.pins))
    file(x, z, (g, ground, near) => {
      if (!near) return
      const y = ground(x, z)
      g.cyl(0xe4e2d8, x, y + 1.05, z, 0.02, 2.2, 0, 0, 5)
      g.quad([x, y + 1.7, z], [x + 0.5, y + 1.78, z + 0.12], [x + 0.5, y + 2.02, z + 0.12], [x, y + 2.12, z], 0xb8402f)
    })
  for (const [x, z, l, w, turn, low] of sports.benches)
    file(x, z, (g, ground, near) => {
      const f = siteFrame([x, z], turn),
        rows = Math.max(3, Math.round(w / 0.42)),
        y = Math.max(ground(...f.point(-l, 0)), ground(...f.point(l, 0)), ground(x, z)) + 0.05
      for (let k = 0; k < rows; k++) {
        const v = low * (w - ((k + 0.5) * 2 * w) / rows),
          [a, b] = f.point(0, v)
        g.box(0xb9bdbc, a, y + 0.3 + k * 0.2, b, l * 2, 0.05, 0.3, -turn)
        if (near) for (let u = -l + 0.5; u < l; u += 2.4) g.box(0x6f7674, f.point(u, v)[0], y + 0.1 + k * 0.1, f.point(u, v)[1], 0.06, 0.5 + k * 0.2, 0.3, -turn)
      }
    })
  for (const [high, ...q] of sports.ledges) {
    const p = pairs(q)
    file(...middle(p), (g, ground, near) => {
      if (!near) return
      const top = Math.max(...p.map((a) => ground(...a))) + high,
        area = p.reduce((s, [a, b], i) => s + a * p[(i + 1) % p.length][1] - b * p[(i + 1) % p.length][0], 0),
        ring = area > 0 ? [...p].reverse() : p
      g.cap(ring, top, 0xc2bbad)
      ring.forEach(([x, z], i) => {
        const [X, Z] = ring[(i + 1) % ring.length]
        g.quad([x, ground(x, z) - 0.1, z], [X, ground(X, Z) - 0.1, Z], [X, top, Z], [x, top, z], 0xa39c8f)
        g.quad([x, top - 0.06, z], [X, top - 0.06, Z], [X, top + 0.004, Z], [x, top + 0.004, z], 0x5b5f5f)
      })
    })
  }
  file(sports.board[0], sports.board[1], scoreboard)
  file(...middle(pairs(sports.bank.slice(1))), bank)
}
/** The outlines that lie flat, for tests. */
export const pitchCorners = () => sports.rects.map(([, x, z, l, w, turn]) => corners(x, z, l, w, turn))
