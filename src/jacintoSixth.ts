import {
  blue,
  blueGrey,
  brick,
  bronze,
  concrete,
  dark,
  face,
  glass,
  iron,
  lamp,
  ledge,
  night,
  pale,
  pane,
  pier,
  poolDeck,
  rooms,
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
import { archBay, numerals } from './brazosSixth'
import { radial } from './frontage'
import {
  east,
  eastId,
  alleySteps,
  shed,
  isJacintoSixth,
  lower,
  north,
  northId,
  northRear,
  northShades,
  pool,
  south,
  southId,
  southRear,
  southShades,
  upper,
  west,
  westId,
} from './jacintoSixthPlan'
import type { Batch } from './mesh'
import type { Building } from './world'
import { probeWindows } from './windowGrid'

const red = 0x9c3631,
  green = 0x225040,
  gold = 0xf4c471
const head = [0xbb845f, 0xe1bd8c, 0xc89a74, 0xb45f49, 0x9e523c, 0x924e39, 0xbc754d, 0xe1d2b4, 0xbb926e]
const foot = [
  0x935e45, 0x905137, 0xd2a878, 0xc38555, 0x643531, 0x794c37, 0x634031, 0xb7745a, 0xb07547, 0x955939,
  0xca906a, 0xdbc9ae,
]
const trims = [dark, red, bronze, green, dark, wood, iron, night, green, bronze, iron, dark]
function shops(id: string, g: Batch, near: boolean, inside: boolean, l?: Batch) {
  const row = storefront(near, inside, l)
  if (id === westId) {
    for (const i of [0, 1, 2])
      row(side(g, west[0], i), 18.13, 21.24, 9, i === 1 ? 4 : 5, bronze, i === 1 ? 0 : 1.01)
  } else if (id === eastId) {
    row(side(g, east[0], 3), 17.83, 20.69, 7, 5, dark, 1.06)
    row(side(g, east[0], 4), 17.93, 20.67, 9, 5, bronze, 1.15)
    row(side(g, east[0], 1), 17.97, 20.47, 2, 5, iron)
  } else if (id === northId || id === southId) {
    const n = id === northId
    for (const [j, p] of (n ? upper : lower).entries()) {
      const f = side(g, p, n ? 1 : 3),
        sill = (n ? 18.93 : 17.98) - j * (n ? 0.067 : 0.057)
      row(
        f,
        sill,
        sill + (n ? 3.02 : 2.98),
        Math.max(1, Math.round(f.length / 3.29)),
        j % 3 === 2 ? 3 : 5,
        trims[j],
        n && j < 4 ? 0.833 : 0
      )
    }
    if (n) row(face(g, 219.15, 752.64, 219.15, 772.74), 18.97, 22.06, 5, 5, dark, 0.73)
    else row(side(g, lower[0], 0), 17.95, 21.13, 7, 5, iron, 0.81)
  }
}
function marquee(g: Batch, l?: Batch) {
  const f = side(g, northShades[2], 1),
    mint = 0x6effcb,
    scarlet = 0xff503a
  for (const i of [0, 1, 2]) {
    const a = side(g, northShades[2], i)
    a.plate(0xdcd5ad, a.m, 23.11, 0.071, a.length - 0.11, 0.471)
    for (const h of [22.77, 23.43, 23.63])
      a.plate(h === 23.43 ? mint : scarlet, a.m, h, 0.088, a.length - 0.026, 0.049, l)
    if (i === 1) numerals(a, 320, a.m, 23.117, 0.162, 0.311, night, mint, l)
    for (let j = 0.15; j < a.length; j += 0.255) a.plate(gold, j, 22.867, 0.101, 0.091, 0.094, l)
  }
  const z = side(g, upper[7], 1)
  z.box(iron, 8.88, 26.72, 0.72, 0.84, 6.326, 1.424)
  for (const t of [8.58, 9.18]) z.plate(scarlet, t, 26.78, 1.448, 0.066, 5.91, l)
  for (let j = 0; j < 6; j++) z.plate(mint, 8.88, 24.66 + j * 0.778, 1.459, 0.372, 0.106, l)
  for (let j = 0; j < 3; j++) f.plate(red, 1.03 + 2 * j, 23.66, 0.067, 0.58, 0.12)
}
function oldRow(g: Batch, n: boolean, near: boolean, l?: Batch) {
  const colors = n ? head : foot
  for (const [i, p] of (n ? upper : lower).entries()) {
    const [, , , , h, num] = (n ? north : south)[i],
      c = colors[i],
      f = side(g, p, n ? 1 : 3)
    shell(g, p, c, 0x96897d, !(n ? i === 7 : i === 11))
    const lo = (n ? 22.53 : 21.52) - i * (n ? 0.057 : 0.049)
    if (n && i === 7) {
      f.plate(dark, f.m, 25.91, 0.067, f.length - 0.45, 4.45)
      for (let j = 0; j < 9; j++)
        pier(f, iron, 0.31 + (j * (f.length - 0.62)) / 8, 23.68, 28.18, 0.242, 0.28)
      if (near) marquee(g, l)
    } else if (n ? i !== 5 : i !== 3 && i !== 4 && i !== 5 && i !== 6) {
      const count = n ? (i === 8 ? 5 : 3) : i === 11 ? 3 : Math.max(2, Math.round(f.length / 2.67))
      const floors = n && i === 6 ? 2 : 1
      const step = (h - lo - 0.57) / floors
      for (let k = 0; k < floors; k++)
        for (let j = 0; j < count; j++) {
          const t = (f.length * (j + 0.5)) / count
          archBay(
            f,
            t,
            lo + 0.24 + k * step,
            (f.length / count) * (n && i === 4 ? 0.811 : 0.582),
            step - 0.414,
            n && i === 4 ? 1.27 : Math.min(0.584, step * 0.233),
            n && i === 4 ? concrete : sand,
            i * 18 + j,
            near
          )
        }
    }
    ledge(f, i % 2 === 1 ? pale : bronze, h - 0.166, 0.325, 0.186, near)
    ledge(f, c, h - 0.414, 0.183, 0.193, near)
    const r = side(g, p, n ? 3 : 1)
    r.plate(iron, r.m, 19.84, 0.051, Math.min(r.length - 0.46, 3.12), 3.69)
    if (h > 24.4)
      pane(r, glass, r.m, h - 1.678, 0.068, r.length - 0.63, 1.662, Math.ceil(r.length / 1.66), 13 + i)
    if ((n && i < 4) || (n && i === 6) || (!n && i === 11)) {
      const teeth = Math.floor(f.length / 0.45)
      if (near)
        for (let k = 0; k < teeth; k++)
          f.box(pale, ((k + 0.5) * f.length) / teeth, h - 0.541, 0.147, 0.172, 0.209, 0.237)
    }
    if (near && !(n && i === 7)) {
      numerals(f, num, f.m, lo - 0.182, 0.343, 0.38, trims[i], i % 3 === 0 ? gold : white, l)
      for (const t of [0.276, f.length - 0.276]) {
        pier(f, c, t, 16.45, h - 0.61, 0.239, 0.324)
        f.box(iron, t, 20.48, 0.334, 0.209, 0.562, 0.185)
        f.plate(gold, t, 20.48, 0.436, 0.148, 0.411, l)
      }
    }
  }
  if (n) {
    const low = 24.41,
      high = shed[2]
    const f = side(g, shed, 1),
      w = f.length,
      d = -side(g, shed, 0).length
    shell(g, [shed[0], null, low], brick, iron, true)
    g.quad(f.at(0, low, 0), f.at(w, high, 0), f.at(w, high, d), f.at(0, low, d), steel)
    for (const z of [0, d]) {
      const k = g.pos.length / 3
      for (const a of [f.at(0, low, z), f.at(w, low, z), f.at(w, high, z)]) g.vertex(...a, iron)
      g.idx.push(k, k + 1, k + 2)
    }
    g.quad(f.at(w, low, 0), f.at(w, high, 0), f.at(w, high, d), f.at(w, low, d), brick)
  } else for (const p of alleySteps) shell(g, p, brick, concrete, true)
  for (const p of n ? northRear : [southRear]) {
    shell(g, p, brick, concrete, true)
    const f = side(g, p, p === northRear[1] ? 2 : 0)
    pane(f, glass, f.m, 20.44, 0.059, f.length - 0.373, 2.32, 6, 11)
    if (p[2] > 25) pane(f, glass, f.m, 25.14, 0.059, f.length - 0.373, 2.12, 6, 12)
  }
  for (const [i, p] of (n ? northShades : southShades).entries()) {
    ceiling(g, p, n ? 1 : 3, trims[i])
    if (!near) continue
    const f = side(g, p, n ? 1 : 3)
    if (n && i === 2) continue
    for (let j = 0.53; j < f.length; j += 1.14) lamp(f, l, j, p[1]! + 0.106, 0.057, 0.428)
    if (!n && i === 0) {
      for (let t = 0.1; t < f.length; t += 0.24) f.plate(iron, t, 22.62, 0.06, 0.041, 1.02)
      f.plate(iron, f.m, 23.17, 0.07, f.length, 0.073)
    }
  }
  const flank = side(g, n ? upper[0] : lower[11], n ? 0 : 2)
  for (let j = 0; j < 8; j++)
    archBay(flank, ((j + 0.5) * flank.length) / 8, n ? 22.7 : 22.06, 1.806, 2.81, 0.48, pale, 9 + j, near)
  ledge(flank, pale, n ? 26.54 : 26.27, 0.268, 0.282, near)
  if (!n) {
    const f = side(g, lower[11], 3)
    radial(f, iron, f.m, 26.38, 0.339, 1.71, 0.775, true)
    radial(f, sand, f.m, 26.38, 0.366, 1.392, 0.611, true)
  }
}
function ceiling(g: Batch, p: BrazosPlate, i: number, c: number) {
  shell(g, p, c)
  const f = side(g, p, i),
    y = p[1]!,
    d = -side(g, p, 0).length
  g.quad(f.at(0, y, 0), f.at(f.length, y, 0), f.at(f.length, y, d), f.at(0, y, d), iron)
}
function hotel(g: Batch, near: boolean, l?: Batch) {
  for (const [i, p] of west.entries()) {
    if (i === 6) continue
    shell(g, p, i === 0 ? concrete : i < 3 ? iron : steel, concrete)
    for (let j = 0; j < 4; j++) {
      const f = side(g, p, j)
      if (i === 0) {
        for (let k = 0; k < 3; k++)
          pane(
            f,
            blue,
            f.m,
            23.97 + k * 4.38,
            0.067,
            f.length - 0.34,
            3.826,
            Math.round(f.length / 1.76),
            j * 31
          )
        for (let q = 0.44; q < f.length; q += 3.76) pier(f, bronze, q, 21.71, 35.21, 0.223, 0.227)
        ledge(f, bronze, 35.09, 0.346, 0.326, near)
      } else if (i === 1 || i === 2) rooms(f, 35.33, p[2], i === 1 ? 14 : 13, sand, near, true, j * 11)
      else if (f.length > 3.1)
        pane(
          f,
          i === 5 ? blueGrey : glass,
          f.m,
          (p[2] + p[1]!) * 0.5,
          0.059,
          f.length - 0.37,
          p[2] - p[1]! - 0.642,
          Math.round(f.length / 1.86),
          j * 17
        )
    }
  }
  ceiling(g, west[6], 1, bronze)
  const f = side(g, west[2], 1)
  f.plate(blueGrey, f.m, 79.342, 0.044, f.length, 1.144)
  f.plate(steel, f.m, 79.96, 0.073, f.length, 0.082)
  poolDeck(pool, g, near)
  if (near) {
    for (let j = 0; j < 6; j++) {
      const t = 20.81 + j * 3.31
      f.box(white, t, 79.11, -8.622, 0.913, 0.246, 1.86)
      f.box(white, t, 81.62, -8.622, 3.12, 0.151, 2.794)
      for (const s of [-1, 1]) f.box(wood, t + s * 1.412, 80.19, -9.861, 0.085, 2.86, 0.085)
    }
    const sign = side(g, west[6], 1)
    numerals(sign, 310, sign.m, 21.76, 0.177, 0.47, bronze, white, l)
  }
}
function eventSpace(g: Batch, near: boolean, l?: Batch) {
  for (const p of east) shell(g, p, brick, concrete, true)
  const e = side(g, east[0], 4)
  ledge(e, pale, 20.99, 0.221, 0.187, near)
  const f = side(g, east[0], 5)
  for (let j = 0; j < 4; j++) {
    f.plate(iron, 4.4 + j * 8.7, 19.03, 0.071, 3.23, 3.71)
    if (near)
      for (let k = 0; k < 10; k++) f.plate(steel, 4.4 + j * 8.7, 17.54 + k * 0.34, 0.084, 3.16, 0.049)
  }
  if (near) numerals(e, 504, e.m, 20.93, 0.352, 0.502, dark, gold, l)
}
export function jacintoSixthDisplays(b: Building, g: Batch, _ground: Ground) {
  if (isJacintoSixth(b.id)) shops(b.id, g, true, true)
}
export function jacintoSixthExterior(
  b: Building,
  g: Batch,
  _ground: Ground,
  near: boolean,
  probe = 0.5,
  l?: Batch
) {
  if (!isJacintoSixth(b.id)) return
  const start = g.uv.length
  if (b.id === northId || b.id === southId) oldRow(g, b.id === northId, near, l)
  else if (b.id === westId) hotel(g, near, l)
  else eventSpace(g, near, l)
  shops(b.id, g, near, false, l)
  probeWindows(g, start, probe)
}
