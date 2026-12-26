import * as T from 'three'
import { Batch, hash, random, type V } from './mesh'
import { sheet } from './parkSheet'
import { rtin } from './rtin'
import { bySprings } from './springsWalls'
import type { Deck, Zilker } from './zilker'
import type { ParkMaterials } from './zilkerArt'

// What Zilker Park is known by: the limestone ledge on the Great Lawn, the
// moonlight tower that holds up the holiday tree, the bridges over Barton
// Creek, and the highway over the lake behind it all.

/** The holiday tree's lamps, near and far. */
export const moonlight = 'holiday tree'
/** Centre of the tower, and how high its lamps stand above the ground. */
export const tower = { x: -2999.1, z: 923.2, h: 45.4 }

const steel = 0x6f7672,
  concrete = 0xaaa498,
  pale = 0xbcb6a8,
  dark = 0x5a5c58

export function* landmarks(park: Zilker, m: ParkMaterials): Generator<void, T.Group> {
  const g = new T.Group()
  g.add(rock(park, m.earth))
  yield
  const b = new Batch(),
    top = new Batch(),
    lamps = new Batch()
  mast(park, b, lamps)
  for (const d of park.decks) {
    if (d.name.startsWith('MoPac')) highway(park, d, b, top)
    else if (d.name === 'Barton Springs Road') roadBridge(d, b, top)
    else footbridge(park, d, b)
    yield
  }
  underslung(b)
  const body = b.mesh(m.paint)
  body.castShadow = true
  g.add(body)
  const road = top.mesh(m.asphalt)
  road.castShadow = false
  g.add(road, lamps.mesh(m.lamps))
  yield
  g.add(tree(park, m.lamps))
  yield
  g.add(homes(park, m.distant))
  return g
}

function rock(park: Zilker, earth: T.Material) {
  const f = park.ledge,
    size = 256
  const y = (c: number, r: number) =>
    park.bare(f.x + Math.min(f.cols - 1.001, Math.max(0.001, c)) * f.step, f.z + Math.min(f.rows - 1.001, Math.max(0.001, r)) * f.step)
  const inside = (c0: number, r0: number, c1: number, r1: number) => c1 <= f.cols - 1 && r1 <= f.rows - 1 && c0 >= 0 && r0 >= 0
  const net = rtin(size, y, 0.045, (c0, r0, c1, r1) => c0 < f.cols - 1 && r0 < f.rows - 1 && !inside(c0, r0, c1, r1))
  const index: number[] = [],
    { at } = net
  for (let i = 0; i < net.index.length; i += 3) {
    const [a, b, c] = net.index.slice(i, i + 3)
    if ([a, b, c].every((v) => at[v * 2] < f.cols && at[v * 2 + 1] < f.rows)) index.push(a, b, c)
  }
  const mesh = new T.Mesh(
    sheet(
      at,
      index,
      (c, r) => [f.x + c * f.step, y(c, r), f.z + r * f.step],
      (c, r) => {
        const u = (y(c - 1, r) - y(c + 1, r)) / (2 * f.step),
          w = (y(c, r - 1) - y(c, r + 1)) / (2 * f.step),
          k = Math.hypot(u, 1, w)
        return [u / k, 1 / k, w / k]
      },
      2.6,
      0.8
    ),
    earth
  )
  mesh.castShadow = mesh.receiveShadow = true
  mesh.name = 'Zilker rock'
  return mesh
}

/** A thin beam between two points: two crossed strips. */
function wire(b: Batch, p: V, q: V, w: number, tone: number) {
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]],
    flat = Math.hypot(d[0], d[2]) || 1e-6
  const s: V = flat < 0.01 ? [w / 2, 0, 0] : [(-d[2] / flat) * (w / 2), 0, (d[0] / flat) * (w / 2)],
    l = Math.hypot(...d)
  const u: V = [
    ((s[1] * d[2] - s[2] * d[1]) / l) * 1,
    ((s[2] * d[0] - s[0] * d[2]) / l) * 1,
    ((s[0] * d[1] - s[1] * d[0]) / l) * 1,
  ]
  for (const o of [s, u])
    b.quad(
      [p[0] - o[0], p[1] - o[1], p[2] - o[2]],
      [p[0] + o[0], p[1] + o[1], p[2] + o[2]],
      [q[0] + o[0], q[1] + o[1], q[2] + o[2]],
      [q[0] - o[0], q[1] - o[1], q[2] - o[2]],
      tone
    )
}

/** One of the 1895 towers: a slender three-sided lattice that stands on a point and is held by wires. */
function mast(park: Zilker, b: Batch, lamps: Batch) {
  const { x, z, h } = tower,
    y = park.bare(x, z),
    r = 0.62,
    foot = 4.6
  b.cyl(concrete, x, y + 0.2, z, 0.75, 0.9)
  b.cyl(steel, x, y + 1.6, z, 0.14, 2.6, 0, 0, 8)
  const leg = (k: number, t: number): V => [x + Math.sin(k * 2.094) * t, 0, z + Math.cos(k * 2.094) * t]
  const at = (k: number, up: number, t = r): V => {
    const p = leg(k, t)
    return [p[0], y + up, p[2]]
  }
  for (let k = 0; k < 3; k++) {
    wire(b, [x, y + 2.7, z], at(k, foot), 0.1, steel)
    wire(b, at(k, foot), at(k, h - 1.2), 0.1, steel)
    // Bays of about five feet, braced one way and then the other.
    const bays = 26,
      rise = (h - 1.2 - foot) / bays
    for (let j = 0; j < bays; j++) {
      const lo = foot + j * rise
      wire(b, at(k, lo), at(k + 1, lo), 0.045, steel)
      wire(b, at(j % 2 ? k : k + 1, lo), at(j % 2 ? k + 1 : k, lo + rise), 0.035, steel)
    }
    for (const [up, out] of [
      [h * 0.5, 24],
      [h * 0.93, 33],
    ]) {
      const a = k * 2.094 + 0.55,
        ex = x + Math.sin(a) * out,
        ez = z + Math.cos(a) * out
      wire(b, at(k, up), [ex, park.bare(ex, ez) + 0.1, ez], 0.03, dark)
      b.box(concrete, ex, park.bare(ex, ez) + 0.12, ez, 0.7, 0.5, 0.7, a)
    }
  }
  // The crown: a hoop with six lamps hung round it.
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3,
      c = a + Math.PI / 3,
      R = 1.75
    const p: V = [x + Math.sin(a) * R, y + h - 1.1, z + Math.cos(a) * R],
      q: V = [x + Math.sin(c) * R, y + h - 1.1, z + Math.cos(c) * R]
    wire(b, p, q, 0.07, steel)
    wire(b, [x, y + h - 0.2, z], p, 0.06, steel)
    b.cyl(dark, p[0], p[1] - 0.12, p[2], 0.24, 0.22, 0, 0, 8)
    lamps.oval(0xe2efff, p[0], p[1] - 0.36, p[2], 0.19, 0.2, 0.19, 0, 0, 0, true)
  }
  wire(b, [x, y + h - 1.2, z], [x, y + h, z], 0.07, steel)
}

const bulbs = [0xff2a1c, 0x18c63a, 0x2a5cff, 0xffc52e, 0xf4f0e2]
/** 39 strings of 81 lamps, wound round so that the colours climb in spirals. */
function tree(park: Zilker, material: T.Material) {
  const g = new T.Group()
  g.name = moonlight
  const { x, z, h } = tower,
    y = park.bare(x, z),
    strings = 39,
    count = 81,
    reach = 18.6
  const near = new Batch(),
    far = new Batch()
  for (let i = 0; i < strings; i++) {
    const a = (i / strings) * Math.PI * 2,
      ex = x + Math.sin(a) * reach,
      ez = z + Math.cos(a) * reach,
      low = park.bare(ex, ez) + 2.3
    const at = (t: number): V => {
      const s = 1 - t
      return [
        x + Math.sin(a) * (1.1 + (reach - 1.1) * s),
        y + h - 2 + (low - (y + h - 2)) * s - 1.3 * Math.sin(Math.PI * t) * s,
        z + Math.cos(a) * (1.1 + (reach - 1.1) * s),
      ]
    }
    const side = (p: V, w: number): [V, V] => [
      [p[0] + Math.cos(a) * w, p[1], p[2] - Math.sin(a) * w],
      [p[0] - Math.cos(a) * w, p[1], p[2] + Math.sin(a) * w],
    ]
    for (let k = 0; k < count; k++) {
      const p = at((k + 0.5) / count),
        tone = bulbs[Math.floor((k + i * 2.077) / 5.4) % bulbs.length],
        r = 0.1
      near.quad([p[0] - r, p[1], p[2]], [p[0], p[1] - r, p[2]], [p[0] + r, p[1], p[2]], [p[0], p[1] + r, p[2]], tone, 1, 1, 1.7)
      near.quad([p[0], p[1], p[2] - r], [p[0], p[1] - r, p[2]], [p[0], p[1], p[2] + r], [p[0], p[1] + r, p[2]], tone, 1, 1, 1.7)
    }
    for (let k = 0; k < 27; k++) {
      const [q, r] = side(at(k / 27), 0.24),
        [s, t] = side(at((k + 0.8) / 27), 0.24)
      far.quad(q, r, t, s, bulbs[Math.floor((k * 3 + 1 + i * 2.077) / 5.4) % bulbs.length], 1, 1, 1.5)
    }
  }
  // The double star.
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2,
      p = (r: number, t: number): V => [x + Math.cos(t) * r, y + h + 1.1 + Math.sin(t) * r, z],
      q = (r: number, t: number): V => [x, y + h + 1.1 + Math.sin(t) * r, z + Math.cos(t) * r]
    for (const f of [p, q])
      for (const b of [near, far]) b.quad(f(0, 0), f(0.72, a - 0.31), f(k % 2 ? 1.75 : 1.1, a), f(0.72, a + 0.31), 0xfff2cf, 1, 1, 1.4)
  }
  for (const [name, b] of [
    ['near', near],
    ['far', far],
  ] as const) {
    const m = b.mesh(material)
    m.name = name
    m.castShadow = m.receiveShadow = false
    g.add(m)
  }
  g.visible = false
  g.userData.at = [x, z]
  return g
}

type Rail = (b: Batch, p: V, q: V) => void
/** Quads along a deck, from one offset and height to another. */
function strip(b: Batch, d: Deck, tone: number, from: [number, number], to: [number, number], ao = 1) {
  for (let i = 1; i < d.p.length; i++) {
    const p = edge(d, i - 1, ...from),
      q = edge(d, i, ...from),
      r = edge(d, i, ...to),
      s = edge(d, i - 1, ...to)
    // A flat strip faces up, or down if it is in shade beneath the deck.
    if (from[1] === to[1] && to[0] > from[0] === ao > 0.7) b.quad(s, r, q, p, tone, 1, 1, ao)
    else b.quad(p, q, r, s, tone, 1, 1, ao)
  }
}
/** A point beside the deck's middle line, square to it. */
function edge(d: Deck, i: number, off: number, up: number): V {
  const a = d.p[Math.max(0, i - 1)],
    c = d.p[Math.min(d.p.length - 1, i + 1)],
    l = Math.hypot(c[0] - a[0], c[1] - a[1])
  return [d.p[i][0] - ((c[1] - a[1]) / l) * off, d.p[i][2] + up, d.p[i][1] + ((c[0] - a[0]) / l) * off]
}
function along(d: Deck) {
  let s = 0
  return d.p.map((p, i) => (i ? (s += Math.hypot(p[0] - d.p[i - 1][0], p[1] - d.p[i - 1][1])) : 0))
}
function rails(b: Batch, d: Deck, off: number, every: number, style: Rail) {
  const s = along(d),
    n = Math.max(1, Math.round(s[s.length - 1] / every))
  const at = (v: number): V => {
    let i = 1
    while (i < s.length - 1 && s[i] < v) i++
    const t = (v - s[i - 1]) / (s[i] - s[i - 1]),
      p = edge(d, i - 1, off, 0),
      q = edge(d, i, off, 0)
    return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]
  }
  for (let k = 0; k < n; k++) style(b, at((k / n) * s[s.length - 1]), at(((k + 1) / n) * s[s.length - 1]))
}

/** Barton Springs Road over the creek: three concrete spans, arched in the middle. */
function roadBridge(d: Deck, b: Batch, top: Batch) {
  const w = d.w / 2,
    walk = 2.5
  strip(top, d, 0xdadcdd, [walk - w, 0.02], [w - walk, 0.02])
  for (const off of [-0.16, 0.16]) strip(b, d, 0xb08a35, [off - 0.055, 0.045], [off + 0.055, 0.045])
  rails(b, d, 0, 12, (o, p, q) => {
    const [u, v] = [(q[0] - p[0]) / 12, (q[2] - p[2]) / 12]
    for (const off of [-3.9, 3.9]) {
      const at = (t: number, e: number): V => [p[0] + u * t - v * (off + e), p[1] + 0.045, p[2] + v * t + u * (off + e)]
      o.quad(at(0, 0.055), at(3, 0.055), at(3, -0.055), at(0, -0.055), 0xb9b8b0)
    }
  })
  for (const s of [-1, 1]) {
    strip(b, d, pale, [s * w, 0.03], [s * (w - walk), 0.03])
    strip(b, d, concrete, [s * (w - walk), 0.03], [s * (w - walk), -0.1], 0.8)
    // Parapet: a base, a rail and posts between them.
    strip(b, d, concrete, [s * w, 0], [s * w, 0.32])
    strip(b, d, concrete, [s * (w - 0.28), 0.32], [s * (w - 0.28), 0])
    strip(b, d, pale, [s * w, 0.32], [s * (w - 0.28), 0.32])
    strip(b, d, concrete, [s * w, 0.78], [s * w, 0.98])
    strip(b, d, concrete, [s * (w - 0.28), 0.98], [s * (w - 0.28), 0.78])
    strip(b, d, pale, [s * w, 0.98], [s * (w - 0.28), 0.98])
    strip(b, d, concrete, [s * w, 0.78], [s * (w - 0.28), 0.78], 0.6)
    rails(b, d, s * (w - 0.14), 1.6, (o, p, q) => {
      const a = Math.atan2(q[0] - p[0], q[2] - p[2])
      o.box(concrete, p[0], p[1] + 0.55, p[2], 0.26, 0.5, 0.42, a)
    })
  }
  const s = along(d),
    total = s[s.length - 1],
    // Where the middle span begins and ends.
    [first, last] = [18.5, total - 23.5]
  const belly = (v: number) => {
    if (v < first || v > last) return -1.15
    const t = ((v - first) / (last - first)) * 2 - 1
    return -1.15 - 4.9 * t * t
  }
  for (let i = 1; i < d.p.length; i++) {
    const [m, n] = [belly(s[i - 1]), belly(s[i])]
    for (const e of [-w, w]) b.quad(edge(d, i - 1, e, 0), edge(d, i, e, 0), edge(d, i, e, n), edge(d, i - 1, e, m), concrete, 1, 1, 0.92)
    b.quad(edge(d, i - 1, -w, m), edge(d, i, -w, n), edge(d, i, w, n), edge(d, i - 1, w, m), dark, 1, 1, 0.7)
  }
  for (const v of [first, last]) {
    const i = s.findIndex((k) => k >= v),
      p = edge(d, i, 0, 0),
      a = Math.atan2(d.p[i][0] - d.p[i - 1][0], d.p[i][1] - d.p[i - 1][1])
    b.box(concrete, p[0], p[1] - 6.8, p[2], d.w - 0.6, 11.4, 1.9, a)
    b.box(pale, p[0], p[1] - 1.5, p[2], d.w + 0.5, 0.5, 2.3, a)
  }
}

function footbridge(park: Zilker, d: Deck, b: Batch) {
  const w = d.w / 2,
    s = along(d)
  strip(b, d, pale, [-w, 0.02], [w, 0.02])
  strip(b, d, dark, [-w, -0.42], [w, -0.42], 0.6)
  for (const e of [-1, 1]) {
    strip(b, d, 0x646b66, [e * w, 0.02], [e * w, -0.42])
    rails(b, d, e * (w - 0.08), 2.1, (o, p, q) => {
      const y = (v: V, h: number): V => [v[0], v[1] + h, v[2]]
      wire(o, p, y(p, 1.16), 0.08, steel)
      wire(o, y(p, 1.14), y(q, 1.14), 0.08, steel)
      for (const h of [0.24, 0.46, 0.68, 0.9]) wire(o, y(p, h), y(q, h), 0.03, steel)
      if (d.name.startsWith('creek')) wire(o, y(p, 0.05), y(q, 1.12), 0.04, steel)
    })
  }
  for (const v of [0.31, 0.69]) {
    const i = s.findIndex((k) => k >= v * s[s.length - 1]),
      [x, z, y] = d.p[i],
      floor = Math.max(-2.2, park.bare(x, z) - 0.4)
    if (y - floor < 1.2) continue
    b.cyl(concrete, x, (y + floor) / 2 - 0.2, z, 0.52, y - floor - 0.4, 0, 0, 10)
    const a = Math.atan2(d.p[i][0] - d.p[i - 1][0], d.p[i][1] - d.p[i - 1][1])
    b.box(concrete, x, y - 0.68, z, d.w + 0.2, 0.55, 0.9, a)
  }
}

function highway(park: Zilker, d: Deck, b: Batch, top: Batch) {
  const w = d.w / 2,
    s = along(d)
  strip(top, d, 0xdadcdd, [-w + 0.4, 0.02], [w - 0.4, 0.02])
  strip(b, d, dark, [-w + 1.8, -1.9], [w - 1.8, -1.9], 0.6)
  for (const e of [-1, 1]) {
    strip(b, d, pale, [e * w, 0.86], [e * w, -0.55])
    strip(b, d, concrete, [e * w, -0.55], [e * (w - 1.8), -0.6], 0.62)
    strip(b, d, concrete, [e * (w - 1.8), -0.6], [e * (w - 1.8), -1.9], 0.75)
    strip(b, d, concrete, [e * (w - 0.42), 0], [e * (w - 0.24), 0.86])
    strip(b, d, pale, [e * (w - 0.24), 0.86], [e * w, 0.86])
  }
  const n = Math.round(s[s.length - 1] / 33)
  for (let k = 1; k < n; k++) {
    const i = s.findIndex((v) => v >= (k / n) * s[s.length - 1]),
      a = Math.atan2(d.p[i][0] - d.p[i - 1][0], d.p[i][1] - d.p[i - 1][1]),
      [x, z, y] = d.p[i],
      floor = Math.max(-2.4, park.bare(x, z) - 0.6)
    if (y - floor < 3.4) continue
    b.box(concrete, x, y - 2.5, z, d.w - 4, 1.2, 1.5, a)
    for (const e of [-4.4, 4.4]) {
      const p = edge(d, i, e, 0)
      b.cyl(concrete, p[0], (y - 3 + floor) / 2, p[2], 0.72, y - 3 - floor, 0, 0, 10)
    }
  }
}
/** The footbridge that hangs beneath the highway from shore to shore. */
function underslung(b: Batch) {
  const d: Deck = {
    name: 'under the highway',
    w: 5,
    p: [
      [-2991, 12, 9.4],
      [-3017, 48, 9.4],
      [-3042, 92, 9.4],
      [-3066, 130, 9.4],
      [-3092, 170, 9.4],
    ],
  }
  strip(b, d, pale, [-2.5, 0], [2.5, 0])
  strip(b, d, dark, [-2.5, -0.9], [2.5, -0.9], 0.6)
  for (const e of [-2.5, 2.5]) {
    strip(b, d, concrete, [e, 0], [e, -0.9])
    rails(b, d, e, 5, (o, p, q) => {
      wire(o, p, [p[0], p[1] + 6.2, p[2]], 0.12, steel)
      for (const h of [0.4, 0.8, 1.2]) wire(o, [p[0], p[1] + h, p[2]], [q[0], q[1] + h, q[2]], 0.05, steel)
    })
  }
}

const walls = [0xb7ab97, 0xa08c76, 0xc9c1b1, 0x94806c, 0xaeb0a8, 0x8a7a6a, 0xbfae92],
  roofs = [0x5e5750, 0x6a6258, 0x4c4a48, 0x74675a]
/** Houses past the edge of play: walls and a roof of the surveyed size. */
function homes(park: Zilker, material: T.Material) {
  const b = new Batch()
  for (const o of park.houses()) {
    // The bathhouse and the kitchen beside it have their own drawing.
    if (bySprings(o.x, o.z)) continue
    const rnd = random(hash(o.x + ',' + o.z)),
      long = o.w >= o.d,
      l = (long ? o.w : o.d) / 2,
      s = (long ? o.d : o.w) / 2,
      a = o.turn + (long ? 0 : Math.PI / 2),
      u = Math.cos(a),
      v = Math.sin(a),
      y = Math.max(0.3, park.bare(o.x, o.z)) - 1.4,
      flat = o.w * o.d > 700,
      pitch = flat ? 0.4 : Math.min(s * 0.62, o.h * 0.45),
      eave = y + 1.4 + o.h - pitch
    const p = (i: number, j: number, h: number): V => [o.x + u * i - v * j, h, o.z + v * i + u * j]
    const wall = walls[o.tone % walls.length],
      roof = roofs[Math.floor(rnd() * roofs.length)]
    const c: [number, number][] = [
      [-l, -s],
      [l, -s],
      [l, s],
      [-l, s],
    ]
    for (let k = 0; k < 4; k++) {
      const [i, j] = c[k],
        [m, n] = c[(k + 1) % 4]
      b.quad(p(i, j, y), p(m, n, y), p(m, n, eave), p(i, j, eave), wall)
    }
    const hip = flat ? s * 0.96 : rnd() < 0.5 ? s * 0.8 : 0.1,
      A = p(-l + hip, 0, eave + pitch),
      B = p(l - hip, 0, eave + pitch),
      e = 0.45
    b.quad(p(-l - e, -s - e, eave - 0.1), p(l + e, -s - e, eave - 0.1), B, A, roof)
    b.quad(p(l + e, s + e, eave - 0.1), p(-l - e, s + e, eave - 0.1), A, B, roof)
    b.quad(p(l + e, -s - e, eave - 0.1), p(l + e, s + e, eave - 0.1), B, B, roof)
    b.quad(p(-l - e, s + e, eave - 0.1), p(-l - e, -s - e, eave - 0.1), A, A, roof)
  }
  const m = b.mesh(material)
  m.castShadow = false
  return m
}
