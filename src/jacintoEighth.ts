import {
  blue,
  blueGrey,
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
import type { Face } from './frontage'
import { numerals } from './brazosSixth'
import type { BrazosPlate } from './brazosPairPlan'
import {
  churchId,
  historic,
  isJacintoEighth,
  office,
  officeId,
  parish,
  parking,
} from './jacintoEighthPlan'
import type { Batch, V } from './mesh'
import type { Building } from './world'
import { probeWindows } from './windowGrid'

const stone = 0xe3d1b4,
  granite = 0x786c69,
  navy = 0x2e4f76
function triangle(g: Batch, a: V, b: V, c: V, color: number) {
  const i = g.pos.length / 3
  for (const p of [a, b, c]) g.vertex(...p, color)
  g.idx.push(i, i + 1, i + 2)
}
function gable(g: Batch, p: BrazosPlate, i: number, eave: number, color: number, near: boolean) {
  shell(g, [p[0], null, eave], color)
  const f = side(g, p, i),
    d = side(g, p, 1 - i).length,
    h = p[2]
  for (const s of [0, -d]) {
    triangle(g, f.at(0, eave, s), f.at(f.length, eave, s), f.at(f.m, h, s), color)
    const x = s === 0 ? 0 : f.length
    g.quad(f.at(x, eave, 0), f.at(f.m, h, 0), f.at(f.m, h, -d), f.at(x, eave, -d), steel)
    if (near)
      for (let j = 0.1; j < d - 0.08; j += 1.17)
        g.quad(
          f.at(x, eave + 0.025, -j),
          f.at(f.m, h + 0.025, -j),
          f.at(f.m, h + 0.025, -j - 0.05),
          f.at(x, eave + 0.025, -j - 0.05),
          0x737d87
        )
  }
}
function glazing(id: string, g: Batch, near: boolean, inside: boolean, l?: Batch) {
  if (id !== churchId) return
  const row = storefront(near, inside, l)
  row(side(g, parish[5], 1), 23.13, 27.63, 4, 4, navy, 0.79)
  row(side(g, parish[7], 1), 26.53, 30.03, 2, 4, navy, 1.11)
}
function lancet(f: Face, t: number, y: number, w: number, h: number, near: boolean, door = false) {
  const spring = y + h - 0.78 * w
  for (const [a, d, c] of [
    [w * 0.5 + 0.21, 0.067, sand],
    [w * 0.5 + 0.13, 0.108, pale],
    [w * 0.5, 0.136, door ? wood : night],
  ]) {
    f.plate(c, t, (spring + y) / 2, d, a * 2, spring - y)
    for (const s of [-1, 1]) {
      const pt = (k: number) => f.at(t + s * a * (1 - k * k), spring + k * a * 1.56, d)
      for (let i = 0; i < 4; i++) triangle(f.g, f.at(t, spring, d), pt(i * 0.25), pt((i + 1) * 0.25), c)
    }
  }
  if (!door) pane(f, glass, t, (spring + y) / 2, 0.145, w - 0.1, spring - y, 2, Math.floor(t * 7))
  f.plate(iron, t, (spring + y) / 2, 0.162, 0.053, spring - y)
  f.plate(pale, t, spring, 0.18, w, 0.092)
  if (near) {
    for (const s of [-1, 1]) {
      pier(f, pale, t + s * (w * 0.5 + 0.132), y, spring, 0.211, 0.178)
      if (!door)
        for (let j = 0; j < 5; j++)
          f.plate(
            [0x633d39, 0x446775, 0x42566b, 0x664769, 0xa38556][j],
            t + s * w * 0.235,
            y + ((spring - y) * (j + 0.5)) / 5,
            0.155,
            w * 0.379,
            (spring - y) * 0.173
          )
    }
    f.box(stone, t, y - 0.14, 0.106, w + 0.526, 0.245, 0.346)
  }
}
function congregation(g: Batch, near: boolean, l?: Batch) {
  gable(g, historic[0], 1, 37.73, stone, near)
  for (const p of historic.slice(1)) shell(g, p, stone)
  for (const i of [0, 2]) {
    const f = side(g, historic[0], i)
    for (let j = 0; j < 7; j++) {
      const t = (f.length * (j + 0.5)) / 7
      lancet(f, t, 30.16, 1.53, 6.35, near)
      pier(f, sand, t - 2.084, 25.67, 37.74, 0.33, 0.44)
      if (near && j % 2 === 1) {
        const a = f.at(t - 0.889, 39.08, -1.47),
          b = f.at(t + 0.889, 39.08, -1.47),
          c = f.at(t, 40.45, -1.47),
          e = f.at(t, 40.45, -3.19)
        triangle(g, a, b, c, stone)
        triangle(g, a, c, e, iron)
        triangle(g, b, c, e, iron)
        f.plate(iron, t, 39.45, -1.42, 0.632, 0.479)
      }
    }
    ledge(f, pale, 37.53, 0.402, 0.297, near)
  }
  const b = historic[1],
    front = side(g, b, 1)
  for (let i = 0; i < 4; i++) {
    const f = side(g, b, i)
    if (i !== 3) for (const t of [f.m - 0.921, f.m + 0.921]) lancet(f, t, 39.95, 1.13, 3.59, near)
    for (const h of [38.94, 44.62]) ledge(f, pale, h, 0.236, 0.248, near)
    for (let j = 0; j < 4; j++)
      f.box(stone, 0.413 + ((f.length - 0.826) * j) / 3, 45.56, 0.01, 0.686, 0.941, 0.511)
  }
  lancet(front, front.m, 26.51, 2.93, 6.2, near, true)
  lancet(front, front.m, 33.1, 1.93, 4.82, near)
  front.box(iron, front.m, 46.15, -0.11, 0.131, 2.391, 0.126)
  front.box(iron, front.m, 46.77, -0.11, 1.384, 0.127, 0.124)
  for (let j = 0; j < 4; j++) {
    const p = parish[j]
    gable(g, p, j === 1 ? 1 : 0, 36.32, stone, near)
    for (const i of j === 1 ? [0, 2] : [1, 3]) {
      const f = side(g, p, i)
      for (let y = 28.09; y <= 35; y += 3.73)
        pane(f, blueGrey, f.m, y, 0.062, f.length - 0.741, 2.38, Math.round(f.length / 2), 11 + j)
      const n = Math.max(2, Math.round(f.length / 3.215))
      for (let k = 0; k <= n; k++)
        pier(f, stone, 0.261 + (k * (f.length - 0.522)) / n, 26.47, 34.28, 0.156, 0.517)
      ledge(f, pale, 36.06, 0.246, 0.242, near)
    }
  }
  for (const p of parish.slice(4)) shell(g, p, stone)
  for (let i = 0; i < 2; i++) {
    const f = side(g, parish[4 + i], i ? 1 : 2)
    for (let j = 0; j < 2; j++)
      pane(
        f,
        blueGrey,
        f.m,
        (i ? 29.86 : 24.66) + j * 4.02,
        0.068,
        f.length - 0.56,
        2.674,
        Math.round(f.length / 1.59),
        13
      )
    ledge(f, sand, parish[4 + i][2] - 0.239, 0.216, 0.173, near)
  }
  if (near) numerals(side(g, parish[5], 1), 304, 6.96, 28.19, 0.319, 0.446, navy, white, l)
}
function garage(g: Batch, near: boolean, l?: Batch) {
  for (const [j, p] of parking.entries()) {
    shell(g, p, concrete)
    if (j > 5) {
      const f = side(g, p, 1),
        d = side(g, p, 0).length,
        y = p[1]!
      g.quad(f.at(0, y, 0), f.at(f.length, y, 0), f.at(f.length, y, -d), f.at(0, y, -d), iron)
      for (const k of [0, 2])
        if (j === 8) pane(side(g, p, k), glass, d / 2, y + 4.23, 0.083, d - 0.44, 4.7, 5, j)
    }
  }
  recess(face(g, 304.02, 609.18, 304.02, 601.75), 9.57, 20.51, 28.39, near, l)
  for (const i of [0, 1, 2, 3]) {
    const f = side(g, parking[1], i),
      n = Math.round(f.length / 6.05)
    for (let j = 0; j < 6; j++) {
      const y = 30.09 + j * 3.119
      f.plate(night, f.m, y, 0.051, f.length - 0.74, 1.793)
      f.plate(pale, f.m, y - 0.904, 0.105, f.length - 0.45, 0.125)
      if (near) f.plate(steel, f.m, y - 0.56, 0.116, f.length - 0.58, 0.093)
    }
    for (let j = 0; j <= n; j++)
      pier(f, stone, 0.354 + ((f.length - 0.708) * j) / n, 28.39, 47.08, 0.175, 0.674)
    ledge(f, pale, 46.81, 0.294, 0.342, near)
    for (const p of parking.slice(2, 5)) {
      const a = side(g, p, i)
      a.plate(iron, a.m, p[2] - 1.81, 0.051, a.length - 0.614, 1.75)
      ledge(a, stone, p[2] - 0.271, 0.165, 0.216, near)
    }
  }
  const street = side(g, parking[0], 9)
  for (let j = 0; j < 9; j++) street.plate(iron, 3.1 + 6.17 * j, 27.19, 0.06, 5.27, 1.41)
  if (near) numerals(side(g, parking[1], 2), 710, 7.65, 28.81, 0.274, 0.459, iron, pale, l)
}
// Chamfered concrete fins on the municipal-facing elevations. The
// continuous dark band behind them lets the batched glass keep its probes.
function officeScreen(f: Face, near: boolean) {
  const n = Math.round(f.length / 2.41),
    w = f.length / n,
    rise = 3.741
  for (let j = 0; j < 10; j++) {
    const y = 31.24 + j * rise
    pane(f, glass, f.m, y + rise * 0.49, 0.061, f.length - 0.324, 3.299, n, 31 + Math.round(f.length))
    f.plate(pale, f.m, y + 0.084, 0.374, f.length, 0.291)
    if (near)
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) * w
        f.plate(steel, t, y + 1.011, 0.106, w - 0.212, 0.065)
        for (const s of [-1, 1]) {
          const x = t + s * (w / 2 - 0.163)
          for (const [h, dh] of [
            [y + 0.183, 0.536],
            [y + 3.529, -0.536],
          ])
            triangle(f.g, f.at(x, h, 0.36), f.at(x - s * 0.382, h, 0.36), f.at(x, h + dh, 0.36), pale)
        }
      }
  }
  for (let j = 0; j <= n; j++)
    pier(f, pale, 0.158 + (j * (f.length - 0.316)) / n, 31.24, 68.65, 0.412, 0.341)
  ledge(f, concrete, 68.45, 0.435, 0.31, near)
}
function stacked(g: Batch, near: boolean, l?: Batch) {
  for (const [j, p] of office.entries()) shell(g, p, j === 0 ? granite : pale, concrete)
  for (let i = 0; i < 4; i++) {
    officeScreen(side(g, office[1], i), near)
    const f = side(g, office[2], i)
    f.plate(iron, f.m, 71.04, 0.059, f.length - 0.619, 3.44)
    if (near)
      for (let j = 0; j < 11; j++) f.plate(steel, f.m, 69.55 + 0.309 * j, 0.084, f.length - 0.657, 0.083)
    ledge(f, pale, 74.11, 0.262, 0.236, near)
  }
  for (const i of [0, 5, 9, 10, 11]) {
    const f = side(g, office[0], i)
    if (f.length < 3) continue
    const n = Math.round(f.length / 4.02)
    pane(f, blue, f.m, 28.54, 0.058, f.length - 0.45, 4.15, 2 * n, i + 23)
    for (let j = 0; j <= n; j++)
      pier(f, granite, 0.245 + (j * (f.length - 0.49)) / n, 23.46, 31.17, 0.207, 0.468)
    ledge(f, pale, 31.02, 0.26, 0.268, near)
    if (near) for (let j = 0; j < n; j += 2) lamp(f, l, ((j + 0.5) * f.length) / n, 30.74, 0.19, 0.728)
  }
}
export function jacintoEighthDisplays(b: Building, g: Batch, _ground: Ground) {
  if (isJacintoEighth(b.id)) glazing(b.id, g, true, true)
}
export function jacintoEighthExterior(
  b: Building,
  g: Batch,
  _ground: Ground,
  near: boolean,
  probe = 0.5,
  l?: Batch
) {
  if (!isJacintoEighth(b.id)) return
  const start = g.uv.length
  if (b.id === officeId) stacked(g, near, l)
  else {
    congregation(g, near, l)
    garage(g, near, l)
  }
  glazing(b.id, g, near, false, l)
  probeWindows(g, start, probe)
}
