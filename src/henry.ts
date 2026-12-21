import { wall, type Face } from './frontage'
import { apex, hallId, henryPlates, hotelId, peak } from './henryPlan'
import type { Batch } from './mesh'
import { probeWindows, windowBand } from './windowGrid'
import type { Building, Point } from './world'

type Ground = (x: number, z: number) => number
const pale = 0xeee4d0,
  shell = 0xe0d4bf,
  honey = 0xd2c1a6,
  sandstone = 0xbfab91,
  ash = 0x96866f,
  sash = 0x392d29,
  ink = 0x2d2927
const silver = 0xbcc3c4,
  aluminum = 0x949fa3,
  joint = 0x555e60,
  slate = 0x494f50,
  enamel = 0xb82e22,
  tint = 0x374d53

function skin(f: Face, c: number, low: number, high: number, d = 0, scale = 0) {
  f.plate(c, f.m, (low + high) / 2, d, f.length, high - low)
  if (scale) {
    const u = 3000,
      U = u + f.length / scale,
      y = (low * 2) / scale,
      Y = (high * 2) / scale
    f.g.uv.splice(-8, 8, u, y, U, y, U, Y, u, Y)
  }
}
function pane(
  f: Face,
  t: number,
  y: number,
  w: number,
  h: number,
  n: number,
  k: number,
  phase: number,
  c = tint,
  d = 0.056
) {
  f.plate(c, t, y, d, w, h)
  windowBand(f.g, n, k, phase)
}
function edge(g: Batch, p: Point[], i: number) {
  return wall(g, p[i], p[(i + 1) % p.length], 0)
}

// A fanlight over paired sashes. The arc follows a semi-ellipse, varying
// from a low segment over the broad windows to a semicircle above the loggia.
function fan(f: Face, c: number, t: number, y: number, d: number, r: number, h: number) {
  const n = f.g.pos.length / 3
  for (let j = 0; j <= 10; j++) {
    const a = (j * Math.PI) / 10
    f.g.vertex(...f.at(t + r * Math.cos(a), y + h * Math.sin(a), d), c)
    if (j >= 2) f.g.idx.push(n, n + j - 1, n + j)
  }
}
function sashBay(
  f: Face,
  t: number,
  w: number,
  foot: number,
  spring: number,
  rise: number,
  k: number,
  near: boolean
) {
  const mid = (foot + spring) / 2,
    h = spring - foot
  f.plate(sash, t, mid, 0.043, w + 0.12, h + 0.13)
  pane(f, t, mid, w - 0.1, h - 0.09, w > 2.4 ? 3 : 1, k, Math.round(t * 3), 0x372f28, 0.068)
  if (rise) {
    if (near) {
      fan(f, honey, t, spring, 0.048, w / 2 + 0.19, rise + 0.19)
      fan(f, pale, t, spring, 0.056, w / 2 + 0.13, rise + 0.12)
    }
    fan(f, ink, t, spring, 0.079, w / 2, rise)
  }
  if (!near) return
  for (const sign of [-1, 1]) f.plate(pale, t + sign * (w / 2 + 0.11), mid, 0.087, 0.095, h + 0.04)
  if (w > 1) f.plate(sash, t, mid, 0.095, 0.066, h)
  f.plate(sash, t, spring - h * 0.36, 0.099, w, 0.079)
  f.plate(pale, t, foot - 0.083, 0.128, w + 0.39, 0.124)
  if (rise) {
    f.plate(sash, t, spring, 0.093, w + 0.04, 0.085)
    f.plate(sash, t, spring + rise / 2, 0.092, 0.045, rise)
  }
}
function base(f: Face, low: number, near: boolean) {
  skin(f, sandstone, low, 23.48, 0, 0.86)
  f.box(honey, f.m, 23.42, 0.072, f.length, 0.23, 0.3)
  if (!near) return
  // Split-face base. Vary the relief and stagger adjacent courses.
  for (let j = 0; j < 5; j++) {
    const y = 23.08 - j * 0.51
    if (y + 0.24 < low) continue
    for (let t = 0.52 - (j % 2) * 0.52; t < f.length + 0.49; t += 1.04) {
      const left = Math.max(0.014, t - 0.51),
        right = Math.min(f.length - 0.014, t + 0.51)
      if (right <= left) continue
      const n = Math.sin(57 * t + j * 2.7)
      f.plate(n > 0.3 ? honey : 0xcaba9e, (left + right) / 2, y, 0.04 + 0.016 * n, right - left, 0.477)
    }
  }
}
function molding(f: Face, h: number, near: boolean, grand = false) {
  f.box(honey, f.m, h - 0.32, 0.08, f.length + 0.16, 0.33, 0.27)
  f.box(pale, f.m, h - 0.087, 0.14, f.length + 0.51, 0.17, 0.48)
  if (!near) return
  f.plate(ash, f.m, h - 0.4, 0.22, f.length, 0.11)
  f.plate(pale, f.m, h - 0.55, 0.07, f.length, 0.071)
  const count = Math.round(f.length / (grand ? 0.47 : 0.295))
  for (let i = 0; i < count; i++)
    f.plate(shell, (f.length * (i + 0.5)) / count, h - 0.371, 0.224, grand ? 0.24 : 0.127, 0.142)
}

function flank(f: Face, low: number, high: number, near: boolean) {
  base(f, low, near)
  skin(f, shell, 23.48, high, 0, 1.34)
  for (const y of [27.77, 32.91]) {
    f.box(pale, f.m, y, 0.049, f.length, 0.24, 0.26)
    if (near) f.plate(honey, f.m, y - 0.204, 0.031, f.length, 0.088)
  }
  molding(f, high, near)
  if (f.length < 4.1) return
  const n = Math.max(1, Math.round(f.length / 9.4)),
    pitch = f.length / n
  for (let j = 0; j < n; j++) {
    const t = (j + 0.5) * pitch
    sashBay(f, t, pitch * 0.453, 23.99, 26.08, 0.73, 0, near)
    for (const sign of [-1, 1])
      sashBay(f, t + sign * pitch * 0.136, pitch * 0.219, 28.45, 30.6, 1.036, 1, near)
    for (let k = -2; k <= 2; k++)
      sashBay(f, t + k * pitch * 0.098, pitch * 0.079, 33.73, 35.62, 0, 2, near)
    if (near) f.plate(pale, t, 35.8, 0.101, pitch * 0.54, 0.141)
  }
}

// Real depth behind the two superimposed arcades. The blade of stone
// between the openings follows the same curve as the intrados.
function arcade(g: Batch, p: Point[], roof: number, ground: Ground, near: boolean, west: boolean) {
  const i = west ? 0 : 1,
    f = edge(g, p, i),
    back = wall(g, p[(i + 3) % 4], p[(i + 2) % 4], 0)
  base(f, Math.min(...p.map((q) => ground(...q))) - 0.74, near)
  skin(back, ash, 23.48, roof)
  const pitch = f.length / 3
  g.cap(p, 23.49, honey)
  for (let k = 0; k < 2; k++) {
    const y = 23.49 + k * 4.56,
      spring = y + 3.08,
      ceiling = y + 4.38
    const count = near ? 12 : 6
    g.cap([...p].reverse(), ceiling, ash)
    if (k === 0) g.cap(p, 28.05, honey)
    f.box(pale, f.m, ceiling + 0.04, -0.19, f.length, 0.29, 0.67)
    for (let i = 0; i <= 3; i++) {
      const x = i * pitch
      f.box(shell, x, (spring + y) / 2, -0.215, 0.525, spring - y, 0.48)
      if (near) {
        f.box(pale, x, spring - 0.042, -0.189, 0.711, 0.164, 0.62)
        f.box(honey, x, y + 0.172, -0.19, 0.68, 0.34, 0.59)
      }
    }
    for (let j = 0; j < 3; j++) {
      const t = (j + 0.5) * pitch,
        r = pitch / 2 - 0.262
      pane(back, (back.length * (j + 0.5)) / 3, y + 1.74, 2.7, 3.12, 3, k, 11 + j * 3, 0x302b27)
      const arc = (m: number, d: number, dy = 0) => {
        const u = (2 * m) / count - 1
        return f.at(t + r * u, spring + 0.93 * (1 - u * u) + dy, d)
      }
      for (let m = 0; m < count; m++) {
        const l = t + r * ((2 * m) / count - 1),
          b = l + (2 * r) / count
        g.quad(arc(m, 0), arc(m + 1, 0), f.at(b, ceiling, 0), f.at(l, ceiling, 0), shell)
        g.quad(arc(m, 0), arc(m + 1, 0), arc(m + 1, -0.46), arc(m, -0.46), sandstone)
        if (near) g.quad(arc(m, 0.08), arc(m + 1, 0.08), arc(m + 1, 0.08, 0.13), arc(m, 0.08, 0.13), pale)
      }
      if (k === 1) {
        f.box(pale, t, y + 0.6, -0.14, pitch, 0.135, 0.445)
        if (near)
          for (let h = -5; h <= 5; h++) {
            const x = t + (h * (pitch - 0.53)) / 12
            f.plate(honey, x, y + 0.29, -0.074, 0.164, 0.58)
            f.plate(shell, x, y + 0.31, -0.065, 0.238, 0.18)
          }
      }
    }
    for (let j = 0; j <= 3; j++)
      f.plate(shell, j * pitch, (spring + ceiling) / 2, 0.014, 0.525, ceiling - spring)
  }
  if (!west)
    for (const j of [(i + 1) % 4, (i + 3) % 4]) {
      const side = edge(g, p, j)
      skin(side, shell, ground(...p[j]) - 0.7, roof)
      for (let k = 0; k < 2; k++)
        sashBay(side, side.m, 1.29, 23.74 + k * 4.56, 26.43 + k * 4.56, 0.53, k, near)
    }
  skin(f, honey, 32.52, roof)
  f.box(pale, f.m, roof - 0.083, 0.061, f.length, 0.165, 0.28)
  if (near) {
    f.plate(ash, f.m, roof - 0.25, 0.041, f.length, 0.136)
    const n = Math.floor(f.length / 0.33)
    for (let i = 0; i < n; i++)
      f.plate(shell, ((i + 0.5) * f.length) / n, roof - 0.25, 0.078, 0.17, 0.165)
  }
}

function hall(b: Building, g: Batch, ground: Ground, near: boolean) {
  const q = henryPlates(b)
  for (let i = 0; i < 2; i++) {
    const [p, , h] = q[i]
    g.cap(p, h, 0x999388)
    for (let j = 0; j < p.length; j++) {
      if (j === (i === 0 ? 2 : 6)) continue
      const f = edge(g, p, j)
      if (i === 1 && j === 2) {
        skin(f, shell, 32.87, h, 0, 1.34)
        molding(f, h, near)
        for (const side of [-1, 1])
          for (let k = -2; k <= 2; k++)
            sashBay(f, f.m + side * 3.94 + k * 0.91, 0.71, 33.73, 35.62, 0, 2, near)
      } else flank(f, Math.min(ground(...p[j]), ground(...p[(j + 1) % p.length])) - 0.74, h, near)
    }
  }
  for (const j of [3, 4]) {
    const [p, , h] = q[j]
    g.cap(p, h, honey)
    arcade(g, p, h, ground, near, j === 3)
  }
  const [p, , h] = q[2]
  g.cap(p, h, honey)
  for (let i = 0; i < 4; i++) {
    const f = edge(g, p, i)
    if (i === 2) flank(f, Math.min(ground(...p[2]), ground(...p[3])) - 0.7, 32.91, near)
    skin(f, shell, i % 2 === 0 ? 32.91 : i === 1 ? 37.32 : 37.36, h, 0, 1.35)
    molding(f, h, near, true)
    if (i % 2 === 0)
      for (let j = 0; j < 5; j++)
        sashBay(f, (f.length * (j + 0.5)) / 5, f.length * 0.142, 33.53, 36.74, 1.038, 2, near)
  }
  // Four smooth metal faces. Narrow raised seams converge on the ridge.
  const roof = q[5][0]
  for (let i = 0; i < 4; i++) {
    const f = edge(g, roof, i),
      n = g.pos.length / 3
    for (const v of [f.at(0, h, 0), f.at(f.length, h, 0), [peak[0], apex, peak[1]]])
      g.vertex(v[0], v[1], v[2], 0x7e7970)
    g.idx.push(n, n + 1, n + 2)
    if (near)
      for (let x = 0.41; x < f.length; x += 0.59) {
        const a = f.at(x, h + 0.035, 0),
          b = f.at(x + 0.042, h + 0.035, 0)
        const t = g.pos.length / 3
        for (const v of [a, b, [peak[0], apex, peak[1]]]) g.vertex(v[0], v[1], v[2], 0x4e4c48)
        g.idx.push(t, t + 1, t + 2)
      }
  }
  const [flue, , cap] = q[q.length - 1]
  g.cap(flue, cap, pale)
  for (let i = 0; i < 4; i++) {
    const f = edge(g, flue, i)
    skin(f, shell, h, cap, 0, 0.85)
    f.box(pale, f.m, cap - 0.13, 0.029, f.length + 0.12, 0.19, 0.14)
  }
}

function cladding(f: Face, y: number, Y: number, c: number, near: boolean) {
  skin(f, c, y, Y)
  if (!near) return
  const n = Math.ceil(f.length / 2.94)
  for (let i = 1; i < n; i++) f.plate(joint, (i * f.length) / n, (y + Y) / 2, 0.012, 0.029, Y - y)
  for (let j = 31.95; j < Y; j += 1.78) if (j > y) f.plate(joint, f.m, j, 0.015, f.length, 0.025)
}

// Thirteen guest-room ribbons between the glazed lounge and the pool deck.
// The north elevation has full-height dark fins. On Colorado the lighter
// spandrels run continuously across the bays.
function rooms(f: Face, near: boolean, north: boolean, n: number, phase: number) {
  const pitch = (78.52 - 32.56) / 13
  const w = f.length - 0.24
  skin(f, north ? 0x353b3f : aluminum, 32.39, 78.7)
  for (let k = 0; k < 13; k++) {
    const y = 32.56 + (k + 0.5) * pitch
    f.plate(ink, f.m, y, 0.034, w, 2.997)
    pane(f, f.m, y + 0.097, w - 0.06, 2.54, n, k + 2, phase, 0x3d555d)
    if (near) {
      f.plate(joint, f.m, y - 1.31, 0.078, w, 0.219)
      f.plate(north ? 0x282f33 : silver, f.m, y + 1.604, 0.084, w, 0.18)
    }
  }
  for (let j = 0; j <= n; j++) {
    const x = 0.12 + (w * j) / n
    if (north || j === 0 || j === n)
      f.box(north ? 0x282f35 : aluminum, x, 55.53, 0.121, 0.238, 46.34, north ? 0.55 : 0.31)
    else if (near) f.plate(aluminum, x, 55.53, 0.097, 0.165, 46.34)
  }
  if (north) {
    skin(f, 0x333a40, 78.7, 85.41)
    if (near)
      for (let j = 0; j <= n; j++) f.box(0x282f35, 0.12 + (w * j) / n, 82.055, 0.121, 0.238, 6.71, 0.55)
  }
  // Recessed second-floor curtain wall, above the sheltered ground entry.
  pane(f, f.m, 30.17, f.length, 4.48, n * 2, 1, phase, 0x312f2c, -0.19)
  f.box(north ? ink : aluminum, f.m, 27.89, -0.101, f.length, 0.31, 0.45)
  f.plate(0x1d2224, f.m, 28.61, -0.153, f.length, 0.98)
  if (near)
    for (let i = 0; i <= 2 * n; i++) f.plate(ink, (i * f.length) / (2 * n), 30.17, -0.139, 0.059, 4.43)
  f.box(ink, f.m, 32.355, -0.103, f.length, 0.152, 0.45)
}

function hotelEntry(g: Batch, p: Point[], near: boolean) {
  const f = edge(g, p, 0),
    north = edge(g, p, 3)
  const depth = 2.39
  const a = f.at(0, 0, -depth),
    b = f.at(f.length, 0, -depth)
  const rear = wall(g, [a[0], a[2]], [b[0], b[2]], 0)
  pane(rear, rear.m, 24.87, f.length, 5.84, 17, 0, 41, 0x2c3233)
  g.quad(
    f.at(0, 27.8, 0),
    f.at(f.length, 27.8, 0),
    f.at(f.length, 27.8, -depth),
    f.at(0, 27.8, -depth),
    joint
  )
  skin(edge(g, p, 1), aluminum, 21.85, 27.81)
  for (const t of [2.21, 12.67, 22.96]) {
    g.cyl(0xb8b6aa, ...f.at(t, 24.85, -0.52), 0.401, 5.9, 0, 0, near ? 12 : 6)
  }
  // Blank colored fields frame the glass. No lettering or mural reproduction.
  f.box(slate, 6.37, 27.013, -1.23, 5.16, 0.41, 2.54)
  f.plate(enamel, 6.37, 25.215, -depth + 0.076, 4.7, 3.71)
  pane(f, 6.37, 25.29, 4.34, 3.28, 4, 0, 72, 0x402627, -depth + 0.122)
  for (const k of [-1, 1]) f.box(ink, 6.37 + k * 2.33, 25.05, -1.6, 0.179, 3.92, 0.28)
  if (near) {
    for (let i = 0; i < 6; i++) f.box(0xdcc9a1, 4.57 + 0.72 * i, 26.689, -1, 0.18, 0.237, 0.18)
    for (let i = 0; i < 18; i++) f.plate(joint, (f.length * i) / 17, 24.87, -depth + 0.052, 0.082, 5.84)
  }
  // Short reveal at the northwest corner.
  skin(wall(g, [a[0], a[2]], p[0], 0), slate, 21.9, 27.8)
  const end = north.length - depth
  north.plate(0x944b36, end / 2, 24.87, 0, end, 5.86)
}

function pool(f: Face, near: boolean) {
  const y = 78.7
  f.box(0xcecbc0, f.m, y + 0.04, -4.41, 22.94, 0.073, 8.31)
  f.box(0x748f91, f.m, y + 0.111, -4.41, 14.41, 0.08, 3.22)
  f.plate(0x79939d, f.m, y + 0.559, -0.08, f.length, 1.118)
  f.box(silver, f.m, y + 1.12, -0.07, f.length, 0.058, 0.084)
  if (!near) return
  for (let i = 0; i <= 18; i++) f.plate(joint, (i * f.length) / 18, y + 0.57, -0.03, 0.049, 1.14)
  for (let k = -11; k < 12; k++)
    f.box(k % 2 ? 0x427a83 : 0x3a717e, f.m + k * 0.584, y + 0.15, -4.41, 0.585, 0.027, 2.85)
  for (const sign of [-1, 1]) {
    const x = f.m + sign * 9.37
    umbrella(x)
    for (let j = -3; j <= 3; j++) {
      const t = f.m + j * 2.09,
        d = -4.41 + sign * 2.83
      f.box(sign > 0 ? 0x9d3c33 : pale, t, y + 0.385, d, 0.67, 0.179, 1.62)
      f.box(sign > 0 ? 0x9d3c33 : pale, t, y + 0.722, d + sign * 0.831, 0.67, 0.85, 0.097, -sign * 0.25)
    }
  }
  function umbrella(x: number) {
    f.g.cyl(ink, ...f.at(x, y + 1.21, -4.41), 0.035, 2.36, 0, 0, 6)
    const n = f.g.pos.length / 3
    f.g.vertex(...f.at(x, y + 2.53, -4.41), 0xb32b26)
    for (let j = 0; j <= 8; j++) {
      const a = (Math.PI * j) / 4
      f.g.vertex(...f.at(x + 1.69 * Math.sin(a), y + 2.06, -4.41 + 1.69 * Math.cos(a)), 0x972627)
      if (j) f.g.idx.push(n, n + j, n + j + 1)
    }
  }
}

function hotel(b: Building, g: Batch, near: boolean) {
  const q = henryPlates(b),
    p = q[0][0],
    core = q[1][0],
    east = q[2][0]
  for (const [ring, , h] of q) g.cap(ring, h, 0x9b9c95)
  const west = edge(g, p, 0),
    north = wall(g, b.p[5], p[3], 0)
  rooms(west, near, false, 11, 11)
  rooms(north, near, true, 10, 51)
  hotelEntry(g, p, near)
  // Plain return on Seventh with a fine grid of scored silver panels.
  cladding(edge(g, p, 3), 27.8, 78.7, silver, near)
  cladding(edge(g, p, 1), 27.8, 78.7, silver, near)
  const south = edge(g, core, 1)
  cladding(south, 21.9, 85.41, aluminum, near)
  south.box(enamel, 0.315, 53.58, 0.104, 0.63, 49.96, 0.28)
  cladding(edge(g, core, 0), 78.7, 85.41, aluminum, near)
  cladding(edge(g, core, 2), 34.2, 85.41, aluminum, near)
  cladding(edge(g, core, 3), 37.1, 85.41, aluminum, near)
  pool(west, near)
  // The dark east return steps back behind two service roofs.
  const setback = edge(g, east, 1)
  cladding(setback, 37.1, 85.41, slate, near)
  for (let i = 0; i < 12; i++) pane(setback, 2.78, 38.88 + 3.41 * i, 4.98, 2.39, 2, i + 3, 84)
  cladding(edge(g, east, 2), 21.95, 85.41, slate, near)
  const end = edge(g, east, 3)
  cladding(end, 21.95, 85.41, slate, near)
  for (let i = 0; i < 13; i++) pane(end, end.m, 34.35 + 3.53 * i, 2.34, 2.41, 1, i + 2, 62)
  // Original abstract color panels below the lobby windows.
  skin(north, 0x88503a, 21.93, 27.82)
  for (let i = 0; i < 8; i++) {
    const tone = [0x9b593d, 0xb67d53, 0x9c4d32, 0xa14b32, 0x41616a][i % 5]
    north.plate(tone, (north.length * (i + 0.5)) / 8, 24.755, 0.022, north.length / 8, 5.42)
  }
  for (const i of [3, 4]) {
    const [p, , h] = q[i]
    cladding(edge(g, p, 2), 21.89, h, slate, near)
    cladding(edge(g, p, 1), i === 3 ? 34.2 : 21.89, h, slate, near)
  }
  if (near) {
    const roof = edge(g, core, 0)
    for (let i = 0; i < 3; i++) {
      roof.box(0x858a85, 6 + 6 * i, 85.99, -4.3, 4.2, 1.16, 2.61)
      for (let j = 0; j < 5; j++) roof.plate(joint, 6 + 6 * i, 85.77 + j * 0.132, -2.98, 3.71, 0.063)
    }
  }
}

export function henryExterior(b: Building, g: Batch, ground: Ground, near: boolean, probe = 0.5) {
  const start = g.uv.length
  if (b.id === hallId) hall(b, g, ground, near)
  if (b.id === hotelId) hotel(b, g, near)
  probeWindows(g, start, probe)
}
