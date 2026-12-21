import { radial, endFace, type Face } from './frontage'
import {
  balconies,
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
import {
  hotel,
  hotelId,
  hotelPool,
  isBrazosSixth,
  office,
  seventhId,
  upperLots,
  lowerLots,
  upperSixth,
  lowerSixth,
  northId,
  southId,
  alley,
  kiosk,
  balcony,
} from './brazosSixthPlan'
import { probeWindows } from './windowGrid'
import type { Batch } from './mesh'
import type { Building } from './world'

const green = 0x1f493f,
  red = 0x803633,
  gold = 0xeac17d
// Raised address plates, drawn using only flat quads in the street batch.
export function numerals(
  f: Face,
  number: number,
  t: number,
  y: number,
  d: number,
  h: number,
  field: number,
  ink: number,
  l?: Batch
) {
  const text = String(number),
    w = h * 0.59
  f.box(field, t, y, d - 0.043, (text.length + 0.62) * w, h * 1.32, 0.076)
  for (const [k, digit] of [...text].entries()) {
    const x = t + w * (k - (text.length - 1) * 0.5)
    const strokes = [
      '012345',
      '12',
      '01643',
      '01623',
      '5612',
      '05623',
      '056234',
      '012',
      '0123456',
      '015623',
    ][Number(digit)]
    for (const j of strokes) {
      const v = Number(j)
      if (v % 3 === 0)
        f.plate(ink, x, y + h * (v === 0 ? 0.425 : v === 3 ? -0.425 : 0), d, w * 0.74, h * 0.094, l)
      else
        f.plate(
          ink,
          x + (v <= 2 ? 1 : -1) * w * 0.294,
          y + (v === 1 || v === 5 ? 1 : -1) * h * 0.213,
          d,
          h * 0.089,
          h * 0.39,
          l
        )
    }
  }
}
export function archBay(
  f: Face,
  t: number,
  y: number,
  w: number,
  h: number,
  head: number,
  c: number,
  phase: number,
  near: boolean
) {
  const spring = y + h - head
  radial(f, c, t, spring, 0.082, w * 0.5 + 0.142, head + 0.166, true)
  radial(f, dark, t, spring, 0.113, w * 0.5, head, true)
  radial(f, blueGrey, t, spring, 0.124, w * 0.456, head * 0.842, true)
  pane(f, glass, t, (y + spring) / 2, 0.116, w, spring - y, 2, phase)
  f.plate(dark, t, spring, 0.145, w, 0.089)
  f.plate(c, t, y - 0.075, 0.18, w + 0.49, 0.146)
  if (near) {
    f.plate(iron, t, (y + spring) / 2, 0.137, 0.062, spring - y)
    f.plate(c, t, spring + head + 0.064, 0.161, 0.217, 0.308)
    for (const s of [-1, 1]) {
      f.plate(c, t + (s * (w + 0.131)) / 2, (y + spring) / 2, 0.175, 0.14, spring - y)
      f.plate(pale, t + (s * (w + 0.141)) / 2, spring, 0.19, 0.259, 0.16)
    }
  }
}
function rail(f: Face, d: number, y: number, w: number, t: number, near: boolean) {
  f.plate(iron, t, y + 0.093, d, w, 0.078)
  f.plate(dark, t, y + 1.046, d, w, 0.081)
  const n = Math.floor(w / (near ? 0.16 : 0.69))
  for (let j = 0; j <= n; j++)
    f.plate(iron, t + w * (j / n - 0.5), y + 0.53, d - 0.016, j % 7 ? 0.03 : 0.079, 1.013)
}
function fronts(id: string, g: Batch, close: boolean, inside: boolean, l?: Batch) {
  const row = storefront(close, inside, l)
  if (id === hotelId) {
    row(face(g, 110.18, 854.67, 110.18, 879.8), 18.01, 22.24, 6, 4, iron, 1.06)
    row(face(g, 111.37, 880.55, 150.1, 880.55), 17.92, 22.28, 9, 3, bronze, 1.33)
    row(face(g, 151.14, 880.55, 192.17, 880.55), 17.99, 22.28, 10, 4, iron, 1.33)
    row(face(g, 193.38, 879.82, 193.38, 853.33), 18.13, 22.28, 7, 3, iron, 1.22)
  } else if (id === seventhId) {
    row(face(g, 110.82, 687.86, 110.82, 706.84), 23.82, 27.63, 5, 4, iron, 1.03)
    row(face(g, 148.69, 686.74, 112.14, 686.74), 24.69, 28.03, 10, 4, iron, 0.77)
    row(face(g, 161.53, 686.74, 149.44, 686.74), 25.46, 28.51, 3, 4, dark, 0.56)
    row(face(g, 110.74, 714.95, 110.74, 725.86), 22.03, 24.85, 3, 3, green, 0.81)
  } else if (id === northId || id === southId) {
    const north = id === northId
    for (const [i, p] of (north ? upperLots : lowerLots).entries()) {
      const f = side(g, p, north ? 1 : 3)
      const r = (north ? upperSixth : lowerSixth)[i]
      const trim = (
        north
          ? [iron, green, dark, red, iron, bronze, green, red]
          : [brick, bronze, iron, dark, green, brick, red, dark, wood, iron]
      )[i]
      const n = Math.max(2, Math.round(r[3] * 0.79))
      const y = (north ? 18.66 : 18.39) - i * 0.062
      row(
        f,
        y,
        y + (north && i === 4 ? 3.01 : 3.32),
        n,
        i % 3 === 1 ? 3 : 5,
        trim,
        north && i === 4 ? 0 : 0.83
      )
    }
  }
}
function historic(g: Batch, north: boolean, near: boolean, l?: Batch) {
  const colors = north
    ? [0xaf8060, 0xd1af86, 0xcdaa84, 0xd8ba91, 0x9c6149, 0xbca282, 0xaf7351, 0x9f583d]
    : [0xc79f72, 0xe0c49c, 0x995f47, 0xc49168, 0xba8055, 0x9a523c, 0xaa5b43, 0x8f4d3a, 0xb76c47, 0xbba689]
  const numbers = north
    ? [200, 204, 208, 212, 214, 218, 220, 222]
    : [201, 205, 209, 211, 213, 215, 217, 219, 221, 223]
  const lots = north ? upperLots : lowerLots
  for (const [i, p] of lots.entries()) {
    const f = side(g, p, north ? 1 : 3),
      n = (north ? upperSixth : lowerSixth)[i][3],
      top = p[2],
      c = colors[i]
    const tall = north ? i === 1 || i === 2 : i === 2,
      ironBay = !north && i === 2
    const trim = ironBay ? green : tall ? pale : i % 3 === 0 ? tan : sand
    const low = (north ? 22.7 : 22.23) - i * 0.061
    shell(g, p, c, concrete, north ? i !== 1 && i !== 2 : i !== 1)
    const stories = tall ? 2 : top - low > 2.66 ? 1 : 0,
      pitch = f.length / n
    if (stories) {
      const rise = (top - low - 0.71) / stories
      for (let level = 0; level < stories; level++) {
        const y = low + 0.27 + level * rise
        for (let j = 0; j < n; j++) {
          const t = (j + 0.5) * pitch
          if (ironBay) continue
          const w = Math.min(pitch * 0.66, 1.72)
          if (i !== 3 && i !== 5)
            archBay(
              f,
              t,
              y,
              w,
              rise - 0.626,
              tall ? w * 0.5 : Math.min(0.41, w * 0.27),
              trim,
              i * 14 + j,
              near
            )
          else {
            f.plate(iron, t, y + rise * 0.43, 0.081, w + 0.19, rise - 0.33)
            pane(f, glass, t, y + rise * 0.43, 0.101, w, rise - 0.54, 2, i * 14 + j)
            f.plate(trim, t, y + rise - 0.135, 0.123, w + 0.412, 0.178)
          }
          if (near && tall) {
            pier(f, trim, t - 0.5 * pitch + 0.134, y - 0.22, y + rise - 0.21, 0.187, 0.167)
            f.plate(sand, t - 0.5 * pitch + 0.134, y + rise - 0.26, 0.21, 0.246, 0.122)
          }
        }
      }
    }
    ledge(f, trim, low - 0.208, 0.223, 0.234, near)
    ledge(f, trim, top - 0.095, 0.378, 0.233, near)
    ledge(f, i % 2 ? brick : bronze, top - 0.512, 0.266, 0.152, near)
    if (near) {
      const teeth = Math.floor(f.length / 0.364)
      for (let j = 0; j < teeth; j++)
        f.plate(trim, ((j + 0.5) * f.length) / teeth, top - 0.337, 0.284, 0.156, 0.214)
      for (const t of [0.153, f.length - 0.153]) pier(f, trim, t, low - 0.38, top + 0.084, 0.226, 0.273)
      if (!ironBay) numerals(f, numbers[i], f.m, low - 0.854, 0.292, 0.361, dark, gold, l)
    }
    if (tall || (north && i === 4) || (!north && i === 6)) {
      const rise = tall ? 2.39 : 1.28
      radial(f, trim, f.m, top - 0.064, 0.126, f.length * 0.24, rise, true)
      radial(f, c, f.m, top - 0.064, 0.157, f.length * 0.224, rise - 0.226, true)
      radial(f, trim, f.m, top + 0.411, 0.222, 0.328, 0.328)
    }
    if (ironBay) {
      // Projecting two-storey cast metal oriel with narrow side returns.
      const w = f.length - 1.04
      f.box(green, f.m, 27.91, 0.441, w, 10.01, 0.899)
      for (let j = 0; j < 2; j++) {
        const y = 25.39 + j * 4.91
        for (let k = -1; k <= 1; k++) pane(f, blueGrey, f.m + 1.72 * k, y, 0.921, 1.48, 3.76, 2, 108 + k)
        for (const s of [-1, 1]) {
          const edge = endFace(f, f.m + (s * w) / 2, 0.486, 0.77, s)
          pane(edge, glass, edge.m, y, 0.034, 0.684, 3.76, 1, 113 + j)
        }
        f.box(iron, f.m, y + 2.218, 0.59, w + 0.25, 0.344, 1.056)
        if (near) for (let q = 0; q < 18; q++) lamp(f, l, 0.98 + 0.288 * q, y + 2.221, 1.132, 0.072)
      }
      const x = 0.569
      f.box(blue, x, 24.87, 1.22, 0.325, 5.16, 0.931)
      for (const s of [-1, 1]) {
        const sign = endFace(f, x + s * 0.168, 1.22, 0.94, s)
        numerals(sign, 209, sign.m, 24.87, 0.089, 0.39, blue, white, l)
        for (let j = 0; j < 5; j++) sign.plate(gold, sign.m, 23.03 + j * 0.313, 0.061, 0.59, 0.093, l)
      }
    }
    const back = side(g, p, north ? 3 : 1)
    if (north || (i > 0 && i < 5) || i > 7) {
      const y = north ? 21.86 : 17.95
      back.plate(iron, back.m, y + 1.28, 0.07, Math.min(f.length - 0.66, 3.56), 3.25)
      if (near) {
        for (let j = 0; j < 10; j++)
          back.plate(steel, back.m, y + 0.38 + j * 0.227, 0.082, Math.min(f.length - 0.72, 3.51), 0.046)
        lamp(back, l, back.m, y + 3.225, 0.108, 1.06)
      }
      if (top > y + 5.22)
        for (let j = 0; j < 3; j++)
          pane(back, glass, (back.length * (j + 0.5)) / 3, top - 2.05, 0.059, 1.07, 2.08, 2, 28 + j)
    }
  }
  for (const f of [side(g, lots[0], 0), side(g, lots.at(-1)!, 2)]) {
    const east = !north && f.length > 30
    for (let j = 0; j < Math.floor(f.length / 3.24); j++) {
      const t = 1.74 + j * 3.24
      const y = north ? 22.14 : 18.32
      archBay(f, t, y, 1.56, north ? 3.66 : 3.51, 0.75, east ? brick : sand, 11 + j, near)
      if (!north && f.length < 30) pane(f, glass, t, 23.94, 0.06, 1.544, 2.62, 2, 44 + j)
    }
  }
  if (north) {
    shell(g, balcony, iron)
    const f = side(g, balcony, 1)
    g.quad(
      f.at(0, 22.25, 0),
      f.at(f.length, 22.25, 0),
      f.at(f.length, 22.25, -2.66),
      f.at(0, 22.25, -2.66),
      wood
    )
    rail(f, 0, 22.59, f.length, f.m, near)
    for (const i of [0, 2]) rail(side(g, balcony, i), 0, 22.59, 2.66, 1.33, near)
  } else {
    for (const [i, p] of alley.entries()) {
      shell(g, p, colors[i + 5], concrete, true)
      const f = side(g, p, 1)
      f.plate(iron, f.m, 19.47, 0.07, 2.56, 3.34)
      ledge(f, dark, p[2] - 0.21, 0.178, 0.218, near)
    }
    const f = side(g, alley[0], 0)
    for (let j = 0; j < 5; j++) pane(f, night, 1.7 + j * 3.24, 19.96, 0.058, 1.51, 2.57, 2, j + 23)
  }
}

// Dark horizontal bands and close paired piers on Seventh. The later
// hotels use full-height glass with independent vertical frames.
function hotelWing(f: Face, low: number, top: number, count: number, near: boolean, whiteSide: boolean) {
  const step = (top - low) / count,
    cols = Math.round(f.length / 1.63)
  for (let j = 0; j < count; j++) {
    pane(
      f,
      whiteSide ? blueGrey : blue,
      f.m,
      low + (j + 0.494) * step,
      0.069,
      f.length - 0.28,
      step - 0.182,
      cols,
      49 + cols
    )
    f.plate(steel, f.m, low + j * step, 0.116, f.length, 0.137)
  }
  for (let j = 0; j <= cols; j++) {
    const t = 0.124 + ((f.length - 0.248) * j) / cols
    if (j % 4 === 0 || j === cols) pier(f, whiteSide ? pale : iron, t, low, top, 0.239, 0.22)
    else if (near) f.plate(iron, t, (top + low) / 2, 0.144, 0.079, top - low)
  }
  ledge(f, dark, top - 0.152, 0.222, 0.258, near)
}
function hotelBlock(g: Batch, near: boolean, l?: Batch) {
  const [base, podium, shaft, wing, amenity] = hotel
  shell(g, base, clay, concrete, true)
  shell(g, podium, brick, concrete, true)
  shell(g, shaft, iron)
  shell(g, wing, dark)
  shell(g, amenity, iron)
  recess(face(g, 110.18, 847.52, 110.18, 853.55), 9.62, 16.89, 23.05, near, l)
  for (let i = 0; i < 4; i++) {
    const f = side(g, shaft, i)
    hotelWing(f, 34.02, 126.3, 28, near, i % 2 === 0)
    if (i !== 3) {
      const n = i === 1 ? 4 : 1
      for (let j = 0; j < n; j++) balconies(f, 66.18, 126.3, 18, ((j + 0.5) * f.length) / n, 4.08, near)
    }
    if (i !== 3) hotelWing(side(g, wing, i), 34.02, 66.18, 10, near, false)
    const e = side(g, amenity, i)
    if (i !== 0) hotelWing(e, 34.02, 38.21, 1, near, true)
  }
  for (const i of [0, 1, 2, 5, 7]) {
    const f = side(g, podium, i),
      n = Math.round(f.length / 4.16)
    for (let j = 0; j < 3; j++)
      pane(f, glass, f.m, 24.86 + j * 3.52, 0.076, f.length - 0.25, 3.13, 2 * n, 23 + i * 19)
    for (let j = 0; j <= n; j++) {
      const t = 0.255 + (j * (f.length - 0.51)) / n
      pier(f, j % 3 ? brick : clay, t, 23.05, 34.01, 0.284, 0.475)
      if (near && i !== 5 && i !== 7)
        for (let k = 1; k <= 3 && j < n; k++)
          f.plate(bronze, t + ((k * f.length) / n) * 0.25, 28.55, 0.214, 0.091, 10.72)
    }
    ledge(f, iron, 33.85, 0.29, 0.286, near)
    ledge(f, bronze, 23.35, 0.41, 0.191, near)
  }
  poolDeck(hotelPool, g, near)
  const f = side(g, podium, 1)
  f.plate(blueGrey, f.m, 34.59, 0.035, f.length, 1.107)
  f.plate(steel, f.m, 35.17, 0.056, f.length, 0.063)
  if (near) {
    numerals(side(g, base, 4), 501, 5, 22.65, 0.25, 0.41, dark, gold, l)
    for (let j = 0; j < 9; j++) f.box(white, 6.57 + j * 2.42, 34.48, -1.54, 1.07, 0.23, 1.85)
    for (let j = 0; j < 8; j++) {
      f.box(bronze, 32 + j * 2.3, 35.53, -5.21, 0.112, 3.01, 0.112)
      f.box(pale, 32 + j * 2.3, 37.13, -5.26, 2.21, 0.143, 6.45)
    }
  }
}
function towerBlock(g: Batch, near: boolean, l?: Batch) {
  for (const [i, p] of office.entries())
    shell(g, p, i === 4 ? brick : i < 2 ? sand : i < 4 ? steel : concrete, 0x858589, i === 4)
  const [tower, rear, , , station] = office
  for (let i = 0; i < 4; i++) {
    const f = side(g, tower, i)
    for (let k = 0; k < 12; k++) {
      const y = 28.71 + 3.645 * (0.5 + k)
      pane(f, glass, f.m, y, 0.063, f.length - 0.63, 2.71, Math.round(f.length / 1.82), 17 * i)
      if (near) f.plate(concrete, f.m, y - 1.406, 0.153, f.length, 0.17)
    }
    const n = Math.round(f.length / 4.38)
    for (let j = 0; j <= n; j++)
      pier(f, pale, 0.297 + ((f.length - 0.594) * j) / n, 28.67, 72.82, 0.24, 0.473)
    ledge(f, white, 72.43, 0.28, 0.29, near)
    if (i < 2) {
      const r = side(g, rear, i)
      for (let j = 0; j < 4; j++)
        pane(r, glass, r.m, 26.52 + 4.32 * j, 0.064, r.length - 0.41, 2.86, 10, 22 + i)
    }
  }
  const west = side(g, station, 0)
  for (let j = 0; j < 3; j++)
    archBay(west, ((0.5 + j) * west.length) / 3, 25.66, 1.878, 3.81, 0.786, sand, 48 + j, near)
  ledge(west, pale, 30.56, 0.256, 0.231, near)
  for (let i = 1; i < 4; i += 2) {
    const f = side(g, station, i)
    for (let k = 0; k < 6; k++)
      archBay(f, ((0.5 + k) * f.length) / 6, 26, 1.61, 2.84, 0.5, tan, 12 + k, near)
  }
  if (near) {
    numerals(west, 605, west.m, 25.24, 0.311, 0.426, red, white, l)
    numerals(side(g, tower, 3), 211, 18.14, 28.46, 0.345, 0.59, iron, white, l)
  }
  recess(face(g, 195.16, 702.02, 195.16, 697.08), 10.65, 23.09, 29.11, near, l)
  for (const [i, s] of [
    [6, 3],
    [6, 2],
    [7, 2],
    [7, 1],
  ]) {
    const f = side(g, office[i], s)
    for (let j = 0; j < 2; j++) {
      f.plate(night, f.m, 30.21 + j * 2.92, 0.071, f.length - 0.53, 1.49)
      if (near) f.plate(steel, f.m, 29.74 + j * 2.92, 0.097, f.length - 0.53, 0.064)
    }
    const n = Math.ceil(f.length / 6.1)
    for (let j = 0; j <= n; j++)
      pier(f, sand, 0.25 + ((f.length - 0.5) * j) / n, 29.11, office[i][2], 0.126, 0.416)
    ledge(f, pale, office[i][2] - 0.162, 0.242, 0.286, near)
  }
  for (const i of [1, 2, 6, 7]) {
    const f = side(g, office[5], i)
    f.plate(iron, f.m, 27.55, 0.046, f.length - 0.55, 1.434)
    if (near)
      for (let j = 0; j < 7; j++) f.plate(steel, f.m, 26.95 + j * 0.2, 0.058, f.length - 0.55, 0.046)
  }
}
export function brazosSixthDisplays(b: Building, g: Batch, _ground: Ground) {
  if (isBrazosSixth(b.id)) fronts(b.id, g, true, true)
}
export function brazosSixthExterior(
  b: Building,
  g: Batch,
  _ground: Ground,
  near: boolean,
  probe = 0.5,
  lighting?: Batch
) {
  if (!isBrazosSixth(b.id)) return
  const start = g.uv.length
  if (b.id === northId || b.id === southId) historic(g, b.id === northId, near, lighting)
  else if (b.id === seventhId) towerBlock(g, near, lighting)
  else if (b.id === hotelId) hotelBlock(g, near, lighting)
  else {
    shell(g, kiosk, iron, pale)
    const f = side(g, kiosk, 1)
    f.plate(dark, f.m, 19.08, 0.059, 2.41, 2.68)
    ledge(f, steel, 20.64, 0.14, 0.114, near)
  }
  fronts(b.id, g, near, false, lighting)
  probeWindows(g, start, probe)
}
