import type { Batch } from './mesh'
import type { Building } from './world'
import type { Face } from './frontage'
import { probeWindows } from './windowGrid'
import {
  face,
  level,
  windows,
  shelf,
  shop,
  opening,
  pier,
  steel,
  iron,
  stone,
  silver,
  at,
  type Pass,
  type Ground,
} from './lavacaDetails'
import {
  officeFloor,
  garden,
  lastOffice,
  services,
  poolDeck,
  shoulder,
  loft,
  lounge,
  skyOpening,
  beam,
  cap,
  skylineDeck,
} from './guadStackPlan'

const anodized = 0x94a4ab,
  blue = 0x628599,
  smoked = 0x344953,
  graphite = 0x262f39,
  frost = 0xc6d3d6

// The folded metal screen carries across the changes in the garage floor
// levels. Keep the bright spines and darker glass at both distances.
function plinth(o: Pass) {
  const { b, g, near, light } = o
  const datum = 26.46
  if (!o.displayOnly) g.cap(b.p, officeFloor, 0x969d95)
  for (let j = 0; j < b.p.length; j++) {
    const f = face(g, b.p, j),
      w = f.length,
      retail = j === 3 || j === 6 || j === 8
    if (o.displayOnly) {
      if (retail) shop({ ...o, raisedSills: true }, f, f.m, w, datum, Math.ceil(w / 8.6), 16 + j)
      continue
    }
    stone(f, graphite, 10, datum)
    if (retail) {
      shop({ ...o, raisedSills: true }, f, f.m, w, datum, Math.ceil(w / 8.6), 16 + j)
      const n = Math.ceil(w / 6.5)
      for (let k = 0; k < n; k++) {
        const t = ((k + 0.5) * w) / n,
          y = level(f, t, o.ground)
        if (y + 4.3 < datum) windows(f, smoked, t, w / n - 0.12, y + 4.15, datum, 0.095, 4, 1, k + 81)
        if (near) {
          pier(f, 0x898c88, (k * w) / n + 0.18, 0.32, y - 0.55, datum, 0.31)
          const start = y + 3.98
          shelf(f, steel, t, w / n - 0.02, start, 0.19, 1.36, 0x966c43)
          if (light) f.plate(0xffda9c, t, start + 0.06, 1.375, w / n - 0.43, 0.044, light)
        }
      }
    } else if (w > 10) {
      const n = Math.ceil(w / 7)
      for (let k = 0; k < n; k++) {
        const t = ((k + 0.5) * w) / n,
          y = level(f, t, o.ground)
        pier(f, 0x898d8a, (k * w) / n + 0.21, 0.4, y - 0.8, datum, 0.28)
        if ((j === 2 && (k === 2 || k === 3 || k === 9)) || (j === 1 && k === 2))
          opening(o, f, t, w / n - 0.84)
        else {
          f.plate(steel, t, (datum + y) / 2, 0.04, w / n - 0.8, datum - y - 0.34)
          if (near)
            for (let i = 0; i < 9; i++) f.plate(iron, t, y + 0.56 + i * 0.22, 0.067, w / n - 1, 0.047)
        }
      }
    }
    f.plate(steel, f.m, (datum + officeFloor) / 2, 0, w, officeFloor - datum)
    const n = Math.ceil(w / 2.98)
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) * w) / n,
        screen =
          j === 0 ||
          j === 9 ||
          (j === 1 && i < n * 0.36) ||
          (j === 2 && i < n * 0.28) ||
          (j === 3 && i > n * 0.64) ||
          (j === 8 && i < 4)
      const tint = screen ? frost : [0x849da9, 0x76919d, 0x647f8c, 0x728b98][(i * 11 + 3 * j) % 4]
      f.plate(tint, t, (officeFloor + datum) / 2, 0.043, w / n - 0.041, officeFloor - datum - 0.17)
      if (near) {
        f.plate(
          screen ? anodized : 0x414b51,
          t,
          (officeFloor + datum) / 2,
          0.063,
          0.052,
          officeFloor - datum - 0.17
        )
        f.plate(
          frost,
          t - w / n / 2 + 0.05,
          (officeFloor + datum) / 2,
          0.083,
          0.068,
          officeFloor - datum - 0.17
        )
        for (let k = 1; k < 5; k++)
          f.plate(
            screen ? anodized : 0x49565f,
            t,
            datum + ((officeFloor - datum) * k) / 5,
            0.074,
            w / n - 0.071,
            0.083
          )
      }
    }
    for (const y of [datum, officeFloor - 0.22]) shelf(f, silver, f.m, w, y, 0.22, 0.18, graphite)
    if (w > 5) f.plate(smoked, f.m, officeFloor + 0.45, 0, w, 0.9)
  }
}

// The diagonal wall is one continuous office elevation. It meets the
// sky garden at a sharp point on the west. The north and east bays have
// recessed terraces behind the main curtain wall.
function workspace(o: Pass, f: Face, j: number) {
  const { near } = o,
    w = f.length,
    n = Math.ceil(w / 2.03)
  windows(f, j === 0 ? 0x507384 : 0x426477, f.m, w, officeFloor, lastOffice, 0, n, 18, 220 + j * 53)
  const span = lastOffice - officeFloor
  for (let i = 1; i <= 18; i++) {
    const h = garden + ((lastOffice - garden) * (i - 1)) / 17
    f.plate(0x354754, f.m, h - 0.25, 0.032, w, 0.5)
    if (near) f.plate(anodized, f.m, h - 0.03, 0.049, w, 0.053)
  }
  if (near)
    for (let i = 1; i < n; i++) f.plate(steel, (w * i) / n, officeFloor + span / 2, 0.07, 0.067, span)
  if (j === 4 || j === 3) {
    const x = j === 4 ? w * 0.63 : w * 0.22
    f.plate(graphite, x, officeFloor + span / 2, 0.095, 5.45, span)
    for (let i = 0; i < 18; i++) {
      const h = garden + (i * (lastOffice - garden)) / 17
      if (near) shelf(f, steel, x, 5.6, h - 0.18, 0.18, 0.89, iron)
      f.plate(0x3d5863, x, h + 0.44, 0.9, 5.61, 0.87)
      f.plate(anodized, x, h + 0.91, 0.916, 5.63, 0.06)
    }
  }
  f.plate(0x273744, f.m, (lastOffice + poolDeck) / 2, 0, w, poolDeck - lastOffice)
  f.plate(steel, f.m, (services + poolDeck) / 2, 0.026, w, poolDeck - services)
  for (let k = 0; k < n; k++)
    f.plate(
      0x829199,
      ((k + 0.5) * w) / n,
      services + 0.5 * (poolDeck - services),
      0.05,
      0.082,
      poolDeck - services
    )
  shelf(f, silver, f.m, w, poolDeck - 0.19, 0.19, 0.21, graphite)
}

function suites(o: Pass, f: Face, j: number, low: number, high: number, count: number) {
  const w = f.length,
    north = j === (low === poolDeck ? 4 : 6),
    reverse = j === 2,
    bright = j === 0 || j === 1 || north,
    glass = bright ? blue : 0x466374
  const n = Math.ceil(w / 2.1)
  windows(f, glass, f.m, w, low, high, 0, n, count, 554 + j * 38)
  const width = w * (north ? 0.654 : j === 0 ? 0.24 : j === 1 ? 0.86 : reverse ? 0.64 : 0.38)
  const x = (j === 0 ? 0.131 : north ? 0.597 : reverse ? 0.54 : 0.51) * w
  if (!bright) f.plate(graphite, w * 0.13, (low + high) / 2, 0.046, w * 0.075, high - low)
  if (o.near)
    for (let i = 1; i < n; i++) f.plate(0x415663, (w * i) / n, (low + high) / 2, 0.035, 0.052, high - low)
  for (let i = 0; i < count; i++) {
    const y = low + (i * (high - low)) / count
    f.plate(0x344e60, f.m, y + 0.12, 0.061, w, 0.21)
    if (w < 9) continue
    const wide = y > loft - 10 && !north && j === 0
    const m = wide ? f.m : x,
      length = wide ? w : width
    f.plate(0x23353f, m, y + 1.63, 0.087, length, 2.93)
    if (o.near) {
      shelf(f, 0x808982, m, length, y, 0.19, 1.19, graphite)
      for (let k = 0; k < Math.floor(length / 4); k++)
        f.plate(steel, m - length / 2 + 2 + k * 4, y + 1.68, 0.12, 0.12, 3.05)
    }
    f.plate(0x435665, m, y + 0.69, 1.2, length, 0.97)
    f.plate(silver, m, y + 1.19, 1.214, length, 0.049)
    for (const sign of [-1, 1])
      f.plate(iron, m + sign * (length / 2 - 0.07), y + 1.61, 1.217, 0.125, 3.16)
  }
}
function lantern(o: Pass, f: Face, j: number) {
  const w = f.length,
    n = Math.ceil(w / 1.36)
  const front = j === 2
  f.plate(0xafc2ca, f.m, (lounge + cap) / 2, 0, w, cap - lounge)
  for (let i = 0; i < n; i++) {
    const y = front && Math.abs((i + 0.5) / n - 0.46) < 0.15 ? skyOpening : lounge
    f.plate(steel, (w * i) / n, (y + cap) / 2, 0.062, 0.078, cap - y)
    f.plate(
      i % 3 === 0 ? 0x9abbc6 : 0x8cadb7,
      ((i + 0.5) * w) / n,
      (beam + cap) / 2,
      0.044,
      w / n - 0.11,
      cap - beam
    )
  }
  if (front) {
    f.plate(iron, w * 0.46, (lounge + skyOpening) / 2, 0.074, w * 0.31, skyOpening - lounge)
    if (o.light)
      for (let k = -2; k <= 2; k++)
        f.plate(0xffae5b, w * 0.46 + k * 1.92, skyOpening - 0.91, 0.087, 1.32, 1.3, o.light)
  }
  for (const y of [lounge + 0.24, beam, cap - 0.12]) f.plate(steel, f.m, y, 0.095, w, 0.22)
}

export function stackExterior(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  light?: Batch
) {
  const o = { b, g, ground, near, light },
    start = g.uv.length
  plinth(o)
  for (const [p, y, h] of skylineDeck) {
    g.cap(p, h, h === cap ? 0x778287 : 0xb8b7ae)
    for (let j = 0; j < p.length; j++) {
      const f = face(g, p, j)
      if (y === officeFloor) workspace(o, f, j)
      else if (h === cap) lantern(o, f, j)
      else suites(o, f, j, y!, h, y === poolDeck ? 19 : y === shoulder ? 12 : 1)
    }
  }
  // Terrace facing the lake. Do not cover the entire office roof with
  // an apartment box. Leave the long pool open to the sky.
  const slab = (color: number, u: number, v: number, y: number, w: number, d: number, h: number) =>
    g.box(color, ...at(u, v, y), w, h, d, -0.306)
  slab(0x278799, -440, 761, poolDeck + 0.072, 36, 4, 0.135)
  for (let i = 0; i < 10; i++) {
    const x = -474 + 7.7 * i
    slab(0x55643e, x, 765, poolDeck + 0.42, 6.7, 1.4, 0.8)
    if (near) slab(0xf2e6d9, -454 + i * 2.45, 757.4, poolDeck + 0.29, 1.43, 1.94, 0.58)
  }
  for (let i = 0; i < 4; i++) {
    slab(0x485c42, -480, 703 + i * 7, officeFloor + 0.52, 2.5, 6, 1.04)
    if (near) g.oval(0x526f42, ...at(-480, 703 + i * 7, officeFloor + 2.9), 1.9, 2.18, 2.31)
  }
  for (let i = 0; i < 8; i++) slab(0xbac0bf, -478 + i * 2, 703, officeFloor + 2.05, 0.145, 0.19, 4.1)
  slab(0xebebe0, -471, 703, officeFloor + 4.17, 15.2, 7.1, 0.19)
  for (let i = 0; i < 7; i++) {
    slab(0xc6b497, -457 + i * 4, 756, poolDeck + 1.53, 0.16, 0.16, 3.06)
  }
  slab(0xac845a, -445, 756, poolDeck + 3.11, 25, 3, 0.15)
  for (let i = 0; i < 6; i++) {
    const x = -474 + i * 6.6
    slab(0x536141, x, 690.1, officeFloor + 0.37, 5, 3, 0.76)
    if (near) g.oval(0x60754b, ...at(x, 690, officeFloor + 2.74), 2.74, 2.37, 2.22)
  }
  probeWindows(g, start, probe)
}
export function stackDisplays(b: Building, g: Batch, ground: Ground) {
  plinth({ b, g, ground, near: true, displayOnly: true })
}
