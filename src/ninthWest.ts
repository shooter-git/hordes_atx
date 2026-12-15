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
    const u = brick ? 1000 : 3000,
      w = f.length / (brick ? 0.227 : 0.94),
      h = (y - base) / (brick ? 0.084 : 1.21)
    g.uv.splice(-8, 8, u, -h, u + w, -h, u + w, 0, u, 0)
  }
}

function office(f: Face, span: number, near: boolean, side: boolean) {
  const start = side ? f.length - span : 0,
    pitch = span / 4
  // The screen wraps the corner. The blank stone return to its west
  // follows the lower parapet beyond the end of the curtain wall.
  f.box(stone, start + span / 2, 46.46, -0.23, span, 3.36, 0.49)
  f.box(stone, start + span / 2, 48.07, 0.026, span, 0.14, 0.46)
  if (side) f.box(stone, start / 2, 45.23, -0.22, start, 0.94, 0.44)
  for (let j = 0; j < 4; j++) {
    const x = start + (j + 0.5) * pitch,
      w = pitch - 0.82
    for (let r = 0; r < 5; r++) {
      const top = 30.05 + r * 3.88,
        base = r === 0 ? 24.1 : top - 3.85
      f.plate(glass, x, (base + top) / 2, 0.062, w, top - base)
      windowBand(f.g, 3, r, 88 + (side ? 20 : 0) + j * 3)
      if (near) f.plate(r ? 0x81919a : 0xc2bfaf, x, top - 0.66, 0.079, w, 1.26)
    }
    if (!near) continue
    for (const dx of [-1, 1]) f.plate(stone, x + (dx * w) / 6, 35.03, 0.097, 0.069, 21.94)
    for (let r = 0; r < 5; r++)
      for (const dy of [0, -1.26]) f.plate(stone, x, 30.05 + 3.88 * r + dy, 0.093, w, 0.077)
    if (j === 0 && side) {
      f.box(0xc7c6bc, x, 28.71, 0.73, w + 0.39, 0.45, 1.56)
      f.plate(iron, x, 26.36, 0.11, 2.04, 3.41)
      for (const sign of [-1, 1]) f.plate(glass, x + sign * 0.495, 26.35, 0.117, 0.925, 3.24)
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
      f.box(cornice, center, sill + height + 0.08, 0.081, 1.4, 0.22, 0.32)
      const gable = sill + height + 0.19
      f.g.quad(
        f.at(center - 0.75, gable, 0.175),
        f.at(center + 0.75, gable, 0.175),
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
  const frame = i === 8 ? 0xa04c34 : i === 7 ? 0x204237 : north ? 0x285449 : 0x624739
  const h = head - y
  f.box(frame, t, head - 0.26, 0.129, width + 0.14, 0.39, 0.31)
  f.plate(frame, t, y + h * 0.68, 0.143, width, 0.14)
  f.plate(frame, t, y + 0.21, 0.147, width, 0.28)
  for (let j = 0; j <= 5; j++)
    f.plate(
      frame,
      t + (j / 5 - 0.5) * width,
      y + h * 0.49,
      0.148,
      j === 0 || j === 5 ? 0.16 : 0.078,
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
    f.plate(glass, f.m, y + 0.35 + h / 2, 0.093, f.length - 0.85, h)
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
