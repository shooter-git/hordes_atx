import { avenue } from './avenuePlan'
import { face, arch, shelf, stone, windows, type Pass, type Ground } from './lavacaDetails'
import { wall, type Face } from './frontage'
import { lettering } from './rioLetters'
import { probeWindows } from './windowGrid'
import type { Point, Building } from './world'
import type { Batch, V } from './mesh'
import {
  queen,
  prairie,
  hatzfeld,
  modern,
  duplex,
  bungalow,
  cottage,
  service,
  original,
  link,
  upper,
  well,
  stoops,
  isRioVilla,
  villas,
  rectangle,
  type Roof,
} from './rioVillasPlan'

const ivory = 0xece6d7,
  trim = 0xdcd6c8,
  metal = 0x454443,
  black = 0x262728,
  brass = 0x997d48,
  ochre = 0xc5a16b,
  sand = 0xb59979,
  slate = 0x6b645f,
  iron = 0x37353a,
  red = 0x96563e,
  cedar = 0x855f42
type Plane = (x: number, z: number) => number
function tri(g: Batch, a: V, b: V, c: V, col: number) {
  const i = g.pos.length / 3
  for (const v of [a, b, c]) g.vertex(...v, col)
  g.idx.push(i, i + 1, i + 2)
}
function rod(g: Batch, a: V, b: V, w: number, c: number) {
  const x = b[0] - a[0],
    y = b[1] - a[1],
    z = b[2] - a[2]
  g.cyl(
    c,
    a[0] + x / 2,
    a[1] + y / 2,
    a[2] + z / 2,
    w,
    Math.hypot(x, y, z),
    Math.atan2(z, y),
    -Math.atan2(x, Math.hypot(y, z)),
    5
  )
}
// Clip each slope against the others to form clean valleys and hips.
// For a cross-gable two independently closed roof sections overlap.
function roof(o: Pass, [l, a, r, b, h, x, z, bottom]: Roof, color: number, verge: number) {
  const { g, b: building } = o
  const eave = bottom ?? villas[building.id].eave
  const slopes: Plane[] = []
  if (x)
    slopes.push(
      (u) => h + (u - x[1]) * x[0],
      (u) => h - (u - x[2]) * x[0]
    )
  if (z)
    slopes.push(
      (_, v) => h + (v - z[1]) * z[0],
      (_, v) => h - (v - z[2]) * z[0]
    )
  if ((!x || x[2] > x[1]) && (!z || z[2] > z[1])) slopes.push(() => h)
  const frame: Point[] = [
    [l, a],
    [l, b],
    [r, b],
    [r, a],
  ]
  for (const p of slopes) {
    let path = frame
    for (const q of slopes)
      if (q !== p) {
        const poly: Point[] = []
        for (let j = 0; j < path.length; j++) {
          const A = path[j],
            B = path[(j + 1) % path.length]
          const m = p(...A) - q(...A),
            n = p(...B) - q(...B)
          if (m <= 1e-6) poly.push(A)
          if ((m < -1e-6 && n > 1e-6) || (m > 1e-6 && n < -1e-6)) {
            const t = m / (m - n)
            poly.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t])
          }
        }
        path = poly
      }
    if (path.length < 3) continue
    const Y = (u: number, v: number) => Math.max(eave + 0.026, p(u, v))
    const at = (u: number, v: number): V => {
      const [X, Z] = avenue(u, v)
      return [X, Y(u, v), Z]
    }
    const corners = path.map((q) => at(...q))
    for (let j = 2; j < corners.length; j++) tri(g, corners[0], corners[j - 1], corners[j], color)
    for (let j = 0; j < path.length; j++) {
      const k = (j + 1) % path.length,
        [u, v] = path[j],
        [U, V] = path[k]
      if (Math.hypot(u - U, v - V) < 0.003) continue
      const edge =
        (Math.abs(u - U) < 0.0001 && (u === l || u === r)) ||
        (Math.abs(v - V) < 0.0001 && (v === a || v === b))
      if (!edge) continue

      const A = corners[j],
        B = corners[k]
      const drop = ([x, y, z]: V): V => [x, y - 0.113, z]
      g.quad(A, B, drop(B), drop(A), building.id === modern ? metal : trim)
      g.quad(drop(A), drop(B), [B[0], eave - 0.178, B[2]], [A[0], eave - 0.178, A[2]], verge)
    }
  }
}
function sash(
  o: Pass,
  f: Face,
  x: number,
  y: number,
  w: number,
  h: number,
  n = 1,
  tint = ivory,
  panes = 1
) {
  const pitch = w / n
  f.plate(0x494842, x, y + h / 2, 0.044, w + 0.194, h + 0.237)
  f.plate(tint, x, y + h / 2, 0.064, w + 0.132, h + 0.161)
  for (let j = 0; j < n; j++) {
    const t = x + (j - (n - 1) / 2) * pitch
    windows(f, 0x2f3b40, t, pitch - 0.094, y, y + h, 0.089, 1, 1, Math.floor((x + y) * 17 + j))
    f.plate(tint, t, y + h * 0.514, 0.104, pitch - 0.053, 0.051)
    if (o.near && panes > 1) {
      for (let i = 1; i < panes; i++)
        f.plate(tint, t + pitch * (i / panes - 0.5), y + h / 2, 0.108, 0.019, h)
      for (const p of [0.244, 0.757]) f.plate(tint, t, y + h * p, 0.108, pitch - 0.058, 0.022)
    }
  }
  if (o.near) {
    shelf(f, o.b.id === hatzfeld ? sand : trim, x, w + 0.235, y - 0.136, 0.108, 0.156)
    f.plate(0x615954, x, y + h + 0.126, 0.118, w + 0.246, 0.041)
  }
}
function door(o: Pass, f: Face, x: number, y: number, w: number, c: number, light = false) {
  const h = 2.136
  f.plate(black, x, y + 1.097, 0.091, w + 0.28, h + 0.196)
  f.plate(c === black ? metal : ivory, x, y + 1.091, 0.116, w + 0.181, h + 0.117)
  f.plate(c, x, y + h / 2, 0.127, w, h)
  if (light) {
    windows(f, 0x354047, x, w - 0.161, y + 0.343, y + h - 0.12, 0.137, 1, 1, 39)
    if (o.near) {
      for (let j = -1; j <= 1; j++)
        f.plate(c, x + (j * (w - 0.161)) / 4, y + 1.177, 0.145, 0.039, 1.675)
      for (let j = 1; j <= 4; j++) f.plate(c, x, y + 0.343 + j * 0.337, 0.145, w - 0.156, 0.033)
    }
  }
  if (o.near) {
    f.box(0xbfb694, x + w * 0.404, y + 1.006, 0.179, 0.052, 0.19, 0.092)
    f.box(0xcdc695, x + w * 0.35, y + 1.008, 0.228, 0.146, 0.035, 0.039)
    shelf(f, 0xb7b5a9, x, w + 0.24, y - 0.099, 0.099, 0.197)
  }
}
function light(o: Pass, f: Face, t: number, y: number) {
  f.box(black, t, y, 0.166, 0.165, 0.287, 0.206)
  f.plate(0xffe3a2, t, y, 0.277, 0.121, 0.187, o.light ?? o.g)
  if (o.near) f.box(metal, t, y + 0.164, 0.168, 0.236, 0.044, 0.238)
}
function clap(
  f: Face,
  l: number,
  r: number,
  bottom: number,
  top: number,
  paint: number,
  detail: boolean
) {
  const mid = (l + r) / 2
  f.plate(paint, mid, (bottom + top) / 2, 0.014, r - l, top - bottom)
  if (detail)
    for (let y = top - 0.12; y > bottom; y -= 0.186) f.plate(0x555955, mid, y, 0.02, r - l, 0.013)
  for (const x of [l + 0.079, r - 0.079])
    f.plate(trim, x, (bottom + top) / 2, 0.035, 0.143, top - bottom)
}
function frame(g: Batch, l: number, v: number, r: number) {
  return wall(g, avenue(l, v), avenue(r, v), 0)
}
function stands(
  o: Pass,
  p: Point[],
  start: number,
  end: number,
  c: number,
  material: 'brick' | 'siding' | 'stone' | 'smooth'
) {
  const { g, near } = o
  g.cap(p, end - 0.008, c)
  for (let j = 0; j < p.length; j++) {
    const f = face(g, p, j)
    if (material === 'siding') clap(f, 0, f.length, start, end, c, near)
    else if (material === 'smooth') f.plate(c, f.m, (start + end) / 2, 0, f.length, end - start)
    else stone(f, c, start, end, material === 'brick')
    f.plate(trim, f.m, end - 0.12, 0.034, f.length, 0.206)
    if (near && f.length > 2) f.box(0xcac4b6, f.m, end - 0.067, 0.069, f.length, 0.091, 0.112)
  }
}
function alley(o: Pass, walls: number[], rows: number[], pitch: number, color = ivory) {
  for (const j of walls) {
    const f = face(o.g, o.b.p, j)
    const count = Math.max(1, Math.round(f.length / pitch))
    for (let a = 0; a < count; a++) {
      const x = (f.length * (a + 0.5)) / count
      for (const y of rows) sash(o, f, x, y, Math.min(1.16, f.length - 0.27), 1.42, 1, color)
    }
    if (o.near && f.length > 6) {
      const y = villas[o.b.id].eave
      f.box(0x96938a, 0.223, y - 3.9, 0.127, 0.106, 7.72, 0.09)
      for (const d of [1.15, 3.39]) f.box(metal, 0.223, y - d, 0.139, 0.14, 0.067, 0.098)
    }
  }
}
function spindles(
  o: Pass,
  f: Face,
  start: number,
  end: number,
  y: number,
  d: number,
  h: number,
  paint: number,
  pitch = 0.185
) {
  const n = Math.ceil((end - start) / (o.near ? pitch : 0.43))
  for (let i = 0; i <= n; i++)
    f.box(paint, start + ((end - start) * i) / n, y + h / 2, d, 0.047, h, 0.046)
  for (const r of [0.09, h])
    f.box(paint, (start + end) / 2, y + r, d, end - start + 0.066, 0.063, 0.082)
}
function stairs(o: Pass) {
  const { g, b } = o
  const [u, v, w, d, run, toe, n] = stoops[b.id],
    top = villas[b.id].sill
  const f = frame(g, u - w / 2, v, u + w / 2)
  const paint = b.id === modern ? 0xae7c63 : 0xbdb5a7
  shelf(f, paint, f.m, w, toe - 0.245, top - toe + 0.245, d)
  for (let i = 0; i < n; i++) {
    const depth = run / n,
      high = top - ((i + 0.5) * (top - toe)) / n
    f.box(
      paint,
      f.m,
      (high + toe - 0.223) / 2,
      d + depth * (i + 0.5),
      w,
      high - toe + 0.223,
      depth + 0.001
    )
    if (o.near) f.box(0xd4c9bb, f.m, high - 0.014, d + depth * (i + 1), w + 0.012, 0.03, 0.032)
  }
  const rail = b.id === modern ? 0x766054 : iron
  const height = b.id === modern ? 0.225 : 0.925
  for (const t of [0.052, w - 0.052]) {
    for (const s of [0, d, d + run / 2, d + run]) {
      const y = top - (top - toe) * Math.max(0, (s - d) / run)
      f.box(rail, t, y + height / 2 - 0.075, s, 0.065, height + 0.15, 0.061)
    }
    rod(g, f.at(t, top + height, 0), f.at(t, top + height, d), 0.042, rail)
    rod(g, f.at(t, top + height, d), f.at(t, toe + height, d + run), 0.042, rail)
  }
}
function villa(o: Pass) {
  const { g, b, near } = o
  const y = villas[queen].sill
  const paint = 0x767c6c
  stands(o, b.p, 23.95, 30.53, paint, 'siding')
  alley(o, [0, 4, 9, 10, 11], [y + 0.61], 3.47)
  const bay = face(g, b.p, 2)
  sash(o, bay, bay.m, y + 0.493, 3.17, 1.987, 3, trim, 2)
  const south = face(g, b.p, 7)
  const entry = 1.63
  door(o, south, entry, y, 1.148, 0x294652, true)
  for (const s of [-1, 1]) sash(o, south, entry + s * 0.837, y + 0.106, 0.487, 2.022, 1, ivory, 2)
  sash(o, south, entry, y + 2.248, 2.187, 0.457, 3)
  sash(o, south, 5.39, y + 0.512, 2.498, 1.911, 3, ivory, 2)
  sash(o, face(g, b.p, 5), 2.68, y + 0.446, 1.766, 1.92, 2, ivory, 2)
  // A wide timber porch wraps the east corner. Match the triangular
  // triplet window and fanlight directly to the gable above it.
  const e = frame(g, -689.11, 214.8, -680.92)
  shelf(e, paint, 5.523, 5.115, y - 1.22, 1.219, 0.584)
  shelf(e, ivory, 4.08, 8.64, 29.878, 0.178, 1.085)
  shelf(e, slate, 4.08, 8.77, 30.056, 0.15, 1.159)
  for (const t of [0.034, 3.21, 7.85]) {
    e.box(ivory, t, 28.41, 0.478, 0.199, 3.056, 0.194)
    for (const h of [27.09, 29.67, 29.798]) e.box(trim, t, h, 0.478, 0.301, 0.145, 0.326)
  }
  spindles(o, e, 3.264, 7.85, y, 0.504, 0.838, ivory)
  const f = frame(g, -694.276, 215.11, -684.55)
  for (const s of [-1, 1]) {
    sash(o, f, 4.863 + s * 1.323, 30.963, 0.818, 1.428, 1, ivory, 2)
    for (let j = 0; j < 3; j++)
      f.plate(
        ivory,
        4.863 + s * (2.138 + j * 0.115),
        31.553 - j * 0.124,
        0.049,
        0.089,
        1.139 - j * 0.232
      )
  }
  sash(o, f, 4.863, 30.941, 1.499, 1.732, 1, ivory, 3)
  arch(f, 4.863, 32.686, 0.64, 0.604, 0.136, 0.116, trim)
  for (const s of [-1, 1])
    rod(g, f.at(4.863, 34.611, 0.022), f.at(4.863 + s * 4.44, 30.779, 0.022), 0.101, trim)
  if (near) {
    lettering(e, '606', 0.144, 28.43, 0.635, 0.143, iron)
    light(o, south, 3.122, 28.872)
  }
  stairs(o)
}
function prairieHouse(o: Pass) {
  const { g, b, near } = o,
    y = villas[prairie].sill
  stands(o, b.p, 22.6, 28.19, ochre, 'brick')
  stands(o, upper, 28.137, 30.51, ochre, 'brick')
  const east = rectangle(-647.05, 204.63, -642.1, 211.04)
  stands(o, east, 28.15, 30.52, ochre, 'brick')
  alley(o, [0, 5, 8], [y + 0.638], 3.43, metal)
  for (let j = 0; j < 4; j++) {
    const f = face(g, upper, j)
    for (const t of [0.208, 0.51, 0.809])
      sash(o, f, t * f.length, 28.64, 1.329, 1.532, 1, 0x594230, 2)
  }
  const f = face(g, b.p, 1)
  door(o, f, 2.88, y, 1.147, 0x513331, true)
  for (const s of [-1, 1]) sash(o, f, 2.88 + s * 0.823, y + 0.126, 0.414, 1.951, 1, metal)
  const outer = frame(g, -656.4, 217.5, -644.33)
  shelf(outer, metal, 5.924, 12.97, 28.051, 0.17, 0.945)
  for (const t of [0.695, 8.877]) {
    outer.box(ochre, t, 26.58, 0.38, 0.749, 3.08, 0.755)
    if (near)
      for (let i = 0; i < 31; i++) outer.plate(sand, t, 25.172 + i * 0.095, 0.764, 0.748, 0.012)
  }
  spindles(o, outer, 0.39, 9.653, 28.268, 0.572, 0.757, iron, 0.288)
  outer.box(ochre, 7.228, 24.556, 0.337, 6.097, 1.478, 0.54)
  // The southern edge follows the straight balustrade. Close the east
  // return and carry the deck to the oblique inner wall behind it.
  outer.box(ochre, 7.24, 24.14, -1.112, 6.113, 1.84, 2.78)
  outer.box(ochre, 10.19, 25.49, -1.12, 0.249, 0.948, 3.078)
  for (let j = 0; j < 18; j++)
    outer.box(ochre, 4.419 + j * 0.347, 25.616, 0.328, 0.181, 0.642, 0.391)
  outer.box(ochre, 7.307, 25.957, 0.3, 6.181, 0.118, 0.469)
  const wing = face(g, b.p, 2)
  sash(o, wing, 1.84, y + 0.704, 2.996, 1.516, 3, metal, 2)
  sash(o, wing, 5.519, y + 0.704, 2.397, 1.516, 2, metal, 2)
  // Shallow vent dormer. The weather hood stands above the hip.
  const dormer = frame(g, -652.73, 215.66, -649.09)
  shelf(dormer, 0x544133, dormer.m, 3.738, 32.493, 0.111, 0.407)
  dormer.plate(0x654834, dormer.m, 31.913, 0.032, 3.314, 0.988)
  for (const s of [-1, 1]) sash(o, dormer, dormer.m + s * 1.014, 31.671, 0.574, 0.56, 1, metal, 2)
  for (let j = 0; j < 5; j++)
    dormer.plate(0x211c18, dormer.m, 31.741 + j * 0.102, 0.088, 1.206, 0.067)
  if (near) light(o, f, 4.378, y + 1.798)
  stairs(o)
}
function cistern(o: Pass) {
  const { g, ground, near } = o
  const [u, v] = well,
    [x, z] = avenue(u, v)
  const y = ground(x, z),
    f = frame(g, u - 1, v, u + 1)
  g.cyl(0x534539, x, y + 0.229, z, 0.76, 0.884, 0, 0, 14)
  const n = near ? 13 : 9
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 3; j++) {
      const phi = ((i + (j % 2) * 0.5) * 2 * Math.PI) / n
      g.box(
        [0xc1ac8e, 0xa79682, 0xddcfb8][(i + j) % 3],
        x + Math.cos(phi) * 0.753,
        y + 0.134 + j * 0.22,
        z + Math.sin(phi) * 0.753,
        0.183,
        0.207,
        1.419 * Math.tan(Math.PI / n),
        -phi
      )
    }
  for (const t of [0.36, 1.64]) f.box(cedar, t, y + 1.237, 0, 0.118, 1.692, 0.127)
  for (const s of [-1, 1]) {
    if (near)
      for (let i = 0; i <= 8; i++) {
        const d = ((i + 0.5) * 0.88) / 9
        f.box(0x75665b, 1, y + 2.297 - d * 0.541, s * d, 2.043, 0.045, 0.106, s * 0.496)
      }
    g.quad(
      f.at(0, y + 2.293, 0),
      f.at(2, y + 2.293, 0),
      f.at(2, y + 1.817, 0.88 * s),
      f.at(0, y + 1.817, 0.88 * s),
      0x847161
    )
    f.box(cedar, 1, y + 1.781, 0.873 * s, 2.01, 0.084, 0.067)
    for (const t of [0.1, 1.9])
      rod(g, f.at(t, y + 2.265, 0), f.at(t, y + 1.795, s * 0.878), 0.062, cedar)
  }
  f.box(cedar, 1, y + 2.254, 0, 1.409, 0.128, 0.117)
}
function brickHouse(o: Pass) {
  const { g, b, near } = o,
    y = villas[hatzfeld].sill
  stands(o, b.p, 23.42, 30.88, 0x807e76, 'siding')
  stands(o, link, 23.583, 30.91, 0x807e76, 'siding')
  stands(o, original, 23.56, 27.21, 0xab7a63, 'brick')
  const front = face(g, original, 1)
  for (const x of [1.975, 4.337, 7.797, 10.907]) {
    const pair = x > 4 && x < 8
    sash(o, front, x, y + 0.793, pair ? 1.022 : 1.827, 1.243, pair ? 2 : 4, ivory, 2)
    if (!pair)
      for (const s of [-1, 1]) {
        const t = x + s * 1.177
        front.plate(0x6c7368, t, y + 1.4, 0.077, 0.386, 1.401)
        if (near)
          for (let j = 0; j < 14; j++)
            front.plate(0x485345, t, y + 0.797 + 0.093 * j, 0.084, 0.323, 0.021)
      }
  }
  front.plate(trim, 5.648, y + 0.899, 0.078, 1.029, 1.799)
  front.plate(0x2c2421, 5.648, y + 0.888, 0.118, 0.873, 1.773)
  arch(front, 5.648, y + 1.757, 0.442, 0.491, 0.081, 0.126, trim)
  front.box(brass, 5.992, y + 0.896, 0.149, 0.07, 0.137, 0.082)
  shelf(front, sand, 5.648, 1.329, y - 0.263, 0.264, 0.46)
  for (let i = 0; i < 4; i++)
    sash(o, face(g, link, 1), 1.141 + i * 1.736, 28.639, 0.835, 1.703, 1, ivory, 2)
  alley(o, [0, 2, 3], [25.526, 28.723], 3.011)
  for (const j of [0, 2]) sash(o, face(g, original, j), 3.217, y + 0.792, 1.311, 1.268, 2, trim, 2)
  {
    if (near) light(o, front, 6.311, y + 1.075)
    const f = frame(g, -662.689, 205.038, -661.857)
    f.box(0x967663, f.m, 28.965, 0.035, 0.833, 1.309, 0.761)
    f.box(0x635b52, f.m, 29.643, 0.035, 0.946, 0.135, 0.868)
  }
  cistern(o)
}
function office(o: Pass) {
  const { g, b, near } = o,
    y = villas[modern].sill
  stands(o, b.p, 22.206, 29.81, 0xc6b599, 'stone')
  const f = face(g, b.p, 1),
    mid = face(g, b.p, 3),
    right = face(g, b.p, 5)
  for (const panel of [f, mid, right]) {
    shelf(panel, metal, panel.m, panel.length + 0.069, y + 2.545, 0.27, 0.441)
    windows(panel, 0x3a464c, panel.m, panel.length - 0.303, y + 2.981, y + 5.453, 0.062, 3)
    for (const d of [0.083, 0.5, 0.917])
      panel.plate(ivory, panel.length * d, y + 4.22, 0.077, 0.064, 2.462)
  }
  sash(o, f, f.m, y + 1.653, 4.605, 0.721, 6, 0x9f927d)
  windows(mid, 0x41596a, mid.m, 3.057, y + 0.088, y + 2.514, 0.121, 4)
  for (const t of [0.067, 0.851, 1.604, 2.807, 3.118])
    mid.box(0xdadce0, t, y + 1.292, 0.145, 0.072, 2.537, 0.078)
  for (const h of [0.072, 0.876, 2.478]) mid.box(0xdadce0, mid.m, y + h, 0.163, 3.097, 0.075, 0.069)
  const tower = frame(g, -630.23, 219.43, -625.73)
  tower.box(0xb5a88f, 2.711, 28.582, -0.962, 2.929, 4.901, 1.911)
  windows(tower, 0x4f6b79, 2.718, 2.487, y + 2.938, 30.952, 0.042, 1, 3)
  for (let i = 0; i < 4; i++)
    tower.plate(0xc7cbc8, 2.716, y + 2.887 + i * 1.511, 0.095, 2.608, 0.11)
  for (const t of [1.431, 4.009]) tower.box(ivory, t, 28.741, 0.066, 0.077, 4.513, 0.114)
  shelf(tower, metal, 2.718, 3.488, 31.1, 0.216, 0.816)
  const balcony = frame(g, -633.34, 220, -623.31)
  shelf(balcony, iron, 4.536, 9.174, 26.028, 0.193, 0.192)
  balcony.box(iron, 6.292, 26.094, -0.387, 4.78, 0.235, 3.741)
  for (let j = 0; j <= 7; j++)
    balcony.box(iron, 0.288 + j * 1.03, 26.723, 0.037, 0.048, 1.099, 0.053)
  for (let j = 0; j <= 5; j++)
    balcony.box(iron, 3.898, 26.36 + j * 0.169, 0.026, 7.41, j === 5 ? 0.066 : 0.024, 0.048)
  balcony.box(0xba896f, 8.231, 24.747, -0.641, 0.418, 2.846, 1.788)
  if (near) {
    lettering(mid, '1100', 1.229, 24.795, 0.189, 0.131, trim)
    for (const t of [6.382, 7.103]) balcony.box(0xf5dbad, t, 25.962, 0.929, 0.184, 0.041, 0.112)
  }
  alley(o, [0, 6, 8, 9], [24.245, 26.954], 3.03, 0x786d62)
  stairs(o)
}
function twin(o: Pass) {
  const { g, b, near } = o,
    y = villas[duplex].sill
  stands(o, b.p, 22.57, 29.01, 0xe3e1d8, 'siding')
  alley(o, [3, 4, 8, 9], [24.57, 27.306], 3.543)
  for (const j of [2, 12]) {
    const f = face(g, b.p, j)
    for (const h of [y + 0.494, y + 3.309]) {
      sash(o, f, f.m - 0.432, h, 1.966, 1.536, 2, ivory)
      sash(o, f, f.m + 1.254, h, 0.977, 1.533, 1, ivory)
    }
    const c = -1.246
    for (let i = 0; i < 4; i++)
      f.plate(0x686966, f.m + c, 30.1 + 0.098 * i, 0.584, 0.805 - i * 0.14, 0.062)
  }
  const east = face(g, b.p, 0)
  door(o, east, 1.023, y, 1.052, 0x5a716c, true)
  door(o, east, 3.353, y, 1.052, 0x5a716c, true)
  sash(o, east, east.m, y + 3.431, 1.752, 1.122, 2, ivory)
  shelf(east, ivory, east.m, east.length, 26.342, 0.146, 1.184)
  if (near) light(o, east, east.m, 25.773)
  const west = face(g, b.p, 6)
  for (const h of [y + 0.54, y + 3.339]) sash(o, west, west.m, h, 1.965, 1.509, 2)
  sash(o, face(g, b.p, 11), 1.583, 24.54, 1.744, 1.583, 2)
}
function cottages(o: Pass) {
  const { g, b, near } = o,
    front = b.id === bungalow,
    y = villas[b.id].sill
  stands(o, b.p, 24.613, villas[b.id].eave, 0xeee9db, 'siding')
  const f = face(g, b.p, front ? 1 : 2)
  const doorAt = front ? 2.231 : 0.933
  door(o, f, doorAt, y, 1.032, front ? 0x37424a : ivory, front)
  shelf(f, metal, doorAt, 1.632, y + 2.06, 0.075, 0.355)
  const vent = front
    ? frame(g, -697.62, 179.93, -694.22)
    : wall(g, avenue(-687.13, 180.2), avenue(-687.13, 182.65), 0)
  for (let i = 0; i < 4; i++)
    vent.plate(metal, vent.m, y + 2.566 + i * 0.115, 0.075, 0.812 - i * 0.127, 0.065)
  if (front) {
    for (const x of [3.866, 6.543, 7.545]) sash(o, f, x, y + 0.659, 0.824, 1.29, 1, metal, 2)
    sash(o, face(g, b.p, 0), 3.171, y + 0.51, 2.495, 1.583, 3, metal, 2)
    alley(o, [2, 3], [y + 0.714], 3.454, metal)
    if (near) {
      light(o, f, 0.487, y + 1.604)
    }
  } else {
    f.plate(0xd0cebd, 3.641, y + 1.012, 0.055, 3.823, 2.087)
    for (let j = 0; j < 6; j++) f.plate(trim, 3.641, y + 0.182 + j * 0.338, 0.068, 3.738, 0.308)
    alley(o, [5, 6, 7], [y + 0.563], 3.65)
  }
}
function annex(o: Pass) {
  const { b, g } = o
  stands(o, b.p, 23.766, 31.12, 0x908679, 'smooth')
  alley(o, [2, 5, 6, 7], [25.817, 28.819], 3.139, trim)
  door(o, face(g, b.p, 7), 2.773, 25.09, 1.059, iron)
}
export function rioVillas(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  light?: Batch
) {
  if (!isRioVilla(b.id)) return
  const o = { b, g, ground, near, light },
    begin = g.uv.length
  const tone = b.id === bungalow || b.id === cottage ? red : b.id === prairie ? 0x614b38 : slate
  const verge =
    b.id === queen
      ? 0x797e70
      : b.id === prairie
        ? ochre
        : b.id === modern
          ? 0x786f67
          : b.id === hatzfeld
            ? 0x927463
            : trim
  for (const section of villas[b.id].roofs) roof(o, section, tone, verge)
  switch (b.id) {
    case queen:
      villa(o)
      break
    case prairie:
      prairieHouse(o)
      break
    case hatzfeld:
      brickHouse(o)
      break
    case modern:
      office(o)
      break
    case duplex:
      twin(o)
      break
    case service:
      annex(o)
      break
    default:
      cottages(o)
  }
  probeWindows(g, begin, probe)
}
