import type { Building } from './world'
import type { Batch } from './mesh'
import type { Face } from './frontage'
import { face, windows, shelf, sillLevel, pier, type Pass, type Ground } from './lavacaDetails'
import { parkingPoint, parkingSites } from './parkingSites'
import { slabThickness } from './parkingPlan'
import { probeWindows } from './windowGrid'
import { lettering } from './rioLetters'
import { earlePlates, mainRoof, eastRoof } from './earlePlan'

const ivory = 0xe8e9e4,
  silver = 0xbfc8c8,
  corner = 0x8a9898
const basalt = 0x343a3c,
  shadow = 0x242e34,
  stone = 0xc8b399
const teal = 0x527785,
  pale = 0x65848d,
  pewter = 0x66777a
const podium = 38.07

// The completed southwest corner shows alternating glass and narrow
// white blades. The last floor at the corner has a clear glass reveal.
function fin(o: Pass, f: Face, t: number, h: number, amount: number, foot = podium) {
  const a = t - 0.055,
    b = t + 0.055
  const front = amount + 0.079
  for (const x of [a, b]) {
    const side = x === a ? 0xc1cbcb : 0xd3d9d6
    f.g.quad(
      f.at(x, foot, 0.076),
      f.at(x, foot, front),
      f.at(x, h, front),
      f.at(x, h, 0.076),
      side,
      1,
      1,
      0.82
    )
  }
  f.plate(ivory, t, (h + foot) / 2, front, 0.11, h - foot)
  for (const y of [foot, h])
    f.g.quad(f.at(a, y, 0.076), f.at(b, y, 0.076), f.at(b, y, front), f.at(a, y, front), silver)
  if (!o.near) return
  for (let y = podium + 4.394; y < h - 0.1; y += 4.394) {
    if (y < foot) continue
    f.plate(corner, t, y, front + 0.004, 0.112, 0.038)
    f.g.quad(
      f.at(a - 0.003, y, 0.08),
      f.at(a - 0.003, y, front),
      f.at(a - 0.003, y + 0.031, front),
      f.at(a - 0.003, y + 0.031, 0.08),
      corner
    )
  }
}
function offices(o: Pass, f: Face, n: number, top: number, side: number) {
  const tall = top === mainRoof
  const floors = tall ? 5 : 4
  const pitch = (top - podium) / floors,
    w = f.length / n
  const street = side === 4 || side === 5
  for (let j = 0; j < floors; j++) {
    const base = podium + j * pitch
    f.plate(street ? 0x82989d : 0x7d8787, f.m, base + pitch / 2, 0.022, f.length, pitch)
    windows(
      f,
      j === floors - 1 ? 0x395969 : j % 2 ? teal : pale,
      f.m,
      f.length,
      base + 0.22,
      base + pitch - 0.43,
      0.05,
      n,
      1,
      side * 113 + j * 21
    )
    f.plate(0x92a9ae, f.m, base + pitch - 0.218, 0.065, f.length, 0.376)
    f.plate(silver, f.m, base + 0.029, 0.092, f.length, 0.075)
    if (o.near) {
      f.plate(ivory, f.m, base + pitch - 0.44, 0.094, f.length, 0.052)
      f.plate(corner, f.m, base + 0.228, 0.085, f.length, 0.036)
      f.plate(0x3a5158, f.m, base + pitch - 0.125, 0.081, f.length, 0.042)
    }
  }
  const height = top - podium
  for (let k = 0; k <= n; k++) {
    const t = k * w
    const last = k === 0 || k === n
    f.plate(last ? silver : corner, t, podium + height / 2, 0.088, last ? 0.126 : 0.054, height)
    if (last) continue
    if (street) {
      const edge = side === 4 ? n - k : k
      // Keep the west bay and the stone name wall clear.
      if (side === 4 && k > 8 && k < 12) continue
      fin(
        o,
        f,
        t,
        top - (edge <= 5 ? pitch : 0),
        side === 4 ? 0.58 : 0.43,
        side === 5 && t > f.length - 9.44 ? 42.79 : podium
      )
    } else if (side === 7 && k % 2 === 0) fin(o, f, t, top - 0.1, 0.353)
  }
  shelf(f, ivory, f.m, f.length, top - 0.112, 0.112, 0.118, corner)
  if (side === 4) {
    const t = w * 10,
      h = height - pitch
    shelf(f, basalt, t, 4 * w, podium, h, 0.646, shadow)
    windows(f, 0x416276, t, 4 * w - 0.13, podium + 0.074, podium + h - 0.09, 0.682, 4, 4, 54)
    for (let k = -2; k <= 2; k++) f.plate(pewter, t + k * w, podium + h / 2, 0.689, 0.086, h)
    for (let j = 1; j < 4; j++) f.plate(pewter, t, podium + j * pitch, 0.697, w * 4, 0.087)
  }
}
// The glass pane meets its own highest sidewalk point, so a single
// uphill corner cannot be submerged by the fall towards Eleventh.
function baseGlass(o: Pass, f: Face, l: number, r: number, count: number, phase: number) {
  const w = (r - l) / count
  for (let i = 0; i < count; i++) {
    const t = l + (i + 0.5) * w
    const sill = sillLevel(f, t, w, o.ground) + 0.17
    const h = podium - sill
    f.plate(basalt, t, (sill + 29) / 2, 0.023, w, sill - 29)
    f.plate(shadow, t, sill + h / 2, 0.024, w, h)
    windows(f, 0x50757a, t, w - 0.047, sill, podium - 0.066, 0.054, 1, 1, phase + i)
    f.plate(0x465758, t - w / 2, sill + h / 2, 0.092, 0.043, h)
    if (o.near) {
      f.plate(0x253c40, t, sill + h * 0.251, 0.087, w, 0.069)
      f.plate(0x9eacaa, t, sill - 0.061, 0.073, w, 0.115)
      f.plate(0x779595, t, podium - 0.129, 0.079, w, 0.118)
    }
  }
}
function surround(o: Pass, f: Face, x: number, y: number, w: number, h: number, d: number) {
  f.box(basalt, x, y + h / 2, d, w, h, 0.109)
  f.plate(0x41555a, x, y + h / 2, d + 0.061, w - 0.12, h - 0.11)
  if (!o.near) return
  f.plate(silver, x, y + 0.101, d + 0.074, w - 0.11, 0.096)
  f.plate(pewter, x, y + h * 0.5, d + 0.072, 0.071, h - 0.06)
  for (const t of [x - 0.132, x + 0.132]) f.box(silver, t, y + 1.16, d + 0.134, 0.034, 0.643, 0.114)
}
function entrance(o: Pass, f: Face) {
  const w = f.length,
    center = 4.18
  const sill = sillLevel(f, center, 5.96, o.ground) + 0.046
  baseGlass(o, f, 0, w, 11, 89)
  shelf(f, basalt, center, 5.92, 30, sill - 30, 0.27)
  shelf(f, 0x999389, center, 5.98, sill - 0.117, 0.117, 0.434)
  // Overlapping door surround and insulated transom are set forward of
  // the curtain wall, under the recessed wing's light soffit.
  f.box(shadow, center, (podium + sill) / 2, 0.158, 5.92, podium - sill, 0.117)
  windows(f, teal, center, 5.82, sill + 2.585, podium - 0.209, 0.22, 4, 1, 28)
  for (const side of [-1, 1]) {
    surround(o, f, center + side * 1.24, sill, 2.36, 2.531, 0.248)
    f.plate(silver, center + side * 2.76, sill + 1.284, 0.265, 0.311, 2.498)
  }
  shelf(f, pewter, center, 7.357, sill + 3.095, 0.184, 2.475, 0xb9b3a6)
  f.plate(silver, center, sill + 3.202, 2.485, 7.356, 0.142)
  if (o.near) {
    for (let i = -2; i <= 2; i++) {
      const x = center + i * 1.416
      f.box(corner, x, sill + 3.07, 1.25, 0.049, 0.061, 2.38)
      f.plate(0xfff0ce, x, sill + 3.045, 2.296, 0.761, 0.055, o.light ?? o.g)
    }
    lettering(f, '416', center, sill + 2.853, 0.245, 0.227, ivory)
  }
}
function monument(o: Pass, f: Face) {
  const w = 9.324,
    t = f.length - w / 2 - 0.12,
    top = 42.68
  // The county photograph shows dry horizontal courses and brushed
  // metal letters on a pale vertical panel in front of the south glass.
  shelf(f, shadow, t - 0.084, w + 0.187, 30, top - 29.89, 0.355)
  shelf(f, stone, t, w, 30, top - 30, 0.493)
  const low = sillLevel(f, t, w, o.ground)
  f.plate(0xdbc8ad, t, low + 2.03, 0.507, w, 3.72)
  for (let j = 0; j < 8; j++) f.plate(0xa39280, t, 31.77 + j * 1.49, 0.511, w, 0.019)
  if (o.near) {
    let y = 31.77
    for (let j = 0; y < top - 0.04; j++) {
      y += [0.194, 0.296, 0.087, 0.172, 0.392][j % 5]
      if (y > top) break
      f.plate(0xa6927d, t, y, 0.519, w, 0.011)
      if (j % 4 === 2)
        for (let k = 1; k < 4; k++)
          f.plate(
            0xb8a48d,
            t + w * (k / 4 - 0.5) + ((j % 3) - 1) * 0.44,
            y - 0.32,
            0.52,
            0.016,
            0.61
          )
    }
    const sign = (x: number, y: number, d: number, c: number) => {
      // Close the final C with a squared return to form a G.
      const h = 0.397
      lettering(f, 'RONALD EARLE BUILDIN', x - h / 2, y, d, h, c)
      lettering(f, 'C', x + h * 10, y, d, h, c)
      f.plate(c, x + h * (10 + 0.177), y - 0.015, d, h * 0.35, 0.049)
      f.plate(c, x + h * (10 + 0.329), y - 0.08, d, 0.049, 0.174)
    }
    sign(t + 0.026, low + 2.16, 0.532, 0x4f453d)
    sign(t, low + 2.2, 0.558, 0xefece5)
    lettering(f, '416 WEST 11TH STREET', t + 1.91, low + 1.79, 0.555, 0.213, 0x625e56)
    f.plate(0xbeb5a4, t, low + 0.553, 0.523, w, 0.08)
  }
}

// Place the opening from the same surveyed gate as parking movement.
// The shared parking pass adds the curb and the hazard edges near players.
function drive(o: Pass, f: Face) {
  const site = parkingSites.find((p) => p.id === o.b.id)!
  const [x, z] = parkingPoint(site, site.gate, 0),
    [a, b] = o.b.p[4]
  const t = Math.hypot(x - a, z - b),
    half = site.span / 2
  const cap = o.ground(x, z) + site.rise - slabThickness
  const band = (l: number, r: number) => {
    const w = r - l,
      m = (l + r) / 2
    f.plate(0xa8a296, m, (podium + 29) / 2, 0.04, w, podium - 29)
    for (let i = 0; i < 4; i++) f.plate(0x827e77, m, podium - 0.58 - i * 1.17, 0.051, w, 0.029)
  }
  band(0, t - half)
  band(t + half, 17.6)
  baseGlass(o, f, 17.6, f.length, 19, 325)
  for (const s of [-1, 1]) {
    const edge = t + s * (half + 0.235)
    pier(f, pewter, edge, 0.448, 30, podium, 0.109)
    f.box(shadow, edge, cap - 0.13, -0.195, 0.444, 0.419, 0.633)
    if (o.near) {
      f.box(basalt, edge + s * 0.44, cap - 0.68, 0.132, 0.18, 0.556, 0.131)
      f.plate(0xffe8b7, edge + s * 0.44, cap - 0.88, 0.204, 0.162, 0.085, o.light ?? o.g)
    }
  }
  shelf(f, basalt, t, site.span, cap, podium - cap, 0.116)
  f.box(0x7a7a76, t, cap + 0.32, -0.231, site.span, 0.64, 0.448)
  for (let i = 0; i < 5; i++)
    f.plate(0x586362, t, cap + 0.507 + i * 0.151, 0.129, site.span - 0.22, 0.036)
}
function rear(o: Pass, f: Face) {
  f.plate(0xa49e91, f.m, (podium + 29) / 2, 0.022, f.length, podium - 29)
  const count = Math.max(1, Math.floor(f.length / 3.18)),
    w = f.length / count
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) * w,
      sill = sillLevel(f, x, w - 0.26, o.ground)
    const h = podium - sill
    f.plate(0x716f66, x - w / 2, sill + h / 2, 0.026, 0.046, h)
    if (h < 1.96 || f.length < 2.8) continue
    f.plate(0x363f41, x, podium - 0.936, 0.065, w - 0.38, 1.162)
    if (o.near)
      for (let j = 0; j < 8; j++)
        f.plate(0x6f797b, x, podium - 0.461 - j * 0.133, 0.084, w - 0.39, 0.044)
  }
}
export function earle(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  light?: Batch
) {
  const q = earlePlates(b)
  if (!q.length) return
  const o = { b, g, ground, near, light }
  const start = g.uv.length
  const [tower, wing] = q
  for (const [p, , y] of [tower, wing]) {
    g.cap(p, y, 0xa39f94)
    if (!near) continue
    // Narrow roof seams and the edge flashing are an interpretation.
    // No equipment positions can be read from the excavation flight.
    for (let i = 0; i < p.length; i++) {
      const f = face(g, p, i)
      if (f.length < 2) continue
      const inset = 0.39
      g.quad(
        f.at(0.55, y + 0.016, -inset),
        f.at(f.length - 0.55, y + 0.016, -inset),
        f.at(f.length - 0.55, y + 0.016, -0.536),
        f.at(0.55, y + 0.016, -0.536),
        0x776f65
      )
    }
    const f = face(g, p, 0),
      n = Math.floor(f.length / 1.49)
    const length = p === tower[0] ? 23.1 : 42.04
    for (let i = 1; i < n; i++) {
      const x = (i * f.length) / n
      const end = p === wing[0] && x > 13.5 ? 13.56 : length
      g.quad(
        f.at(x, y + 0.012, -0.58),
        f.at(x + 0.027, y + 0.012, -0.58),
        f.at(x + 0.027, y + 0.012, -end),
        f.at(x, y + 0.012, -end),
        0x918c80
      )
    }
  }
  for (let j = 0; j < b.p.length; j++) {
    const f = face(g, b.p, j)
    if (j === 3) {
      // The north wall crosses both roof heights.
      offices(o, face(g, tower[0], 4), 16, mainRoof, j)
      offices(o, face(g, wing[0], 4), 9, eastRoof, j)
    } else offices(o, f, [9, 2, 18, 0, 31, 16, 3, 11][j], j >= 4 && j <= 6 ? mainRoof : eastRoof, j)
    switch (j) {
      case 4:
        drive(o, f)
        break
      case 5:
        baseGlass(o, f, 0, f.length, 16, 237)
        monument(o, f)
        break
      case 6:
        baseGlass(o, f, 0, f.length, 3, 274)
        break
      case 7:
        entrance(o, f)
        break
      default:
        rear(o, f)
    }
  }
  const reveal = face(g, tower[0], 3)
  const h = mainRoof - eastRoof
  reveal.plate(0x829599, reveal.m, eastRoof + h / 2, 0.009, reveal.length, h)
  windows(
    reveal,
    teal,
    reveal.m,
    reveal.length,
    eastRoof + 0.37,
    mainRoof - 0.43,
    0.046,
    28,
    1,
    573
  )
  for (const [p, y, H] of q.slice(2)) {
    g.cap(p, H, ivory)
    for (const side of [0, 2]) {
      const f = face(g, p, side)
      f.plate(side ? corner : ivory, f.m, (H + y!) / 2, 0, f.length, H - y!)
      if (near && !side) {
        f.plate(silver, f.m, H - 0.068, 0.014, f.length, 0.048)
        const count = Math.round(f.length / 2.96)
        for (let i = 1; i < count; i++)
          f.plate(corner, (f.length * i) / count, (H + y!) / 2, 0.013, 0.014, H - y!)
      }
    }
  }
  probeWindows(g, start, probe)
}
