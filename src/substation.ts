import type { Point } from './world'
import type { Ground } from './lavacaDetails'
import { hash, type Batch, type V } from './mesh'
import { siteFrame } from './siteFrame'
import { bays, breakers, poles, portals, shapes, transformers, turn, uprights, walls, yard } from './substationPlan'

// The substation beside the Seaholm plant: transformers and switchgear on
// gravel behind a wall of coloured pickets. src/substationPlan.ts has the plan
// and what of it is solid.
type Lay = (g: Batch, ground: Ground, near: boolean, ring: Point[], kind: string, more?: number) => void

const steel = 0x9ea5a4,
  bus = 0xbcc3c3,
  tank = 0xa9afab,
  dark = 0x7d8582,
  clay = 0x7d5a47,
  // One street photograph of December 2019: greens, with orange, brown and tan.
  pickets = [0x2e4636, 0x3a5a3f, 0x587a4b, 0x7f9a66, 0x2b3d33, 0xb2652f, 0x74492f, 0xa78a63, 0x4c6b45, 0x35503c]

/** A bar from one point to another. */
export function rod(g: Batch, c: number, [a, b, d]: V, [A, B, D]: V, wide: number) {
  const [x, y, z] = [A - a, B - b, D - d],
    flat = Math.hypot(x, z)
  g.box(c, (a + A) / 2, (b + B) / 2, (d + D) / 2, wide, wide, Math.hypot(flat, y), Math.atan2(x, z), -Math.atan2(y, flat))
}
/** A line that sags between two points. */
function wire(g: Batch, a: V, b: V, sag = 0.8, n = 5) {
  const at = (t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]
  for (let i = 0; i < n; i++) rod(g, 0x3c4142, at(i / n), at((i + 1) / n), 0.035)
}
/** A stack of brown insulators with a pale cap. */
function stack(g: Batch, [x, y, z]: V, high: number, r = 0.11, rx = 0, rz = 0) {
  g.cyl(clay, x, y, z, r, high, rx, rz, 6)
}

function wall(g: Batch, ground: Ground, near: boolean) {
  walls.forEach(({ a, b, low, high, gate }, side) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      [ux, uz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
    // `off` runs into the yard: the outline goes round against the sun.
    const at = (s: number, off: number, h: number): V => {
      const [x, z] = [a[0] + ux * s + uz * off, a[1] + uz * s - ux * off]
      return [x, ground(a[0] + ux * s, a[1] + uz * s) + h, z]
    }
    const tall = (s: number) => low + ((high - low) * s) / l
    if (gate) {
      // The leaf stands slid open behind the wall next to it.
      const m = near ? 14 : 1
      for (const h of [0.25, 1.4, 2.55]) rod(g, dark, at(l + 0.4, 0.45, h), at(l * 2, 0.45, h), 0.09)
      for (let i = 0; i <= m; i++) rod(g, dark, at(l + 0.4 + ((l - 0.4) * i) / m, 0.45, 0.2), at(l + 0.4 + ((l - 0.4) * i) / m, 0.45, 2.6), near ? 0.05 : 0.09)
      for (const s of [0, l]) g.box(steel, ...at(s, 0.1, 1.6), 0.22, 3.4, 0.22, -Math.atan2(uz, ux))
      return
    }
    const pitch = near ? 0.29 : 2.6,
      n = Math.max(1, Math.round(l / pitch)),
      w = near ? 0.105 : l / n / 2
    for (let i = 0; i < n; i++) {
      const s = ((i + 0.5) * l) / n,
        k = hash(`${side}/${Math.floor(i / 3)}`) % 3 ? hash(`${side}:${Math.floor(i / 5)}`) : hash(`${side}.${i}`),
        c = pickets[k % pickets.length],
        h = tall(s) + (near ? ((k >> 5) % 5) * 0.035 : 0)
      const p = (d: number, o: number, y: number) => at(s + d, o, y)
      g.quad(p(w, -0.03, -0.1), p(-w, -0.03, -0.1), p(-w, -0.03, h), p(w, -0.03, h), c, 1, 1, 0.8)
      g.quad(p(-w, 0.03, -0.1), p(w, 0.03, -0.1), p(w, 0.03, h), p(-w, 0.03, h), c, 1, 1, 0.8)
      if (!near) continue
      g.quad(p(w, 0.03, -0.1), p(w, -0.03, -0.1), p(w, -0.03, h), p(w, 0.03, h), c, 1, 1, 0.7)
      g.quad(p(-w, -0.03, -0.1), p(-w, 0.03, -0.1), p(-w, 0.03, h), p(-w, -0.03, h), c, 1, 1, 0.7)
    }
    if (!near) return
    // Rails and posts of steel on the inside.
    const m = Math.max(1, Math.round(l / 3))
    for (let i = 0; i < m; i++) for (const h of [0.5, 2.1]) rod(g, 0x565d5a, at((l * i) / m, 0.08, h), at((l * (i + 1)) / m, 0.08, h), 0.08)
    for (let i = 0; i <= m; i++) rod(g, 0x565d5a, at((l * i) / m, 0.12, 0), at((l * i) / m, 0.12, tall((l * i) / m) - 0.25), 0.1)
  })
}

function transformer(g: Batch, ground: Ground, near: boolean, p: Point, k: number) {
  const f = siteFrame(p, turn),
    y = ground(...p),
    at = (u: number, h: number, v: number): V => {
      const [x, z] = f.point(u, v)
      return [x, y + h, z]
    }
  const box = (c: number, u: number, h: number, v: number, w: number, t: number, d: number) => g.box(c, ...at(u, h, v), w, t, d, -turn)
  box(0x8f8a7f, 0, 0.12, 0, 5.2, 0.34, 3)
  box(tank, 0, 1.75, 0, 4, 2.9, 1.9)
  box(tank, 0, 3.26, 0, 4.2, 0.14, 2.1)
  if (!near) return
  // Radiators on both long sides, the oil vessel on its brackets, a cabinet.
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) box(dark, -1.7 + i * 0.42, 1.7, s * 1.28, 0.1, 2.2, 0.66)
  rod(g, tank, at(-1.5, 4.25, -0.75), at(1.5, 4.25, -0.75), 0.72)
  for (const u of [-1, 1]) box(steel, u, 3.6, -0.75, 0.12, 0.7, 0.5)
  box(0xc2c6c1, 2.24, 1.35, 0.3, 0.5, 1.5, 1)
  for (const [i, u] of [-1.3, 0, 1.3].entries()) {
    stack(g, at(u, 4.15, 0.45), 1.7, 0.13, 0.16, 0)
    g.cyl(bus, ...at(u, 5.1, 0.6), 0.05, 0.35, 0, 0, 5)
    if ((i + k) % 3) stack(g, at(u + 0.4, 3.7, -0.15), 0.8, 0.09)
  }
}

function bay(g: Batch, ground: Ground, near: boolean, p: Point) {
  const f = siteFrame(p, turn),
    y = ground(...p),
    at = (u: number, v: number, h: number): V => {
      const [x, z] = f.point(u, v)
      return [x, y + h, z]
    }
  for (const [u, v] of uprights) {
    const [x, , z] = at(u, v, 0)
    g.cyl(steel, x, y + 3.1, z, 0.1, 6.4, 0, 0, near ? 6 : 3)
  }
  for (const v of [-5.5, 0, 5.5]) rod(g, steel, at(-6.2, v, 6.35), at(6.2, v, 6.35), 0.17)
  if (!near) return
  for (const u of [-6, -2, 2, 6]) rod(g, steel, at(u, -5.7, 4.3), at(u, 5.7, 4.3), 0.14)
  // Busbars on insulators: three below along the bay, three above across it.
  for (const o of [-1, 0, 1]) {
    rod(g, bus, at(-6.4, 2.75 + o * 1.35, 5.35), at(6.4, 2.75 + o * 1.35, 5.35), 0.075)
    rod(g, bus, at(o * 2.6, -5.8, 7.35), at(o * 2.6, 5.8, 7.35), 0.075)
    for (const u of [-6, 2]) stack(g, at(u, 2.75 + o * 1.35, 4.85), 0.95, 0.085)
    for (const v of [-5.5, 5.5]) stack(g, at(o * 2.6, v, 6.9), 0.9, 0.085)
    // Disconnect switches: a pair of insulators with a blade between.
    for (const v of [-1.1, -4.2]) stack(g, at(-4 + o * 1.3, v, 4.85), 0.95, 0.085)
    rod(g, bus, at(-4 + o * 1.3, -1.1, 5.35), at(-4 + o * 1.3, -4.2, 5.35), 0.06)
    rod(g, bus, at(o * 2.6, 2.75 + o * 1.35, 5.35), at(o * 2.6, 2.75 + o * 1.35, 7.35), 0.05)
  }
  rod(g, steel, at(-5.6, -1.1, 4.35), at(-1.5, -1.1, 4.35), 0.12)
  rod(g, steel, at(-5.6, -4.2, 4.35), at(-1.5, -4.2, 4.35), 0.12)
}

function breaker(g: Batch, ground: Ground, near: boolean, p: Point) {
  const f = siteFrame(p, turn),
    y = ground(...p)
  for (const u of [-0.8, 0, 0.8]) {
    const [x, z] = f.point(u, 0)
    g.cyl(0xc4c9c6, x, y + 1.25, z, 0.3, 1.5, 0, 0, near ? 8 : 4)
    if (near) for (const s of [-1, 1]) {
      const [X, Z] = f.point(u, s * 0.55)
      stack(g, [X, y + 2.55, Z], 1.35, 0.12, s * 0.42 * Math.cos(turn), s * 0.42 * Math.sin(turn))
    }
  }
  if (near) g.box(steel, ...([p[0], y + 0.32, p[1]] as V), 2.5, 0.5, 0.8, -turn)
}

function portal(g: Batch, ground: Ground, near: boolean, [p, q, beam, tip]: (typeof portals)[number]) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]),
    [ux, uz] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l],
    y = Math.min(ground(...p), ground(...q)),
    at = (s: number, h: number, o = 0): V => [p[0] + ux * s - uz * o, y + h, p[1] + uz * s + ux * o]
  for (const s of [0, l]) {
    // Two chords laced together, drawn to a point at the tip.
    for (const o of [-0.4, 0.4]) rod(g, steel, at(s, -0.2, o), at(s, beam, o * 0.7), 0.17)
    if (tip > beam) rod(g, steel, at(s, beam), at(s, tip), 0.12)
    if (near) for (let h = 0.6, k = 1; h < beam - 1; h += 1.25, k = -k) rod(g, steel, at(s, h, 0.4 * k), at(s, h + 1.25, -0.4 * k), 0.07)
  }
  for (const h of [beam - 0.45, beam]) rod(g, steel, at(-0.4, h), at(l + 0.4, h), 0.15)
  if (!near) return
  for (let s = 0, k = 1; s < l - 0.6; s += 0.8, k = -k) rod(g, steel, at(s, beam - 0.22 - 0.22 * k), at(s + 0.8, beam - 0.22 + 0.22 * k), 0.06)
  for (const t of [0.2, 0.5, 0.8]) {
    stack(g, at(l * t, beam - 1.1), 1.2, 0.1)
    rod(g, bus, at(l * t, beam - 1.7), at(l * t, 7.35), 0.05)
  }
}

export function substation(g: Batch, ground: Ground, near: boolean, lay: Lay) {
  lay(g, ground, near, yard, 'gravel')
  wall(g, ground, near)
  transformers.forEach((p, k) => {
    const f = siteFrame(p, turn)
    lay(g, ground, near, [f.point(-4.4, -3.6), f.point(4.4, -3.6), f.point(4.4, 3.6), f.point(-4.4, 3.6)], 'pit')
    transformer(g, ground, near, p, k)
  })
  for (const p of bays) bay(g, ground, near, p)
  for (const p of breakers) breaker(g, ground, near, p)
  for (const p of portals) portal(g, ground, near, p)
  for (const [x, z, h] of poles) {
    const y = ground(x, z)
    g.cyl(0x8a8f8c, x, y + h / 2 - 0.2, z, 0.27, h, 0, 0, near ? 8 : 4)
    for (const k of [1.2, 3.4, 5.6]) g.box(steel, x, y + h - k, z, h > 28 ? 0.2 : 2.6, 0.14, h > 28 ? 2.6 : 0.2, -turn)
  }
  // The two tall poles in the south carry one frame.
  const [a, b] = [poles[3], poles[4]],
    over = (p: typeof a, h: number): V => [p[0], ground(p[0], p[1]) + h, p[1]]
  for (const h of [22, 27]) rod(g, steel, over(a, h), over(b, h), 0.3)
  if (near) {
    for (const [i, j] of [[0, 0], [1, 1], [2, 2], [3, 5], [4, 2]])
      for (const t of [0.2, 0.5, 0.8]) {
        const [x, z, h] = poles[i],
          [p, q, beam] = portals[j],
          v = (t - 0.5) * 4
        wire(g, [x + v, ground(x, z) + h - 1.4 - t * 3, z], [p[0] + (q[0] - p[0]) * t, ground(...p) + beam, p[1] + (q[1] - p[1]) * t], 1.4)
      }
  }
  // Rounded sculptures by Sharon Engelstein stand outside the wall. These are
  // shapes of our own in their places.
  for (const [x, z, w, h, blue] of shapes) {
    const y = ground(x, z),
      c = blue ? 0x4c8fb8 : 0xd9d8d1,
      n = near ? 5 : 1
    for (let k = 0; k < n; k++) {
      const s = 1 - k * 0.13
      g.oval(c, x + Math.sin(k * 2.4) * w * 0.2, y + h * (0.24 + k * 0.16), z + Math.cos(k * 2.4) * w * 0.2, w * 0.42 * s, h * 0.27, w * 0.4 * s, 0, k, 0, !near)
    }
  }
}
