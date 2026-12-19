import { avenue } from './avenuePlan'
import { face, pier } from './brazosFacade'
import { cathedralFace } from './brazosTenthPlan'
import { landingY, lowerFlight, porchFlight } from './cathedralSteps'
import { radial, type Face } from './frontage'
import type { Batch, V } from './mesh'

const chalk = 0xdbcdb2,
  stone = 0xb9aa91,
  ash = 0x938773,
  shade = 0x62584b,
  soot = 0x3a3631,
  glass = 0x303b40,
  iron = 0x746e62

// Both front and side flights are drawn from the same treads used by movement.
function stairs(g: Batch, near: boolean) {
  const p = (u: number, v: number, h: number): V => {
    const [x, z] = avenue(u, v)
    return [x, landingY(u) + h, z]
  }
  const { left, right, front, back, count, rise, run } = lowerFlight
  const floor = (j: number, h: number) => {
    const d = run * j
    return [
      p(left + d, front + d, h),
      p(right - d, front + d, h),
      p(right - d, back - d, h),
      p(left + d, back - d, h),
    ]
  }
  for (let j = 0; j < count; j++) {
    const h = (j + 1 - count) * rise
    const a = floor(j, h - rise),
      b = floor(j, h),
      c = floor(j + 1, h)
    for (let k = 0; k < 4; k++) {
      const n = (k + 1) % 4
      const edge = near ? floor(j, h - 0.027) : b
      g.quad(a[k], a[n], edge[n], edge[k], j % 2 ? ash : 0x9d8c74)
      g.quad(b[k], b[n], c[n], c[k], stone)
      if (near) {
        g.quad(edge[k], edge[n], b[n], b[k], chalk)
      }
    }
  }
  const q = floor(count, 0)
  g.quad(q[0], q[1], q[2], q[3], stone)
  const porch = porchFlight
  for (let j = 0; j < porch.count; j++) {
    const h = (j + 1) * porch.rise,
      v = porch.front + j * porch.run
    const l = porch.left,
      r = porch.right
    g.quad(p(l, v, 0), p(r, v, 0), p(r, v, h), p(l, v, h), ash)
    const end = j === porch.count - 1 ? cathedralFace : v + porch.run
    g.quad(p(l, v, h), p(r, v, h), p(r, end, h), p(l, end, h), chalk)
    for (const u of [l, r]) g.quad(p(u, v, 0), p(u, v, h), p(u, end, h), p(u, end, 0), stone)
  }
  if (!near) return
  const rail = (u: number, v: number, len: number, h: number, dy: number) => {
    const [x, z] = avenue(u, v + len / 2)
    g.box(
      iron,
      x,
      landingY(u) + h + dy / 2,
      z,
      0.052,
      0.052,
      Math.hypot(len, dy) + 0.14,
      -0.306,
      -Math.atan2(dy, len)
    )
    for (const t of [0.025, 0.5, 0.975]) {
      const [a, b] = avenue(u, v + t * len)
      g.box(iron, a, landingY(u) + h + t * dy - 0.53, b, 0.048, 1.06, 0.048, -0.306)
    }
  }
  for (const u of [112.97, 116.45, 119.53, 123.93, 127.01, 130.85])
    rail(u, front + 0.16, run * 9, 0.91 - rise * 9, rise * 9)
  for (const u of [119.53, 123.93]) rail(u, 360.63, 1.08, 0.92, 0.456)
}

function triangle(g: Batch, a: V, b: V, c: V, color: number) {
  const i = g.pos.length / 3
  for (const p of [a, b, c]) g.vertex(...p, color)
  g.idx.push(i, i + 1, i + 2)
}

// Follow the spring line around the jambs and pointed arch.
// Each successive reveal is recessed towards the timber door.
function arch(
  f: Face,
  t: number,
  y: number,
  spring: number,
  w: number,
  rise: number,
  d: number,
  color: number,
  n: number
) {
  f.plate(color, t, (y + spring) * 0.5, d, w * 2, spring - y)
  for (const s of [-1, 1]) {
    const edge = (i: number) => f.at(t + s * w * (1 - (i / n) ** 2), spring + (rise * i) / n, d)
    for (let i = 0; i < n; i++) {
      triangle(f.g, f.at(t, spring, d), edge(i), edge(i + 1), color)
    }
  }
}
function peak(f: Face, t: number, y: number, w: number, h: number, d: number, c: number) {
  const a = f.at(t, y + h, d)
  triangle(f.g, f.at(t - w, y, d), f.at(t + w, y, d), a, c)
}
// Sweep stone profiles down both sides of the arch. Width and projection
// vary independently, leaving an actual return between glass and limestone.
type Moulding = [width: number, height: number, depth: number, color: number]
function surround(f: Face, t: number, base: number, spring: number, bands: Moulding[], n: number) {
  for (const s of [-1, 1]) {
    const edge = ([w, h, d]: Moulding, k: number) =>
      k < 0 ? f.at(t + s * w, base, d) : f.at(t + s * w * (1 - (k / n) ** 2), spring + (h * k) / n, d)
    for (let j = 1; j < bands.length; j++) {
      const a = bands[j - 1],
        b = bands[j]
      for (let k = -1; k < n; k++) f.g.quad(edge(a, k), edge(a, k + 1), edge(b, k + 1), edge(b, k), b[3])
    }
  }
}

function sill(f: Face, t: number, y: number, width: number, d: number, h: number) {
  f.plate(stone, t, y, d, width, h)
  for (const s of [-1, 1]) {
    const x = t + (s * width) / 2
    f.g.quad(
      f.at(x, y - h / 2, d),
      f.at(x, y + h / 2, d),
      f.at(x, y + h / 2, 0),
      f.at(x, y - h / 2, 0),
      ash
    )
    const Y = y + (s * h) / 2
    f.g.quad(
      f.at(t - width / 2, Y, d),
      f.at(t + width / 2, Y, d),
      f.at(t + width / 2, Y + s * 0.1, 0),
      f.at(t - width / 2, Y + s * 0.1, 0),
      s === 1 ? chalk : shade
    )
  }
}

// Small lobes in the stone tracery and carved leaf tips.
function lobe(f: Face, t: number, y: number, d: number, r: number, h: number, c: number) {
  const p = (k: number) =>
    f.at(t + r * Math.cos((k * Math.PI) / 4), y + h * Math.sin((k * Math.PI) / 4), d)
  for (let k = 1; k < 7; k++) triangle(f.g, p(0), p(k), p(k + 1), c)
}

function niche(f: Face, t: number, y: number, d: number) {
  // The central figures are limestone reliefs with a tapered mantle,
  // recessed head and a fluted plinth.
  const point = (x: number, h: number, depth: number) => f.at(t + x, y + h, d + depth)
  for (const s of [-1, 1]) {
    f.g.quad(
      point(0.31 * s, 0, 0),
      point(0.24 * s, 0.85, 0.02),
      point(0.08 * s, 1.39, 0.11),
      point(0.12 * s, 0.31, 0.16),
      stone
    )
    f.g.quad(
      point(0.12 * s, 0.31, 0.16),
      point(0.08 * s, 1.39, 0.11),
      point(0, 1.24, 0.23),
      point(0, 0.06, 0.24),
      s === 1 ? chalk : 0xc9bca1
    )
    triangle(f.g, point(0.31 * s, 0, 0), point(0.12 * s, 0.31, 0.16), point(0, 0.06, 0.24), ash)
    f.g.quad(
      point(0.31 * s, 1.18, 0),
      point(0.09 * s, 1.38, 0.11),
      point(0.03 * s, 0.93, 0.27),
      point(0.34 * s, 0.68, 0),
      chalk
    )
  }
  lobe(f, t, y + 1.46, d + 0.107, 0.18, 0.23, stone)
  lobe(f, t, y + 1.46, d + 0.16, 0.125, 0.174, chalk)
  f.box(chalk, t, y - 0.055, d - 0.052, 0.81, 0.13, 0.56)
  peak(f, t, y - 0.44, 0.14, 0.32, d + 0.08, ash)
}

function rakes(f: Face, t: number, y: number, w: number, h: number, d: number) {
  for (const s of [-1, 1]) {
    const p = (q: number, drop: number, depth: number) =>
      f.at(t + s * q * w, y + h * (1 - q) - drop, depth)
    for (const [a, b, side, c] of [
      [0, 0.12, d, chalk],
      [0.12, 0.26, d - 0.048, stone],
      [0.26, 0.37, d - 0.11, ash],
      [0.37, 0.448, d - 0.08, chalk],
    ]) {
      f.g.quad(p(0, a, side), p(1, a, side), p(1, b, side), p(0, b, side), c)
    }
    f.g.quad(p(0, 0.448, d - 0.08), p(1, 0.448, d - 0.08), p(1, 0.448, 0), p(0, 0.448, 0), shade)
    f.g.quad(p(0, 0, d), p(1, 0, d), p(1, 0, 0), p(0, 0, 0), stone)
  }
}
// Fine diagonal lead cames stop at the stone mullions.
function lattice(f: Face, t: number, y: number, w: number, h: number) {
  for (const s of [-1, 1]) {
    for (let a = -w + 0.102; a < h; a += 0.254) {
      const lo = Math.max(0, -a),
        hi = Math.min(w, h - a)
      if (hi - lo < 0.045) continue
      const p = (q: number, d: number) => f.at(t + s * (q - w / 2), y + a + q + d, 0.223)
      f.g.quad(p(lo, 0), p(hi, 0), p(hi, 0.022), p(lo, 0.022), iron)
    }
  }
}
function masonryPier(f: Face, c: number, t: number, y: number, Y: number, d: number, w: number) {
  const start = f.g.uv.length
  pier(f, c, t, y, Y, d, w)
  const top = Y / 0.235,
    bottom = y / 0.235,
    left = 3000 + t * 3.5,
    right = left + w / 0.44
  f.g.uv.splice(start, 8, left, bottom, right, bottom, right, top, left, top)
}
function windowBay(f: Face, t: number, y: number, w: number, h: number, near: boolean) {
  const s = y + h - w * 0.86
  arch(f, t, y - 0.14, s, w * 0.5 + 0.19, w * 0.86 + 0.31, 0.12, ash, 3)
  arch(f, t, y, s, w * 0.5, w * 0.86, 0.151, glass, near ? 5 : 2)
  if (!near) return
  surround(
    f,
    t,
    y,
    s,
    [
      [w * 0.5 + 0.258, w * 0.86 + 0.39, 0.087, stone],
      [w * 0.5 + 0.175, w * 0.86 + 0.27, 0.35, chalk],
      [w * 0.5 + 0.092, w * 0.86 + 0.138, 0.313, stone],
      [w * 0.5, w * 0.86, 0.151, ash],
    ],
    4
  )
  sill(f, t, y - 0.073, w + 0.55, 0.374, 0.148)
  f.plate(chalk, t, (s + y) / 2, 0.172, 0.09, s - y)
  for (let i = 1; i < 4; i++) f.plate(iron, t, y + (s - y) * i * 0.25, 0.177, w, 0.04)
  if (w > 1.45) {
    for (const j of [-1, 1]) {
      arch(f, t + (j * w) / 4, y + 0.13, s - 0.39, w * 0.215, w * 0.43, 0.19, stone, 4)
      arch(f, t + (j * w) / 4, y + 0.13, s - 0.39, w * 0.18, w * 0.36, 0.21, glass, 4)
      lattice(f, t + (j * w) / 4, y + 0.13, w * 0.36, s - y - 0.54)
    }
    radial(f, stone, t, s + w * 0.36, 0.22, w * 0.135, w * 0.135)
    radial(f, glass, t, s + w * 0.36, 0.23, w * 0.092, w * 0.092)
  } else if (w > 1.2) lattice(f, t, y, w, s - y)
}

function entry(f: Face, mid: number, near: boolean) {
  const base = 34.17
  peak(f, mid, 39.13, 3.54, 3.69, 0.141, shade)
  peak(f, mid, 39.13, 3.31, 3.46, 0.15, chalk)
  peak(f, mid, 39.13, 3.03, 3.16, 0.161, stone)
  f.plate(stone, mid, 39.08, 0.124, 5.36, 0.231)
  // Keep the opening clear of the projecting tympanum, even on oblique views.
  for (const s of [-1, 1]) {
    masonryPier(f, stone, mid + s * 2.8, 33.48, 39.16, 0.53, 0.73)
    f.box(chalk, mid + s * 2.8, 39.13, 0.4, 0.91, 0.24, 0.84)
    f.plate(ash, mid + s * 2.45, 37.85, 0.29, 0.76, 2.61)
  }
  const profile: Moulding[] = near
    ? [
        [2.54, 3.57, 0.49, stone],
        [2.46, 3.48, 0.71, chalk],
        [2.32, 3.33, 0.74, stone],
        [2.29, 3.28, 0.59, shade],
        [2.11, 3.09, 0.62, chalk],
        [1.95, 2.95, 0.49, ash],
        [1.84, 2.82, 0.56, chalk],
        [1.69, 2.65, 0.39, stone],
        [1.55, 2.5, 0.42, chalk],
        [1.43, 2.37, 0.29, ash],
        [1.32, 2.25, 0.33, chalk],
        [1.26, 2.17, 0.067, shade],
      ]
    : [
        [2.54, 3.57, 0.49, stone],
        [1.61, 2.56, 0.45, chalk],
        [1.26, 2.17, 0.067, shade],
      ]
  surround(f, mid, base, 36.74, profile, near ? 6 : 3)
  arch(f, mid, base, 36.74, 1.26, 2.17, 0.065, 0x36231e, near ? 6 : 3)
  f.plate(0x1f1714, mid, 35.6, 0.078, 0.071, 2.66)
  if (!near) return
  rakes(f, mid, 39.13, 3.54, 3.69, 0.653)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const t = mid + s * (1.46 + j * 0.291)
      pier(f, j % 2 ? stone : chalk, t, base, 36.65, 0.377 + j * 0.135, 0.125)
      f.plate(ash, t, 36.46, 0.402 + j * 0.135, 0.18, 0.18)
    }
    for (let j = 0; j < 3; j++) f.plate(0x593729, mid + s * 0.637, 34.74 + 0.767 * j, 0.086, 1.008, 0.67)
    f.plate(0xac895e, mid + s * 0.146, 35.47, 0.11, 0.077, 0.33)
    sill(f, mid + s * 2.06, 36.68, 1.47, 0.85, 0.16)
    sill(f, mid + s * 2.46, 34.35, 1.29, 0.81, 0.25)
    for (let j = 3; j <= 6; j++) {
      const t = mid + s * (0.305 + j * 0.54)
      arch(f, t, 39.63, 40.73, 0.233, 0.41, 0.109, shade, 2)
      arch(f, t, 39.67, 40.7, 0.167, 0.297, 0.124, ash, 2)
      pier(f, chalk, t + s * 0.268, 39.48, 40.81, 0.143, 0.096)
    }
    const x = mid + s * 3.72
    arch(f, x, 35.32, 38.21, 0.536, 0.92, 0.181, shade, 4)
    arch(f, x, 35.42, 38.21, 0.451, 0.73, 0.201, ash, 4)
    niche(f, x, 35.91, 0.238)
  }
  sill(f, mid, 39.48, 8.64, 0.27, 0.14)
  sill(f, mid, 41.32, 8.65, 0.306, 0.17)
  niche(f, mid, 42.94, 0.71)
  lobe(f, mid, 40.94, 0.518, 0.39, 0.39, ash)
  for (let j = 0; j < 6; j++) {
    const a = (j * Math.PI) / 3
    lobe(f, mid + 0.197 * Math.cos(a), 40.94 + 0.197 * Math.sin(a), 0.55, 0.118, 0.118, chalk)
  }
  lobe(f, mid, 40.94, 0.57, 0.122, 0.122, stone)
}
function wheel(f: Face, t: number, y: number, near: boolean) {
  // Recessed glazing, sloped limestone reveal, and a ring of pierced
  // quatrefoils. The centre stays behind the figure above the entrance.
  const n = 16
  const point = (a: number, r: number, d: number) => f.at(t + Math.cos(a) * r, y + Math.sin(a) * r, d)
  const bands = near
    ? [
        [3.46, 0.06, ash],
        [3.34, 0.352, chalk],
        [3.22, 0.373, stone],
        [3.11, 0.26, ash],
        [3, 0.293, chalk],
        [2.91, 0.176, stone],
        [2.73, 0.129, ash],
      ]
    : [
        [3.46, 0.062, ash],
        [3.26, 0.286, chalk],
        [2.94, 0.19, stone],
        [2.73, 0.129, ash],
      ]
  for (let j = 1; j < bands.length; j++) {
    const [r, d] = bands[j - 1],
      [R, D, color] = bands[j]
    const count = near ? 32 : 16
    for (let i = 0; i < count; i++) {
      const a = (i * 2 * Math.PI) / count,
        b = ((i + 1) * 2 * Math.PI) / count
      f.g.quad(point(a, r, d), point(b, r, d), point(b, R, D), point(a, R, D), color)
    }
  }
  radial(f, 0x41525a, t, y, 0.112, 2.77, 2.77)
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * Math.PI) / n,
      p = (r: number, w: number, d: number) =>
        f.at(t + Math.cos(a) * r + Math.sin(a) * w, y + Math.sin(a) * r - Math.cos(a) * w, d)
    f.g.quad(
      p(0.58, -0.041, 0.208),
      p(2.78, -0.079, 0.208),
      p(2.78, 0.079, 0.208),
      p(0.58, 0.041, 0.208),
      stone
    )
    if (near) {
      const angle = a + Math.PI / n
      for (const side of [-1, 1]) {
        const arc = (j: number) => {
          const b = (Math.PI * 0.5 * j) / 3,
            r = 2.025 + 0.413 * Math.sin(b),
            w = side * 0.36 * Math.cos(b)
          return f.at(
            t + Math.cos(angle) * r + Math.sin(angle) * w,
            y + Math.sin(angle) * r - Math.cos(angle) * w,
            0.178
          )
        }
        for (let j = 0; j < 3; j++)
          triangle(f.g, point(angle, 0.588, 0.178), arc(j), arc(j + 1), i % 3 ? 0x294052 : 0x323745)
        f.g.quad(
          p(1.86, 0, 0.209),
          p(2.1, 0.17 * side, 0.209),
          p(2.26, 0.132 * side, 0.209),
          p(2.41, 0, 0.209),
          chalk
        )
      }
      for (const [b, r, size] of [
        [a, 2.54, 0.126],
        [angle, 2.205, 0.084],
      ]) {
        const x = t + r * Math.cos(b),
          h = y + r * Math.sin(b)
        lobe(f, x, h, 0.219, size + 0.046, size + 0.046, stone)
        lobe(f, x, h, 0.237, size, size, 0x223040)
      }
    }
  }
  radial(f, chalk, t, y, 0.248, 0.714, 0.714)
  radial(f, glass, t, y, 0.265, 0.599, 0.599)
}
// A clustered crown over the cut-stone drum. Narrow crockets break the
// silhouette at the top and at the successive changes of slope.
function finial(g: Batch, u: number, v: number, y: number, top: number, w: number, near: boolean) {
  const [x, z] = avenue(u, v)
  const n = near ? 8 : 4
  const point = (i: number, h: number, r: number): V => {
    const a = ((i + 0.5) * 2 * Math.PI) / n + 0.306
    const d = (r * w) / Math.cos(Math.PI / n)
    return [x + d * Math.cos(a), y + (top - y) * h, z + d * Math.sin(a)]
  }
  const sections = near
    ? [
        [0, 0.52],
        [0.05, 0.59],
        [0.11, 0.43],
        [0.23, 0.4],
        [0.25, 0.46],
        [0.28, 0.43],
        [0.63, 0.22],
        [0.65, 0.236],
        [0.89, 0.043],
        [0.91, 0.119],
        [0.937, 0.053],
        [0.972, 0.049],
        [1, 0],
      ]
    : [
        [0, 0.48],
        [0.27, 0.4],
        [1, 0],
      ]
  for (let j = 1; j < sections.length; j++) {
    const [a, b] = sections[j - 1],
      [c, d] = sections[j]
    for (let i = 0; i < n; i++) {
      const tint = j === 1 || j === 4 || j === 7 ? shade : j % 2 ? stone : j > 7 ? chalk : ash
      if (!d) triangle(g, point(i, a, b), point(i + 1, a, b), point(i, c, d), tint)
      else g.quad(point(i, a, b), point(i + 1, a, b), point(i + 1, c, d), point(i, c, d), tint)
    }
  }
  if (near) g.box(chalk, x, y + 0.954 * (top - y), z, 0.064 * (top - y), 0.132, 0.139, -0.306)
}
function bell(g: Batch, near: boolean) {
  const a = 126.43,
    b = 132.28,
    c = cathedralFace,
    d = 369.85
  const faces = [face(g, a, c, a, d), face(g, a, d, b, d), face(g, b, d, b, c), face(g, b, c, a, c)]
  for (const f of faces) {
    if (near) {
      sill(f, f.m, 62.92, f.length, 0.374, 0.223)
      sill(f, f.m, 59.88, f.length, 0.353, 0.157)
      for (const x of [1.812, f.length - 1.812]) {
        f.box(stone, x, 63.39, 0.164, 0.69, 0.661, 0.63)
      }
      if (f === faces[3]) niche(f, f.m, 54.46, 0.425)
    }
    for (const s of [-1, 1]) {
      const t = f.m + s * 1.01
      peak(f, t, 59.81, 1.06, 2.19, 0.17, shade)
      peak(f, t, 59.85, 0.91, 1.82, 0.209, stone)
      f.plate(soot, t, 56.92, 0.153, 1.73, 5.93)
      if (near) {
        for (let i = 0; i < 10; i++) {
          const h = 54.08 + i * 0.586
          g.quad(
            f.at(t - 0.837, h, 0.224),
            f.at(t + 0.837, h, 0.224),
            f.at(t + 0.837, h + 0.158, 0.154),
            f.at(t - 0.837, h + 0.158, 0.154),
            0x837763
          )
        }
        rakes(f, t, 59.81, 1.06, 2.19, 0.35)
        arch(f, t, 59.97, 60.32, 0.278, 0.42, 0.235, soot, 2)
      }
    }
    pier(f, stone, f.m, 53.62, 60.05, 0.254, 0.235)
    for (const h of [53.52, 59.89, 62.88]) f.plate(ash, f.m, h, 0.243, f.length, 0.195)
    for (const t of [0.28, f.length - 0.28]) {
      masonryPier(f, stone, t, 50.17, 63.32, 0.4, 0.783)
      if (near) for (const h of [53.5, 59.94, 62.9]) f.plate(chalk, t, h, 0.419, 0.88, 0.164)
    }
  }
  for (const u of [126.97, 131.74])
    for (const v of [364.35, 368.79]) finial(g, u, v, 62.94, 70.42, 1.36, near)
  for (const u of [126.66, 132.05]) finial(g, u, 366.63, 63.05, 66.71, 0.61, false)
  for (const v of [363.67, 369.58]) finial(g, 129.355, v, 63.05, 66.71, 0.61, false)
}
export function cathedralFront(g: Batch, near: boolean) {
  stairs(g, near)
  const front = face(g, 126.43, cathedralFace, 112.81, cathedralFace)
  const mid = 126.43 - 121.73
  entry(front, mid, near)
  wheel(front, mid, 45.09, near)
  for (const s of [-1, 1]) {
    const t = mid + s * 4.25
    masonryPier(front, stone, t, 33.29, 47.66, 0.46, 0.61)
    for (const y of [35.67, 39.58, 46.41]) front.plate(chalk, t, y, 0.475, 0.76, 0.178)
  }
  const tower = face(g, 132.28, cathedralFace, 126.43, cathedralFace)
  for (const s of [-1, 1]) windowBay(tower, tower.m + s * 0.695, 36, 1.049, 3.41, near)
  windowBay(tower, tower.m, 42.31, 2.71, 6.34, near)
  peak(tower, tower.m, 49.71, 2.13, 2.45, 0.21, shade)
  peak(tower, tower.m, 49.84, 1.72, 1.96, 0.24, stone)
  radial(tower, glass, tower.m, 50.66, 0.277, 0.351, 0.351)
  if (near) {
    // Projecting cross foot, trefoil ends and hood moulding.
    sill(front, mid, 53.47, 0.682, 0.489, 0.221)
    for (const s of [-1, 1]) {
      lobe(front, mid + s * 0.164, 57.22, 0.152, 0.108, 0.115, stone)
      lobe(front, mid + s * 0.627, 56.46, 0.161, 0.115, 0.118, stone)
      lobe(front, mid + s * 0.627, 56.14, 0.161, 0.115, 0.118, stone)
      const t = mid + s * 3.47
      lobe(front, t, 45.09, 0.22, 0.312, 0.376, ash)
      for (let j = 0; j < 4; j++)
        lobe(
          front,
          t + 0.134 * Math.cos((j * Math.PI) / 2),
          45.09 + 0.171 * Math.sin((j * Math.PI) / 2),
          0.239,
          0.109,
          0.126,
          stone
        )
    }
    rakes(front, mid, 47.96, 4.58, 5.65, 0.37)
    rakes(tower, tower.m, 49.71, 2.13, 2.45, 0.41)
    for (let j = 0; j < 4; j++)
      lobe(
        tower,
        tower.m + 0.147 * Math.cos((j * Math.PI) / 2),
        50.66 + 0.147 * Math.sin((j * Math.PI) / 2),
        0.316,
        0.125,
        0.125,
        stone
      )
    for (const y of [35.22, 39.85, 41.73, 49.61])
      sill(tower, tower.m, y, tower.length + 0.078, 0.67, 0.22)
    for (const s of [-1, 1]) {
      const t = tower.m + s * 2.434
      peak(tower, t, 40.14, 0.53, 0.89, 0.615, chalk)
      peak(tower, t, 49.84, 0.53, 0.89, 0.615, chalk)
    }
  }
  for (const t of [0.35, tower.length - 0.35]) {
    pier(tower, ash, t, 33.84, 50.17, 0.519, 0.724)
    if (near)
      for (let j = 0; j < 29; j++)
        tower.plate(j % 3 ? stone : 0xb2a28b, t, 34.74 + j * 0.51, 0.542, 0.76, 0.405)
  }
  if (!near)
    for (const y of [35.27, 39.85, 41.73, 49.61])
      tower.plate(chalk, tower.m, y, 0.57, tower.length, 0.245)
  bell(g, near)
  // The smaller turret has a single high lancet and a ground-level slit.
  // USGS class 6 peak at u114.69 v364.85, centred on the two slits.
  const turret = 126.43 - 114.69
  windowBay(front, turret, 35.76, 1.04, 3.61, near)
  windowBay(front, turret, 41.18, 1.32, 4.97, near)
  for (const t of [turret - 1.57, turret + 1.57]) masonryPier(front, stone, t, 33.45, 48.04, 0.291, 0.437)
  for (const y of [35.23, 39.91, 46.92, 47.87]) {
    if (near) sill(front, turret, y, 3.83, 0.413, 0.241)
    else front.plate(chalk, turret, y, 0.32, 3.78, 0.239)
  }
  g.box(stone, ...front.at(turret, 46.08, -1.746), 3.76, 4.13, 3.49, -0.306)
  finial(g, 114.69, 364.85, 47.82, 58.39, 2.93, near)
  // The cross stands over the gable, above the rose window.
  front.box(chalk, mid, 55.49, 0.05, 0.211, 3.81, 0.2)
  front.box(chalk, mid, 56.3, 0.05, 1.39, 0.206, 0.2)
  if (near) {
    for (const [u, v] of [
      [0, 57.36],
      [-0.71, 56.3],
      [0.71, 56.3],
    ])
      lobe(front, mid + u, v, 0.176, 0.18, 0.18, chalk)
    const side = face(g, 112.81, cathedralFace, 112.81, 395.89)
    for (const y of [39.91, 46.92, 47.87]) sill(side, 1.746, y, 3.512, 0.327, 0.241)
    surround(
      side,
      1.64,
      33.53,
      36.01,
      [
        [1.26, 1.89, 0.163, stone],
        [1.102, 1.718, 0.454, chalk],
        [0.91, 1.48, 0.28, ash],
      ],
      4
    )
    const westBell = face(g, 126.43, cathedralFace, 126.43, 369.85)
    peak(westBell, westBell.m, 49.71, 2.13, 2.45, 0.21, shade)
    peak(westBell, westBell.m, 49.84, 1.72, 1.96, 0.24, stone)
    rakes(westBell, westBell.m, 49.71, 2.13, 2.45, 0.41)
    lobe(westBell, westBell.m, 50.66, 0.279, 0.351, 0.351, glass)
    windowBay(side, 1.64, 41.13, 1.29, 4.72, true)
    arch(side, 1.64, 33.5, 36.01, 1.14, 1.79, 0.26, ash, 4)
    arch(side, 1.64, 33.57, 36.01, 0.91, 1.48, 0.28, soot, 4)
    for (const v of [367.42, 372.26, 377.1, 381.94, 386.78]) {
      const f = face(g, 114.81, v - 1, 114.81, v + 1)
      peak(f, 1, 46.48, 0.88, 1.14, 0.18, ash)
      f.plate(stone, 1, 46.04, 0.16, 1.68, 0.93)
      f.plate(glass, 1, 46.08, 0.207, 1.16, 0.81)
      for (const s of [-1, 1])
        g.quad(
          f.at(1, 47.68, 0.23),
          f.at(1 + s, 46.43, 0.23),
          f.at(1 + s, 46.43, -2),
          f.at(1, 47.68, -2),
          soot
        )
    }
  }
}
