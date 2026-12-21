import { avenue } from './avenuePlan'
import { radial, wall, type Face } from './frontage'
import type { Batch } from './mesh'
import { bakery, porchPosts, tenthLots } from './tenthPlan'
import { windowBand } from './windowGrid'
import type { Building, Point } from './world'

type Grade = (x: number, z: number) => number
const pale = 0xd9c6a6,
  cream = 0xe9dcc1,
  buff = 0xba8864,
  recess = 0x503e36
const bronze = 0x302f29,
  pane = 0x22465b,
  teal = 0x21574e

function panel(
  f: Face,
  c: number,
  t: number,
  bottom: number,
  top: number,
  depth: number,
  width: number,
  brick = false
) {
  const l = t - width / 2,
    r = t + width / 2
  f.g.quad(
    f.at(l, bottom, depth),
    f.at(r, bottom, depth),
    f.at(r, top, depth),
    f.at(l, top, depth),
    c,
    1,
    1,
    0.75
  )
  // The custom wall shader adds 10,000 to recover the material band.
  const u = brick ? 1000 : 3000
  const w = width / (brick ? 0.22 : 0.89),
    h = (top - bottom) / (brick ? 0.075 : 0.46)
  f.g.uv.splice(-8, 8, u, 0, u + w, 0, u + w, h, u, h)
}

function glass(
  f: Face,
  t: number,
  y: number,
  d: number,
  w: number,
  h: number,
  n: number,
  floor: number,
  phase: number
) {
  f.plate(pane, t, y, d, w, h)
  windowBand(f.g, n, floor, phase)
}

function arch(
  f: Face,
  t: number,
  bottom: number,
  spring: number,
  r: number,
  level: number,
  near: boolean,
  wood = false
) {
  const trim = wood ? teal : bronze
  const { plate } = f
  const ry = r * (wood ? 0.63 : 1)
  radial(f, cream, t, spring, 0.047, r + 0.23, ry + 0.23, true)
  radial(f, recess, t, spring, 0.068, r + 0.075, ry + 0.075, true)
  radial(f, trim, t, spring, 0.082, r, ry, true)
  radial(f, pane, t, spring, 0.094, r - 0.075, ry - 0.075, true)
  const h = spring - bottom
  plate(trim, t, bottom + h / 2, 0.09, r * 2, h + 0.04)
  glass(f, t, bottom + h / 2, 0.105, r * 2 - 0.15, h - 0.14, 2, level, Math.round(100 + t) * 3)
  if (!near) return
  for (const sign of [-1, 1]) {
    f.box(cream, t + (r + 0.134) * sign, bottom + h / 2, 0.1, 0.178, h, 0.198)
    f.box(pale, t + (r + 0.135) * sign, spring, 0.118, 0.326, 0.151, 0.258)
    const a = sign * 0.79
    f.box(
      trim,
      t + Math.sin(a) * r * 0.5,
      spring + Math.cos(a) * ry * 0.5,
      0.129,
      0.047,
      Math.hypot(Math.sin(a) * r, Math.cos(a) * ry),
      0.044,
      0,
      -a
    )
  }
  f.box(trim, t, bottom + (h + ry) / 2, 0.126, 0.076, h + ry, 0.059)
  f.box(trim, t, spring, 0.126, r * 2, 0.092, 0.08)
  f.box(cream, t, bottom, 0.124, r * 2 + 0.55, 0.12, 0.312)
}

// 1001 faces both Tenth and Congress. Its tall arched lights stop at
// the party wall, below the cross street wing of the taller neighbor.
function corner(f: Face, near: boolean, grade: Grade) {
  const n = Math.round(f.length / 4.12),
    pitch = f.length / n
  const [x, , z] = f.at(f.m, 0, 0)
  const bottom = grade(x, z)
  panel(f, buff, f.m, bottom - 2.4, 41.64, 0.009, f.length, true)
  for (let j = 0; j < n; j++) {
    const t = (j + 0.5) * pitch
    const [x, , z] = f.at(t, 0, 0)
    const start = grade(x, z) + 0.15
    const w = pitch * 0.725
    arch(f, t, 36.71, 39.19, w * 0.5, 3, near)
    f.plate(recess, t, 33.13, 0.032, w + 0.21, 6.92)
    for (let k = 0; k < 2; k++) {
      const y = 31.58 + k * 3.3
      glass(f, t, y, 0.055, w, 2.93, 2, k + 1, j * 5 + 3)
      if (near) {
        f.plate(bronze, t, y, 0.063, 0.08, 2.96)
        f.plate(bronze, t, y + 0.72, 0.072, w, 0.071)
      }
    }
    if (near) {
      f.box(pale, t, 36.56, 0.095, w + 0.48, 0.25, 0.26)
      f.box(cream, t, 33.22, 0.087, w + 0.24, 0.195, 0.192)
      if (j === Math.floor(n / 2)) arch(f, t, start, 28.54, w * 0.5, 0, true)
      else {
        const y = (29.47 + start) / 2,
          h = 29.47 - start
        glass(f, t, y, 0.072, w, h, 3, 0, j * 4)
        for (const side of [-1, 1]) f.box(bronze, t + (side * w) / 6, y, 0.12, 0.067, h, 0.07)
        f.plate(bronze, t, 28.59, 0.13, w, 0.102)
      }
    }
  }
  for (const [y, d, h, c] of [
    [41.56, 0.36, 0.24, cream],
    [41.3, 0.22, 0.14, recess],
    [29.71, 0.26, 0.24, pale],
    [29.49, 0.22, 0.105, bronze],
  ]) {
    f.box(c, f.m, y, 0.095, f.length + 0.05, h, d)
  }
  if (near)
    for (let j = 0; j <= n; j++) {
      const t = j * pitch
      f.box(pale, t, 33.61, 0.1, 0.39, 15.9, 0.27)
      f.box(cream, t, 29.81, 0.17, 0.63, 0.22, 0.41)
    }
}

function upper(f: Face, near: boolean, front: boolean) {
  const w = f.length,
    n = Math.max(1, Math.round((w - 1.2) / 1.64))
  panel(f, 0xc7b898, f.m, 24, 63.64, 0, w)
  for (let k = 0; k < 10; k++) {
    const y = 28.1 + 3.57 * k
    const span = w - (front ? 2.95 : 1.34)
    const center = f.m + (front ? 0.84 : 0)
    f.plate(0x373735, center, y, 0.034, span + 0.26, 2.56)
    glass(f, center, y + 0.05, 0.052, span, 2.3, n, k, front ? 82 : 14)
    if (!near) continue
    for (let j = 1; j < n; j++)
      f.plate(0x736f64, center + span * (j / n - 0.5), y + 0.03, 0.066, 0.065, 2.45)
    f.box(0x675f53, center, y + 1.286, 0.22, span + 0.45, 0.135, 0.5)
    if (k > 0 || !front) f.box(pale, center, y - 1.39, 0.193, span + 0.71, 0.274, 0.56)
    if (front && k > 0) {
      // Set a shaded loggia into the west ribbon and retain a narrow return.
      const t = f.length * 0.705
      f.box(pale, t - 2.29, y, 0.38, 0.35, 3.57, 0.87)
      f.box(pale, t + 2.29, y, 0.38, 0.35, 3.57, 0.87)
      f.box(cream, t, y - 1.45, 0.72, 4.83, 0.39, 1.52)
      f.box(0x676259, t, y - 0.82, 1.35, 4.45, 0.85, 0.16)
      f.box(cream, t, y - 0.38, 1.35, 4.63, 0.1, 0.22)
    }
  }
  if (front) {
    f.box(cream, 1.03, 44.7, 0.222, 1.91, 37.62, 0.52)
    f.box(0xa18d76, 1.99, 44.64, 0.19, 0.112, 37.6, 0.56)
    if (near) {
      f.box(0x514c46, f.m - 3.93, 29.38, 1.13, 7.55, 0.32, 2.38)
      f.box(cream, f.m - 3.93, 29.55, 1.17, 7.7, 0.12, 2.4)
      const t = f.m - 3.93
      f.plate(bronze, t, 27.11, 0.18, 5.08, 4.12)
      for (let i = 0; i < 4; i++) {
        const m = t + (i - 1.5) * 1.18
        glass(f, m, 27.43, 0.2, 1.09, 2.99, 1, 0, 12 + i)
        f.box(0x917f60, m, 26.99, 0.22, 1.15, 0.063, 0.093)
        if (i === 1 || i === 2)
          f.box(cream, m + (i === 1 ? 0.41 : -0.41), 27.14, 0.34, 0.045, 0.57, 0.072)
      }
      for (let i = 0; i < 5; i++) f.box(bronze, t + (i - 2) * 1.18, 27.11, 0.24, 0.11, 4.12, 0.22)
    }
  }
  f.box(cream, f.m, 63.44, 0.136, w, 0.32, 0.51)
}

// An original skyline and sunset on the south stucco, without reproducing
// the commissioned artwork or adding a shop name.
function mural(f: Face) {
  const w = f.length
  const at = (a: number, b: number, d: number) => f.at(w * a, 26.72 + 8.13 * b, d)
  const sky = [0xe1a45b, 0xc86a45, 0x864f56, 0x485468, 0x386177]
  for (let i = 0; i < 5; i++) {
    const y = i * 0.2,
      c = sky[i],
      next = sky[Math.min(i + 1, 4)]
    const k = f.g.pos.length / 3
    f.g.vertex(...at(0, y, 0.019), c)
    f.g.vertex(...at(1, y, 0.019), c)
    f.g.vertex(...at(1, y + 0.2, 0.019), next)
    f.g.vertex(...at(0, y + 0.2, 0.019), next)
    f.g.idx.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  radial(f, 0xfbc768, w * 0.364, 31.18, 0.043, 1.74, 1.74)
  for (let i = 0; i < 32; i++) {
    const angle = (i * Math.PI) / 16
    const ray = (d: number, a: number) =>
      f.at(w * 0.364 + Math.cos(a) * d, 31.18 + Math.sin(a) * d, 0.034)
    f.g.quad(
      ray(1.88, angle),
      ray(2.63 + 0.42 * (i % 2), angle),
      ray(2.63 + 0.42 * (i % 2), angle + 0.018),
      ray(1.88, angle + 0.051),
      0xf5bb6e
    )
  }
  for (let k = 0; k < 3; k++) {
    const crest = (i: number) =>
      0.358 - 0.119 * k + 0.098 * Math.sin(i * 0.57 + k * 1.7) + 0.04 * Math.cos(i * 1.39)
    const d = 0.06 + 0.014 * k
    for (let i = 0; i < 28; i++) {
      const a = i / 28,
        b = (i + 1) / 28
      f.g.quad(
        at(a, 0, d),
        at(b, 0, d),
        at(b, crest(i + 1), d),
        at(a, crest(i), d),
        [0x985347, 0x428384, 0x1b4749][k]
      )
    }
  }
}

function gallery(g: Batch, p: Point[], grade: Grade, near: boolean) {
  const f = wall(g, p[5], p[6], 0),
    w = f.length
  panel(f, 0xb78053, f.m, 24, 36.93, 0.01, w, true)
  for (let i = 0; i < 3; i++) {
    const t = ((i + 0.5) * w) / 3
    arch(f, t, 31.1, 33.71, 0.768, 1, near, true)
    f.plate(teal, t, 27.84, 0.04, 1.76, 3.66)
    glass(f, t, 27.98, 0.079, 1.56, 3.19, 2, 0, 13 + i * 2)
    f.plate(teal, t, 27.91, 0.11, 0.081, 3.42)
    f.plate(teal, t, 29.05, 0.12, 1.7, 0.095)
    if (near) {
      for (const d of [-1, 1]) {
        const x = t + 0.407 * d
        f.box(teal, x, 26.56, 0.136, 0.718, 0.89, 0.071)
        f.plate(0x164138, x, 26.55, 0.182, 0.575, 0.643)
        f.plate(0x326154, x, 26.57, 0.189, 0.498, 0.55)
        if (i === 1) f.box(0xe1b875, t + d * 0.129, 27.21, 0.215, 0.087, 0.196, 0.106)
        for (const y of [28.1, 29.44]) f.plate(teal, x, y, 0.143, 0.78, 0.051)
      }
    }
    if (near) for (const s of [-1, 1]) f.box(cream, t + s * 0.907, 27.85, 0.105, 0.125, 3.81, 0.147)
  }
  for (const [y, c, h, d] of [
    [36.99, pale, 0.175, 0.34],
    [36.76, cream, 0.15, 0.25],
    [36.26, recess, 0.148, 0.19],
    [35.92, cream, 0.123, 0.24],
  ]) {
    f.box(c, f.m, y, d / 2, w + 0.19, h, d)
  }
  if (near)
    for (let i = 0; i < 18; i++) f.box(buff, ((i + 0.5) * w) / 18, 36.51, 0.108, 0.16, 0.29, 0.235)
  const front = wall(g, avenue(-48.38, 317.21), avenue(-48.38, 311.19), 0)
  front.box(0x765743, front.m, 30.69, -1.54, 6.16, 0.232, 3.59)
  for (const [y, c, h] of [
    [30.58, cream, 0.23],
    [30.87, teal, 0.19],
    [31.04, pale, 0.092],
    [31.86, teal, 0.137],
    [31.97, cream, 0.076],
  ])
    front.box(c, front.m, y, 0.062, 6.17, h, 0.219)
  for (const v of porchPosts) {
    const [x, z] = avenue(-48.38, v)
    const y = grade(x, z) - 0.15,
      t = 317.21 - v
    front.box(teal, t, (31.99 + y) / 2, 0, 0.184, 31.99 - y, 0.184)
    if (!near) continue
    for (const h of [y + 0.32, 29.84, 30.33, 31.96]) front.box(cream, t, h, 0, 0.263, 0.123, 0.263)
    for (const s of [-1, 1])
      if (t + s * 0.43 > 0 && t + s * 0.43 < front.length)
        front.box(cream, t + s * 0.37, 30.04, 0, 0.147, 1.02, 0.119, 0, -s * 0.8)
  }
  if (near)
    for (let j = 0; j < 36; j++) {
      const t = ((j + 0.5) * front.length) / 36
      front.plate(cream, t, 31.43, 0.052, 0.073, 0.86)
      front.plate(pale, t, 31.48, 0.06, 0.131, 0.17)
      front.plate(cream, t, 30.41, 0.135, 0.123, 0.246)
    }
  for (const s of [-1, 1]) {
    const t = front.m + s * (front.m - 0.09)
    front.box(teal, t, 31.86, -1.52, 0.12, 0.132, 3.12)
    if (near)
      for (let i = 0; i < 16; i++) front.box(cream, t, 31.43, -0.12 - i * 0.193, 0.053, 0.87, 0.068)
  }
}

export function tenthExterior(b: Building, g: Batch, ground: Grade, near: boolean) {
  const lots = tenthLots(b)
  for (const [name, { p, top }] of Object.entries(lots)) {
    const mechanical = name === 'plant' || name === 'service' || name === 'stair'
    if (name === 'porch' || name === 'entry') continue
    const bottom = mechanical ? (name === 'stair' ? 41.55 : 63.49) : 23.1
    g.cap(p, top, mechanical ? 0x9c978a : 0x857c71)
    for (let j = 0; j < p.length; j++) {
      const a = p[j],
        e = p[(j + 1) % p.length]
      const f = wall(g, a, e, 0)
      if (name === 'tower' && [0, 2, 3, 4, 6, 7].includes(j)) {
        if (j === 2) upper(wall(g, p[1], p[4], 0), near, true)
        else if (j !== 3) upper(f, near, false)
        continue
      }
      if (name === 'corner' && (j === 0 || j === 1)) {
        corner(f, near, ground)
        continue
      }
      if (name === 'shop' && j === 5) {
        gallery(g, p, ground, near)
        continue
      }
      if (name === 'tower' && j === 1) continue
      if (name === 'tower' && j === 5) {
        // Exposed inside return at the back of the two lower roofs.
        panel(f, pale, f.m, 38.27, top, 0, f.length)
        continue
      }
      const c = mechanical ? 0xa79d88 : b.id === bakery ? 0xd9c6a7 : 0x9c876a
      panel(f, c, f.m, bottom, top, 0, f.length)
      if (name === 'shop' && j === 3 && near) mural(f)
      if (mechanical && near && f.length > 5) {
        for (let k = 0; k < 7; k++)
          f.plate(0x4a4b48, f.m, top - 1.5 + k * 0.135, 0.045, f.length * 0.7, 0.081)
      }
    }
  }
}
