import type { Batch } from './mesh'
import type { Point } from './world'
import { wall, type Face } from './frontage'
import { countyPoint as map } from './civicGrade'
import { windowBand } from './windowGrid'
const limestone = 0xe2d8c6,
  ashlar = 0xcdbfa9,
  light = 0xeee6d5,
  shade = 0x9d937f,
  bronze = 0x504437,
  iron = 0x706e68
// Model the cast panels and stone reveals separately from the sashes.
function sash(
  f: Face,
  x: number,
  w: number,
  y: number,
  h: number,
  near: boolean,
  k: number,
  grille = false
) {
  const { box, plate } = f
  plate(0x292b2c, x, y, 0.312, w + 0.204, h + 0.26)
  plate(grille ? 0x263139 : 0x344958, x, y, 0.322, w, h)
  windowBand(f.g, w > 2 ? 3 : 2, k, Math.floor(x * 3))
  if (!near) return
  box(ashlar, x, y - h * 0.5 - 0.065, 0.406, w + 0.31, 0.126, 0.39)
  const n = w > 2 ? 3 : 2
  for (let j = 0; j <= n; j++) plate(0xb7b1a5, x - w * 0.5 + (w * j) / n, y, 0.337, 0.059, h)
  for (let i = -1; i <= 1; i++) plate(0xaaa89f, x, y + (h * i) / 4, 0.338, w, 0.04)
  if (!grille) return
  // Diagonal metal pattern. Quads preserve the fine silhouette at an angle.
  const dx = w / (n * 2),
    dy = h / 4
  for (let a = 0; a < n * 2; a++)
    for (let b = 0; b < 4; b++) {
      const t = x - w * 0.5 + dx * a,
        u = y - h * 0.5 + dy * b
      for (const d of [-1, 1]) {
        const r = u + (d < 0 ? dy : 0)
        f.g.quad(
          f.at(t - 0.012, r, 0.356),
          f.at(t + 0.012, r, 0.356),
          f.at(t + dx + 0.012, r + d * dy, 0.356),
          f.at(t + dx - 0.012, r + d * dy, 0.356),
          0xaaa99f
        )
      }
    }
}
function cast(f: Face, x: number, y: number, w: number, h: number, near: boolean) {
  const { plate, box } = f
  plate(0x494a46, x, y, 0.337, w, h)
  plate(0x81817e, x, y, 0.345, w - 0.146, h - 0.12)
  if (!near) return
  for (const s of [-1, 1]) {
    box(iron, x + s * w * 0.138, y, 0.374, 0.072, h * 0.81, 0.065)
    for (const t of [-1, 1])
      box(iron, x + s * w * 0.25, y + t * h * 0.23, 0.372, 0.046, h * 0.385, 0.058, 0, -s * t * 0.62)
  }
  box(0x65645f, x, y, 0.385, 0.214, h * 0.75, 0.074)
  box(0xaaa89f, x, y + 0.21 * h, 0.427, 0.258, 0.046, 0.035)
}
function disc(f: Face, x: number, y: number, z: number, r: number, tone: number) {
  const p = (j: number) =>
    f.at(x + Math.sin((j * Math.PI) / 12) * r, y + Math.cos((j * Math.PI) / 12) * r, z)
  for (let j = 0; j < 12; j++) f.g.quad(p(j), p(j + 1), p(23 - j), p(24 - j), tone)
}
function courses(f: Face, bottom: number, top: number) {
  f.plate(limestone, f.m, (bottom + top) / 2, 0.285, f.length, top - bottom)
  const u = 3013 + f.length / 1.15,
    v = (top - bottom) / 0.534
  f.g.uv.splice(-8, 8, 3013, 0, u, 0, u, v, 3013, v)
}
function portico(f: Face, near: boolean, lamps: Batch) {
  const x = f.m,
    { box, plate } = f
  box(shade, x, 39.61, 0.52, 4.83, 5.21, 0.725)
  box(light, x, 39.64, 0.86, 4.34, 5.04, 0.358)
  plate(0x252729, x, 39.26, 1.065, 3.06, 4.04)
  for (const sign of [-1, 1]) {
    const a = x + sign * 0.65
    box(bronze, a, 38.92, 1.103, 1.292, 3.22, 0.058)
    plate(0x292d2b, a, 39.05, 1.139, 1.075, 2.47)
    box(ashlar, x + sign * 1.93, 39.6, 1.12, 0.654, 5.12, 0.704)
    box(light, x + sign * 1.71, 39.6, 1.434, 0.143, 4.96, 0.217)
    if (near) {
      for (const h of [38.07, 38.81, 39.55, 40.24]) plate(0x776c56, a, h, 1.173, 1.079, 0.061)
      box(0xbd935d, x + sign * 0.174, 38.51, 1.235, 0.063, 0.75, 0.182)
      const t = x + sign * 2.48
      box(bronze, t, 39.53, 0.724, 0.338, 1.49, 0.368)
      box(0xb8b399, t, 39.72, 0.983, 0.293, 1.059, 0.237)
      plate(0xffd894, t, 39.72, 1.107, 0.205, 1.036, lamps)
      for (const d of [-1, 1]) box(iron, t + d * 0.12, 39.72, 1.12, 0.037, 1.095, 0.057)
      for (const h of [39.16, 40.29]) box(bronze, t, h, 1, 0.358, 0.098, 0.351)
    }
  }
  plate(0x786b50, x, 40.85, 1.125, 2.47, 0.417, lamps)
  for (const j of [-1, 0, 1]) box(bronze, x + j * 0.621, 40.85, 1.148, 0.032, 0.428, 0.05)
  box(light, x, 42.059, 1.352, 5.073, 0.289, 1.118)
  box(ashlar, x, 42.299, 1.307, 4.68, 0.165, 0.832)
  if (!near) return
  // Shallow relief above the lintel, central figure and smaller attendants.
  for (let k = -13; k <= 13; k++) box(shade, x + k * 0.173, 41.796, 1.403, 0.072, 0.185, 0.12)
  for (let k = -3; k <= 3; k++) {
    const h = k === 0 ? 1.53 : 0.775 - 0.068 * Math.abs(k),
      t = x + k * 0.526
    box(ashlar, t, 42.36 + h * 0.42, 1.06, 0.547, h, 0.475)
    f.g.oval(light, ...f.at(t, 42.38 + h * 0.78, 1.319), h * 0.113, h * 0.136, h * 0.109)
    box(limestone, t, 42.36 + h * 0.345, 1.31, h * 0.292, h * 0.53, 0.22)
    for (const s of [-1, 1])
      box(light, t + s * h * 0.167, 42.36 + h * 0.389, 1.39, h * 0.097, h * 0.45, 0.079, 0, s * 0.373)
  }
}
export function sweatt(g: Batch, p: Point[], near: boolean, lamps: Batch) {
  const f = wall(g, p[30], p[31], 0),
    { box, m } = f
  courses(f, 33.83, 54.85)
  box(ashlar, m, 54.95, 0.326, f.length, 0.322, 0.537)
  box(shade, m, 54.297, 0.382, f.length, 0.087, 0.13)
  for (let j = -1; j <= 1; j++) {
    const a = m + j * 3.39
    for (let k = 0; k < 4; k++) {
      if (j === 0 && k === 0) continue
      const y = 39.46 + k * 3.918
      sash(f, a, 2.081, y, k === 0 ? 3.73 : 2.41, near, k, k < 3 || j === 0)
      if (k < 3) cast(f, a, y + (k === 0 ? 2.309 : 1.982), 2.18, k === 0 ? 0.94 : 1.374, near)
    }
    disc(f, a, 53.35, 0.338, 0.477, 0x534f45)
    disc(f, a, 53.35, 0.353, 0.397, 0x827866)
    if (near)
      for (let t = 0; t < 8; t++) box(0x675e52, a, 53.35, 0.368, 0.031, 0.69, 0.024, 0, (t * Math.PI) / 8)
  }
  for (let i = -1.5; i <= 1.5; i++) {
    const a = m + i * 3.39
    box(ashlar, a, 45.646, 0.539, 0.914, 19.54, 0.59)
    box(light, a, 45.78, 0.773, 0.608, 19.713, 0.391)
    if (near)
      for (const side of [-1, 1]) {
        box(shade, a + 0.219 * side, 45.819, 0.974, 0.056, 19.19, 0.059)
        box(limestone, a + 0.157 * side, 45.85, 1, 0.062, 19.29, 0.084)
        box(iron, a + 0.124 * side, 55.117, 1.027, 0.114, 0.575, 0.075)
      }
  }
  for (const s of [-1, 1])
    for (let j = 0; j < 2; j++) {
      const a = m + s * (6.021 + 1.344 * j)
      box(ashlar, a, 52.991, 0.331, 0.14, 0.184, 0.109)
      disc(f, a, 54.642, 0.353, 0.129, shade)
    }
  for (let j = -7; j <= 7; j++) {
    disc(f, m + j * 1.104, 54.647, 0.416, 0.142, shade)
    if (near) disc(f, m + j * 1.104, 54.647, 0.427, 0.098, ashlar)
  }
  box(light, m, 54.362, 0.447, f.length, 0.092, 0.228)
  portico(f, near, lamps)
  for (const i of [28, 32]) {
    const h = wall(g, p[i], p[i + 1], 0)
    courses(h, 33.53, 46.88)
    h.box(ashlar, h.m, 38.082, 0.387, h.length, 0.299, 0.452)
    h.box(light, h.m, 46.886, 0.365, h.length, 0.223, 0.433)
    for (let j = -1; j <= 1; j++) {
      const a = h.m + j * 1.728
      sash(h, a, 1.027, 36.64, 1.77, near, 0, true)
      sash(h, a, 1.081, 39.69, 2.63, near, 1, true)
      cast(h, a, 41.76, 1.178, 1.272, near)
      sash(h, a, 1.079, 43.922, 2.687, near, 2, true)
      h.box(shade, a, 45.518, 0.339, 1.257, 0.231, 0.128)
    }
    if (near)
      for (const side of [-1, 1]) {
        const t = h.m + side * 3.061
        h.box(ashlar, t, 46.284, 0.391, 0.912, 0.849, 0.292)
        h.box(light, t, 46.303, 0.514, 0.718, 0.699, 0.131)
        for (let j = -2; j <= 2; j++) h.box(shade, t + j * 0.107, 46.276, 0.591, 0.043, 0.467, 0.047)
      }
    if (near)
      for (let j = 0; j < 26; j++)
        h.box(light, ((j + 0.5) * h.length) / 26, 38.049, 0.586, 0.163, 0.167, 0.087, 0, 0.7854)
    for (let j = -2; j <= 2; j++) {
      const a = h.m + j * 1.756
      h.box(limestone, a, 47.048, 0.201, 0.358, 1.269, 0.51)
      if (near) {
        h.box(shade, a, 47.129, 0.451, 0.118, 1.03, 0.031)
        h.box(light, a, 47.226, 0.465, 0.071, 0.892, 0.049)
      }
    }
  }
  // The intermediate level steps behind the projecting lower pavilions.
  for (const [a, b] of [
    [-7.28, -3.12],
    [13.46, 17.31],
  ]) {
    const h = wall(g, map(93.74, b), map(93.74, a), 0)
    courses(h, 46.86, 54.84)
    h.box(ashlar, h.m, 54.95, 0.326, h.length, 0.322, 0.537)
    sash(h, h.m, 1.53, 48.039, 1.853, near, 3, true)
    cast(h, h.m, 49.58, 1.59, 1.04, near)
    sash(h, h.m, 1.53, 51.233, 1.991, near, 4, true)
  }
  // The northeast tower returns behind the short projecting pavilion.
  const returnWall = wall(g, map(87.21, -7.28), map(87.21, -12.5), 0)
  courses(returnWall, 46.84, 60.16)
  for (const i of [27, 29, 31, 33]) {
    const h = wall(g, p[i], p[i + 1], 0)
    courses(h, 33.57, 46.88)
    const n = i === 27 || i === 33 ? 3 : 1
    for (let j = 0; j < n; j++) {
      const a = ((j + 0.5) * h.length) / n
      sash(h, a, 1.04, 36.64, 1.79, near, 0)
      sash(h, a, 1.12, 39.69, 2.63, near, 1)
      cast(h, a, 41.76, 1.19, 1.241, near)
      sash(h, a, 1.12, 43.922, 2.687, near, 2)
    }
    h.box(ashlar, h.m, 38.082, 0.381, h.length, 0.299, 0.437)
    h.box(light, h.m, 46.886, 0.363, h.length, 0.225, 0.432)
  }
  for (const i of [26, 34]) {
    const h = wall(g, p[i], p[i + 1], 0)
    const north = i === 34
    courses(h, 32.47, north ? 60.16 : 46.86)
    const count = north ? 3 : 4
    for (let j = 0; j < count; j++) {
      const a = ((j + 0.5) * h.length) / count
      for (let k = 0; k < (north ? 5 : 3); k++) {
        const y = 36.85 + 3.883 * k
        sash(h, a, 1.596, y, 2.701, near, k)
        if (k < (north ? 4 : 2)) cast(h, a, y + 1.937, 1.689, 1.014, near)
      }
      if (north) {
        sash(h, a, 2.764, 57.33, 3.26, near, 6, true)
        h.box(light, a - 1.496, 57.47, 0.48, 0.439, 3.916, 0.456)
      }
    }
    if (north) h.box(light, h.m, 59.557, 0.487, h.length, 0.715, 0.733)
  }
  // The top tread meets the door landing. The lowest tread rests at the sidewalk.
  box(0x9b9383, m, 35.24, 1.68, 6.5, 4.08, 3.437)
  const n = 16,
    run = 6.14 / n,
    rise = 2.24 / n
  for (let j = 0; j < n; j++) {
    const y = 37.29 - rise * (j + 0.5)
    const d = 3.17 + run * (j + 0.5)
    box(0xaa9f8f, m, (y + 34.15) / 2, d, 6.619, y - 34.15, run + 0.003)
    if (near) box(0xc7c1b5, m, y - 0.012, d + 0.023, 6.67, 0.039, run + 0.055)
  }
  // Raised handrail follows the angle of the stair. Leave full-width
  // circulation on the landing and a clear approach on either side.
  const angle = Math.atan2(2.24, 6.14)
  for (const d of [4.42, 5.82, 7.22, 8.62]) {
    const y = 37.29 - ((d - 3.17) * 2.24) / 6.14
    box(0x544f47, m, y + 0.399, d, 0.058, 0.995, 0.061)
  }
  for (const h of [0.445, 0.91])
    box(0x776e5e, m, 37.29 - ((6.52 - 3.17) * 2.24) / 6.14 + h, 6.52, 0.063, 0.069, 4.691, angle)
  for (const sign of [-1, 1]) {
    const a = m + sign * 4.233
    box(ashlar, a, 36.52, 4.974, 1.907, 4.163, 8.787)
    box(light, a, 38.626, 4.974, 1.991, 0.131, 8.873)
    box(bronze, a, 37.081, 9.411, 1.204, 1.465, 0.073)
    box(iron, a, 37.091, 9.462, 1.056, 1.293, 0.035)
    if (near)
      for (let j = 0; j < 13; j++)
        box(0x928b75, a, 37.47 - j * 0.069, 9.486, j % 3 ? 0.829 : 0.66, 0.014, 0.017)
  }
}
