import { avenue as a, inAvenue } from './avenuePlan'
import type { Building, Point } from './world'
import type { Batch, V } from './mesh'
import { wall, type Face } from './frontage'
import {
  allan,
  bungalow,
  carriage,
  kleberg,
  laneRoof,
  office505,
  courtTrees,
  allanPorch,
  klebergPorch,
  bungalowPorch,
  antonioWestPlates,
} from './antonioWestPlan'
import { probeWindows } from './windowGrid'
import {
  face,
  mechanical,
  windows,
  pier,
  shelf,
  stone,
  level,
  iron,
  slate,
  silver,
  cream,
  pearl,
  sand,
  steel,
  glass,
  type Ground,
  type Plates,
  type Pass,
} from './lavacaDetails'

const chalk = 0xf6f4e9,
  ecru = 0xe7dfce,
  putty = 0xb9ad97,
  ash = 0x656267,
  timber = 0x654337,
  walnut = 0x453630
function triangle(g: Batch, c: number, A: V, B: V, C: V) {
  const k = g.pos.length / 3
  for (const p of [A, B, C]) g.vertex(...p, c)
  g.idx.push(k, k + 1, k + 2)
}
function mid(A: V, B: V, t: number): V {
  return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]
}
function hip(
  o: Pass,
  p: Point[],
  low: number,
  peak: number,
  setback: number,
  color: number,
  ends = ecru
) {
  const { g, near } = o
  const [A, B, C, D] = p.map(([x, z]): V => [x, low, z])
  const west = mid(A, B, 0.5),
    east = mid(C, D, 0.5)
  const l = mid(west, east, setback),
    r = mid(east, west, setback)
  l[1] = r[1] = peak
  triangle(g, setback ? color : ends, A, B, l)
  triangle(g, setback ? color : ends, C, D, r)
  for (const [a, b, c, d] of [
    [B, C, l, r],
    [D, A, r, l],
  ]) {
    const n = near ? Math.max(1, Math.round((peak - low) / 0.291)) : 1
    for (let j = 0; j < n; j++) {
      const t = j / n,
        T = (j + 1) / n
      g.quad(mid(a, c, t), mid(b, d, t), mid(b, d, T), mid(a, c, T), color, 1, 1, 0.875)
    }
  }
}
function siding(f: Face, c: number, y: number, Y: number, near: boolean) {
  f.plate(c, f.m, (y + Y) / 2, 0, f.length, Y - y)
  if (near && f.length > 2) {
    const n = Math.ceil((Y - y) / 0.204)
    for (let j = 1; j < n; j++) f.plate(putty, f.m, y + ((Y - y) * j) / n, 0.009, f.length, 0.018)
  }
}
function sash(f: Face, x: number, w: number, y: number, h: number, near: boolean, d = 0.071, cols = 2) {
  f.plate(chalk, x, y + h / 2, d, w + 0.174, h + 0.197)
  windows(f, glass, x, w, y, y + h, d + 0.017, cols, 2, Math.round(x * 9 + y * 13))
  if (!near) return
  f.plate(chalk, x, y + h * 0.516, d + 0.053, w, 0.061)
  for (let i = 1; i < cols; i++) f.plate(chalk, x + w * (i / cols - 0.5), y + h / 2, d + 0.05, 0.04, h)
  f.box(pearl, x, y - 0.094, d + 0.024, w + 0.245, 0.094, 0.177)
}
function entry(f: Face, x: number, y: number, w: number, d: number, near: boolean) {
  f.plate(chalk, x, y + 1.259, d, w + 0.231, 2.675)
  for (const s of [-1, 1]) {
    const t = x + s * w * 0.25
    f.plate(timber, t, y + 1.096, d + 0.013, w * 0.46, 2.24)
    windows(f, glass, t, w * 0.32, y + 0.875, y + 2.063, d + 0.038, 1, 1, 45 + s)
    if (near) {
      f.plate(walnut, t, y + 0.447, d + 0.043, w * 0.312, 0.575)
      f.box(putty, x + s * 0.085, y + 1.039, d + 0.088, 0.039, 0.213, 0.074)
    }
  }
  windows(f, glass, x, w, y + 2.304, y + 2.505, d + 0.056, 3)
}
function stairs(
  f: Face,
  { centre, width, depth, y, door, stair, run, n, rise }: typeof allanPorch,
  c: number
) {
  f.box(c, centre, y - 0.914, depth / 2, width, 1.828, depth)
  for (let j = 0; j < n; j++) {
    const h = y - rise * (j + 1)
    const d = depth + (run * (j + 0.5)) / n
    f.box(putty, door, h - 0.612, d, stair, 1.224, run / n)
    for (const s of [-1, 1]) {
      const t = door + s * (stair / 2 + 0.071)
      f.box(c, t, h - 0.443, d, 0.142, 1.154, run / n)
      f.plate(cream, t, h + 0.107, d + run / (2 * n) + 0.002, 0.142, 0.054)
    }
  }
  for (const s of [-1, 1]) {
    const outside = centre + s * (width / 2 - 0.071),
      inside = door + (s * stair) / 2
    const w = Math.abs(outside - inside) - 0.071
    f.box(cream, outside, y + 0.047, depth / 2, 0.142, 0.094, depth)
    f.box(cream, inside + (s * w) / 2, y + 0.047, depth - 0.071, w, 0.094, 0.142)
  }
}
function gable(f: Face, x: number, y: number, w: number, rise: number, d: number, color: number) {
  const A = f.at(x - w / 2, y, d),
    B = f.at(x + w / 2, y, d),
    C = f.at(x, y + rise, d)
  triangle(f.g, color, A, B, C)
  for (const s of [-1, 1]) {
    const t = x + (s * w) / 2
    f.g.quad(f.at(t, y, d), C, f.at(x, y + rise, -0.532), f.at(t, y, -0.532), ash)
    f.g.quad(
      f.at(t, y, d + 0.013),
      f.at(x, y + rise, d + 0.013),
      f.at(x, y + rise - 0.135, d + 0.013),
      f.at(t, y - 0.135, d + 0.013),
      chalk
    )
  }
}
function numbers(g: Batch, ground: Ground) {
  const f = wall(g, a(-546.02, 123.52), a(-546.02, 121.08), 0)
  const y = level(f, f.m, ground)
  f.box(0xebe9df, f.m, y + 0.665, 0, 2.44, 1.788, 0.272)
  for (const s of [-1, 1]) {
    const x = f.m + s * 0.72
    for (const b of [0.505, 0.822, 1.139]) f.plate(iron, x, y + b, 0.149, 0.644, 0.13)
    for (const t of [-1, 1]) f.plate(iron, x + 0.25 * t, y + 0.822 - 0.156 * t, 0.149, 0.146, 0.348)
  }
  for (let j = 0; j < 18; j++) {
    const pt = (k: number, r: number) =>
      f.at(
        f.m + 0.314 * r * Math.cos((k * Math.PI) / 9),
        y + 0.822 + 0.395 * r * Math.sin((k * Math.PI) / 9),
        0.149
      )
    g.quad(pt(j, 0.552), pt(j, 1), pt(j + 1, 1), pt(j + 1, 0.552), iron)
  }
}
function offices(o: Pass, P: Plates) {
  const { g, near, ground, light } = o
  const brick = 0x996c5d
  const [main, , top] = P[0],
    [wing, , low] = P[1]
  g.cap(main, top, slate)
  g.cap(wing, low, steel)
  for (const p of P.slice(2)) mechanical(o, p, steel)
  for (let i = 0; i < main.length; i++) {
    const f = face(g, main, i)
    stone(f, brick, i === 2 ? low : 24.23, 38.03, true)
    shelf(f, 0x8e6559, f.m, f.length, 37.974, 0.139, 0.109)
    if (f.length < 4 || i === 2) continue
    const entry = i === 3
    const cols = entry ? 4 : Math.max(3, Math.round(f.length / 2.923)),
      pitch = (f.length - 0.916) / cols
    for (let j = 0; j < cols; j++) {
      const x = 0.458 + pitch * (j + 0.5),
        width = pitch - (entry ? 0.082 : 0.396)
      for (let r = 0; r < 3; r++) {
        const start = r ? 29.365 + 3.997 * (r - 1) : 26.14,
          end = r ? 32.497 + 4.028 * (r - 1) : 28.712
        if (start < 26.2 && level(f, x, ground) > 28.24) continue
        const y = entry && !r ? level(f, x, ground) - 0.26 : start
        if (y >= end) continue
        f.plate(0x322526, x, (y + end) / 2, 0.04, width + 0.063, end - y + 0.143)
        windows(f, 0x343b40, x, width - 0.062, y, end, 0.066, 2, 1, r * 54 + j)
        if (near) f.plate(iron, x, (y + end) / 2, 0.092, 0.068, end - y)
      }
      if (!entry) {
        pier(f, brick, x + pitch / 2, 0.344, 24.33, 37.921, 0.44)
        if (near) f.plate(0xb38270, x + pitch / 2 - 0.13, 31.43, 0.456, 0.038, 12.966)
      }
    }
    if (entry) {
      const x = 2.879,
        y = level(f, x, ground)
      windows(f, glass, x, 2.578, y - 0.15, y + 2.547, 0.118, 2)
      f.plate(silver, x, y + 1.087, 0.191, 2.578, 0.066)
      f.plate(iron, x, y + 1.225, 0.187, 0.072, 2.646)
      shelf(f, iron, f.m, f.length, 32.976, 0.202, 2.388)
      shelf(f, pearl, f.m, f.length, 36.61, 0.31, 4.143)
      for (let j = 0; j < 12; j++) f.plate(steel, f.m + (j - 5.5) * 0.628, 33.694, 2.331, 0.041, 1.109)
      f.plate(steel, f.m, 34.238, 2.331, 7.059, 0.058)
      if (near && light) f.plate(0xffe8c0, x, 32.886, 0.154, 1.308, 0.087, light)
    } else {
      for (const y of [28.849, 32.725, 36.782]) f.plate(brick, f.m, y, 0.16, f.length, 0.514)
    }
  }
  for (let i = 0; i < wing.length - 1; i++) {
    const f = face(g, wing, i)
    stone(f, brick, 27.48, 37.21, true)
    if (i === 4) {
      // The City contour cuts the rounded brick return with a chord.
      // Interpolate the photographed curve on the exposed side.
      const n = near ? 10 : 4
      const curve = Array.from({ length: n + 1 }, (_, j): Point => {
        const t = j / n,
          [x, , z] = f.at(f.length * t, 0, 1.391 * t * (1 - t))
        return [x, z]
      })
      for (let j = 0; j < n; j++) stone(face(g, curve, j), brick, 27.48, 37.21, true)
      g.cap(curve, 37.21, brick)
    }
    if (i === 3) {
      for (let j = 0; j < 5; j++) pier(f, brick, ((j + 0.45) * f.length) / 5, 0.112, 29.17, 37.204, 0.172)
    }
  }
  numbers(g, ground)
}

function flatWing(o: Pass, [p, , Y]: Plates[number], c: number) {
  const { g } = o
  g.cap(p, Y, slate)
  for (let i = 0; i < p.length; i++) {
    const f = face(g, p, i)
    f.plate(c, f.m, (Y + 24.8) / 2, 0, f.length, Y - 24.8)
    f.plate(pearl, f.m, Y - 0.129, 0.066, f.length, 0.258)
  }
}
function colonial(o: Pass, P: Plates) {
  const {
    g,
    b: { p },
    near,
  } = o
  const [core, , y] = P[0]
  g.cap(core, y, ash)
  hip(o, [p[0], p[14], p[6], core[3]], y, 43.13, 0.079, ash)
  // Secondary ridge over the west stair block, and the low office wing.
  const add = P[2][0]
  hip(o, [add[1], add[3], add[4], add[5]], 36.22, 37.17, 0.183, ash)
  for (let j = 1; j <= 4; j++) flatWing(o, P[j], j === 1 ? 0xa89a85 : ecru)
  for (const j of [1, 2, 3, 4]) {
    const f = face(g, P[j][0], 1)
    if (j === 1) for (const t of [0.25, 0.65]) sash(f, t * f.length, 0.894, 31.095, 1.372, near)
    if (j === 3) for (const t of [0.14, 0.5, 0.86]) sash(f, t * f.length, 1.241, 33.396, 1.897, near)
  }
  for (let i = 0; i < core.length; i++) {
    const f = face(g, core, i)
    siding(f, ecru, 28.55, y, near)
    shelf(f, chalk, f.m, f.length, y - 0.297, 0.301, 0.291)
    if (f.length < 3.38 || i === 11 || i === 13) continue
    const n = Math.max(1, Math.floor(f.length / 2.88))
    for (let j = 0; j < n; j++) {
      const t = (f.length * (j + 0.5)) / n
      sash(f, t, 1.137, 36.483, 2.036, near)
      if (i === 3) sash(f, t, 1.136, 33.117, 1.9, near)
    }
  }
  const f = wall(g, p[17], p[0], 0),
    x = f.m,
    t = klebergPorch.y - 0.47
  entry(f, x, t + 0.512, 1.591, 0.115, near)
  for (const s of [-1, 1]) sash(f, x + 0.891 * s, 0.324, t + 0.985, 1.908, near, 0.111, 1)
  // Set the paired sash into their own mapped wall runs on the
  // two sides of the shallow corner return above the canopy.
  for (const j of [11, 13]) {
    const porch = face(g, core, j)
    for (const s of [-1, 1]) {
      const t = porch.m + s * porch.length * 0.236
      const w = j === 11 ? 1.257 : 0.889
      sash(porch, t, w, 36.427, 2.034, near)
      for (const r of [-1, 1]) porch.plate(walnut, t + r * (w / 2 + 0.227), 37.443, 0.128, 0.329, 2.094)
      if (j === 11) sash(porch, t, w, 33.136, 1.916, near)
    }
  }
  const h = t + 0.47
  stairs(f, klebergPorch, 0x97583e)
  for (const s of [-1, 1]) {
    const l = x + 1.753 * s
    g.cyl(chalk, ...f.at(l, (h + 35.326) / 2, 1.037), 0.139, 35.326 - h, 0, 0, near ? 10 : 6)
    for (const H of [h + 0.081, 35.238]) f.box(pearl, l, H, 1.037, 0.364, 0.164, 0.364)
  }
  shelf(f, cream, x, 4.222, 35.263, 0.239, 1.428)
  hip(
    o,
    [a(-518.439, 121.09), a(-514.283, 121.09), a(-514.28, 122.976), a(-518.44, 122.97)],
    35.502,
    35.982,
    0.351,
    ash
  )
  const low = face(g, P[1][0], 0)
  for (const t of [0.361, 0.622]) sash(low, t * low.length, 1.12, 31.147, 1.439, near)
  const end = face(g, add, 5)
  for (let j = 0; j < 2; j++) sash(end, end.m + (j - 0.5) * 1.353, 1.123, 33.423, 1.908, near)
}
function cottage(o: Pass, P: Plates) {
  const {
    g,
    b: { p, id },
    near,
    ground,
  } = o
  const [, , y] = P[0]
  const small = id === carriage
  g.cap(p, y, ash)
  hip(
    o,
    small ? p : [p[1], p[2], p[3], p[0]],
    y,
    small ? 34.43 : 40.25,
    small ? 0 : 0.067,
    ash,
    small ? chalk : pearl
  )
  for (let i = 0; i < p.length; i++) {
    const f = face(g, p, i)
    siding(f, small ? chalk : 0xb7b7a2, small ? 26.46 : 30, y, near)
    shelf(f, cream, f.m, f.length, y - 0.176, 0.178, 0.248)
    if (small) continue
    f.plate(pearl, f.m, 33.248, 0.075, f.length, 0.157)
    if (f.length > 4 && i !== 2) {
      const n = i === 0 ? 3 : 2
      for (let j = 0; j < n; j++) {
        const x = (f.length * (j + 0.5)) / n
        sash(f, x, 1.039, 34.418, 2.012, near)
        if (level(f, x, ground) < 31.926) sash(f, x, 0.894, 31.565, 1.133, near)
      }
    }
  }
  const f = face(g, p, 2)
  if (small) {
    const x = f.m,
      top = 32.321
    f.plate(putty, x, 30.391, 0.034, 3.941, 3.86)
    for (const s of [-1, 1]) {
      const t = x + 0.947 * s
      f.plate(chalk, t, 30.374, 0.06, 1.864, 3.761)
      for (const k of [-1, 1])
        f.box(ecru, t, 30.617 + 0.796 * k, 0.095, 2.301, 0.131, 0.073, 0, s * k * 0.746)
      f.plate(pearl, t, 30.62, 0.126, 1.878, 0.142)
    }
    shelf(f, cream, x, 4.194, top, 0.172, 0.155)
    // Transom glazing within the upper return, above the sloping drive.
    sash(face(g, p, 0), 1.342, 1.214, 31.841, 0.759, near)
    return
  }
  const x = f.length - 1.644,
    h = bungalowPorch.y
  f.plate(chalk, x, h + 1.247, 0.101, 1.227, 2.614)
  sash(f, x, 0.658, h + 1.374, 0.711, near, 0.148)
  f.box(putty, x + 0.391, h + 1.006, 0.199, 0.083, 0.082, 0.103)
  for (const u of [1.316, 3.625]) sash(f, u, 0.937, 34.194, 2.139, near)
  stairs(f, bungalowPorch, pearl)
  for (const s of [-1, 1]) f.box(chalk, x + s * 1.523, (h + 36.623) / 2, 0.962, 0.184, 36.623 - h, 0.187)
  gable(f, x, 36.637, 3.521, 1.123, 1.318, 0xcac5ae)
  shelf(f, pearl, x, 3.537, 36.503, 0.137, 1.319)
}

function canopyLayout([outer, h, H]: Plates[number]) {
  const ridge = -519.28
  const height = (p: Point) => H - Math.abs(inAvenue(...p)[0] - ridge) * 0.139
  const cut = (A: Point, B: Point): Point => {
    const l = inAvenue(...A)[0],
      r = inAvenue(...B)[0],
      t = (ridge - l) / (r - l)
    return [A[0] + t * (B[0] - A[0]), A[1] + t * (B[1] - A[1])]
  }
  const S = cut(outer[3], outer[4]),
    N = cut(outer[5], outer[6])
  const leaves = [
    [outer[0], outer[1], outer[2], outer[3], S, N],
    [N, S, outer[4], outer[5]],
  ]
  const rings = courtTrees.map((pt) => {
    const [u, v] = inAvenue(...pt)
    return Array.from({ length: 12 }, (_, j) => {
      const theta = (j * Math.PI) / 6
      return a(u + 1.223 * Math.cos(theta), v + 1.223 * Math.sin(theta))
    })
  })
  return { leaves, rings, outer, h, H, ridge, height }
}

function fabric(g: Batch, layout: ReturnType<typeof canopyLayout>) {
  const { leaves, rings, H, height } = layout
  for (const [i, points] of leaves.entries()) {
    const start = g.pos.length
    g.cap(points, H, 0xc8d9dd, [rings[i]])
    for (let j = start; j < g.pos.length; j += 3) g.pos[j + 1] = height([g.pos[j], g.pos[j + 2]])
  }
}
// Dedicated near material allows the branches and the house to show through.
export function allanCanopy(b: Building, g: Batch) {
  if (b.id === allan) fabric(g, canopyLayout(antonioWestPlates(b)[1]))
}
function canopy(o: Pass, plate: Plates[number]) {
  const { g, near, ground, light } = o,
    layout = canopyLayout(plate)
  const { leaves, rings, outer, h, ridge, height } = layout
  if (!near) fabric(g, layout)
  const beam = (A: Point, B: Point, d: number, c: number) => {
    const f = wall(g, A, B, 0),
      Y = height(A),
      y = height(B)
    f.box(
      c,
      f.m,
      (Y + y) / 2 - 0.063,
      0,
      Math.hypot(f.length, y - Y),
      d,
      d,
      0,
      Math.atan2(y - Y, f.length)
    )
  }
  for (const [side, points] of leaves.entries()) {
    const ring = rings[side]
    for (let j = 0; j < ring.length; j++) beam(ring[j], ring[(j + 1) % ring.length], 0.116, cream)
    for (let j = side; j < points.length; j++)
      beam(points[j], points[(j + 1) % points.length], 0.136, pearl)
  }
  for (const pt of [outer[0], outer[1], outer[4], outer[5]]) {
    const y = ground(...pt) - 0.088,
      Y = height(pt)
    g.cyl(chalk, pt[0], (y + Y) / 2, pt[1], 0.114, Y - y, 0, 0, 8)
  }
  // Keep the open-sided courtyard unblocked, including both tree trunks.
  const eave = h!
  for (const v of [203.91, 206.31, 210.014, 213.506]) {
    beam(a(-531.71, v), a(ridge, v), 0.083, silver)
    beam(a(ridge, v), a(-510.22, v), 0.083, silver)
  }
  if (!near) return
  for (const u of [-525.1, -513.885])
    for (const v of [205.18, 212.244]) {
      const p = a(u, v),
        y = eave + 0.066
      g.cyl(iron, p[0], (height(p) + y) / 2, p[1], 0.027, height(p) - y, 0, 0, 5)
      g.oval(0xdec694, p[0], y - 0.191, p[1], 0.407, 0.31, 0.407, 0, 0, 0, true)
      if (light) light.oval(0xffe1ad, p[0], y - 0.302, p[1], 0.318, 0.321, 0.318, 0, 0, 0, true)
    }
}
function queenAnne(o: Pass, P: Plates) {
  const { g, ground, near } = o
  const [p, , h] = P[0]
  flatWing(o, P[2], pearl)
  flatWing(o, P[3], pearl)
  g.cap(p, h, ash)
  // The Queen Anne roof has a broad level crown and sloping faces.
  const eave = [p[0], p[2], p[4], p[5]]
  const [high, , Y] = P[5]
  g.cap(high, Y, ash)
  for (let j = 0; j < 4; j++) {
    const l = face(g, eave, j),
      r = face(g, high, j),
      n = near ? 11 : 1
    for (let k = 0; k < n; k++) {
      const A = l.at(0, h, 0),
        B = l.at(l.length, h, 0),
        C = r.at(0, Y, 0),
        D = r.at(r.length, Y, 0)
      const t = k / n,
        T = (k + 1) / n
      g.quad(mid(A, C, t), mid(B, D, t), mid(B, D, T), mid(A, C, T), ash, 1, 1, 0.863)
    }
  }
  const [chimney, , peak] = P[6]
  g.cap(chimney, peak, putty)
  for (let i = 0; i < 4; i++) {
    const f = face(g, chimney, i)
    stone(f, 0x875848, h, peak, true)
    f.plate(putty, f.m, peak - 0.17, 0.079, f.length + 0.093, 0.34)
  }
  for (let i = 0; i < p.length; i++) {
    const f = face(g, p, i)
    siding(f, 0xe9e6da, 28.89, h, near)
    shelf(f, chalk, f.m, f.length, h - 0.271, 0.278, 0.323)
    if (i === 4 || f.length < 3) continue
    const n = Math.max(2, Math.round(f.length / 3.174))
    for (let j = 0; j < n; j++) {
      const x = (f.length * (j + 0.5)) / n
      if (i === 2 && j === 2) entry(f, x, level(f, x, ground), 1.716, 0.092, near)
      else sash(f, x, 1.163, 33.376, 2.348, near)
      sash(f, x, 1.18, 37.12, 2.341, near)
    }
  }
  const f = face(g, p, 4),
    door = 10.398,
    base = allanPorch.y
  const x = 3.746
  // Three-sided bay below the pediment. The porch runs to its north.
  const pts = [
    [-2.548, 0.025],
    [-1.42, 0.886],
    [1.42, 0.886],
    [2.548, 0.025],
  ].map(([s, d]): Point => {
    const [u, , v] = f.at(x + s, 0, d)
    return [u, v]
  })
  g.cap(pts, 40.159, ash)
  for (let j = 0; j < 3; j++) {
    const b = wall(g, pts[j], pts[j + 1], 0)
    siding(b, pearl, 31.029, 40.159, near)
    shelf(b, chalk, b.m, b.length, 36.068, 0.286, 0.181)
    for (let r = 0; r < 2; r++)
      sash(b, b.m, b.length - 0.471, r ? 36.934 : 33.348, 2.449, near, 0.067, j === 1 ? 3 : 1)
  }
  gable(f, x, 40.044, 6.94, 2.293, 1.159, ecru)
  const center = 11.843,
    w = 10.904
  entry(f, door, base, 1.628, 0.113, near)
  entry(f, door, 36.614, 1.372, 0.113, near)
  for (const s of [-1, 1]) {
    for (const y of [33.634, 37.063]) sash(f, 13.873 + s * 0.798, 1.074, y, 2.2, near)
  }
  stairs(f, allanPorch, pearl)
  shelf(f, chalk, center, w, 36.164, 0.291, 1.371)
  for (const y of [36.488, 37.378]) f.plate(chalk, center, y, 1.228, w, 0.096)
  const count = near ? 60 : 19
  for (let j = 0; j <= count; j++)
    f.plate(chalk, center + w * (j / count - 0.5), 36.921, 1.227, near ? 0.043 : 0.079, 0.918)
  for (let j = 0; j <= 4; j++) {
    const X = center + w * (j / 4 - 0.5)
    f.box(cream, X, (h + base) / 2, 1.113, 0.199, h - base, 0.199)
    for (const y of [base + 0.158, 36.583, 39.871]) f.box(chalk, X, y, 1.113, 0.295, 0.244, 0.287)
  }
  shelf(f, chalk, center, w + 0.272, 39.825, 0.311, 1.473)
  if (near)
    for (let j = 0; j < 15; j++)
      f.box(putty, center + w * ((j + 0.5) / 15 - 0.5), 39.676, 1.173, 0.113, 0.317, 0.263)
  canopy(o, P[1])
}
function accessory(o: Pass, plate: Plates[number]) {
  const { g, near } = o
  flatWing(o, plate, sand)
  const p = plate[0]
  const s = face(g, p, 1)
  for (let j = 0; j < 2; j++) {
    const x = (s.length * (j + 0.5)) / 2
    s.plate(iron, x, 34.413, 0.046, 3.51, 3.483)
    if (near) for (let k = 0; k < 13; k++) s.plate(steel, x, 33.165 + k * 0.207, 0.066, 3.466, 0.181)
  }
  sash(face(g, p, 2), 1.926, 1.221, 34.769, 0.959, near)
}

export function antonioWest(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  light?: Batch
) {
  const start = g.uv.length,
    o = { b, g, ground, near, light },
    P = antonioWestPlates(b)
  if (b.id === office505) offices(o, P)
  if (b.id === bungalow || b.id === carriage) cottage(o, P)
  if (b.id === kleberg) colonial(o, P)
  if (b.id === allan) queenAnne(o, P)
  if (b.id === laneRoof) accessory(o, P[0])
  probeWindows(g, start, probe)
}
