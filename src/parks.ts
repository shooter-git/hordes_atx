import type { Point } from './world'
import type { Ground } from './lavacaDetails'
import { hash, type Batch, type V } from './mesh'
import { blocks, parks, sailMast } from './parksPlan'
import { pairs } from './sportsPlan'
import { rod } from './substation'

// Kingsbury Commons and the Alliance Children's Garden: limestone, shade
// sails, play equipment and the treehouse. src/parksPlan.ts has the plan and
// what of it is solid. The equipment is our own, in the places and colours
// that the aerial shows. Kingsbury Commons lies beyond the edge of the map
// and is seen from Lamar and from the air, so it has only its large shapes.
type Work = (g: Batch, ground: Ground, near: boolean) => void
type Lay = (g: Batch, ground: Ground, near: boolean, ring: Point[], kind: string, more?: number) => void
const lime = [0xcfc6b2, 0xc6bca6, 0xd6cebc],
  shadeSide = 0xb7ac96,
  side = [0xb7ac96, 0xaba089, 0xc2b8a3, 0xb1a48a, 0xbdb29c],
  timber = [0x9a7550, 0x8a6746, 0xa98560],
  dark = 0x30363a,
  mast = 0xd5d8d4

/** A point 2 cm from one towards another. */
const mix = (a: V, b: V): V => {
  const t = 0.02 / Math.max(0.02, Math.hypot(b[0] - a[0], b[2] - a[2]))
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
}
/** A low wall along a line, its corners cut to fit. */
export function wall(g: Batch, ground: Ground, near: boolean, high: number, wide: number, line: Point[]) {
  const p: Point[] = []
  line.forEach((b, i) => {
    if (!i) return void p.push(b)
    const a = line[i - 1],
      n = near ? Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.35)) : 1
    for (let k = 1; k <= n; k++) p.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n])
  })
  const at = (i: number, s: number, h: number): V => {
    const a = p[Math.max(0, i - 1)],
      b = p[Math.min(p.length - 1, i + 1)],
      l = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [p[i][0] - ((b[1] - a[1]) / l) * s, ground(...p[i]) + h, p[i][1] + ((b[0] - a[0]) / l) * s]
  }
  const w = wide / 2
  for (let i = 1; i < p.length; i++) {
    const j = i - 1,
      c = lime[hash(`${i}/${line[0][0]}`) % 3]
    g.quad(at(j, -w, high), at(j, w, high), at(i, w, high), at(i, -w, high), c)
    // Courses of cut blocks, each its own tone over a dark joint.
    const n = near ? Math.max(1, Math.round(high / 0.45)) : 1
    for (let k = 0; k < n; k++) {
      const [y, Y] = [k ? (high * k) / n : -0.2, (high * (k + 1)) / n - (near && k < n - 1 ? 0.025 : 0)]
      for (const [a, b, s] of [[j, i, w], [i, j, -w]] as const) {
        const tone = side[hash(`${k}/${i}/${s}/${line[0][1]}`) % side.length]
        g.quad(at(a, s, y), at(b, s, y), at(b, s, Y), at(a, s, Y), tone, 1, 1, 0.9)
        if (near && k < n - 1) g.quad(at(a, s, Y), at(b, s, Y), at(b, s, Y + 0.025), at(a, s, Y + 0.025), 0x6f675a)
        if (near) g.quad(at(b, s * 1.004, y), at(b, s * 1.004, Y), mix(at(b, s * 1.004, Y), at(a, s * 1.004, Y)), mix(at(b, s * 1.004, y), at(a, s * 1.004, y)), 0x6f675a)
      }
    }
  }
  for (const [i, s] of [[0, 1], [p.length - 1, -1]] as const) g.quad(at(i, -w * s, -0.2), at(i, w * s, -0.2), at(i, w * s, high), at(i, -w * s, high), shadeSide, 1, 1, 0.8)
}

function sail(g: Batch, ground: Ground, near: boolean, [pale, ...q]: number[]) {
  const p = pairs(q),
    [x, z] = sailMast(q),
    y = ground(x, z),
    tall = pale ? [3.5, 4.3, 3.5, 4.3] : [4.5, 3.1, 4.5, 3.1],
    c = pale ? 0x8fb6c6 : 0x2c4279,
    n = near ? 5 : 1
  const at = (s: number, t: number): V => {
    const mix = (v: number[]) => (v[0] * (1 - s) + v[1] * s) * (1 - t) + (v[3] * (1 - s) + v[2] * s) * t,
      // Drawn in along the edges, as cloth under tension is.
      pull = near ? 0.32 * (4 * s * (1 - s) * Math.abs(2 * t - 1) + 4 * t * (1 - t) * Math.abs(2 * s - 1)) : 0,
      [a, b] = [mix(p.map((v) => v[0])), mix(p.map((v) => v[1]))]
    return [a + (x - a) * pull * 0.5, y + mix(tall), b + (z - b) * pull * 0.5]
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) g.quad(at(i / n, j / n), at((i + 1) / n, j / n), at((i + 1) / n, (j + 1) / n), at(i / n, (j + 1) / n), c, 1, 1, 0.94)
  if (pale) for (const [i, [a, b]] of p.entries()) g.cyl(mast, a, ground(a, b) + tall[i] / 2, b, 0.07, tall[i], 0, 0, near ? 7 : 3)
  else {
    g.cyl(mast, x, y + 2.2, z, 0.11, 4.6, 0, 0, near ? 8 : 4)
    rod(g, 0xe3e5e1, at(0, 0), at(1, 1), 0.12)
    if (near) for (const [a, b] of [[1, 0], [0, 1]]) rod(g, 0x9aa09d, at(a, b), [x, y + 0.6, z], 0.025)
  }
}

/** A frame over hanging benches, under slats. */
function swing(g: Batch, ground: Ground, near: boolean, [x, z, X, Z]: number[]) {
  const l = Math.hypot(X - x, Z - z),
    [u, v] = [(X - x) / l, (Z - z) / l],
    y = Math.max(ground(x, z), ground(X, Z)),
    at = (s: number, o: number, h: number): V => [x + u * s - v * o, y + h, z + v * s + u * o]
  for (const s of [0, l / 2, l]) for (const o of [-1, 1]) rod(g, dark, at(s, o, -0.5), at(s, o * 0.8, 2.9), 0.13)
  for (const o of [-0.8, 0.8]) rod(g, dark, at(-0.4, o, 2.9), at(l + 0.4, o, 2.9), 0.14)
  if (!near) return void g.quad(at(-0.4, -1, 3), at(l + 0.4, -1, 3), at(l + 0.4, 1, 3), at(-0.4, 1, 3), dark)
  for (let s = -0.3; s < l + 0.4; s += 0.36) rod(g, dark, at(s, -1.05, 3.02), at(s, 1.05, 3.02), 0.07)
  for (const m of [l * 0.25, l * 0.75]) {
    for (let k = 0; k < 5; k++) rod(g, timber[k % 3], at(m - 0.95, -0.2 + k * 0.11, 0.48), at(m + 0.95, -0.2 + k * 0.11, 0.48), 0.085)
    for (let k = 0; k < 4; k++) rod(g, timber[k % 3], at(m - 0.95, 0.3 + k * 0.035, 0.6 + k * 0.12), at(m + 0.95, 0.3 + k * 0.035, 0.6 + k * 0.12), 0.08)
    for (const s of [-0.9, 0.9]) for (const o of [-0.2, 0.36]) rod(g, 0x6b7072, at(m + s, o, 0.5), at(m + s, 0, 2.9), 0.022)
  }
}

function ant(g: Batch, ground: Ground, near: boolean, [x, z, X, Z]: number[]) {
  const l = Math.max(1.2, Math.hypot(X - x, Z - z) * 0.8),
    turn = Math.atan2(Z - z, X - x),
    [u, v] = [Math.cos(turn), Math.sin(turn)],
    [a, b] = [(x + X) / 2, (z + Z) / 2],
    y = ground(a, b),
    c = 0xa04a2c
  const at = (s: number, o: number, h: number): V => [a + u * s - v * o, y + h, b + v * s + u * o]
  for (const [s, h, r, t] of [[-0.32, 0.5, 0.2, 0.17], [0.02, 0.46, 0.13, 0.12], [0.32, 0.52, 0.15, 0.13]]) g.oval(c, ...at(s * l, 0, h), r * l, t * l, t * l, 0, -turn, 0, !near)
  if (!near) return
  for (const o of [-1, 1]) {
    for (const [i, s] of [-0.12, 0.04, 0.18].entries()) {
      rod(g, c, at(s * l * 0.5, o * 0.08, 0.46), at(s * l * 1.6, o * 0.42, 0.62), 0.05)
      rod(g, c, at(s * l * 1.6, o * 0.42, 0.62), at(s * l * (2 + i * 0.1), o * 0.62, 0), 0.045)
    }
    rod(g, c, at(l * 0.42, o * 0.05, 0.62), at(l * 0.66, o * 0.2, 0.86), 0.03)
  }
}

/** Decks round a mast with nets, a slide and four small sails, all in blue. */
function tower(g: Batch, ground: Ground, near: boolean, x: number, z: number, second: boolean) {
  const y = ground(x, z),
    at = (a: number, r: number, h: number): V => [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r],
    blue = 0x2f57a4,
    net = 0x3b4a68
  if (second) {
    // Two bent tubes to climb over, beside a globe of rope.
    const n = near ? 9 : 4
    for (const o of [-0.45, 0.45]) for (let i = 0; i < n; i++) {
      const p = (t: number): V => [x - 3.6 + t * 4.2, y + 0.3 + Math.sin(t * Math.PI) * 1.15, z + o + 0.5 - Math.sin(t * 2.4) * 0.5]
      rod(g, blue, p(i / n), p((i + 1) / n), 0.42)
    }
    for (let k = 0; k < (near ? 9 : 4); k++) {
      const a = (k / (near ? 9 : 4)) * Math.PI * 2,
        p = (t: number): V => [x + 1.9 + Math.cos(a) * Math.sin(t) * 1.7, y + 1.7 - Math.cos(t) * 1.7, z - 0.6 + Math.sin(a) * Math.sin(t) * 1.7]
      for (let i = 0; i < 5; i++) rod(g, net, p((i / 5) * Math.PI), p(((i + 1) / 5) * Math.PI), 0.05)
    }
    return
  }
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2
    rod(g, net, at(a, 1.5, -0.2), at(a, 1.35, 4.7), 0.14)
    if (near) for (let h = 0; h < 4; h++) {
      rod(g, net, at(a, 1.5, 0.3 + h * 1.1), at(a + Math.PI / 3, 1.45, 1.4 + h * 1.1), 0.04)
      rod(g, net, at(a + Math.PI / 3, 1.5, 0.3 + h * 1.1), at(a, 1.45, 1.4 + h * 1.1), 0.04)
    }
  }
  for (const h of [1.6, 3.2]) g.cyl(0x47536b, x, y + h, z, 1.5, 0.1, 0, 0, 6)
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2,
      [p, q] = [at(a, 1.75, 4.6), at(a + Math.PI / 3, 1.75, 4.6)]
    g.quad(p, q, [x, y + 5.7, z], [x, y + 5.7, z], blue, 1, 1, 0.9)
  }
  for (const a of [0.6, 2.4, 3.8, 5.5]) {
    const top = at(a, 3.6, 3.3)
    rod(g, net, at(a, 3.6, -0.2), top, 0.09)
    g.quad(top, at(a + 0.32, 2.4, 2.8), at(a, 1.7, 3.1), at(a - 0.32, 2.4, 2.8), blue, 1, 1, 0.92)
  }
  // The slide runs out to the south.
  const n = near ? 6 : 2,
    s = (t: number, o: number, h: number): V => [x + o + Math.sin(t * 2) * 0.25, y + 1.7 - 1.35 * Math.sin((t * Math.PI) / 2) + h, z + 1.3 + t * 3.4]
  for (let i = 0; i < n; i++) {
    const [a, b] = [i / n, (i + 1) / n]
    g.quad(s(a, -0.3, 0), s(a, 0.3, 0), s(b, 0.3, 0), s(b, -0.3, 0), blue)
    for (const o of [-0.3, 0.3]) g.quad(s(a, o, 0), s(b, o, 0), s(b, o, 0.22), s(a, o, 0.22), blue, 1, 1, 0.8)
  }
}

/** A long stone table between its benches. */
function table(g: Batch, ground: Ground, _near: boolean, [x, z, X, Z]: number[]) {
  const l = Math.hypot(X - x, Z - z),
    [u, v] = [(X - x) / l, (Z - z) / l],
    [a, b] = [(x + X) / 2, (z + Z) / 2],
    y = Math.max(ground(x, z), ground(X, Z)),
    turn = -Math.atan2(v, u)
  for (const [o, w, h] of [[0, 0.84, 0.78], [-0.78, 0.34, 0.46], [0.78, 0.34, 0.46]]) g.box(0xcbc1ab, a - v * o, y + h / 2 - 0.15, b + u * o, l, h + 0.3, w, turn)
}

/** The treehouse: a globe of rusted bars grown over with creeper, a deck inside it and a bridge from the hill. */
function treehouse(g: Batch, ground: Ground) {
  const [x, z, r] = parks.orb,
    [bx, bz, ex, ez] = parks.bridge,
    y = ground(x, z),
    mid = y + 4,
    deck = y + 2.4,
    rust = 0x6f4b39,
    n = 12
  const at = (a: number, t: number, k = 1): V => [x + Math.cos(a) * Math.sin(t) * r * k, mid + Math.cos(t) * r * k, z + Math.sin(a) * Math.sin(t) * r * k]
  const low = Math.acos(-4.25 / r)
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    for (let k = 0; k < 6; k++) rod(g, rust, at(a, 0.24 + ((low - 0.24) * k) / 6), at(a, 0.24 + ((low - 0.24) * (k + 1)) / 6), 0.14)
    for (const t of [0.24, 0.75, 1.25, 1.75]) rod(g, rust, at(a, t), at(a + (Math.PI * 2) / n, t), 0.09)
  }
  // Leaves of the creeper, thickest on the side of the hill.
  for (let k = 0; k < 150; k++) {
    const q = hash('creeper' + k),
      a = ((q % 997) / 997) * Math.PI * 2,
      t = 0.45 + (((q >> 10) % 613) / 613) * 1.6
    if (Math.cos(a - 3.4) < -0.55 && q % 3) continue
    const s = 0.6 + (q % 5) * 0.09,
      p = at(a, t, 1.02),
      e = at(a + s / r, t, 1.04),
      f = at(a, t + s / r, 1.05)
    g.quad(p, e, [e[0] + f[0] - p[0], e[1] + f[1] - p[1], e[2] + f[2] - p[2]], f, [0x4c6a35, 0x5b7a3e, 0x3f5a2e, 0x6d7f3f][q % 4])
  }
  g.cyl(0x7d6752, x, deck - 0.1, z, Math.sqrt(r * r - (deck - mid) ** 2) - 0.15, 0.2, 0, 0, n)
  const l = Math.hypot(ex - bx, ez - bz),
    [u, v] = [(ex - bx) / l, (ez - bz) / l],
    b = (s: number, o: number, h: number): V => [bx + u * s - v * o, deck + h, bz + v * s + u * o]
  g.quad(b(0, -1, 0), b(l, -1, 0), b(l, 1, 0), b(0, 1, 0), 0x7d5644)
  for (const o of [-1, 1]) for (const h of [-0.1, 0.6, 1.1]) rod(g, rust, b(0, o, h), b(l, o, h), h < 0 ? 0.2 : 0.07)
}

/** Rings painted on the ground, wide or as thin lines. */
function rings(g: Batch, ground: Ground, near: boolean, [x, z, r]: number[]) {
  const maze = r > 5,
    n = maze ? 9 : 4,
    w = maze ? 0.09 : r / 4,
    m = maze ? 40 : 24
  for (let k = 0; k < n; k++) {
    const q = maze ? r * (1 - k / n) : r - k * w,
      c = maze ? 0xb3a597 : [0x58648f, 0x76906a, 0x6a7597, 0xb29a78][k]
    if (maze && !near) continue
    for (let i = 0; i < m; i++) {
      if (maze && (i + k * 7) % m === 3) continue
      const at = (j: number, d: number): V => {
        const a = (j / m) * Math.PI * 2,
          [X, Z] = [x + Math.cos(a) * d, z + Math.sin(a) * d]
        return [X, ground(X, Z) + (near ? 0.1 : 0.24), Z]
      }
      g.quad(at(i, q - w), at(i + 1, q - w), at(i + 1, q), at(i, q), c)
    }
  }
}

export function parkWorks(file: (x: number, z: number, work: Work) => void, lay: Lay) {
  const put = (q: number[], draw: (g: Batch, ground: Ground, near: boolean, q: number[]) => void) => file(q[0], q[1], (g, ground, near) => draw(g, ground, near, q))
  for (const [kind, ...q] of parks.areas) {
    const p = pairs(q)
    file(p[0][0], p[0][1], (g, ground, near) => lay(g, ground, near, p, kind, kind === 'leaf' ? 0.012 : kind === 'slab' ? 0.004 : 0))
  }
  for (const [high, wide, ...q] of parks.walls) file(q[0], q[1], (g, ground, near) => (near || high > 0.55 || q.length > 40) && wall(g, ground, near, high, wide, pairs(q)))
  for (const [i, [x, z, l, d, h]] of blocks.entries())
    file(x, z, (g, ground, near) => {
      if (near || i % 2) g.box(lime[i % 3], x, ground(x, z) + h / 2 - 0.08, z, near ? l : l * 2, h + 0.16, d)
    })
  for (const q of parks.sails) file(q[1], q[2], (g, ground, near) => sail(g, ground, near, q))
  for (const q of parks.swings) put(q, swing)
  for (const q of parks.ants) put(q, ant)
  for (const q of parks.tables) put(q, table)
  const [mx, mz, mr] = parks.rings[2]
  const disc = Array.from({ length: 28 }, (_, k): Point => [mx + Math.cos((k / 14) * Math.PI) * mr, mz + Math.sin((k / 14) * Math.PI) * mr])
  file(mx, mz, (g, ground, near) => lay(g, ground, near, disc, 'maze'))
  for (const q of parks.rings) put(q, rings)
  for (const [x, z] of pairs(parks.lamps))
    file(x, z, (g, ground, near) => {
      const y = ground(x, z)
      g.cyl(0x7f8583, x, y + 2.1, z, 0.06, 4.4, 0, 0, near ? 6 : 3)
      if (near) g.cyl(0x6e7472, x, y + 4.3, z, 0.42, 0.07, 0, 0, 12)
    })
  pairs(parks.tower).forEach(([x, z], k) => file(x, z, (g, ground, near) => tower(g, ground, near, x, z, k > 0)))
  file(parks.orb[0], parks.orb[1], treehouse)
  // Small things, which are not drawn from afar.
  file(parks.chess[0], parks.chess[1], (g, ground, near) => {
    if (!near) return
    const [x, z] = parks.chess,
      [c, s] = [Math.cos(-0.3), Math.sin(-0.3)]
    const at = (i: number, j: number): V => {
      const [u, v] = [(i - 4) * 0.46, (j - 4) * 0.46],
        [X, Z] = [x + u * c - v * s, z + u * s + v * c]
      return [X, ground(X, Z) + 0.1, Z]
    }
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) g.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), (i + j) % 2 ? 0xd2cbbb : 0x55564f)
  })
  for (const [x, z] of pairs(parks.tennis))
    file(x, z, (g, ground, near) => {
      const y = ground(x, z)
      g.box(0x6d6f78, x, y + 0.75, z, 1.52, 0.06, 2.74, 0.35)
      if (!near) return
      g.box(0xdedfda, x, y + 0.86, z, 1.8, 0.15, 0.02, 0.35)
      for (const s of [-0.8, 0.8]) g.box(0x9b968b, x + s * Math.sin(0.35), y + 0.36, z + s * Math.cos(0.35), 0.9, 0.74, 0.22, 0.35)
    })
  const line = (q: Point[], work: (g: Batch, at: (i: number, h: number) => V, i: number, near: boolean) => void) =>
    q.forEach((p, i) => file(p[0], p[1], (g, ground, near) => work(g, (k, h) => [q[k][0], ground(...q[k]) + h, q[k][1]], i, near)))
  const spans = pairs(parks.balance)
  line(spans, (g, at, i, near) => {
    if (!near) return
    rod(g, dark, at(i, -0.2), at(i, 2.1), 0.12)
    if (!i) return
    rod(g, 0x3b82b4, at(i - 1, 2), at(i, 2), 0.1)
    rod(g, 0x3b82b4, at(i - 1, i % 2 ? 0.4 : 0.8), at(i, i % 2 ? 0.8 : 0.4), 0.12)
    rod(g, dark, at(i - 1, 2), at(i, 0.6), 0.03)
  })
  file(parks.fossil[0], parks.fossil[1], (g, ground, near) => {
    // A pale beast half out of the ground, to climb on.
    const [x, z, X] = parks.fossil
    for (let k = 0; k < 7; k++) {
      const t = k / 6,
        a = x + (X - x) * t,
        s = 0.28 + Math.sin(t * Math.PI) * 0.4
      if (near || k % 2) g.oval(0xddd8ca, a, ground(a, z) + s * 0.6, z + Math.sin(t * 5) * 0.4, 0.42, s, s * 0.8, 0, 0, 0, !near)
    }
  })
  file(parks.slide[0], parks.slide[1], (g, ground, near) => {
    if (!near) return
    const [x, z, X, Z] = parks.slide,
      y = ground(x, z)
    for (let i = 0; i < 6; i++) {
      const at = (t: number, o: number, h: number): V => [x + (X - x) * t + o + Math.sin(t * 3) * 0.3, y + 1.5 - 1.3 * t + h, z + (Z - z) * t]
      const [a, b] = [i / 6, (i + 1) / 6]
      g.quad(at(a, -0.28, 0), at(a, 0.28, 0), at(b, 0.28, 0), at(b, -0.28, 0), 0xd9a92e)
      for (const o of [-0.28, 0.28]) g.quad(at(a, o, 0), at(b, o, 0), at(b, o, 0.2), at(a, o, 0.2), 0xd9a92e, 1, 1, 0.8)
    }
    rod(g, 0x8b8f8c, [x, y, z], [x, y + 1.5, z], 0.1)
  })
  const shell = pairs(parks.shell)
  line(shell, (g, at, i, near) => {
    if (!i) return
    const [a, b] = [at(i - 1, 0), at(i, 0)],
      n = near ? 6 : 2
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n,
        p: V = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
      rod(g, timber[k % 3], [p[0], p[1] - 0.1, p[2]], [p[0], p[1] + 2.3, p[2]], near ? 0.13 : 0.4)
    }
    rod(g, dark, at(i - 1, 2.3), at(i, 2.3), 0.12)
  })
}
