import {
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
  sand,
  shell,
  side,
  steel,
  storefront,
  tan,
  teal,
  white,
  type Ground,
} from './brazosFacade'
import { numerals } from './brazosSixth'
import type { BrazosPlate } from './brazosPairPlan'
import type { Face } from './frontage'
import {
  annexId,
  homes,
  jacintoTenthPlates,
  lowId,
  plazaBlock,
  podium,
  publicId,
  residentialId,
  veterans,
} from './jacintoTenthPlan'
import type { Batch } from './mesh'
import type { Building } from './world'
import { probeWindows } from './windowGrid'

const copper = 0xa96041,
  marine = 0x356789,
  jade = 0x7aab9d,
  zinc = 0x8e9799
function glazing(g: Batch, near: boolean, inside: boolean, l?: Batch) {
  const row = storefront(near, inside, l)
  row(face(g, 257.19, 252.54, 241.42, 252.35), 34.37, 36.93, 5, 4, iron)
  row(face(g, 263.82, 251.99, 257.55, 251.92), 33.56, 36.11, 2, 4, marine, 0.83)
  row(face(g, 278.12, 252.96, 264.2, 252.79), 32.81, 35.71, 4, 0, iron, 1.42)
  row(face(g, 291.42, 253.11, 278.12, 252.96), 31.68, 35.71, 4, 4, iron, 1.42)
  row(face(g, 306.25, 253.29, 291.42, 253.11), 30.84, 35.71, 5, 0, iron, 1.42)
  row(side(g, podium, 16), 30.82, 35.68, 3, 0, iron, 1.41)
}
// Rounded stacked balcony edges offset a flat panelled wall.
function balcony(f: Face, y: number, t: number, near: boolean) {
  const n = 8
  for (let i = 0; i < n; i++) {
    const a = (i * Math.PI) / n,
      b = ((i + 1) * Math.PI) / n
    const step = (theta: number, h: number) =>
      f.at(t - 2.17 * Math.cos(theta), y + h, 0.1 + 1.91 * Math.sin(theta))
    const start = f.g.pos.length / 3
    f.g.vertex(...f.at(t, y, 0.092), concrete)
    f.g.vertex(...step(a, 0), concrete)
    f.g.vertex(...step(b, 0), concrete)
    f.g.idx.push(start, start + 1, start + 2)
    f.g.quad(step(a, -0.178), step(b, -0.178), step(b, 0), step(a, 0), pale)
    f.g.quad(step(a, 0.106), step(b, 0.106), step(b, 0.943), step(a, 0.943), 0x768890)
    for (const h of near ? [0.193, 0.51, 0.845, 1.01] : [1.01]) {
      const rail = (theta: number, r: number) =>
        f.at(t - 2.204 * Math.cos(theta), y + h + r, 0.11 + 1.938 * Math.sin(theta))
      f.g.quad(rail(a, 0), rail(b, 0), rail(b, 0.046), rail(a, 0.046), white)
    }
    if (near) f.plate(white, t - 2.205 * Math.cos(a), y + 0.539, 0.13 + 1.946 * Math.sin(a), 0.048, 1.074)
  }
}
function apartments(f: Face, n: number, rows: number, near: boolean, phase: number, colors: number[]) {
  const w = f.length / n
  for (let i = 0; i < n; i++) {
    const x = w * (i + 0.5),
      bg = colors[i % colors.length]
    f.plate(bg, x, 36.17 + 1.619 * rows, 0.055, w, 3.238 * rows)
    for (let j = 0; j < rows; j++) {
      const y = 36.17 + 3.238 * j
      f.plate(iron, x, y + 1.71, 0.081, w * 0.676, 2.014)
      pane(f, blueGrey, x, y + 1.71, 0.103, w * 0.639, 1.925, 2, i + phase)
      if (near) {
        f.plate(zinc, x, y + 1.292, 0.152, w * 0.647, 0.052)
        f.plate(white, x, y + 0.718, 0.153, w * 0.693, 0.094)
        f.plate(iron, x, y + 0.026, 0.101, w, 0.042)
      }
    }
    if (near) pier(f, concrete, x - w * 0.48, 36.173, 36.17 + 3.238 * rows, 0.124, 0.066)
  }
  ledge(f, white, 36.17 + 3.238 * rows - 0.064, 0.266, 0.128, near)
}
function studios(g: Batch, near: boolean, l?: Batch) {
  shell(g, podium, concrete)
  for (const [j, p] of homes.entries()) shell(g, p, j === 7 ? marine : j === 6 ? tan : jade)
  const f = side(g, homes[0], 3)
  apartments(f, 6, 4, near, 0, [marine, marine, tan, tan, copper, jade])
  apartments(side(g, homes[1], 3), 8, 3, near, 6, [jade, jade, copper, jade, jade, tan, tan, copper])
  apartments(side(g, homes[2], 3), 4, 3, near, 14, [tan, copper, jade, jade])
  apartments(side(g, homes[2], 2), 8, 3, near, 18, [jade, copper, tan, tan])
  apartments(side(g, homes[4], 2), 3, 4, near, 27, [zinc, marine, marine])
  apartments(side(g, homes[4], 1), 4, 4, near, 32, [copper, tan, jade, jade])
  apartments(side(g, homes[3], 1), 15, 4, near, 46, [zinc, jade, jade, copper, tan])
  for (const [i, j, n, rows] of [
    [0, 1, 6, 4],
    [1, 1, 8, 3],
    [3, 3, 15, 4],
    [2, 0, 8, 3],
  ])
    apartments(side(g, homes[i], j), n, rows, near, 62 + i, [pale, jade])
  for (let j = 0; j < 4; j++) balcony(f, 36.22 + 3.238 * j, 3.56, near)
  for (const i of [0, 1, 2]) {
    const a = side(g, homes[i], 3)
    ledge(a, white, 36.19, 1.876, 0.19, near)
  }
  for (const i of [5, 9, 13]) {
    const a = side(g, podium, i)
    pane(a, glass, a.m, 33.37, 0.068, a.length - 0.53, 3.87, 3, i)
    ledge(a, pale, 35.69, 0.44, 0.19, near)
  }
  const alley = side(g, podium, 1)
  for (let j = 0; j < 14; j++) {
    const t = ((j + 0.5) * alley.length) / 14
    alley.plate(dark, t, 34.88, 0.049, 3.84, 1.489)
    if (near) for (let k = 0; k < 6; k++) alley.plate(zinc, t, 34.27 + 0.228 * k, 0.087, 3.88, 0.062)
  }
  if (near) numerals(side(g, podium, 19), 309, 3.3, 36.58, 0.11, 0.52, marine, white, l)
}
function veteransOffice(g: Batch, cap: BrazosPlate, near: boolean, l?: Batch) {
  shell(g, veterans, 0xbd805c, concrete, true)
  shell(g, cap, zinc)
  for (const i of [0, 5, 8]) {
    const f = side(g, veterans, i)
    const n = Math.round(f.length / 3.879)
    for (let j = 0; j < 6; j++)
      for (let k = 0; k < n; k++) {
        const w = f.length / n,
          t = (k + 0.5) * w,
          y = 36.26 + j * 3.239
        const wide = i === 8 || k === 0
        pane(
          f,
          wide ? teal : blueGrey,
          t,
          y,
          0.062,
          w * (wide ? 0.835 : 0.691),
          2.08,
          wide ? 3 : 2,
          18 + k
        )
        if (near) {
          f.plate(steel, t, y - 1.06, 0.152, w * (wide ? 0.872 : 0.726), 0.123)
          f.plate(zinc, t, y - 0.43, 0.13, w * (wide ? 0.821 : 0.677), 0.066)
        }
      }
    ledge(f, concrete, 54.49, 0.238, 0.231, near)
    if (i === 0 || i === 8) {
      f.box(iron, f.m, 53.67, 0.811, f.length, 0.135, 1.798)
      if (near)
        for (let j = 0; j < n; j++) {
          const t = ((j + 0.5) * f.length) / n
          f.box(steel, t, 53.07, 0.836, 0.098, 0.112, 2.01, -0.558)
          for (let k = 0; k < 4; k++)
            f.box(zinc, t + ((k - 1.5) * f.length) / n / 4, 53.762, 0.951, 0.063, 0.087, 1.578)
        }
    }
  }
  const street = side(g, veterans, 3)
  pane(street, glass, street.m, 36.32, 0.069, 4.406, 3.422, 4, 1)
  street.box(iron, street.m, 38.18, 0.765, 5.49, 0.185, 1.617)
  if (near) numerals(street, 1011, street.m, 38.61, 0.106, 0.542, iron, pale, l)
}
function publicBlock(g: Batch, near: boolean, l?: Batch) {
  for (const [j, p] of plazaBlock.entries()) shell(g, p, j === 0 ? 0xd5d1c8 : concrete)
  const a = plazaBlock[0]
  for (const i of [0, 2, 4, 5, 6, 7]) {
    const f = side(g, a, i),
      n = Math.round(f.length / 4.11)
    const low = i === 7 ? 37.67 : 32.17
    for (const [y, h] of [
      [34.822, 3.6],
      [39.873, 3.19],
      [44.171, 3.17],
    ]) {
      if (y < low) continue
      pane(f, glass, f.m, y, 0.062, f.length - 0.675, h, n * 2, i)
      if (near) f.plate(steel, f.m, y - 0.51, 0.131, f.length - 0.734, 0.091)
    }
    for (let j = 0; j <= n; j++) {
      const t = 0.296 + (j * (f.length - 0.592)) / n
      pier(f, pale, t, low, 46.42, 0.351, 0.59)
      if (near) {
        f.plate(white, t - 0.217, (low + 46.42) / 2, 0.36, 0.128, 46.42 - low)
        f.plate(concrete, t + 0.262, (low + 46.42) / 2, 0.36, 0.058, 46.42 - low)
      }
    }
    for (const y of [37.64, 41.88, 46.37]) ledge(f, concrete, y, 0.38, 0.491, near)
    if (near && low < 33)
      for (let j = 1; j < n; j += 2) lamp(f, l, (j * f.length) / n, 37.32, 0.193, 0.927)
  }
  for (const j of [1, 2, 4])
    for (let i = 0; i < 4; i++) {
      const p = plazaBlock[j],
        f = side(g, p, i)
      f.plate(zinc, f.m, p[2] - 1.43, 0.061, f.length - 0.57, 2.316)
      if (near)
        for (let k = 0; k < 9; k++)
          f.plate(iron, f.m, p[2] - 0.443 - 0.248 * k, 0.089, f.length - 0.504, 0.111)
    }
  for (const i of [3, 4, 5]) {
    const f = side(g, plazaBlock[3], i),
      n = Math.round(f.length / 5.06)
    ledge(f, pale, 37.39, 0.23, 0.286, near)
    for (let j = 0; j < n; j++) {
      const t = (f.length * (j + 0.5)) / n
      f.plate(night, t, 36.03, 0.059, f.length / n - 0.706, 1.745)
      pier(f, sand, t - (f.length / n) * 0.443, 30.02, 37.19, 0.197, 0.331)
    }
  }
}
function small(g: Batch, p: BrazosPlate, id: string, near: boolean) {
  const booth = id !== lowId && id !== annexId
  shell(g, p, booth ? steel : id === lowId ? tan : concrete, concrete, id === lowId)
  for (let i = 0; i < p[0].length; i++) {
    const f = side(g, p, i),
      n = Math.max(1, Math.round(f.length / 3.812))
    ledge(f, booth ? iron : pale, p[2] - 0.138, 0.172, 0.23, near)
    if (id === annexId && i !== 1) continue
    if (booth || id === annexId) {
      pane(f, glass, f.m, p[2] - 1.28, 0.067, f.length - 0.493, 1.118, n, i)
      continue
    }
    for (let j = 0; j < n; j++) {
      const t = ((j + 0.5) * f.length) / n
      for (const y of [35.17, 38.49]) {
        pane(f, blueGrey, t, y, 0.072, f.length / n - 0.776, 1.92, 2, j)
        if (near) f.plate(pale, t, y - 0.976, 0.163, f.length / n - 0.614, 0.177)
      }
      if (near) pier(f, sand, t - (0.461 * f.length) / n, 31.73, 40.06, 0.131, 0.21)
    }
  }
}
export function jacintoTenthDisplays(b: Building, g: Batch, _ground: Ground) {
  if (b.id === residentialId) glazing(g, true, true)
}
export function jacintoTenthExterior(
  b: Building,
  g: Batch,
  _ground: Ground,
  near: boolean,
  probe = 0.5,
  l?: Batch
) {
  const p = jacintoTenthPlates(b)
  if (!p.length) return
  const start = g.uv.length
  if (b.id === residentialId) {
    studios(g, near, l)
    veteransOffice(g, p[1], near, l)
    glazing(g, near, false, l)
  } else if (b.id === publicId) publicBlock(g, near, l)
  else small(g, p[0], b.id, near)
  probeWindows(g, start, probe)
}
