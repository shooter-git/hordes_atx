import type { Batch } from './mesh'
import { wall, type Face } from './frontage'
import { countyPoint as p } from './civicGrade'
import { windowBand } from './windowGrid'

const stone = 0xe4dfd3,
  trim = 0xd0c5b1,
  shade = 0xa69d89,
  bronze = 0x484544
const rise = 4.86

// Alternating dark spandrels, pale slab edges and divided turquoise lights.
export function curtain(
  f: Face,
  near: boolean,
  t: number,
  base: number,
  width: number,
  bays: number,
  rows: number,
  pitch = rise
) {
  const { plate, box } = f
  const height = rows * pitch,
    l = t - width / 2
  plate(0x232928, t, base + height / 2, 0.044, width, height)
  for (let i = 0; i < rows; i++) {
    const y = base + i * pitch
    plate(i % 3 === 2 ? 0x225154 : 0x326769, t, y + pitch * 0.39, 0.063, width, pitch * 0.69)
    windowBand(f.g, 2 * bays, i, 162)
    if (near) {
      for (const v of [0.27, 0.51]) plate(0x709d97, t, y + v * pitch, 0.081, width, 0.046)
      plate(0x182321, t, y + pitch * 0.92, 0.07, width, 0.09)
      box(trim, t, y, 0.255, width + 0.22, 0.22, 0.48)
      plate(stone, t, y + 0.048, 0.5, width + 0.22, 0.117)
    } else plate(trim, t, y, 0.09, width, 0.21)
  }
  for (let i = 0; i <= bays; i++) {
    const x = l + (i * width) / bays
    if (near) {
      box(stone, x, base + height / 2, 0.285, 0.212, height, 0.54)
      if (i < bays) plate(bronze, x + (0.5 * width) / bays, base + height / 2, 0.082, 0.067, height)
    } else plate(trim, x, base + height / 2, 0.12, 0.22, height)
  }
}
function punch(f: Face, t: number, h: number, near: boolean, w = 1.37, r = 1.89) {
  f.plate(shade, t, h, 0.067, w + 0.24, r + 0.24)
  f.plate(0x22484d, t, h, 0.079, w, r)
  windowBand(f.g, 1, Math.round(h / rise), Math.round(t) * 2)
  if (near) {
    f.plate(0x93a39b, t, h, 0.105, 0.057, r)
    f.plate(0x93a39b, t, h, 0.105, w, 0.051)
    f.box(trim, t, h - r / 2 - 0.06, 0.132, w + 0.31, 0.11, 0.21)
  }
}
function inset(f: Face, t: number, y: number, near: boolean) {
  const { at, plate } = f
  plate(0x324547, t, y, 0.075, 0.82, 0.82)
  if (!near) return
  for (let i = 0; i < 4; i++) {
    const pt = (j: number, a: number, d: number) =>
      at(t + [1, 1, -1, -1][j % 4] * a, y + [-1, 1, 1, -1][j % 4] * a, d)
    f.g.quad(
      pt(i, 0.38, 0.086),
      pt(i, 1.16, 0.29),
      pt(i + 1, 1.16, 0.29),
      pt(i + 1, 0.38, 0.086),
      [0xb6ac9a, 0xa49a87, trim, 0xede6d7][i]
    )
  }
}
function joints(f: Face, n: number, top: number, near: boolean) {
  const { plate, m, length } = f
  plate(stone, m, (41.5 + top) / 2, 0.009, length, top - 41.5)
  if (!near) return
  for (let i = 1; i < n; i++) plate(trim, (length * i) / n, (41.5 + top) / 2, 0.023, 0.085, top - 41.5)
  for (let i = 1; i <= 16; i++) {
    const y = 41.5 + (i * rise) / 2
    if (y < top) plate(i % 2 ? 0xdcd6c8 : trim, m, y, 0.027, length, i % 2 ? 0.04 : 0.084)
  }
}
export function justiceTower(g: Batch, near: boolean) {
  const west = -82.5,
    east = -44.87,
    north = -12.2,
    south = 25.82
  const front = wall(g, p(east, north), p(west, north), 0)
  const back = wall(g, p(west, south), p(east, south), 0)
  joints(front, 12, 80.68, near)
  joints(back, 12, 75.82, near)
  // The south side has ten lights in the attic course and ten tall bays below.
  curtain(back, near, back.m, 41.5, 31.16, 10, 6)
  for (let j = 0; j < 10; j++) punch(back, back.m + (j - 4.5) * 3.116, 73.29, near, 2.26, 2.03)
  // Glazed center between the two triplets of punched windows on Eleventh.
  curtain(front, near, front.m, 41.5, 9.33, 3, 6)
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 3; j++)
      for (const s of [-1, 1]) punch(front, front.m + s * (7.74 + j * 3.13), 44.21 + i * rise, near)
  const belt = 77.33
  front.plate(0x4b4e4a, front.m, belt, 0.08, 30.94, 3)
  for (let j = 0; j <= 30; j++)
    front.plate(
      j % 3 ? 0x9a9b8e : trim,
      front.m + (j - 15) * 1.026,
      belt,
      0.103,
      j % 3 ? 0.079 : 0.16,
      3.04
    )
  if (near)
    for (let i = 0; i < 14; i++)
      front.plate(0x333b39, front.m, belt + (i - 6.5) * 0.209, 0.121, 30.86, 0.047)
  // Shallow bowed bay across the top of the central stack.
  const bow = (i: number, h: number) =>
    front.at(front.m + (i - 4) * 1.35, h, 0.18 + 1.12 * (1 - ((i - 4) / 4) ** 2))
  for (let i = 0; i < 8; i++) {
    g.quad(bow(i, 71.56), bow(i + 1, 71.56), bow(i + 1, 74.55), bow(i, 74.55), 0x356061)
    windowBand(g, 1, 6, i)
    for (const y of [71.56, 72.55, 73.55, 74.55])
      g.quad(bow(i, y), bow(i + 1, y), bow(i + 1, y + 0.085), bow(i, y + 0.085), bronze)
    for (const y of [71.5, 74.61])
      g.quad(
        bow(i, y),
        bow(i + 1, y),
        front.at(front.m + (i - 3) * 1.35, y, 0),
        front.at(front.m + (i - 4) * 1.35, y, 0),
        shade
      )
    if (near) g.box(bronze, ...bow(i, 73.05), 0.084, 3.12, 0.09, -0.306)
  }
  for (const end of [east, west]) {
    const eastEnd = end === east
    const f = wall(g, p(end, eastEnd ? south : north), p(end, eastEnd ? north : south), 0)
    const along = (v: number) => (eastEnd ? south - v : v - north)
    joints(f, 12, 75.82, near)
    f.plate(stone, along(-5.455), 78.25, 0.008, 13.49, 4.86)
    f.plate(trim, along(-5.455), 75.82, 0.036, 13.49, 0.12)
    curtain(f, near, along(6.77), 41.5, 11.02, 4, 7)
    for (const [v, y] of [
      [-5.426, 80.68],
      [18.976, 75.82],
    ]) {
      const t = along(v)
      // Arched ventilation grilles follow the two different gable heads.
      for (let j = 0; j < 18; j++) {
        const pt = (k: number, up: boolean) =>
          f.at(t + (k - 9) * 0.36, y + 0.23 + (up ? 1.03 * Math.sqrt(1 - ((k - 9) / 9) ** 2) : 0), 0.063)
        g.quad(pt(j, false), pt(j + 1, false), pt(j + 1, true), pt(j, true), j % 2 ? 0x817e74 : 0x73746d)
      }
      f.plate(trim, t, y + 0.91, 0.09, 0.2, 2.32)
      for (const s of [-1, 1]) f.plate(trim, t + s * 3.23, y + 0.38, 0.075, 0.083, 2.87)
      punch(f, t + (v < 0 ? 1 : -1) * 4.99, y - 2.39, near, 0.92, 1.16)
    }
    for (let j = 0; j < 7; j++) for (const v of [-0.56, 14.05]) inset(f, along(v), 43.92 + j * rise, near)
  }
  const skirt = wall(g, p(-47.72, -21.17), p(-78.75, -21.17), 0)
  curtain(skirt, near, skirt.m, 41.5, skirt.length, 10, 1, 4.78)
  for (const u of [-78.75, -47.72]) {
    const side = wall(g, p(u, u === -78.75 ? -21.17 : -12.2), p(u, u === -78.75 ? -12.2 : -21.17), 0)
    curtain(side, near, side.m, 41.5, side.length, 3, 1, 4.78)
  }
}
