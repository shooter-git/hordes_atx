import type { Building, Point } from './world'
import type { Batch } from './mesh'
import type { Planting } from './trees'
import { avenue as a, inAvenue } from './avenuePlan'
import { wall, type Face } from './frontage'
import { at, face, stone, arch, windows, type Ground } from './lavacaDetails'
import { lettering } from './rioLetters'
import { probeWindows } from './windowGrid'
import {
  celia,
  chimney,
  equipment,
  pediment,
  twins,
  hood,
  timber,
  bay,
  eave,
  ninthNorthPlates,
  ninthTop,
  type Flight,
  flights,
  height,
  stairPoint,
  gallery,
  rear,
  galleryH,
  rearH,
} from './ninthNorthPlan'
import { roofPlanes, distance, type Cut } from './roofPlanes'

const ivory = 0xe4dfd3,
  lime = 0xd1c9b8,
  coal = 0x303233,
  steel = 0x545853,
  bronze = 0x4d4139,
  brick = 0x985640,
  slate = 0x545354,
  white = 0xf2eee3,
  shadow = 0x262625
const local = (g: Batch, u: number, v: number, U: number, V: number) => wall(g, a(u, v), a(U, V), 0)

function roof(g: Batch, p: Point[], id: string, tone: number) {
  const color = id === bay ? 0x958e82 : id === timber ? 0x716965 : slate
  const cuts: Cut[] = []
  // The valley between perpendicular gables follows the difference in pitch.
  function ridge(x: number, z: number, sx: number, sz: number, Y: number, Z: number) {
    const y = eave(id)
    for (const i of [-1, 1]) {
      cuts.push([1, 0, x + (i * (Y - y)) / sx], [0, 1, z + (i * (Z - y)) / sz])
      for (const j of [-1, 1]) cuts.push([sx * i, -sz * j, Y - Z + sx * i * x - sz * j * z])
    }
    cuts.push([1, 0, x], [0, 1, z])
  }
  if (id === hood) {
    ridge(-691.12, 363.77, 0.53, 0.962, 30.14, 30.16)
    ridge(-691.12, 371.06, 0.53, 0.905, 30.14, 29.59)
  } else if (id === twins) {
    ridge(-670.62, 363.84, 0.906, 0.994, 28.64, 28.56)
    ridge(-674.64, 363.84, 0.844, 0.994, 28.53, 28.56)
    cuts.push([1, 0, -672.622])
  } else if (id === bay) {
    ridge(-688.94, 379.9, 0.956, 0.956, 33.1, 33.1)
    // Clip the high crossing ridges at both pitches of the lower east wing.
    const shallow = 31.23 - 0.19 * 683.8,
      steep = 31.49 - 0.91 * 684
    cuts.push([1, 0, (shallow - steep) / (0.19 - 0.91)])
    for (const [m, c] of [
      [0.19, shallow],
      [0.91, steep],
    ]) {
      cuts.push([1, 0, (c - eave(id)) / m])
      for (const s of [-0.956, 0.956]) {
        cuts.push([m - s, 0, c - 33.1 + s * 688.94], [m, -s, c - 33.1 - s * 379.9])
      }
    }
  } else if (id === pediment) {
    cuts.push([1, 0, -654.1], [1, 1, 373.72 - 654.1], [-1, 1, 373.72 + 654.1])
  } else cuts.push([0, 1, 379.12], [0, 1, 379.12 - 1.81 / 0.456])
  cutRoof(
    g,
    p,
    cuts,
    (q) => ninthTop(id, ...q),
    eave(id),
    color,
    tone,
    id === pediment ? lime : ivory,
    id === bay
  )
}

export function cutRoof(
  g: Batch,
  p: Point[],
  cuts: Cut[],
  fit: (q: Point) => number,
  sill: number,
  color: number,
  tone: number,
  trim: number,
  flush = false
) {
  for (const ring of roofPlanes(
    p.map((q) => inAvenue(...q)),
    cuts
  )) {
    const start = g.pos.length
    g.cap(
      ring.map((q) => a(...q)),
      0,
      color
    )
    for (const [i, l] of ring.entries()) {
      const r = ring[(i + 1) % ring.length]
      g.pos[start + 3 * i + 1] = fit(l)
      if (cuts.some((c) => !distance(c, l) && !distance(c, r))) continue
      const y = sill - 0.002
      if (Math.max(fit(l), fit(r)) <= y + 0.003) continue
      g.quad(at(...l, y), at(...r, y), at(...r, fit(r)), at(...l, fit(l)), tone)
      const f = wall(g, a(...l), a(...r), 0)
      const dy = fit(r) - fit(l)
      // Keep verge boards flush where the main roof overhangs the low gallery.
      if (flush && (Math.abs(l[0] + 691.03) < 0.001 || Math.abs(l[1] - 389.78) < 0.001)) continue
      f.box(
        trim,
        f.m,
        (fit(l) + fit(r)) / 2 - 0.035,
        0.046,
        Math.hypot(f.length, dy) + 0.015,
        0.097,
        0.17,
        0,
        Math.atan2(dy, f.length)
      )
    }
  }
}
function guard(f: Face, y: number, d: number, near: boolean, color = coal) {
  const n = Math.ceil(f.length / (near ? 0.98 : 2.2))
  for (let j = 0; j <= n; j++) f.box(color, (j * f.length) / n, y + 0.51, d, 0.043, 1.02, 0.043)
  for (let j = 0; j <= (near ? 6 : 1); j++)
    f.box(
      color,
      f.m,
      y + 0.12 + (0.89 * j) / (near ? 6 : 1),
      d,
      f.length + 0.04,
      j === (near ? 6 : 1) ? 0.054 : 0.021,
      0.043
    )
}
export function stairs(g: Batch, id: string, near: boolean, runs: Flight[] = flights) {
  for (const s of runs)
    if (s.id === id) {
      const step = s.run / s.n
      for (let i = 0; i < s.n; i++) {
        const f = wall(g, stairPoint(s, s.w / 2, step * i), stairPoint(s, -s.w / 2, step * i), 0)
        const h = height(s, i),
          floor = s.base - 0.38
        f.box(
          id === pediment ? brick : 0xa29c90,
          f.m,
          (h + floor) / 2,
          step / 2,
          f.length,
          h - floor,
          step
        )
        if (near)
          f.box(id === pediment ? 0xb96950 : lime, f.m, h - 0.023, step - 0.014, f.length, 0.051, 0.062)
      }
      if (s.n <= 3) continue
      for (const sign of [-1, 1]) {
        const t = (s.w / 2) * sign
        const f = wall(g, stairPoint(s, t, 0), stairPoint(s, t, s.run), 0)
        for (let i = 0; i <= s.n; i++)
          if (i === 0 || i === s.n || (near && i % 4 === 0))
            f.box(steel, step * i, height(s, i) + 0.39, 0, 0.052, 1.08, 0.052)
        const dy = s.base - s.top
        for (const y of near ? [0.46, 0.94] : [0.94])
          f.box(
            steel,
            f.m,
            s.top + dy / 2 + y,
            0,
            Math.hypot(s.run, dy) + 0.08,
            0.054,
            0.054,
            0,
            Math.atan2(dy, s.run)
          )
      }
    }
}

export function houseTrim(g: Batch, id: string, near: boolean) {
  function sash(f: Face, t: number, y: number, w: number, h: number, n = 2, c = ivory, modern = false) {
    const mid = y + h / 2
    f.plate(shadow, t, mid, 0.024, w + 0.18, h + 0.18)
    f.plate(c, t, mid, 0.036, w + 0.115, h + 0.115)
    windows(f, 0x435464, t, w, y, y + h, 0.05, n, 1, Math.floor(4 * t + y))
    if (!near) return
    for (let i = 1; i < n; i++) f.box(c, t - w / 2 + (w * i) / n, mid, 0.076, 0.072, h + 0.03, 0.082)
    f.plate(c, t, y + h * (modern ? 0.77 : 0.49), 0.089, w, 0.04)
    if (!modern && id !== pediment) {
      for (let j = 0; j < n; j++) f.plate(c, t + w * ((j + 0.5) / n - 0.5), mid, 0.07, 0.021, h)
      for (const k of [0.25, 0.75]) f.plate(c, t, y + h * k, 0.073, w, 0.018)
    }
    f.box(modern ? steel : lime, t, y - 0.078, 0.095, w + 0.29, 0.105, 0.226)
    f.box(c, t, y + h + 0.07, 0.072, w + 0.21, 0.099, 0.161)
  }
  function entrance(f: Face, t: number, y: number, w: number, h: number, finish: number, pair = false) {
    const n = pair ? 2 : 1
    f.box(ivory, t, y + h / 2, 0.043, w + 0.29, h + 0.18, 0.15)
    for (let i = 0; i < n; i++) {
      const x = t - w / 2 + ((i + 0.5) * w) / n
      f.plate(finish, x, y + h / 2, 0.13, w / n - 0.017, h)
      f.plate(0x29343a, x, y + h * 0.68, 0.14, w / n - 0.17, h * 0.54)
      if (near) {
        f.box(0xa4865e, x + (i ? -0.31 : 0.31), y + 0.98, 0.181, 0.038, 0.28, 0.091)
        for (const j of [-1, 1])
          f.plate(shadow, x + ((j * w) / n) * 0.214, y + 0.43, 0.146, (w / n) * 0.35, 0.54)
        for (const j of [0.59, 0.768]) f.plate(finish, x, y + h * j, 0.15, w / n - 0.17, 0.037)
        f.plate(finish, x, y + h * 0.68, 0.153, 0.032, h * 0.54)
      }
    }
  }
  function hoodRoof(f: Face, t: number, y: number, w: number, d: number, rise: number, c: number) {
    const e = f.at(t - w / 2, y, d),
      l = f.at(t + w / 2, y, d),
      top = f.at(t, y + rise, d)
    const k = g.pos.length / 3
    for (const a of [e, l, top]) g.vertex(...a, ivory)
    g.idx.push(k, k + 1, k + 2)
    for (const sign of [-1, 1]) {
      const slant = Math.atan2(rise, w / 2) * -sign
      f.box(
        c,
        t + (sign * w) / 4,
        y + rise / 2,
        d / 2,
        Math.hypot(w / 2, rise) + 0.15,
        0.108,
        d + 0.15,
        0,
        slant
      )
      if (near)
        f.box(
          white,
          t + (sign * w) / 4,
          y + rise / 2 - 0.082,
          d,
          Math.hypot(w / 2, rise) + 0.12,
          0.092,
          0.07,
          0,
          slant
        )
    }
    f.box(ivory, t, y - 0.066, d / 2, w, 0.201, d + 0.1)
    if (near) f.box(0xb7b29f, t, y - 0.037, d + 0.063, w + 0.08, 0.057, 0.054)
  }
  return { sash, entrance, hoodRoof }
}
export function ninthNorth(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  light?: Batch
) {
  const { id } = b,
    start = g.uv.length,
    plates = ninthNorthPlates(b),
    p = plates[0][0],
    Y = eave(id)
  const box = (color: number, u: number, v: number, y: number, w: number, d: number, h: number) =>
    g.box(color, ...at(u, v, y), w, h, d, -0.306)
  const { sash, entrance, hoodRoof } = houseTrim(g, id, near)
  function balcony(f: Face, t: number, y: number, w: number, d: number) {
    const l = t - w / 2,
      r = t + w / 2
    f.box(0x9e978a, t, y - 0.105, d / 2, w, 0.205, d + 0.035)
    f.box(steel, t, y - 0.075, d, w + 0.038, 0.14, 0.071)
    const count = near ? 6 : 1
    for (let k = 0; k <= count; k++) {
      const h = y + 0.12 + (0.91 * k) / count
      f.box(coal, t, h, d - 0.046, w - 0.047, k === count ? 0.061 : 0.023, 0.04)
      if (near || k === count)
        for (const x of [l + 0.04, r - 0.04]) f.box(coal, x, h, d / 2, 0.04, 0.035, d - 0.071)
    }
    for (let i = 0; i <= 3; i++)
      f.box(coal, l + 0.04 + ((w - 0.08) * i) / 3, y + 0.51, d - 0.044, 0.05, 1.04, 0.058)
  }
  function apartments() {
    for (const [i] of p.entries()) {
      const f = face(g, p, i),
        corner = i === 12 || i === 13,
        front = corner || i === 10 || i === 15
      stone(f, 0xb9ad99, 18.68, 23.07)
      stone(f, 0x885541, 23.07, corner ? Y : 26.34, true)
      if (!corner) f.plate(0xdfd4bf, f.m, (Y + 26.34) / 2, 0, f.length, Y - 26.34)
      f.box(lime, f.m, Y - 0.06, 0, f.length + 0.09, 0.156, 0.23)
      if (f.length < 2.9) continue
      f.box(0xae9880, f.m, 23.082, 0.045, f.length, 0.13, 0.136)
      if (i === 12 || i === 13 || i === 15 || i === 10) {
        const t = i === 10 ? 17.94 : f.m
        const w = i === 10 ? 5.93 : f.length + 0.75
        f.box(coal, t, 26.24, 0.52, w, 0.151, 1.29)
        if (near)
          for (let j = 0.25; j < w - 0.1; j += 0.397)
            f.box(steel, t - w / 2 + j, 26.134, 0.563, 0.08, 0.112, 1.36)
      }
      if (corner) {
        const t = i === 12 ? f.length - 2.42 : 2.42
        f.box(steel, t, 31.21, 0.092, 4.84, 9.82, 0.21)
        for (let row = 0; row < 3; row++) {
          const y = 26.58 + 3.31 * row
          windows(f, 0x526371, t, 4.71, y, y + 2.59, 0.229, 4, 1, 31 + row)
          for (let j = -2; j <= 2; j++) f.box(0x88867e, t + j * 1.17, y + 1.29, 0.242, 0.071, 2.65, 0.104)
          f.plate(0x9e998d, t, y + 2.01, 0.256, 4.71, 0.057)
          f.box(0x777973, t, y + 2.89, 0.22, 4.82, 0.42, 0.095)
        }
        arch(f, t, 35.77, 2.32, 0.57, 0.12, 0.284, 0xb79b83)
        if (near)
          for (let j = -1; j <= 1; j++) f.plate(steel, t + j * 1.17, 36, 0.297, 0.062, j ? 0.48 : 0.64)
      }
      if (i === 10) {
        entrance(f, 18, 20.64, 2.27, 2.38, coal, true)
        if (near) lettering(f, '908', 18, 23.365, 0.201, 0.259, ivory)
        f.box(lime, 18, 23.87, 0.155, 3.24, 0.36, 0.419)
        for (const t of [16.57, 19.43]) f.box(lime, t, 22.11, 0.12, 0.35, 3.39, 0.32)
        windows(f, 0x394450, 18, 2.18, 23.08, 23.57, 0.171, 2)
        if (near && light) f.plate(0xffcd90, 18, 23.742, 0.384, 1.15, 0.067, light)
      }
      if (i === 12 || i === 13 || i === 10) {
        const vents =
          i === 10 ? [1.5, 3.4, 13.39, 15.17] : i === 12 ? [2, 4, 7.4, 9.4, 13.25, 15.25] : [1.5, 3.5]
        for (const t of vents) {
          f.plate(shadow, t, 22.19, 0.046, 1.26, 0.57)
          arch(f, t, 22.475, 0.63, 0.32, 0.123, 0.055, lime, 9)
          if (near)
            for (let j = -2; j <= 2; j++) f.plate(steel, t + j * 0.215, 22.232, 0.075, 0.035, 0.712)
        }
      }
      const n = Math.max(1, Math.floor(f.length / 4))
      const stacks =
        i === 15
          ? [2.5, 6.76, 11.61, 16.41, 20.81]
          : i === 10
            ? [2.88, 9.33, 14, 18]
            : i === 12
              ? [1.8, 7.31, 10.19]
              : i === 13
                ? [6.75]
                : Array.from({ length: n }, (_, j) => (f.length * (j + 0.5)) / n)
      for (const [j, t] of stacks.entries()) {
        const deck = (i === 15 && j % 2 === 0) || (i === 10 && j === 1) || i === 13
        if (i !== 10 || j !== 3) sash(f, t, 24.04, Math.min(1.72, f.length - 0.54), 1.51, 2, steel, true)
        for (let k = 0; k < 3; k++) {
          const y = 26.51 + 3.31 * k
          const w = deck ? 2.81 : corner ? 1.33 : Math.min(2.16, f.length - 0.64)
          sash(f, t, y + (deck ? 0.04 : 0.54), w, deck ? 2.49 : 1.98, deck ? 3 : 2, steel, true)
          if (deck) balcony(f, t, y, i === 13 ? 3.13 : 3.73, i === 13 ? 1.14 : 1.57)
          else if (((i === 10 && j === 3) || (i === 15 && j === 1)) && near)
            balcony(f, t, y + 0.37, 2.47, 0.297)
        }
      }
      if (near && front)
        for (const t of [0.18, f.length - 0.18]) {
          if (corner) continue
          f.box(0xafaa9a, t, 29.66, 0.05, 0.091, 13.1, 0.106)
        }
    }
    // The two glazing systems return onto a common corner mullion.
    g.box(0x5f615c, p[13][0], 31.245, p[13][1], 0.608, 9.92, 0.614, -0.306)
    g.cap(p, Y, 0xccc9bb)
    for (const [r, lo, y] of plates.slice(1, 3)) {
      g.cap(r, y, 0xe4e1d5)
      for (let i = 0; i < r.length; i++) stone(face(g, r, i), 0xaba798, lo!, y)
    }
    for (const u of [-630.91, -627.99])
      for (const v of [372.48, 375.61, 378.74]) {
        box(steel, u, v, 38.137, 1.47, 1.48, 0.23)
        box(0x36434b, u, v, 38.27, 1.32, 1.33, 0.065)
        if (near) box(0xa8acab, u, v, 38.31, 0.061, 1.38, 0.047)
      }
    for (const [u, v, n, horizontal] of equipment) {
      const len = n * 1.55
      box(
        0x8b8980,
        u + (horizontal * (len - 1.55)) / 2,
        v + ((1 - horizontal) * (len - 1.55)) / 2,
        36.69,
        horizontal ? len : 1.54,
        horizontal ? 1.56 : len,
        0.221
      )
      for (let j = 0; j < n; j++) {
        const x = u + horizontal * j * 1.55,
          z = v + (1 - horizontal) * j * 1.55
        box(0xbbb9af, x, z, 37.24, 1.12, 1.17, 0.939)
        if (near) g.cyl(steel, ...at(x, z, 37.73), 0.444, 0.06, 0, 0, 8)
      }
    }
    box(lime, -633.55, 355.745, 21.43, 21.06, 1.59, 2.22)
    box(lime, -622.07, 356.125, 21.43, 1.911, 0.89, 2.22)
    guard(local(g, -644.08, 354.95, -623.02, 354.95), 22.54, 0, near)
    guard(local(g, -644.08, 354.95, -644.08, 356.51), 22.54, 0, near)
  }
  function colonial() {
    const f = face(g, p, 1)
    for (const t of [2.44, f.m, f.length - 2.44]) {
      sash(f, t, 26.15, 1.89, 1.68)
      if (t !== f.m) sash(f, t, 23.36, 1.89, 1.77)
      if (near)
        for (const y of t === f.m ? [27.96] : [25.26, 27.96])
          for (let i = -8; i <= 8; i++)
            f.plate(i % 3 ? 0xaa6750 : 0x8d4630, t + i * 0.13, y, 0.031, 0.119, 0.204)
    }
    for (let j = -2; j <= 2; j++) {
      const h = 29.81 - 0.48 * Math.abs(j)
      f.box(brick, f.m + 2.63 * j, (h + 28.27) / 2, 0.023, 2.63, h - 28.27, 0.252)
      f.box(lime, f.m + 2.63 * j, h, 0.026, 2.72, 0.128, 0.293)
    }
    box(0xac624c, -654.125, 361.955, 22.14, 8.43, 1.43, 1.04)
    entrance(f, f.m, 22.66, 2.42, 2.32, bronze, true)
    if (near) lettering(f, '605', f.m, 25.696, 1.632, 0.151, bronze)
    hoodRoof(f, f.m, 25.37, 4.55, 1.61, 0.914, ivory)
    for (const s of [-1, 1]) {
      const u = -654.16 + s * 1.88
      g.cyl(white, ...at(u, 361.46, 23.97), 0.149, 2.62, 0, 0, near ? 16 : 8)
      for (const y of [22.76, 25.13]) {
        box(ivory, u, 361.46, y, 0.41, 0.41, 0.19)
        if (near) g.cyl(lime, ...at(u, 361.46, y + (y < 23 ? 0.12 : -0.12)), 0.179, 0.076)
      }
    }
    for (let i = 0; i < 4; i++) box(white, -650.87, 361.602 + i * 0.122, 23.11, 1.53, 0.106, 0.052)
    for (let i = 0; i < 3; i++) box(white, -650.87, 362.01, 23.27 + i * 0.134, 1.53, 0.069, 0.113)
    for (const u of [-651.5, -650.24])
      for (const v of [361.61, 362.01]) box(ivory, u, v, 22.9, 0.094, 0.092, 0.46)
    if (near && light) f.plate(0xffcc8a, f.m, 25.067, 0.148, 0.35, 0.11, light)
  }
  function cottages() {
    const small = id === hood,
      f = face(g, p, small ? 0 : 1),
      H = small ? 24.76 : 23.83
    if (small) {
      for (const t of [2.38, 8.59]) sash(f, t, 25.41, 2.05, 1.61, 2, bronze)
      entrance(f, 5.46, H, 1.16, 1.91, 0x6b4030)
      arch(f, 5.46, H + 1.921, 0.58, 0.475, 0.123, 0.155, ivory)
      hoodRoof(f, 5.46, 27.37, 2.32, 1.16, 0.724, 0x964132)
      sash(f, 5.16, 28.31, 0.877, 0.79, 2, bronze)
    } else {
      sash(f, 3.12, 24.45, 2.87, 1.37, 3, bronze)
      sash(f, 3.18, 26.54, 1.12, 0.84, 2, bronze)
      const door = face(g, p, 3)
      entrance(door, 3.24, H, 1.13, 2.01, 0x514038)
      sash(door, 1.08, 24.49, 1.14, 1.39, 1, bronze)
      door.box(slate, 3.16, 26.13, 0.64, 4.27, 0.17, 1.43, -0.18)
      door.box(ivory, 3.16, 25.96, 1.32, 4.35, 0.122, 0.15)
      for (const x of [2.19, 4.29]) door.box(ivory, x, 25.43, 0.359, 0.114, 1.19, 0.126, -0.64)
    }
    const [x, v, y] = chimney(id)
    box(0xa18a74, x, v, (H + y) / 2, 0.839, 1.07, y - H)
    box(lime, x, v, y, 0.948, 1.17, 0.181)
    box(steel, x, v, y + 0.176, 0.678, 0.89, 0.205)
  }
  function porch() {
    for (const [ring, y, c] of [
      [gallery, galleryH, 0x9b8c7d],
      [rear, rearH, 0x827266],
    ] as const) {
      const pts = ring.map((q) => a(...q))
      g.cap(pts, y, c)
      for (let i = 0; i < pts.length; i++) {
        const f = face(g, pts, i)
        stone(f, 0x887a69, y - 1.64, y)
        f.box(ivory, f.m, y - 0.066, 0.02, f.length, 0.148, 0.102)
        if (ring === gallery) {
          f.box(ivory, f.m, 27.495, 0, f.length, 0.33, 0.24)
          if (near) f.box(lime, f.m, 27.58, 0, f.length, 0.058, 0.33)
        } else if ([1, 3, 5, 6, 7, 8].includes(i)) guard(f, y, 0, near, bronze)
      }
      if (ring === gallery) {
        g.cap(pts, 27.66, slate)
        g.cap([...pts].reverse(), 27.33, ivory)
      }
    }
    for (const v of [384.47, 387.1, 390.74]) {
      box(white, -694.04, v, 25.943, 0.213, 0.213, 2.846)
      for (const y of [24.687, 27.17]) box(ivory, -694.04, v, y, 0.312, 0.312, 0.31)
    }
    for (const [u, v, U, V] of [
      [-694.22, 384.36, -694.22, 390.8],
      [-694.27, 390.8, -687.17, 390.91],
      [-676.53, 376.64, -676.57, 381.35],
      [-676.57, 382.78, -676.6, 384.1],
    ]) {
      const f = local(g, u, v, U, V),
        y = u < -690 ? galleryH : rearH
      f.box(ivory, f.m, y + 0.95, 0, f.length, 0.087, 0.124)
      f.box(lime, f.m, y + 0.116, 0, f.length, 0.068, 0.091)
      const n = Math.ceil(f.length / (near ? 0.153 : 0.725))
      for (let j = 0; j <= n; j++) f.box(ivory, (j * f.length) / n, y + 0.525, 0, 0.049, 0.791, 0.047)
    }
    const front = face(g, p, 5)
    entrance(front, 1.08, galleryH, 1.23, 2.41, bronze)
    if (near) lettering(front, '907', 1.08, 27.151, 0.088, 0.149, bronze)
    sash(front, 4.65, 25.16, 1.1, 1.847, 1)
    const back = face(g, p, p.length - 1)
    entrance(back, 1.45, rearH, 1.1, 2.26, bronze)
    for (const t of [1.46, 4.04, 6.19]) sash(back, t, 27.74, 1.01, 1.866, 1)
    for (const t of [4.04, 6.19]) sash(back, t, 24.58, 1.01, 1.866, 1)
    for (const t of [1.08, 4.65]) sash(front, t, 28.05, 1.1, 1.67, 1)
    const west = face(g, p, 3)
    for (const x of [1.48, 3.46, 5.44]) {
      for (const y of [25.08, 27.98]) {
        west.box(0xc7c4b6, x, y + 0.81, 0.148, 1.965, 2.845, x === 3.46 ? 0.745 : 0.45)
        const d = x === 3.46 ? 0.525 : 0.379
        windows(
          wall(
            g,
            ...([x - 0.58, x + 0.58].map((t) => {
              const [X, , Z] = west.at(t, 0, d)
              return [X, Z] as Point
            }) as [Point, Point]),
            0
          ),
          0x41505a,
          0.58,
          1.16,
          y,
          y + 1.653,
          0.02,
          1
        )
        west.box(ivory, x, y - 0.044, d, 1.4, 0.119, 0.16)
        for (const i of [-1, 1]) west.box(white, x + 0.606 * i, y + 0.835, d, 0.078, 1.76, 0.105)
        west.plate(ivory, x, y + 0.821, d + 0.061, 1.18, 0.057)
      }
    }
    west.box(ivory, 3.46, 29.889, 0.29, 6.111, 0.29, 0.823)
  }
  stairs(g, id, near)
  if (id === celia) apartments()
  else {
    const color =
      id === bay
        ? 0xc3c2b7
        : id === pediment
          ? brick
          : id === timber
            ? 0xb3a38d
            : id === hood
              ? 0xd8cbb8
              : ivory
    const floor =
      id === bay ? 24.54 : id === pediment ? 22.66 : id === hood ? 24.76 : id === timber ? 22.4 : 23.83
    const low = Math.min(...p.map((q) => ground(...q))) - 0.8
    for (let i = 0; i < p.length; i++) {
      const f = face(g, p, i)
      stone(f, 0x8d8274, low, floor - 0.129)
      if (id === pediment) stone(f, color, floor - 0.129, Y, true)
      else f.plate(color, f.m, (Y + floor - 0.129) / 2, 0, f.length, Y - floor + 0.129)
      f.box(id === pediment ? lime : ivory, f.m, Y - 0.063, 0, f.length + 0.139, 0.196, 0.26)
      if (near) {
        f.box(lime, f.m, floor - 0.118, 0, f.length, 0.096, 0.108)
        if (id === bay || id === timber)
          for (let y = floor + 0.07; y < Y - 0.2; y += 0.161)
            f.plate(id === bay ? 0xaaa99f : 0x8e7d67, f.m, y, 0.009, f.length, 0.021)
      }
      if (
        f.length < 2.97 ||
        (id === bay && [3, 5, p.length - 1].includes(i)) ||
        (id === pediment && i === 1) ||
        (id === hood && i === 0) ||
        (id === twins && (i === 1 || i === 3))
      )
        continue
      if (id === timber && i === 3) {
        for (const t of [1.79, 5.18]) {
          f.box(bronze, t, 23.48, 0.043, 3.17, 2.39, 0.125)
          for (let j = 0; j < 5; j++) f.plate(0x8a755f, t, 22.59 + j * 0.439, 0.12, 3.06, 0.402)
        }
        continue
      }
      const n = Math.max(1, Math.floor(f.length / (id === bay ? 2.62 : 3.6)))
      for (let j = 0; j < n; j++) {
        const t = (f.length * (j + 0.5)) / n
        const narrow = id === bay || id === timber
        sash(
          f,
          t,
          floor + 0.618,
          narrow ? 1.068 : 1.73,
          id === timber ? 0.896 : id === bay ? 1.768 : 1.397,
          narrow ? 1 : 2,
          id === hood || id === twins ? bronze : ivory
        )
        if (id === pediment || id === bay)
          sash(f, t, floor + 3.501, narrow ? 1.068 : 1.73, 1.644, narrow ? 1 : 2)
      }
    }
    roof(g, p, id, color)
    if (id === pediment) colonial()
    else if (id === bay) porch()
    else if (id !== timber) cottages()
  }
  probeWindows(g, start, probe)
}
export function ninthHedges(plants: Pick<Planting, 'shrub'>, ground: Ground) {
  for (const [x, z, n, dx, dz] of [
    [-660.68, 360.47, 7, 0.65, 0],
    [-651.71, 360.49, 7, 0.65, 0],
    [-660.76, 359.72, 6, 0, 0.732],
    [-651.33, 359.76, 6, 0.689, 0],
    [-673.03, 358.64, 9, 0.658, 0],
    [-679.61, 359.48, 4, 0.622, 0],
    [-693.32, 374.97, 10, 0.687, 0],
    [-694.95, 385.03, 8, 0, 0.684],
    [-647.08, 363.01, 12, 0, 0.729],
    [-696.35, 358.84, 5, 0.693, 0],
    [-689.79, 358.74, 5, 0.684, 0],
  ]) {
    for (let i = 0; i < n; i++) {
      const u = x + i * dx,
        v = z + i * dz
      plants.shrub(
        at(u, v, ground(...a(u, v)) - 0.052),
        0.45 + 0.054 * Math.sin(i * 7),
        0.687 + 0.064 * Math.cos(i * 5)
      )
    }
  }
}
