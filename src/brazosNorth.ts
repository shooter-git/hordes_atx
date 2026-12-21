import { avenue } from './avenuePlan'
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
  pale,
  pane,
  pier,
  poolDeck,
  recess,
  rooms,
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
  canopy,
  hallBase,
  hallCover,
  hallId,
  isBrazosNorth,
  loftId,
  office,
  parking,
  parkingId,
  service,
  tower,
  towerPool,
  warehouses,
  whitleyId,
  yard,
  yardId,
  yardSections,
  yardEaves,
} from './brazosNorthPlan'
import { radial, wall, type Face } from './frontage'
import type { Batch } from './mesh'
import { probeWindows } from './windowGrid'
import type { Building } from './world'

function fronts(id: string, g: Batch, near: boolean, interior: boolean, l?: Batch) {
  const row = storefront(near, interior, l)
  if (id === whitleyId) {
    row(face(g, 109.5, 1072.45, 109.5, 1094.57), 14.62, 18.39, 6, 3, iron, 0.95)
    const f = side(g, tower[0], 5)
    for (const [x, X, b, k, n] of [
      [0.76, 17.46, 14.49, 3, 5],
      [18.3, 42.16, 14.36, 1, 7],
      [43.51, 56.15, 14.24, 4, 4],
      [57.11, 78.61, 14.05, 3, 6],
    ]) {
      const [a, , z] = f.at(x, 0, 0),
        [A, , Z] = f.at(X, 0, 0)
      row(wall(g, [a, z], [A, Z], 0), b, 18.72, n, k, dark, 1.25)
    }
  } else if (id === loftId) {
    row(face(g, 110.1, 932.93, 110.1, 943.63), 17.15, 20.31, 3, 2, dark, 0.62)
    row(face(g, 110.1, 906.32, 110.1, 915.68), 17.85, 20.91, 3, 4, bronze, 0.45)
    row(face(g, 193.91, 916.79, 193.91, 906.43), 18.05, 21.56, 3, 4, dark, 0.58)
  } else if (id === hallId) {
    row(face(g, 151.34, 988.44, 163.23, 988.44), 16.03, 19.01, 4, 2, dark, 0.94)
    row(face(g, 163.78, 988.44, 180.32, 988.44), 15.9, 19.01, 5, 4, bronze, 0.94)
    row(face(g, 181.1, 988.44, 193.28, 988.44), 15.84, 19.01, 4, 3, dark, 0.94)
  }
}

function factory(f: Face, n: number, lo: number, hi: number, near: boolean, seed: number) {
  const w = f.length / n
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) * w,
      y = (lo + hi) / 2
    f.plate(dark, t, y, 0.04, w - 0.45, hi - lo + 0.15)
    pane(f, glass, t, y, 0.067, w - 0.63, hi - lo - 0.11, 3, seed + 5 * k)
    if (!near) continue
    for (const x of [-1, 1]) f.plate(iron, t + (x * (w - 0.63)) / 6, y, 0.095, 0.053, hi - lo + 0.012)
    for (let h = lo + 0.66; h < hi - 0.18; h += 0.716) f.plate(dark, t, h, 0.094, w - 0.52, 0.061)
    f.box(sand, t, lo - 0.084, 0.123, w - 0.27, 0.16, 0.27)
  }
}

function lofts(g: Batch, near: boolean, l?: Batch) {
  const colors = [0x9b5d42, 0xc9916a, 0xa0634b, 0xb36a4a, 0xd4bd98, 0x9c593e]
  for (const [k, p] of warehouses.entries()) {
    const tower = k === 5,
      top = p[2]
    shell(g, p, colors[k], 0x858380, true)
    for (const i of [1, 3]) {
      const f = side(g, p, i),
        s = i === 3 ? 17.91 : 16.98
      const plinth = k === 2 ? 4.12 : 3.46
      factory(f, 3, s + 0.23, s + plinth - 0.57, near, 37 + k * 15 + i)
      factory(f, 3, s + plinth + 0.31, tower ? 27.31 : top - 0.53, near, 12 + k * 12 + i)
      if (tower) factory(f, 3, 28.11, 33.26, near, 14 + i)
      ledge(f, k % 2 ? pale : tan, top - 0.096, 0.198, 0.276, near)
      ledge(f, k % 2 ? bronze : iron, s + plinth - 0.147, 0.155, 0.21, near)
      for (const x of [0.18, f.length - 0.18])
        pier(f, k % 2 ? clay : brick, x, 16.52, top + 0.24, 0.17, 0.34)
      if (i === 3 && k % 2 === 1)
        balconies(f, s + plinth + 0.08, tower ? 33.25 : top, 1, f.m, f.length * 0.55, near)
      if (near && i === 3) {
        f.box(dark, f.m, s + plinth - 0.57, 0.57, f.length - 0.62, 0.105, 1.13)
        for (let j = 0; j < 3; j++) lamp(f, l, ((j + 0.5) * f.length) / 3, s + plinth - 0.69, 0.84, 0.478)
      }
    }
  }
  const west = side(g, warehouses[0], 0)
  factory(west, 10, 21.56, 23.98, near, 78)
  factory(face(g, 110.1, 916.34, 110.1, 932.21), 4, 17.91, 20.77, near, 95)
  ledge(west, brick, 24.54, 0.255, 0.236, near)
  const east = side(g, warehouses[5], 2)
  for (const [lo, hi] of [
    [22.34, 27.11],
    [28.35, 33.08],
  ])
    factory(east, 9, lo, hi, near, 11)
  factory(face(g, 193.91, 943.91, 193.91, 917.1), 6, 17.82, 21.43, near, 33)
  for (let i = 0; i < 9; i += 2) balconies(east, 22.07, 34, 2, ((i + 0.5) * east.length) / 9, 3.68, near)
  for (const y of [21.94, 27.79, 34.28]) ledge(east, pale, y, 0.231, 0.284, near)
  if (near)
    for (const k of [0, 1, 2, 3, 4]) {
      const f = side(g, warehouses[k], 0)
      for (let j = 0; j < 2; j++) {
        f.box(steel, 9 + 13 * j, warehouses[k][2] + 0.28, -8.51, 1.61, 0.54, 1.25)
        f.plate(iron, 9 + 13 * j, warehouses[k][2] + 0.32, -7.87, 1.48, 0.28)
      }
    }
}

function arches(f: Face, n: number, sill: number, near: boolean, l?: Batch) {
  const pitch = f.length / n,
    r = Math.min(1.43, 0.344 * pitch),
    spring = 18.89
  for (let j = 0; j < n; j++) {
    const t = (j + 0.5) * pitch
    radial(f, 0xb39a7f, t, spring, 0.061, r + 0.22, 1.31, true)
    radial(f, dark, t, spring, 0.082, r, 1.11, true)
    pane(f, glass, t, (spring + sill) / 2, 0.071, 2 * r, spring - sill, 3, j * 5 + 3)
    f.plate(iron, t, spring, 0.127, 2 * r + 0.06, 0.14)
    f.plate(sand, t, sill - 0.122, 0.165, 2 * r + 0.33, 0.23)
    if (near) {
      for (const a of [-1, 0, 1]) {
        f.plate(iron, t + a * r * 0.48, (sill + spring) / 2, 0.128, 0.055, spring - sill)
        const x = t + a * r * 0.48
        f.g.quad(
          f.at(t - 0.034, spring, 0.112),
          f.at(t + 0.034, spring, 0.112),
          f.at(x + 0.031, spring + 1.05 - 0.123 * Math.abs(a), 0.113),
          f.at(x - 0.031, spring + 1.05 - 0.123 * Math.abs(a), 0.113),
          steel
        )
      }
      f.plate(white, t, spring + 1.231, 0.11, 0.251, 0.32)
      pier(f, pale, t - r - 0.14, sill - 0.32, spring + 0.031, 0.164, 0.197)
      pier(f, pale, t + r + 0.14, sill - 0.32, spring + 0.031, 0.164, 0.197)
      if (j % 2 === 0) lamp(f, l, t, spring - 0.157, 0.082, 0.91)
    }
  }
}
function venue(g: Batch, near: boolean, l?: Batch) {
  shell(g, hallBase, 0xd8cbbb, 0x877966, true)
  shell(g, hallCover, iron, concrete)
  shell(g, service, 0xaf9f89)
  shell(g, office[0], 0xb97458, concrete, true)
  shell(g, office[1], sand)
  shell(g, office[2], concrete)
  const [a, b, c, d] = hallCover[0]
  g.quad([a[0], 26.83, a[1]], [b[0], 26.83, b[1]], [c[0], 26.83, c[1]], [d[0], 26.83, d[1]], bronze)
  for (let i = 0; i < 4; i++) {
    const f = side(g, hallBase, i)
    if (i < 2) arches(f, 9, i ? 16.67 : 16.96, near, l)
    else if (i === 3) {
      factory(face(g, 149.15, 951.21, 126.11, 951.21), 6, 17.26, 19.29, near, 18)
      f.plate(iron, 30.52, 18.26, 0.062, 4.88, 3.94)
      if (near)
        for (let j = 0; j < 11; j++) f.plate(concrete, 30.52, 16.79 + j * 0.288, 0.075, 4.74, 0.048)
    } else factory(face(g, 150.78, 971.86, 150.78, 952.15), 4, 17.28, 19.4, near, 62)
    ledge(f, sand, 20.71, 0.17, 0.24, near)
    ledge(f, brick, 21.61, 0.083, 0.84, near)
    const e = side(g, hallCover, i)
    for (let k = 0; k < 4; k++) {
      const t = 0.182 + ((e.length - 0.364) * k) / 4
      e.box(iron, t, 23.912, -0.21, 0.184, 5.924, 0.184)
      if (near) {
        e.box(bronze, t, 26.74, -2.782, 0.145, 0.164, 5.46)
        lamp(e, l, t, 26.43, -0.12, 0.544)
      }
    }
  }
  const south = side(g, office[0], 1)
  rooms(south, 19.31, 27.94, 2, 0xbb805f, near, false, 71)
  for (let j = 0; j < 8; j++)
    south.plate(tan, south.m, 23.01 + 0.084 * j, 0.106, south.length - 0.71, 0.068)
  const east = side(g, office[0], 2)
  rooms(east, 19.31, 27.94, 2, clay, near, false, 18)
  factory(east, 3, 15.99, 18.57, near, 81)
  factory(side(g, office[0], 3), 8, 21.0, 24.14, near, 56)
  const back = side(g, office[1], 3)
  back.plate(iron, back.m, 17.77, 0.08, 6.58, 3.95)
  ledge(back, dark, 20.11, 0.27, 0.26, near)
}

function yardHomes(g: Batch, ground: Ground, near: boolean, l?: Batch) {
  for (const [k, p] of yard.entries()) {
    const [u, v, U, V, eave, ridge] = yardSections[k]
    shell(g, [p[0], null, eave], k % 2 ? 0xbf9380 : 0xcfa28b, 0x7c6058, true)
    const longitudinal = k < 4
    const f = side(g, p, longitudinal ? 1 : 0)
    const w = longitudinal ? V - v : U - u
    for (const dx of [0, -w]) {
      g.quad(
        f.at(0, eave, dx),
        f.at(f.length, eave, dx),
        f.at(f.length, ridge, -w * 0.5),
        f.at(0, ridge, -w * 0.5),
        k % 2 ? 0x575057 : 0x64575a
      )
      f.box(iron, f.m, eave, dx, f.length + 0.18, 0.132, 0.225)
    }
    for (const x of [0, f.length]) {
      const i = g.pos.length / 3
      g.vertex(...f.at(x, eave, 0), 0xc09c88)
      g.vertex(...f.at(x, eave, -w), 0xc09c88)
      g.vertex(...f.at(x, ridge, -w * 0.5), 0xd4ae94)
      g.idx.push(i, i + 1, i + 2)
    }
    const n = Math.ceil(f.length / 6.48)
    if (k === 5) continue
    for (const i of longitudinal ? [1, 3] : [0, 2]) {
      if ((k === 3 && i === 3) || (k === 2 && i === 1)) continue
      const e = side(g, p, i),
        pitch = e.length / n
      const front = i === 3 && k < 2
      const start = 14.73 + (front ? 0.61 : 0)
      for (let j = 0; j < n; j++) {
        const t = (j + 0.5) * pitch
        for (let floor = 0; floor < 3; floor++) {
          const y = start + 0.28 + ((floor + 0.5) * (eave - start - 0.32)) / 3
          const panelWidth = pitch * (floor === 0 ? 0.52 : 0.597)
          e.plate(pale, t, y, 0.087, panelWidth + 0.24, 1.952)
          pane(e, glass, t, y, 0.113, panelWidth, 1.73, 3, 14 * j + 7 * k + i)
          if (near) {
            e.plate(iron, t, y + 0.42, 0.148, panelWidth, 0.074)
            for (const s of [-1, 1]) e.plate(dark, t + (s * panelWidth) / 6, y, 0.15, 0.067, 1.75)
          }
        }
        if ((j + k) % 2 === 0) {
          const y = eave - 5.63
          for (let z = 0; z < 2; z++) {
            const h = y + z * 2.74
            e.box(sand, t, h, 0.441, pitch * 0.71, 0.165, 0.9)
            for (const top of [0.13, 0.936]) e.plate(iron, t, h + top, 0.88, pitch * 0.7, 0.083)
            if (near)
              for (let q = 0; q < 17; q++)
                e.plate(dark, t + (q - 8) * pitch * 0.042, h + 0.52, 0.883, 0.043, 0.866)
          }
        }
        if (front) {
          const r = pitch * 0.27,
            base = eave - 0.055
          const root = e.at(t, base, -0.94)
          g.quad(
            e.at(t - r, base, 0.16),
            e.at(t, base + 1.87, 0.16),
            root,
            e.at(t - r, base, -1.04),
            iron
          )
          g.quad(
            e.at(t + r, base, 0.16),
            e.at(t, base + 1.87, 0.16),
            root,
            e.at(t + r, base, -1.04),
            iron
          )
          const a = g.pos.length / 3
          for (const z of [
            [-r, 0],
            [r, 0],
            [0, 1.87],
          ])
            g.vertex(...e.at(t + z[0], base + z[1], 0.158), sand)
          g.idx.push(a, a + 1, a + 2)
          pane(e, blue, t, base + 0.59, 0.19, 0.93, 1.01, 1, 17 + j)
          if (near) lamp(e, l, t, eave - 5.89, 0.827, 0.47)
        }
      }
    }
  }
  // Floor-by-floor trim on the exposed gable ends facing both streets.
  for (const [k, i] of [
    [0, 0],
    [2, 0],
    [3, 0],
    [3, 2],
    [4, 3],
  ]) {
    const f = side(g, yard[k], i)
    for (let j = 0; j < 3; j++) {
      const y = 16.73 + j * 2.84
      const count = k === 4 ? 3 : 2
      for (let a = 0; a < count; a++) {
        const x = ((a + 0.5) * f.length) / count
        f.plate(pale, x, y, 0.112, 2.33, 1.91)
        pane(f, glass, x, y, 0.131, 2.12, 1.72, 2, k * 14 + j + 8 * a)
        if (near) f.plate(iron, x, y, 0.154, 0.058, 1.78)
      }
    }
    ledge(f, sand, yardSections[k][4] - 0.11, 0.21, 0.166, near)
  }
  for (const p of yardEaves) {
    const f = side(g, p, 1)
    const low = p[1]!,
      high = p[2],
      depth = side(g, p, 0).length
    const at = (t: number, d: number) => f.at(t, high - (0.42 * d) / depth, d - depth)
    g.quad(at(0, 0), at(0, depth), at(f.length, depth), at(f.length, 0), 0x615456)
    g.quad(
      f.at(0, low, 0),
      f.at(f.length, low, 0),
      f.at(f.length, low, -depth),
      f.at(0, low, -depth),
      sand
    )
    for (const t of [0, f.length])
      g.quad(f.at(t, low, 0), at(t, depth), at(t, 0), f.at(t, low, -depth), 0xb78b75)
    f.box(iron, f.m, (high + low - 0.42) / 2, 0, f.length + 0.08, high - low - 0.42, 0.095)
    if (near) {
      for (let j = 1; j < 8; j++)
        f.box(iron, (j * f.length) / 8, low - 0.036, -depth * 0.31, 0.074, 0.088, depth * 0.66)
      f.box(sand, f.m, low + 0.072, 0.035, f.length + 0.13, 0.107, 0.111)
    }
  }
  // Keep the courtyard passage traversable, with a paved connection below
  // the gap in the northern pair. The complex spans two distinct blocks.
  const sliver = (a: number, b: number, c: number, d: number) => {
    const vertex = (x: number, z: number): [number, number, number] => {
      const [X, Z] = avenue(x, z)
      return [X, ground(X, Z) + 0.092, Z]
    }
    g.quad(vertex(a, b), vertex(a, d), vertex(c, d), vertex(c, b), sand)
  }
  sliver(115.36, 1021.7, 181.51, 1024.37)
  sliver(147.05, 1013.7, 148.88, 1021.7)
  sliver(169.65, 1024.37, 181.51, 1032.09)
  if (near)
    for (const x of [171.03, 179.97]) {
      const [X, Z] = avenue(x, 1028.8),
        y = ground(X, Z)
      g.box(concrete, X, y + 0.31, Z, 1.29, 0.58, 2.92, -0.306)
      for (let j = 0; j < 5; j++) {
        const [a, b] = avenue(x + 0.24 * Math.sin(j * 2), 1027.77 + 0.535 * j)
        g.oval(j % 2 ? 0x547331 : 0x41512d, a, y + 0.78, b, 0.41, 0.29, 0.45, 0, 0, 0, true)
      }
    }
}
function carport(g: Batch, near: boolean, l?: Batch) {
  const f = side(g, canopy, 1)
  const [a, b, c, d] = canopy[0]
  const point = (p: number[], h: number): [number, number, number] => [p[0], h, p[1]]
  g.quad(point(a, 17.55), point(b, 17.55), point(c, 17.55), point(d, 17.55), iron)
  g.quad(point(a, 17.26), point(b, 17.26), point(c, 17.26), point(d, 17.26), steel)
  for (let i = 0; i < 4; i++) {
    const s = side(g, canopy, i)
    s.plate(0x7e7672, s.m, 17.405, 0, s.length, 0.29)
  }
  for (const [k, p] of parking.entries()) {
    const t = 0.34 + k * 5.93
    shell(g, p, iron)
    f.box(steel, t, 17.206, -2.88, 0.16, 0.17, 5.67)
    if (near) {
      for (const s of [-1, 1]) f.box(iron, t, 16.908, -2.72 + s * 0.534, 0.108, 0.092, 1.231, s * 0.542)
      if (k !== parking.length - 1) lamp(f, l, t + 2.94, 17.199, -1.659, 0.93)
    }
  }
}
function highrise(g: Batch, near: boolean, l?: Batch) {
  const [base, podium, shaft] = tower
  shell(g, base, 0xb4a18e)
  shell(g, podium, sand)
  shell(g, shaft, 0x9c9994)
  for (const p of tower.slice(3)) {
    shell(g, p, steel)
    for (let i = 0; i < 4; i++) ledge(side(g, p, i), pale, p[2] - 0.22, 0.213, 0.244, near)
  }
  recess(face(g, 193.11, 1074.31, 193.11, 1064.39), 9.81, 13.14, 19.72, near, l)
  const west = face(g, 109.5, 1061.36, 109.5, 1071.68)
  factory(west, 3, 15.73, 18.71, near, 32)
  const retail = side(g, base, 5)
  for (let i = 1; i < 5; i++) {
    const f = side(g, base, i)
    pane(f, glass, f.m, 16.64, 0.089, f.length - 0.066, 4.31, 1, 79 + i)
    ledge(f, white, 19.46, 0.19, 0.32, near)
  }
  const loading = side(g, base, 19)
  loading.plate(iron, loading.m, 16.58, 0.041, loading.length - 0.19, 3.89)
  for (let j = 0; j < 5; j++)
    pier(loading, sand, 0.24 + (j * (loading.length - 0.48)) / 4, 14.45, 19.42, 0.18, 0.36)
  if (near)
    for (let i = 0; i < 16; i++)
      loading.plate(0x73706d, loading.m, 14.82 + i * 0.228, 0.054, loading.length - 0.23, 0.034)
  for (const i of [6, 8, 15, 17]) {
    const f = side(g, base, i)
    factory(f, Math.ceil(f.length / 5.3), 15.16, 18.48, near, 10 * i)
  }
  const podiumSides = [0, 5, 6, 8, 11, 13, 15]
  for (const i of podiumSides) {
    const f = side(g, podium, i)
    f.plate(dark, f.m, 26.32, 0.063, f.length - 0.17, 12.87)
    const n = Math.ceil(f.length / 6.41)
    for (let j = 0; j <= n; j++)
      pier(f, 0xc9b6a2, 0.169 + (j * (f.length - 0.338)) / n, 19.72, 32.91, 0.254, 0.323)
    for (let j = 0; j < (near ? 42 : 16); j++) {
      const t = j / (near ? 42 : 16)
      f.plate(
        j % 5 === 0 ? 0xabaca6 : 0x777d7e,
        f.m,
        20.076 + t * 12.44,
        0.153,
        f.length - 0.21,
        near ? 0.166 : 0.441
      )
    }
    for (const y of [19.976, 32.72]) ledge(f, pale, y, 0.315, 0.36, near)
  }
  for (let i = 1; i < 5; i++) {
    const f = side(g, podium, i)
    for (let j = 0; j < 4; j++)
      pane(f, blue, f.m, 21.32 + 3.292 * j, 0.071, f.length - 0.084, 3.136, 1, 10 * i)
  }
  for (let i = 0; i < shaft[0].length; i++) {
    const f = side(g, shaft, i)
    if (f.length < 4) continue
    const cols = Math.ceil(f.length / 2.04),
      rise = (69.44 - 32.91) / 11
    for (let j = 0; j < 11; j++) {
      const y = 32.91 + j * rise
      pane(
        f,
        i % 2 ? blueGrey : blue,
        f.m,
        y + rise * 0.51,
        0.084,
        f.length - 0.26,
        rise - 0.437,
        cols,
        41 + 12 * i
      )
      f.plate(white, f.m, y + 0.17, 0.132, f.length, 0.217)
      if (near) f.plate(iron, f.m, y + rise * 0.75, 0.112, f.length - 0.288, 0.068)
    }
    for (let j = 0; j <= cols; j++) {
      const t = 0.18 + ((f.length - 0.36) * j) / cols
      if (j % 4 === 0 || j === cols) pier(f, pale, t, 32.91, 69.43, 0.34, 0.327)
      else if (near) f.plate(iron, t, 51.17, 0.158, 0.086, 36.32)
    }
    const cuts = Math.round(f.length / 13.64)
    for (let j = 0; j < cuts; j++) {
      const t = (f.length * (j + 0.5)) / cuts,
        w = Math.min(5.4, (f.length / cuts) * 0.43)
      if (i % 2 || j % 2 === 0) balconies(f, 32.91, 69.44, 11, t, w, near)
    }
    ledge(f, sand, 69.17, 0.381, 0.34, near)
  }
  poolDeck(towerPool, g, near)
  const rail = face(g, 109.61, 1095.52, 169.76, 1096.63)
  rail.plate(blueGrey, rail.m, 33.46, 0.25, rail.length, 1.083)
  rail.plate(iron, rail.m, 34.05, 0.26, rail.length, 0.062)
  if (near) {
    for (let j = 0; j < 5; j++) {
      rail.box(wood, 33.26 + j * 4.84, 34.36, -3.94, 0.21, 2.92, 0.21)
      rail.box(wood, 33.26 + j * 4.84, 35.805, -5.49, 0.217, 0.23, 7.08)
    }
    for (let j = 0; j < 13; j++) rail.box(sand, 42.94, 35.982, -2.16 - j * 0.517, 19.85, 0.142, 0.215)
    for (let j = 0; j < 6; j++) rail.box(white, 11.1 + j * 2.5, 33.26, -1.02, 1.15, 0.4, 1.86)
    for (let j = 0; j < 9; j++) lamp(retail, l, 4.11 + j * 8.52, 19.31, 0.192, 0.678)
  }
}

export function brazosNorthDisplays(b: Building, g: Batch, _ground: Ground) {
  if (isBrazosNorth(b.id)) fronts(b.id, g, true, true)
}
export function brazosNorthExterior(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  lighting?: Batch
) {
  if (!isBrazosNorth(b.id)) return
  const start = g.uv.length
  if (b.id === loftId) lofts(g, near, lighting)
  if (b.id === hallId) venue(g, near, lighting)
  if (b.id === yardId) yardHomes(g, ground, near, lighting)
  if (b.id === parkingId) carport(g, near, lighting)
  if (b.id === whitleyId) highrise(g, near, lighting)
  fronts(b.id, g, near, false, lighting)
  probeWindows(g, start, probe)
}
