import { windowBand } from './windowGrid'
import type { Building, Point } from './world'
import { wall, type Face } from './frontage'
import { type Batch, random } from './mesh'
import { campusLibrary as point, court, towers, plantRoom, schoolRoof, libraryRoof } from './libraryPlan'
const stone = 0xc4b49b,
  light = 0xd7c5ab,
  trim = 0xab9b83,
  flash = 0x837c6d,
  dark = 0x4e483b,
  slate = 0x8f8a7e,
  glass = 0x3c484d
const project = (ring: Point[]) => ring.map(([u, v]) => point(u, v))
function volume(g: Batch, ring: Point[], base: number, top: number, material: number, roof = slate) {
  for (let i = 0; i < ring.length; i++) {
    const f = wall(g, ring[i], ring[(i + 1) % ring.length], 0)
    f.plate(material, f.m, (top + base) / 2, 0, f.length, top - base)
  }
  g.cap(ring, top, roof)
}
function edge(g: Batch, a: Point, b: Point, top: number) {
  const f = wall(g, point(...a), point(...b), 0)
  f.box(stone, f.m, top - 1.2, 0, f.length, 2.4, 0.866)
  f.box(light, f.m, top - 0.056, 0, f.length, 0.112, 0.924)
}
export function archive(b: Building, g: Batch, near: boolean) {
  const p = b.p
  const seam = point(35.25, 51.9)
  const east = [...p.slice(26, 57), point(53.1, 6), point(53.1, 51.9), seam]
  // The source envelope includes an interior court below both roofs.
  // Retain its low floor below the entrance level.
  const voidRing = project(court)
  const utc = [...p.slice(0, 27), seam, ...voidRing.slice(0, 7).reverse(), point(53.1, 6), ...p.slice(56)]
  g.cap(utc, schoolRoof, slate)
  g.cap(east, libraryRoof, 0x958f7f)
  g.cap(p, 29.34, 0x93877a)
  g.cap(voidRing, 36.96, trim)
  for (let i = 0; i < voidRing.length; i++) {
    const f = wall(g, voidRing[i], voidRing[(i + 1) % voidRing.length], 0)
    const top = i >= 6 ? libraryRoof : schoolRoof
    f.plate(stone, f.m, (top + 29) / 2, 0, f.length, top - 29)
  }
  const join = wall(g, p[56], point(53.1, 6), 0)
  join.box(trim, join.m, 56.94, 0, join.length, 1.13, 0.26)
  for (const x of [35.26, 53.07]) {
    const f = wall(g, point(x, x < 40 ? 51.9 : 4.34), point(x, x < 40 ? 81.18 : 51.9), 0)
    f.box(trim, f.m, 56.94, 0, f.length, 1.13, 0.26)
  }
  for (const [a, b, c, d] of towers) {
    const blade = project([
      [a, b],
      [a, d],
      [c, d],
      [c, b],
    ])
    volume(g, blade, 29.23, 61.03, stone, light)
    if (near) {
      const f = wall(g, blade[0], blade[1], 0)
      for (let k = 0; k < 14; k++) f.plate(trim, f.m, 60.5 - k * 2.08, 0.016, f.length, 0.021)
    }
  }
  volume(g, project(plantRoom), libraryRoof - 0.1, 61.55, trim, flash)
  volume(
    g,
    project([
      [27.6, 0.4],
      [37.5, 0.4],
      [37.5, 10],
      [34.4, 10],
      [34.4, 4.9],
      [27.6, 4.9],
    ]),
    56.4,
    58.41,
    trim
  )
  volume(
    g,
    project([
      [0.7, 75.2],
      [11.8, 75.2],
      [11.8, 79.4],
      [0.7, 79.4],
    ]),
    56.4,
    58.41,
    trim
  )
  volume(
    g,
    project([
      [21.1, 88.1],
      [23.7, 85.6],
      [30.17, 91.7],
      [27.8, 94.53],
    ]),
    56.4,
    58.1,
    trim
  )
  for (const [u, v, top] of [
    [128.9, 50.5, 62.76],
    [83.3, 138, 62.71],
  ]) {
    const [x, z] = point(u, v)
    g.cyl(flash, x, (top + 61) / 2, z, 0.086, top - 61, 0, 0, 8)
  }
  edge(g, [54, 4.45], [94.5, 44.95], 59.19)
  edge(g, [82.9, 141.2], [129.1, 95], 59.19)
  const rng = random(652349)
  for (let i = 0; i < p.length; i++) {
    const f = wall(g, p[i], p[(i + 1) % p.length], 0)
    const high = i >= 26 && i <= 55 ? libraryRoof : schoolRoof
    f.plate(stone, f.m, (high + 25) * 0.5, 0, f.length, high - 25)
    if (f.length < 2) continue
    if (near) {
      const n = Math.ceil(f.length / 2.41)
      for (let j = 0; j < n; j++)
        for (let k = 0; k < 14; k++) {
          const h = high - k * 2.06
          const tint = [0xc1b196, 0xc6b79e, 0xc4b49c, 0xbfb098][Math.floor(rng() * 4)]
          f.plate(tint, ((j + 0.5) * f.length) / n, h - 1.03, 0.019, f.length / n - 0.027, 2.039)
        }
    }
    f.box(trim, f.m, high - 0.121, 0.011, f.length, 0.224, 0.2)
    if (i === 49 || i === 38) {
      const n = i === 49 ? 12 : 14
      for (let j = 0; j < n; j++) slit(f, f.m + ((n - 1) / 2 - j) * 2.45, 39.1, 4, near)
    }
    if (i === 49) {
      // Lower window strip facing the planted light well.
      for (let j = 0; j < 11; j++) {
        const t = 3.54 + j * 2.74
        f.plate(dark, t, 32.31, 0.092, 2.54, 2.91)
        f.plate(glass, t, 32.31, 0.117, 2.28, 2.62)
        windowBand(g, 1, 0, 41 + j)
        f.box(trim, t, 33.75, 0.226, 2.68, 0.122, 0.484)
      }
    }
    if (i === 46) {
      entrance(f, 34.69, near)
      for (let j = 0; j < 8; j++) {
        const t = 1.02 + j * 3.91
        f.box(stone, t, 36.24, 0.774, 0.54, 5.28, 1.674)
        if (near) f.box(trim, t, 38.57, 0.853, 0.71, 0.223, 1.762)
      }
      f.box(light, f.m, 39.086, 0.993, f.length, 0.522, 2.36)
      for (let k = 0; k < 13; k++) slit(f, 1.694 + k * 2.145, 39.52, 4, near)
    }
    if (i === 43) {
      // Lower glazed welcome center opens onto Speedway, well south
      // of the principal entries at the corner of 21st.
      const welcome = wall(g, point(132.11, 95.57), point(132.11, 78.64), 0)
      entrance(welcome, 31.4, near)
      welcome.box(light, welcome.m, 35.23, 1.623, 15.91, 0.307, 3.42)
      if (near) {
        for (let k = 0; k < 10; k++) welcome.box(flash, k * 1.68 + 0.71, 35.01, 1.78, 0.074, 0.21, 3.32)
        for (const x of [1.27, 15.36]) welcome.box(light, x, 33.07, 3.05, 0.11, 4.17, 0.114)
        for (let k = 0; k < 66; k++) f.box(0xbcb8a8, 18 + k * 0.219, 33.57, 0.181, 0.134, 4.1, 0.427)
      }
    }
    if (i === 59 || i === 58 || i === 57 || i === 0) {
      for (const base of [38.26, 44.19, 49.48]) {
        f.plate(dark, f.m, base + 1.59, 0.077, f.length, 3.18)
        f.plate(0x242625, f.m, base + 1.49, 0.091, f.length, 2.96)
        f.box(stone, f.m, base - 0.26, 0.166, f.length + 0.18, 0.64, 0.612)
        if (near) f.box(trim, f.m, base + 3.18, 0.204, f.length, 0.201, 0.569)
      }
    }
    if (i === 1) {
      f.box(stone, 1.13, 47.2, 0.42, 2.19, 22.2, 1.1)
      f.plate(trim, 2.52, 47.21, 0.076, 0.251, 19.48)
    }
    if (i === 3) {
      f.plate(dark, f.m, 40.58, 0.076, 22.8, 3.66)
      if (near)
        for (let j = -4; j <= 4; j++) f.box(stone, f.m + j * 2.7, 40.62, 0.421, 0.299, 4.17, 0.828)
    }
    if (i === 3 || i === 8 || i === 16 || i === 22) {
      const n = i === 3 ? 10 : Math.floor(f.length / 3)
      for (let j = 0; j < n; j++)
        slit(f, ((j + 0.5) * f.length) / n, i === 3 ? 42.96 : 40.23, i === 3 ? 2 : 3, near)
    }
  }
}
function slit(f: Face, x: number, base: number, n: number, near: boolean) {
  for (let k = 0; k < n; k++) {
    const h = base + k * 4.11
    f.plate(dark, x, h + 1.92, 0.052, 1.967, 3.733)
    f.plate(glass, x + 0.194, h + 1.82, 0.068, 1.42, 3.33)
    windowBand(f.g, 1, k, Math.round(2 * x))
    if (near) f.plate(trim, x + 0.91, h + 1.83, 0.081, 0.152, 3.5)
    if (near) {
      f.box(stone, x - 0.917, h + 2.04, 0.436, 0.544, 4.094, 0.889)
      f.box(light, x, h - 0.01, 0.336, 2.32, 0.33, 0.701)
      f.plate(flash, x + 0.194, h + 1.36, 0.118, 1.42, 0.077)
      f.plate(flash, x + 0.149, h + 1.84, 0.12, 0.069, 3.32)
    }
  }
}
function entrance(f: Face, level: number, near: boolean) {
  const n = Math.floor(f.length / 2.55)
  for (let j = 0; j < n; j++) {
    const x = f.m + ((n - 1) / 2 - j) * 2.15
    f.plate(dark, x, level + 2.27, 0.091, 2.153, 4.54)
    f.plate(glass, x, level + 2.27, 0.122, 2.04, 4.23)
    windowBand(f.g, 1, 4, j + 17)
    if (near) {
      f.box(flash, x, level + 2.93, 0.15, 2.092, 0.127, 0.124)
      f.box(flash, x, level + 1.44, 0.15, 0.096, 2.91, 0.128)
    }
  }
  f.box(trim, f.m, level + 4.66, 0.793, n * 2.25, 0.438, 1.82)
}
