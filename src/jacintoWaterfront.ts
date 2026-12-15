import {
  balconies,
  blue,
  blueGrey,
  concrete,
  face,
  glass,
  iron,
  lamp,
  ledge,
  night,
  pale,
  pane,
  pier,
  recess,
  rooms,
  sand,
  side,
  steel,
  storefront,
  tan,
  textured,
  white,
  wood,
  type Ground,
} from './brazosFacade'
import { numerals } from './brazosSixth'
import type { BrazosPlate } from './brazosPairPlan'
import {
  annexId,
  benches,
  hotel,
  hotelId,
  homesId,
  jacintoPool,
  jacintoWaterfrontPlates,
  office,
  officeId,
  poolRing,
  residence,
  shades,
  supports,
} from './jacintoWaterfrontPlan'
import type { Batch, V } from './mesh'
import type { Building } from './world'
import type { Face } from './frontage'
import { probeWindows } from './windowGrid'

const limestone = 0xe0d5bb,
  granite = 0xc7a48e,
  copper = 0x83574a,
  bronze = 0x745344,
  porcelain = 0xefe4d6,
  terracotta = 0xbd7754
function volume(
  g: Batch,
  [p, b, h]: BrazosPlate,
  c: number,
  roof = concrete,
  brick = false,
  under = false
) {
  for (let i = 0; i < p.length; i++) {
    const f = side(g, [p, b, h], i)
    textured(f, c, f.m, b ?? 2, h, 0, f.length, brick)
  }
  g.cap(p, h, roof)
  if (under && b !== null) g.cap(p, b, iron)
}
// Hipped roof with a flat ridge, warmer metal seams in the close model.
function hip(g: Batch, p: BrazosPlate, ridge: number, near: boolean, tint = copper) {
  const [ring, y, h] = p,
    [a, , c] = ring
  const x = (a[0] + c[0]) / 2,
    z = (a[1] + c[1]) / 2
  const crown = ring.map(([X, Z]) => [x + (X - x) * ridge, z + (Z - z) * ridge] as [number, number])
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    function at(f: number, t: number): V {
      const lo = ring[i],
        hi = ring[j],
        l = crown[i],
        r = crown[j]
      return [
        lo[0] * (1 - t) * (1 - f) + hi[0] * t * (1 - f) + l[0] * f * (1 - t) + r[0] * f * t,
        y! + (h - y!) * f,
        lo[1] * (1 - t) * (1 - f) + hi[1] * t * (1 - f) + l[1] * f * (1 - t) + r[1] * f * t,
      ]
    }
    g.quad(at(0, 0), at(0, 1), at(1, 1), at(1, 0), tint)
    if (near) {
      const seam = (k: number, t: number): V => {
        const [X, Y, Z] = at(k, t)
        return [X, Y + 0.042, Z]
      }
      const n = Math.round(side(g, p, i).length / 1.57)
      for (let k = 1; k < n; k++) {
        const t = k / n
        g.quad(seam(0, t), seam(0, t + 0.004), seam(1, t + 0.004), seam(1, t), bronze)
      }
    }
  }
  g.cap(crown, h, bronze)
}
function glazing(b: Building, g: Batch, near: boolean, inside: boolean, l?: Batch) {
  const row = storefront(near, inside, l)
  if (b.id === homesId) {
    const a = residence[0]
    row(side(g, a, 15), 11.88, 16.04, 13, 2, iron, 0.9)
    row(side(g, a, 2), 12.23, 15.53, 7, 4, iron)
    row(side(g, a, 12), 11.35, 15.72, 5, 2, iron, 0.92)
  }
  if (b.id === officeId) {
    row(side(g, office[0], 7), 12.82, 17.98, 3, 0, bronze, 1.27)
    row(side(g, office[0], 19), 12.91, 17.98, 8, 4, bronze)
  }
  if (b.id === hotelId) {
    row(side(g, hotel[0], 1), 10.03, 13.39, 5, 2, bronze)
    row(side(g, hotel[0], 3), 10.03, 13.39, 4, 2, bronze)
    row(side(g, hotel[0], 14), 10.03, 13.39, 4, 0, bronze)
    for (let i = 7; i <= 10; i++)
      row(
        side(g, hotel[0], i),
        10.03,
        13.39,
        Math.max(1, Math.round(side(g, hotel[0], i).length / 2.43)),
        0,
        bronze
      )
  }
}
// Stepped western tower. Preserve the vertical ribbons across every
// exposed step, with a horizontal course at each change of wall plane.
function strips(f: Face, h: number, H: number, count: number, near: boolean) {
  const n = Math.max(1, Math.round(f.length / 2.85)),
    rise = (H - h) / count
  for (let i = 0; i < count; i++) {
    const y = h + rise * (i + 0.5)
    pane(f, glass, f.m, y, 0.063, f.length - 0.452, rise - 0.326, n * 2, 21 + Math.round(f.length))
    f.plate(iron, f.m, y + rise * 0.287, 0.097, f.length - 0.51, 0.109)
    if (near) f.plate(granite, f.m, y - rise * 0.475, 0.096, f.length - 0.39, 0.194)
  }
  for (let j = 0; j <= n; j++) {
    const t = 0.244 + (j * (f.length - 0.488)) / n,
      w = j === 0 || j === n ? 0.455 : 0.621
    if (near) {
      pier(f, limestone, t, h, H, 0.319, w)
      f.plate(white, t - w * 0.372, (h + H) / 2, 0.326, 0.082, H - h)
    } else f.plate(limestone, t, (h + H) / 2, 0.264, w, H - h)
  }
  ledge(f, sand, H - 0.249, 0.37, 0.434, near)
}
function commercial(g: Batch, near: boolean, l?: Batch) {
  const p = office[0]
  for (const [i, q] of office.entries())
    if (i === 5) hip(g, q, 0.067, near, 0x917666)
    else volume(g, q, i < 2 ? granite : limestone)
  for (const i of p[0].keys()) {
    const f = side(g, p, i)
    if (f.length < 3) continue
    const n = Math.max(2, Math.round(f.length / 3.42))
    if (i !== 7 && i !== 19) pane(f, glass, f.m, 15.86, 0.061, f.length - 0.4, 4.33, n * 2, i)
    pane(f, blueGrey, f.m, 20.87, 0.061, f.length - 0.4, 3.62, n * 2, i + 3)
    for (let j = 0; j <= n; j++)
      pier(f, limestone, 0.224 + (j * (f.length - 0.448)) / n, 10.93, 23.61, 0.311, 0.448)
    for (const y of [18.57, 23.32]) ledge(f, granite, y, 0.458, 0.42, near)
  }
  for (let i = 0; i < 20; i++) {
    const f = side(g, office[2], i)
    if (f.length > 3) strips(f, 23.81, 91.02, 17, near)
  }
  for (const i of [3, 4])
    for (let j = 0; j < 4; j++) strips(side(g, office[i], j), office[i][1]!, office[i][2], 1, near)
  for (const i of [0, 1, 2]) {
    const f = side(g, office[1], i)
    pane(f, glass, f.m, 14.94, 0.064, f.length - 0.431, 2.74, Math.round(f.length / 2.24), i)
    ledge(f, pale, 16.66, 0.214, 0.269, near)
  }
  if (near) numerals(side(g, p, 19), 98, 13.62, 18.68, 0.51, 0.668, bronze, white, l)
}
function amenity(g: Batch, p: BrazosPlate[], near: boolean) {
  volume(g, p[0], granite)
  volume(g, p[1], steel)
  for (let i = 0; i < 4; i++) {
    const f = side(g, p[0], i),
      n = Math.round(f.length / 2.66)
    for (const y of i === 1 ? [11.49, 15.68] : [15.68]) {
      pane(f, glass, f.m, y, 0.078, f.length - 0.795, 3.161, n * 2, i)
      if (near) f.plate(steel, f.m, y + 0.765, 0.101, f.length - 0.779, 0.062)
    }
    for (let j = 0; j <= n; j++)
      pier(f, limestone, 0.279 + (j * (f.length - 0.558)) / n, 8.16, 17.81, 0.195, 0.478)
    ledge(f, pale, 17.8, 0.233, 0.298, near)
  }
}
function apartments(f: Face, n: number, near: boolean, wide = false) {
  const lo = 29.87,
    hi = n === 8 ? 57.7 : 122.09,
    rise = (hi - lo) / n
  const count = Math.max(3, Math.round(f.length / 4.267))
  for (let j = 0; j < n; j++) {
    const y = lo + rise * j
    pane(f, blue, f.m, y + 0.512 * rise, 0.07, f.length - 0.335, rise - 0.47, count * 3, 31 + count)
    f.plate(pale, f.m, y + 0.125, 0.196, f.length, 0.324)
    if (near) f.plate(steel, f.m, y + 0.763 * rise, 0.097, f.length - 0.42, 0.084)
  }
  for (let j = 0; j <= count; j++) {
    const t = 0.205 + ((f.length - 0.41) * j) / count
    const c = j % 3 === 0 ? terracotta : porcelain
    if (near || wide) pier(f, c, t, lo, hi, 0.273, j % 3 === 0 ? 0.527 : 0.319)
    else f.plate(c, t, (lo + hi) / 2, 0.227, 0.298, hi - lo)
  }
  if (wide)
    for (let j = 0; j < 4; j++) {
      const t = [0.092, 0.305, 0.695, 0.908][j] * f.length
      balconies(f, lo, hi, n, t, 5.72, near)
      if (near) for (const s of [-1, 1]) pier(f, porcelain, t + s * 2.951, lo, hi, 1.161, 0.221)
    }
  ledge(f, porcelain, hi - 0.275, 0.304, 0.396, near)
}
function highrise(g: Batch, near: boolean, l?: Batch) {
  for (const [j, p] of residence.entries())
    volume(
      g,
      p,
      j < 10 ? terracotta : j < 16 ? porcelain : j === 16 ? bronze : steel,
      concrete,
      j < 10,
      j === 2 || j === 18
    )
  const e = face(g, 299.63, 1369.41, 299.63, 1362.63)
  recess(e, 5.21, 10.64, 16.53, near, l)
  for (const [i, count] of [
    [3, 4],
    [1, 2],
    [4, 4],
    [5, 4],
    [7, 1],
    [8, 1],
    [9, 1],
  ]) {
    const p = residence[i],
      low = p[1] ?? 14.12
    for (const j of i === 1
      ? [0, 1, 2]
      : i === 4
        ? [3]
        : i === 5
          ? [0, 2]
          : i === 3
            ? [0, 2]
            : [0, 1, 2, 3]) {
      const f = side(g, p, j),
        n = Math.max(1, Math.round(f.length / 4.603))
      for (let k = 0; k < count; k++) {
        const y = low + ((k + 0.5) * (p[2] - low)) / count
        f.plate(night, f.m, y, 0.061, f.length - 0.555, 1.944)
        if (near)
          for (const a of [-0.723, -0.28, 0.28, 0.723])
            f.plate(steel, f.m, y + a, 0.101, f.length - 0.569, 0.05)
      }
      for (let k = 0; k <= n; k++)
        pier(f, tan, 0.359 + (k * (f.length - 0.718)) / n, low, p[2] - 0.119, 0.219, 0.765)
      ledge(f, pale, p[2] - 0.213, 0.327, 0.346, near)
    }
  }
  for (const [i, j] of [
    [10, 3],
    [12, 1],
    [10, 0],
    [12, 0],
    [10, 2],
    [12, 2],
    [11, 0],
    [11, 2],
    [13, 0],
    [14, 2],
  ]) {
    apartments(
      side(g, residence[i], j),
      i > 12 ? 8 : 26,
      near,
      (i === 10 && j === 3) || (i === 12 && j === 1)
    )
  }
  for (const i of [1, 3])
    for (const j of [10, 12]) {
      if ((i === 1) === (j === 10)) {
        const f = side(g, residence[j], i)
        for (const x of [7.02, f.length - 7.02]) {
          for (let k = 0; k < 18; k++) {
            const y = 57.7 + k * 3.577
            pane(f, blueGrey, x, y + 1.806, 0.061, 13.64, 3.132, 7, 42)
            f.plate(pale, x, y + 0.159, 0.196, 13.72, 0.25)
          }
        }
      }
    }
  for (const i of [15, 16])
    for (let j = 0; j < 4; j++) {
      const f = side(g, residence[i], j)
      pane(
        f,
        i === 15 ? blueGrey : glass,
        f.m,
        residence[i][2] - 2.69,
        0.065,
        f.length - 0.8,
        4.11,
        Math.round(f.length / 1.46),
        i
      )
      ledge(f, porcelain, residence[i][2] - 0.42, 0.249, 0.376, near)
    }
  for (const f of [side(g, residence[0], 5), side(g, residence[1], 3)]) {
    for (let j = 0; j < 10; j++) {
      const t = (f.length * (j + 0.5)) / 10
      f.plate(iron, t, 14.169, 0.055, f.length / 10 - 0.486, 3.93)
      if (near) {
        f.plate(steel, t, 14.227, 0.076, f.length / 10 - 0.623, 3.677)
        for (const y of [12.82, 13.43, 14.04, 14.65, 15.26])
          f.plate(iron, t, y, 0.089, f.length / 10 - 0.659, 0.042)
        pier(f, concrete, t - f.length / 20, 10.8, 16.53, 0.162, 0.358)
      }
    }
    ledge(f, concrete, 16.07, 0.19, 0.269, near)
  }
  if (near) {
    const f = side(g, residence[18], 0)
    numerals(f, 98, f.m, 15.87, 0.139, 0.29, bronze, white, l)
    for (let j = 0; j < 3; j++) lamp(f, l, f.m + (j - 1) * 1.52, 15.75, 0.158, 0.717)
    for (const i of [0, 1]) {
      const a = side(g, residence[2], i ? 2 : 0)
      a.box(iron, a.m, 16.415, 0.065, a.length, 0.254, 0.215)
      for (let k = 0; k < 8; k++) {
        a.box(iron, a.m, 16.46, -1.02 - k * 3.56, a.length - 0.02, 0.15, 0.159)
        lamp(a, l, a.m, 16.41, -0.93 - k * 3.56, 1.04)
      }
    }
  }
}
function pool(g: Batch, near: boolean) {
  const { ring, water, y } = jacintoPool,
    rim = poolRing(0.48)
  g.cap(ring, water, 0x2dabb6)
  for (let i = 0; i < ring.length; i++) {
    const j = (i + 1) % ring.length,
      y0 = y + 0.077
    const at = (a: [number, number][], k: number, h: number): V => [a[k][0], h, a[k][1]]
    g.quad(at(ring, i, y0), at(rim, i, y0), at(rim, j, y0), at(ring, j, y0), i % 2 ? pale : limestone)
    g.quad(at(ring, i, y0), at(ring, j, y0), at(ring, j, water), at(ring, i, water), white)
    g.quad(at(rim, j, y0), at(rim, i, y0), at(rim, i, 8.7), at(rim, j, 8.7), sand)
  }
  if (near) {
    const a = poolRing(-0.266),
      b = poolRing(-0.32)
    for (let i = 0; i < 32; i++) {
      const j = (i + 1) % 32
      g.quad(
        [a[i][0], water + 0.021, a[i][1]],
        [a[j][0], water + 0.021, a[j][1]],
        [b[j][0], water + 0.021, b[j][1]],
        [b[i][0], water + 0.021, b[i][1]],
        0x6bccc9
      )
    }
  }
}
function hotelCourts(g: Batch, near: boolean, l?: Batch) {
  for (const [j, p] of hotel.entries()) {
    if (j === 4 || j === 6 || j === 8 || j === 11) hip(g, p, j === 8 ? 0.039 : 0.122, near)
    else volume(g, p, j === 13 ? bronze : porcelain, sand, false, j === 10 || j === 13)
  }
  for (const p of supports) volume(g, p, sand)
  for (const p of benches) {
    const f = side(g, p, 1),
      h = p[2]
    f.box(wood, f.m, h, -0.23, f.length, 0.12, 0.49)
    f.box(wood, f.m, h + 0.354, -0.023, f.length, 0.338, 0.094)
    for (const t of [0.23, f.length - 0.23]) f.box(iron, t, h - 0.392, -0.217, 0.126, 0.702, 0.315)
  }
  for (const [j, p] of shades.entries()) {
    const f = side(g, p, j ? 1 : 0),
      d = side(g, p, j ? 0 : 1).length
    const n = Math.round(f.length / (near ? 0.45 : 0.921))
    for (const x of [0.162, d - 0.162]) f.box(wood, f.m, p[1]! + 0.053, -x, f.length, 0.134, 0.154)
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * f.length) / n
      if (near) f.box(wood, x, p[2] - 0.062, -d / 2, 0.166, 0.133, d)
      else
        g.quad(
          f.at(x - 0.205, p[2], 0),
          f.at(x + 0.205, p[2], 0),
          f.at(x + 0.205, p[2], -d),
          f.at(x - 0.205, p[2], -d),
          wood
        )
    }
  }
  const a = hotel[0]
  for (const i of [0, 1, 3, 7, 8, 9, 10, 14, 16, 17, 19, 21, 23, 25]) {
    const f = side(g, a, i)
    for (const y of i === 0 || i === 16 || i === 17 ? [11.73, 16.55] : [16.55])
      pane(
        f,
        glass,
        f.m,
        y,
        0.069,
        f.length - 0.463,
        3.623,
        Math.max(2, Math.round(f.length / 1.57)),
        i + 7
      )
    ledge(f, pale, 19.61, 0.319, 0.364, near)
    if (i < 18) ledge(f, bronze, 13.693, 0.237, 0.229, near)
  }
  for (let i = 0; i < 4; i++) {
    const f = side(g, hotel[2], i)
    rooms(f, 19.97, 42.96, 7, porcelain, near, false, i)
    if (i === 1 || i === 3)
      for (let j = 0; j < 8; j++) {
        const t = f.length * [0.043, 0.122, 0.268, 0.385, 0.615, 0.732, 0.878, 0.957][j]
        balconies(f, 20.19, 42.95, 7, t, 3.65, near)
      }
    for (const j of [3, 5, 7]) {
      const f = side(g, hotel[j], i)
      pane(
        f,
        blueGrey,
        f.m,
        hotel[j][2] - 1.306,
        0.071,
        f.length - 0.609,
        1.468,
        Math.round(f.length / 1.943),
        i
      )
      ledge(f, pale, hotel[j][2] - 0.168, 0.45, 0.221, near)
    }
    const porch = side(g, hotel[10], i)
    ledge(porch, bronze, 19.671, 0.334, 0.19, near)
    if (near)
      for (let j = 0; j < 3; j++) lamp(porch, l, ((j + 0.5) * porch.length) / 3, 19.33, 0.118, 0.714)
  }
  for (let i = 0; i < hotel[1][0].length; i++) {
    if (i < 2 || i > 32) continue
    const f = side(g, hotel[1], i)
    if (f.length < 2.216) continue
    const n = Math.ceil(f.length / 4)
    pane(f, glass, f.m, 13.316, 0.071, f.length - 0.368, 5.54, n * 2, i)
    for (let j = 0; j < n; j++) pier(f, sand, 0.139 + (j * f.length) / n, 9.62, 19.64, 0.226, 0.386)
    for (const y of [12.69, 16.29, 19.54]) ledge(f, pale, y, 0.367, 0.27, near)
  }
  for (let i = 0; i < hotel[13][0].length - 1; i++) {
    const f = side(g, hotel[13], i)
    f.plate(iron, f.m, 14.79, 0.041, f.length, 1.034)
    if (near) {
      const n = Math.ceil(f.length / 0.94)
      for (let j = 0; j < n; j++) f.plate(steel, (f.length * j) / n, 14.782, 0.067, 0.057, 1.081)
      f.box(wood, f.m, 15.34, 0.067, f.length, 0.078, 0.137)
    }
  }
  pool(g, near)
}
export function jacintoWaterfrontDisplays(b: Building, g: Batch, _ground: Ground) {
  glazing(b, g, true, true)
}
export function jacintoWaterfrontExterior(
  b: Building,
  g: Batch,
  _ground: Ground,
  near: boolean,
  probe = 0.5,
  l?: Batch
) {
  const p = jacintoWaterfrontPlates(b)
  if (!p.length) return
  const start = g.uv.length
  if (b.id === officeId) commercial(g, near, l)
  else if (b.id === annexId) amenity(g, p, near)
  else if (b.id === hotelId) hotelCourts(g, near, l)
  else if (b.id === homesId) highrise(g, near, l)
  else {
    volume(g, p[0], limestone)
    for (let i = 0; i < 4; i++) {
      const f = side(g, p[0], i),
        h = p[0][2]
      pane(f, blueGrey, f.m, h - 1.271, 0.056, f.length - 0.364, 1.472, 2, i)
      ledge(f, pale, h - 0.191, 0.15, 0.173, near)
    }
  }
  glazing(b, g, near, false, l)
  probeWindows(g, start, probe)
}
