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
  night,
  pale,
  pane,
  pier,
  poolDeck,
  recess,
  shell,
  side,
  steel,
  storefront,
  white,
  wood,
  type Ground,
} from './brazosFacade'
import type { Face } from './frontage'
import { numerals } from './brazosSixth'
import {
  arcade,
  arcadeId,
  counter,
  counterId,
  east,
  eastId,
  hotel,
  hotelId,
  jacintoSecondStatus,
  pool,
  west,
  westId,
} from './jacintoSecondPlan'
import type { Batch } from './mesh'
import type { Building } from './world'
import { probeWindows } from './windowGrid'

const red = 0x912732,
  green = 0x23463d,
  gold = 0xffcb73
function fronts(id: string, g: Batch, near: boolean, inside: boolean, l?: Batch) {
  const shop = storefront(near, inside, l)
  if (id === hotelId) {
    shop(face(g, 216.04, 1278.12, 216.04, 1301.65), 12.92, 17.74, 6, 4, bronze, 1.09)
    shop(face(g, 216.04, 1305.78, 216.04, 1314.97), 12.85, 17.74, 3, 4, bronze)
    shop(side(g, hotel[0], 5), 12.44, 17.74, 13, 3, iron, 1.22)
    shop(side(g, hotel[0], 7), 12.1, 17.74, 8, 5, bronze)
    shop(side(g, hotel[0], 8), 12.23, 17.74, 9, 3, iron)
  } else if (id === counterId) {
    for (const [i, v, V] of [
      [0, 1232.21, 1244.17],
      [1, 1244.51, 1255.46],
      [2, 1255.82, 1270.51],
    ])
      shop(
        face(g, 215.06, v, 215.06, V),
        13.44 - i * 0.153,
        16.52,
        i === 2 ? 4 : 3,
        5,
        [red, green, bronze][i],
        0.82
      )
    shop(side(g, counter[0], 9), 13.64, 16.61, 7, 5, red, 0.78)
  } else if (id === arcadeId) {
    shop(side(g, arcade[0], 0), 13.72, 17.72, 6, 5, dark)
    shop(side(g, arcade[0], 1), 13.65, 17.72, 10, 5, dark)
    shop(side(g, arcade[1], 1), 13.23, 17.87, 5, 5, bronze)
    shop(side(g, arcade[2], 1), 13.21, 17.87, 4, 5, iron, 1.05)
    shop(side(g, arcade[2], 2), 13, 17.87, 8, 5, bronze, 1.09)
  } else if (id === westId) {
    for (let j = 0; j < 3; j++)
      shop(
        face(g, 216.63, 1128.71 + j * 11, 216.63, 1139.47 + j * 11),
        13.55 - j * 0.073,
        17.77,
        3,
        5,
        [bronze, red, iron][j],
        0.673
      )
    shop(side(g, west[0], 7), 13.6, 17.77, 7, 5, iron, 1.07)
  } else if (id === eastId) {
    shop(side(g, east[0], 7), 13.01, 17.76, 6, 5, dark, 1.05)
    shop(side(g, east[1], 3), 12.87, 15.84, 4, 5, bronze)
    shop(side(g, east[1], 2), 12.87, 16.81, 8, 5, dark, 0.91)
  }
}
function curtain(f: Face, y: number, Y: number, n: number, near: boolean, hotel = false) {
  const step = (Y - y) / n,
    count = Math.max(2, Math.round(f.length / (hotel ? 1.49 : 1.73)))
  for (let j = 0; j < n; j++) {
    const h = y + step * (j + 0.5)
    pane(
      f,
      hotel ? blueGrey : blue,
      f.m,
      h,
      0.054,
      f.length - 0.172,
      step * (hotel ? 0.813 : 0.88),
      count,
      count + 3
    )
    f.plate(hotel ? iron : steel, f.m, h - step * 0.49, 0.117, f.length, step * (hotel ? 0.169 : 0.122))
    if (near) f.plate(hotel ? steel : iron, f.m, h + step * 0.34, 0.144, f.length, 0.052)
  }
  for (let k = 0; k <= count; k++) {
    const t = 0.179 + ((f.length - 0.358) * k) / count
    if (k % (hotel ? 3 : 5) === 0 || k === count)
      pier(f, hotel ? pale : iron, t, y, Y, 0.281, k === 0 || k === count ? 0.344 : hotel ? 0.298 : 0.173)
    else if (near) f.plate(hotel ? dark : steel, t, (Y + y) / 2, 0.122, 0.066, Y - y)
  }
  ledge(f, hotel ? white : iron, Y - 0.168, 0.317, 0.251, near)
}
function shade(f: Face, t: number, y: number, d: number, bicolor: boolean) {
  const at = (a: number) => f.at(t + Math.cos(a) * 1.42, y + 1.94, d + Math.sin(a) * 1.42)
  f.box(iron, t, y + 1.186, d, 0.072, 2.37, 0.072)
  for (let j = 0; j < 10; j++) {
    const i = f.g.pos.length / 3
    for (const p of [at((j * Math.PI) / 5), at(((j + 1) * Math.PI) / 5), f.at(t, y + 2.491, d)])
      f.g.vertex(...p, j % 2 && bicolor ? blue : white)
    f.g.idx.push(i, i + 1, i + 2)
  }
}
function conventionHotel(g: Batch, near: boolean, l?: Batch) {
  const [base, plinth, shaft, lounge] = hotel
  shell(g, base, concrete)
  shell(g, plinth, iron, pale)
  shell(g, shaft, blueGrey)
  shell(g, lounge, wood)
  recess(face(g, 216.04, 1302.03, 216.04, 1305.36), 10.14, 11.06, 18.31, near, l)
  for (let i = 0; i < 4; i++) {
    const f = side(g, shaft, i)
    curtain(f, 56.54, 129.64, 24, near, true)
    const e = side(g, lounge, i)
    curtain(e, 56.54, 61.02, 1, near)
    if (i % 2 === 0) {
      for (const t of [f.m - 2.52, f.m + 2.52]) pier(f, white, t, 56.54, 129.64, 0.434, 0.642)
      f.plate(steel, f.m, 93.09, 0.174, 4.41, 73.1)
      for (let j = 0; j < 24; j++) pane(f, glass, f.m, 58.05 + 3.046 * j, 0.205, 3.88, 2.31, 3, 13)
    } else for (let j = 1; j <= 3; j++) ledge(f, pale, 56.54 + j * 18.27, 0.427, 0.257, near)
  }
  for (const i of [0, 1, 3, 4, 5, 7]) {
    const f = side(g, plinth, i)
    curtain(f, 18.31, 56.54, 5, near)
    const n = Math.round(f.length / 5.79)
    for (let j = 0; j <= n; j++) {
      const t = 0.4 + ((f.length - 0.8) * j) / n
      pier(f, j % 4 === 1 ? bronze : concrete, t, 23.41, 51.84, 0.449, 0.724)
      if (near) f.plate(pale, t, 37.62, 0.461, 0.19, 28.33)
    }
    ledge(f, bronze, 23.34, i === 5 ? 0.33 : 0.521, 0.263, near)
    ledge(f, steel, 51.84, i === 5 ? 0.31 : 0.56, 0.427, near)
    if (i !== 0 && i !== 1) continue
    f.plate(blueGrey, f.m, 57.11, 0.035, f.length, 1.133)
    f.plate(steel, f.m, 57.71, 0.065, f.length, 0.053)
  }
  const rear = side(g, base, 11)
  for (let j = 0; j < 4; j++) {
    const t = 5.08 + j * 13.7
    rear.plate(night, t, 15.22, 0.047, 4.89, 5.06)
    if (near) for (let k = 0; k < 13; k++) rear.plate(iron, t, 12.97 + 0.349 * k, 0.068, 4.73, 0.1)
  }
  const dining = side(g, base, 7),
    east = side(g, base, 8)
  for (const [f, w] of [
    [dining, 4.08],
    [east, 4.22],
  ] as const) {
    g.quad(f.at(0, 18.31, 0), f.at(f.length, 18.31, 0), f.at(f.length, 18.31, w), f.at(0, 18.31, w), wood)
    for (let j = 0; j < 6; j++) {
      const t = 0.405 + ((f.length - 0.81) * j) / 5
      f.box(bronze, t, 15.11, w - 0.27, 0.278, 6.4, 0.33)
      if (near) {
        f.box(iron, t, 18.18, w * 0.5, 0.316, 0.217, w)
        lamp(f, l, t, 18.04, w - 0.259, 0.228)
      }
    }
  }
  g.quad(
    dining.at(dining.length, 18.31, 0),
    dining.at(dining.length, 18.31, 4.08),
    dining.at(dining.length + 4.22, 18.31, 4.08),
    dining.at(dining.length + 4.22, 18.31, 0),
    wood
  )
  poolDeck(pool, g, near)
  if (!near) return
  numerals(side(g, base, 5), 304, 29.41, 17.31, 1.344, 0.65, bronze, gold, l)
  const edge = side(g, plinth, 1)
  for (let j = 0; j < 8; j++) {
    const t = 12.88 + j * 2.912
    edge.box(white, t, 56.78, -2.91, 1.056, 0.24, 2.37)
    edge.box(white, t, 57.08, -2.09, 1.061, 0.19, 1.114, 0.61)
    if (j % 2 === 1) shade(edge, t - 0.997, 56.54, -2.74, true)
  }
  for (let j = 0; j < 4; j++) {
    const t = 13.1 + j * 6.92
    edge.box(pale, t, 59.24, -23.41, 5.91, 0.14, 3.73)
    for (const d of [-25.09, -21.77])
      for (const s of [-1, 1]) edge.box(wood, t + s * 2.78, 57.89, d, 0.094, 2.7, 0.094)
  }
  for (let j = 0; j < 7; j++) {
    const t = 2.52 + j * 4.24
    dining.box(wood, t, 12.96, 2.023, 1.788, 0.12, 1.012)
    dining.box(iron, t, 12.43, 2.023, 0.173, 1.12, 0.173)
    for (const a of [-1, 1]) {
      dining.box(wood, t + a * 1.174, 12.61, 2.023, 0.429, 0.163, 0.774)
      dining.box(iron, t + a * 1.174, 12.22, 2.023, 0.202, 0.77, 0.21)
    }
  }
}
// Masonry frames and applied signs. The alley walls are independent
// of the opaque panels used under the display atlas.
function trim(g: Batch, f: Face, c: number, y: number, near: boolean) {
  ledge(f, dark, y - 0.12, 0.282, 0.16, near)
  ledge(f, c, y - 0.349, 0.235, 0.29, near)
  if (!near) return
  const n = Math.max(1, Math.round(f.length / 5.82))
  for (let j = 0; j < n; j++) {
    const t = ((j + 0.5) * f.length) / n
    f.plate(iron, t, 14.84, 0.057, 3.67, 4.21)
    for (let k = 0; k < 9; k++) f.plate(steel, t, 13.19 + k * 0.401, 0.073, 3.52, 0.083, g)
  }
}
function terrace(f: Face, w: number, top: number, near: boolean, l?: Batch) {
  f.box(iron, f.m, top, w * 0.5, f.length, 0.14, w)
  f.plate(wood, f.m, top - 0.21, w, f.length, 0.311)
  const n = Math.round(f.length / 4.23)
  for (let i = 0; i <= n; i++) {
    const t = 0.109 + ((f.length - 0.218) * i) / n
    f.box(iron, t, (top + 12.1) * 0.5, w - 0.19, 0.141, top - 12.1, 0.141)
    if (near && i < n) lamp(f, l, t + 1.68, top - 0.234, w + 0.013, 1.23)
  }
}
function retail(id: string, g: Batch, near: boolean, l?: Batch) {
  if (id === counterId) {
    for (const p of counter) shell(g, p, clay, concrete, true)
    for (const i of [0, 9]) {
      const f = side(g, counter[0], i)
      ledge(f, white, 17.14, 0.231, 0.168, near)
      if (near && i === 0)
        for (let j = 0; j < 3; j++)
          numerals(
            f,
            117 - j * 2,
            ((j + 0.5) * f.length) / 3,
            16.94,
            0.298,
            0.382,
            [red, green, bronze][j],
            white,
            l
          )
    }
    for (const i of [1, 4, 5]) trim(g, side(g, counter[0], i), clay, 17.27, near)
  } else if (id === arcadeId) {
    for (const [j, p] of arcade.entries()) shell(g, p, j === 0 ? 0xbb946a : brick, concrete, true)
    terrace(face(g, 244.73, 1207.48, 267.48, 1207.48), 2.34, 16.89, near, l)
    terrace(face(g, 267.48, 1207.58, 279.49, 1207.58), 1.43, 16.89, near, l)
    terrace(face(g, 216.49, 1185.24, 216.49, 1206.37), 1.799, 16.74, near, l)
    for (const [i, j] of [
      [0, 1],
      [1, 1],
      [2, 1],
      [2, 2],
    ]) {
      const f = side(g, arcade[i], j)
      ledge(f, bronze, 18.55, 0.312, 0.268, near)
      if (near) numerals(f, [201, 320, 330][i], f.m, 18.37, 0.437, 0.518, dark, gold, l)
    }
    for (const [i, j] of [
      [0, 7],
      [1, 3],
      [2, 3],
    ])
      trim(g, side(g, arcade[i], j), concrete, 18.86, near)
  } else if (id === westId) {
    for (const p of west) shell(g, p, brick, concrete, true)
    for (const i of [0, 7]) {
      const f = side(g, west[0], i),
        n = i === 0 ? 9 : 7
      pane(f, glass, f.m, 19.27, 0.067, f.length - 0.72, 1.98, n * 3, 12)
      for (let j = 0; j <= n; j++)
        pier(f, clay, 0.282 + ((f.length - 0.564) * j) / n, 18.16, 20.94, 0.229, 0.478)
      ledge(f, pale, 20.81, 0.267, 0.179, near)
      if (near && i === 0)
        for (let j = 0; j < 3; j++)
          numerals(f, 207, 5.55 + j * 11, 18.31, 0.386, 0.527, [bronze, red, dark][j], white, l)
    }
    for (const i of [1, 4]) trim(g, side(g, west[0], i), concrete, 20.99, near)
  } else if (id === eastId) {
    for (const [i, p] of east.entries()) shell(g, p, i === 2 ? bronze : clay, concrete, true)
    const shade = side(g, east[2], 3)
    g.quad(
      shade.at(0, 15.97, 0),
      shade.at(0, 15.97, -4.41),
      shade.at(shade.length, 15.97, -4.41),
      shade.at(shade.length, 15.97, 0),
      wood
    )
    const f = side(g, east[1], 2)
    ledge(f, dark, 18.17, 0.341, 0.236, near)
    const top = side(g, east[5], 2)
    pane(top, blueGrey, top.m, 20.36, 0.082, top.length - 0.48, 3.38, 14, 17)
    for (let k = 0; k <= 7; k++)
      pier(top, bronze, 0.21 + ((top.length - 0.42) * k) / 7, 18.38, 22.54, 0.214, 0.377)
    for (const i of [0, 1]) {
      const e = side(g, east[i], 1)
      trim(g, e, dark, east[i][2], near)
    }
    if (near) {
      numerals(f, 206, f.m, 17.64, 0.213, 0.691, dark, gold, l)
      for (let j = 0; j < 5; j++) shade.box(iron, 1.21 + j * 3.35, 14.12, 0.12, 0.119, 3.68, 0.129)
      for (let j = 0; j < 5; j++) shade.plate(gold, 2.16 + j * 2.87, 16.04, 0.239, 0.92, 0.095, l)
    }
  }
}
export function jacintoSecondDisplays(b: Building, g: Batch, _ground: Ground) {
  if (jacintoSecondStatus(b.id) === 'standing') fronts(b.id, g, true, true)
}
export function jacintoSecondExterior(
  b: Building,
  g: Batch,
  _ground: Ground,
  near: boolean,
  probe = 0.5,
  l?: Batch
) {
  if (jacintoSecondStatus(b.id) !== 'standing') return
  const start = g.uv.length
  if (b.id === hotelId) conventionHotel(g, near, l)
  else retail(b.id, g, near, l)
  fronts(b.id, g, near, false, l)
  probeWindows(g, start, probe)
}
