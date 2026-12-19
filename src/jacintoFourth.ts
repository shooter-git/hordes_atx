import {
  blue,
  blueGrey,
  brick,
  bronze,
  clay,
  concrete,
  dark,
  face,
  glass,
  iron,
  lamp,
  ledge,
  pale,
  pane,
  pier,
  poolDeck,
  recess,
  rooms,
  sand,
  shell,
  side,
  steel,
  storefront,
  tan,
  white,
  wood,
  type Ground,
} from './brazosFacade'
import type { Face } from './frontage'
import { numerals } from './brazosSixth'
import {
  box,
  coverId,
  coverLink,
  alleyRecess,
  covers,
  eastId,
  fifth,
  fifthId,
  hall,
  hallId,
  inns,
  innsId,
  isJacintoFourth,
  posts,
  railEave,
  railId,
  rails,
  shed,
  trinityPool,
} from './jacintoFourthPlan'
import type { Batch } from './mesh'
import type { Building } from './world'
import { probeWindows } from './windowGrid'

const navy = 0x273752,
  red = 0xb03b30
function shops(id: string, g: Batch, near: boolean, inside: boolean, l?: Batch) {
  const row = storefront(near, inside, l)
  if (id === fifthId) {
    row(side(g, fifth[0], 7), 17.95, 21.44, 6, 5, bronze, 0.89)
    row(side(g, fifth[0], 0), 17.96, 21.41, 3, 5, bronze)
    row(side(g, fifth[2], 3), 17.97, 21.16, 4, 5, navy, 0.91)
    row(side(g, fifth[4], 3), 17.86, 22.36, 11, 5, bronze, 0.91)
    row(side(g, fifth[4], 2), 17.65, 22.36, 9, 4, iron, 1.03)
  } else if (id === innsId) {
    for (const [i, k, n, y] of [
      [0, 4, 9, 16.31],
      [1, 4, 4, 15.97],
      [7, 3, 2, 16.14],
      [17, 5, 9, 15.61],
      [18, 4, 10, 15.43],
    ])
      row(side(g, inns[0], i), y, 19.68, n, k, iron, i === 1 || i === 17 ? 1.03 : 0.75)
  } else if (id === hallId) {
    row(side(g, hall[0], 0), 14.17, 17.32, 7, 5, dark, 0.64)
    row(side(g, hall[0], 1), 14.18, 17.19, 7, 5, dark)
    row(side(g, hall[3], 1), 13.78, 17.61, 5, 3, bronze, 1.3)
    row(side(g, hall[5], 1), 13.49, 16.82, 2, 4, iron)
  } else if (id === eastId) {
    row(side(g, shed, 2), 13.29, 17.21, 6, 5, iron, 0.81)
    row(side(g, shed, 1), 13.37, 17.18, 3, 5, iron, 0.81)
  }
}
function service(f: Face, y: number, near: boolean) {
  const n = Math.ceil(f.length / 12)
  for (let j = 0; j < n; j++) {
    const t = (f.length * (j + 0.5)) / n,
      w = Math.min(f.length / n - 0.53, 3.83)
    f.plate(iron, t, y, 0.067, w, 3.94)
    if (near) for (let k = 0; k < 11; k++) f.plate(steel, t, y - 1.74 + 0.347 * k, 0.079, w - 0.16, 0.055)
  }
}
function fifthRow(g: Batch, near: boolean, l?: Batch) {
  for (const [i, p] of fifth.entries())
    shell(g, p, [0xb49274, 0xb49274, clay, iron, sand, wood][i], concrete, i < 3)
  recess(face(g, 217.87, 920.02, 217.87, 925), 8.91, 16.74, 21.44, near, l)
  const club = side(g, fifth[2], 3),
    bar = side(g, fifth[1], 3)
  for (let j = 0; j < 4; j++) {
    const t = ((j + 0.5) * club.length) / 4
    pane(club, glass, t, 23.18, 0.093, 2.23, 2.12, 3, j + 4)
    club.plate(pale, t, 22.03, 0.15, 2.52, 0.14)
    if (near) pier(club, brick, t - 1.47, 21.65, 24.88, 0.203, 0.426)
  }
  ledge(club, pale, 24.76, 0.248, 0.25, near)
  ledge(bar, bronze, 21.94, 0.271, 0.467, near)
  if (near) {
    numerals(bar, 301, bar.m, 21.96, 0.412, 0.533, bronze, white, l)
    // Projecting double-sided blade and bulb-lined marquee.
    club.box(navy, 2.06, 22.94, 0.93, 0.38, 4.42, 1.61)
    club.box(navy, club.m, 21.68, 0.89, 9.86, 0.949, 1.81)
    numerals(club, 305, club.m, 21.65, 1.926, 0.622, navy, white, l)
    for (let i = 0; i < 27; i++)
      for (const y of [21.28, 22.04])
        club.plate(0xffd789, club.m - 4.69 + 0.36 * i, y, 1.815, 0.082, 0.082, l)
    for (let i = 0; i < 11; i++) club.plate(white, 2.06, 21.04 + i * 0.376, 1.746, 0.224, 0.089, l)
  }
  service(side(g, fifth[0], 5), 19.35, near)
  service(side(g, fifth[2], 1), 19.02, near)
  for (const i of [0, 1, 2, 3]) {
    const f = side(g, fifth[4], i)
    rooms(f, 26.04, 60.58, 11, 0xae9178, near, true, i * 21)
    pane(f, blue, f.m, 24.48, 0.083, f.length - 0.38, 2.56, Math.round(f.length / 1.5), i + 52)
    ledge(f, bronze, 22.83, 0.421, 0.258, near)
    if (i === 1 || i === 0) service(f, 19.35, near)
    if (i > 1) {
      for (let j = 0; j < 5; j++)
        pier(f, bronze, 0.47 + ((f.length - 0.94) * j) / 4, 22.81, 60.38, 0.303, 0.245)
      if (i === 3 && near) numerals(f, 311, 7.48, 22.83, 0.527, 0.43, bronze, white, l)
    }
    const upper = side(g, fifth[5], i)
    pane(
      upper,
      blueGrey,
      upper.m,
      62.62,
      0.083,
      upper.length - 0.56,
      3.58,
      Math.round(upper.length / 1.7),
      i + 71
    )
    ledge(upper, bronze, 64.57, 0.25, 0.231, near)
    f.plate(blueGrey, f.m, 61.11, 0.039, f.length, 1.079)
    f.plate(steel, f.m, 61.69, 0.063, f.length, 0.069)
  }
  poolDeck(trinityPool, g, near)
  if (!near) return
  const f = side(g, fifth[4], 3)
  for (let j = 0; j < 7; j++) f.box(red, 6.13 + j * 2.65, 60.92, -5.54, 0.676, 0.21, 1.614)
  for (let j = 0; j < 4; j++) {
    const t = 7.12 + j * 5.58
    f.box(pale, t, 63.4, -15.32, 5.46, 0.164, 4.5)
    for (const d of [-13.19, -17.42])
      for (const s of [-1, 1]) f.box(wood, t + s * 2.52, 61.95, d, 0.114, 2.74, 0.114)
  }
}
function arrival(g: Batch, near: boolean, l?: Batch) {
  for (const [i, p] of inns.entries())
    shell(g, p, i === 1 ? clay : i === 2 ? tan : i === 0 ? sand : steel, concrete, i === 1)
  for (let index = 1; index < 3; index++)
    for (const i of [0, 1, 2, 3, 4, 5, 6, 7]) {
      if ((index === 1 && i === 4) || (index === 2 && i === 0)) continue
      const f = side(g, inns[index], i)
      if (f.length < 4) continue
      rooms(f, 23.94, inns[index][2], index === 1 ? 9 : 8, index === 1 ? brick : tan, near, false, 19 * i)
    }
  for (const i of [0, 1, 17, 18, 21]) {
    const f = side(g, inns[0], i)
    pane(f, glass, f.m, 21.82, 0.083, f.length - 0.396, 2.917, Math.round(f.length / 1.74), i + 15)
    ledge(f, pale, 23.65, 0.356, 0.216, near)
    ledge(f, brick, 20.12, 0.225, 0.254, near)
    for (let j = 0; j < Math.floor(f.length / 4); j++)
      pier(f, concrete, 0.42 + j * 4, 20.12, 23.76, 0.19, 0.237)
    if (i === 21) service(f, 18.62, near)
  }
  // The drop-off and both mouths follow the plan’s asymmetric recess.
  for (let i = 3; i <= 15; i++) {
    const f = side(g, inns[0], i)
    if (f.length < 0.7) continue
    if (i !== 7)
      pane(
        f,
        glass,
        f.m,
        17.91,
        0.059,
        f.length - 0.062,
        4.64,
        Math.max(1, Math.round(f.length / 1.73)),
        21
      )
    f.box(pale, f.m, 20.76, 0.876, f.length + 0.113, 0.47, 1.78)
    f.box(iron, f.m, 20.47, 0.876, f.length + 0.161, 0.114, 1.86)
    if (near) lamp(f, l, f.m, 20.406, 1.49, 0.464)
  }
  if (near) numerals(side(g, inns[0], 7), 300, 4.97, 20.81, 1.913, 0.526, navy, white, l)
}
function yard(g: Batch, near: boolean, l?: Batch) {
  for (const [j, p] of rails.entries()) {
    const color = [0xbb8364, 0xe7ca9f, 0xce9371, 0xf3d3aa][j % 4]
    const top = p[2],
      vertical = [0, 8].includes(j)
    shell(g, [p[0], null, railEave], color, concrete, true)
    const f = side(g, p, vertical ? 0 : 1),
      D = side(g, p, vertical ? 1 : 0).length
    for (const [a, b] of [
      [0, f.length],
      [f.length, 0],
    ]) {
      const h = a === 0 ? 0 : -D
      g.quad(
        f.at(a, railEave, h),
        f.at(b, railEave, h),
        f.at(b, top, -D / 2),
        f.at(a, top, -D / 2),
        0x634735
      )
      const m = g.pos.length / 3
      for (const pt of [f.at(a, railEave, 0), f.at(a, railEave, -D), f.at(a, top, -D / 2)])
        g.vertex(...pt, color)
      g.idx.push(m, m + 1, m + 2)
    }
    const exposed = j === 0 || j === 8 || j === 11 || j === 1 || j === 4 || j === 5
    for (const k of [0, 1]) {
      const w = side(g, p, vertical ? k * 2 : 1 + 2 * k)
      if (!exposed && !near) continue
      const n = Math.max(2, Math.round(w.length / 3.61))
      for (let i = 0; i < 3; i++) {
        const y = 16.21 + 2.81 * i
        pane(w, glass, w.m, y, 0.057, w.length - 0.38, 1.697, n * 2, 13 * j)
        if (near) w.plate(pale, w.m, y - 0.913, 0.118, w.length - 0.32, 0.116)
      }
      for (let i = 0; i <= n; i++)
        pier(
          w,
          color,
          0.241 + ((w.length - 0.482) * i) / n,
          15.27,
          22.87,
          0.147,
          i === 0 || i === n ? 0.362 : 0.942
        )
      ledge(w, white, 23.15, 0.18, 0.161, near)
      if (exposed && near && !(k === 1 && [1, 5].includes(j))) {
        for (let i = 0; i < n; i += 2) {
          const t = ((i + 0.5) * w.length) / n
          for (const y of [18.02, 20.83]) {
            w.box(wood, t, y, 0.47, 2.72, 0.136, 0.96)
            for (const h of [0.21, 0.98]) w.plate(iron, t, y + h, 0.933, 2.72, 0.073)
            for (let q = 0; q < 7; q++) w.plate(iron, t - 1.28 + 0.43 * q, y + 0.573, 0.924, 0.036, 0.853)
          }
        }
      }
    }
    if (near && [1, 5].includes(j))
      numerals(side(g, p, 3), j === 1 ? 301 : 309, 8.4, 18.33, 0.204, 0.366, bronze, pale, l)
  }
}
function carport(g: Batch, near: boolean) {
  for (const p of covers) {
    const f = side(g, p, 1),
      underside = p[1]!
    shell(g, p, steel, concrete)
    g.quad(
      f.at(0, underside, 0),
      f.at(0, underside, -5.78),
      f.at(f.length, underside, -5.78),
      f.at(f.length, underside, 0),
      iron
    )
    if (near)
      for (let i = 0; i < 8; i++)
        f.box(iron, 1.13 + 5.27 * i, underside - 0.077, -2.89, 0.136, 0.171, 5.67)
  }
  for (const p of posts) shell(g, p, iron)
  const f = side(g, coverLink, 1),
    w = f.length,
    d = -side(g, coverLink, 0).length
  const bottom = coverLink[1]!,
    high = coverLink[2],
    low = 16.31
  g.quad(f.at(0, high, 0), f.at(w, high, 0), f.at(w, low, d), f.at(0, low, d), steel)
  g.quad(f.at(0, bottom, 0), f.at(w, bottom, 0), f.at(w, bottom, d), f.at(0, bottom, d), iron)
  for (const [z, top] of [
    [0, high],
    [d, low],
  ])
    g.quad(f.at(0, bottom, z), f.at(w, bottom, z), f.at(w, top, z), f.at(0, top, z), steel)
  for (const t of [0, w])
    g.quad(f.at(t, bottom, 0), f.at(t, high, 0), f.at(t, low, d), f.at(t, bottom, d), iron)
}
function warehouses(g: Batch, near: boolean, l?: Batch) {
  for (const p of alleyRecess) shell(g, p, brick, concrete, true)
  g.cap(alleyRecess[0][0], alleyRecess[0][1]!, iron)
  for (const [i, p] of hall.entries()) {
    shell(g, p, i === 0 ? brick : i >= 6 ? iron : clay, concrete, i < 6)
    const f = side(g, p, 1)
    if (i === 0 || i === 3) {
      pane(f, glass, f.m, 18.61, 0.082, f.length - 0.52, 1.248, Math.round(f.length / 1.143), 19 * i)
      for (let k = 0; k <= 5; k++)
        pier(f, brick, 0.27 + ((f.length - 0.54) * k) / 5, 17.92, 19.73, 0.219, 0.434)
      if (near) numerals(f, i === 0 ? 301 : 304, f.m, 17.89, 0.336, 0.512, dark, pale, l)
    }
    if (i === 1 || i === 4) service(side(g, p, 3), 15.41, near)
    if (i < 6) ledge(f, bronze, p[2] - 0.142, 0.212, 0.183, near)
    else
      g.quad(
        f.at(0, 17.16, 0),
        f.at(f.length, 17.16, 0),
        f.at(f.length, 17.16, -1.89),
        f.at(0, 17.16, -1.89),
        wood
      )
  }
}
export function jacintoFourthDisplays(b: Building, g: Batch, _ground: Ground) {
  if (isJacintoFourth(b.id)) shops(b.id, g, true, true)
}
export function jacintoFourthExterior(
  b: Building,
  g: Batch,
  _ground: Ground,
  near: boolean,
  probe = 0.5,
  l?: Batch
) {
  const id = b.id
  if (!isJacintoFourth(id)) return
  const start = g.uv.length
  if (id === fifthId) fifthRow(g, near, l)
  else if (id === innsId) arrival(g, near, l)
  else if (id === railId) yard(g, near, l)
  else if (id === coverId) carport(g, near)
  else if (id === hallId) warehouses(g, near, l)
  else if (id === eastId) {
    shell(g, shed, brick, concrete, true)
    ledge(side(g, shed, 1), white, 17.77, 0.284, 0.216, near)
    service(side(g, shed, 3), 15.62, near)
    if (near) numerals(side(g, shed, 1), 310, 6.83, 17.63, 0.296, 0.43, bronze, white, l)
  } else {
    shell(g, box, concrete, steel)
    side(g, box, 1).plate(iron, 2.12, 14.47, 0.063, 1.37, 2.23)
  }
  shops(id, g, near, false, l)
  probeWindows(g, start, probe)
}
