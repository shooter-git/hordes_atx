import type { Point } from './world'
import { countyPoint } from './civicGrade'
import { random, type Batch, type V } from './mesh'
import { windowBand } from './windowGrid'

// San Antonio plaza, looking west. The footprint of 677392 is offset from the
// surveyed roof. Preserve the length and use the actual eaves and ridge.
const west = -17.35,
  east = 3.6,
  ridge = 7.08,
  half = 3.425
const stations = [-16.55, -11.65, -6.75, -1.85, 3.05]
const lamps = [-14.3, -7.8, 0.45]
const bins = [
  [-12.7, 2.68],
  [-5.1, 10.98],
]
const seats = [
  [-9.35, 2.58, 1],
  [-2.65, 2.58, 1],
  [1.13, 2.58, 1],
  [-9.45, 10.98, -1],
  [-2.7, 10.98, -1],
]
function footprint(id: string, u: number, v: number, w: number, d: number, h: number) {
  const p: Point[] = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([a, b]) => countyPoint(u + (a * w) / 2, v + (b * d) / 2))
  return { id: 'civic-plaza-' + id, p, h }
}
export const plazaFixtures = [
  footprint('glazing', west + 0.09, 7.25, 0.18, 10.86, 4.28),
  footprint('planting', -6.9, 12.04, 20.3, 0.99, 0.53),
  ...stations.flatMap((u, i) =>
    [-1, 1].map((side) =>
      footprint('column-' + i + '-' + (side < 0 ? 'n' : 's'), u, ridge + side * 3.22, 0.29, 0.29, 4.14)
    )
  ),
  ...lamps.map((u, i) => footprint('lamp-' + i, u, 11.42, 0.19, 0.19, 3.4)),
  ...bins.map(([u, v], i) => footprint('bin-' + i, u, v, 0.58, 0.58, 0.86)),
  ...seats.map(([u, v], i) => footprint('bench-' + i, u, v, 2.05, 0.68, 0.91)),
]

function at(u: number, v: number, y: number): V {
  const [x, z] = countyPoint(u, v)
  return [x, y, z]
}
const angle = -0.306
const aluminum = 0xb8bec0,
  satin = 0xd6d8d5,
  steel = 0x617079,
  iron = 0x263336
// Original stroke capitals, with the text facing the plaza under the canopy.
// Each coordinate pair is a vertex on a 4 by 6 grid.
const letters: Record<string, string> = {
  A: '002640 1232',
  B: '00063645443303 033342413000',
  C: '4536160501103041',
  E: '46060040 0333',
  F: '460600 0333',
  H: '0006 4046 0343',
  I: '2026',
  J: '164641301001',
  K: '0006 4603 1340',
  L: '060040',
  M: '0006234640',
  N: '00064046',
  R: '00063645443303 2340',
  S: '453616050413334241301001',
  T: '0646 2620',
  U: '060110304146',
  W: '0610233046',
  '-': '1333',
}
function inscription(g: Batch, y: number) {
  const title = 'BLACKWELL-THURMAN CRIMINAL JUSTICE CENTER'
  const pitch = 6.48 / title.length
  for (let i = 0; i < title.length; i++) {
    const glyph = letters[title[i]]
    if (!glyph) continue
    const v = ridge + (title.length / 2 - i) * pitch - 0.028
    for (const path of glyph.split(' ')) {
      for (let j = 2; j < path.length; j += 2) {
        const a = v - Number(path[j - 2]) * 0.025,
          b = y + Number(path[j - 1]) * 0.026,
          c = v - Number(path[j]) * 0.025,
          d = y + Number(path[j + 1]) * 0.026
        const s = 0.009 / Math.hypot(c - a, d - b),
          du = (c - a) * s,
          dy = (d - b) * s
        const face = (x: number, h: number) => at(west + 0.185, x, h)
        g.quad(
          face(a - dy - du, b + du - dy),
          face(c - dy + du, d + du + dy),
          face(c + dy + du, d - du + dy),
          face(a + dy - du, b - du - dy),
          0x263036
        )
      }
    }
  }
}

export function justicePlaza(
  g: Batch,
  light: Batch,
  grade: (x: number, z: number) => number,
  near: boolean
) {
  const paving = (u: number, v: number) => grade(...countyPoint(u, v)) + 0.054
  function box(
    color: number,
    u: number,
    v: number,
    h: number,
    w: number,
    d: number,
    height: number,
    pitch = 0
  ) {
    g.box(color, ...at(u, v, h), w, height, d, angle, pitch)
  }
  // Transverse concrete link. The two tall thin lights are inset in a cast
  // face with a shadow line under its weathered cap.
  box(0xb5afa0, -17.8, 7.25, 36.58, 2.4, 10.86, 3.52)
  box(0x746f63, -17.8, 7.25, 38.29, 2.49, 10.86, 0.1)
  for (const v of [5.1, 9.4]) {
    box(0x686459, -16.576, v, 36.67, 0.06, 0.37, 2.26)
    box(0x3a433c, -16.536, v, 36.68, 0.023, 0.255, 2.15)
    if (near) box(0xc8c4bb, -16.52, v, 35.55, 0.105, 0.4, 0.066)
  }
  const threshold = paving(west, ridge)
  // Closed glass and aluminum backdrop against the building mass.
  const sign = 32.65
  box(0x344345, west + 0.025, 7.25, (threshold + 34.82) / 2, 0.065, 10.86, 34.82 - threshold + 0.44)
  box(0xb8bec2, west + 0.078, 7.25, (sign + 34.82) / 2, 0.059, 10.85, 34.82 - sign)
  const edges = [1.87, 3.63, 4.79, 5.95, ridge, 8.21, 9.37, 10.53, 12.63]
  for (let k = 0; k < edges.length - 1; k++) {
    const a = edges[k],
      b = edges[k + 1]
    const top = k === 0 || k === 7 ? 33.25 : sign
    g.quad(
      at(west + 0.114, b, threshold - 0.14),
      at(west + 0.114, a, threshold - 0.14),
      at(west + 0.114, a, top),
      at(west + 0.114, b, top),
      k % 3 ? 0x3b5253 : 0x31484c,
      1,
      1,
      0.5
    )
    windowBand(g, 1, 0, k + 32)
  }
  for (const v of edges)
    box(aluminum, west + 0.127, v, (sign + threshold) / 2, 0.1, 0.085, sign - threshold + 0.28)
  box(satin, west + 0.128, ridge, sign + 0.133, 0.103, 6.99, 0.29)
  box(aluminum, west + 0.132, 7.25, 31.57, 0.093, 10.83, 0.087)
  if (near) {
    inscription(g, sign + 0.049)
    for (const y of [33.38, 34.15]) box(steel, west + 0.11, 7.25, y, 0.02, 10.85, 0.019)
    for (const v of [4.79, 5.95, 8.21, 9.37]) {
      box(0x959b97, west + 0.143, v, (threshold + 31.57) / 2, 0.102, 0.151, 31.6 - threshold)
      box(
        satin,
        west + 0.182,
        v + (v === 4.79 || v === 8.21 ? 0.17 : -0.17),
        threshold + 1.02,
        0.059,
        0.025,
        0.45
      )
    }
    for (const v of [5.37, 8.79]) box(aluminum, west + 0.15, v, threshold + 0.08, 0.064, 1.16, 0.175)
  }
  // Opalescent glazing in the opaque city batch. Separate the bright skyward
  // panels from the shaded blue underside with standing battens and rafters.
  const slope = 0.5 * Math.PI - Math.atan2(half, 1.09),
    run = east - west
  const count = near ? 16 : 1
  for (const side of [-1, 1]) {
    const eave = ridge + side * half
    for (let i = 0; i < count; i++) {
      const a = west + (i * run) / count,
        b = west + ((i + 1) * run) / count
      const q = (u: number, k: number) => at(u, ridge + side * half * k, 34.49 - 1.09 * k)
      const left = side > 0 ? a : b,
        right = side > 0 ? b : a
      g.quad(q(left, 0), q(left, 1), q(right, 1), q(right, 0), i % 3 ? 0xa5c4cb : 0xa1bdc6, 1, 1, 0.84)
      if (near) {
        const back = (u: number, k: number) => at(u, ridge + side * half * k, 34.435 - 1.09 * k)
        g.quad(
          back(right, 0),
          back(right, 1),
          back(left, 1),
          back(left, 0),
          i % 4 ? 0xbad1d4 : 0xb6cbce,
          1,
          1,
          0.79
        )
        box(
          0x889899,
          b,
          eave - (side * half) / 2,
          33.915,
          0.051,
          Math.hypot(half, 1.09),
          0.113,
          side * slope
        )
      }
    }
    box(aluminum, (east + west) / 2, eave, 33.312, run, 0.15, 0.21)
    box(steel, (east + west) / 2, eave, 33.204, run, 0.18, 0.036)
    if (near)
      box(aluminum, (east + west) / 2, ridge + (side * half) / 2, 33.9, run, 0.057, 0.165, side * slope)
    for (const u of stations) {
      const v = ridge + side * 3.22
      const y = paving(u, v)
      box(aluminum, u, v, (33.29 + y) / 2, 0.187, 0.187, 33.29 - y + 0.12)
      if (!near) continue
      box(steel, u, v, y + 0.077, 0.29, 0.29, 0.27)
      box(satin, u, v, y + 0.228, 0.231, 0.231, 0.041)
      box(steel, u, v, 33.166, 0.273, 0.29, 0.16)
      box(satin, u, eave - (side * half) / 2, 33.777, 0.136, Math.hypot(half, 1.09), 0.194, side * slope)
      box(aluminum, u, v - side * 0.38, 32.81, 0.111, 1.11, 0.113, side * 0.78)
      box(steel, u, ridge + side * 1.59, 33.51, 0.188, 0.57, 0.058, side * slope)
      light.box(0xffedce, ...at(u, ridge + side * 1.59, 33.47), 0.125, 0.034, 0.5, angle, side * slope)
    }
  }
  box(satin, (west + east) / 2, ridge, 34.468, run, 0.22, 0.143)
  if (!near) return
  // Low planting runs along the south flank, outside the canopy piers.
  const rng = random(677392)
  for (let i = 0; i < 20; i++) {
    const u = -16.54 + i * 1.015,
      y = paving(u, 12.04)
    box(0x544733, u, 12.04, y + 0.035, 1.015, 0.99, 0.176)
    box(0x968e80, u, 11.565, y + 0.067, 1.015, 0.057, 0.202)
    for (let j = 0; j < 2; j++) {
      const h = 0.225 + 0.137 * rng()
      g.oval(
        j % 2 ? 0x55703b : 0x405a30,
        ...at(u + 0.43 * j - 0.22, 11.96 + 0.14 * rng(), y + h * 0.72),
        0.54,
        h,
        0.44,
        0,
        rng() * 3,
        0.1,
        true
      )
    }
  }
  for (const u of lamps) {
    const v = 11.42,
      y = paving(u, v)
    const post = (r: number, h: number, base: number, c = iron) =>
      g.cyl(c, ...at(u, v, y + base + h / 2), r, h, 0, 0, 8)
    post(0.091, 0.42, -0.075)
    post(0.049, 2.46, 0.31)
    post(0.119, 0.076, 2.74)
    light.cyl(0xffe6b7, ...at(u, v, y + 2.97), 0.1, 0.318, 0, 0, 10)
    post(0.261, 0.023, 3.125)
    // Flared metal rain hat above an opal diffuser.
    for (let i = 0; i < 10; i++) {
      const ring = (k: number, r: number, h: number) =>
        at(u + r * Math.cos((Math.PI * k) / 5), v + r * Math.sin((Math.PI * k) / 5), y + h)
      g.quad(
        ring(i, 0.265, 3.141),
        ring(i, 0.084, 3.246),
        ring(i + 1, 0.084, 3.246),
        ring(i + 1, 0.265, 3.141),
        iron
      )
    }
    post(0.084, 0.122, 3.244)
  }
  for (const [u, v] of bins) {
    const y = paving(u, v)
    g.cyl(0x1f2929, ...at(u, v, y + 0.389), 0.251, 0.837, 0, 0, 12)
    for (const h of [0.08, 0.78]) g.cyl(iron, ...at(u, v, y + h), 0.294, 0.073, 0, 0, 12)
    g.cyl(0x101918, ...at(u, v, y + 0.821), 0.189, 0.016, 0, 0, 12)
    for (let i = 0; i < 14; i++) {
      const a = (i * Math.PI) / 7
      box(0x394442, u + 0.254 * Math.cos(a), v + 0.254 * Math.sin(a), y + 0.435, 0.034, 0.034, 0.635)
    }
  }
  for (const [u, v, side] of seats) {
    const y = paving(u, v)
    const rail = (s: number, h: number, w: number, d: number, t: number, c = iron) =>
      box(c, u, v + side * s, y + h, w, d, t)
    rail(0, 0.384, 1.91, 0.05, 0.072)
    rail(0.249, 0.415, 2, 0.054, 0.066)
    rail(-0.23, 0.447, 2, 0.059, 0.058)
    rail(-0.321, 0.874, 2, 0.051, 0.066)
    for (let i = 0; i < 24; i++) {
      const x = u - 0.918 + 0.08 * i
      const p = (a: number, b: number, h: number) => at(x + a, v + side * b, y + h)
      g.quad(
        p(-0.026, 0.25, 0.426),
        p(0.026, 0.25, 0.426),
        p(0.026, -0.223, 0.46),
        p(-0.026, -0.223, 0.46),
        iron
      )
      g.quad(
        p(-0.026, -0.223, 0.46),
        p(0.026, -0.223, 0.46),
        p(0.026, -0.321, 0.87),
        p(-0.026, -0.321, 0.87),
        0x303b39
      )
    }
    for (const x of [u - 0.932, u + 0.932]) {
      for (const s of [-1, 1]) box(iron, x, v + s * 0.188, y + 0.196, 0.086, 0.078, 0.497, s * 0.156)
      box(iron, x, v, y + 0.393, 0.091, 0.52, 0.082)
      box(iron, x, v - side * 0.27, y + 0.641, 0.084, 0.061, 0.518, side * 0.215)
      box(iron, x, v + side * 0.209, y + 0.526, 0.071, 0.059, 0.255, side * 0.125)
      box(iron, x, v, y + 0.64, 0.08, 0.463, 0.057)
    }
  }
}
