import { avenue } from './avenuePlan'
import { wall, rail, radial, type Face } from './frontage'
import { stores, townClock, clockHeight } from './sixthPlan'
import { windowBand } from './windowGrid'
import { display } from './shopGlass'
import type { Batch, V } from './mesh'

type Grade = (x: number, z: number) => number
const stone = 0xe1d3bc,
  bright = 0xf4e6d0,
  brick = 0xbb8c68,
  brown = 0x674538,
  wood = 0x4b342d,
  dark = 0x282326,
  patina = 0x246156
const face = (g: Batch, u: number, v: number, x: number, z: number) =>
  wall(g, avenue(u, v), avenue(x, z), 0)
function windowGroup(
  f: Face,
  t: number,
  y: number,
  w: number,
  h: number,
  n: number,
  level: number,
  seed: number,
  near: boolean
) {
  f.plate(wood, t, y, 0.111, w + 0.17, h + 0.15)
  f.plate(0x38434a, t, y, 0.123, w, h)
  windowBand(f.g, n, level, seed)
  if (!near) return
  for (let i = 1; i < n; i++) f.plate(0x875d46, t + (i / n - 0.5) * w, y, 0.14, 0.069, h)
  f.plate(brown, t, y + h * 0.23, 0.144, w, 0.089)
  f.plate(dark, t, y + h * 0.23 - 0.05, 0.145, w, 0.031)
  f.box(stone, t, y - h * 0.5 - 0.104, 0.124, w + 0.25, 0.15, 0.23)
}

function entablature(f: Face, near: boolean) {
  for (const [y, h, d, c] of [
    [22.55, 6.14, 0.17, stone],
    [25.67, 0.34, 0.39, bright],
    [27.34, 3.02, 0.16, stone],
    [29.02, 0.33, 0.37, bright],
    [29.34, 0.2, 0.44, stone],
    [38.22, 17.56, 0.12, brick],
    [47.65, 1.38, 0.48, stone],
    [48.48, 0.27, 0.61, bright],
    [48.71, 0.17, 0.74, brown],
    [49, 0.45, 0.91, bright],
    [51.48, 4.48, 0.16, brick],
    [53.73, 0.31, 0.45, bright],
    [55.82, 4.12, 0.19, brick],
    [57.97, 0.48, 0.45, stone],
    [58.45, 0.49, 0.73, bright],
    [58.81, 0.24, 0.55, stone],
    [60.05, 0.23, 0.38, bright],
  ]) {
    if (h > 0.7) f.plate(c, f.m, y, d / 2, f.length + 0.025, h)
    else f.box(c, f.m, y, d * 0.25, f.length + 0.043, h, d)
  }
  if (!near) return
  for (let i = 0; i <= 16; i++) f.plate(0xab9986, f.m, 19.96 + 0.537 * i, 0.094, f.length, 0.033)
  const count = Math.ceil(f.length / 0.34)
  for (let i = 0; i < count; i++) {
    const t = ((i + 0.5) * f.length) / count
    f.box(stone, t, 59.43, 0.09, 0.14, 1.02, 0.145)
    f.plate(0x8f7d66, t, 48.29, 0.266, 0.098, 0.18)
  }
}

// Between the limestone ground floors and the projecting cornice the
// pilasters span five storeys. Each opening has three sashes.
function historicPanel(f: Face, xs: number[], near: boolean, west = false) {
  entablature(f, near)
  for (const t of xs) {
    f.box(brick, t, 38.26, 0.137, 1.07, 17.25, 0.38)
    if (near) {
      for (let j = 0; j < 4; j++) f.plate(0x9f7656, t + (j - 1.5) * 0.207, 38.19, 0.339, 0.043, 16.02)
      for (let j = 0; j < 39; j++) f.plate(0xa7795a, t, 29.85 + j * 0.423, 0.338, 0.82, 0.018)
    }
    f.box(stone, t, 46.71, 0.194, 1.24, 0.66, 0.57)
    f.box(bright, t, 47.09, 0.242, 1.5, 0.18, 0.69)
    f.box(stone, t, 59.71, 0.142, 0.54, 1.5, 0.46)
    f.box(bright, t, 60.45, 0.148, 0.67, 0.196, 0.54)
    if (!near) continue
    for (const side of [-1, 1]) {
      f.box(0xcb9c71, t + side * 0.452, 38.12, 0.343, 0.077, 16.34, 0.062)
      for (const offset of [0, 0.23, 0.42]) {
        const x = t + side * offset
        f.box(0xb39772, x, 46.59, 0.487, 0.159, 0.49, 0.2, 0, -side * offset)
        f.box(stone, x + side * 0.037, 46.82, 0.529, 0.16, 0.203, 0.18, 0, -side * 0.44)
      }
      radial(f, 0xb99a78, t + side * 0.533, 46.91, 0.605, 0.14, 0.143)
      radial(f, bright, t + side * 0.533, 46.91, 0.617, 0.084, 0.077)
    }
  }
  for (let i = 0; i < xs.length - 1; i++) {
    const m = (xs[i] + xs[i + 1]) / 2,
      w = xs[i + 1] - xs[i],
      span = Math.min(w - 1.47, 3.46)
    const seed = i * 7 + Math.round(f.length)
    for (const [j, y] of [31.06, 34.65, 38.22, 41.88, 45.45, 51.4, 55.82].entries()) {
      const upper = j >= 5
      windowGroup(f, m, y, span, upper ? 2.53 : 2.41, 3, j + 2, seed, near)
      if (near && !upper) f.plate(0xcba483, m, y + 1.37, 0.103, span + 0.17, 0.094)
    }
    windowGroup(f, m, 27.41, span, 2.06, 3, 1, seed, near)
    const entry = west ? i === 2 : w > 5.6
    windowGroup(f, m, entry ? 21.83 : 22.7, span, entry ? 4.38 : 2.63, entry ? 4 : 3, 0, seed, near)
    if (entry && near) {
      for (const s of [-1, 1]) f.box(0xd2ae71, m + s * 0.125, 21.1, 0.211, 0.046, 0.76, 0.07)
      f.box(dark, m, 23.66, 0.98, span + 1, 0.163, 2.01)
      f.box(0xb3a28a, m, 23.78, 0.96, span + 1.02, 0.074, 2.07)
      for (const s of [-1, 1])
        f.box(dark, m + s * (span / 2 - 0.31), 24.48, 0.97, 0.047, 2.47, 0.047, -0.86)
    }
  }
}

// The alley elevations are much plainer than the street corner. Inward
// returns at sill heights distinguish narrow sashes from paired openings.
// Each face starts at the eastern or southern end and runs left to right.
function serviceElevations(g: Batch, near: boolean) {
  const elevations: [Face, number, number, number[][]][] = [
    [
      face(g, 31.83, 772.64, 31.83, 745.05),
      772.64,
      19,
      [
        [747.85, 2.3],
        [750.9, 1.09],
        [753.45, 1.1],
        [758.17, 2.35],
        [762.25, 2.3],
        [766.3, 2.3],
        [770.27, 2.25],
      ],
    ],
    [
      face(g, 13.53, 751.8, -16.78, 751.67),
      13.53,
      25.35,
      [
        [-14, 1.88],
        [-10.9, 1.87],
        [-8, 1.41],
        [3.7, 1.65],
        [8.9, 1.07],
        [11, 1.07],
      ],
    ],
    [face(g, 17.1, 746.86, 13.53, 746.86), 17.1, 25.35, [[15.94, 1.21]]],
    [
      face(g, 31.83, 745.05, 17.1, 744.97),
      31.83,
      23.7,
      [
        [19.6, 1.96],
        [22.8, 2.04],
        [26.5, 2.03],
        [29.7, 2.05],
      ],
    ],
  ]
  for (const [f, origin, base, openings] of elevations) {
    const h = 57.72 - base
    f.plate(0xaa805e, f.m, base + h / 2, 0.034, f.length, h)
    const width = f.length / 0.235,
      rise = h / 0.085
    g.uv.splice(-8, 8, 1000, -rise, 1000 + width, -rise, 1000 + width, 0, 1000, 0)
    const marks = [29.25, 32.75, 36.32, 39.91, 43.66, 47.5, 50.6, 54.68]
    for (const [column, [center, w]] of openings.entries()) {
      const t = origin - center,
        n = w > 1.5 ? 2 : 1
      for (const [j, y] of marks.entries()) {
        const high = j < 5 ? 2.29 : 2.1
        f.plate(0x523e33, t, y + high / 2, 0.06, w + 0.144, high + 0.14)
        f.plate(0x39434a, t, y + high / 2, 0.084, w, high)
        windowBand(g, n, 1 + j, 257 + column * 3)
        if (!near) continue
        for (const dir of [-1, 1])
          f.plate(
            dir > 0 ? 0x9e795a : 0x705039,
            t + dir * (w / 2 + 0.063),
            y + high / 2,
            0.093,
            0.092,
            high + 0.11
          )
        f.plate(0x503930, t, y + high * 0.54, 0.097, w, 0.074)
        if (n === 2) f.plate(0x654a39, t, y + high / 2, 0.103, 0.078, high)
        f.plate(0xd5bc99, t, y - 0.11, 0.13, w + 0.34, 0.14)
        f.plate(0x785640, t, y - 0.21, 0.104, w + 0.31, 0.058)
      }
    }
    if (!near) continue
    for (const t of [0.32, f.length - 0.31]) {
      f.plate(0x604b38, t, base + h / 2, 0.102, 0.147, h)
      f.plate(0x968273, t + 0.036, base + h / 2, 0.119, 0.056, h)
      for (const y of marks) f.plate(0xa79980, t, y, 0.123, 0.215, 0.073)
    }
    for (const y of [28.4, 48.44, 53.63, 57.52]) f.plate(0xd4b791, f.m, y, 0.109, f.length, 0.18)
  }
}

function littlefield(g: Batch, near: boolean) {
  serviceElevations(g, near)
  historicPanel(face(g, -16.88, 751.67, -16.88, 768.08), [1.13, 6.13, 11.13, 16.03], near, true)
  for (const [a, b, centers] of [
    [-12.27, -2.05, [-11.95, -7.6, -2.9]],
    [0.8, 14.8, [1.65, 7.85, 13.9]],
    [17.65, 31.83, [18.5, 22.5, 26.8, 30.7]],
  ] as const)
    historicPanel(
      face(g, a, 772.69, b, 772.69),
      centers.map((t) => t - a),
      near
    )
  for (const a of [-2.05, 14.8]) {
    const f = face(g, a, 771.45, a + 2.85, 771.45)
    for (const [j, y] of [22.1, 27.4, 31, 34.7, 38.2, 41.8, 45.4, 51.4, 55.82].entries())
      windowGroup(f, f.m, y, 1.58, j < 7 ? 2.38 : 2.53, 2, j, 25 + j, near)
    f.box(stone, f.m, 26.11, 0.68, 2.91, 6.51, 1.46)
    f.box(dark, f.m, 22.84, 1.37, 2.81, 0.152, 2.12)
  }
  // Sashes continue around the radius, including the upper two courses.
  const point = (i: number) =>
    avenue(-12.27 - 4.61 * Math.cos((i * Math.PI) / 16), 768.08 + 4.61 * Math.sin((i * Math.PI) / 16))
  for (let i = 0; i < 8; i++) {
    const f = wall(g, point(i), point(i + 1), 0)
    entablature(f, near)
    if (i === 0 || i === 7) continue
    for (const [j, y] of [22.32, 27.41, 31.06, 34.65, 38.22, 41.88, 45.45, 51.4, 55.82].entries()) {
      const h = j < 7 ? 2.34 : 2.53
      f.plate(wood, f.m, y, 0.133, f.length + 0.04, h + 0.16)
      f.plate(0x425058, f.m, y, 0.145, f.length - 0.048, h)
      windowBand(g, 1, j, 76 + i)
      if (near) f.plate(brown, f.m, y + h * 0.229, 0.152, f.length + 0.03, 0.09)
    }
  }
  const [x, z] = avenue(-15, 770.7)
  g.cyl(0x999081, x, 61.87, z, 0.053, 8.29)
  if (near) {
    // The low service rooms interrupt the membrane, with separate
    // screens on the street sides. Fine seams remain in the opaque draw.
    for (const [a, b, v, top] of [
      [5, 22, 756.5, 62.7],
      [2, 10, 764, 61.9],
      [27, 31.8, 753, 61.7],
      [28, 31.8, 757, 62.5],
    ]) {
      const m = face(g, a, v, b, v)
      m.box(0x6c6356, m.m, top - 0.085, 0.026, m.length + 0.14, 0.16, 0.21)
      m.plate(0x484846, m.m, top - 1.48, 0.07, m.length - 0.6, 1.98)
      for (let j = 0; j < 12; j++)
        m.plate(0x797971, m.m, top - 0.57 - j * 0.157, 0.081, m.length - 0.65, 0.053)
      for (let j = 1; j < m.length - 0.23; j += 1.41)
        m.box(0x9c978b, j, top - 1.48, 0.082, 0.048, 2.04, 0.09)
      const cap = face(g, a, v - 1, b, v - 1)
      cap.box(0xb3ada1, cap.m, top + 0.01, -0.5, cap.length, 0.045, 2.8)
    }
    for (let i = 0; i < 12; i++) {
      const e = face(g, -15.9, 752.29 + i * 1.52, 31.18, 752.29 + i * 1.52)
      e.box(0x726e66, e.m, 57.755, 0, e.length, 0.035, 0.041)
    }
    const back = face(g, -16.76, 751.74, 13.46, 751.8)
    back.box(0xb29f84, back.m, 58.41, 0, back.length, 1.35, 0.27)
    back.box(stone, back.m, 59.11, 0, back.length, 0.13, 0.39)
    for (const u of [11.33, 12]) {
      const pipe = face(g, u, 757, u, 764.4)
      pipe.box(0x9b9d98, pipe.m, 58.07, 0, pipe.length, 0.3, 0.39)
      for (const t of [1, 3, 5, 7]) pipe.box(0x555755, t, 57.85, 0, 0.104, 0.238, 0.55)
    }
  }
  const front = face(g, 17.65, 772.69, 31.83, 772.69)
  for (let i = 0; i < 4; i++) {
    const t = 1.85 + i * 3.48
    for (let j = 0; j < 7; j++) {
      const a = (j * Math.PI) / 14,
        b = ((j + 1) * Math.PI) / 14
      front.g.quad(
        ...([
          [-1, a],
          [1, a],
          [1, b],
          [-1, b],
        ].map(([s, r]) =>
          front.at(t + s * 1.65, 23.08 + Math.cos(r) * 1.1, 0.23 + 1.44 * Math.sin(r))
        ) as [V, V, V, V]),
        j === 6 ? 0x8c3024 : 0x26252a
      )
    }
  }
}

// The café terrace at the north end is open through to the bank of
// hotel windows. The last two ribs stop short of the western guard.
function hotel(g: Batch, light: Batch, near: boolean, grade: Grade) {
  const f = face(g, -16.67, 687.55, -16.67, 709.41)
  f.box(0x743e30, f.m, 25.8, 0.047, f.length, 0.62, 0.32)
  for (let i = 0; i < 15; i++) {
    const t = ((i + 0.5) * f.length) / 15
    windowGroup(f, t, 23.09, 1.28, 4.55, 1, 0, 120 + i, near)
    f.box(dark, t + 0.724, 23.1, 0.2, 0.094, 4.9, 0.23)
  }
  const end = face(g, -16.66, 709.43, -4.42, 709.43)
  end.box(0xb4643c, end.m, 28.41, 0, end.length, 5.3, 0.32)
  for (let i = 0; i < 21; i++) end.plate(0x823f28, end.m, 25.92 + 0.244 * i, 0.178, end.length, 0.042)
  for (let i = 0; i < 7; i++) end.box(0x808080, 0.42 + i * 0.59, 29.58, 0.158, 0.184, 6.97, 0.42)
  const terrace = face(g, -16.44, 688.45, -16.44, 704.84)
  terrace.box(dark, terrace.m, 30.44, 0, terrace.length, 0.17, 0.183)
  terrace.plate(0x687982, terrace.m, 26.56, 0.055, terrace.length, 1.18)
  terrace.box(0x392f29, terrace.m, 27.18, 0.07, terrace.length, 0.073, 0.079)
  for (let i = 0; i < 9; i++) terrace.box(dark, (terrace.length * i) / 8, 28.17, 0, 0.115, 4.5, 0.137)
  for (const v of [692.2, 693.07, 695.3, 697.15, 699.4, 701.2, 703.5, 705.45, 707.65]) {
    const r = face(g, -16.4, v, -6.6, v)
    const start = v > 704 ? 4.9 : 2.8
    if (v <= 704) r.box(0x725944, 1.4, 33.16, 0, 2.8, 0.18, 0.15)
    r.box(
      0x8d6442,
      (start + 9.8) / 2,
      30.48 + (0.5 * (9.8 - start) * 2.68) / 7,
      0,
      Math.hypot(9.8 - start, (2.68 * (9.8 - start)) / 7),
      0.17,
      0.16,
      0,
      -Math.atan2(2.68, 7)
    )
    if (v <= 704) r.box(0x7b5a3b, 0.1, 31.77, 0, 0.123, 2.73, 0.12)
    r.box(dark, 9.8, 28.21, 0, 0.091, 4.6, 0.11)
  }
  if (near)
    for (let k = 0; k < 26; k++) {
      const u = -16.4 + k * 0.374
      const f = face(g, u, 692.2, u, u < -11.5 ? 703.5 : 707.65)
      f.box(0x9c734e, f.m, 33.26 - (Math.max(0, u + 13.6) * 2.68) / 7, 0, f.length, 0.081, 0.13)
    }
  // Estimated furnishings below the measured ribs. Keep a clear aisle
  // along the glass and the southern service screen.
  if (near) {
    for (const v of [692.94, 696.34, 700.4, 703.72, 706.63]) {
      const u = v > 705 ? -9.22 : -11.89
      const t = face(g, u, v, u + 1, v)
      const tableTop = v > 699 ? 0x9e6d47 : 0x775035
      g.cyl(tableTop, ...t.at(0, 26.728, 0), 0.534, 0.084)
      g.cyl(dark, ...t.at(0, 26.325, 0), 0.058, 0.755)
      g.cyl(dark, ...t.at(0, 25.966, 0), 0.302, 0.068)
      for (const side of [-1, 1]) {
        const x = 0.186 * side
        t.box(dark, x, 26.14, side * 0.934, 0.45, 0.414, 0.343)
        t.box(0xaa7047, x, 26.391, side * 0.934, 0.548, 0.082, 0.505)
        t.box(0x7e5032, x, 26.666, side * 1.161, 0.549, 0.46, 0.078, side * 0.182)
      }
      g.cyl(0x775446, ...t.at(0, 26.873, 0), 0.109, 0.22)
      g.oval(0x597030, ...t.at(0, 27.05, 0), 0.178, 0.193, 0.166, 0, 0, 0, true)
    }
    for (let j = 0; j < 4; j++) {
      const f = face(g, -15.7, 689.85 + j * 4.24, -15.7, 692.84 + j * 4.24)
      f.box(0x563e35, f.m, 26.29, 0, f.length, 0.74, 0.69)
      f.box(0x7e5643, f.m, 26.67, 0, f.length + 0.06, 0.082, 0.74)
      for (let k = 0; k < 8; k++)
        g.oval(
          [0x526632, 0x344e24, 0x6b7b39][(j + k) % 3],
          ...f.at(0.174 + k * 0.37, 26.94 + 0.11 * Math.sin(k), 0.025),
          0.44,
          0.41 + 0.15 * Math.cos(k + j),
          0.424,
          0,
          k,
          0,
          true
        )
    }
    for (const j of [1.6, 4.75, 7.85, 11.21, 14.5]) {
      terrace.box(0x393738, j, 30.11, 0, 0.036, 0.669, 0.043)
      g.cyl(0x76452c, ...terrace.at(j, 29.72, 0), 0.163, 0.19)
      light.cyl(0xffdd95, ...terrace.at(j, 29.61, 0), 0.116, 0.068)
    }
  }
  const n = face(g, 32.5, 687.55, -16.66, 687.55)
  for (let j = 0; j < 28; j++) {
    const t = ((j + 0.5) * n.length) / 28
    windowGroup(n, t, 22.95, 1.52, 4.56, 2, 0, 888 + j, near)
    n.box(j % 5 === 0 ? 0x884932 : 0xad6740, t, 25.65, 0.067, 1.74, 0.46, 0.41)
  }
  for (const [a, b, d, y] of [
    [-1, 4, 3.75, 25.03],
    [5, 16, 2.67, 25.24],
  ]) {
    const m = 32.5 - (a + b) / 2
    n.box(0x292e32, m, y, d / 2, b - a, 0.28, d)
    n.box(0xb16141, m, y + 0.186, d / 2, b - a + 0.05, 0.1, d + 0.056)
    n.plate(0xffd898, m, y - 0.084, d + 0.006, b - a - 0.4, 0.06, light)
  }
  const y = grade(...avenue(4.78, 687.55))
  n.box(dark, 27.72, y + 1.6, 0.056, 4.45, 3.39, 0.084)
  for (const dx of [-1.035, 0, 1.035]) {
    n.box(0xb98d59, 27.72 + dx, y + 1.12, 0.204, 0.058, 0.86, 0.087)
  }
  n.box(0x473229, 27.72, y + 3.27, 0.239, 4.62, 0.21, 0.55)
  n.plate(0xffce88, 27.72, y + 3.21, 0.52, 4.32, 0.044, light)
  for (let i = 0; i < 4; i++) windowGroup(n, 26.144 + i * 1.05, y + 1.58, 0.945, 3, 1, 0, i, near)
}

function shopFace(g: Batch, a: number, b: number) {
  return face(g, -16.88, a, -16.88, b)
}
function frontage(g: Batch, near: boolean, grade: Grade, details: boolean) {
  for (const { start, end, door, tint, top, no } of stores) {
    const f = shopFace(g, start, end)
    const ground = grade(...avenue(-16.88, door))
    const x = door - start
    const metal = no === 609 ? 0x192d43 : no === 607 ? 0x566e79 : no === 611 ? 0x5a3427 : dark
    const h = no === 613 ? 23.7 : no === 615 ? 23.26 : 23.1
    if (!details) {
      f.plate(tint, f.m, (top + ground) / 2 - 0.36, 0.043, f.length, top - ground + 0.72)
      f.box(wood, f.m, top - 0.32, 0.107, f.length, 0.163, 0.31)
      f.box(stone, f.m, top - 0.095, 0.127, f.length, 0.19, 0.405)
      f.box(metal, f.m, h + 0.403, 0.13, f.length - 0.18, 0.784, 0.23)
      f.plate(dark, f.m, ground + 1.39, 0.067, f.length - 0.38, 3.93)
      const count = no === 615 ? 5 : no === 607 ? 2 : 3
      for (let j = 0; j < count; j++) {
        const w = (f.length - 0.54) / count,
          t = 0.27 + (j + 0.5) * w
        const balcony = no === 617 && j === 1
        windowGroup(
          f,
          t,
          balcony ? 25.96 : 26.44,
          w * (no === 611 ? 0.59 : 0.78),
          balcony ? 3.09 : no === 607 ? 1.3 : 2.26,
          no === 617 ? 2 : no === 615 ? 3 : 1,
          1,
          no + j,
          near
        )
        if (no === 617 && near)
          for (let k = 0; k < 5; k++) f.plate(wood, t, 25.62 + 0.37 * k, 0.16, w * 0.8, 0.031)
      }
      if (no === 617) {
        f.box(0x413a37, f.m, 24.53, 1.8, 7.148, 0.24, 3.65)
        if (near) rail(f, f.m, 24.65, 3.59, 7.1, 1.067, dark)
        for (let i = 0; i < 2; i++) {
          const t = i === 0 ? 0.28 : f.length - 0.28
          f.box(0x655348, t, 25.85, 0.327, 0.27, 0.57, 0.24)
        }
      } else if (no !== 613) {
        const d = no === 615 ? 3.17 : no === 607 ? 0.73 : no === 611 ? 1.19 : 2.09
        f.box(metal, f.m, h + 0.24, d / 2, f.length - 0.15, 0.102, d, -0.19)
        f.box(metal, f.m, h + 0.24 - 0.094 * d, d, f.length - 0.12, 0.318, 0.115)
        f.plate(0x998775, f.m, h + 0.113 - 0.094 * d, d + 0.062, f.length - 0.14, 0.044)
      }
    }
    for (const [l, r, entry] of [
      [0.28, x - 0.77, 0],
      [x - 0.74, x + 0.74, 1],
      [x + 0.77, f.length - 0.28, 0],
    ]) {
      if (r - l < 0.2) continue
      const n = entry ? 2 : Math.max(1, Math.ceil((r - l) / 1.64))
      const w = (r - l) / n
      for (let j = 0; j < n; j++) {
        const t = l + (j + 0.5) * w
        if (details) {
          f.plate(0x38454b, t, ground + 1.38, 0.102, w - 0.055, 2.365)
          display(
            g,
            entry
              ? 8
              : no === 617
                ? 10
                : no === 615
                  ? 11
                  : no === 613
                    ? 2
                    : no === 611
                      ? 12
                      : no === 609
                        ? 4
                        : 0,
            w,
            j + Math.round(l * 1.32)
          )
          continue
        }
        f.plate(0x37434a, t, ground + 1.389, 0.074, w, 2.57)
        windowBand(g, 1, 0, no + j)
        if (near) {
          f.box(metal, t - w / 2, ground + 1.6, 0.103, 0.064, 3.2, 0.135)
          if (entry) f.box(0xcfb88d, x + (j - 0.5) * 0.21, ground + 1.3, 0.199, 0.05, 0.59, 0.074)
        }
      }
    }
    if (!details) f.box(metal, f.m, ground + 2.61, 0.151, f.length, 0.129, 0.175)
  }
}
export function eastDisplays(g: Batch, grade: Grade) {
  frontage(g, true, grade, true)
}

function clock(g: Batch, grade: Grade, near: boolean) {
  const [x, z] = townClock,
    y = grade(x, z)
  for (const [h, r, d] of [
    [0.29, 0.228, 0.44],
    [0.59, 0.18, 0.24],
    [1.53, 0.127, 1.97],
    [2.38, 0.194, 0.21],
    [2.56, 0.161, 0.18],
    [3.86, 0.15, 0.22],
    [4.04, 0.076, 0.13],
  ])
    g.cyl(patina, x, y + h, z, r, d, 0, 0, near ? 14 : 8)
  for (const s of [-1, 1]) {
    const f = face(g, -21.6, 767.2, -21.6 + s, 767.2)
    radial(f, patina, 0, y + clockHeight, 0.106, 0.637, 0.637)
    radial(f, 0xc8ba87, 0, y + clockHeight, 0.13, 0.547, 0.547)
    radial(f, 0xfff7df, 0, y + clockHeight, 0.146, 0.516, 0.516)
    if (!near) continue
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6
      const numeric = (i + 11) % 12
      for (const [j, ch] of Array.from(
        ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][numeric]
      ).entries()) {
        const n = [1, 2, 3, 2, 1, 2, 3, 4, 2, 1, 2, 3][numeric],
          u = (j - (n - 1) / 2) * 0.059
        const t = 0.432 * Math.sin(a) + u * Math.cos(a),
          h = 0.432 * Math.cos(a) - u * Math.sin(a)
        for (const dir of ch === 'I' ? [0] : [-1, 1])
          f.box(
            dark,
            t + (ch === 'V' ? dir * 0.018 : 0) * Math.cos(a),
            y + clockHeight + h - (ch === 'V' ? dir * 0.018 : 0) * Math.sin(a),
            0.16,
            0.014,
            0.092,
            0.011,
            0,
            -a - 0.39 * dir
          )
      }
    }
  }
  for (let i = 0; i < 24; i++) {
    const a = ((i + 0.5) * Math.PI) / 12
    face(g, -21.6, 767.2, -20.6, 767.2).box(
      patina,
      0.619 * Math.cos(a),
      y + clockHeight + 0.619 * Math.sin(a),
      0,
      0.063,
      0.17,
      0.233,
      0,
      a
    )
  }
}

function paving(g: Batch, grade: Grade) {
  // Follow each curb independently. The two cross streets tilt east and
  // the south walk widens around the curved corner of the limestone base.
  for (const north of [true, false]) {
    const p = (u: number, t: number): V => {
      const curb = north ? 686.47 + 0.0075 * (u + 19) : 774.47 + 0.0078 * (u + 19)
      const v = curb + (north ? 687.79 - curb : 772.44 - curb) * t
      const [x, z] = avenue(u, v)
      return [x, grade(x, z) + 0.118 + 0.009 * t, z]
    }
    for (let j = 0; j < 39; j++) {
      const a = -19.9 + j * 1.35,
        b = a + 1.343
      g.quad(p(a, 0), p(b, 0), p(b, 0.14), p(a, 0.14), 0x998d7e)
      g.quad(p(a, 0.14), p(b, 0.14), p(b, 1), p(a, 1), j % 3 === 0 ? 0xcabda9 : 0xc6bba8)
    }
  }
  for (let i = 0; i <= 6; i++) {
    const a = -17.1 + i * 0.787
    const p = (u: number, v: number): V => {
      const [x, z] = avenue(u, v)
      return [x, grade(x, z) + 0.093, z]
    }
    g.quad(p(a, 768), p(a + 0.78, 768), p(a + 0.78, 772.5), p(a, 772.5), 0xc4b49d)
  }
}

export function sixthFront(g: Batch, light: Batch, near: boolean, grade: Grade) {
  littlefield(g, near)
  hotel(g, light, near, grade)
  frontage(g, near, grade, false)
  clock(g, grade, near)
  if (near) paving(g, grade)
}
