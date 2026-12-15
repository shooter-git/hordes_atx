import { avenue } from './avenuePlan'
import {
  residenceId,
  placeId,
  innId,
  pubId,
  conventionId,
  clinicId,
  residence,
  place,
  inn,
  pub,
  convention,
  clinic,
  innPool,
  pubCourt,
  isBrazosPair,
  type BrazosPlate,
} from './brazosPairPlan'
import { wall, type Face } from './frontage'
import type { Batch } from './mesh'
import { display } from './shopGlass'
import { probeWindows, windowBand } from './windowGrid'
import type { Building } from './world'

type Ground = (x: number, z: number) => number
const dark = 0x24262d,
  iron = 0x42474b,
  steel = 0x979fa2,
  pale = 0xe6dfcf,
  white = 0xf4f1e7,
  concrete = 0xb5b4ab,
  clay = 0x985439,
  brick = 0x824534,
  bronze = 0x805739,
  wood = 0xb06a3c,
  tan = 0xc39979,
  sand = 0xd3c3a8,
  blue = 0x375372,
  blueGrey = 0x4a697c,
  glass = 0x23374c,
  teal = 0x227e8c,
  night = 0x151a24,
  amber = 0xffdda1

function side(g: Batch, p: BrazosPlate, i: number) {
  const ring = p[0]
  return wall(g, ring[i], ring[(i + 1) % ring.length], 0)
}
function face(g: Batch, u: number, v: number, U: number, V: number) {
  return wall(g, avenue(u, v), avenue(U, V), 0)
}
function textured(
  f: Face,
  c: number,
  t: number,
  lo: number,
  hi: number,
  d: number,
  w: number,
  isBrick = false
) {
  f.plate(c, t, (lo + hi) / 2, d, w, hi - lo)
  const a = isBrick ? 1000 : 3000,
    b = a + w / (isBrick ? 0.227 : 1.25),
    y = lo / (isBrick ? 0.082 : 0.58),
    Y = hi / (isBrick ? 0.082 : 0.58)
  f.g.uv.splice(-8, 8, a, y, b, y, b, Y, a, Y)
}
function shell(g: Batch, p: BrazosPlate, c: number, roof: number = concrete, brickwork = false) {
  for (let i = 0; i < p[0].length; i++) {
    const f = side(g, p, i)
    textured(f, c, f.m, p[1] ?? 10, p[2], 0, f.length, brickwork)
  }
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
  n: number,
  phase: number
) {
  f.plate(c, t, y, d, w, h)
  windowBand(f.g, n, Math.floor(y / 3.58), phase)
}
// A shallow projected pier, open at the covered top and back.
function pier(f: Face, c: number, t: number, y: number, Y: number, d: number, w: number) {
  f.plate(c, t, (y + Y) / 2, d, w, Y - y)
  for (const s of [-1, 1]) {
    const x = t + (s * w) / 2
    f.g.quad(f.at(x, y, d), f.at(x, Y, d), f.at(x, Y, 0), f.at(x, y, 0), c)
  }
}
function ledge(f: Face, c: number, y: number, d: number, w: number, near: boolean) {
  f.plate(c, f.m, y, d, f.length, w)
  if (near)
    for (const h of [y - w / 2, y + w / 2])
      f.g.quad(f.at(0, h, 0), f.at(f.length, h, 0), f.at(f.length, h, d), f.at(0, h, d), c)
}
function lamp(f: Face, l: Batch | undefined, x: number, y: number, d: number, w: number) {
  f.plate(amber, x, y, d, w, 0.082, l)
}

// Same bay cuts in the opaque and interior batches. The black reveals
// remain visible even when the reflected panes are distant.
function shops(id: string, g: Batch, near: boolean, windows: boolean, l?: Batch) {
  function row(f: Face, base: number, top: number, n: number, kind: number, trim: number, hood = 0) {
    const pitch = f.length / n,
      h = top - base
    if (!windows) {
      f.plate(iron, f.m, base + h * 0.5, 0.045, f.length, h)
      ledge(f, trim, top + 0.17, 0.24, 0.34, near)
      ledge(f, trim, base - 0.16, 0.13, 0.32, near)
      if (near && hood) {
        f.box(trim, f.m, top - 0.09, hood / 2, f.length, 0.148, hood)
        for (let i = 0; i < n; i += 2) lamp(f, l, (i + 0.5) * pitch, top - 0.234, hood * 0.82, 1.06)
      }
    }
    for (let i = 0; i < n; i++) {
      const t = pitch * (i + 0.5),
        w = pitch - 0.29
      if (windows) {
        f.plate(0x6b8496, t, base + 0.405 * h, 0.083, w, 0.78 * h)
        display(g, kind, w, i + Math.floor(f.length))
      } else {
        pane(f, glass, t, base + 0.5 * h, 0.062, w, h - 0.064, 2, 23 + i * 3)
        if (near) {
          pier(f, trim, t - 0.5 * pitch + 0.05, base - 0.35, top + 0.33, 0.226, 0.18)
          f.plate(dark, t, base + 0.818 * h, 0.115, w, 0.072)
          f.plate(dark, t, base + 0.5 * h, 0.112, 0.063, h)
          f.plate(steel, t, base + 0.05, 0.121, w, 0.082)
        }
      }
    }
  }
  if (id === residenceId) {
    row(face(g, 108.6, 1126.1, 108.6, 1149.35), 14.42, 18.04, 7, 4, dark, 1.33)
    row(face(g, 149.34, 1125.32, 109.28, 1125.32), 14.27, 18.06, 11, 3, bronze, 0.92)
  } else if (id === placeId) {
    row(face(g, 190.8, 1125.56, 151.55, 1125.56), 14.15, 17.89, 10, 4, iron, 1.16)
    row(face(g, 191.27, 1148.62, 191.27, 1126.18), 13.97, 17.84, 6, 2, bronze, 0.96)
  } else if (id === innId) {
    row(face(g, 137.32, 1206.27, 165.17, 1206.27), 13.77, 17.55, 8, 1, iron, 1.02)
    row(face(g, 166.23, 1206.27, 190.45, 1206.27), 13.58, 17.55, 7, 3, dark)
    row(face(g, 191.25, 1205.63, 191.25, 1170.25), 13.58, 17.61, 9, 4, dark)
    row(face(g, 109.1, 1206.56, 126.3, 1206.56), 14.12, 16.68, 6, 3, brick, 0.72)
    row(face(g, 108.07, 1190.78, 108.07, 1205.82), 14.07, 16.68, 4, 3, brick, 0.72)
    row(face(g, 126.83, 1190.18, 108.3, 1190.18), 14.05, 16.72, 6, 3, bronze)
  } else if (id === pubId) {
    row(face(g, 107.72, 1169.13, 107.72, 1183.26), 14.14, 17.32, 4, 3, dark, 0.56)
    row(face(g, 108.32, 1183.61, 126.43, 1183.61), 14.15, 17.29, 5, 3, dark)
  } else if (id === clinicId) {
    row(face(g, 107.22, 1312.62, 148.69, 1312.62), 12.98, 16.14, 12, 2, iron, 1.05)
    row(face(g, 106.06, 1296.57, 106.06, 1311.96), 13.04, 16.09, 4, 2, iron, 0.84)
  }
}

function recess(f: Face, depth: number, bottom: number, top: number, near: boolean, l?: Batch) {
  // Enclosed soffit over the doorway, black end shutter and angled cheek stripes.
  const end = -depth
  f.g.quad(f.at(0, top, 0), f.at(f.length, top, 0), f.at(f.length, top, end), f.at(0, top, end), iron)
  f.plate(night, f.m, (bottom + top) / 2, end + 0.015, f.length - 0.11, top - bottom)
  for (let i = 0; i < 2; i++) {
    const x = i ? f.length - 0.018 : 0.018
    f.g.quad(
      f.at(x, bottom, 0),
      f.at(x, bottom, end),
      f.at(x, top, end),
      f.at(x, top, 0),
      i ? 0x4d5052 : 0x616369
    )
    if (near) {
      const a = i ? f.length - 0.034 : 0.034
      for (const y of [bottom + 1.31, bottom + 1.58]) {
        f.g.quad(
          f.at(a, y, 0),
          f.at(a, y, end),
          f.at(a, y + 0.15, end),
          f.at(a, y + 0.15, 0),
          y < bottom + 1.4 ? 0xbc9c55 : dark
        )
      }
    }
  }
  f.box(dark, f.m, top - 0.058, 0.091, f.length + 0.16, 0.28, 0.36)
  if (!near) return
  for (let y = bottom + 0.28; y < top - 0.4; y += 0.24)
    f.plate(iron, f.m, y, end + 0.025, f.length - 0.16, 0.03)
  for (const d of [-0.62, end * 0.48, end + 0.63]) {
    f.box(dark, f.m, top - 0.097, d, f.length - 0.076, 0.18, 0.22)
    for (const t of [0.235, 0.765]) lamp(f, l, t * f.length, top - 0.189, d + 0.076, 1.26)
  }
}

function poolDeck(p: BrazosPlate, g: Batch, near: boolean) {
  shell(g, p, white, teal)
  for (let i = 0; i < 4; i++) {
    const f = side(g, p, i)
    f.box(pale, f.m, p[2] + 0.024, 0.08, f.length + 0.24, 0.14, 0.31)
    if (near) f.plate(0x4fc2c7, f.m, p[2] + 0.029, -0.087, f.length, 0.046)
  }
}
function balconies(f: Face, lo: number, hi: number, n: number, t: number, w: number, near: boolean) {
  const pitch = (hi - lo) / n
  for (let j = 0; j < n; j++) {
    const y = lo + j * pitch
    f.plate(pale, t, y, 1.13, w, 0.203)
    f.g.quad(
      f.at(t - w / 2, y - 0.1, 0.07),
      f.at(t + w / 2, y - 0.1, 0.07),
      f.at(t + w / 2, y - 0.1, 1.13),
      f.at(t - w / 2, y - 0.1, 1.13),
      0xa39f97
    )
    f.plate(0x42545e, t, y + 0.53, 1.088, w - 0.09, 0.87)
    if (near) {
      f.plate(steel, t, y + 1.04, 1.12, w, 0.055)
      for (const a of [-1, 1]) {
        const x = t + (a * w) / 2
        f.g.quad(
          f.at(x, y, 0.08),
          f.at(x, y, 1.115),
          f.at(x, y + 1.03, 1.115),
          f.at(x, y + 1.03, 0.08),
          blueGrey
        )
      }
    }
  }
}
function highRise(g: Batch, near: boolean, l?: Batch) {
  const [retail, podium, shaft, cap] = residence
  shell(g, retail, brick, iron, true)
  shell(g, podium, clay, concrete, true)
  shell(g, shaft, iron)
  shell(g, cap, iron)
  recess(face(g, 108.6, 1149.9, 108.6, 1157.45), 8.8, 13.23, 18.82, near, l)
  for (let i = 0; i < 4; i++) {
    const f = side(g, podium, i),
      bays = i % 2 ? 8 : 7
    const opening = f.length / bays
    for (let j = 0; j < 9; j++) {
      const y = 19.92 + 3.211 * j
      f.plate(dark, f.m, y, 0.035, f.length - 0.6, 1.84)
      if (near) f.plate(0x6e5241, f.m, y - 0.29, 0.044, f.length - 0.6, 0.166)
    }
    for (let j = 0; j < bays; j++) {
      const x = j * opening
      pier(f, brick, x + 0.23, 18.84, 47.72, 0.24, 0.46)
      if (near) {
        for (let k = 1; k <= 8; k++) {
          const a = x + 0.45 + ((k - 0.5) * (opening - 0.45)) / 8
          f.plate(k % 2 ? tan : 0x9b6244, a, 33.27, 0.132, 0.153, 28.61)
        }
      }
    }
    for (const y of [19.17, 46.98, 47.68]) ledge(f, pale, y, 0.263, 0.214, near)
    const t = side(g, shaft, i),
      cols = i % 2 ? 22 : 19
    const pitch = (shaft[2] - 47.85) / 33
    for (let j = 0; j < 33; j++) {
      pane(
        t,
        i % 2 ? blueGrey : blue,
        t.m,
        47.85 + (j + 0.49) * pitch,
        0.062,
        t.length - 0.21,
        pitch - 0.28,
        cols,
        40 * i
      )
      t.plate(0xb6b4a9, t.m, 47.85 + j * pitch, 0.091, t.length, 0.221)
    }
    for (let j = 0; j <= cols; j++) {
      const x = 0.117 + (j * (t.length - 0.234)) / cols
      if (j % 4 === 0 || j === cols) pier(t, j < 3 ? bronze : pale, x, 47.85, 162.25, 0.27, 0.224)
      else if (near) t.plate(steel, x, 105.05, 0.107, 0.064, 114.4)
    }
    if (i !== 2) {
      balconies(t, 47.85, 162.25, 33, t.length * 0.23, t.length * 0.26, near)
      balconies(t, 47.85, 162.25, 33, t.length * 0.79, t.length * 0.235, near)
    }
    const c = side(g, cap, i)
    for (let j = 0; j < 2; j++)
      pane(c, glass, c.m, 164.11 + 3.68 * j, 0.067, c.length - 0.41, 3.33, 16, i * 18 + 52)
    for (let j = 0; j < 9; j++)
      pier(c, pale, 0.15 + ((c.length - 0.3) * j) / 8, 162.25, 169.94, 0.185, 0.28)
    ledge(c, pale, 169.85, 0.41, 0.324, near)
  }
  // Terrace on the upper western setback. Glass rails pick up the sky.
  const terrace: BrazosPlate = [
    [avenue(111.42, 1130.21), avenue(111.42, 1148.24), avenue(115.15, 1148.24), avenue(115.15, 1130.21)],
    162.25,
    162.44,
  ]
  poolDeck(terrace, g, near)
  const rail = face(g, 110, 1126.5, 110, 1160.16)
  rail.plate(blueGrey, rail.m, 162.83, 0.01, rail.length, 1.06)
  if (near) {
    rail.box(steel, rail.m, 163.394, 0.018, rail.length, 0.083, 0.094)
    for (let i = 0; i < 7; i++) rail.box(white, 5 + i * 2.18, 162.58, -5.63, 0.81, 0.27, 1.81)
  }
}

// Repeated recessed guest windows. Group the panes into continuous floor
// strips and put the masonry back in front between adjacent guest rooms.
function rooms(
  f: Face,
  lo: number,
  hi: number,
  n: number,
  c: number,
  near: boolean,
  modern: boolean,
  seed: number
) {
  const count = Math.max(2, Math.round(f.length / 3.48)),
    pitch = f.length / count,
    rise = (hi - lo) / n
  const fill = modern ? 0.66 : 0.526
  for (let j = 0; j < n; j++) {
    const y = lo + (j + 0.546) * rise
    f.plate(iron, f.m, y, 0.032, f.length - 0.29, rise * fill + 0.124)
    pane(f, modern ? blue : glass, f.m, y, 0.068, f.length - 0.36, rise * fill, count * 2, seed)
    if (near) f.plate(modern ? 0x708696 : steel, f.m, y + 0.22 * rise, 0.091, f.length - 0.36, 0.05)
  }
  for (let j = 0; j <= count; j++) {
    const t = j === 0 ? 0.21 : j === count ? f.length - 0.21 : j * pitch
    const w = j === 0 || j === count ? 0.415 : pitch * (modern ? 0.212 : 0.327)
    if (near) pier(f, c, t, lo, hi, 0.244, w)
    else f.plate(c, t, (lo + hi) / 2, 0.16, w, hi - lo)
    if (modern && near && j % 3 === 0) f.plate(pale, t, (hi + lo) / 2, 0.248, 0.093, hi - lo)
  }
  for (const y of [lo + 0.2, hi - 0.26]) ledge(f, modern ? tan : white, y, 0.302, 0.35, near)
}
function thirdHotel(g: Batch, near: boolean, l?: Batch) {
  for (const [i, p] of place.entries()) shell(g, p, i < 4 ? clay : 0xb6a693, concrete, i < 4)
  recess(face(g, 191.27, 1157.38, 191.27, 1149.42), 9.15, 12.58, 18.22, near, l)
  for (let i = 0; i < 4; i++) {
    const f = side(g, place[1], i)
    for (let j = 0; j < 4; j++) {
      const y = 19.59 + j * 3.53
      f.plate(dark, f.m, y, 0.059, f.length - 1.21, 1.96)
      if (near) f.plate(0x535864, f.m, y - 0.53, 0.066, f.length - 1.21, 0.11)
    }
    for (let j = 0; j <= 8; j++)
      pier(f, j % 2 ? brick : clay, 0.41 + ((f.length - 0.82) * j) / 8, 18.23, 32.38, 0.28, 0.76)
    for (const y of [18.41, 31.96]) ledge(f, pale, y, 0.324, 0.29, near)
  }
  for (let i = 0; i < 6; i++) {
    const f = side(g, place[3], i)
    rooms(f, 32.39, 67.16, 13, clay, near, true, 17 * i + 9)
    if (i === 4 || i === 5) {
      const w = 5.86,
        t = i === 4 ? f.length - w / 2 - 0.55 : w / 2 + 0.55
      for (let k = 0; k < 18; k++)
        pane(f, blueGrey, t, 14.57 + (k + 0.5) * 2.91, 0.329, w, 2.87, 4, i * 25)
      for (const s of [-1, 1]) pier(f, s === 1 ? tan : brick, t + (s * w) / 2, 13.92, 68.46, 0.474, 0.373)
      f.box(iron, t, 67.76, 0.022, w + 0.6, 1.33, 0.78)
    }
  }
  for (const i of [4, 5, 6, 7]) {
    const p = place[i]
    for (let j = 0; j < 4; j++) {
      const f = side(g, p, j)
      ledge(f, sand, p[2] - 0.084, 0.12, 0.14, false)
      if (near)
        for (let y = 68.08; y < p[2] - 0.23; y += 0.36)
          f.plate(iron, f.m, y, 0.053, f.length - 0.41, 0.225)
    }
  }
}
function secondHotel(g: Batch, near: boolean, l?: Batch) {
  for (const [i, p] of inn.entries())
    shell(g, p, i === 11 ? clay : i === 12 ? tan : i === 10 ? concrete : pale, concrete, i > 10)
  const east = side(g, inn[10], 2)
  g.quad(
    east.at(0, 18.85, 0),
    east.at(0, 18.85, -4.27),
    east.at(east.length, 18.85, -4.27),
    east.at(east.length, 18.85, 0),
    sand
  )
  for (let i = 0; i < 4; i++) {
    const f = side(g, inn[5], i)
    rooms(f, 19.06, 58.28, 14, pale, near, false, 12 + 24 * i)
    for (const y of [23.43, 52.96, 57.61]) ledge(f, sand, y, 0.327, 0.2, near)
    for (const x of [0.41, f.length - 0.41]) pier(f, white, x, 19.06, 58.28, 0.372, 0.64)
  }
  for (const i of [8, 9]) {
    const f = side(g, inn[i], i === 8 ? 3 : 1)
    ledge(f, sand, 61.85, 0.463, 0.38, near)
    for (let j = 0; j < 6; j++) f.plate(0xb4a796, ((j + 0.5) * f.length) / 6, 59.91, 0.037, 2.41, 2.12)
  }
  // The iron gallery continues around the corner over the café.
  for (const f of [east, face(g, 166.1, 1206.27, 195.52, 1206.27)]) {
    const d = f === east ? 0.036 : 1.13
    f.box(white, f.m, 19.33, d / 2, f.length, 0.48, d + 0.2)
    for (const y of [19.62, 20.49, 20.62]) f.plate(dark, f.m, y, d + 0.09, f.length, 0.067)
    if (near) {
      for (let t = 0.08; t < f.length; t += 0.173) f.plate(iron, t, 20.108, d + 0.08, 0.034, 0.94)
      for (let t = 1; t < f.length; t += 3.47) {
        f.box(iron, t, 20.1, d + 0.066, 0.085, 1.23, 0.111)
        lamp(f, l, t, 18.8, d - 0.7, 0.54)
      }
    }
  }
  const deck = inn[2]
  poolDeck(innPool, g, near)
  for (let i = 0; i < 4; i++) {
    const f = side(g, deck, i)
    f.plate(blueGrey, f.m, 24.76, 0.049, f.length, 1.02)
    f.plate(iron, f.m, 25.31, 0.063, f.length, 0.082)
  }
  if (near)
    for (let i = 0; i < 7; i++) {
      const f = side(g, deck, 0)
      f.box(white, 4.63 + i * 1.71, 24.46, -2.73, 0.83, 0.22, 1.85)
      f.box(white, 4.63 + i * 1.71, 24.64, -1.97, 0.83, 0.11, 0.68, -0.58)
    }
  for (const i of [11, 12]) {
    const f = side(g, inn[i], 1)
    ledge(f, dark, inn[i][2] - 0.24, 0.24, 0.224, near)
    ledge(f, wood, 17.42, 0.206, 0.262, near)
    if (i === 12)
      for (let j = 0; j < 3; j++) pane(f, glass, 1.65 + j * 3.13, 15.91, 0.06, 2.3, 2.44, 2, 118 + j)
  }
}
function courtyard(g: Batch, ground: Ground, near: boolean, l?: Batch) {
  shell(g, pub[0], brick, iron, true)
  for (let i = 0; i < 6; i++) {
    const f = side(g, pub[0], i)
    if (f.length > 6) rooms(f, 17.91, 21.84, 1, brick, near, false, 78 + i)
    ledge(f, iron, 21.63, 0.31, 0.23, near)
    ledge(f, wood, 17.84, 0.296, 0.171, near)
  }
  const deck = pubCourt[0].map(([x, z]): [number, number, number] => [x, ground(x, z) + 0.122, z])
  g.quad(deck[0], deck[1], deck[2], deck[3], wood)
  const f = side(g, pubCourt, 3)
  for (let i = 0; i < 6; i++) {
    const x = 1 + i * 3.39
    f.box(bronze, x, 15.37, -3.32, 0.144, 3.89, 0.146)
    f.box(wood, x, 17.27, -3.22, 0.143, 0.146, 6.56)
  }
  for (const d of [-1.04, -3.35, -5.51]) {
    f.box(bronze, f.m, 17.43, d, f.length, 0.122, 0.138)
    if (near) for (let n = 0.44; n < f.length; n += 1.18) lamp(f, l, n, 17.28, d + 0.02, 0.086)
  }
  if (!near) return
  for (let k = 0; k < 5; k++) {
    const t = 2.68 + 3.38 * k
    for (const d of [-1.35, -5.01]) {
      const [x, , z] = f.at(t, 0, d),
        y = ground(x, z) + 0.129
      f.box(wood, t, y + 0.77, d, 1.726, 0.102, 0.713)
      for (const s of [-1, 1]) {
        f.box(iron, t + s * 0.594, y + 0.36, d, 0.081, 0.728, 1.726)
        f.box(wood, t, y + 0.423, d + s * 0.752, 1.743, 0.071, 0.416)
      }
    }
  }
}

// The two parking decks have different section profiles. The northern
// deck has a return at the NW corner and its long edges rise opposite ways.
function garage(g: Batch, city: boolean, near: boolean, l?: Batch) {
  const plates = city ? convention : clinic
  const [foot, upper] = plates,
    lo = upper[1]!,
    hi = upper[2],
    levels = city ? 9 : 8
  const frame = city ? 0xc9c3b8 : 0xb59a88
  for (const [i, p] of plates.entries()) shell(g, p, i === 0 ? (city ? concrete : tan) : frame, 0x838a8e)
  const portals = city
    ? [
        [106.16, 1254.52, 1262.67, 11.37],
        [191.38, 1262.68, 1254.28, 11.03],
      ]
    : [
        [106.06, 1282.58, 1295.15, 11.65],
        [191.42, 1292.56, 1283.93, 11.51],
      ]
  for (const [u, v, V, d] of portals) recess(face(g, u, v, u, V), d, 11.6, lo, near, l)
  for (let i = 0; i < upper[0].length; i++) {
    const f = side(g, upper, i)
    if (f.length < 9) continue
    const span = f.length,
      n = Math.max(3, Math.round(span / (city ? 6.4 : 6.98)))
    const slope = span < 40 ? 0 : city ? 1.17 : 0.72
    const rise = (hi - lo) / levels
    for (let j = 0; j < levels; j++) {
      const y = lo + rise * (j + 0.3)
      const low = y - 0.34,
        top = y + rise * 0.367
      const band = (c: number, start: number, end: number, d: number) => {
        g.quad(
          f.at(0.29, start, d),
          f.at(span - 0.29, start + slope, d),
          f.at(span - 0.29, end + slope, d),
          f.at(0.29, end, d),
          c
        )
      }
      band(night, low, top, 0.046)
      band(iron, low + 0.22, low + 0.286, 0.072)
      band(city ? pale : sand, low - 0.19, low - 0.029, 0.187)
      if (near) {
        g.quad(
          f.at(0.29, top, 0.046),
          f.at(span - 0.29, top + slope, 0.046),
          f.at(span - 0.29, top + slope, 0.233),
          f.at(0.29, top, 0.233),
          dark
        )
        for (let k = 0; k < n; k++) {
          const x = ((k + 0.5) * span) / n
          f.plate(0x32393e, x, top + (slope * x) / span - 0.42, 0.052, 0.61, 0.82)
          if ((k + j * 2) % 3 === 0) lamp(f, l, x + 1, top + (slope * x) / span - 0.174, 0.067, 0.661)
        }
      }
    }
    for (let j = 0; j <= n; j++) {
      const x = 0.36 + (j * (span - 0.72)) / n
      pier(f, city ? pale : sand, x, lo, hi, 0.242, 0.613)
      if (near) f.plate(frame, x, (hi + lo) / 2, 0.252, 0.219, hi - lo - 0.09)
    }
    ledge(f, iron, lo + 0.12, 0.291, 0.19, near)
    ledge(f, pale, hi - 0.145, 0.308, 0.27, near)
  }
  // Keep roof edge rails outside the two short headhouses.
  for (let i = 0; i < upper[0].length; i++) {
    const f = side(g, upper, i)
    if (f.length < 16) continue
    const n = Math.ceil(f.length / 5)
    f.plate(steel, f.m, hi + 0.54, -0.177, f.length - 0.33, 0.126)
    for (let j = 0; j <= n; j++)
      f.plate(iron, 0.18 + (j * (f.length - 0.36)) / n, hi + 0.27, -0.17, 0.105, 0.54)
  }
  if (near) {
    const f = side(g, upper, city ? 3 : 1)
    for (let t = 4; t < f.length - 4; t += 2.72)
      for (const d of [-8.44, -26.33])
        g.quad(
          f.at(t, hi + 0.026, d),
          f.at(t + 0.088, hi + 0.026, d),
          f.at(t + 0.088, hi + 0.026, d + 4.7),
          f.at(t, hi + 0.026, d + 4.7),
          pale
        )
  }
  // Deep shuttered bays and stone refacing below the open floors.
  for (let i = 0; i < foot[0].length; i++) {
    const f = side(g, foot, i)
    if (f.length < 12 || i === 2 || i === 10 || (!city && (i === 4 || i === 5 || i === 8))) continue
    const n = Math.ceil(f.length / 5.8)
    for (let k = 0; k < n; k++) {
      const t = ((k + 0.5) * f.length) / n,
        w = f.length / n - 0.7
      f.plate(iron, t, lo - 1.63, 0.043, w, 2.76)
      if (near) {
        for (let j = 0; j < 12; j++) f.plate(steel, t, lo - 0.54 - j * 0.185, 0.062, w, 0.052)
        f.box(pale, t, lo - 0.23, 0.183, w + 0.31, 0.194, 0.396)
      }
    }
  }
  if (city) {
    // An original arrangement of inset ceramic panels marks the colored
    // inside corner. The public artwork and its layout aren't reproduced.
    const colors = [0x22779a, 0x0f989b, 0xe4a750, 0xc7653a, 0x8e5076, 0x4a6497]
    for (const i of [8, 9]) {
      const f = side(g, upper, i)
      for (let k = 0; k < 6; k++) {
        const w = f.length / 6
        const t = (k + 0.5) * w
        f.plate(colors[(k + 2 * i) % 6], t, 29.12, 0.083, w - 0.032, 30.33)
        if (near)
          for (let j = 0; j < 10; j++)
            f.plate(colors[(k + i + j) % 6], t, 15.45 + 2.78 * j, 0.11, w * 0.58, 1.48)
      }
    }
    const f = side(g, upper, 7)
    if (near) f.box(iron, f.m, 16.35, 0.826, f.length - 0.46, 0.153, 1.65)
    const lobby = side(g, foot, 15)
    pane(lobby, glass, 4.12, 14.882, 0.156, 7.04, 2.84, 5, 67)
    if (near) for (let i = 0; i < 6; i++) pier(lobby, iron, 0.62 + i * 1.4, 13.41, 16.31, 0.191, 0.077)
  }
}

export function brazosPairDisplays(b: Building, g: Batch, _ground: Ground) {
  if (isBrazosPair(b.id)) shops(b.id, g, true, true)
}
export function brazosPairExterior(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  lighting?: Batch
) {
  if (!isBrazosPair(b.id)) return
  const start = g.uv.length
  if (b.id === residenceId) highRise(g, near, lighting)
  else if (b.id === placeId) thirdHotel(g, near, lighting)
  else if (b.id === innId) secondHotel(g, near, lighting)
  else if (b.id === pubId) courtyard(g, ground, near, lighting)
  else garage(g, b.id === conventionId, near, lighting)
  shops(b.id, g, near, false, lighting)
  probeWindows(g, start, probe)
}
