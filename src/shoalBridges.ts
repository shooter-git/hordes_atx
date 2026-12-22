import * as T from 'three'
import { Batch, type V } from './mesh'
import { cityLamps } from './signArt'
import { type Deck, decks, secondGuard } from './shoalSpans'

// Structure under and beside the five streets over lower Shoal Creek; the
// street renderer lays the asphalt, kerbs and paint on top of it. The
// Second Street arches (Butterfly Bridge) and the 1887 stone arches at
// Sixth are the two people come to look at. Forms follow dated photos,
// plan and deck levels the surveys in shoalSpans.ts; see docs/shoal-creek.md.
const cream = 0xe4dcc0,
  creamShade = 0xcfc6a8,
  cast = 0xbdb6a6,
  castShade = 0x989184,
  walkTone = 0xbab5aa,
  steel = 0x8b9191,
  dark = 0x4b4f50,
  limestone = 0xc3b18c,
  mortar = 0xa8966f,
  timber = 0x8a6f55

type Pen = {
  g: Batch
  deck: Deck
  // Station, offset and height above the crown.
  at: (s: number, d: number, h: number) => V
}
function pen(g: Batch, deck: Deck): Pen {
  return {
    g,
    deck,
    at: (s, d, h) => {
      const [x, z] = deck.at(s, d)
      return [x, deck.height(s) + h, z]
    },
  }
}
function bar(g: Batch, a: V, b: V, w: number, h: number, tint: number, roll = 0) {
  const x = b[0] - a[0],
    y = b[1] - a[1],
    z = b[2] - a[2]
  g.box(
    tint,
    (a[0] + b[0]) / 2,
    (a[1] + b[1]) / 2,
    (a[2] + b[2]) / 2,
    w,
    h,
    Math.hypot(x, y, z) + 0.01,
    Math.atan2(x, z),
    -Math.atan2(y, Math.hypot(x, z)),
    roll
  )
}
// A quad turned to face away from an interior point.
function face(g: Batch, p: V[], from: V, tint: number) {
  const [a, b, c] = p
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
  const out = n[0] * (a[0] - from[0]) + n[1] * (a[1] - from[1]) + n[2] * (a[2] - from[2])
  const [q, r, s, t] = out >= 0 ? p : [p[3], p[2], p[1], p[0]]
  g.quad(q, r, s, t, tint)
}
const stations = (a: number, b: number, step: number) => {
  const n = Math.max(1, Math.ceil((b - a) / step))
  return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n)
}

function railing(p: Pen, from: number, to: number, d: (s: number) => number, foot: number, tint = steel) {
  const row = stations(from, to, 2.4)
  for (const [i, s] of row.entries()) {
    const o = d(s)
    p.g.box(tint, ...p.at(s, o, foot + 0.55), 0.055, 1.1, 0.09, Math.atan2(p.deck.dx, p.deck.dz))
    if (!i) continue
    const t = row[i - 1],
      q = d(t)
    bar(p.g, p.at(t, q, foot + 1.09), p.at(s, o, foot + 1.09), 0.09, 0.05, tint)
    for (const h of [0.16, 0.33, 0.5, 0.67, 0.84])
      bar(p.g, p.at(t, q, foot + h), p.at(s, o, foot + h), 0.018, 0.018, tint)
  }
}

function abutments(p: Pen, tint = cast) {
  const { deck } = p
  const [a, b] = deck.span.open,
    outer = deck.walkway(a)[1]
  for (const [s, end] of [
    [a, 0],
    [b, deck.length],
  ]) {
    const back = s + (end ? 0.35 : -0.35)
    bar(p.g, p.at(back, -outer, -3.2), p.at(back, outer, -3.2), 0.9, 5, tint)
    // Wing walls hold back the approach fill.
    for (const d of [-outer, outer])
      bar(p.g, p.at(s, d, -2.05), p.at(end ? s + 6 : s - 6, d, -2.05), 0.4, 4, tint)
  }
}

function footways(p: Pen, tint = walkTone, step = 6) {
  const { deck } = p
  for (const side of [-1, 1]) {
    const row = stations(0, deck.length, step)
    for (let i = 1; i < row.length; i++) {
      const [a, b] = [row[i - 1], row[i]]
      const [inner, outer] = deck.walkway(a)
      const m = (side * (inner + 0.35 + outer)) / 2
      bar(p.g, p.at(a, m, 0.04), p.at(b, m, 0.04), outer - inner - 0.35, 0.23, tint)
    }
  }
}

function girder(p: Pen, bents: number[]) {
  const { deck, g } = p
  const [a, b] = deck.span.open,
    outer = deck.walkway(a)[1]
  const row = stations(a - 0.2, b + 0.2, 12)
  for (let i = 1; i < row.length; i++) {
    const [s, t] = [row[i - 1], row[i]]
    bar(g, p.at(s, 0, -0.24), p.at(t, 0, -0.24), outer * 2, 0.4, castShade)
    for (let d = -outer + 1.4; d <= outer - 1.3; d += (outer * 2 - 2.8) / 5)
      bar(g, p.at(s, d, -0.78), p.at(t, d, -0.78), 0.55, 0.75, castShade)
    for (const side of [-1, 1]) {
      const d = side * (outer + 0.02)
      bar(g, p.at(s, d, 0.02), p.at(t, d, 0.02), 0.34, 0.66, cast)
    }
  }
  for (const s of bents) {
    bar(g, p.at(s, -outer + 0.6, -1.45), p.at(s, outer - 0.6, -1.45), 0.95, 0.72, cast)
    for (let d = -outer + 2; d <= outer - 1.9; d += (outer * 2 - 4) / 3) {
      const [x, y, z] = p.at(s, d, -5.6)
      g.cyl(cast, x, y, z, 0.42, 8, 0, 0, 12)
    }
  }
}
function parapets(p: Pen) {
  const { deck } = p
  const [a, b] = deck.span.open,
    d = deck.walkway(a)[1] - 0.1
  for (const side of [-1, 1]) {
    bar(p.g, p.at(a - 5, side * d, 0.42), p.at(a, side * d, 0.42), 0.26, 0.6, cast)
    bar(p.g, p.at(b, side * d, 0.42), p.at(b + 5, side * d, 0.42), 0.26, 0.6, cast)
    const row = stations(a, b, 12)
    for (let i = 1; i < row.length; i++)
      bar(p.g, p.at(row[i - 1], side * d, 0.42), p.at(row[i], side * d, 0.42), 0.26, 0.6, cast)
    railing(p, a, b, () => side * d, 0.5, dark)
    for (const s of [a - 5, a, b, b + 5])
      p.g.box(cast, ...p.at(s, side * d, 0.72), 0.5, 1.25, 0.6, Math.atan2(deck.dx, deck.dz))
  }
}

// Three segmental limestone arches of 1887, widened in kind. The spring
// line and rise are fitted between the surveyed deck and creek bed.
function masonry(p: Pen) {
  const { deck, g } = p
  const [a, b] = deck.span.open,
    outer = deck.walkway(a)[1]
  const pier = 1.5,
    n = 3,
    wide = (b - a - pier * (n - 1)) / n
  const springs = -4.15,
    crown = -0.95,
    foot = -6.5
  const curve = (t: number) => springs + (crown - springs) * Math.sqrt(1 - (2 * t - 1) ** 2)
  for (let k = 0; k < n; k++) {
    const s0 = a + k * (wide + pier)
    const steps = 14
    for (let i = 0; i < steps; i++) {
      // Closer stations at the haunches, where the arch turns fastest.
      const q = (j: number) => 0.5 - 0.5 * Math.cos((Math.PI * j) / steps)
      const [t, u] = [q(i), q(i + 1)]
      const [s, e] = [s0 + wide * t, s0 + wide * u]
      const [y, Y] = [curve(t), curve(u)]
      const mid = p.at((s + e) / 2, 0, -3)
      const hollow = p.at((s + e) / 2, 0, 8)
      for (const side of [-1, 1]) {
        const d = side * outer
        face(g, [p.at(s, d, y), p.at(e, d, Y), p.at(e, d, 0.2), p.at(s, d, 0.2)], mid, limestone)
        // The ring of cut voussoirs stands slightly proud, in two tones.
        const o = side * (outer + 0.07)
        const lift = 0.52
        face(
          g,
          [p.at(s, o, y - 0.02), p.at(e, o, Y - 0.02), p.at(e, o, Y + lift), p.at(s, o, y + lift)],
          mid,
          i % 2 ? 0xd2c19b : 0xb7a57f
        )
      }
      face(
        g,
        [p.at(s, -outer, y), p.at(s, outer, y), p.at(e, outer, Y), p.at(e, -outer, Y)],
        hollow,
        mortar
      )
    }
    if (k === n - 1) continue
    const m = s0 + wide + pier / 2
    bar(
      g,
      p.at(m, -outer, (foot + 0.2) / 2),
      p.at(m, outer, (foot + 0.2) / 2),
      pier,
      0.2 - foot,
      limestone
    )
    for (const side of [-1, 1])
      bar(
        g,
        p.at(m, side * outer, (foot + springs) / 2),
        p.at(m, side * (outer + 0.7), (foot + springs) / 2),
        pier + 0.2,
        springs - foot + 0.5,
        mortar
      )
  }
  const angle = Math.atan2(deck.dx, deck.dz)
  for (const side of [-1, 1]) {
    // Coursed parapet under a projecting coping.
    const d = side * (outer - 0.06)
    const row = stations(a - 5, b + 5, 3.2)
    for (let i = 1; i < row.length; i++) {
      bar(g, p.at(row[i - 1], d, 0.6), p.at(row[i], d, 0.6), 0.42, 0.95, i % 2 ? limestone : 0xbcaa84)
      bar(g, p.at(row[i - 1], d, 1.12), p.at(row[i], d, 1.12), 0.58, 0.16, 0xd6c8a6)
      bar(g, p.at(row[i - 1], d, 0.13), p.at(row[i], d, 0.13), 0.62, 0.14, 0xcdbc95)
    }
    for (const s of [a - 5, a, b, b + 5]) g.box(limestone, ...p.at(s, d, 0.62), 0.8, 1.3, 0.85, angle)
  }
}

// Second Street: two leaning box arches carry the road on inclined
// hangers, with a curved footway outside each one.
function butterfly(p: Pen, glow: Batch) {
  const { deck, g } = p
  const [a, b] = deck.span.open,
    length = b - a
  const angle = Math.atan2(deck.dx, deck.dz)
  const row = stations(a, b, 2.125)
  // Road slab with a tapered, faceted underside.
  for (let i = 1; i < row.length; i++) {
    const [s, t] = [row[i - 1], row[i]]
    bar(g, p.at(s, 0, -0.2), p.at(t, 0, -0.2), 13.7, 0.42, castShade)
    if (i % 2) bar(g, p.at(s, -5.9, -0.7), p.at(s, 5.9, -0.7), 0.4, 0.7, castShade)
  }
  bar(g, p.at(a, -5.7, -0.78), p.at(b, -5.7, -0.78), 0.7, 0.85, creamShade)
  bar(g, p.at(a, 5.7, -0.78), p.at(b, 5.7, -0.78), 0.7, 0.85, creamShade)
  for (const side of [-1, 1]) {
    // Concrete kerb and twin tube guard between traffic and the arch.
    for (let i = 1; i < row.length; i++) {
      const [s, t] = [row[i - 1], row[i]]
      bar(g, p.at(s, side * secondGuard, 0.26), p.at(t, side * secondGuard, 0.26), 0.34, 0.52, cast)
      for (const h of [0.72, 0.98])
        bar(g, p.at(s, side * secondGuard, h), p.at(t, side * secondGuard, h), 0.11, 0.11, steel)
      g.box(steel, ...p.at(s, side * secondGuard, 0.75), 0.1, 0.5, 0.14, angle)
      // Curved walk: slab, deep cast fascia, and timber edge strip.
      const [i0, o0] = deck.walkway(s),
        [i1, o1] = deck.walkway(t)
      const slab = (l: number, r: number, h: number) => [
        p.at(s, side * mix(i0, o0, l), h),
        p.at(t, side * mix(i1, o1, l), h),
        p.at(t, side * mix(i1, o1, r), h),
        p.at(s, side * mix(i0, o0, r), h),
      ]
      const middle = p.at((s + t) / 2, (side * (i0 + o0)) / 2, -0.2)
      face(g, slab(0, 0.12, 0.13), middle, timber)
      face(g, slab(0.12, 1, 0.13), middle, i % 2 ? walkTone : 0xc4bfb3)
      face(g, slab(0, 1, -0.42), middle, castShade)
      face(
        g,
        [
          p.at(s, side * o0, 0.2),
          p.at(t, side * o1, 0.2),
          p.at(t, side * o1, -0.85),
          p.at(s, side * o0, -0.85),
        ],
        middle,
        cream
      )
      face(
        g,
        [
          p.at(s, side * o0, -0.85),
          p.at(t, side * o1, -0.85),
          p.at(t, side * i1, -0.42),
          p.at(s, side * i0, -0.42),
        ],
        middle,
        creamShade
      )
      face(
        g,
        [
          p.at(s, side * i0, 0.13),
          p.at(t, side * i1, 0.13),
          p.at(t, side * i1, -0.42),
          p.at(s, side * i0, -0.42),
        ],
        middle,
        cream
      )
      // Outriggers tie the walk back to the road beam.
      if (i % 2 && i > 1)
        bar(g, p.at(s, side * 6.2, -0.62), p.at(s, side * i0, -0.35), 0.3, 0.42, creamShade)
      // A warm line is set below each handrail.
      bar(
        glow,
        p.at(s, side * (o0 - 0.16), 1.13),
        p.at(t, side * (o1 - 0.16), 1.13),
        0.025,
        0.02,
        0xffd9a0
      )
    }
    railing(p, a, b, (s) => side * (deck.walkway(s)[1] - 0.1), 0.13)
    railing(p, a, b, (s) => side * (deck.walkway(s)[0] + 0.1), 0.13)

    const rib = (t: number): V => {
      const y = 4 * t * (1 - t)
      return p.at(a - 1.1 + (length + 2.2) * t, side * (6.95 + 3.5 * y), -0.15 + 8.3 * y)
    }
    const cuts = 26
    for (let i = 0; i < cuts; i++) {
      const [t, u] = [i / cuts, (i + 1) / cuts]
      const y = 1 - 4 * ((t + u) / 2) * (1 - (t + u) / 2)
      // The section deepens towards the two springings.
      bar(g, rib(t), rib(u), 0.72 + 0.28 * y, 0.62 + 0.42 * y, i % 6 ? cream : 0xdad1b3)
    }
    for (const t of [0, 1]) {
      const [x, , z] = rib(t)
      g.box(cast, x, deck.height(a) - 0.6, z, 1.7, 2.2, 2.4, angle)
    }
    for (let i = 3; i <= cuts - 3; i += 2) {
      const t = i / cuts,
        top = rib(t)
      const s = a - 1.1 + (length + 2.2) * t
      const splay = i % 4 === 3 ? 0.9 : -0.9
      const road = p.at(s + splay, side * 6.35, 0),
        path = p.at(s - splay, side * deck.walkway(s)[0], 0)
      for (const end of [road, path]) {
        bar(g, end, top, 0.085, 0.085, steel)
        // Pale violet lamps ring the hangers just above the handrail.
        const lit = (k: number): V => [
          mix(end[0], top[0], k),
          mix(end[1], top[1], k),
          mix(end[2], top[2], k),
        ]
        bar(glow, lit(0.16), lit(0.2), 0.1, 0.1, 0xb9a3c8)
      }
    }
  }
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t

export function shoalCrossings() {
  return decks.map((deck) => {
    const g = new Batch(),
      glow = new Batch(),
      p = pen(g, deck)
    const { id, open } = deck.span
    const [a, b] = open
    abutments(p, id === 'sixth' ? limestone : cast)
    if (id === 'second') butterfly(p, glow)
    else {
      footways(p)
      if (id === 'sixth') masonry(p)
      else {
        girder(p, id === 'west' ? [(a + b) / 2] : [a + (b - a) / 3, b - (b - a) / 3])
        parapets(p)
      }
    }
    const group = new T.Group()
    group.name = 'Shoal Creek ' + deck.span.name
    group.add(g.mesh())
    if (glow.pos.length) {
      const lamps = glow.mesh(cityLamps)
      lamps.castShadow = lamps.receiveShadow = false
      group.add(lamps)
    }
    return group
  })
}
