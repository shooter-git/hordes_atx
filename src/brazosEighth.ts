import {
  blue,
  blueGrey,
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
  white,
  wood,
  type Ground,
} from './brazosFacade'
import type { Face } from './frontage'
import { numerals } from './brazosSixth'
import { rectangle } from './brazosSixthPlan'
import {
  centre,
  centreId,
  church,
  churchId,
  isBrazosEighth,
  motor,
  motorId,
  ninth,
  ninthId,
  pair,
  pairId,
} from './brazosEighthPlan'
import type { Batch } from './mesh'
import type { Building } from './world'
import { probeWindows } from './windowGrid'

const stone = 0xe5d5b7,
  bronze = 0x705445,
  burgundy = 0x834a38
function shops(id: string, g: Batch, near: boolean, inside: boolean, l?: Batch) {
  const shop = storefront(near, inside, l)
  if (id === centreId) {
    shop(side(g, centre[0], 1), 26.54, 31.48, 10, 4, bronze)
    shop(side(g, centre[0], 2), 25.84, 31.48, 12, 3, bronze, 1.84)
    shop(side(g, centre[0], 3), 26.77, 31.48, 10, 4, bronze)
    shop(side(g, centre[0], 5), 27.56, 31.48, 18, 3, iron, 1.04)
    shop(side(g, centre[0], 7), 27.8, 31.48, 17, 3, iron)
  } else if (id === motorId) {
    shop(face(g, 183.46, 554.08, 196.33, 554.08), 27.8, 31.68, 3, 4, iron, 0.86)
    shop(side(g, motor[0], 6), 28.64, 31.68, 9, 4, iron)
  } else if (id === pairId) {
    shop(side(g, pair[0], 0), 28.87, 32.02, 4, 4, iron, 0.91)
    shop(side(g, pair[0], 3), 29.13, 32.02, 7, 4, iron)
    shop(side(g, pair[1], 0), 28.65, 32.02, 6, 4, bronze, 1.16)
  } else if (id === ninthId) {
    shop(side(g, ninth[0], 5), 30.58, 33.86, 5, 4, bronze, 0.81)
    shop(side(g, ninth[0], 2), 30.16, 33.86, 9, 4, bronze)
  }
}
// The diagonal at Seventh is a single glazed hall. The other returns
// alternate masonry bands and continuous glazing around the chamfers.
function austinCentre(g: Batch, near: boolean, l?: Batch) {
  for (const [i, p] of centre.entries()) shell(g, p, i < 2 ? iron : concrete, i === 0 ? steel : concrete)
  for (let i = 0; i < 8; i++) {
    const f = side(g, centre[0], i),
      hall = i === 2,
      cols = Math.round(f.length / 1.43),
      n = hall ? 16 : 14,
      step = 55.62 / n
    if (i % 2 === 0 && !hall) pane(f, blue, f.m, 29.36, 0.062, f.length - 0.44, 4.96, cols, 7 + i)
    for (let j = 0; j < n; j++) {
      const y = 32.28 + j * step
      pane(
        f,
        hall ? blue : blueGrey,
        f.m,
        y + step * 0.5,
        0.091,
        f.length - 0.28,
        step - (hall ? 0.114 : 0.932),
        cols,
        i * 13
      )
      if (hall) {
        f.plate(iron, f.m, y, 0.192, f.length, 0.122)
        if (near) f.plate(steel, f.m, y - 0.067, 0.194, f.length, 0.037)
      } else {
        f.plate(j % 3 === 1 ? steel : burgundy, f.m, y, 0.21, f.length, 0.908)
        if (near) f.plate(pale, f.m, y + 0.405, 0.234, f.length, 0.107)
      }
    }
    for (let j = 0; j <= cols; j++) {
      const t = 0.152 + ((f.length - 0.304) * j) / cols
      if (j % (hall ? 6 : 4) === 0 || j === cols) {
        pier(f, hall ? iron : white, t, 31.77, 88.04, 0.39, hall ? 0.195 : 0.311)
        if (near) f.plate(hall ? steel : concrete, t, 59.85, 0.405, 0.085, 56.06)
      } else if (near || hall) f.plate(iron, t, 60, 0.13, hall ? 0.091 : 0.067, 55.68)
    }
    ledge(f, iron, 31.87, 0.434, 0.47, near)
    ledge(f, white, 87.91, 0.489, 0.282, near)
    const upper = side(g, centre[1], i)
    pane(
      upper,
      blue,
      upper.m,
      89.59,
      0.057,
      upper.length - 0.08,
      2.61,
      Math.round(upper.length / 1.57),
      29 + i
    )
    ledge(upper, iron, 91.19, 0.122, 0.18, near)
    if (!near) continue
    for (let j = 0; j <= cols; j += 4) {
      const t = 0.18 + (j * (f.length - 0.36)) / cols
      pier(f, stone, t, 22.34, 31.81, 0.41, 0.373)
      f.box(iron, t, 30.71, 0.39, 0.52, 0.39, 0.306)
      lamp(f, l, t, 30.7, 0.55, 0.383)
    }
  }
  const a = side(g, centre[0], 2),
    e = side(g, centre[0], 5)
  for (const sign of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const x = a.m + sign * (8.05 + 0.41 * k)
      pier(a, bronze, x, 25.82, 32.42, 0.79, 0.282)
      a.box(steel, x, 32.19, 1.21, 0.285, 0.241, 2.46)
    }
    if (near)
      for (let j = 0; j < 14; j++) {
        const y = 34.17 + 3.87 * j
        a.g.quad(
          a.at(a.m + sign * 5.63, y - 1.77, 0.15),
          a.at(a.m + sign * 5.73, y - 1.77, 0.15),
          a.at(a.m + sign * 11.43, y + 1.74, 0.15),
          a.at(a.m + sign * 11.33, y + 1.74, 0.15),
          steel
        )
      }
  }
  a.box(iron, a.m, 32.45, 1.36, 18.77, 0.43, 2.81)
  if (near) {
    numerals(a, 701, a.m, 32.59, 2.88, 0.7, bronze, white, l)
    numerals(e, 700, e.length * 0.62, 32.39, 1.23, 0.62, iron, white, l)
    e.box(iron, e.length * 0.62, 32.36, 0.48, 10, 0.68, 1.18)
  }
  // The rooftop amenity deck is screened by the higher mechanical house.
  poolDeck(rectangle(181.94, 624.59, 188.46, 637.43, 91.31, 91.77), g, near)
  if (near) {
    const f = side(g, centre[1], 5)
    for (let j = 0; j < 6; j++) f.box(pale, 16.12 + j * 1.87, 91.66, -10.8, 0.89, 0.345, 1.89)
    for (const p of centre.slice(2))
      for (let i = 0; i < p[0].length; i++) {
        const h = side(g, p, i)
        h.plate(iron, h.m, (p[1]! + p[2]) / 2, 0.041, h.length - 0.24, p[2] - p[1]! - 0.43)
        for (let y = p[1]! + 0.32; y < p[2] - 0.27; y += 0.27)
          h.plate(steel, h.m, y, 0.068, h.length - 0.19, 0.107)
      }
  }
}
// One bay module follows the horizontal, dark 807 ribbons. The shorter
// 815 frontage has full-height light mullions that turn the corner.
function bands(f: Face, y: number, Y: number, n: number, mode: number, near: boolean) {
  const step = (Y - y) / n,
    count = Math.max(2, Math.round(f.length / (mode === 1 ? 1.42 : 1.72)))
  for (let j = 0; j < n; j++) {
    const mid = y + step * (j + 0.5)
    pane(
      f,
      mode === 0 ? blueGrey : glass,
      f.m,
      mid,
      0.077,
      f.length - 0.25,
      step * (mode === 1 ? 0.631 : 0.734),
      count,
      mode * 31
    )
    f.plate(
      mode === 1 ? dark : mode === 0 ? iron : sand,
      f.m,
      mid - step * 0.442,
      0.09,
      f.length,
      step * 0.249
    )
    if (near) f.plate(steel, f.m, mid - step * 0.331, 0.18, f.length, 0.087)
  }
  for (let i = 0; i <= count; i++) {
    const t = 0.186 + ((f.length - 0.372) * i) / count
    if (i % (mode === 1 ? 7 : 3) === 0 || i === count)
      pier(f, mode === 1 ? iron : mode === 0 ? pale : stone, t, y, Y, 0.219, 0.328)
    else if (near) f.plate(iron, t, (y + Y) * 0.5, 0.132, 0.074, Y - y)
  }
  ledge(f, mode === 1 ? iron : sand, Y - 0.18, 0.29, 0.33, near)
}
function paired(g: Batch, near: boolean, l?: Batch) {
  for (const [i, p] of pair.entries()) {
    shell(g, p, i === 1 ? iron : i === 0 ? pale : concrete)
    if (i > 1) continue
    for (const j of i ? [0, 1, 2] : [0, 2, 3]) {
      const f = side(g, p, j)
      bands(f, 32.45, p[2], 9, i, near)
      if (j !== 0 && j !== 3)
        pane(f, glass, f.m, 30.19, 0.064, f.length - 0.64, 3.19, Math.round(f.length / 2), 17 + j)
      if (near && j === 0) numerals(f, i ? 807 : 815, f.m, 32.44, 1.259, 0.486, iron, white, l)
    }
  }
  const annex = side(g, pair[2], 1)
  for (let j = 0; j < 2; j++) {
    annex.plate(dark, 3.5 + 5.24 * j, 30.52, 0.049, 3.91, 4.91)
    if (near)
      for (let k = 0; k < 14; k++) annex.plate(steel, 3.5 + 5.24 * j, 28.29 + k * 0.328, 0.089, 3.8, 0.08)
  }
}
function ninthOffice(g: Batch, near: boolean, l?: Batch) {
  for (const p of ninth) shell(g, p, sand)
  for (let i = 0; i < 8; i++) {
    const f = side(g, ninth[0], i)
    bands(f, 34.23, 46.66, 3, 2, near)
    if (i !== 2 && i !== 5)
      pane(f, glass, f.m, 31.97, 0.066, f.length - 0.54, 2.92, Math.round(f.length / 1.73), 52)
    if (i === 5 && near) numerals(f, 221, f.m, 34.15, 1.02, 0.48, bronze, white, l)
  }
  for (const p of ninth.slice(2)) {
    const f = side(g, p, 0)
    g.quad(
      f.at(0, p[1]!, 0),
      f.at(f.length, p[1]!, 0),
      f.at(f.length, p[1]!, -2.37),
      f.at(0, p[1]!, -2.37),
      iron
    )
    for (const i of [0, 2]) {
      const a = side(g, p, i)
      if (p[2] > 40) pane(a, blue, a.m, 41.32, 0.065, a.length - 0.18, 1.78, 4, 77)
      ledge(a, dark, p[2] - 0.103, 0.123, 0.19, near)
    }
  }
}
function garage(g: Batch, near: boolean, l?: Batch) {
  for (const p of motor) shell(g, p, sand)
  recess(face(g, 169.85, 554.08, 183.25, 554.08), 10.48, 26.59, 32.16, near, l)
  for (const [j, p] of motor.slice(1, 3).entries()) {
    for (const i of j ? [0, 1, 2] : [0, 2, 3]) {
      const f = side(g, p, i),
        step = (p[2] - 32.16) / 6
      for (let k = 0; k < 6; k++) {
        const y = 32.16 + (k + 0.586) * step
        f.plate(night, f.m, y, 0.063, f.length - 0.4, step * 0.601)
        f.plate(concrete, f.m, y - step * 0.311, 0.115, f.length, 0.173)
        if (near) for (const h of [-0.47, 0.79]) f.plate(steel, f.m, y + h, 0.13, f.length - 0.62, 0.071)
      }
      for (let i = 0; i <= 4; i++)
        pier(f, sand, 0.286 + (i * (f.length - 0.572)) / 4, 32.19, p[2], 0.25, 0.547)
      ledge(f, pale, p[2] - 0.28, 0.284, 0.228, near)
    }
  }
  const rear = side(g, motor[0], 0)
  for (let i = 0; i < 6; i++) rear.plate(night, 3.25 + 6.27 * i, 30.48, 0.081, 4.8, 2.02)
  if (near) numerals(side(g, motor[2], 1), 220, 7.14, 32.82, 0.336, 0.579, iron, white, l)
}

function pitch(f: Face, d: number, top: number, near: boolean) {
  const y = 38.36,
    D = -d,
    k = f.g.pos.length / 3
  for (const h of [0, D]) {
    f.g.vertex(...f.at(0, y, h), stone)
    f.g.vertex(...f.at(f.length, y, h), stone)
    f.g.vertex(...f.at(f.m, top, h), stone)
  }
  f.g.idx.push(k, k + 1, k + 2, k + 3, k + 5, k + 4)
  for (const s of [0, f.length]) {
    f.g.quad(f.at(s, y, 0), f.at(s, y, D), f.at(f.m, top, D), f.at(f.m, top, 0), 0x545554)
    const a = f.at(s, y, 0.072),
      b = f.at(f.m, top, 0.072)
    f.g.quad(a, b, [b[0], b[1] - 0.42, b[2]], [a[0], a[1] - 0.42, a[2]], concrete)
    if (near)
      for (let i = 0; i < d; i += 1.17)
        f.g.quad(
          f.at(s, y + 0.023, -i),
          f.at(s, y + 0.023, -i - 0.048),
          f.at(f.m, top + 0.023, -i - 0.048),
          f.at(f.m, top + 0.023, -i),
          steel
        )
  }
}
function stained(f: Face, t: number, y: number, w: number, h: number, near: boolean) {
  const colors = [0x1d505a, 0x7b453c, 0x313656, 0x933b20, 0xb68a51, 0x254665]
  f.plate(iron, t, y, 0.067, w + 0.24, h + 0.34)
  pane(f, blue, t, y, 0.091, w, h, 2, 24)
  if (!near) return
  for (let x = 0; x < 2; x++)
    for (let k = 0; k < 10; k++) {
      f.plate(
        colors[(x * 7 + k * 13 + Math.floor(t + k * k * 0.273)) % 6],
        t + w * (x - 0.5) * 0.49,
        y + (h * (k - 4.5)) / 10,
        0.103,
        w * 0.46,
        h * 0.091
      )
    }
  for (const s of [-1, 1])
    pier(f, concrete, t + s * (w + 0.19) * 0.5, y - h / 2 - 0.25, y + h / 2 + 0.25, 0.221, 0.155)
}
function sanctuary(g: Batch, near: boolean, l?: Batch) {
  for (const p of church) shell(g, p, stone, steel)
  const south = side(g, church[0], 1),
    east = side(g, church[3], 1)
  pitch(south, 40.05, 44.78, near)
  pitch(east, 28.55, 44.62, near)
  pitch(face(g, 111.45, 514.99, 111.45, 526.37), 52.9, 44.16, near)
  pitch(face(g, 111.45, 525.84, 111.45, 537.85), 19.39, 43.32, near)
  // Recessed wood and glass entry beneath stone and a steep seam roof.
  const door = (f: Face, t: number) => {
    f.plate(dark, t, 29.11, 0.075, 4.77, 3.99)
    for (const s of [-1, 1]) {
      f.plate(wood, t + s * 0.94, 29.02, 0.106, 1.81, 3.73)
      f.plate(glass, t + s * 0.94, 29.51, 0.151, 1.49, 2.29)
      f.plate(pale, t + s * 0.185, 28.83, 0.17, 0.067, 0.91)
    }
    f.box(iron, t, 31.27, 0.68, 5.08, 0.21, 1.404)
    if (near) lamp(f, l, t, 31.16, 1.32, 2.12)
  }
  door(south, south.m)
  for (let j = 0; j < 5; j++)
    stained(south, south.m + (j - 2) * 1.31, 35.87, 1.017, 6.54 - Math.abs(j - 2) * 0.69, near)
  const west = side(g, church[0], 0),
    cross = side(g, church[1], 0)
  for (let i = 0; i < 4; i++) stained(west, 25.11 + 4.25 * i, 33.97, 0.997, 7.37, near)
  for (const i of [0, 1, 2, 3]) stained(cross, 2.85 + 4.99 * i, 34.04, 1.047, 7.47, near)
  for (let i = 0; i < 4; i++) stained(side(g, church[0], 2), 1.4 + 4.2 * i, 34.27, 0.95, 6.74, near)
  for (const f of [west, cross, south, east]) ledge(f, iron, 38.19, 0.28, 0.18, near)
  for (const f of [east, side(g, church[3], 2), side(g, church[2], 3), side(g, church[2], 1)]) {
    for (let k = 0; k < 2; k++)
      pane(
        f,
        glass,
        f.m,
        30.87 + k * 3.94,
        0.071,
        f.length - 0.72,
        2.04,
        Math.round(f.length / 1.83),
        27 + k
      )
    const n = Math.round(f.length / 4.1)
    for (let j = 0; j <= n; j++)
      pier(f, stone, 0.2 + (j * (f.length - 0.4)) / n, 27.23, 38.19, 0.17, 0.37)
  }
  const ann = side(g, church[5], 1)
  pane(ann, glass, ann.m, 34.05, 0.094, 6.97, 2.7, 4, 81)
  door(ann, ann.m)
  if (near) numerals(ann, 200, ann.m, 31.48, 1.45, 0.36, bronze, pale, l)
}
export function brazosEighthDisplays(b: Building, g: Batch, _ground: Ground) {
  if (isBrazosEighth(b.id)) shops(b.id, g, true, true)
}
export function brazosEighthExterior(
  b: Building,
  g: Batch,
  _ground: Ground,
  near: boolean,
  probe = 0.5,
  lighting?: Batch
) {
  if (!isBrazosEighth(b.id)) return
  const start = g.uv.length
  if (b.id === centreId) austinCentre(g, near, lighting)
  else if (b.id === motorId) garage(g, near, lighting)
  else if (b.id === ninthId) ninthOffice(g, near, lighting)
  else if (b.id === churchId) sanctuary(g, near, lighting)
  else paired(g, near, lighting)
  shops(b.id, g, near, false, lighting)
  probeWindows(g, start, probe)
}
