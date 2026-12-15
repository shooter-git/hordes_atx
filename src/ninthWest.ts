import { wall, type Face } from './frontage'
import type { Batch } from './mesh'
import { display } from './shopGlass'
import { windowBand } from './windowGrid'
import type { Building, Point } from './world'

export const ninthWest = '548575'
type Ground = (x: number, z: number) => number
const stone = 0xe2dfd4,
  trim = 0xe9dfc8,
  iron = 0x292f30,
  glass = 0x324149
const lerp = (a: Point, b: Point, t: number): Point => [
  a[0] + t * (b[0] - a[0]),
  a[1] + t * (b[1] - a[1]),
]

// Split the single municipal outline on party walls. Shared cuts end on
// the original edges, including the doglegs along the alley. See ninth-west.md.
function sections(p: Point[]) {
  const a = (i: number) => lerp(p[2], p[3], i / 5)
  const b = lerp(p[26], p[25], 0.358),
    c = lerp(p[26], p[25], 0.68),
    d = lerp(p[22], p[21], 0.32)
  const south = lerp(p[7], p[13], 0.585),
    north = lerp(p[10], p[11], 0.5)
  return [
    [p[0], p[1], p[2], p[26], p[27], p[28]],
    [p[2], a(1), b, p[26]],
    [a(1), a(2), c, b],
    [a(2), a(3), p[25], c],
    [a(3), a(4), d, p[22], p[23], p[24], p[25]],
    [a(4), p[3], p[18], p[19], p[20], p[21], d],
    [p[4], p[5], p[6], p[16], p[17], p[18], p[3]],
    [p[6], lerp(p[6], p[7], 0.49), p[14], p[15], p[16]],
    [lerp(p[6], p[7], 0.49), p[7], south, p[13], p[14]],
    [p[8], p[9], p[10], north, south, p[7]],
    [north, p[11], p[12], p[13], south],
  ]
}
// Mean roof planes and street parapets are separate measurements above lake datum.
const roofs = [44.9, 34.76, 34.56, 34.64, 34.58, 34.59, 34.02, 34.67, 33.95, 30.43, 36.45]
const tops = [48.14, 36.02, 35.99, 35.86, 36.17, 36.16, 37.7, 35.91, 34.47, 31.08]
const finish = [
  stone,
  0xc38560,
  0xa25c43,
  0xb6795a,
  0xb07656,
  0xb77e61,
  0xaa6851,
  0xb79673,
  0xa85741,
  0xebe9de,
  0xb28d6e,
]

function shell(g: Batch, p: Point[], i: number, ground: Ground) {
  const y = roofs[i]
  g.cap(p, y, 0x87847b)
  for (let j = 0; j < p.length; j++) {
    const a = p[j],
      b = p[(j + 1) % p.length],
      f = wall(g, a, b, 0)
    const base = Math.min(ground(...a), ground(...b)) - 1.35
    f.plate(finish[i], f.m, (y + base) / 2, 0, f.length, y - base)
    const brick = i !== 0 && i !== 9
    masonry(g, brick, f.length / (brick ? 0.227 : 0.94), base, y)
  }
}

// UVs for the existing cut-stone and brick finishes. Keep vertical courses
// continuous as the wall steps over the concealed roof edge.
function masonry(g: Batch, brick: boolean, cols: number, base: number, top: number, offset = 0) {
  const u = (brick ? 1000 : 3000) + offset
  const height = brick ? 0.084 : 1.21
  const low = (base - 48.14) / height,
    high = (top - 48.14) / height
  g.uv.splice(-8, 8, u, low, u + cols, low, u + cols, high, u, high)
}

function office(f: Face, span: number, near: boolean, side: boolean) {
  const start = side ? f.length - span : 0,
    pitch = span / 4
  const edge = 0xe8e6df
  // The screen wraps the corner. The blank stone return to its west
  // follows the lower parapet beyond the end of the curtain wall.
  f.box(stone, start + span / 2, 46.46, -0.23, span, 3.36, 0.49)
  f.box(stone, start + span / 2, 48.07, 0.026, span, 0.14, 0.46)
  if (side) f.box(stone, start / 2, 45.23, -0.22, start, 0.94, 0.44)
  if (near) {
    f.plate(stone, start + span / 2, 46.8, 0.051, span, 2.4)
    masonry(f.g, false, span / 0.94, 45.6, 48)
    f.plate(0xaaa598, start + span / 2, 47.94, 0.11, span, 0.089)
    // Piers project from the glazing. Separate stone returns give a dark
    // jamb and a bright arris even along Congress at a grazing angle.
    for (let k = 0; k <= 4; k++) {
      const axis = start + k * pitch
      const l = Math.max(start, axis - 0.41),
        r = Math.min(f.length, axis + 0.41)
      const depth = 0.225,
        low = 24,
        high = 45.58
      f.plate(stone, (l + r) / 2, (low + high) / 2, depth, r - l, high - low)
      masonry(f.g, false, 0.32, low, high, 0.091)
      for (const [x, s] of [
        [l, 1],
        [r, -1],
      ]) {
        f.g.quad(
          f.at(x, low, 0.03),
          f.at(x, low, depth),
          f.at(x, high, depth),
          f.at(x, high, 0.03),
          0xaba79e,
          1,
          1,
          0.67
        )
        f.plate(edge, x + s * 0.019, (low + high) / 2, depth + 0.008, 0.036, high - low)
      }
    }
  }
  for (let j = 0; j < 4; j++) {
    const x = start + (j + 0.5) * pitch,
      w = pitch - 0.82
    for (let r = 0; r < 5; r++) {
      const top = 30.05 + r * 3.88,
        base = r === 0 ? 24.1 : top - 3.85
      f.plate(r ? 0x355362 : 0x374d47, x, (base + top) / 2, 0.062, w, top - base)
      windowBand(f.g, 3, r, 88 + (side ? 20 : 0) + j * 3)
      if (near) {
        const l = x - w * 0.5,
          h = x + w * 0.5
        f.g.quad(
          f.at(l, top - 1.26, 0.1),
          f.at(h, top - 1.26, 0.1),
          f.at(h, top, 0.1),
          f.at(l, top, 0.1),
          r ? 0x708b99 : 0xd2d1c6,
          1,
          1,
          r ? 0.56 : 0.84
        )
        f.plate(0x273d44, x, top - 1.35, 0.114, w, 0.145)
        for (const dy of [0, -1.26]) f.plate(edge, x, top + dy, 0.141, w, 0.084)
      }
    }
    if (!near) continue
    for (const dx of [-1, 1]) f.plate(edge, x + (dx * w) / 6, 34.84, 0.159, 0.081, 21.46)
    // The lower sash has its own high transom below the metal spandrel.
    f.plate(edge, x, 27.86, 0.173, w, 0.083)
    if (j === 0 && side) {
      f.box(0xc7c6bc, x, 28.71, 0.73, w + 0.39, 0.45, 1.56)
      f.plate(iron, x, 26.36, 0.18, 2.04, 3.41)
      for (const sign of [-1, 1]) {
        f.plate(glass, x + sign * 0.495, 26.35, 0.195, 0.925, 3.24)
        f.plate(0xb69f7d, x + sign * 0.13, 26.02, 0.213, 0.052, 0.8)
      }
      for (const k of [-1, 0, 1])
        f.g.quad(
          f.at(x + k * 1.65 - 0.06, 28.47, 0.42),
          f.at(x + k * 1.65 + 0.06, 28.47, 0.42),
          f.at(x + k * 1.65 + 0.06, 28.47, 1.28),
          f.at(x + k * 1.65 - 0.06, 28.47, 1.28),
          0xffedc1
        )
    }
  }
}

function historic(f: Face, i: number, y: number, near: boolean) {
  const top = tops[i],
    w = f.length,
    t = f.m
  const north = i === 9
  const head = north ? top - 0.63 : 29.84
  const cornice = i === 8 ? 0xf1ead8 : trim
  f.box(finish[i], t, (top + roofs[i]) / 2 - 0.08, -0.155, w, top - roofs[i] + 0.25, 0.33)
  // Carry the same masonry across the taller street parapet rather than
  // covering the top of every brick facade with a blank strip of plaster.
  const low = Math.min(roofs[i], top - 1.5) - 0.083
  f.plate(finish[i], t, (low + top) * 0.5, 0.022, w, top - low)
  masonry(f.g, !north, w / (north ? 0.94 : 0.227), low, top)
  f.box(cornice, t, top - 0.105, 0.1, w, 0.21, 0.51)
  f.plate(north ? 0x252e29 : iron, t, (head + y) / 2 - 0.21, 0.033, w - 0.28, head - y + 0.42)
  if (!north) {
    const sill = 30.14,
      height = top - sill - 1.41
    f.box(cornice, t, sill - 0.13, 0.083, w, 0.21, 0.38)
    f.plate(0x704e3d, t, top - 0.49, 0.035, w, 0.13)
    for (let j = 0; j < 3; j++) {
      const center = t + (j - 1) * w * 0.285
      f.plate(iron, center, sill + height * 0.5, 0.048, 1.21, height)
      f.plate(glass, center, sill + height * 0.5, 0.074, 1.055, height - 0.12)
      windowBand(f.g, 1, 1, 172 + 3 * i + j)
      if (!near) continue
      f.plate(cornice, center, sill + height * 0.53, 0.091, 1.06, 0.074)
      f.plate(cornice, center, sill + height * 0.5, 0.09, 0.047, height)
      // The pediment covers the top, the brickwork the back. Keep the
      // underside and the two returns that catch light at street level.
      const underside = sill + height - 0.03
      const l = center - 0.7,
        r = center + 0.7
      f.plate(cornice, center, underside + 0.11, 0.241, 1.4, 0.22)
      f.g.quad(
        f.at(l, underside, 0.025),
        f.at(r, underside, 0.025),
        f.at(r, underside, 0.241),
        f.at(l, underside, 0.241),
        cornice
      )
      for (const side of [l, r])
        f.g.quad(
          f.at(side, underside, 0.025),
          f.at(side, underside, 0.241),
          f.at(side, underside + 0.22, 0.241),
          f.at(side, underside + 0.22, 0.025),
          cornice
        )
      const gable = sill + height + 0.19
      f.g.quad(
        f.at(center - 0.75, gable, 0.241),
        f.at(center + 0.75, gable, 0.241),
        f.at(center + 0.04, gable + 0.27, 0.175),
        f.at(center - 0.04, gable + 0.27, 0.175),
        cornice
      )
      for (const sign of [-1, 1])
        f.plate(cornice, center + sign * 0.582, sill + height / 2, 0.099, 0.095, height)
    }
    if (near) {
      for (let k = 0; k < 12; k++) f.plate(cornice, ((k + 0.5) * w) / 12, top - 0.353, 0.122, 0.165, 0.32)
      for (const sign of [-1, 1])
        f.box(cornice, t + sign * (t - 0.18), top - 0.42, 0.137, 0.258, 1.04, 0.39)
      f.plate(cornice, t, top - 0.545, 0.076, w, 0.075)
      if (i === 8)
        f.g.quad(
          f.at(t - 0.95, top - 0.04, 0.182),
          f.at(t + 0.95, top - 0.04, 0.182),
          f.at(t + 0.06, top + 0.44, 0.182),
          f.at(t - 0.06, top + 0.44, 0.182),
          cornice
        )
    }
  }
  if (!near) return
  const width = w - 0.85
  const frame = [
    iron,
    0x563b30,
    0x423c33,
    0x73503b,
    0x314346,
    0x503c31,
    0x342f2c,
    0x204237,
    0xa04c34,
    0x285449,
  ][i]
  const h = head - y
  f.box(frame, t, head - 0.26, 0.129, width + 0.14, 0.39, 0.31)
  f.plate(frame, t, y + h * 0.68, 0.143, width, 0.14)
  f.plate(frame, t, y + 0.21, 0.147, width, 0.28)
  const lights = [0, 5, 4, 5, 4, 4, 5, 4, 5, 4][i]
  for (let j = 0; j <= lights; j++)
    f.plate(
      frame,
      t + (j / lights - 0.5) * width,
      y + h * 0.49,
      0.148,
      j === 0 || j === lights ? 0.16 : 0.078,
      h - 0.23
    )
  if (i === 8) {
    // Shallow, asymmetric double-leaf shopfront and its divided transom.
    f.box(iron, t, head - 0.71, 0.505, width, 0.104, 1.11)
    for (const sign of [-1, 1]) f.plate(frame, t + sign * 0.73, y + 1.43, 0.169, 0.12, 2.84)
    for (let k = 1; k < 4; k++) f.plate(0xb39171, t, y + h * 0.68 + k * 0.25, 0.168, width, 0.032)
  }
  if (i === 7 || north) {
    const l = t - width / 2,
      r = t + width / 2
    f.g.quad(
      f.at(l, head - 0.97, 1.18),
      f.at(r, head - 0.97, 1.18),
      f.at(r, head - 0.29, 0.163),
      f.at(l, head - 0.29, 0.163),
      frame
    )
    f.plate(frame, t, head - 1.061, 1.18, width, 0.188)
  }
}

export function ninthExterior(b: Building, g: Batch, ground: Ground, near: boolean) {
  const p = sections(b.p)
  for (let i = 0; i < p.length; i++) {
    const q = p[i]
    shell(g, q, i, ground)
    if (i === 10) continue
    const f = wall(g, q[0], q[1], 0)
    if (i === 0) {
      office(f, f.length, near, false)
      office(wall(g, b.p[28], b.p[0], 0), 23.4, near, true)
      f.box(0xa79f90, 9.54, 46.99, -32.7, 7.66, 4.24, 20.63)
      f.box(0xc6c2b8, 18.33, 46.29, -9.38, 3.49, 2.85, 5.34)
      if (near) f.box(0x77786e, 9.54, 49.08, -32.7, 7.78, 0.124, 20.8)
    } else {
      historic(f, i, ground(...lerp(q[0], q[1], 0.5)), near)
      if (i === 6) f.box(0xb69b81, f.m, 35.65, -6.93, f.length - 0.12, 3.52, 13.6)
      if (i === 8) f.box(0x8f8780, 2.18, 35.45, -8.62, 4.28, 3.1, 9.21)
    }
  }
}

export function ninthDisplays(b: Building, g: Batch, ground: Ground) {
  for (const [i, q] of sections(b.p).entries()) {
    if (i === 0 || i === 10) continue
    const f = wall(g, q[0], q[1], 0),
      y = ground(...lerp(q[0], q[1], 0.5))
    const h = (i === 9 ? tops[i] - 0.63 : 29.84) - y - 0.91
    f.plate(glass, f.m, y + 0.35 + h / 2, 0.068, f.length - 0.85, h)
    display(g, [0, 3, 2, 1, 0, 4, 3, 5, 3, 2][i], f.length - 0.85, i * 11)
  }
}

export function ninthPlates(b: Building): [Point[], number | null, number][] {
  const p = sections(b.p)
  const out: [Point[], number | null, number][] = p.map((q, i) => [q, null, roofs[i]])
  const add = (i: number, start: number, end: number, offset: number, depth: number, top: number) => {
    const [a, b] = p[i],
      x = b[0] - a[0],
      z = b[1] - a[1],
      k = Math.hypot(x, z)
    const at = (t: number, d: number): Point => [a[0] + (t * x + d * z) / k, a[1] + (t * z - d * x) / k]
    out.push([[at(start, offset), at(end, offset), at(end, depth), at(start, depth)], roofs[i], top])
  }
  add(0, 5.71, 13.37, 22.385, 43.015, 49.11)
  add(0, 16.585, 20.075, 6.71, 12.05, 47.715)
  add(0, 0, 21.83, 0, 0.46, 48.14)
  add(0, 0, 0.46, 0.46, 23.4, 48.14)
  add(6, 0.06, 7.51, 0.13, 13.73, 37.41)
  add(8, 0.04, 4.32, 4.015, 13.225, 37)
  return out
}
