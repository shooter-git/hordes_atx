import {
  blue,
  blueGrey,
  bronze,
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
  sand,
  shell,
  side,
  steel,
  storefront,
  white,
  wood,
  type Ground,
} from './brazosFacade'
import type { BrazosPlate } from './brazosPairPlan'
import { numerals } from './brazosSixth'
import {
  annex,
  annexId,
  cathedral,
  cathedralFace,
  cathedralId,
  classicalId,
  isBrazosTenth,
  kiosk,
  officeId,
  offices,
  rudder,
  tower,
  towerId,
} from './brazosTenthPlan'
import { cathedralFront } from './cathedralFront'
import { type Face } from './frontage'
import type { Batch, V } from './mesh'
import type { Building } from './world'
import { probeWindows } from './windowGrid'

const stone = 0xd4bb94,
  ivory = 0xf1e2bf,
  copper = 0x517572,
  granite = 0x857d75
function triangle(g: Batch, a: V, b: V, c: V, color: number) {
  const i = g.pos.length / 3
  for (const p of [a, b, c]) g.vertex(...p, color)
  g.idx.push(i, i + 1, i + 2)
}
// Two circular arcs meeting at a point. The outer archivolt uses a
// slightly taller rise, leaving a frame visible even at street distance.
function lancet(f: Face, t: number, y: number, w: number, h: number, near: boolean) {
  const height = w * 0.77,
    bottom = y + h - height
  for (const [width, rise, d, color] of [
    [w / 2 + 0.232, height + 0.402, 0.09, ivory],
    [w / 2 + 0.115, height + 0.196, 0.117, granite],
    [w / 2, height, 0.143, glass],
  ]) {
    f.plate(color, t, (bottom + y) / 2, d, 2 * width, bottom - y)
    for (const s of [-1, 1]) {
      const n = near ? 5 : 2
      const edge = (k: number) =>
        f.at(t + s * width * (1 - Math.pow(k / n, 1.94)), bottom + (rise * k) / n, d)
      for (let j = 0; j < n; j++) triangle(f.g, f.at(t, bottom, d), edge(j), edge(j + 1), color)
    }
  }
  pane(f, blue, t, (bottom + y) / 2, 0.159, w - 0.05, bottom - y, 2, Math.floor(t * 7))
  f.plate(pale, t, (bottom + y) / 2, 0.184, 0.075, bottom - y)
  f.plate(ivory, t, bottom, 0.193, w, 0.102)
  if (!near) return
  for (const s of [-1, 1]) {
    pier(f, ivory, t + (s * (w + 0.33)) / 2, y, bottom, 0.257, 0.148)
    for (let i = 0; i < 4; i++)
      f.plate(
        [copper, 0x413556, 0x873e36, 0x755940][(i + (s + 1)) % 4],
        t + s * w * 0.246,
        y + (i + 0.5) * (bottom - y) * 0.25,
        0.166,
        w * 0.377,
        (bottom - y) * 0.221
      )
  }
}
function cathedralRoofs(g: Batch, near: boolean) {
  const a = face(g, 129.08, cathedralFace, 112.81, cathedralFace),
    w = a.length,
    d = 395.89 - cathedralFace
  for (const z of [0, -d]) {
    // Recess the tympanum behind the flush tower faces. The forward
    // raking mouldings terminate at the towers in cathedralFront.
    const foot = z === 0 ? -0.048 : z
    triangle(g, a.at(0, 44.02, foot), a.at(w, 44.02, foot), a.at(7.35, 53.61, z), 0xc4b8a2)
    if (z === 0) {
      g.uv.splice(
        -6,
        6,
        3000,
        44.02 / 0.264,
        3000 + w / 0.552,
        44.02 / 0.264,
        3000 + 7.35 / 0.552,
        53.61 / 0.264
      )
    }
  }
  for (const j of [0, w]) {
    g.quad(a.at(j, 44.02, 0), a.at(j, 44.02, -d), a.at(7.35, 53.61, -d), a.at(7.35, 53.61, 0), 0x454852)
    if (near)
      for (let i = 0.2; i < d; i += 1.29)
        g.quad(
          a.at(j, 44.05, -i),
          a.at(j, 44.05, -i - 0.064),
          a.at(7.35, 53.64, -i - 0.064),
          a.at(7.35, 53.64, -i),
          steel
        )
  }
  const b = side(g, cathedral[1], 1),
    end = b.at(12.15, 52.13, -5.58)
  for (const s of [-1, 1]) {
    const t = 12.15 + s * 5.19
    triangle(g, b.at(t, 39.6, 0), b.at(12.15, 48.56, 0), b.at(12.15, 39.6, 0), stone)
    g.quad(b.at(t, 39.6, 0), b.at(t, 39.6, -5.58), end, b.at(12.15, 48.56, 0), iron)
  }
  const c = face(g, 112.81, 388.01, 112.81, 395.89)
  for (const s of [0, c.length]) {
    triangle(g, c.at(s, 44.02, 0), c.at(c.m, 49.68, 0), c.at(c.m, 44.02, 0), stone)
    g.quad(c.at(s, 44.02, 0), c.at(c.m, 49.68, 0), c.at(c.m, 49.68, -16.27), c.at(s, 44.02, -16.27), iron)
    triangle(g, c.at(s, 44.02, -16.27), c.at(c.m, 49.68, -16.27), c.at(c.m, 44.02, -16.27), stone)
  }
}
function campus(g: Batch, near: boolean, l?: Batch) {
  for (const [i, p] of cathedral.entries()) {
    const start = g.uv.length
    const masonry = i < 3 || i === 14
    shell(g, p, masonry ? 0xc4b8a2 : i < 5 ? sand : 0xc2966d, concrete, i >= 5 && i !== 14)
    if (masonry)
      for (let j = start; j < g.uv.length; j += 2)
        if (g.uv[j] >= 3000) {
          g.uv[j] = 3000 + ((g.uv[j] - 3000) * 1.25) / 0.552
          g.uv[j + 1] *= 0.58 / 0.264
        }
  }
  cathedralRoofs(g, near)
  cathedralFront(g, near)
  const west = side(g, cathedral[0], 0)
  for (const d of [0, 1]) {
    const f = d ? face(g, 129.08, 395.89, 129.08, 369.85) : west,
      n = d ? 6 : 8
    for (let i = 0; i < n; i++) {
      const t = (f.length * (i + 0.5)) / n
      if (t > 4.43 || d) lancet(f, t, 35.21, 1.996, 7.58, near)
      const x = t - (f.length * 0.5) / n + 0.306
      pier(f, stone, x, 31.21, 44.18, 0.48, 0.511)
      if (near) for (const y of [34.11, 40.01, 43.91]) f.plate(ivory, x, y, 0.517, 0.717, 0.232)
    }
    ledge(d ? f : face(g, 112.81, cathedralFace + 3.49, 112.81, 395.89), ivory, 43.61, 0.33, 0.213, near)
  }
  for (const [index, list] of [
    [3, [3]],
    [4, [0, 1, 2]],
    [5, [0, 2, 3]],
    [7, [0, 1, 2]],
    [9, [0, 2]],
    [10, [1]],
  ] as const) {
    for (const i of list) {
      const f = side(g, cathedral[index], i),
        n = Math.max(2, Math.round(f.length / 3))
      for (let j = 0; j < 2; j++)
        pane(f, glass, f.m, 35.74 + j * 3.49, 0.077, f.length - 0.414, 2.14, n * 2, index * 27)
      for (let k = 0; k <= n; k++)
        pier(
          f,
          k % 3 ? 0xbe9069 : pale,
          0.227 + ((f.length - 0.454) * k) / n,
          34.49,
          40.52,
          0.122,
          k === 0 || k === n ? 0.38 : 0.797
        )
      ledge(f, pale, 41.11, 0.228, 0.236, near)
    }
  }
  if (near) {
    const office = side(g, cathedral[3], 3)
    numerals(office, 203, office.m, 37.63, 0.273, 0.386, bronze, white, l)
  }
}

function glazing(id: string, g: Batch, near: boolean, inside: boolean, l?: Batch) {
  const row = storefront(near, inside, l)
  if (id === towerId) {
    row(side(g, tower[0], 1), 31.31, 36.19, 17, 4, iron, 1.01)
    row(side(g, tower[0], 2), 31.65, 36.19, 7, 4, iron)
    row(side(g, tower[0], 0), 31.27, 36.19, 10, 4, iron)
  } else if (id === officeId) {
    for (const i of [0, 4, 5, 9]) row(side(g, offices[0], i), 35.19, 38.77, 5, 4, steel)
  } else if (id === annexId) {
    row(side(g, annex[0], 5), 35.76, 39.38, 10, 4, bronze)
  }
}
function officeBands(f: Face, lo: number, hi: number, floors: number, column: boolean, near: boolean) {
  const h = (hi - lo) / floors,
    n = Math.max(2, Math.round(f.length / 1.543))
  for (let i = 0; i < floors; i++) {
    const y = lo + (i + 0.5) * h
    pane(
      f,
      column ? blueGrey : glass,
      f.m,
      y,
      0.074,
      f.length - 0.19,
      h * (column ? 0.941 : 0.654),
      n,
      Math.floor(f.length)
    )
    f.plate(column ? steel : white, f.m, y - h * 0.49, 0.155, f.length, h * (column ? 0.047 : 0.285))
    if (near) f.plate(column ? iron : concrete, f.m, y + h * 0.345, 0.162, f.length, 0.081)
  }
  if (column || near)
    for (let j = 0; j <= n; j++) {
      const t = 0.107 + ((f.length - 0.214) * j) / n
      if (column && j % 4 === 0) pier(f, steel, t, lo, hi, 0.16, 0.146)
      else f.plate(column ? steel : iron, t, (lo + hi) / 2, 0.112, 0.067, hi - lo)
    }
  ledge(f, column ? iron : pale, hi - 0.134, 0.21, 0.235, near)
}
function screens(g: Batch, p: BrazosPlate, near: boolean) {
  const low = p[1]!
  for (let i = 0; i < p[0].length; i++) {
    const f = side(g, p, i)
    f.plate(iron, f.m, (p[2] + low) / 2, 0.055, f.length - 0.362, p[2] - low - 0.72)
    if (near)
      for (let y = low + 0.49; y < p[2] - 0.311; y += 0.266)
        f.plate(steel, f.m, y, 0.084, f.length - 0.3, 0.115)
  }
}
function highrise(g: Batch, near: boolean, l?: Batch) {
  for (const [i, p] of tower.entries()) shell(g, p, i > 4 ? concrete : white, steel)
  recess(face(g, 197.29, 420.45, 197.29, 410.55), 10.22, 31.22, 36.67, near, l)
  const under = side(g, tower[1], 3)
  g.quad(
    under.at(0, 36.67, 0),
    under.at(under.length, 36.67, 0),
    under.at(under.length, 36.67, -0.9),
    under.at(0, 36.67, -0.9),
    iron
  )
  for (let i = 0; i < 4; i++) {
    const f = side(g, tower[1], i)
    // Parking occupies the lower floors; deep black openings sit behind
    // pale stacked fascias. Above it the glass wraps all four elevations.
    const n = Math.round(f.length / 5.91)
    for (let j = 0; j < 6; j++) {
      const y = 38.18 + j * 3.024
      f.plate(night, f.m, y, 0.07, f.length - 0.51, 1.74)
      if (near)
        for (const a of [-0.33, 0.76]) f.plate(concrete, f.m, y + a, 0.132, f.length - 0.31, 0.108)
      f.plate(white, f.m, y - 0.774, 0.156, f.length - 0.09, 0.313)
    }
    for (let k = 0; k <= n; k++)
      pier(f, concrete, 0.25 + ((f.length - 0.5) * k) / n, 36.67, 54.79, 0.232, 0.41)
    officeBands(f, 54.87, 66.54, 3, false, near)
    for (let j = 2; j < 5; j++) {
      const p = tower[j]
      officeBands(side(g, p, i), p[1]!, p[2], j === 4 ? 1 : 4, false, near)
    }
    if (near) {
      const u = side(g, tower[4], i)
      u.plate(blueGrey, u.m, 91.93, 1.41, u.length, 1.04)
      u.plate(steel, u.m, 92.47, 1.417, u.length, 0.084)
    }
  }
  screens(g, tower[6], near)
  for (let i = 0; i < 4; i++) {
    const f = side(g, tower[5], i)
    pane(f, blueGrey, f.m, 96.57, 0.065, f.length - 0.29, 3.286, Math.round(f.length / 1.54), 27 * i)
    ledge(f, steel, 98.39, 0.49, 0.153, near)
  }
  if (near) {
    const edge = side(g, tower[5], 3)
    for (let i = 0; i < 6; i++) {
      edge.box(wood, 8.1 + 2.57 * i, 95.12, 1.62, 2.39, 0.43, 0.647)
      edge.box(iron, 7.05 + 2.57 * i, 96.39, 3.22, 0.096, 3.42, 0.096)
    }
    edge.box(steel, 13.57, 98.19, 2.08, 16.47, 0.119, 4.23)
    const f = side(g, tower[0], 1)
    numerals(f, 206, f.m, 35.96, 1.111, 0.65, iron, white, l)
    const north = side(g, tower[0], 7)
    for (let k = 0; k < 4; k++) {
      const t = 11.47 + 12.46 * k
      north.plate(iron, t, 34.13, 0.053, 5.87, 4.06)
      for (let j = 0; j < 11; j++) north.plate(steel, t, 32.44 + j * 0.34, 0.089, 5.77, 0.058)
    }
  }
}
function angular(g: Batch, near: boolean, l?: Batch) {
  for (const [i, p] of offices.entries()) shell(g, p, i === 0 ? iron : concrete, steel)
  screens(g, offices[1], near)
  for (let i = 0; i < offices[0][0].length; i++) {
    const f = side(g, offices[0], i)
    officeBands(f, 39.02, 59.51, 6, true, near)
    if (![0, 4, 5, 9].includes(i)) {
      f.plate(concrete, f.m, 36.02, 0.036, f.length, 6)
      pane(f, blue, f.m, 37.21, 0.067, f.length - 0.221, 2.95, Math.round(f.length / 1.51), i)
    }
    if ([1, 2, 3, 6, 7, 8].includes(i)) {
      for (let j = 0; j < 6; j++) {
        const y = 39.04 + j * 3.416
        const r = f.length
        f.plate(pale, f.m, y + 0.147, 0.49, r, 0.335)
        g.quad(
          f.at(0, y - 0.368, 0),
          f.at(0, y - 0.022, 0.49),
          f.at(r, y - 0.022, 0.49),
          f.at(r, y - 0.368, 0),
          concrete
        )
      }
    }
    if (near && [2, 7].includes(i)) {
      f.box(pale, f.m, 39.11, 0.865, f.length + 0.31, 0.21, 1.94)
      lamp(f, l, f.m, 38.998, 1.78, 1.57)
      numerals(f, 200, f.m, 37.68, 0.192, 0.413, 0x1d463a, 0xd8ad57)
    }
  }
  const back = side(g, offices[2], 2)
  back.plate(iron, back.m, 36.28, 0.05, back.length - 0.68, 3.95)
  if (near)
    for (let j = 0; j < 12; j++)
      back.plate(steel, back.m, 34.58 + j * 0.284, 0.082, back.length - 0.87, 0.112)
}
function insurance(g: Batch, near: boolean, l?: Batch) {
  for (const p of annex) shell(g, p, 0xcab7a0, concrete, true)
  recess(face(g, 164.59, 292.06, 170.33, 292.06), 8.41, 32.68, 37.26, near, l)
  for (const i of [0, 1, 4, 5]) {
    const f = side(g, annex[0], i),
      n = Math.round(f.length / 3.03)
    for (let j = 0; j < 3; j++) {
      const y = 41.64 + j * 3.555
      pane(f, glass, f.m, y, 0.081, f.length - 0.27, 2.306, 2 * n, 19 + j)
      if (near) ledge(f, sand, y - 1.248, 0.146, 0.126, near)
    }
    for (let j = 0; j <= n; j++)
      pier(
        f,
        pale,
        0.18 + ((f.length - 0.36) * j) / n,
        40.19,
        50.49,
        0.194,
        j === n || j === 0 ? 0.314 : 0.691
      )
    ledge(f, concrete, 50.22, 0.23, 0.296, near)
    if (i !== 5) pane(f, blueGrey, f.m, 37.61, 0.063, f.length - 0.51, 3.42, 2 * n, 23)
    if (near && i === 5) numerals(f, 221, f.m, 39.78, 0.318, 0.502, bronze, white, l)
  }
  screens(g, annex[4], near)
  for (const [p, i] of [
    [2, 3],
    [3, 1],
    [3, 2],
  ]) {
    const f = side(g, annex[p], i)
    f.plate(iron, f.m, annex[p][2] - 1.26, 0.05, f.length - 0.72, 1.42)
    if (near)
      for (let j = 0; j < 4; j++)
        f.plate(steel, f.m, annex[p][2] - 1.81 + 0.29 * j, 0.086, f.length - 0.81, 0.091)
  }
}
function classical(g: Batch, near: boolean, l?: Batch) {
  for (const p of rudder) shell(g, p, stone, concrete)
  for (let i = 0; i < 4; i++) {
    const f = side(g, rudder[0], i),
      long = i === 0 || i === 3
    for (let j = 0; j < 4; j++) {
      const y = 36.35 + j * 4.278
      pane(f, glass, f.m, y, 0.069, f.length - 1.4, j === 0 ? 2.08 : 2.956, 18, 26 + j)
      if (near) f.plate(pale, f.m, y + 0.2, 0.098, f.length - 0.96, 0.067)
    }
    for (let j = 0; j <= 9; j++) {
      const t = 0.829 + ((f.length - 1.658) * j) / 9
      pier(f, stone, t, 34.27, 51.95, 0.173, 1.221)
      if (j < 2 || j > 7 || !long) continue
      // Raised shafts share a radial profile at the nearer level.
      if (near) {
        const [x, y, z] = f.at(t, 45.18, 0.229)
        g.cyl(ivory, x, y, z, 0.523, 12.12, 0, 0, 10)
        for (const a of [-1, 0, 1])
          f.plate(concrete, t + 0.239 * a, 45.16, a === 0 ? 0.77 : 0.705, 0.038, 11.88)
      } else pier(f, ivory, t, 38.91, 51.23, 0.478, 0.912)
      for (const y of [38.87, 51.48]) f.box(white, t, y, 0.21, 1.354, 0.433, 1.19)
    }
    for (const [h, d, H] of [
      [38.27, 0.368, 0.508],
      [38.54, 0.661, 0.218],
      [51.94, 0.519, 0.539],
      [52.58, 0.433, 0.813],
      [53.23, 0.727, 0.21],
      [54.42, 0.334, 0.398],
    ])
      ledge(f, ivory, h, d, H, near)
    if (long) {
      const t = f.m
      f.plate(bronze, t, 36.03, 0.199, 2.83, 4.2)
      for (const s of [-1, 1]) f.plate(glass, t + s * 0.637, 35.82, 0.23, 1.132, 3.43)
      if (near) {
        for (let j = 0; j < 46; j++)
          f.box(pale, ((j + 0.5) * f.length) / 46, 53, 0.473, 0.357, 0.256, 0.399)
        if (i === 0) numerals(f, 1019, t, 38.33, 0.737, 0.389, bronze, ivory, l)
      }
    }
  }
}
export function brazosTenthDisplays(b: Building, g: Batch, _ground: Ground) {
  if (isBrazosTenth(b.id)) glazing(b.id, g, true, true)
}
export function brazosTenthExterior(
  b: Building,
  g: Batch,
  _ground: Ground,
  near: boolean,
  probe = 0.5,
  lighting?: Batch
) {
  if (!isBrazosTenth(b.id)) return
  const start = g.uv.length
  if (b.id === towerId) highrise(g, near, lighting)
  else if (b.id === officeId) angular(g, near, lighting)
  else if (b.id === annexId) insurance(g, near, lighting)
  else if (b.id === classicalId) classical(g, near, lighting)
  else if (b.id === cathedralId) campus(g, near, lighting)
  else {
    shell(g, kiosk, concrete)
    const f = side(g, kiosk, 0)
    f.plate(iron, f.m, 35.92, 0.053, 3.62, 2.64)
    ledge(f, pale, 37.53, 0.217, 0.193, near)
  }
  glazing(b.id, g, near, false, lighting)
  probeWindows(g, start, probe)
}
