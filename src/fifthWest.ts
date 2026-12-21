import { wall, type Face } from './frontage'
import { coloradoSixthId, fifthWestPlates, scarbroughId } from './fifthWestPlan'
import { probeWindows, windowBand } from './windowGrid'
import { display } from './shopGlass'
import type { Batch } from './mesh'
import type { Building, Point } from './world'

type Grade = (x: number, z: number) => number
type Roofs = ReturnType<typeof fifthWestPlates>
const tan = 0xc3a782,
  sand = 0xd9cbac,
  stone = 0xddd6c4,
  white = 0xeee9de,
  shade = 0x9c8d79,
  black = 0x272a2a,
  iron = 0x343b3d,
  pewter = 0x525c5e,
  brass = 0xac8850,
  bronze = 0x695239,
  glass = 0x344851,
  clay = 0x995c45,
  brown = 0x523b2f,
  cream = 0xe3d5ae
function side(g: Batch, p: Point[], i: number) {
  return wall(g, p[i], p[(i + 1) % p.length], 0)
}
function skin(f: Face, c: number, y: number, Y: number, d = 0, brick = false) {
  f.plate(c, f.m, (y + Y) / 2, d, f.length, Y - y)
  const u = brick ? 1000 : 3000,
    U = u + f.length / (brick ? 0.257 : 1.34),
    scale = brick ? 0.088 : 0.562
  f.g.uv.splice(-8, 8, u, y / scale, U, y / scale, U, Y / scale, u, Y / scale)
}
function light(
  f: Face,
  x: number,
  y: number,
  w: number,
  h: number,
  n: number,
  k: number,
  id: number,
  c = glass,
  d = 0.064
) {
  f.plate(c, x, y, d, w, h)
  windowBand(f.g, n, k, id)
}
function pilaster(f: Face, c: number, x: number, y: number, Y: number, w: number, d: number, back = 0) {
  f.plate(c, x, (y + Y) / 2, d, w, Y - y)
  for (const sign of [-1, 1]) {
    const t = x + (sign * w) / 2
    f.g.quad(f.at(t, y, back), f.at(t, y, d), f.at(t, Y, d), f.at(t, Y, back), c)
  }
}
function sill(f: Face, ground: Grade, t: number) {
  const [x, , z] = f.at(t, 0, 0.24)
  return ground(x, z) + 0.125
}
function cap(f: Face, h: number, near: boolean) {
  f.box(stone, f.m, h - 0.087, 0.074, f.length + 0.19, 0.174, 0.25)
  if (near) {
    f.plate(shade, f.m, h - 0.256, 0.045, f.length, 0.146)
    f.plate(white, f.m, h - 0.362, 0.06, f.length, 0.047)
  }
}

// Store glass is drawn separately using the same face and sill as the
// metalwork. The shop tile is inset behind the actual returns and reveal.
function store(
  f: Face,
  ground: Grade,
  near: boolean,
  interiors: boolean,
  n: number,
  head: number,
  style: number,
  seed: number,
  portal = -1
) {
  const w = f.length / n
  const deco = style === 0,
    wood = style === 1,
    mid = style === 2
  const trim = deco ? black : wood ? 0x8d5736 : mid ? 0x687271 : iron
  const pier = deco ? 0.64 : wood ? 0.38 : mid ? 0.21 : 0.49
  const pitch = w - pier
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) * w,
      y = sill(f, ground, t),
      h = head - y
    if (i === portal) {
      if (!interiors) entrance(f, t, w, y, near)
      continue
    }
    const door = wood ? i === 1 : i === Math.floor(n / 2)
    const depth = door ? -0.49 : -0.245
    const columns = wood ? 2 : door ? 4 : Math.max(2, Math.round(pitch / 1.32))
    const rise = door ? 0 : 0.216
    if (interiors) {
      f.plate(white, t, y + (h + rise) / 2, depth, pitch, h - rise)
      display(f.g, (seed + Math.floor(i / 2)) % 6, pitch, seed * 3 + i * 5)
      continue
    }
    f.plate(black, t, y + h / 2, depth - 0.035, pitch + 0.018, h + 0.06)
    f.box(shade, t, y - 0.517, depth / 2, w, 1.032, 0.13 - depth)
    if (rise) f.plate(deco ? black : stone, t, y + rise / 2, 0.011, pitch, rise)
    if (!i) pilaster(f, deco ? stone : trim, pier / 4, y - 0.84, head, pier / 2, 0.102, -0.55)
    const last = i === n - 1
    pilaster(
      f,
      deco ? stone : trim,
      t + w / 2 - (last ? pier / 4 : 0),
      y - 0.84,
      head,
      last ? pier / 2 : pier,
      0.102,
      -0.55
    )
    if (!near) continue
    for (let j = 1; j < columns; j++)
      f.plate(trim, t + pitch * (j / columns - 0.5), y + h / 2, depth + 0.078, wood ? 0.095 : 0.056, h)
    f.plate(trim, t, head - 0.725, depth + 0.081, pitch, 0.068)
    f.box(trim, t, head - 0.032, depth / 2, pitch, 0.114, 0.22 - depth)
    if (door)
      for (const sign of [-1, 1])
        f.box(deco ? brass : bronze, t + sign * 0.113, y + 1.18, depth + 0.106, 0.045, 0.75, 0.081)
  }
}
function entrance(f: Face, t: number, w: number, y: number, near: boolean) {
  const top = 29.73,
    doorY = y + 3.09,
    d = -1.53
  f.plate(black, t, (top + y) / 2, d - 0.11, w, top - y + 0.46)
  f.box(iron, t, y - 0.52, d / 2, w, 1.04, 1.55)
  const opening = w - 1.47
  for (const sign of [-1, 1]) {
    pilaster(f, black, t + sign * (w / 2 - 0.38), y - 0.61, top, 0.765, 0.144, d - 0.16)
    if (near)
      for (let j = 0; j < 3; j++)
        pilaster(
          f,
          pewter,
          t + sign * (opening / 2 + 0.112 * j),
          y,
          top - j * 0.104,
          0.068,
          0.196 + 0.036 * j,
          0.143
        )
  }
  light(f, t, (doorY + y) / 2, opening, doorY - y, 4, 0, 74, 0x323332, d)
  f.plate(iron, t, doorY + 0.832, d, opening, 1.64)
  f.box(stone, t, y + 4.76, -0.69, opening, 0.13, 1.71)
  const transom = y + 5.49
  light(f, t, (top + transom) / 2, opening, top - transom, 6, 1, 77, 0x464032, -0.29)
  f.box(black, t, y + 5.092, -0.062, opening, 0.743, 0.56)
  if (!near) return
  for (const sign of [-1, 1]) {
    const jamb = wall(
      f.g,
      point(f, t + sign * (opening / 2 - 0.051), d),
      point(f, t + sign * (opening / 2 - 0.051), 0.064),
      0
    )
    jamb.plate(iron, jamb.m, y + 2.315, 0, jamb.length, 4.63)
    for (let j = 0; j < 5; j++)
      jamb.plate(brass, (jamb.length * (j + 0.5)) / 5, y + 2.3, sign * 0.021, 0.031, 4.39)
    for (const band of [0.24, 1.43, 3.11, 4.43])
      jamb.plate(brass, jamb.m, y + band, sign * 0.023, jamb.length, 0.042)
  }
  for (let i = 0; i <= 4; i++)
    f.plate(brass, t + opening * (i / 4 - 0.5), y + 1.565, d + 0.078, 0.11, 3.13)
  for (let i = 0; i <= 12; i++)
    f.plate(brass, t + opening * (i / 12 - 0.5), (top + transom) / 2, -0.213, 0.033, top - transom)
  for (const h of [0.22, 1.42, 2.11, 3.06]) f.plate(brass, t, y + h, d + 0.087, opening, 0.094)
  for (const h of [5.68, 6.74, 8, 9.18]) f.plate(brass, t, y + h, -0.196, opening, 0.052)
  f.g.cyl(0xf8e3b5, ...f.at(t, y + 4.61, -0.76), 0.14, 0.16)
}

function frontage(b: Building, q: Roofs, g: Batch, grade: Grade, near: boolean, interiors: boolean) {
  const face = (i: number, j: number) => side(g, q[i][0], j)
  if (b.id === scarbroughId) {
    store(face(0, 0), grade, near, interiors, 3, 23.84, 0, 3)
    store(face(0, 1), grade, near, interiors, 7, 23.84, 0, 5, 3)
    store(face(1, 0), grade, near, interiors, 1, 23.84, 0, 7, 0)
    store(face(2, 0), grade, near, interiors, 4, 23.84, 0, 2)
    store(face(3, 0), grade, near, interiors, 3, 22.31, 2, 2)
    store(face(5, 0), grade, near, interiors, 3, 21.99, 1, 1)
    store(face(6, 0), grade, near, interiors, 3, 21.84, 3, 4)
    store(face(6, 3), grade, near, interiors, 9, 21.84, 3, 4)
  } else if (b.id === coloradoSixthId) {
    store(face(0, 1), grade, near, interiors, 5, 24.34, 2, 8)
    store(face(1, 0), grade, near, interiors, 4, 24.32, 2, 4)
    store(face(4, 6), grade, near, interiors, 3, 22.52, 3, 5)
  }
}
export function fifthWestDisplays(b: Building, g: Batch, grade: Grade) {
  frontage(b, fifthWestPlates(b), g, grade, true, true)
}

function deco(f: Face, n: number, near: boolean, portal = -1) {
  const step = f.length / n
  for (let j = 0; j < n; j++) {
    if (j === portal) continue
    const t = (j + 0.5) * step,
      w = step - 0.698
    f.plate(iron, t, 26.74, -0.289, step, 5.97)
    light(f, t, 27.45, w, 3.42, 3, 1, 58 + 3 * j, glass, -0.183)
    f.plate(pewter, t, 25.29, -0.124, w, 1.12)
    f.box(iron, t, 24.22, -0.032, w, 0.82, 0.584)
    if (near) {
      for (let k = 0; k < 19; k++)
        f.plate(pewter, t + w * ((k + 0.5) / 19 - 0.5), 24.212, 0.28, 0.078, 0.83)
      f.plate(pewter, t, 28.08, -0.089, w, 0.083)
      for (const s of [-1, 1]) {
        f.plate(iron, t + (s * w) / 6, 27.449, -0.111, 0.086, 3.46)
        f.plate(brass, t + s * (w / 2 - 0.063), 26.699, -0.094, 0.036, 5.53)
        f.box(black, t + s * (w / 2 + 0.184), 21.45, 0.124, 0.304, 4.67, 0.078)
      }
      const x = t + w / 2
      f.g.quad(
        f.at(t - w / 2, 29.15, -0.14),
        f.at(x, 29.15, -0.14),
        f.at(x, 29.38, -0.14),
        f.at(t, 29.64, -0.14),
        bronze
      )
    }
  }
  for (let j = 0; j <= n; j++) {
    const end = !j || j === n
    const t = j * step + (j === 0 ? 0.17 : j === n ? -0.17 : 0)
    pilaster(f, stone, t, 23.76, 29.84, end ? 0.34 : 0.68, 0.102, -0.38)
    if (near) f.plate(white, t, 26.61, 0.124, 0.062, 5.67)
  }
  f.box(stone, f.m, 29.642, -0.036, f.length, 0.423, 0.713)
  f.box(white, f.m, 29.9, 0.084, f.length + 0.175, 0.119, 0.394)
}

// Pairs on the short face, five triplets between paired end bays on
// Sixth. Upper brick openings are narrow and have a raised limestone head.
function tower(f: Face, groups: number[], near: boolean, rear = false) {
  const unit = f.length / groups.reduce((s, n) => s + n + 0.36, 0)
  let x = 0
  for (const n of groups) {
    const w = (n + 0.36) * unit
    for (let k = 0; k < 6; k++) {
      const y = 30.35 + 3.43 * k,
        h = k === 5 ? 1.98 : 2.28
      if (rear && k === 0) continue
      for (let j = 0; j < n; j++) {
        if (rear && x + w / 2 > f.m - 4 && x + w / 2 < f.m + 4) continue
        const t = x + (0.68 + j) * unit,
          r = unit * 0.73
        f.plate(black, t, y + h / 2, 0.023, r + 0.11, h + 0.094)
        light(f, t, y + h / 2, r, h, 1, 2 + k, Math.round(t * 3), 0x373f41)
        if (!near) continue
        f.plate(black, t, y + h * 0.55, 0.105, r, 0.105)
        f.plate(stone, t, y + h + 0.109, 0.091, r + 0.23, 0.15)
        f.plate(shade, t, y - 0.084, 0.127, r + 0.21, 0.1)
      }
    }
    if (!rear) {
      const t = x + 0.23
      pilaster(f, stone, t, 46.91, 49.97, 0.596, 0.157)
      if (near) {
        f.box(white, t, 49.83, 0.176, 0.765, 0.246, 0.348)
        f.g.cyl(honey, ...f.at(t, 48.24, 0.209), 0.216, 0.107, Math.PI / 2, 0, 8)
        f.box(stone, t, 30.178, 0.112, 0.63, 0.52, 0.22)
        f.plate(bronze, t, 30.2, 0.241, 0.167, 0.155)
      }
    }
    x += w
  }
  f.box(stone, f.m, 46.91, 0.114, f.length + 0.35, 0.327, 0.527)
  f.box(sand, f.m, 49.61, 0.081, f.length, 0.187, 0.259)
  skin(f, tan, 51.58, 53.01, 0, true)
  cap(f, 53.01, near)
  if (near) {
    const n = Math.ceil(f.length / 0.27)
    for (let i = 0; i < n; i++) f.plate(white, (f.length * (i + 0.5)) / n, 46.79, 0.394, 0.127, 0.173)
    f.plate(shade, f.m, 46.59, 0.12, f.length, 0.119)
    f.plate(sand, f.m, 52.18, 0.06, f.length, 0.117)
  }
}
const honey = 0xb0956e
function retailWing(f: Face, near: boolean) {
  for (let j = 0; j < 4; j++) {
    const t = (f.length * (j + 0.5)) / 4,
      w = f.length / 4 - 0.73
    f.plate(iron, t, 31.918, 0.041, w, 3.019)
    light(f, t, 31.928, w - 0.162, 2.846, 3, 2, 91 + 3 * j)
    if (near) {
      f.plate(iron, t, 32.52, 0.091, w, 0.089)
      for (const d of [-1, 1]) f.plate(iron, t + (d * w) / 6, 31.9, 0.097, 0.078, 2.86)
    }
  }
  cap(f, 34.44, near)
}
function narrow(f: Face, near: boolean) {
  for (let i = 0; i < 3; i++) {
    const t = ((i + 0.5) * f.length) / 3
    light(f, t, 24.52, 0.977, 2.61, 1, 1, 11 + i, 0x433c31)
    f.plate(white, t, 24.54, 0.077, 0.976, 0.069)
    for (const sign of [-1, 1]) {
      f.plate(white, t + 0.539 * sign, 24.53, 0.081, 0.101, 2.76)
      f.plate(sand, t + 0.991 * sign, 24.4, 0.075, 0.097, 3.41)
    }
    f.box(white, t, 25.945, 0.098, 1.301, 0.17, 0.23)
    if (near)
      for (let j = 0; j < 4; j++) f.plate(sand, t, 26.143 + j * 0.082, 0.117, 1.86 - 0.29 * j, 0.097)
  }
  f.box(white, f.m, 22.076, 0.103, f.length, 0.181, 0.268)
  f.box(white, f.m, 23.114, 0.113, f.length - 0.48, 0.14, 0.309)
  f.box(white, f.m, 27.654, 0.127, f.length, 0.211, 0.433)
  f.box(white, f.m, 28.21, 0.12, f.length + 0.146, 0.17, 0.42)
  if (near)
    for (let i = 0; i < 21; i++)
      f.box(white, (f.length * (i + 0.5)) / 21, 27.909, 0.119, 0.135, 0.429, 0.38)
}
function yarings(g: Batch, q: Roofs, near: boolean) {
  const f = side(g, q[3][0], 0)
  for (const [x, n] of [
    [0.117, 1],
    [0.35, 1],
    [0.654, 3],
    [0.872, 1],
  ]) {
    const t = f.length * x,
      w = n === 3 ? 2.64 : 0.922
    f.plate(white, t, 25.213, 0.032, w + 0.25, 3.183)
    light(f, t, 25.214, w, 3.024, n, 1, Math.round(x * 53))
    if (n === 3) for (const s of [-1, 1]) pilaster(f, white, t + (s * w) / 6, 23.66, 26.794, 0.102, 0.209)
  }
  cap(f, 28.44, near)
  const [p, base] = q[7]
  g.cap([...p].reverse(), base!, 0x925f3f)
  if (near) {
    for (let i = 0; i < 18; i++) f.box(brown, f.m, 22.302, i * 0.14 + 0.08, f.length, 0.019, 0.016)
    for (let i = 0; i < 5; i++) {
      const t = (f.length * (i + 0.5)) / 5
      f.box(bronze, t, 22.271, 1.166, 1.29, 0.081, 0.963)
      f.box(0xe5e5cf, t, 22.223, 1.166, 1.13, 0.056, 0.796)
    }
  }
  for (let i = 0; i < 2; i++)
    g.cyl(
      0x9c9c8f,
      ...f.at(f.length * (0.28 + 0.4 * i), 20.387, 0.236),
      0.193,
      3.855,
      0,
      0,
      near ? 12 : 6
    )
}
function corner(f: Face, n: number, near: boolean) {
  const pitch = f.length / n
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) * pitch,
      w = pitch * 0.651
    light(f, t, 24.995, w, 3.018, 2, 1, 131 + i, 0x303b40)
    f.plate(iron, t, 25.455, 0.079, w, 0.124)
    pilaster(f, white, i * pitch + 0.13, 21.81, 28.42, 0.345, 0.168)
    if (near) {
      f.g.quad(
        f.at(t - w / 2 - 0.17, 26.86, 0),
        f.at(t + w / 2 + 0.17, 26.86, 0),
        f.at(t + w / 2 + 0.17, 26.73, 0.655),
        f.at(t - w / 2 - 0.17, 26.73, 0.655),
        black
      )
      f.plate(iron, t, 24.25, 0.155, w, 0.077)
      for (let j = 0; j < 11; j++) f.plate(iron, t + w * (j / 10 - 0.5), 23.895, 0.157, 0.031, 0.716)
      f.box(white, i * pitch + 0.13, 28.341, 0.14, 0.665, 0.317, 0.372)
    }
  }
  f.box(black, f.m, 22.084, 0.397, f.length, 0.142, 1.05, -0.16)
  cap(f, 28.78, near)
}

function roofTrim(f: Face, y: number, near: boolean) {
  f.box(iron, f.m, y + 0.825, -0.08, f.length, 0.076, 0.077)
  const n = Math.ceil(f.length / 1.64)
  for (let i = 0; i <= n; i++) f.plate(iron, (f.length * i) / n, y + 0.403, -0.08, 0.059, 0.844)
  if (near) for (let j = 0; j < 4; j++) f.plate(pewter, f.m, y + 0.18 * j + 0.128, -0.08, f.length, 0.027)
}
function congress(g: Batch, q: Roofs, near: boolean) {
  const face = (i: number, j: number) => side(g, q[i][0], j)
  const east = face(0, 0),
    north = face(0, 1)
  deco(east, 3, near)
  deco(north, 7, near, 3)
  deco(face(1, 0), 1, near, 0)
  deco(face(2, 0), 4, near)
  tower(east, [2, 2, 2], near)
  tower(north, [2, 3, 3, 3, 3, 3, 2], near)
  tower(face(0, 7), [1, 2, 2, 2, 2, 1, 2, 2, 2, 2, 1], near, true)
  const west = face(0, 4)
  for (let i = 0; i < 3; i++)
    for (let k = 0; k < 6; k++)
      light(west, (west.length * (i + 0.5)) / 3, 31.412 + 3.43 * k, 2.4, 2.23, 2, 2 + k, 23 + i * 2)
  for (let i = 2; i <= 6; i++) {
    const wall = face(0, i)
    skin(wall, tan, 51.58, 53.01, 0, true)
    cap(wall, 53.01, near)
  }
  retailWing(face(2, 0), near)
  yarings(g, q, near)
  narrow(face(5, 0), near)
  corner(face(6, 0), 5, near)
  corner(face(6, 3), 12, near)
  // Roof terrace behind the Yaring's wall.
  roofTrim(face(3, 0), 28.44, near)
  const garden = face(3, 0)
  garden.box(0x63794b, 2.47, 28.506, -2.84, 3.84, 0.112, 4.35)
  const high = face(4, 0)
  light(high, high.m, 30.141, high.length - 0.35, 2.96, 10, 2, 87)
  if (near) for (let j = 0; j < 4; j++) garden.box(brown, 3.5 + j * 1.4, 28.676, -2, 1.19, 0.43, 0.45)
}

// A projecting frame and shadowed louvers enclose the twenty-bay screen
// of the former bank. The central six modules span the tall lobby.
function bank(f: Face, near: boolean) {
  const pitch = (f.length - 1.18) / 20
  for (let k = 0; k < 4; k++) {
    const y = 24.31 + 3.62 * k
    const dark = k > 1
    f.plate(dark ? iron : 0x35444b, f.m, y + 1.81, -0.55, f.length, 3.72)
    if (dark) {
      for (const sign of [-1, 1])
        light(
          f,
          f.m + 9 * pitch * sign,
          y + 2.04,
          1.94 * pitch,
          2.428,
          2,
          k + 1,
          k * 35 + sign * 4,
          glass,
          -0.411
        )
      for (let i = 0; i < (near ? 19 : 7); i++)
        f.plate(
          0x79817f,
          f.m,
          y + 0.981 + (2.2 * i) / (near ? 19 : 7),
          -0.346,
          16 * pitch,
          near ? 0.059 : 0.126
        )
    } else {
      for (const sign of [-1, 1])
        light(
          f,
          f.m + 6.5 * pitch * sign,
          y + 2.008,
          7 * pitch,
          2.612,
          7,
          k + 1,
          41 + sign * 9,
          glass,
          -0.41
        )
      light(f, f.m, y + 1.81, 6 * pitch, 3.62, 6, k + 1, 46, 0x5d5443, -0.336)
    }
  }
  for (let i = 0; i <= 20; i++) pilaster(f, iron, 0.59 + i * pitch, 24.27, 38.81, 0.09, 0.096, -0.59)
  for (const sign of [-1, 1])
    pilaster(f, clay, f.m + sign * (f.m - 0.293), 19.7, 39.15, 0.594, 0.16, -0.61)
  f.box(white, f.m, 24.335, 0.34, f.length, 0.192, 1.95)
  f.box(iron, f.m, 38.933, -0.16, f.length - 0.82, 0.407, 0.91)
}
function buttrey(f: Face, near: boolean) {
  f.box(white, f.m, 24.291, 0.293, f.length, 0.174, 1.37)
  for (let j = 0; j < 2; j++) {
    const y = 26.56 + 3.96 * j
    f.plate(clay, f.m, y, 0.021, f.length - 0.92, 2.59)
    for (let i = 0; i < 5; i++) {
      const t = ((i + 0.5) * f.length) / 5
      light(f, t, y, 2.37, 2.55, 2, j + 1, 9 + 2 * i)
      if (near) {
        f.plate(iron, t, y + 0.449, 0.109, 2.32, 0.084)
        roofTrim(wall(f.g, point(f, t - 1.23, 0.281), point(f, t + 1.23, 0.281), 0), y - 1.25, true)
      }
    }
  }
  for (const d of [-1, 1]) pilaster(f, clay, f.m + (f.m - 0.45) * d, 24.321, 33.86, 0.903, 0.123)
  roofTrim(f, 33.86, near)
}
function point(f: Face, t: number, d: number): Point {
  const [x, , z] = f.at(t, 0, d)
  return [x, z]
}

function parking(f: Face, h: number, n: number, near: boolean) {
  const step = (f.length - 0.96) / n
  for (let i = 0; i < n; i++) {
    const t = 0.48 + (i + 0.5) * step
    if (i === n - 1 && n > 3) continue
    for (let j = 0; j < 5; j++) {
      const y = h - 2.34 - j * 3.21
      f.plate(0x191c1c, t, y, 0.047, step - 0.423, 2.12)
      f.plate(0x605e55, t, y + 0.793, 0.064, step - 0.426, 0.309)
      if (near) {
        f.plate(sand, t, y + 0.903, 0.094, step * 0.27, 0.053)
        f.box(0xbbb6ab, t, y - 1.26, 0.091, step - 0.18, 0.699, 0.288)
        f.plate(black, t, y - 0.727, 0.162, step - 0.304, 0.069)
      }
    }
  }
  cap(f, h, near)
}

function colorado(g: Batch, q: Roofs, near: boolean) {
  const face = (i: number, j: number) => side(g, q[i][0], j)
  bank(face(0, 1), near)
  buttrey(face(1, 0), near)
  const west = face(0, 2)
  // Asymmetric openings punched into the long brick Colorado elevation.
  for (const [t, y, w, h] of [
    [4, 27.18, 3.2, 4.99],
    [10.64, 26.34, 4.56, 3.52],
    [16.57, 29.26, 4.57, 2.36],
    [22.93, 26.65, 4.94, 3.94],
    [31.6, 28.3, 4.89, 4.13],
    [38.43, 26.83, 4.55, 3.46],
    [17.44, 35.04, 2.35, 2.37],
    [34.24, 34.68, 2.47, 2.91],
  ]) {
    west.plate(iron, t, y, 0.035, w + 0.18, h + 0.19)
    light(west, t, y, w, h, Math.max(1, Math.round(w / 1.51)), y > 33 ? 4 : 2, Math.round(t * 2))
    west.box(stone, t, y - h / 2 - 0.13, 0.093, w + 0.32, 0.151, 0.361)
  }
  for (let j = 0; j < 5; j++) light(west, 2.667 + j * 5.146, 22.283, 4.37, 2.989, 3, 0, 61 + j * 3)
  west.box(iron, 12.91, 23.898, 0.68, 25.79, 0.225, 1.77)
  cap(west, 39.15, near)
  const south = face(2, 0)
  parking(south, 42.3, 5, near)
  parking(face(3, 4), 40.18, 2, near)
  // The south face has a single broad vent stack visible over
  // the low restaurant, and a narrower louver at the corner.
  const returnWall = wall(g, q[2][0][1], q[2][0][5], 0)
  for (let j = 0; j < 5; j++) {
    const y = 39.91 - j * 3.21
    returnWall.plate(0x211f1b, 18.97, y, 0.033, 6.91, 2.683)
    returnWall.box(0xd0c6b1, 18.97, y - 1.132, 0.065, 6.89, 0.747, 0.185)
    returnWall.plate(sand, 18.62, y + 0.711, 0.068, 2.06, 0.114)
    if (near)
      for (let k = 0; k < 12; k++)
        returnWall.plate(pewter, 1.14, y + k * 0.201 - 0.962, 0.062, 1.66, 0.133)
  }
  const drive = wall(g, point(west, west.length - 5, 0.24), point(south, 6, 0.24), 0)
  // Model the loading bay as a shaded reveal. The back is closed and
  // the original street wall remains the gameplay boundary.
  const inside = drive.length - 0.82
  drive.plate(0x20201e, drive.m, 20.95, -3.35, drive.length, 5.52)
  for (const d of [-1, 1]) {
    const x = drive.m + (d * inside) / 2
    g.quad(
      drive.at(x, 18.1, -3.35),
      drive.at(x, 18.1, 0.04),
      drive.at(x, 23.43, 0.04),
      drive.at(x, 23.43, -3.35),
      0x827c70
    )
    drive.box(0x756d60, drive.m + 2.87 * d, 21.27, -2.88, 0.62, 4.45, 0.62)
  }
  drive.box(0x504d45, drive.m, 23.47, -1.63, drive.length, 0.22, 3.51)
  for (const d of [-1, 1])
    drive.box(stone, drive.m + (drive.m - 0.219) * d, 21.49, 0.104, 0.44, 4.43, 0.38)
  drive.box(stone, drive.m, 23.51, 0.103, drive.length, 0.309, 0.394)
  if (near) {
    for (const d of [-1, 1]) {
      drive.box(0xe0d4ad, drive.m + 2.266 * d, 23.207, -1.43, 2.183, 0.103, 0.28)
      drive.box(0x968874, drive.m + 2.87 * d, 20.76, -2.887, 0.646, 0.426, 0.685)
    }
    for (let k = 0; k < 9; k++)
      drive.plate(0x39372f, drive.m, 20.16 + k * 0.271, -3.32, drive.length, 0.093)
  }
  const roof = face(1, 0)
  roof.box(0x667c4f, roof.m, 33.946, -6.35, roof.length - 1.07, 0.169, 11.88)
  const terrace = face(4, 6)
  roofTrim(terrace, 23.46, near)
  if (near)
    for (let i = 0; i <= 5; i++) {
      const x = 0.33 + ((terrace.length - 0.66) * i) / 5
      terrace.box(iron, x, 24.83, -0.24, 0.12, 2.78, 0.12)
      terrace.box(iron, x, 26.189, -2.99, 0.114, 0.127, 5.59)
    }
  terrace.box(iron, terrace.m, 26.19, -0.24, terrace.length, 0.119, 0.137)
  const restaurant = q[5][0]
  const front = wall(g, restaurant[0], restaurant[5], 0)
  const fifth = face(5, 5)
  front.plate(0x16191a, 1.366, 20.727, 0.094, 1.831, 2.85)
  for (const [wall, x, w] of [
    [face(5, 0), 4.45, 3.56],
    [face(5, 2), 2.315, 4.46],
    [fifth, 12.38, 20.77],
  ] as const) {
    light(wall, x, 20.69, w, 2.722, Math.round(w / 1.67), 0, 34, 0x44392d, 0.128)
    wall.box(black, x, 22.163, 0.238, w + 0.33, 0.194, 0.513)
    if (near) {
      for (let j = 0; j < 20; j++) wall.plate(iron, x, 19.39 + 0.134 * j, 0.156, w, 0.023)
      const n = Math.ceil(w / 0.395)
      for (let j = 0; j < n; j++)
        wall.plate(iron, x + w * ((j + 0.5) / n - 0.5), 20.736, 0.154, 0.022, 2.76)
    }
  }
  for (let j = 0; j < 4; j++) {
    const f = face(13, j)
    light(f, f.m, 25.982, f.length - 0.158, 3.378, Math.round(f.length / 0.92), 1, 31 + j * 4, 0x403931)
    f.plate(black, f.m, 26.113, 0.086, f.length, 0.067)
    cap(f, 27.95, near)
  }
}

function envelope(q: Roofs, g: Batch, ground: Grade, near: boolean, east: boolean) {
  // A reversed shared edge is the bottom of the exposed party-wall face.
  const solids = q.filter(([, base]) => base === null)
  for (const [i, [p, base, h]] of q.entries()) {
    const plant = i >= (east ? 8 : 7)
    g.cap(p, h, plant ? 0x959891 : east ? 0x989182 : i === 6 ? 0x73644e : 0x969591)
    for (let j = 0; j < p.length; j++) {
      const a = p[j],
        b = p[(j + 1) % p.length],
        f = side(g, p, j)
      const shared =
        base === null
          ? solids.find(([ring]) => {
              const k = ring.indexOf(b)
              return k >= 0 && ring[(k + 1) % ring.length] === a
            })
          : undefined
      const low = base ?? shared?.[2] ?? Math.min(ground(...a), ground(...b)) - 0.89
      if (low >= h) continue
      const c = east
        ? [tan, tan, tan, sand, sand, cream, 0xb5b4ae, pewter][i]
        : [clay, sand, clay, 0x9f7056, iron, 0x292625, shade][i]
      if (!east && ((i === 0 && j === 2) || (i === 2 && j === 0))) {
        // The recess straddles the seam in the garage roof.
        const start = i === 0 ? 0 : 6,
          end = i === 0 ? f.length - 5 : f.length
        skin(wall(g, point(f, start, 0), point(f, end, 0), 0), clay, low, 23.53, 0, true)
        skin(f, clay, 23.53, h, 0, true)
        continue
      }
      const special = east
        ? (i === 0 && j < 2) || (i === 1 && j === 0) || (i === 2 && j === 0)
          ? 29.78
          : i === 3 && j === 0
            ? 22.31
            : i === 5 && j === 0
              ? 21.99
              : i === 6 && (j === 0 || j === 3)
                ? 21.84
                : 0
        : i === 0 && j === 1
          ? 39.15
          : i === 1 && j === 0
            ? 24.32
            : i === 4 && j === 6
              ? 22.52
              : 0
      if (special) {
        skin(f, black, low, special, -1.856)
        if (i === 1 && east && j === 0) skin(f, black, 29.78, 33.09)
        if (east && i === 1 && j === 0) light(f, f.m, 31.44, f.length - 0.57, 2.36, 3, 2, 68)
      }
      if (h > special && !(east && i === 1 && j === 0)) {
        skin(
          f,
          c ?? 0x969792,
          Math.max(low, special),
          h,
          0,
          east ? i <= 2 || i === 5 : [0, 1, 2, 3, 5].includes(i)
        )
      }
      if (plant && near && f.length > 2.81 && i !== 13 && h - low > 1) {
        f.plate(pewter, f.m, h - 0.703, 0.05, f.length * 0.724, 0.73)
        for (let k = 0; k < 4; k++)
          f.plate(iron, f.m, h - 0.934 + 0.145 * k, 0.066, f.length * 0.704, 0.058)
      }
      if (base === null && !special && !shared && f.length > 8 && east && [0, 1, 2, 4, 6].includes(i)) {
        for (let x = 2.1; x + 1 < f.length; x += 6) {
          const y = sill(f, ground, x)
          f.plate(iron, x, y + 1.618, 0.056, 2.41, 3.27)
          if (near)
            for (let j = 0; j < 10; j++) f.plate(pewter, x, y + 0.17 + 0.32 * j, 0.075, 2.31, 0.054)
        }
      }
    }
  }
}

export function fifthWestExterior(b: Building, g: Batch, ground: Grade, near: boolean, probe = 0.5) {
  const q = fifthWestPlates(b),
    start = g.uv.length
  if (!q.length) return
  envelope(q, g, ground, near, b.id === scarbroughId)
  frontage(b, q, g, ground, near, false)
  if (b.id === scarbroughId) congress(g, q, near)
  else colorado(g, q, near)
  probeWindows(g, start, probe)
}
