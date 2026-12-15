import { wall, type Face } from './frontage'
import { colorado405, colorado415, fourthRow, fourthWestPlates } from './fourthWestPlan'
import { probeWindows, windowBand } from './windowGrid'
import { display } from './shopGlass'
import type { Batch, V } from './mesh'
import type { Building, Point } from './world'

type Grade = (x: number, z: number) => number
type Plates = ReturnType<typeof fourthWestPlates>

const black = 0x222527,
  iron = 0x36393a,
  slate = 0x51595b,
  bronze = 0x92724b,
  cream = 0xded4be,
  chalk = 0xe4e1d8,
  buff = 0xc9b79e,
  pink = 0xb89987,
  red = 0x874b3e,
  sand = 0xbb9a72,
  putty = 0x938879,
  glass = 0x354149,
  blue = 0x355463,
  steel = 0x768287,
  ash = 0xb6b8b4,
  rust = 0xb45936

function side(g: Batch, p: Point[], i: number) {
  return wall(g, p[i], p[(i + 1) % p.length], 0)
}
function atGrade(f: Face, t: number, ground: Grade) {
  const [x, , z] = f.at(t, 0, 0.21)
  return ground(x, z) + 0.113
}
function skin(f: Face, c: number, y: number, Y: number, brick = false, d = 0) {
  f.plate(c, f.m, (y + Y) / 2, d, f.length, Y - y)
  const u = brick ? 1000 : 3000,
    U = u + f.length / (brick ? 0.247 : 1.24),
    v = y / (brick ? 0.086 : 0.535),
    V = Y / (brick ? 0.086 : 0.535)
  f.g.uv.splice(-8, 8, u, v, U, v, U, V, u, V)
}
function pane(
  f: Face,
  c: number,
  t: number,
  y: number,
  Y: number,
  d: number,
  w: number,
  n: number,
  k: number,
  seed: number,
  floors = 1
) {
  f.plate(c, t, (y + Y) / 2, d, w, Y - y)
  windowBand(f.g, n, k, seed)
  if (floors !== 1) {
    const a = f.g.uv
    a[a.length - 1] = a[a.length - 3] = k + floors
  }
}
function post(f: Face, c: number, t: number, y: number, Y: number, w: number, d: number, back = 0) {
  f.plate(c, t, (Y + y) / 2, d, w, Y - y)
  for (const x of [t - w / 2, t + w / 2])
    f.g.quad(f.at(x, y, back), f.at(x, y, d), f.at(x, Y, d), f.at(x, Y, back), c)
}
function coping(f: Face, y: number, c: number, near: boolean) {
  f.box(c, f.m, y - 0.105, 0.093, f.length + 0.15, 0.21, 0.31)
  if (near) {
    f.plate(putty, f.m, y - 0.28, 0.052, f.length, 0.135)
    f.plate(c, f.m, y - 0.387, 0.086, f.length, 0.073)
  }
}
function guard(f: Face, y: number, near: boolean) {
  f.plate(iron, f.m, y + 0.99, -0.095, f.length, 0.076)
  const n = Math.ceil(f.length / (near ? 1.94 : 5.82))
  for (let i = 0; i <= n; i++) f.plate(iron, (i * f.length) / n, y + 0.5, -0.094, 0.065, 1.01)
  if (near)
    for (let i = 0; i < 5; i++) f.plate(slate, f.m, y + 0.124 + i * 0.178, -0.091, f.length, 0.028)
}

// The inner arc follows the actual cutout. The strip over it masks the
// square corners of the transom, leaving dark reveals as the eye turns.
function arch(
  f: Face,
  t: number,
  y: number,
  r: number,
  rise: number,
  top: number,
  c: number,
  edge: number,
  near: boolean,
  d: number,
  depth: number
) {
  const n = near ? 14 : 8,
    rough = rise === 1.25,
    trim = rough ? 0.303 : 0.142
  const ring = (i: number, dr: number, h: number) => {
    const a = Math.PI * (1 - i / n)
    return f.at(t + (r + dr) * Math.cos(a), y + (rise + dr) * Math.sin(a), h)
  }
  const head = (i: number) => f.at(t - r * Math.cos((i * Math.PI) / n), top, d)
  for (let i = 0; i < n; i++) {
    const a = ring(i, 0, d),
      b = ring(i + 1, 0, d)
    f.g.quad(a, b, head(i + 1), head(i), c)
    f.g.quad(ring(i, 0, depth), ring(i + 1, 0, depth), b, a, putty)
    const stone = rough ? [0xbeb9ad, 0xc9c2b4, 0xaca796, 0xb7b3a8][i % 4] : edge
    f.g.quad(
      ring(i, 0, d + 0.044),
      ring(i + 1, 0, d + 0.044),
      ring(i + 1, trim, d + 0.044),
      ring(i, trim, d + 0.044),
      stone
    )
    if (rough && near)
      f.g.quad(
        ring(i, trim, d + 0.045),
        ring(i + 1, trim, d + 0.045),
        ring(i + 1, trim + 0.055, d + 0.045),
        ring(i, trim + 0.055, d + 0.045),
        cream
      )
    if (near && i > 0)
      f.g.quad(
        ring(i, 0, d + 0.055),
        ring(i + 0.046, 0, d + 0.055),
        ring(i + 0.046, trim, d + 0.055),
        ring(i, trim, d + 0.055),
        putty
      )
  }
}

function shop(
  f: Face,
  ground: Grade,
  near: boolean,
  interior: boolean,
  id: number,
  n: number,
  head: number,
  arched: number,
  frame: number,
  trim: number
) {
  const pier = id === 416 ? 0.56 : id === 410 ? 0.821 : 0.435
  const depth = id === 416 ? -0.414 : -0.263
  // Unequal paired and single bays between broad brick jambs at 412.
  const cuts =
    id === 412
      ? [0.041, 0.168, 0.363, 0.493, 0.637, 0.831, 0.959]
      : Array.from({ length: n + 1 }, (_, i) => i / n)
  for (let j = 0; j < n; j++) {
    const step = (cuts[j + 1] - cuts[j]) * f.length,
      w = step - pier
    const t = f.length * cuts[j] + step / 2,
      y = atGrade(f, t, ground)
    const door = id === 412 ? j === 4 || j === 5 : j === Math.floor(n / 2),
      d = depth - (door ? 0.295 : 0)
    const rise = door ? 0 : id === 410 ? 0.892 : id === 412 ? 0.578 : 0.335
    const bottom = y + rise,
      bar = head - (id === 412 ? 1.461 : id === 410 ? 0.179 : 0.693)
    if (interior) {
      f.plate(chalk, t, (bottom + bar) / 2, d, w, bar - bottom)
      display(f.g, id === 416 ? 3 : id === 412 ? (j < 3 ? 5 : 1) : 2, w, id + 3 * j)
      continue
    }
    f.plate(black, t, (y + head) / 2, d - 0.072, w + 0.038, head - y + 0.025)
    f.box(frame, t, y - 0.486, d / 2, w, 0.97, 0.11 - d)
    if (!door) f.box(frame, t, y + rise / 2, d / 2, w, rise, 0.08 - d)
    pane(f, glass, t, bar, head + arched, d + 0.011, w, 2, 0, id + 3 * j)
    f.plate(trim, t, bar, d + 0.073, w, 0.129)
    const cap = head + arched + 0.259
    if (arched) arch(f, t, head, w / 2, arched, cap, frame, frame, near, 0.098, d - 0.077)
    const jamb = (x: number, l: number) => {
      post(f, frame, x, y - 1, cap, l, 0.101, -0.83)
      if (near && id !== 412) {
        f.box(frame, x, head - 0.064, 0.088, l + 0.164, 0.184, 0.316)
        for (let k = 0; k < 6; k++) {
          const z = y + 0.398 + k * 0.432
          if (id === 410)
            f.plate(k % 2 === 0 ? 0xaaa391 : 0xbbb4a1, x, z - 0.214, 0.119, l - 0.031, 0.397)
          f.plate(putty, x, z, id === 410 ? 0.133 : 0.124, l, 0.026)
        }
      }
    }
    if (j === 0) jamb(cuts[j] * f.length + pier / 4, pier / 2)
    jamb(f.length * cuts[j + 1] - (j === n - 1 ? pier / 4 : 0), j === n - 1 ? pier / 2 : pier)
    if (!near) continue
    if (id === 412) {
      for (let k = 0; k < 8; k++)
        f.plate(putty, t + ((k - 3.5) * w) / 8, (head + bar) / 2, d + 0.031, 0.027, head - bar)
      for (let k = 0; k < 5; k++) f.plate(putty, t, bar + 0.165 + 0.278 * k, d + 0.032, w, 0.026)
      if (rise)
        for (let k = 0; k < 8; k++)
          f.plate(putty, t + ((k - 3.5) * w) / 8, y + rise / 2, 0.046, 0.024, rise - 0.132)
    }
    for (const x of [t - w / 2, t + w / 2]) {
      f.box(trim, x, (y + bar) / 2, d + 0.034, 0.129, bar - y, 0.169)
      f.plate(bronze, x, (bar + y) / 2, d + 0.123, 0.021, bar - y)
    }
    f.plate(trim, t, (head + arched + y) / 2, d + 0.078, 0.069, head + arched - y)
    if (door)
      for (const sign of [-1, 1]) f.box(bronze, t + sign * 0.134, y + 1.24, d + 0.13, 0.04, 0.68, 0.065)
    if (!arched) f.box(trim, t, bar, d / 2, w, 0.168, 0.334 - d)
  }
}

function shops(q: Plates, g: Batch, ground: Grade, near: boolean, interior: boolean) {
  shop(side(g, q[3][0], 0), ground, near, interior, 416, 3, 20.93, 0.55, pink, 0x5b4738)
  shop(side(g, q[4][0], 0), ground, near, interior, 412, 6, 21.99, 0, 0xb09b7e, 0x7e705f)
  shop(side(g, q[6][0], 0), ground, near, interior, 410, 2, 19.68, 1.25, 0xbbb6a4, iron)
}

export function fourthWestDisplays(b: Building, g: Batch, ground: Grade) {
  if (b.id === fourthRow) shops(fourthWestPlates(b), g, ground, true, true)
  if (b.id === colorado405 || b.id === colorado415)
    lobbies(g, b.p, ground, true, b.id === colorado405, true)
}

function gasCompany(g: Batch, q: Plates, near: boolean, ground: Grade) {
  const front = side(g, q[0][0], 0),
    north = side(g, q[0][0], 1)
  for (const f of [front, north]) {
    const east = f === front,
      n = east ? 5 : 8
    const w = (f.length - 2.16) / n
    const base = Math.min(atGrade(f, 0, ground), atGrade(f, f.length, ground)) - 0.93
    f.plate(black, f.m, (base + 21.22) / 2, -0.63, f.length, 21.22 - base)
    const opening = east ? 1.62 : 0
    const doors = east ? 3 : 5
    for (let i = 0; i < doors; i++) {
      const span = (f.length - opening) / doors,
        t = opening + (i + 0.5) * span
      f.plate(0xd5cbb6, t, 19.338, -0.41, span, 3.251)
      // Use one row of the filtered masonry pattern for the board joints.
      // A separate narrow strip per joint breaks into dots at road distance.
      const u = 3000 + 32 * i,
        U = u + Math.ceil(span / 0.178)
      g.uv.splice(-8, 8, u, 0.21, U, 0.21, U, 0.79, u, 0.79)
      f.plate(slate, t, 17.25, -0.407, span, 0.932)
      post(f, cream, t - span / 2 + 0.088, base, 21.2, 0.186, 0.02, -0.67)
      if (near) f.plate(putty, t, 20.91, -0.39, span, 0.088)
    }
    post(f, cream, f.length - 0.089, base, 21.2, 0.185, 0.021, -0.67)
    if (east) {
      post(f, putty, 0.103, base, 21.14, 0.233, 0.023, -0.68)
      f.plate(0x594032, 0.852, 18.74, -0.534, 1.25, 2.55)
      for (const sign of [-1, 1]) {
        f.plate(black, 0.852 + sign * 0.46, 18.974, -0.513, 0.236, 1.984)
        if (near) f.box(bronze, 0.852 + sign * 0.085, 18.62, -0.483, 0.046, 0.649, 0.089)
      }
    }
    f.box(chalk, f.m, 21.374, -0.267, f.length, 0.876, 1.027)
    f.box(chalk, f.m, 24.942, -0.17, f.length, 0.454, 0.72)
    f.plate(chalk, f.m, 23.245, -0.386, f.length, 3.14)
    for (let j = 0; j < n; j++) {
      const t = 1.08 + (j + 0.5) * w
      const blind = east && (j === 1 || j === 3)
      if (!blind) pane(f, 0x333234, t, 21.816, 24.717, -0.33, w - 0.094, 2, 1, 22 + 2 * j)
      post(f, chalk, t - w / 2, 21.77, 24.802, 0.13, 0.233, -0.53)
      if (near && !blind) f.plate(iron, t, 23.299, -0.223, 0.074, 2.928)
    }
    for (const h of [0.548, f.length - 0.548]) post(f, chalk, h, 21.79, 24.74, 1.108, 0.237, -0.45)
    f.box(cream, f.m, 21.778, -0.065, f.length, 0.107, 0.649)
  }
  const roof = q[11][0]
  g.cap(roof, 28.51, 0x434343)
  for (let j = 0; j < 4; j++) {
    const f = side(g, roof, j)
    const n = j % 2 === 0 ? 3 : 6
    f.box(iron, f.m, 28.467, 0, f.length, 0.153, 0.134)
    for (let i = 0; i < n; i++) {
      const t = (i * f.length) / n
      f.box(iron, t, 26.859, 0, 0.119, 3.434, 0.12)
      if (near) {
        f.box(slate, t + 0.369, 28.054, 0, 1.082, 0.066, 0.082, 0, 0.762)
        f.box(slate, t + f.length / n - 0.369, 28.054, 0, 1.082, 0.066, 0.082, 0, -0.762)
      }
    }
    guard(f, 25.17, near)
  }
  if (near) {
    const front = side(g, roof, 3)
    for (let i = 1; i < 12; i++) front.box(iron, front.m, 28.411, -i * 2.2, front.length, 0.177, 0.109)
  }
}

// Masonry arches and individual peaked eyebrows of the Robertson building.
function robertson(f: Face, near: boolean) {
  const step = f.length / 3
  for (let j = 0; j < 3; j++) {
    const t = step * (j + 0.5),
      w = step - 0.612
    for (const k of [1, 2]) {
      const y = k === 1 ? 22.29 : 26.918,
        head = k === 1 ? 25.957 : 29.46,
        rise = k === 1 ? 0 : 1.639
      f.plate(0x4c3930, t, (y + head + rise) / 2, 0.054, w + 0.157, head + rise - y + 0.128)
      pane(f, 0x393b3c, t, y, head + rise, 0.098, w, 3, k, 43 + 3 * j)
      if (rise) arch(f, t, head, w / 2, rise, 31.45, red, pink, near, 0.19, 0.09)
      for (const x of [t - w / 2 + 0.06, t - w / 6, t + w / 6, t + w / 2 - 0.06]) {
        const height = head + rise * (Math.abs(t - x) > w * 0.3 ? 0.05 : 0.93) - y
        post(f, cream, x, y, y + height, 0.124, 0.21, 0.087)
      }
      f.box(cream, t, y - 0.088, 0.141, w + 0.293, 0.17, 0.293)
      f.plate(cream, t, k === 1 ? 25.066 : 29.43, 0.241, w, 0.162)
      if (near) {
        f.plate(0x74574c, t, y + 0.263, 0.224, w, 0.067)
        for (const sign of [-1, 1]) {
          const x = t + sign * (w / 2 + 0.138)
          post(f, red, x, y, head, 0.286, 0.216, 0.045)
          f.box(cream, x, head - 0.051, 0.196, 0.371, 0.235, 0.301)
        }
      }
    }
    // Low parapet between steep individual triangular peaks.
    const top = 33.493
    f.g.quad(
      f.at(t - step / 2, 31.398, 0.028),
      f.at(t + step / 2, 31.398, 0.028),
      f.at(t + 0.006, top, 0.028),
      f.at(t - 0.006, top, 0.028),
      red
    )
    for (const sign of [-1, 1]) {
      const l = step / 2 + 0.013,
        h = 1.996
      f.box(
        cream,
        t + (sign * l) / 2,
        top - h / 2,
        0.191,
        Math.hypot(l, h) + 0.133,
        0.282,
        0.335,
        0,
        -sign * Math.atan2(h, l)
      )
      if (near) {
        f.box(
          pink,
          t + (sign * l) / 2,
          top - h / 2 - 0.255,
          0.179,
          Math.hypot(l, h) + 0.09,
          0.117,
          0.251,
          0,
          -sign * Math.atan2(h, l)
        )
        f.box(pink, t + sign * 0.083, 32.042, 0.109, 0.147, 0.329, 0.212, 0, sign * 0.754)
      }
    }
    if (near) {
      f.box(cream, t, 33.403, 0.219, 0.331, 0.299, 0.398)
      f.plate(pink, t, 31.79, 0.098, 0.433, 0.129)
      f.plate(0x6b4134, t, 31.913, 0.226, 0.118, 0.129)
      for (let k = 0; k < 9; k++) f.plate(cream, t + (w * (k - 4)) / 9, 26.515, 0.146, 0.169, 0.126)
    }
  }
  for (const y of [21.893, 26.245, 26.788]) f.box(cream, f.m, y, 0.124, f.length + 0.121, 0.167, 0.367)
}

function telephone(f: Face, near: boolean) {
  const step = (f.length - 1.17) / 5
  for (let i = 0; i < 5; i++) {
    const t = 0.585 + step * (i + 0.5),
      w = step - 0.336
    pane(f, 0x333635, t, 21.968, 25.64, 0.063, w, 1, 1, 68 + i)
    arch(f, t, 25.081, w / 2, 0.563, 26.041, 0xa9977e, cream, near, 0.147, 0.049)
    f.plate(sand, t, 23.827, 0.154, w, 0.13)
    if (near) f.plate(sand, t, 23.79, 0.15, 0.059, 3.649)
  }
  for (let i = 0; i <= 5; i++) {
    const t = 0.585 + i * step
    f.g.cyl(cream, ...f.at(t, 23.462, 0.132), 0.126, 3.289, 0, 0, near ? 9 : 5)
    if (near) for (const y of [21.954, 24.93, 25.102]) f.box(buff, t, y, 0.131, 0.329, 0.139, 0.359)
  }
  f.box(cream, f.m, 21.576, 0.089, f.length, 0.41, 0.364)
  f.box(cream, f.m, 26.14, 0.125, f.length, 0.161, 0.36)
  // High stone parapet with a smaller central step above the roof.
  f.box(0xb8ac94, f.m, 27.284, -0.074, f.length, 1.143, 0.214)
  f.box(buff, f.m, 28.082, -0.071, 3.18, 0.621, 0.291)
  for (const sign of [-1, 1])
    post(f, 0xb2a590, f.m + sign * (f.m - 0.178), 21.62, 27.964, 0.355, 0.201, -0.109)
  coping(f, 27.821, cream, near)
  f.box(cream, f.m, 28.422, 0.071, 3.451, 0.139, 0.396)
  f.box(cream, f.m, 27.021, 0.113, f.length + 0.104, 0.172, 0.434)
  if (near) {
    for (let i = 0; i < 9; i++) {
      const t = 0.369 + (i * (f.length - 0.738)) / 8
      f.box(cream, t, 26.613, 0.141, 0.159, 0.16, 0.169, 0, Math.PI / 4)
      f.plate(putty, t, 26.613, 0.233, 0.061, 0.061)
    }
    for (let i = 0; i < 17; i++) f.plate(sand, (f.length * (i + 0.5)) / 17, 26.363, 0.153, 0.154, 0.196)
    f.box(0x625334, f.length - 0.167, 18.522, 0.152, 0.307, 0.41, 0.044)
    for (let i = 0; i < 5; i++) f.plate(bronze, f.length - 0.167, 18.431 + i * 0.039, 0.179, 0.231, 0.012)
  }
}

function kreisle(f: Face, near: boolean) {
  const step = (f.length - 1.271) / 6
  for (let j = 0; j < 6; j++) {
    const t = 0.6355 + (j + 0.5) * step
    f.plate(iron, t, 24.471, 0.056, 1.486, 3.207)
    pane(f, 0x3d3631, t, 22.951, 25.96, 0.092, 1.341, 2, 1, 129 + 2 * j)
    f.plate(black, t, 24.769, 0.169, 1.369, 0.125)
    f.box(0x644437, t, 22.769, 0.128, 1.676, 0.164, 0.281)
    if (near) {
      f.plate(iron, t, 24.492, 0.162, 0.113, 3.08)
      f.plate(0x573937, t, 26.118, 0.113, 1.608, 0.163)
    }
  }
  const brick = 0x67453f
  for (const sign of [-1, 1])
    post(f, brick, f.m + sign * (f.m - f.length * 0.0205), 16.15, 22.015, f.length * 0.041, 0.076, -0.57)
  for (const h of [22.264, 27.028]) {
    f.plate(0x8d543b, f.m, h, 0.071, f.length - 1.579, 0.286)
    if (near) for (let i = 0; i < 5; i++) f.plate(brick, f.m + (i - 2) * step, h, 0.088, 0.134, 0.307)
  }
  f.box(brick, f.m, 22.537, 0.115, f.length - 1.281, 0.155, 0.303)
  f.box(0x553634, f.m, 27.465, 0.126, f.length - 1.27, 0.185, 0.386)
  coping(f, 28.23, brick, near)
  guard(f, 28.23, near)
  if (near)
    for (let i = 0; i < 24; i++)
      f.plate(0x774736, 0.817 + ((f.length - 1.634) * (i + 0.5)) / 24, 27.287, 0.163, 0.134, 0.145)
}

function lotEdge(g: Batch, q: Plates, ground: Grade, near: boolean) {
  const f = side(g, q[9][0], 0),
    wall = side(g, q[9][0], 6)
  const y = atGrade(f, f.m, ground),
    t = f.length * 0.652,
    w = f.length * 0.69
  // The corner facing the parking lot is cut back at the door. Glazing
  // and trim stop short of the light stone band on the opposite jamb.
  f.plate(iron, f.m, 18.417, -0.876, f.length, 4.587)
  pane(f, black, 1.148, y, 19.887, -0.738, 1.742, 2, 0, 18)
  pane(f, 0x273334, t, y + 0.044, 19.86, -0.173, w, 4, 0, 26)
  post(f, buff, 0.155, y - 0.64, 19.911, 0.305, 0.073, -0.931)
  post(f, iron, t - w / 2, y - 0.64, 19.904, 0.148, 0.019, -0.919)
  post(f, iron, f.length - 0.089, y - 0.64, 19.904, 0.188, 0.044, -0.879)
  for (let i = 0; i <= 4; i++) f.plate(iron, t + w * (i / 4 - 0.5), 18.37, -0.035, 0.114, 3.292)
  f.box(iron, t, y + 0.184, -0.144, w, 0.352, 0.267)
  f.plate(slate, t, 19.251, -0.081, w, 0.065)
  f.box(iron, f.m, 19.889, 0.175, f.length - 0.073, 0.275, 1.734)
  f.plate(0xc6ab8c, f.m, 21.202, 0.028, f.length - 0.975, 1.641)
  f.box(cream, f.m, 22.324, 0.082, f.length + 0.046, 0.143, 0.237)
  if (near) {
    for (const x of [0.439, 1.986, f.length - 0.472]) f.box(black, x, 19.741, 0.515, 0.071, 0.066, 0.987)
    f.plate(slate, 1.16, 18.43, -0.64, 0.077, 3.046)
    f.box(steel, 1.095, 17.936, -0.619, 0.043, 0.635, 0.076)
    f.box(iron, f.m, 20.17, 0.066, f.length - 0.184, 0.115, 0.139)
    for (let i = 0; i < 5; i++)
      f.box(iron, (f.length * (i + 0.5)) / 5, 20.096, 0.431, 0.093, 0.084, 0.825, 0.218)
  }
  // Blind arch and the paired rain pipes on the exposed painted brick.
  const t0 = wall.length - 4.37
  wall.plate(0xb7a899, t0, 18.307, 0.028, 2.038, 2.569)
  arch(wall, t0, 18.886, 1.053, 0.826, 20.027, 0xddd8ca, 0xccc6b7, near, 0.061, 0.021)
  for (const t of [
    wall.length - 1.57,
    wall.length - 11.203,
    wall.length - 11.635,
    wall.length - 19.626,
  ]) {
    wall.box(iron, t, 19.639, 0.101, 0.116, 5.419, 0.127)
    if (near)
      for (const h of [17.34, 18.96, 20.953, 22.157]) wall.box(slate, t, h, 0.126, 0.223, 0.078, 0.146)
  }
  guard(wall, 22.28, near)
  guard(side(g, q[10][0], 3), 20.95, near)
}

function historic(q: Plates, g: Batch, ground: Grade, near: boolean) {
  const walls = [
    chalk,
    0xbeb8aa,
    putty,
    red,
    0x67453f,
    0x91664c,
    0xb2a085,
    0x986f51,
    putty,
    0xddd8ca,
    0xd6d0c0,
    iron,
  ]
  const solids = q.filter(([, base]) => base === null)
  for (const [i, [p, base, h]] of q.entries()) {
    // Omit collinear party-wall junctions only in the roof triangulation.
    const cap = p.filter(([x, z], j) => {
      const [a, b] = p[(j + p.length - 1) % p.length],
        [c, d] = p[(j + 1) % p.length]
      return Math.abs((a - x) * (d - z) - (b - z) * (c - x)) > 1e-6
    })
    g.cap(cap, h, i === 11 ? 0x6e7170 : 0x938e86)
    for (let j = 0; j < p.length; j++) {
      const a = p[j],
        b = p[(j + 1) % p.length],
        f = side(g, p, j)
      const other = solids.find(([ring]) => {
        const k = ring.indexOf(b)
        return k >= 0 && ring[(k + 1) % ring.length] === a
      })
      const low = base ?? other?.[2] ?? Math.min(ground(...a), ground(...b)) - 0.918
      if (low >= h || (i === 0 && j <= 1)) continue
      const shop =
        j === 0 ? ({ 3: 21.739, 4: 21.99, 6: 21.189, 9: 19.904 } as Record<number, number>)[i] : 0
      if (shop) skin(f, black, low, shop, false, -1.05)
      skin(f, i === 9 && j === 0 ? 0x8d5f49 : (walls[i] ?? 0x939797), shop || low, h, i >= 3 && i <= 10)
      if (i >= 12 && near && f.length > 2.2) {
        f.plate(slate, f.m, h - 0.721, 0.056, f.length - 0.38, 0.899)
        for (let j = 0; j < 4; j++)
          f.plate(iron, f.m, h - 0.465 - j * 0.163, 0.069, f.length - 0.451, 0.067)
      }
      if (
        base === null &&
        !other &&
        !shop &&
        f.length > 5.68 &&
        !(i === 9 && j === 6) &&
        !(i === 10 && j === 3)
      ) {
        // Alley walls step down to the south. Use the adjacent grade for
        // every sill so the western return follows the steeper crossfall.
        const n = Math.max(1, Math.floor(f.length / 5))
        for (let k = 0; k < n; k++) {
          const t = (f.length * (k + 0.5)) / n,
            y = atGrade(f, t, ground)
          f.plate(iron, t, y + 1.471, 0.057, 2.24, 3.091)
          if (near) {
            f.box(putty, t, y + 3.087, 0.076, 2.441, 0.169, 0.215)
            for (let a = 0; a < 7; a++) f.plate(slate, t, y + 0.375 + 0.341 * a, 0.081, 2.143, 0.045)
          }
          if (i === 3 || i === 5) {
            for (let k = 1; k <= 2; k++)
              pane(f, glass, t, 18.79 + k * 4.05, 21.37 + k * 4.05, 0.075, 1.98, 2, k, 55 + 3 * k)
          }
        }
      }
    }
  }
  shops(q, g, ground, near, false)
  gasCompany(g, q, near, ground)
  robertson(side(g, q[3][0], 0), near)
  kreisle(side(g, q[4][0], 0), near)
  telephone(side(g, q[6][0], 0), near)
  lotEdge(g, q, ground, near)
}

// Tall street glazing behind the columns. The return walls give the
// garage and the lobby doors real depth without adding a playable entry.
function lobbies(g: Batch, p: Point[], ground: Grade, near: boolean, office: boolean, interior = false) {
  if (office) {
    const west = side(g, p, 0),
      south = side(g, p, 1)
    lobby(west, ground, near, 0, 19.41, 22.912, 2, interior)
    lobby(west, ground, near, 27.71, west.length, 22.912, -1, interior)
    lobby(south, ground, near, 0, south.length, 22.912, 2, interior)
  } else
    for (const j of [1, 2]) {
      const f = side(g, p, j)
      lobby(f, ground, near, 0, f.length, 25.584, j === 1 ? 4 : 2, interior)
    }
}
function lobby(
  f: Face,
  ground: Grade,
  near: boolean,
  left: number,
  right: number,
  head: number,
  door: number,
  interior: boolean
) {
  const len = right - left,
    n = Math.ceil(len / 5.72),
    w = len / n
  if (!near) {
    const y = atGrade(f, left + len / 2, ground)
    post(f, steel, left, y - 1.29, head, 0.149, 0.055, -0.429)
    post(f, steel, right, y - 1.29, head, 0.149, 0.055, -0.429)
    f.plate(putty, left + len / 2, y - 0.728, -0.289, len, 1.469)
    pane(f, glass, left + len / 2, y, head, -0.275, len, n * 4, 0, 51)
    f.plate(iron, left + len / 2, y + 3.23, -0.18, len, 0.121)
    for (let j = 1; j < n; j++) f.plate(steel, left + w * j, (y + head) / 2, -0.124, 0.128, head - y)
    return
  }
  for (let k = 0; k < n; k++) {
    const x = left + (k + 0.5) * w,
      y = atGrade(f, x, ground)
    const entrance = k === door,
      d = entrance ? -1.11 : -0.321
    if (interior) {
      const seed = 30 + Math.round(head) * 5 + door + 7 * k
      f.plate(0x8f9695, x, y + 1.6425, d + 0.016, w - 0.08, 3.245)
      display(f.g, entrance || k % 3 === 1 ? 3 : 1, w - 0.08, seed)
      continue
    }
    f.box(putty, x, y - 0.558, d / 2, w, 1.154, 0.104 - d)
    f.plate(iron, x, (y + head) / 2, d - 0.075, w, head - y + 0.015)
    pane(f, entrance ? 0x504539 : 0x263a43, x, y + 0.02, y + 3.265, d - 0.046, w - 0.08, 4, 0, 57 + k * 4)
    pane(f, 0x304952, x, y + 3.265, head, d, w - 0.08, 4, 0, 103 + k * 4)
    const pier = (x: number) => post(f, steel, x, y - 1.18, head, 0.143, 0.056, -1.198)
    pier(x - w / 2)
    if (k === n - 1) pier(right)
    f.plate(iron, x, y + 3.265, d + 0.069, w, 0.112)
    for (let j = 1; j < 4; j++)
      f.plate(iron, x + w * (j / 4 - 0.5), (y + head) / 2, d + 0.056, 0.071, head - y)
    f.plate(steel, x, y + 0.201, d + 0.076, w, 0.17)
    if (entrance) {
      f.box(slate, x, y + 3.191, -0.431, w, 0.231, 1.53)
      f.plate(ash, x, y + 3.208, 0.344, w, 0.133)
      for (const sign of [-1, 1]) {
        f.box(ash, x + sign * 0.152, y + 1.287, d + 0.139, 0.058, 1.174, 0.069)
        f.box(steel, x + (sign * w) / 4, y + 1.583, d + 0.017, 0.117, 3.098, 0.226)
        post(f, ash, x + sign * (w / 2 - 0.143), y - 0.391, y + 3.206, 0.239, 0.173, -1.189)
        f.plate(cream, x + sign * w * 0.351, y + 1.38, d + 0.12, 0.423, 0.159)
      }
    }
    f.box(ash, x, head - 0.062, -0.473, w, 0.145, 1.336)
  }
}
function drive(f: Face, ground: Grade, near: boolean, left: number, right: number) {
  const t = (left + right) / 2,
    w = right - left,
    y = atGrade(f, t, ground)
  const head = 21.63
  f.plate(0x151719, t, (y + head) / 2, -3.261, w, head - y + 0.75)
  f.box(putty, t, y - 0.622, -1.631, w, 1.209, 3.331)
  f.box(iron, t, head + 0.218, -1.46, w, 0.49, 3.69)
  f.box(ash, t, 22.441, -0.142, w, 0.94, 0.54)
  for (const sign of [-1, 1]) {
    const x = t + sign * (w / 2 - 0.247)
    post(f, slate, x, y - 1, 22.94, 0.519, 0.121, -3.385)
    if (near) {
      f.box(steel, x, y + 0.744, -0.976, 0.629, 1.564, 0.697)
      f.box(cream, x, head - 0.109, -2.467, 1.723, 0.073, 0.133)
    }
  }
  if (near) {
    for (let i = 0; i < 12; i++) f.plate(iron, t, y + 0.21 + 0.283 * i, -3.23, w - 0.48, 0.058)
    f.box(black, t, 21.328, -0.363, w - 0.47, 0.369, 0.238)
    f.plate(ash, t, 21.461, -0.231, w - 0.506, 0.034)
  }
}
function soffit(f: Face, x: number, w: number, y: number, d: number, near: boolean) {
  f.box(0xb1b1a9, x, y, d / 2 - 0.61, w, 0.334, d + 1.26)
  if (near) {
    f.box(0x9e7a55, x, y - 0.192, d / 2 - 0.61, w - 0.12, 0.067, d + 1.072)
    const n = Math.ceil(w / 2.2)
    for (let i = 0; i < n; i++) {
      const t = x + w * ((i + 0.5) / n - 0.5)
      f.box(cream, t, y - 0.245, d * 0.691, 0.175, 0.048, 0.172)
    }
    f.plate(ash, x, y + 0.075, d + 0.036, w, 0.098)
  }
}

// Shallow terracotta fins conceal the garage. The vertical bays and
// horizontal louvres have different spacing on Colorado and Fourth.
function screen405(f: Face, near: boolean, j: number) {
  const west = j === 0,
    south = j === 1,
    east = j === 2
  // The glazed strip sits left of centre on Colorado and the north
  // end has an almost solid run of terracotta. Fourth has tighter bays.
  const stations = west
    ? [0, 0.148, 0.221, 0.434, 0.506, 0.687, 1]
    : south
      ? [0, 0.105, 0.221, 0.39, 0.506, 0.63, 0.747, 0.887, 1]
      : Array.from({ length: east ? 6 : 11 }, (_, i) => i / (east ? 5 : 10))
  const n = stations.length - 1,
    x = stations.map((a) => 0.29 + (f.length - 0.58) * a)
  const y = 22.89,
    h = 62.38 - y,
    pitch = h / 12
  f.plate(0x613729, f.m, y + h / 2, -0.231, f.length, h)
  const glassBay = west ? 2 : south ? 2 : -1
  if (glassBay >= 0) pane(f, 0x38444a, (x[2] + x[3]) / 2, y, 62.38, -0.047, x[3] - x[2], 4, 1, 71, 12)
  if (west) f.plate(0xa34f30, x[1] / 2, y + h / 2, 0.02, x[1], h)
  const bar = (t: number, end: boolean) => {
    const w = end ? 0.638 : n === 10 ? 0.569 : 1.153
    post(f, rust, t, y, 62.38, w, 0.118, -0.249)
    if (near) {
      f.plate(0x913c26, t + w * 0.347, y + h / 2, 0.124, 0.067, h)
      f.plate(0xdc8760, t - w * 0.445, y + h / 2, 0.125, 0.045, h)
    }
  }
  for (let i = 0; i <= n; i++) bar(x[i], i === 0 || i === n)
  for (let k = 0; k < 12; k++) {
    const z = y + (k + 0.5) * pitch
    f.plate(0x863c27, f.m, z - 0.994, 0.016, f.length, 0.72)
    f.plate(0xcf7950, f.m, z - 1.439, 0.06, f.length, 0.341)
    if (!near) continue
    for (const sign of [-1, 1]) {
      const t = glassBay < 0 ? f.m : sign < 0 ? x[2] / 2 : (f.length + x[3]) / 2
      if (glassBay < 0 && sign > 0) continue
      const span = glassBay < 0 ? f.length : sign < 0 ? x[2] : f.length - x[3]
      for (let k = 0; k < 5; k++)
        f.plate(k % 2 === 0 ? 0xac5e3f : 0x9a4f32, t, z - 0.554 + k * 0.477, 0.073, span, 0.214)
    }
  }
  if (!near) {
    for (let i = 0; i < 36; i++) {
      const z = y + ((i + 0.5) * h) / 36
      if (glassBay < 0) f.plate(rust, f.m, z, 0.06, f.length, 0.342)
      else {
        f.plate(rust, x[2] / 2, z, 0.06, x[2], 0.342)
        const w = f.length - x[3]
        f.plate(rust, f.length - w / 2, z, 0.06, w, 0.342)
      }
    }
  } else {
    for (let i = 0; i < n; i++)
      if (i !== glassBay) {
        const w = x[i + 1] - x[i]
        for (const d of [0.16, 0.33, 0.5, 0.67, 0.84])
          f.plate(0x9f4b31, x[i] + w * d, y + h / 2, 0.086, 0.082, h)
      }
  }
  f.box(0xca7955, f.m, 62.313, 0.036, f.length + 0.18, 0.247, 0.339)
}

// Five true planes per fold. Project a continuous curtain-wall grid
// across their shared seams while the different normals reflect the sky.
function foldedGlass(g: Batch, f: Face, upper: Point[], seed: number) {
  const y = 68.09,
    Y = 124.78,
    n = Math.round(f.length / 1.53)
  const t = [0, 0.42, 0.59, 1]
  const high = upper.map(([x, z]): V => [x, Y, z])
  const low = t.map((a) => f.at(a * f.length, y, 0))
  const center = f.at(f.length * 0.505, y, 0)
  function triangle(a: V, b: V, c: V, ta: number, tb: number, tc: number, color: number) {
    const i = g.pos.length / 3
    const vertex = (p: V, s: number) => g.vertex(...p, color, -10000 + seed + s * n, p[1] === y ? 14 : 25)
    vertex(a, ta)
    vertex(b, tb)
    vertex(c, tc)
    g.idx.push(i, i + 1, i + 2)
  }
  triangle(low[0], center, high[0], 0, 0.505, 0, 0x365868)
  triangle(high[0], center, high[1], 0, 0.505, 0.42, 0x395568)
  triangle(high[1], center, high[2], 0.42, 0.505, 0.59, 0x3c6070)
  triangle(high[2], center, high[3], 0.59, 0.505, 1, 0x324f61)
  triangle(center, low[3], high[3], 0.505, 1, 1, 0x345564)
}
function office(g: Batch, q: Plates, ground: Grade, near: boolean) {
  const p = q[0][0],
    core = q[1][0],
    high = q[2][0]
  for (const [r, , h] of q) g.cap(r, h, 0xaaa99f)
  g.cap(p, 68.09, 0x976d46)
  lobbies(g, p, ground, near, true)
  for (let j = 0; j < 4; j++) {
    const f = side(g, p, j),
      lounge = side(g, core, j)
    if (j === 0) {
      drive(f, ground, near, 19.41, 27.71)

      soffit(f, 9.71, 19.37, 22.77, 1.313, near)
    } else if (j === 1) {
      soffit(f, 14.02, 28.04, 22.77, 2.342, near)
    } else {
      const low = Math.min(atGrade(f, 0, ground), atGrade(f, f.length, ground)) - 0.898
      skin(f, 0x9a593e, low, 22.96)
      if (j === 2)
        for (let i = 0; i < 5; i++) {
          const t = (f.length * (i + 0.5)) / 5
          f.plate(iron, t, 18.846, 0.086, 4.611, 4.11)
          if (near) for (let k = 0; k < 11; k++) f.plate(slate, t, 17.193 + 0.311 * k, 0.123, 4.414, 0.13)
        }
    }
    screen405(f, near, j)
    guard(f, 62.38, near)
    pane(
      lounge,
      glass,
      lounge.m,
      62.38,
      68.09,
      0,
      lounge.length,
      Math.round(lounge.length / 1.57),
      13,
      36 + j * 31
    )
    const cols = Math.ceil(f.length / 10)
    for (let i = 0; i < cols; i++) {
      const t = (f.length * (i + 0.5)) / cols
      f.box(ash, t, 65.231, -1.526, 0.713, 5.749, 0.716)
      if (near && j <= 1) {
        f.box(iron, t, 62.678, -0.781, 3.411, 0.523, 0.769)
        f.box(0x5b693e, t, 63.119, -0.779, 3.28, 0.429, 0.653)
      }
    }
    if (j <= 1) foldedGlass(g, f, high.slice(j * 3, j * 3 + 4), 31 + j * 62)
    else {
      pane(f, blue, f.m, 68.09, 124.78, 0, f.length, Math.round(f.length / 1.53), 14, 151 + j * 39, 11)
      for (let k = 0; k < 6; k++) {
        const t = j === 2 ? f.length - 3.641 : 3.641
        f.plate(0xbd6d46, t, 72.896 + 9.143 * k, 0.186, 7.285, 0.652)
      }
    }
  }
  for (let i = 0; i < high.length; i++) {
    const f = side(g, high, i)
    f.plate(slate, f.m, 124.61, 0.041, f.length, 0.343)
  }
}

function podium415(f: Face, ground: Grade, near: boolean, j: number) {
  if (j === 1 || j === 2) {
    soffit(f, j === 1 ? 31.45 : 13.51, j === 1 ? 29.52 : 24.21, 24.676, j === 1 ? 1.178 : 1.828, near)
  } else {
    const low = Math.min(atGrade(f, 0, ground), atGrade(f, f.length, ground)) - 1.073
    skin(f, slate, low, 25.632)
    for (let k = 0; k < 7; k++) {
      const t = (f.length * (k + 0.5)) / 7
      f.plate(iron, t, 19.967, 0.024, 4.326, 5.576)
      if (near) for (let i = 0; i < 17; i++) f.plate(0x505454, t, 17.471 + i * 0.307, 0.054, 4.222, 0.066)
    }
  }
  // Recessed garage slots below the office band.
  f.plate(0x333b40, f.m, 43.223, -0.278, f.length, 35.381)
  for (let i = 0; i < 11; i++) {
    const y = 25.575 + i * 3.21
    f.plate(0x465053, f.m, y + 0.494, -0.135, f.length, 0.982)
    if (near) {
      f.plate(0x666f70, f.m, y + 0.797, -0.098, f.length, 0.125)
      for (let k = 0; k < 5; k++) f.plate(0x525d60, f.m, y + 1.137 + 0.427 * k, -0.115, f.length, 0.126)
    }
  }
  for (let i = 0; i <= 18; i += near ? 1 : 3)
    post(
      f,
      i % 6 === 0 ? steel : slate,
      0.201 + ((f.length - 0.402) * i) / 18,
      25.531,
      60.927,
      i % 6 === 0 ? 0.509 : 0.153,
      0.079,
      -0.312
    )
  f.box(slate, f.m, 25.581, -0.086, f.length, 0.355, 0.724)
  pane(f, 0x34515f, f.m, 60.871, 89.85, 0, f.length, 30, 12, 12 + j * 39, 6)
  for (let i = 0; i < 6; i++) {
    const y = 60.902 + i * 4.824
    f.plate(0x354245, f.m, y + 0.368, 0.053, f.length, 0.748)
    if (near) f.plate(steel, f.m, y + 0.702, 0.068, f.length, 0.079)
  }
  for (let i = 0; i <= 6; i++)
    post(
      f,
      i === 0 || i === 6 ? ash : steel,
      0.187 + ((f.length - 0.374) * i) / 6,
      60.841,
      89.91,
      0.362,
      0.147
    )
  f.box(steel, f.m, 89.748, 0.048, f.length, 0.221, 0.327)
  guard(f, 89.85, near)
}

// Balcony slabs cast their own shadows. In the distant pass the rails
// and edges survive as thin strips without the side returns.
function balconies(f: Face, j: number, near: boolean) {
  const w = f.length / (j % 2 ? 6 : 5),
    south = j === 1
  const n = j % 2 ? 6 : 5,
    offset = j * 52 + 11
  const height = (195.22 - 89.85) / 27
  pane(f, 0x374c54, f.m, 89.85, 195.22, 0, f.length, 4 * n, 18, offset, 27)
  for (let i = 0; i <= n; i++) {
    const t = 0.27 + ((f.length - 0.54) * i) / n
    const broad = i === 0 || i === n || i === 2
    post(f, broad ? 0xcfcec4 : steel, t, 89.823, 195.24, broad ? 0.569 : 0.16, broad ? 0.449 : 0.111)
    if (near && broad) f.plate(chalk, t - 0.176, 142.58, 0.465, 0.063, 105.318)
  }
  for (let k = 0; k < 27; k++) {
    const y = 89.85 + k * height
    if (near) f.plate(0x849193, f.m, y + 0.088, 0.046, f.length, 0.156)
    if (k === 0) continue
    for (const i of south ? [1, 4] : [1, n - 2]) {
      const x = (i + 0.5) * w,
        r = w - 0.375
      const d = 1.396
      f.plate(ash, x, y + 0.063, d, r, 0.237)
      if (!near) continue
      f.plate(0x455d62, x, y + 0.692, d - 0.096, r - 0.091, 0.998)
      f.plate(ash, x, y + 1.197, d - 0.078, r, 0.057)
      const a = x - r / 2,
        b = x + r / 2
      f.g.quad(
        f.at(a, y - 0.056, 0),
        f.at(b, y - 0.056, 0),
        f.at(b, y - 0.056, d),
        f.at(a, y - 0.056, d),
        0x777971
      )
      f.g.quad(
        f.at(a, y + 0.181, 0),
        f.at(b, y + 0.181, 0),
        f.at(b, y + 0.181, d),
        f.at(a, y + 0.181, d),
        0xacaeaa
      )
      for (const t of [a, b])
        f.g.quad(
          f.at(t, y - 0.059, 0.013),
          f.at(t, y - 0.059, d),
          f.at(t, y + 1.226, d),
          f.at(t, y + 1.226, 0.013),
          0x596b6d
        )
    }
  }
  f.box(chalk, f.m, 195.114, 0.093, f.length + 0.463, 0.258, 0.373)
  guard(f, 195.22, near)
}

function apartments(g: Batch, q: Plates, ground: Grade, near: boolean) {
  const p = q[0][0],
    body = q[1][0],
    lounge = q[2][0],
    crown = q[3][0]
  lobbies(g, p, ground, near, false)
  for (const [r, , h] of q) g.cap(r, h, 0xa7a79e)
  for (let i = 0; i < 4; i++) {
    podium415(side(g, p, i), ground, near, i)
    balconies(side(g, body, i), i, near)
    const f = side(g, lounge, i)
    pane(f, blue, f.m, 195.22, 201.54, 0, f.length, Math.round(f.length / 1.7), 45, 138 + i * 23)
    f.box(chalk, f.m, 201.396, 0.628, f.length + 2.715, 0.332, 1.426)
    for (let k = 0; k < 3; k++)
      post(f, ash, 0.211 + (k * (f.length - 0.422)) / 3, 195.22, 201.51, 0.428, 0.223)
  }
  const deck = side(g, p, 3)
  deck.box(cream, 12.01, 89.949, -4.653, 17.769, 0.194, 6.632)
  deck.box(0x367984, 12.01, 90.07, -4.653, 16.812, 0.077, 5.741)
  if (near)
    for (let k = 0; k < 7; k++) {
      const x = 23.571 + 3.18 * k
      deck.box(0x6f6c58, x, 90.195, -1.346, 3.08, 0.79, 1.351)
      deck.box(0x597043, x, 90.774, -1.351, 2.923, 0.534, 1.207)
    }
  let seed = 41
  for (let j = 0; j < crown.length; j++) {
    const f = side(g, crown, j),
      n = Math.max(2, Math.round(f.length / 1.196))
    pane(f, 0x366170, f.m, 201.54, 213.09, 0, f.length, n, 46, seed)
    f.plate(ash, f.m, 212.659, 0.034, f.length, 0.864)
    if (near)
      for (let i = 0; i < n; i++) f.plate(steel, (f.length * i) / n, 207.176, 0.051, 0.088, 11.179)
    if (j <= 1 || j === crown.length - 1) post(f, chalk, 0.349, 201.397, 213.09, 0.698, 0.299)
    seed += n
  }
}

export function fourthWestExterior(b: Building, g: Batch, ground: Grade, near: boolean, probe = 0.5) {
  const q = fourthWestPlates(b),
    start = g.uv.length
  if (b.id === fourthRow) historic(q, g, ground, near)
  if (b.id === colorado405) office(g, q, ground, near)
  if (b.id === colorado415) apartments(g, q, ground, near)
  probeWindows(g, start, probe)
}
