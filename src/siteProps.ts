import type { Point } from './world'
import type { Batch, V } from './mesh'
import type { Ground } from './lavacaDetails'
import type { Face } from './frontage'
import { siteFrame, outward } from './siteFrame'

type Frame = ReturnType<typeof siteFrame>
/** A flat round plate on a wall that need not face a compass point. */
export function disc(f: Face, x: number, y: number, d: number, r: number, c: number, n = 24) {
  const i = f.g.pos.length / 3
  f.g.vertex(...f.at(x, y, d), c)
  for (let j = 0; j < n; j++) {
    const a = (j * 2 * Math.PI) / n
    f.g.vertex(...f.at(x + r * Math.cos(a), y + r * Math.sin(a), d), c)
    f.g.idx.push(i, i + 1 + j, i + 1 + ((j + 1) % n))
  }
}
const white = 0xeeeae2,
  red = 0xad2e39,
  blue = 0x172f53,
  galvanized = 0xa9acaa

/** Street-level parts for one site, placed in its own plan frame. */
export function siteProps(f: Frame, g: Batch, ground: Ground, near: boolean, light?: Batch) {
  const height = (u: number, v: number) => ground(...f.point(u, v))
  const at = (u: number, y: number, v: number): V => {
    const [x, z] = f.point(u, v)
    return [x, y, z]
  }
  function box(c: number, u: number, y: number, v: number, w: number, h: number, d: number, turn = 0, batch = g) {
    batch.box(c, ...at(u, y, v), w, h, d, -f.angle - turn)
  }
  // Four sides and a top, without the bottom nobody sees.
  function block(c: number, ring: Point[], y: number, Y: number, top = c) {
    const p = outward(ring)
    g.cap(p, Y, top)
    p.forEach(([x, z], i) => {
      const [X, Z] = p[(i + 1) % p.length]
      g.quad([x, y, z], [X, y, Z], [X, Y, Z], [x, Y, z], c)
    })
  }
  const place = (ring: Point[]) => ring.map(([u, v]) => f.point(u, v))
  // A retaining wall that follows the pavement below it, with a coping.
  function masonry(c: number, cope: number, u: number, v: number, U: number, V: number, top: number) {
    const foot = Math.min(height(u, v), height(U, V), height(u, V), height(U, v)) - 0.4
    block(c, f.rect(u, v, U, V), Math.min(foot, top - 0.3), top, cope)
    if (near) block(cope, f.rect(u - 0.04, v - 0.04, U + 0.04, V + 0.04), top - 0.09, top + 0.02)
  }
  // Steps from the level edge a-b down to the pavement along c-d.
  function flight(c: number, a: Point, b: Point, d: Point, e: Point, top: number, risers: number) {
    const n = near ? risers : 4
    const foot = [height(...d), height(...e)]
    const edge = (t: number, side: 0 | 1, k: number): V => {
      const [p, q] = side ? [b, e] : [a, d]
      return at(p[0] + (q[0] - p[0]) * t, top + (foot[side] - top) * (k / n), p[1] + (q[1] - p[1]) * t)
    }
    for (let i = 0; i < n; i++) {
      const s = i / n,
        t = (i + 1) / n
      g.quad(edge(s, 0, i + 1), edge(s, 1, i + 1), edge(s, 1, i), edge(s, 0, i), 0x9a9488)
      g.quad(edge(s, 0, i + 1), edge(t, 0, i + 1), edge(t, 1, i + 1), edge(s, 1, i + 1), c)
    }
  }
  // Posts and rails between two points, following a line or the ground.
  function rail(a: Point, b: Point, y: number, Y: number, h = 1.02, mesh = false, c = galvanized) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.max(1, Math.round(l / (near ? 1.95 : 4.6)))
    const turn = Math.atan2(b[1] - a[1], b[0] - a[0])
    const p = (t: number, dy: number): V => at(a[0] + (b[0] - a[0]) * t, y + (Y - y) * t + dy, a[1] + (b[1] - a[1]) * t)
    for (let i = 0; i <= n; i++) {
      // Four sides only: the rail covers the top and the foot is set in stone.
      const [cu, cv] = [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n],
        low = y + ((Y - y) * i) / n,
        r = 0.032
      const post = (j: number, dy: number): V =>
        at(cu + r * Math.cos(turn + ((j + 0.5) * Math.PI) / 2), low + dy, cv + r * Math.sin(turn + ((j + 0.5) * Math.PI) / 2))
      for (let j = 0; j < 4; j++) g.quad(post(j, 0), post(j + 1, 0), post(j + 1, h), post(j, h), c, 1, 1, 0.85)
    }
    // Upright faces and a flat top; both sides of a face are drawn.
    const bar = (lo: number, hi: number) => {
      g.quad(p(0, lo), p(1, lo), p(1, hi), p(0, hi), c)
      if (hi !== h) return
      const [du, dv] = [-Math.sin(turn) * 0.03, Math.cos(turn) * 0.03]
      const q = (t: number, s: number): V =>
        at(a[0] + (b[0] - a[0]) * t + du * s, y + (Y - y) * t + h, a[1] + (b[1] - a[1]) * t + dv * s)
      g.quad(q(0, -1), q(0, 1), q(1, 1), q(1, -1), c)
    }
    bar(h - 0.05, h)
    if (near) {
      bar(0.1, 0.135)
      if (mesh) for (let k = 1; k < 7; k++) bar(0.12 + k * 0.118, 0.135 + k * 0.118)
      else bar(h * 0.55, h * 0.55 + 0.03)
    }
  }
  function flag(u: number, v: number, kind: 'nation' | 'state', tall: number, seed = 0) {
    const y = height(u, v),
      top = y + tall
    g.cyl(0xa3a5a0, ...at(u, y + tall / 2, v), 0.065, tall, 0, 0, near ? 9 : 5)
    g.oval(0xc79e50, ...at(u, top + 0.06, v), 0.1, 0.1, 0.1, 0, 0, 0, true)
    const h = 1.5,
      w = kind === 'nation' ? 1.9 * h : 1.5 * h
    const point = (t: number, b: number, d: number): V => {
      const run = t * w
      return at(
        u - 0.08 - run * 0.93,
        top - 0.2 - h * b - 0.3 * t * t + 0.05 * t * Math.sin(t * 7 + seed),
        v + run * 0.3 + 0.15 * t * Math.sin(9 * t + seed * 1.4 + b * 0.6) + d
      )
    }
    // The cloth shares the marked flag coordinates that sway in the wind.
    const patch = (a: number, b: number, A: number, B: number, tint: number, d = 0) => {
      const n = Math.max(1, Math.ceil((A - a) * (near ? 9 : 4)))
      for (let j = 0; j < n; j++) {
        const s = a + ((A - a) * j) / n,
          t = a + ((A - a) * (j + 1)) / n
        g.quad(point(s, b, d), point(t, b, d), point(t, B, d), point(s, B, d), tint)
        const [q, r] = [seed + b * 0.15, seed + B * 0.15]
        g.uv.splice(-8, 8, 13000 + s, q, 13000 + t, q, 13000 + t, r, 13000 + s, r)
      }
    }
    if (kind === 'nation') {
      for (let j = 0; j < 13; j++) patch(j < 7 ? 0.4 : 0, j / 13, 1, (j + 1) / 13, j % 2 ? white : red)
      patch(0, 0, 0.4, 7 / 13, blue)
      if (near)
        for (let row = 0; row < 9; row++)
          for (let j = 0; j < (row % 2 ? 5 : 6); j++) {
            const a = ((j + 1 + (row % 2) * 0.5) * 0.4) / 7,
              b = (row + 1) * 0.054
            for (const d of [-0.015, 0.015]) patch(a - 0.007, b - 0.011, a + 0.007, b + 0.011, white, d)
          }
      return
    }
    patch(0, 0, 1 / 3, 1, blue)
    patch(1 / 3, 0, 1, 0.5, white)
    patch(1 / 3, 0.5, 1, 1, red)
    for (const side of [-1, 1]) {
      const vertex = (t: number, b: number) =>
        g.vertex(...point(t, b, 0.024 * side), white, 13000 + t, seed + b * 0.15)
      const start = g.pos.length / 3
      vertex(1 / 6, 0.5)
      for (let j = 0; j < 10; j++) {
        const r = j % 2 ? 0.071 : 0.183,
          angle = (Math.PI * j) / 5
        vertex(1 / 6 + (Math.sin(angle) * r) / 1.5, 0.5 - r * Math.cos(angle))
        g.idx.push(start, start + j + 1, start + 1 + ((j + 1) % 10))
      }
    }
  }
  function bollard(u: number, v: number, c = 0x3c4144) {
    const y = height(u, v)
    g.cyl(c, ...at(u, y + 0.46, v), 0.11, 1.0, 0, 0, near ? 8 : 6)
    if (near) g.cyl(0xc9ccca, ...at(u, y + 0.86, v), 0.114, 0.07, 0, 0, 8)
  }
  function lamp(u: number, v: number, tall = 3.6) {
    const y = height(u, v)
    g.cyl(0x25282a, ...at(u, y + tall / 2, v), 0.09, tall, 0, 0, near ? 8 : 5)
    g.box(0x25282a, ...at(u, y + tall + 0.05, v), 0.24, 0.1, 0.24, -f.angle)
    ;(light ?? g).cyl(0xffe9c4, ...at(u, y + tall - 0.24, v), 0.094, 0.4, 0, 0, near ? 8 : 5)
  }
  function bench(u: number, v: number, turn = 0) {
    const y = height(u, v),
      c = Math.cos(turn),
      s = Math.sin(turn)
    const part = (k: number, a: number, h: number, b: number, w: number, t: number, d: number) =>
      box(k, u + a * c - b * s, y + h, v + a * s + b * c, w, t, d, turn)
    for (const a of [-0.78, 0.78]) part(0x74797a, a, 0.24, 0, 0.07, 0.48, 0.46)
    for (let k = 0; k < 3; k++) part(galvanized, 0, 0.46, -0.17 + k * 0.165, 1.8, 0.035, 0.12)
    for (let k = 0; k < 2; k++) part(galvanized, 0, 0.64 + k * 0.17, 0.27, 1.8, 0.11, 0.035)
  }
  function shade(u: number, v: number, c: number) {
    // A cafe table, two chairs and an open parasol.
    const y = height(u, v)
    g.cyl(0xc4c6c3, ...at(u, y + 0.73, v), 0.52, 0.04, 0, 0, 10)
    g.cyl(0x8a8d8b, ...at(u, y + 1.22, v), 0.028, 2.44, 0, 0, 5)
    for (const s of [-1, 1]) {
      box(0xb9bcb9, u + s * 0.86, y + 0.45, v, 0.42, 0.04, 0.42)
      box(0xb9bcb9, u + s * 1.06, y + 0.68, v, 0.035, 0.44, 0.4)
      box(0x8d908e, u + s * 0.86, y + 0.22, v, 0.34, 0.44, 0.04)
    }
    const start = g.pos.length / 3
    g.vertex(...at(u, y + 2.72, v), c)
    for (let j = 0; j <= 8; j++)
      g.vertex(...at(u + 1.35 * Math.cos((j * Math.PI) / 4), y + 2.24, v + 1.35 * Math.sin((j * Math.PI) / 4)), c)
    for (let j = 1; j <= 8; j++) g.idx.push(start, start + j + 1, start + j)
  }
  // A plastic traffic barrier: a wide foot, a waist and a narrow head.
  function barrier(u: number, v: number, turn: number, c: number, [w, d]: readonly [number, number]) {
    const y = Math.min(height(u, v), height(u + 0.8, v), height(u - 0.8, v))
    const c0 = Math.cos(turn),
      s0 = Math.sin(turn)
    const rim: [number, number][] = [
      [d / 2, 0],
      [d / 2, 0.2],
      [0.13, 0.5],
      [0.09, 1.0],
    ]
    const p = (a: number, b: number, h: number): V => at(u + a * c0 - b * s0, y + h, v + a * s0 + b * c0)
    for (const s of [-1, 1])
      for (let i = 1; i < rim.length; i++) {
        const [b, h] = rim[i - 1],
          [B, H] = rim[i]
        g.quad(p(-w / 2, b * s, h), p(w / 2, b * s, h), p(w / 2, B * s, H), p(-w / 2, B * s, H), c)
        g.quad(p((s * w) / 2, -b, h), p((s * w) / 2, b, h), p((s * w) / 2, B, H), p((s * w) / 2, -B, H), c)
      }
    g.quad(p(-w / 2, -0.09, 1), p(-w / 2, 0.09, 1), p(w / 2, 0.09, 1), p(w / 2, -0.09, 1), c)
  }
  // Flat paving over the street grade, in strips short enough to follow it.
  function pave(c: number[], u: number, v: number, U: number, V: number, lift = 0.052, step = 2.4, batch = g) {
    const nu = Math.max(1, Math.ceil((U - u) / (near ? step : step * 3))),
      nv = Math.max(1, Math.ceil((V - v) / (near ? step : step * 3)))
    const p = (i: number, j: number) => {
      const a = u + ((U - u) * i) / nu,
        b = v + ((V - v) * j) / nv
      return at(a, height(a, b) + lift, b)
    }
    for (let i = 0; i < nu; i++)
      for (let j = 0; j < nv; j++)
        batch.quad(p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), c[(i * 7 + j * 5) % c.length])
  }
  return { at, box, block, place, masonry, flight, rail, flag, bollard, lamp, bench, shade, barrier, pave, height }
}
