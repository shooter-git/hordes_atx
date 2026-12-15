import type { Batch, V } from './mesh'
import { datum } from './capitolPlan'
const rose = 0xc4917a,
  polished = 0xdba78f,
  light = 0xe6bda1,
  cut = 0x825846,
  shade = 0x503c31,
  metal = 0x443e35
// Positive depth projects out from the face. The arched void is
// bounded by actual stone voussoirs and returns to the shadowed doors.
export function portico(g: Batch, near: boolean) {
  const x = 0.12,
    z = 38.8
  const pos = (u: number, y: number, d: number): V => [x + u, y - datum, z + d]
  const box = (c: number, u: number, y: number, d: number, w: number, h: number, r: number, roll = 0) =>
    g.box(c, ...pos(u, y, d), w, h, r, 0, 0, roll)
  const spring = 53.76,
    inner = 4.84,
    outer = 6.38
  const arc = (a: number, r: number, d: number) => pos(r * Math.cos(a), spring + r * Math.sin(a), d)
  const arch = (n: number, r: number, R: number, d: number, deep: number, c: number) => {
    for (let i = 0; i < n; i++) {
      const a = (i * Math.PI) / n + 0.00078,
        b = ((i + 1) * Math.PI) / n - 0.00078
      g.quad(arc(a, r, d), arc(a, R, d), arc(b, R, d), arc(b, r, d), i % 3 ? c : rose, 1, 1, 0.83)
      g.quad(arc(a, r, d), arc(b, r, d), arc(b, r, deep), arc(a, r, deep), cut)
      g.quad(arc(a, R, d), arc(b, R, d), arc(b, R, deep), arc(a, R, deep), polished)
      g.quad(arc(a, r, d), arc(a, R, d), arc(a, R, deep), arc(a, r, deep), shade)
      g.quad(arc(b, r, d), arc(b, R, d), arc(b, R, deep), arc(b, r, deep), shade)
    }
  }
  box(shade, 0, 48.48, -2.44, 10.28, 22.64, 0.52)
  box(0x1c2425, 0, 48.48, -2.121, 9.92, 21.77, 0.18)
  box(cut, 0, 38.112, -1.114, 10.2, 0.524, 4.18)
  if (near)
    for (let i = -3; i <= 3; i++) {
      box(0x3c4542, i * 1.35, 50.53, -2.006, 1.276, 6.02, 0.123)
      for (let j = 0; j < 4; j++) box(0x836654, i * 1.35, 48.26 + j * 1.49, -1.875, 1.31, 0.091, 0.123)
    }
  // Radial fanlight over glazed oak panels and three transoms.
  if (near)
    for (let i = 0; i <= 16; i++) {
      const a = (i * Math.PI) / 16
      box(0x83694b, 2.41 * Math.cos(a), spring + 2.41 * Math.sin(a), -1.927, 4.85, 0.073, 0.097, a)
    }
  if (near) for (const r of [1.83, 3.83, 4.67]) arch(32, r, r + 0.091, -1.868, -2.034, metal)
  for (let i = -2; i <= 2; i++) {
    const u = i * 1.778
    box(0x69422c, u, 42.79, -1.918, 1.771, 8.68, 0.299)
    for (const [y, h] of [
      [39.02, 0.91],
      [40.32, 1.29],
      [42.94, 3.45],
      [45.9, 1.94],
    ]) {
      box(0x9f7451, u, y, -1.742, 1.56, h, 0.106)
      box(y > 41 ? 0x25302e : 0x633b2a, u, y, -1.682, 1.354, h - 0.243, 0.081)
      if (y > 41) box(metal, u, y, -1.616, 0.058, h - 0.232, 0.072)
    }
    box(light, u + 0.562, 40.61, -1.57, 0.071, 0.794, 0.124)
  }
  for (const h of [41.11, 44.84, spring]) box(0x987353, 0, h, -1.57, 9.89, 0.222, 0.297)
  for (const sign of [-1, 1]) {
    box(rose, sign * 8.03, 48, -0.56, 6.38, 23.7, 2.24)
    box(cut, sign * (inner + 0.061), 45.72, -0.76, 0.261, 15.99, 2.87)
    if (near)
      for (let j = 0; j < 22; j++) {
        const y = 37.82 + j * 0.747
        box(j % 3 === 1 ? polished : rose, sign * 7.1, y, 0.48, 4.51, 0.709, 0.55)
        box(j % 2 ? polished : rose, sign * 5.214, y, 0.778, 0.849, 0.701, 0.269)
      }
    for (const side of [6.77, 9.1]) {
      const u = side * sign
      box(rose, u, 39.81, 0.922, 1.845, 6.21, 1.43)
      box(light, u, 42.84, 1.057, 2.03, 0.45, 1.81)
      g.cyl(polished, ...pos(u, 50.94, 1.177), 0.698, 15.94, 0, 0, 18)
      if (near)
        for (const [h, r, d] of [
          [43.28, 0.917, 0.43],
          [43.74, 0.79, 0.22],
          [58.14, 0.816, 0.24],
          [58.55, 0.924, 0.49],
          [59.03, 1.12, 0.38],
        ])
          g.cyl(light, ...pos(u, h, 1.177), r, d, 0, 0, 16)
      if (near)
        for (let i = -2; i <= 2; i++)
          box(polished, u + i * 0.362, 58.75, 1.921, 0.223, 0.567, 0.25, i * 0.14)
      box(rose, u, 62.31, 0.949, 1.62, 5.96, 1.264)
    }
  }
  // Fill only outside the semicircle. The horizontal stone band is
  // above the crown leaving a real recess below.
  for (let i = 0; i < 36; i++) {
    const a = (i * Math.PI) / 36,
      b = ((i + 1) * Math.PI) / 36
    g.quad(
      arc(a, outer - 0.15, 0.172),
      arc(b, outer - 0.15, 0.172),
      pos(Math.cos(b) * (outer - 0.15), spring + 6.69, 0.172),
      pos(Math.cos(a) * (outer - 0.15), spring + 6.69, 0.172),
      rose
    )
  }
  arch(27, inner, outer, 0.871, -1.876, polished)
  arch(37, outer - 0.03, outer + 0.223, 0.971, 0.082, light)
  box(light, 0, spring + 6.08, 0.928, 1.011, 1.74, 0.49)
  box(rose, 0, 64.82, -0.46, 20.37, 11.35, 2.11)
  for (const [h, w, r, d, c] of [
    [spring + 6.73, 12.47, 0.26, 1.46, light],
    [59.48, 20.54, 0.77, 3.51, polished],
    [60.04, 21, 0.42, 3.74, light],
    [64.44, 21.21, 0.47, 3.93, cut],
    [64.87, 21.59, 0.49, 4.06, polished],
    [68.84, 21.82, 0.42, 3.89, cut],
    [69.37, 22.11, 0.57, 4.034, light],
    [70.05, 22.4, 0.58, 4.19, polished],
  ]) {
    box(c, 0, h, -0.023, w, r, d)
  }
  for (let j = -4; j <= 4; j++) {
    const u = j * 2.071
    box(shade, u, 62.28, 0.641, 1.304, 2.94, 0.367)
    box(metal, u, 62.24, 0.883, 1.016, 2.497, 0.138)
    box(polished, u, 62.18, 0.991, 1.102, 0.12, 0.136)
    box(polished, u, 62.18, 0.994, 0.113, 2.48, 0.126)
  }
  if (near) for (let j = -16; j <= 16; j++) box(light, j * 0.654, 68.53, 1.49, 0.319, 0.482, 0.71)
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 6; j++) box(rose, sign * (0.872 + j * 1.68), 66.84, 0.662, 1.652, 3.43, 0.49)
    g.quad(
      pos(0, 70.21, 1.41),
      pos(sign * 10.79, 70.21, 1.41),
      pos(sign * 10.79, 70.49, 1.41),
      pos(0, 74.82, 1.41),
      rose
    )
    for (const [h, r, c] of [
      [72.24, 0.19, cut],
      [72.46, 0.24, light],
      [72.69, 0.29, polished],
    ])
      box(c, sign * 5.39, h, -0.862, 11.74, r, 6.23, -sign * 0.379)
  }
  g.cyl(cut, ...pos(0, 72.124, 1.543), 1.35, 0.383, Math.PI / 2, 0, 40)
  g.cyl(light, ...pos(0, 72.124, 1.775), 1.176, 0.169, Math.PI / 2, 0, 40)
  g.cyl(rose, ...pos(0, 72.124, 1.874), 0.838, 0.146, Math.PI / 2, 0, 32)
  for (let i = 0; i < 5; i++)
    box(
      light,
      0.31 * Math.sin((i * 2 * Math.PI) / 5),
      72.124 + 0.31 * Math.cos((i * 2 * Math.PI) / 5),
      1.98,
      0.16,
      0.729,
      0.16,
      (-i * 2 * Math.PI) / 5
    )
  for (const s of [-1, 1]) {
    for (let k = 0; k < 5; k++) {
      const h = 37.45 + 0.307 * k
      box(rose, s * 5.28, (h + 36) / 2, 7.37 - 1.57 * k, 0.72, h - 36, 1.62)
      box(polished, s * 5.28, h, 7.37 - 1.57 * k, 0.852, 0.155, 1.61)
    }
  }
  for (let i = 0; i < 10; i++)
    box(i % 2 ? 0xb5a39a : 0xc1b5a5, 0, 36.63 + 0.16 * i, 7.91 - 0.733 * i, 10.26, 0.32, 0.814)
}
