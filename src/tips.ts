import { radial, type Face } from './frontage'
import type { Batch } from './mesh'
import { windowBand } from './windowGrid'

// All dimensions refer to the local street wall. Curved stone trim has a
// recessed soffit, so the divisions stay visible from Seventh and Eighth.
export function arch(
  f: Face,
  t: number,
  spring: number,
  depth: number,
  rx: number,
  ry: number,
  width: number,
  color: number,
  count = 16
) {
  const point = (i: number, dr: number, d: number) => {
    const angle = (i * Math.PI) / count
    return f.at(t + (rx + dr) * Math.cos(angle), spring + (ry + dr) * Math.sin(angle), d)
  }
  for (let i = 0; i < count; i++) {
    const a = point(i, 0, depth),
      b = point(i + 1, 0, depth)
    f.g.quad(a, point(i, width, depth), point(i + 1, width, depth), b, color)
    f.g.quad(b, point(i + 1, 0, depth - 0.116), point(i, 0, depth - 0.116), a, 0x938678)
  }
}

const ashlar = 0xe6d8c4,
  edge = 0xf9eddb,
  stone = 0xcdbeae,
  shade = 0x897c72
const sash = 0xdfcbb2,
  oak = 0x874321,
  shadow = 0x281d18,
  pane = 0x75828a

function hood(f: Face, t: number, spring: number, r: number) {
  // Ribbed, quarter-ellipsoid fabric over the curved entrance transom.
  const at = (j: number, k: number) => {
    const a = (Math.PI * j) / 12,
      b = (k * Math.PI) / 12
    return f.at(
      t + r * Math.cos(a),
      spring + r * Math.sin(a) * Math.cos(b),
      0.26 + 1.29 * Math.sin(a) * Math.sin(b)
    )
  }
  for (let j = 0; j < 12; j++) {
    for (let k = 0; k < 6; k++)
      f.g.quad(
        at(j, k),
        at(j + 1, k),
        at(j + 1, k + 1),
        at(j, k + 1),
        j % 3 === 0 ? 0x202351 : 0x20265a
      )
    const a = at(j, 6),
      b = at(j + 1, 6)
    f.g.quad(a, b, [b[0], b[1] - 0.103, b[2]], [a[0], a[1] - 0.103, a[2]], 0x111330)
  }
}

function colonnade(f: Face, t: number, y: number, h: number, near: boolean, outer: boolean) {
  const r = outer ? 0.26 : 0.185
  f.box(ashlar, t, y + h / 2, 0.174, 2.3 * r, h, 0.34)
  if (!near) return
  f.g.cyl(edge, ...f.at(t, y + h * 0.46, 0.31), r, h * 0.83, 0, 0, 10)
  for (const [rise, w, d] of [
    [0, 1.55, 0.2],
    [0.22, 1.28, 0.09],
    [h * 0.56, 1.08, 0.072],
    [h - 0.54, 1.22, 0.09],
    [h - 0.4, 1.36, 0.21],
    [h - 0.15, 1.6, 0.146],
  ]) {
    f.box(rise === h - 0.4 ? stone : edge, t, y + rise + d * 0.5, 0.272, r * w * 2, d, r * w * 1.91)
  }
  for (let j = -2; j <= 2; j++) {
    f.g.oval(
      j % 2 ? ashlar : edge,
      ...f.at(t + 0.121 * j, y + h - 0.286, 0.537),
      0.058,
      0.131,
      0.092,
      0,
      0,
      -j * 0.22,
      true
    )
  }
}

export function tips(f: Face, light: Batch, near: boolean) {
  const bay = f.length / 5
  const floors = [0, 5.25, 10.55, 15.82]
  for (let i = 0; i <= 5; i++) {
    const t = i * bay
    for (let k = 0; k < 3; k++)
      colonnade(f, t, floors[k], floors[k + 1] - floors[k] - 0.98, near, i === 0 || i === 5)
    if (near) f.box(stone, t, 15.96, 0.24, 0.23, 0.46, 0.35)
  }
  for (let i = 0; i < 5; i++) {
    const t = bay * (i + 0.5),
      r = bay * 0.38
    for (let k = 0; k < 3; k++) {
      const foot = floors[k],
        spring = foot + 3.18
      f.plate(shadow, t, foot + 1.53, 0.049, 2 * r + 0.17, 3.39)
      radial(f, pane, t, spring, 0.07, r, r, true)
      arch(f, t, spring, 0.26, r, r, 0.161, edge, near ? 18 : 9)
      if (near) arch(f, t, spring, 0.198, r + 0.17, r + 0.17, 0.081, stone)
      if (k === 0) {
        if (near) hood(f, t, spring, r + 0.06)
        else f.box(0x1e2251, t, spring + 0.14, 0.58, 2 * r, 0.39, 1.12)
        for (const s of [-1, 1]) {
          const m = t + s * r * 0.49
          f.plate(oak, m, 1.44, 0.091, r * 0.965, 3.41)
          f.plate(shadow, m, 2.14, 0.118, r * 0.69, 1.44)
          windowBand(f.g, 1, 0, 138 + i)
          if (!near) continue
          f.plate(0x442e24, m, 0.81, 0.129, r * 0.77, 0.96)
          f.plate(0x95502d, m, 0.81, 0.148, r * 0.65, 0.83)
          f.box(0xc58742, m - s * 0.354, 1.2, 0.16, 0.057, 0.38, 0.088)
          f.plate(0x302724, m, 2.19, 0.132, r * 0.59, 1.21, light)
        }
        continue
      }
      f.plate(pane, t, foot + 1.91, 0.087, 2 * r - 0.08, 2.55)
      windowBand(f.g, k === 2 ? 2 : 1, k, 79 + i)
      f.box(edge, t, foot + 0.57, 0.24, r * 2 + 0.21, 0.133, 0.46)
      for (const s of [-1, 1]) {
        f.plate(sash, t + s * r, foot + 1.91, 0.134, 0.124, 2.62)
        if (k === 2) {
          const m = t + s * r * 0.5
          radial(f, pane, m, spring + 0.28, 0.112, r * 0.43, 0.538, true)
          arch(f, m, spring + 0.28, 0.174, r * 0.43, 0.538, 0.089, edge, near ? 10 : 5)
        }
      }
      if (k === 2) f.box(ashlar, t, foot + 2.06, 0.171, 0.146, 2.88, 0.186)
      if (near) {
        for (const y of [2.03, 3.04]) f.plate(sash, t, foot + y, 0.149, 2 * r, 0.067)
        if (k === 2) radial(f, shade, t, spring + 0.697, 0.163, 0.12, 0.12)
        f.box(edge, t, spring + r + 0.072, 0.253, 0.19, 0.32, 0.24)
      }
    }
  }
  for (const y of [5.08, 10.37, 15.76, 16.59, 17.02]) {
    f.box(shade, f.m, y - 0.129, 0.21, f.length + 0.24, 0.081, 0.4)
    f.box(y > 16 ? edge : ashlar, f.m, y, 0.27, f.length + 0.41, 0.184, 0.6)
  }
  if (near) {
    for (let i = 0; i < 39; i++) {
      const t = ((i + 0.5) * f.length) / 39
      radial(f, i % 2 ? stone : edge, t, 16.13, 0.17, 0.135, 0.154)
      f.box(stone, t, 16.79, 0.37, 0.166, 0.27, 0.54)
    }
  }
  radial(f, stone, f.m, 17.1, 0.15, 2.42, 1.64, true)
  arch(f, f.m, 17.1, 0.42, 2.36, 1.57, 0.172, edge, 24)
  for (const t of [0, f.m, f.length]) {
    const h = t === f.m ? 18.83 : 17.1
    f.box(ashlar, t, h + 0.106, 0.05, 0.622, 0.214, 0.63)
    f.g.oval(edge, ...f.at(t, h + 0.427, 0.052), 0.345, 0.29, 0.345, 0, 0, 0, !near)
    f.g.cyl(stone, ...f.at(t, h + 0.71, 0.052), 0.276, 0.096)
    f.g.oval(ashlar, ...f.at(t, h + 0.855, 0.052), 0.152, 0.15, 0.152, 0, 0, 0, true)
  }
}
