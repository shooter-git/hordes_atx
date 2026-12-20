import type { Building, Point } from './world'
import type { Batch, V } from './mesh'
import type { Face } from './frontage'
import { lettering } from './rioLetters'
import { annex, houghton, nedGranger, grangerPlates } from './grangerPlan'
import { probeWindows } from './windowGrid'
import {
  arch,
  steel,
  iron,
  silver,
  glass,
  cream,
  pearl,
  sand,
  slate,
  face,
  level,
  at,
  mechanical,
  pier,
  shelf,
  windows,
  stone,
  type Ground,
  type Pass,
  type Plates,
} from './lavacaDetails'

const chalk = 0xf1eee4,
  lead = 0x535865,
  casing = 0xb3afa2
function tri(g: Batch, c: number, a: V, b: V, d: V) {
  const k = g.pos.length / 3
  for (const p of [a, b, d]) g.vertex(...p, c)
  g.idx.push(k, k + 1, k + 2)
}
function sash(
  f: Face,
  x: number,
  y: number,
  w: number,
  h: number,
  cols: number,
  rows: number,
  near: boolean,
  d = 0.053,
  trim = chalk
) {
  f.plate(iron, x, y + h / 2, d - 0.012, w + 0.14, h + 0.14)
  windows(f, glass, x, w, y, y + h, d, cols, rows, Math.round(x * 17))
  if (!near) return
  for (let j = 0; j <= cols; j++)
    f.plate(trim, x + w * (j / cols - 0.5), y + h / 2, d + 0.022, 0.047, h + 0.09)
  for (let j = 0; j <= rows; j++) f.plate(trim, x, y + (h * j) / rows, d + 0.026, w + 0.05, 0.051)
}
function dormer(f: Face, x: number, y: number, near: boolean) {
  const g = f.g
  f.plate(chalk, x, y + 0.67, 0.136, 1.49, 1.86)
  sash(f, x, y, 0.958, 1.462, 2, 2, near, 0.165)
  shelf(f, casing, x, 1.18, y - 0.126, 0.102, 0.285)
  tri(
    g,
    chalk,
    f.at(x - 0.745, y + 1.6, 0.136),
    f.at(x + 0.745, y + 1.6, 0.136),
    f.at(x, y + 2.26, 0.136)
  )
  for (const s of [-1, 1]) {
    const l = x + s * 0.745,
      e = x + s * 0.894
    g.quad(
      f.at(l, y - 0.26, 0.136),
      f.at(l, y - 0.26, -1.46),
      f.at(l, y + 1.6, -1.46),
      f.at(l, y + 1.6, 0.136),
      casing
    )
    g.quad(
      f.at(e, y + 1.51, 0.314),
      f.at(e, y + 1.51, -1.46),
      f.at(x, y + 2.31, -1.46),
      f.at(x, y + 2.31, 0.314),
      lead
    )
    g.quad(
      f.at(e, y + 1.51, 0.314),
      f.at(x, y + 2.31, 0.314),
      f.at(x, y + 2.18, 0.314),
      f.at(e, y + 1.38, 0.314),
      chalk
    )
  }
}
function mansard(o: Pass, core: Point[], deck: Point[], lantern: Point[]) {
  const { g, near } = o
  g.cap(deck, 45.13, slate)
  for (let i = 0; i < 4; i++) {
    const f = face(g, core, i),
      t = face(g, deck, i)
    const pt = (end: number, q: number): V => {
      const a = f.at(f.length * end, 42.32, 0),
        b = t.at(t.length * end, 45.13, 0)
      return [a[0] + (b[0] - a[0]) * q, 42.32 + 2.81 * q, a[2] + (b[2] - a[2]) * q]
    }
    const n = near ? 15 : 1
    for (let j = 0; j < n; j++) {
      const a = j / n,
        b = (j + 1) / n
      g.quad(pt(0, a), pt(1, a), pt(1, b), pt(0, b), [lead, 0x606474, lead, 0x494e5a, 0x525865][j % 5])
    }
    // The original low south stair dormer interrupts the eaves.
    const stair = 0.617 * f.length
    const spans =
      i === 1
        ? [
            [0, stair - 0.765],
            [stair + 0.765, f.length],
          ]
        : [[0, f.length]]
    for (const [l, r] of spans) {
      const m = (l + r) / 2,
        w = r - l
      shelf(f, chalk, m, w + 0.09, 42.12, 0.2, 0.316, casing)
      if (near) {
        f.plate(casing, m, 42.013, 0.06, w, 0.214)
        for (let x = l + 0.115; x < r - 0.063; x += 0.245) pier(f, chalk, x, 0.13, 41.926, 42.12, 0.173)
        shelf(f, pearl, m, w + 0.06, 41.829, 0.094, 0.18)
      }
    }
    if (i === 0) dormer(f, f.m, 42.59, near)
    if (i === 1) {
      dormer(f, 0.284 * f.length, 42.59, near)
      dormer(f, 0.617 * f.length, 41.34, near)
    }
    if (i === 3) dormer(f, 0.535 * f.length, 42.59, near)
    const l = face(g, lantern, i)
    l.plate(chalk, l.m, 46.075, 0, l.length, 1.89)
    l.plate(iron, l.m, 46.08, 0.017, 0.883, 1.224)
    if (near) for (let j = 0; j < 12; j++) l.plate(casing, l.m, 45.534 + j * 0.097, 0.048, 0.885, 0.063)
    shelf(l, chalk, l.m, l.length + 0.36, 46.87, 0.15, 0.18)
    tri(g, lead, l.at(-0.19, 47.02, 0.19), l.at(l.length + 0.19, 47.02, 0.19), at(-362.98, 166.12, 47.72))
  }
}
function carriageHouse(o: Pass, plates: Plates) {
  const { g, b, ground, near } = o
  const core = plates[1][0]
  const ext = b.p.slice(0, 4)
  g.cap(ext, 40.6, slate)
  for (let i = 0; i < 3; i++) {
    const f = face(g, ext, i)
    stone(f, pearl, 35, 40.6, true)
    shelf(f, chalk, f.m, f.length, 40.56, 0.31, 0.129)
    if (i === 1) {
      sash(f, 0.34 * f.length, 38.01, 3.32, 1.92, 6, 4, near, 0.05, steel)
      const x = 0.79 * f.length,
        y = level(f, x, ground)
      sash(f, x, y - 0.08, 1.05, 2.309, 1, 2, near, 0.06, steel)
      f.box(steel, x, y + 2.546, 0.5, 1.6, 0.1, 1.08, 0.12)
      if (near) f.box(silver, x + 0.38, y + 1.06, 0.154, 0.048, 0.326, 0.108)
    } else sash(f, f.m, 38.36, 1.21, 1.531, 2, 3, near, 0.05, steel)
  }
  for (let i = 0; i < 4; i++) {
    const f = face(g, core, i)
    stone(f, chalk, 35, 42.32, true)
    if (i === 1) {
      const x = 0.284 * f.length
      arch(f, x, 39.603, 1.145, 0.242, 0.189, 0.084, casing, near ? 16 : 6)
      sash(f, x, 38.31, 2.29, 1.293, 6, 3, near)
      f.plate(pearl, x, 37.635, 0.082, 2.3, 1.352)
      if (near) for (let j = 0; j < 8; j++) f.plate(casing, x, 37.22 + 0.141 * j, 0.09, 2.29, 0.014)
    }
    if (i === 1 || i === 3) {
      const x = f.length * (i === 1 ? 0.617 : 0.38),
        y = level(f, x, ground),
        h = i === 1 ? 2.13 : 1.83
      f.plate(iron, x, y + h / 2, 0.029, 1.03, h + 0.22)
      f.plate(0x665447, x, y + h / 2 - 0.06, 0.058, 0.86, h + 0.127)
      sash(f, x, y + h + 0.049, 0.86, 0.386, 2, 1, near)
      if (near) {
        if (i === 3)
          for (let j = -3; j <= 3; j++) {
            const at = (s: number, r: number) =>
              f.at(x + s * 0.421, y + 0.84 + 0.171 * j + s * 0.291 + r * 0.009, 0.081)
            g.quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), 0x483a33)
          }
        f.box(steel, x - 0.31, y + 0.968, 0.146, 0.084, 0.083, 0.153)
      }
    }
    if (i >= 2) {
      for (const t of i === 2 ? [0.35, 0.8] : [0.164, 0.536]) {
        const x = t * f.length
        sash(f, x, 38.076, 0.965, 1.704, 2, 2, near)
        arch(f, x, 39.78, 0.483, 0.13, 0.159, 0.083, casing, near ? 10 : 5)
        shelf(f, casing, x, 1.19, 37.9, 0.139, 0.161)
      }
      if (i === 2) for (const y of [38.2, 40.51]) f.plate(steel, 0.63 * f.length, y, 0.061, 0.334, 0.373)
    }
  }
  mansard(o, core, plates[4][0], plates[5][0])
}
function carriageAnnex(o: Pass, plates: Plates) {
  const { g, near } = o
  for (const [j, [p, , Y]] of plates.slice(0, 2).entries()) {
    g.cap(p, Y, slate)
    for (let i = 0; i < 4; i++) {
      const f = face(g, p, i)
      if (j === 0 && i === 3) continue
      if (j === 1 && i === 1) {
        f.plate(sand, f.m, 48.705, 0, f.length, 0.21)
        continue
      }
      stone(f, sand, 35, Y)
      shelf(f, pearl, f.m, f.length, Y - 0.085, 0.226, 0.072)
      if (i !== 1 && i !== 2) continue
      const n = Math.round(f.length / 3.65)
      for (let r = 0; r < 3; r++)
        for (let k = 0; k < n; k++) {
          const x = ((k + 0.5) * f.length) / n
          sash(f, x, 38.08 + r * 3.57, 2.35, 1.877, 3, 1, near, 0.061, steel)
          if (near) shelf(f, pearl, x, 2.52, 37.97 + r * 3.57, 0.102, 0.127)
        }
    }
  }
  const [p, , y] = plates[2]
  g.cap(p, y, cream)
  for (let i = 0; i < 4; i++) stone(face(g, p, i), sand, 48.58, y)
}

// The shared sign alphabet has no G or V. Finish those three characters
// locally rather than changing the text on every other sign in the city.
function plaque(f: Face, x: number, y: number) {
  lettering(f, 'TRA IS COUNTY', x, y, 0.794, 0.23, iron)
  lettering(f, 'NED CRANCER', x, y - 0.36, 0.794, 0.146, iron)
  const v = x - 3 * 0.23
  for (const s of [-1, 1]) {
    f.g.quad(
      f.at(v, y - 0.121, 0.795),
      f.at(v + s * 0.087, y + 0.119, 0.795),
      f.at(v + s * 0.067, y + 0.119, 0.795),
      f.at(v - s * 0.014, y - 0.121, 0.795),
      iron
    )
    const a = x + (1 + s * 2) * 0.146
    f.plate(iron, a + 0.04, y - 0.37, 0.796, 0.047, 0.012)
    f.plate(iron, a + 0.047, y - 0.39, 0.796, 0.012, 0.051)
  }
}
function portal(o: Pass, f: Face, x: number) {
  const y = level(f, x, o.ground),
    red = 0x945c47,
    shadow = 0x673d33
  for (const s of [-1, 1]) {
    pier(f, shadow, x + s * 3.35, 1.584, y - 0.772, y + 6.48, 0.632)
    pier(f, red, x + s * 3.394, 1.447, y - 0.772, y + 6.48, 0.715)
  }
  shelf(f, red, x, 8.288, y + 6.48, 1.68, 0.724, shadow)
  shelf(f, sand, x, 8.44, y + 8.16, 0.084, 0.788)
  windows(f, glass, x, 5.16, y - 0.178, y + 6.48, 0.224, 6, 3, 130)
  for (let j = -3; j <= 3; j++) f.plate(silver, x + j * 0.854, y + 3.18, 0.241, 0.069, 6.59)
  for (const h of [2.245, 4.259, 6.4]) f.plate(silver, x, y + h, 0.249, 5.153, 0.106)
  f.plate(cream, x, y + 7.33, 0.783, 3.83, 0.965)
  if (!o.near) return
  plaque(f, x, y + 7.514)
  for (const s of [-1, 1]) {
    f.box(silver, x + s * 0.421, y + 1.097, 0.315, 0.745, 0.067, 0.112)
    f.plate(steel, x + s * 0.421, y + 0.098, 0.266, 0.782, 0.196)
    f.box(steel, x + s * 3.52, y + 7.429, 1.277, 0.072, 3.081, 0.076, 0.494)
    f.box(iron, x + s * 2.264, y + 8.304, 0.692, 0.354, 0.171, 0.241)
  }
  for (let j = 1; j < 10; j++)
    for (const s of [-1, 1]) f.plate(shadow, x + s * 3.394, y + 0.648 * j, 0.722, 1.447, 0.019)
  // Small grid-powered light under the photographed lintel.
  if (o.light) f.plate(0xffe2b2, x, y + 6.371, 0.271, 1.985, 0.041, o.light)
}
function civicFacade(o: Pass, f: Face, i: number) {
  const { near } = o
  stone(f, pearl, i === 3 ? 44.54 : 34, 53.56)
  const n = [15, 17, 15, 12, 4][i],
    pitch = (f.length - 2.26) / n,
    center = 1.13 + pitch * 8.5
  for (let j = 0; j <= n; j++) {
    const x = 1.13 + pitch * j
    const lo = i === 3 ? 44.54 : i === 2 && Math.abs(x - center) < 3 ? 43.69 : 35.153
    if (near) pier(f, cream, x, 0.302, lo, 53.37, 0.194)
    else f.plate(cream, x, (lo + 53.37) / 2, 0.17, 0.3, 53.37 - lo)
    if (j === n) continue
    const t = x + pitch / 2
    for (let k = i === 3 ? 2 : 0; k < 5; k++) {
      if (i === 2 && k < 2 && Math.abs(t - center) < 3.87) continue
      const y = 37.015 + k * 3.334
      windows(f, 0x465665, t, pitch - 0.459, y, y + 1.992, 0.049, 3, 1, 7 * j + 31 * k + 19 * i)
      if (!near) continue
      for (const s of [-1, 1])
        f.plate(casing, t + (s * (pitch - 0.459)) / 6, y + 0.994, 0.069, 0.049, 1.992)
    }
  }
  if (near)
    for (let k = i === 3 ? 2 : 0; k < 5; k++) {
      const y = 37.015 + k * 3.334
      for (const h of [0.543, 1.429]) f.plate(casing, f.m, y + h, 0.075, f.length - 2.27, 0.05)
      shelf(f, cream, f.m, f.length, y - 0.135, 0.123, 0.161, casing)
    }
  shelf(f, cream, f.m, f.length, 53.322, 0.798, 0.154, casing)
  if (i === 2) portal(o, f, center)
}
function administration(o: Pass, plates: Plates) {
  const { g, near } = o
  const [main, , high] = plates[0],
    [wing, , low] = plates[1]
  g.cap(main, high, slate)
  g.cap(wing, low, steel)
  for (let i = 0; i < main.length; i++) civicFacade(o, face(g, main, i), i)
  for (let i = 1; i < 4; i++) {
    const f = face(g, wing, i)
    stone(f, sand, 34, low)
    shelf(f, cream, f.m, f.length, 44.37, 0.436, 0.17)
    const n = Math.round(f.length / 5)
    for (let j = 0; j < n; j++) {
      const x = ((j + 0.5) * f.length) / n,
        w = f.length / n - 1.32
      for (const y of [38.58, 42.25]) {
        f.plate(iron, x, y, 0.027, w, 1.391)
        if (near) for (let r = -3; r <= 3; r++) f.plate(steel, x, y + r * 0.18, 0.053, w, 0.065)
      }
    }
  }
  for (const plate of plates.slice(2)) mechanical(o, plate, pearl)
  for (let i = 0; i < 4; i++) {
    const f = face(g, plates[3][0], i)
    for (const y of [58.164, 58.665]) f.plate(steel, f.m, y, 0, f.length, 0.066)
    for (let j = 0; j < 4; j++) f.plate(steel, (f.length * j) / 4, 58.13, 0, 0.065, 1.07)
  }
  // Shallow dished antenna atop the south penthouse, facing the south sky.
  const dish = face(g, plates[4][0], 1)
  dish.box(steel, 1.45, 59.05, -3.41, 0.24, 2.04, 0.29)
  const n = near ? 18 : 10
  function rim(j: number) {
    const a = (j * Math.PI * 2) / n,
      s = Math.sin(a)
    return dish.at(1.45 + 1.61 * Math.cos(a), 60.07 + 1.411 * s, -3.152 - 0.776 * s)
  }
  for (let j = 0; j < n; j++) tri(g, silver, rim(j), rim(j + 1), dish.at(1.45, 59.897, -3.51))
}

export function granger(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  light?: Batch
) {
  const first = g.uv.length,
    plates = grangerPlates(b),
    o = { b, g, ground, near, light }
  if (b.id === houghton) carriageHouse(o, plates)
  if (b.id === annex) carriageAnnex(o, plates)
  if (b.id === nedGranger) administration(o, plates)
  probeWindows(g, first, probe)
}
