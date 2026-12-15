import { avenue } from './avenuePlan'
import {
  fifthFront,
  frostApex,
  frostArcade,
  frostBase,
  frostColumns,
  frostDeckY,
  frostPiers,
  frostPoint,
  frostRake,
  frostTiers,
  garageCaps,
  garageStrips,
  isFourthEast,
  type FourthPlate,
} from './fourthEastPlan'
import { wall, type Face } from './frontage'
import type { Batch, V } from './mesh'
import { display } from './shopGlass'
import { probeWindows, windowBand } from './windowGrid'
import type { Building } from './world'

type Ground = (x: number, z: number) => number
const limestone = 0xddd4bb,
  cream = 0xeee6d2,
  cement = 0xb4afa3,
  steelTint = 0x737b79,
  champagne = 0xb6a17b,
  shade = 0x85745f,
  metal = 0x858c8c,
  silver = 0xc6d0d0,
  white = 0xf3f3ea,
  charcoal = 0x2e3437,
  slate = 0x485461,
  ink = 0x222931,
  glass = 0x365060,
  bronze = 0x624b32
function side(g: Batch, q: FourthPlate, i: number) {
  const p = q[0]
  return wall(g, p[i], p[(i + 1) % p.length], 0)
}
function face(g: Batch, u: number, v: number, U: number, V: number) {
  return wall(g, avenue(u, v), avenue(U, V), 0)
}
function masonry(f: Face, c: number, y: number, Y: number, d = 0, brick = false) {
  f.plate(c, f.m, (y + Y) / 2, d, f.length, Y - y)
  const u = brick ? 1000 : 3000,
    U = u + f.length / (brick ? 0.245 : 1.32),
    pitch = brick ? 0.089 : 0.643
  f.g.uv.splice(-8, 8, u, y / pitch, U, y / pitch, U, Y / pitch, u, Y / pitch)
}
function shell(g: Batch, p: FourthPlate, c: number, roof: number, brick = false) {
  for (let i = 0; i < p[0].length; i++) masonry(side(g, p, i), c, p[1] ?? 13, p[2], 0, brick)
  g.cap(p[0], p[2], roof)
}
function pane(
  f: Face,
  c: number,
  t: number,
  y: number,
  d: number,
  w: number,
  h: number,
  count: number,
  phase: number
) {
  f.plate(c, t, y, d, w, h)
  windowBand(f.g, count, Math.floor(y / 3.98), phase)
}
function pier(f: Face, c: number, t: number, lo: number, hi: number, d: number, w: number, back = 0) {
  f.plate(c, t, (lo + hi) / 2, d, w, hi - lo)
  if (c === limestone) {
    const u = 3000.11,
      U = u + w / 1.3,
      y = lo / 0.644,
      Y = hi / 0.644
    f.g.uv.splice(-8, 8, u, y, U, y, U, Y, u, Y)
  }
  for (const s of [-1, 1]) {
    const x = t + (s * w) / 2
    f.g.quad(f.at(x, lo, back), f.at(x, lo, d), f.at(x, hi, d), f.at(x, hi, back), c)
  }
}
function triangle(g: Batch, a: V, b: V, c: V, color: number) {
  const i = g.pos.length / 3
  g.vertex(...a, color)
  g.vertex(...b, color)
  g.vertex(...c, color)
  g.idx.push(i, i + 1, i + 2)
}
function between(a: V, b: V, k: number): V {
  return [a[0] + k * (b[0] - a[0]), a[1] + k * (b[1] - a[1]), a[2] + k * (b[2] - a[2])]
}

// Aligned vision and spandrel glass. The near shell carries relief on the
// silver ribs. Narrow secondary mullions merge into the distant window grid.
function offices(g: Batch, lighting: Batch | undefined, near: boolean) {
  for (const [tier, q] of frostTiers.entries()) {
    const [p, base, top] = q,
      y = tier === 4 ? 135.49 : top,
      lo = base!,
      h = y - lo,
      stories = Math.round(h / 3.98)
    if (!tier) g.cap(p, lo - 0.008, slate)
    g.cap(tier === 4 ? frostRake : p, top, 0x929591)
    for (let i = 0; i < p.length; i++) {
      const f = side(g, q, i),
        full = f.length > 20,
        bay = f.length > 5.4,
        high = tier === 4
      const n = full ? 15 : Math.max(1, Math.round(f.length / 1.61))
      const start = -10000 + 255 + 17 * i,
        floor = Math.round((lo - 48.56) / 3.98)
      f.plate(full ? 0x355880 : bay ? 0x456487 : 0x344a64, f.m, (y + lo) / 2, 0, f.length, h)
      g.uv.splice(
        -8,
        8,
        start,
        floor,
        start + n,
        floor,
        start + n,
        floor + stories,
        start,
        floor + stories
      )
      if (high) {
        const j = (i + 1) % p.length
        const a = f.at(0, y, 0),
          b = f.at(f.length, y, 0)
        const c: V = [frostRake[j][0], top, frostRake[j][1]],
          d: V = [frostRake[i][0], top, frostRake[i][1]]
        g.quad(a, b, c, d, full ? 0x365478 : 0x405b73)
        windowBand(g, n, 22, 759 + i * 18)
        // Sloping crown shoulder over the striped corner bands.
        const at = (t: number, v: number) => {
          const [x, , z] = between(between(a, b, t), between(d, c, t), v)
          return [x, y + (top - y) * v + 0.126, z] as V
        }
        if (!full)
          for (let k = 1; k < 7; k++)
            g.quad(at(0, k / 7), at(1, k / 7), at(1, k / 7 + 0.019), at(0, k / 7 + 0.019), silver)
        if (full)
          for (const t of [0.045, 1 / 3, 2 / 3, 0.955])
            g.quad(at(t - 0.019, 0), at(t + 0.019, 0), at(t + 0.019, 0.984), at(t - 0.019, 0.984), silver)
      }
      if (!bay) continue
      const returns = high && !full
      if (near || returns) {
        for (let k = 0; k < stories; k++) {
          const v = lo + (k * h) / stories
          f.plate(returns ? 0xb0c1c6 : 0x486080, f.m, v + 0.57, 0.036, f.length, returns ? 1.086 : 0.793)
          if (near) f.plate(returns ? white : 0x8097a7, f.m, v + 1.02, 0.051, f.length, 0.049)
          if (returns && lighting) f.plate(0xc2d8e0, f.m, v + 0.62, 0.063, f.length, 0.49, lighting)
        }
      }
      if (near)
        for (let k = 1; k < n; k++) {
          f.plate(0x8fa5b4, (k * f.length) / n, (lo + y) / 2, 0.075, 0.062, h)
        }
      if (returns) continue
      const ribs = full ? [0.045, 1 / 3, 2 / 3, 0.955] : [0.061, 0.939]
      for (const t of ribs) {
        const x = t * f.length,
          w = full ? 1.04 : 0.63,
          d = full ? 0.26 : 0.193
        if (near) {
          pier(f, 0xb6c7d2, x, lo, y, d, w)
          f.plate(0xecf1ee, x - w * 0.36, (y + lo) / 2, d + 0.02, w * 0.25, h)
          f.plate(0x7c939f, x + w * 0.335, (y + lo) / 2, d + 0.019, w * 0.16, h)
        } else f.plate(0xc2ced7, x, (y + lo) / 2, d, w, h)
      }
    }
  }
  // East setback. No furniture or raised pad in the landing zone.
  const y = frostDeckY
  for (const [a, b] of [
    [frostPoint(32.35, 12.13), frostPoint(32.35, -12.13)],
    [frostPoint(24.74, 12.13), frostPoint(32.35, 12.13)],
    [frostPoint(32.35, -12.13), frostPoint(24.74, -12.13)],
  ]) {
    const f = wall(g, a, b, 0)
    f.box(0x7e888c, f.m, y + 0.169, 0, f.length, 0.338, 0.21)
    f.box(silver, f.m, y + 1.119, 0, f.length, 0.073, 0.093)
    const n = Math.ceil(f.length / 1.65)
    for (let k = 0; k <= n; k++) f.plate(0x515e63, (k * f.length) / n, y + 0.73, 0, 0.058, 0.84)
    if (near) for (let k = 0; k < 4; k++) f.plate(silver, f.m, y + 0.425 + k * 0.163, 0, f.length, 0.021)
  }
  if (near)
    for (let i = -11; i <= 11; i++) {
      const f = wall(g, frostPoint(24.78, i), frostPoint(32.3, i), 0)
      const a = f.at(0, y + 0.009, 0),
        b = f.at(f.length, y + 0.009, 0)
      g.quad(a, b, f.at(f.length, y + 0.009, 0.022), f.at(0, y + 0.009, 0.022), 0x5e6462)
    }
}

// Each glass fin is a folded sheet. Its seam grid sits on the sheet, with
// distinct reflections across the crease and a narrow illuminated edge.
function crown(g: Batch, lighting: Batch | undefined, near: boolean) {
  const [x, z] = frostPoint(0, 0)
  g.box(0x637683, x, 147.703, z, 20.8, 8.374, 20.8, -0.313)
  for (let j = 0; j < 4; j++) {
    const pt = (x: number, z: number, y: number): V => {
      const [a, b] = [frostPoint(x, z), frostPoint(z, -x), frostPoint(-x, -z), frostPoint(-z, x)][j]
      return [a, y, b]
    }
    // Dark backpanels and sloping shoulders are visible between the glass blades.
    for (const s of [-1, 1]) {
      g.quad(
        pt(15.61, s * 3.36, 143.51),
        pt(15.61, s * 15.61, 143.51),
        pt(13.33, s * 13.33, 151.89),
        pt(13.33, s * 2.24, 151.89),
        0x6f8794
      )
      g.quad(
        pt(15.61, s * 3.36, 143.51),
        pt(13.33, s * 2.24, 151.89),
        pt(10.27, s * 2.24, 151.89),
        pt(10.27, s * 3.36, 143.51),
        slate
      )
      g.quad(
        pt(13.33, s * 2.24, 151.89),
        pt(13.33, s * 13.33, 151.89),
        pt(10.31, s * 10.31, 151.89),
        pt(10.31, s * 2.24, 151.89),
        metal
      )
    }
    const direction = pt(1, 0, 0),
      origin = pt(0, 0, 0)
    function out(p: V, d: number): V {
      return [p[0] + (direction[0] - origin[0]) * d, p[1], p[2] + (direction[2] - origin[2]) * d]
    }
    function grid(a: V, b: V, c: V, d: V, col: number, n: number, m: number, glow = false) {
      if (c === d) triangle(g, a, b, c, col)
      else g.quad(a, b, c, d, col)
      const at = (x: number, y: number, depth: number) =>
        out(between(between(a, b, x), between(d, c, x), y), depth)
      // The upper fins are typically viewed from 200 m or more. Separate
      // the luminous face and ribs sufficiently for the depth buffer.
      const relief = glow ? 0.244 : 0.074
      if (glow && lighting) {
        lighting.quad(
          at(0.024, 0.019, 0.171),
          at(0.976, 0.019, 0.171),
          at(0.976, 0.985, 0.171),
          at(0.024, 0.985, 0.171),
          col
        )
      }
      const count = near ? n : Math.min(n, 3),
        rows = near ? m : Math.min(m, 3)
      for (let k = 0; k <= count; k++) {
        const t = k === 0 || k === count ? 0.009 : 0.0037,
          x = Math.min(1 - t, Math.max(t, k / count))
        const a = at(x - t, 0, relief),
          b = at(x + t, 0, relief),
          c1 = at(x + t, 1, relief)
        const frame = glow ? 0x879ca2 : slate
        if (c === d) triangle(g, a, b, c1, frame)
        else g.quad(a, b, c1, at(x - t, 1, relief), frame)
      }
      for (let k = 1; k < rows; k++) {
        const y = k / rows
        g.quad(
          at(0, y - 0.003, relief + 0.012),
          at(1, y - 0.003, relief + 0.012),
          at(1, y + 0.003, relief + 0.012),
          at(0, y + 0.003, relief + 0.012),
          0x637987
        )
      }
    }
    // Belt of dark blue glass below the two layers of tapering blades.
    grid(
      pt(19.51, -7.5, 143.51),
      pt(19.51, 7.5, 143.51),
      pt(18.13, 6.89, 151.18),
      pt(18.13, -6.89, 151.18),
      0x7c96a3,
      9,
      4
    )
    for (const s of [-1, 1]) {
      const corner = pt(16.18, s * 16.18, 151.07)
      grid(
        pt(17.46, s * 7.5, 143.51),
        pt(17.46, s * 17.46, 143.51),
        corner,
        pt(16.76, s * 7.17, 148.13),
        0x84a5b2,
        6,
        3
      )
      grid(
        pt(19.51, s * 7.5, 143.51),
        pt(17.46, s * 7.5, 143.51),
        pt(16.76, s * 7.17, 148.13),
        pt(18.13, s * 6.89, 151.18),
        slate,
        2,
        3
      )
      // This next pair of faces forms a stepped triangular tab at each
      // corner. Its tip lies diagonally outboard of the upper four peaks.
      const tab = pt(10.96, s * 10.96, 160.74)
      grid(
        pt(13.3, s * 2.26, 151.68),
        pt(13.3, s * 13.3, 151.68),
        tab,
        tab,
        s === 1 ? 0xc1dbd7 : 0xabc8cb,
        5,
        4,
        true
      )
      const tip = pt(4.61, s * 4.61, frostApex)
      grid(
        pt(10.54, s * 0.18, 151.83),
        pt(10.54, s * 10.54, 151.83),
        tip,
        pt(6.633, s * 0.18, 166.53),
        s === 1 ? 0xd5e6df : 0xaccdd2,
        5,
        8,
        true
      )
      const a = pt(6.633, s * 0.18, 166.53),
        b = pt(4.61, s * 4.61, frostApex)
      g.quad(out(a, 0.052), out(b, 0.052), out(b, 0.159), out(a, 0.159), silver)
    }
    // The center of the crown reads as a narrow structural spine.
    const shaft = (x: number, y: number) => pt(10.64 - 0.25 * (y - 152), x, y)
    for (let k = 0; k < 6; k++) {
      const y = 152 + k * 2.4
      g.quad(
        shaft(-1.41, y),
        shaft(1.41, y + 1.27),
        shaft(1.41, y + 1.42),
        shaft(-1.41, y + 0.15),
        silver
      )
    }
    const tip = pt(4.61, 4.61, frostApex)
    if (lighting) lighting.box(0xff6444, tip[0], tip[1] - 0.141, tip[2], 0.18, 0.24, 0.18)
  }
}

function sill(f: Face, t: number, ground: Ground) {
  const [x, , z] = f.at(t, 0, 0.16)
  return ground(x, z) + 0.11
}
function sconce(f: Face, t: number, y: number, d: number, lighting: Batch | undefined) {
  pier(f, champagne, t, y - 0.935, y + 0.935, d + 0.095, 0.391, d - 0.095)
  f.plate(0xffefd8, t, y, d + 0.113, 0.253, 1.68, lighting)
  f.plate(bronze, t, y, d + 0.121, 0.296, 0.04)
}

function arcade(g: Batch, ground: Ground, near: boolean, lighting?: Batch) {
  const { west, north, south, back, ceiling } = frostArcade
  const fore = face(g, west, north, west, south)
  const entry = face(g, back, north, back, south)
  const y = sill(entry, entry.m, ground)
  g.cap(frostBase.gallery[0], ceiling - 0.009, 0xccc1a8)
  // Tall recessed glazing is continuous around both sides of the lobby.
  for (const f of [entry, face(g, west, north, back, north), face(g, back, south, west, south)]) {
    const n = f === entry ? 12 : 5
    pane(
      f,
      f === entry ? 0x64685c : glass,
      f.m,
      (ceiling + 15.89) / 2,
      0.046,
      f.length,
      ceiling - 15.89,
      n,
      1151
    )
    f.plate(0xffdda1, f.m, 22.73, 0.084, f.length, 0.128, lighting)
    f.plate(bronze, f.m, 20.035, 0.12, f.length, 0.107)
    f.plate(charcoal, f.m, y + 0.043, 0.092, f.length, 0.51)
    if (near)
      for (let i = 1; i < n; i++) {
        const t = (i * f.length) / n
        pier(f, champagne, t, 16.26, ceiling, 0.168, 0.078)
        f.plate(white, t - 0.018, 20.06, 0.182, 0.022, 7.43)
      }
  }
  const mid = 961.3 - north
  entry.box(charcoal, mid, y - 0.105, 0.355, 5.11, 0.28, 0.79)
  entry.box(bronze, mid, y + 3.19, 0.254, 4.95, 0.26, 0.519)
  for (const s of [-1, 1]) {
    const t = mid + s * 1.105
    entry.plate(ink, t, y + 1.55, 0.182, 2.225, 3.103)
    pane(entry, 0x54483a, t, y + 1.57, 0.192, 2.091, 2.93, 2, 1292 + s)
    entry.plate(champagne, t, y + 1.54, 0.214, 0.062, 3.104)
    entry.box(silver, mid + s * 0.16, y + 1.352, 0.299, 0.05, 1.19, 0.11)
  }
  for (const [x, z] of frostColumns) {
    const foot = ground(x, z) - 0.22
    g.cyl(0xaaa89c, x, (ceiling + foot) / 2, z, 0.375, ceiling - foot, 0, 0, near ? 14 : 8)
    if (near) {
      g.cyl(steelTint, x, foot + 0.425, z, 0.409, 0.266, 0, 0, 12)
      g.cyl(silver, x, ceiling - 0.089, z, 0.462, 0.178, 0, 0, 12)
    }
  }
  for (const [v, width] of frostPiers) {
    const t = v - north
    fore.box(limestone, t, 20.93, -0.695, width, 11.56, 1.39)
    fore.box(cream, t, 25.91, -0.68, width + 0.104, 0.152, 1.52)
    sconce(fore, t, 20.96, 0.091, lighting)
    if (near) {
      fore.plate(shade, t, 16.69, 0.028, width, 0.168)
      for (let j = 0; j < 13; j++) fore.plate(0xb3a892, t, 17.62 + j * 0.654, 0.017, width, 0.023)
    }
  }
  // Three patterned fanlights, with their lanterns offset from the stone.
  for (let i = 0; i < 3; i++) {
    const [v0, w0] = frostPiers[i],
      [v1, w1] = frostPiers[i + 1]
    const left = v0 + w0 * 0.5 - north,
      right = v1 - w1 * 0.5 - north,
      t = (left + right) * 0.5,
      width = right - left
    fore.plate(champagne, t, 25.13, 0.065, width, 2.34)
    fore.plate(0xffedbf, t, 25.166, 0.096, width - 0.195, 2.103, lighting)
    fore.box(champagne, t, 23.984, -0.5, width, 0.124, 1.49)
    if (near) {
      const n = i === 1 ? 9 : 7
      for (let k = 0; k < n; k++)
        for (let m = 0; m < 2; m++) {
          const a = left + 0.127 + ((width - 0.254) * k) / n,
            b = a + (width - 0.254) / n
          const Y = 24.15 + m
          triangle(
            g,
            fore.at(a, Y, 0.114),
            fore.at(b, Y + 1, 0.114),
            fore.at(a, Y + 1, 0.114),
            (k + m) % 2 ? 0xcbb385 : 0xe8cc99
          )
        }
    }
    const span = width + 0.694
    fore.box(steelTint, t, 34.25, 0.42, span, 15.44, 1.015)
    fore.plate(0xe6e8d9, t, 34.25, 0.949, span - 0.195, 15.24, lighting)
    for (const s of [-1, 1]) fore.plate(0x92a8ab, t + s * (span * 0.5 - 0.49), 34.25, 0.96, 0.813, 15.24)
    for (let j = 1; j < 5; j++) fore.plate(0x687b80, t, 26.56 + j * 3.084, 0.979, span, 0.066)
    for (let k = 1; k < 5; k++) fore.plate(0x6c777a, t + span * (k / 5 - 0.5), 34.25, 0.976, 0.059, 15.39)
    if (near)
      for (let k = 0; k < 45; k++) fore.plate(0xc5c6b7, t, 26.74 + k * 0.335, 0.966, span - 1.76, 0.024)
  }
  if (near) {
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 3; j++) {
        const x = ((i + 0.5) * fore.length) / 8,
          z = -(1.96 + j * 2.61)
        g.quad(
          fore.at(x - 0.085, 23.91, z - 0.086),
          fore.at(x + 0.085, 23.91, z - 0.086),
          fore.at(x + 0.085, 23.91, z + 0.086),
          fore.at(x - 0.085, 23.91, z + 0.086),
          0xfff0bd
        )
      }
  }
}

type Shop = { f: Face; n: number; head: number; kind: number; phase: number; c: number }
function shops(g: Batch, ground: Ground, near: boolean, interiors = false, lighting?: Batch) {
  const list: Shop[] = [
    { f: face(g, -18.06, 919.25, -18.06, 949.14), n: 5, head: 21.83, kind: 3, phase: 13, c: limestone },
    { f: face(g, -18.32, 973.99, -18.32, 989.18), n: 3, head: 21.13, kind: 1, phase: 33, c: limestone },
    { f: side(g, frostBase.coffee, 1), n: 8, head: 20.77, kind: 1, phase: 43, c: limestone },
    { f: side(g, frostBase.lot, 1), n: 8, head: 20.67, kind: 2, phase: 55, c: limestone },
    { f: side(g, frostBase.lot, 2), n: 9, head: 20.85, kind: 0, phase: 83, c: limestone },
    { f: side(g, fifthFront.museum, 0), n: 3, head: 22.16, kind: 4, phase: 69, c: cream },
    { f: side(g, fifthFront.phillips, 3), n: 5, head: 20.82, kind: 4, phase: 112, c: 0xc49e67 },
    { f: side(g, fifthFront.hotel, 3), n: 3, head: 21.38, kind: 2, phase: 122, c: 0xb48b57 },
    { f: side(g, fifthFront.westBar, 3), n: 1, head: 20.8, kind: 5, phase: 135, c: bronze },
    { f: side(g, fifthFront.eastBar, 3), n: 2, head: 20.67, kind: 2, phase: 145, c: 0x594d42 },
  ]
  for (const { f, n, head, kind, phase, c } of list) {
    const w = f.length / n,
      pierWidth = c === limestone ? 0.824 : 0.531
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) * w,
        y = sill(f, t, ground),
        h = head - y,
        center = y + h / 2
      const door = k === Math.floor(n / 2),
        width = w - pierWidth
      if (interiors) {
        f.plate(white, t, center, 0.071, width, h)
        display(g, kind, width, phase + k * 3)
        continue
      }
      f.plate(charcoal, t, center - 0.13, 0.028, width + 0.11, h + 0.47)
      f.plate(0x3f4b4a, t, center, 0.036, width, h)
      f.plate(steelTint, t, y - 0.166, 0.098, width, 0.433)
      if (c === limestone) {
        pane(f, glass, t, (head + 23.89) / 2, 0.066, width, 23.89 - head, 4, 804 + k * 4)
        if (near) f.box(0x998e79, t, head + 0.32, 0.168, width, 0.75, 0.354)
        f.plate(c, t, head + 0.42, 0.366, width - 0.1, 0.512)
      }
      if (!near) continue
      const cols = n === 1 ? 3 : 4
      for (let j = 1; j < cols; j++)
        f.plate(steelTint, t + width * (j / cols - 0.5), center, 0.152, 0.059, h)
      f.plate(steelTint, t, head - 0.69, 0.163, width, 0.08)
      f.plate(silver, t, head - 0.64, 0.175, width, 0.027)
      f.plate(metal, t, y + 0.101, 0.139, width, 0.11)
      if (door) {
        for (const s of [-1, 1]) {
          f.box(champagne, t + s * 0.123, y + 1.22, 0.223, 0.057, 0.698, 0.13)
          f.plate(charcoal, t + (s * width) / 4, y + 1.21, 0.192, 0.111, 2.58)
        }
        f.box(charcoal, t, y + 2.54, 0.172, width * 0.53, 0.118, 0.285)
      } else f.plate(steelTint, t, center - 0.657, 0.167, width, 0.045)
    }
    if (interiors) continue
    for (let k = 0; k <= n; k++) {
      const t = k * w + (k === 0 ? pierWidth / 4 : k === n ? -pierWidth / 4 : 0)
      const b = sill(f, t, ground) - 0.52,
        a = c === limestone ? 23.92 : head
      const width = k === 0 || k === n ? pierWidth * 0.5 : pierWidth
      if (near) pier(f, c, t, b, a, 0.354, width)
      else f.plate(c, t, (a + b) / 2, 0.354, width, a - b)
      if (near) {
        f.plate(shade, t, b + 0.634, 0.371, width, 0.407)
        if (c === limestone && k > 0 && k < n) sconce(f, t, head + 0.673, 0.458, lighting)
      }
    }
  }
}
export function fourthEastDisplays(b: Building, g: Batch, ground: Ground) {
  if (isFourthEast(b.id)) shops(g, ground, true, true)
}

// Dark vertical parking openings behind limestone legs, with the slab
// ends and continuous folded louvers separately visible in the reveals.
function screen(f: Face, lo: number, top: number, count: number, near: boolean, plain = false) {
  const h = top - lo,
    pitch = f.length / count
  f.plate(ink, f.m, (lo + top) / 2, 0.048, f.length, h)
  for (let y = lo + 0.31; y < top - 0.5; y += 3.057) {
    f.plate(plain ? cement : steelTint, f.m, y, 0.089, f.length, 0.307)
    if (near)
      for (const v of [0.23, 0.542, 2.39])
        if (y + v < top - 0.14) f.plate(metal, f.m, y + v, 0.145, f.length, 0.101)
  }
  const width = plain ? 0.64 : 0.914
  for (let k = 0; k <= count; k++) {
    const t = k * pitch
    if (near && !plain) pier(f, limestone, t, lo, top, 0.359, width, 0.036)
    else f.plate(limestone, t, (lo + top) / 2, 0.359, width, h)
    if (k < count) {
      f.plate(plain ? cement : metal, t + pitch * 0.5, (lo + top) / 2, 0.19, plain ? 0.23 : 0.139, h)
      if (near && !plain) {
        f.plate(cream, t + width * 0.433, (lo + top) / 2, 0.376, 0.074, h)
      }
    }
  }
  f.box(limestone, f.m, lo + 0.074, 0.212, f.length + 0.106, 0.62, 0.568)
  f.box(cream, f.m, top - 0.14, 0.183, f.length + 0.108, 0.289, 0.582)
  f.plate(shade, f.m, top - 0.32, 0.382, f.length, 0.094)
}
function garage(g: Batch, near: boolean, lighting?: Batch) {
  const p = frostBase
  for (const q of Object.values(p)) {
    if (q === p.lantern) continue
    shell(g, q, limestone, 0xa49d8f)
  }
  const passage = p.passage[0]
  g.cap(passage, 23.947, 0x7d7263)
  for (const i of [1, 3]) {
    const f = side(g, p.passage, i)
    f.box(0x968870, f.m, 24.25, 0.108, f.length, 0.575, 0.304)
    f.plate(cream, f.m, 24.52, 0.287, f.length, 0.137)
  }
  for (const [u, U, v, V, a, b] of garageStrips) {
    const at = (x: number, z: number, d = 0): V => {
      const [X, Z] = avenue(x, z)
      return [X, a + ((b - a) * (z - v)) / (V - v) + d, Z]
    }
    const corners = [at(u, v), at(u, V), at(U, V), at(U, v)]
    g.quad(corners[0], corners[1], corners[2], corners[3], 0xa8a394)
    for (let i = 0; i < 4; i++) {
      const A = corners[i],
        B = corners[(i + 1) % 4]
      g.quad([A[0], 46.39, A[2]], [B[0], 46.39, B[2]], B, A, limestone)
    }
    if (near && U - u > 14)
      for (let z = v + 1; z < V - 0.6; z += 2.58) {
        for (const x of [u + 0.27, U - 5.5]) {
          g.quad(
            at(x, z, 0.027),
            at(x, z + 0.103, 0.027),
            at(x + 5.21, z + 0.103, 0.027),
            at(x + 5.21, z, 0.027),
            white
          )
        }
      }
  }
  for (const q of garageCaps) {
    shell(g, q, cement, 0x888882)
    for (let i = 0; i < 4; i++) {
      const f = side(g, q, i)
      f.plate(slate, f.m, q[2] - 0.802, 0.05, f.length - 0.46, 1.068)
      if (near)
        for (let j = 0; j < 5; j++)
          f.plate(metal, f.m, q[2] - 0.42 - j * 0.186, 0.073, f.length - 0.44, 0.053)
    }
  }
  screen(face(g, -18.06, 919.25, -18.06, 949.25), 26.16, 36.43, 10, near)
  screen(face(g, -18.32, 973.99, -18.32, 989.18), 26.16, 36.43, 5, near)
  screen(face(g, -18.32, 989.58, 6.06, 989.58), 24.07, 36.43, 8, near)
  for (const q of [p.apron, p.southFront, p.ledge]) g.cap(q[0], 23.944, shade)
  // The projecting Fourth Street screen is narrower than the podium.
  const south = side(g, p.southFront, 1)
  const eastWing = side(g, p.lot, 1)
  eastWing.box(cream, eastWing.m, 24.06, 0.328, eastWing.length, 0.261, 0.709)
  screen(south, 24.28, 39.49, 8, near)
  south.box(cream, south.m, 39.406, 0.237, south.length + 0.082, 0.158, 0.484)
  south.plate(shade, south.m, 24.012, 0.567, south.length, 0.098)
  screen(side(g, p.tail, 1), 36.43, 48.56, 1, near)
  screen(side(g, p.passage, 1), 24.07, 48.56, 2, near)
  screen(side(g, p.lot, 1), 24.07, 47.68, 15, near)
  screen(side(g, p.lot, 2), 24.07, 46.89, 18, near)
  screen(side(g, p.platform, 0), 36.43, 48.56, 6, near, true)
  screen(side(g, p.platform, 11), 36.43, 48.56, 11, near, true)
  screen(side(g, p.platform, 9), 36.43, 48.56, 7, near, true)
  const above = side(g, p.platform, 4)
  pane(above, 0x335678, above.m, 42.49, 0.075, above.length, 12.08, 16, 734)
  for (const offset of [-12.12, -4.12, 4.12, 12.12])
    pier(above, silver, above.m + offset, 36.43, 48.55, 0.273, 0.89)
  screen(side(g, p.lot, 3), 30.42, 48.52, 12, near, true)
  for (const f of [face(g, -18.06, 919.25, -18.06, 949.25), face(g, -18.32, 973.99, -18.32, 989.18)]) {
    for (let j = 0; j < Math.round(f.length / 5); j++) {
      const pitch = f.length / Math.round(f.length / 5)
      f.plate(charcoal, pitch * (j + 0.5), 24.936, 0.078, pitch - 0.55, 1.701)
      f.plate(slate, pitch * (j + 0.5), 24.373, 0.129, pitch - 0.56, 0.478)
    }
  }
  serviceLane(g, near, lighting)
}

// The surveyed span stays unobstructed. Exposed concrete ribs, service
// lighting and protective shoes are a generic interpretation below it.
function serviceLane(g: Batch, near: boolean, lighting?: Batch) {
  const north = 934.12,
    south = 989.18
  const stations = Array.from({ length: 8 }, (_, i) => north + 0.55 + ((south - north - 1.1) * i) / 7)
  const across = face(g, 31.15, north, 37.4, north)
  const warm = 0xfff0cf
  for (const v of stations) {
    const d = v - north
    across.box(0xb6ae9f, across.m, 23.66, d, across.length, 0.594, 0.402)
    across.box(charcoal, across.m, 23.273, d, 3.17, 0.18, 0.508)
    for (const s of [-1, 1]) {
      across.plate(warm, across.m, 23.282, d + s * 0.269, 2.905, 0.124, lighting)
    }
    const under = lighting ?? g
    under.quad(
      across.at(1.67, 23.163, d - 0.202),
      across.at(4.58, 23.163, d - 0.202),
      across.at(4.58, 23.163, d + 0.202),
      across.at(1.67, 23.163, d + 0.202),
      warm
    )
  }
  for (const u of [31.15, 37.4]) {
    const f = u < 34 ? face(g, u, south, u, north) : face(g, u, north, u, south)
    f.plate(cement, f.m, 17.17, 0.026, f.length, 3.682)
    f.plate(0x645e54, f.m, 19, 0.058, f.length, 0.144)
    f.plate(0xa09784, f.m, 19.121, 0.062, f.length, 0.098)
    if (near) {
      f.box(steelTint, f.m, 23.796, 0.85, f.length, 0.311, 0.149)
      f.box(0xaba390, f.m, 22.862, 0.113, f.length, 0.11, 0.226)
      f.plate(shade, f.m, 16.354, 0.063, f.length, 0.439)
    }
    if (near) {
      // Give the exposed approach a lower masonry plinth and rain leaders.
      const open = u < 34 ? face(g, u, north, u, 905.55) : face(g, u, 905.87, u, north)
      open.plate(u < 34 ? 0xaba396 : 0x987551, open.m, 16.5, 0.02, open.length, 2.6)
      open.plate(shade, open.m, 17.811, 0.04, open.length, 0.107)
      for (const t of [5.45, 16.09]) {
        const top = u < 34 ? 30.91 : 26.83
        pier(open, steelTint, t, 16.09, top, 0.184, 0.168)
        open.plate(silver, t - 0.061, (16.09 + top) / 2, 0.201, 0.032, top - 16.09)
        for (let y = 17.94; y < top; y += 3.81) open.plate(charcoal, t, y, 0.213, 0.22, 0.092)
      }
    }
    for (const v of stations) {
      const t = u < 34 ? south - v : v - north
      if (near) {
        pier(f, 0xaaa599, t, 15.4, 23.94, 0.215, 0.579)
        pier(f, steelTint, t, 15.4, 18.06, 0.274, 0.641, 0.106)
        for (const h of [17.61, 17.919]) f.plate(0xffc356, t, h, 0.294, 0.637, 0.134)
        f.plate(cream, t - 0.238, 20.707, 0.241, 0.061, 5.263)
      } else f.plate(steelTint, t, 19.67, 0.163, 0.579, 8.54)
    }
  }
}

function cornice(f: Face, y: number, near: boolean) {
  f.box(cream, f.m, y - 0.109, 0.211, f.length + 0.414, 0.216, 0.718)
  f.plate(shade, f.m, y - 0.267, 0.456, f.length + 0.258, 0.124)
  if (near) {
    const n = Math.floor(f.length / 0.482)
    for (let i = 0; i < n; i++) f.plate(cream, ((i + 0.5) * f.length) / n, y - 0.359, 0.297, 0.197, 0.224)
    f.box(cream, f.m, y - 0.49, 0.105, f.length + 0.173, 0.089, 0.499)
  }
}
function fan(f: Face, t: number, y: number, w: number, rise: number, near: boolean, c: number) {
  const n = near ? 9 : 5
  function pt(k: number, inset: number, d: number) {
    const theta = (k * Math.PI) / n
    return f.at(t + (w / 2 - inset) * Math.cos(theta), y + (rise - inset) * Math.sin(theta), d)
  }
  for (let k = 0; k < n; k++) {
    triangle(f.g, f.at(t, y, 0.061), pt(k, 0, 0.061), pt(k + 1, 0, 0.061), glass)
    f.g.quad(
      pt(k, 0, 0.268),
      pt(k + 1, 0, 0.268),
      pt(k + 1, -0.185, 0.268),
      pt(k, -0.185, 0.268),
      k % 3 ? c : 0xdfcba9
    )
    if (near) {
      f.g.quad(pt(k, 0, 0.075), pt(k, 0, 0.268), pt(k + 1, 0, 0.268), pt(k + 1, 0, 0.075), shade)
      if (k > 0 && k % 2 === 0)
        triangle(f.g, f.at(t, y, 0.139), pt(k - 0.06, 0, 0.139), pt(k + 0.06, 0, 0.139), champagne)
    }
  }
  f.plate(cream, t, y + rise + 0.111, 0.293, 0.248, 0.326)
}
function sash(f: Face, t: number, y: number, w: number, h: number, near: boolean, phase: number) {
  f.plate(shade, t, y, 0.053, w + 0.166, h + 0.176)
  pane(f, 0x31434a, t, y, 0.086, w, h, 2, phase)
  f.plate(cream, t, y - h / 2 - 0.064, 0.216, w + 0.35, 0.167)
  if (!near) return
  for (const s of [-1, 1])
    pier(f, cream, t + s * (w + 0.102) * 0.5, y - h / 2, y + h / 2, 0.219, 0.115, 0.049)
  f.plate(metal, t, y, 0.126, 0.062, h)
  f.plate(bronze, t, y + 0.28, 0.142, w, 0.088)
  f.plate(cream, t, y + h / 2 + 0.039, 0.192, w + 0.264, 0.119)
}

// Original alternating fields of color at the four public art positions
// along Fifth. No mural, lettering or signage is reproduced.
function artwall(f: Face, ground: Ground, near: boolean) {
  const colors = [0xc0503a, 0xbf8036, 0x236b6d, 0xb84970, 0x255c71, 0x724965]
  for (const [j, u] of [-11.34, -2.17, 10.15, 20.25].entries()) {
    const t = 31.15 - u,
      foot = sill(f, t, ground) + 0.42,
      span = j === 1 ? 7.95 : 7.67
    f.plate(charcoal, t, foot + 1.864, 0.057, span + 0.21, 3.87)
    f.plate(colors[j + 2], t, foot + 1.864, 0.094, span, 3.72)
    const n = near ? 9 : 4
    for (let k = 0; k < n; k++) {
      const l = t + span * (k / n - 0.5),
        r = l + span / n
      const wave = (i: number) => 1.764 + Math.sin(i * 0.81 + j * 1.76) * 0.884
      f.g.quad(
        f.at(l, foot, 0.112),
        f.at(r, foot, 0.112),
        f.at(r, foot + wave(k + 1), 0.112),
        f.at(l, foot + wave(k), 0.112),
        colors[(j + k) % 3]
      )
      triangle(
        f.g,
        f.at(l, foot + wave(k), 0.126),
        f.at(r, foot + wave(k + 1), 0.126),
        f.at(k % 2 ? l : r, foot + 3.59, 0.126),
        k % 2 === 0 ? 0xe4ba68 : colors[(j + 3) % 6]
      )
    }
  }
}
function fifth(g: Batch, ground: Ground, near: boolean) {
  const { museum, phillips, hotel, westBar, eastBar, raised, wing } = fifthFront
  shell(g, museum, 0xe3dbcc, 0x9c9689)
  const red = 0x913c30
  for (const i of [0, 3]) {
    const f = side(g, museum, i),
      n = i === 0 ? 5 : 15
    for (let k = 0; k < n; k++) {
      const t = ((k + 0.5) * f.length) / n
      for (let j = 0; j < 2; j++) {
        const y = 24.27 + j * 3.606
        f.plate(red, t, y, 0.055, 2.29, 2.79)
        pane(f, 0x313e46, t, y, 0.09, 2.111, 2.603, 2, 278 + k * 3)
        f.plate(red, t, y - 1.422, 0.183, 2.49, 0.185)
        if (near) {
          f.plate(charcoal, t, y, 0.156, 0.108, 2.65)
          f.plate(charcoal, t, y + 0.427, 0.159, 2.12, 0.081)
        }
      }
    }
    for (const y of [22.39, 25.95, 29.56, 30.62]) f.box(red, f.m, y, 0.104, f.length + 0.31, 0.171, 0.33)
    f.plate(0xb77b60, f.m, 30.11, 0.052, f.length, 0.217)
    cornice(f, 30.96, near)
  }
  artwall(side(g, museum, 3), ground, near)
  shell(g, phillips, 0xc8a36d, 0x928879, true)
  const f = side(g, phillips, 3)
  const step = f.length / 5
  for (let i = 0; i < 5; i++) {
    const t = step * (i + 0.5)
    fan(f, t, 20.84, step - 0.597, 1.24, near, cream)
    for (const s of [-1, 1]) {
      const x = t + s * 0.994
      sash(f, x, 23.829, 1.374, 2.415, near, 517 + i * 4 + s)
      fan(f, x, 25.026, 1.397, 0.571, near, cream)
    }
    pier(f, cream, t - step * 0.484, 21.691, 26.537, 0.191, 0.234)
  }
  f.box(cream, f.m, 22.292, 0.192, f.length, 0.122, 0.434)
  f.box(0xc49e67, f.m, 27.235, -0.163, f.length, 1.107, 0.653)
  f.box(cream, f.m, 27.875, 0.099, f.length + 0.349, 0.187, 0.594)
  f.box(0xab7b4a, f.m, 28.163, -0.061, 5.77, 0.469, 0.426)
  f.plate(cream, f.m, 28.41, 0.188, 6.106, 0.117)
  cornice(f, 26.89, near)
  shell(g, hotel, 0xbf915b, 0x867d6c, true)
  const front = side(g, hotel, 3)
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 6; i++) {
      const t = (front.length * (i + 0.5)) / 6,
        y = 23.409 + j * 3.299
      sash(front, t, y, 1.116, 2.053, near, 817 + i * 2)
      fan(front, t, y + 1.033, 1.13, 0.306, near, 0xd6b883)
    }
  for (const y of [21.69, 25.023, 28.44])
    front.box(0xd4b07c, front.m, y, 0.118, front.length, 0.141, 0.337)
  cornice(front, 29.49, near)
  for (const q of [westBar, eastBar, raised, wing]) {
    shell(g, q, q === westBar ? 0x89705c : 0x977f69, 0x736c65, true)
    const f = side(g, q, 3)
    f.box(0x504b42, f.m, q[2] - 0.083, 0.112, f.length + 0.076, 0.181, 0.239)
  }
  const bar = side(g, westBar, 3)
  bar.box(bronze, bar.m, 20.831, 0.369, bar.length, 0.185, 0.729)
  const flat = side(g, eastBar, 3)
  flat.box(charcoal, flat.m, 20.86, 0.266, flat.length, 0.165, 0.547)
  const corner = side(g, eastBar, 2)
  for (let i = 0; i < 6; i++) {
    const t = ((i + 0.5) * corner.length) / 6
    const y = sill(corner, t, ground)
    pane(corner, 0x3f413b, t, y + 1.886, 0.057, corner.length / 6 - 0.842, 2.688, 3, 1172 + 3 * i)
    corner.plate(bronze, t, y + 2.45, 0.078, corner.length / 6 - 0.842, 0.086)
  }
  corner.box(bronze, corner.m, 21.16, 0.397, corner.length, 0.235, 0.923)
  if (near)
    for (const [f, t] of [
      [front, 1.86],
      [side(g, phillips, 3), 0.41],
      [side(g, frostBase.coffee, 0), 8.31],
    ] as const) {
      const y = sill(f, t, ground)
      f.box(champagne, t, y + 1.55, 0.39, 0.46, 0.558, 0.057)
      f.plate(charcoal, t, y + 1.55, 0.435, 0.408, 0.506)
      for (let i = 0; i < 5; i++) f.plate(0x998670, t, y + 1.41 + i * 0.065, 0.448, 0.303, 0.018)
    }
}

export function fourthEastExterior(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  lighting?: Batch
) {
  if (!isFourthEast(b.id)) return
  const start = g.uv.length
  garage(g, near, lighting)
  offices(g, lighting, near)
  crown(g, lighting, near)
  arcade(g, ground, near, lighting)
  fifth(g, ground, near)
  shops(g, ground, near, false, lighting)
  probeWindows(g, start, probe)
}
