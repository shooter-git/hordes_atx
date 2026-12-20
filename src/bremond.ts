import { capitals } from './capitals'
import type { Building, Point } from './world'
import type { Batch, V } from './mesh'
import { avenue, inAvenue } from './avenuePlan'
import { type Face, wall } from './frontage'
import { probeWindows } from './windowGrid'
import {
  arch,
  at,
  face,
  stone,
  shelf,
  windows,
  mechanical,
  cream,
  iron,
  glass,
  slate,
  steel,
  pearl,
  sand,
  type Ground,
  type Pass,
} from './lavacaDetails'
import {
  bremondPlates,
  historyFlights,
  porches,
  history,
  faulk,
  john,
  pierre,
  eugene,
  walter,
  robinson,
  houston,
  coach,
  chateau,
  northCottage,
  northFlats,
  boarding,
  service,
  shed,
  westShop,
  eastShop,
  rectangle,
  type Plate,
} from './bremondPlan'

const lace = 0xede4d0,
  oak = 0x553327,
  honey = 0xd5ad7b,
  chalk = 0xe6deca,
  blue = 0x537a93,
  tin = 0x787d80,
  red = 0x893d3b,
  midnight = 0x444754
function cut(g: Batch, u: number, v: number, U: number, V: number) {
  return wall(g, avenue(u, v), avenue(U, V), 0)
}
function trim(f: Face, y: number, c: number, d = 0.18) {
  shelf(f, c, f.m, f.length + 0.07, y, 0.135, d)
  f.plate(0x766c5c, f.m, y - 0.04, 0.01, f.length, 0.08)
}
function sash(
  o: Pass,
  f: Face,
  t: number,
  y: number,
  w: number,
  h: number,
  c: number,
  round = false,
  shade = glass
) {
  f.plate(c, t, y + h / 2, 0.051, w + 0.22, h + 0.2)
  windows(f, shade, t, w, y, y + h, 0.074, 1)
  if (round) arch(f, t, y + h, w / 2, w * 0.36, 0.115, 0.093, c, o.near ? 10 : 5)
  if (!o.near) return
  f.box(c, t, y - 0.02, 0.117, w + 0.36, 0.115, 0.214)
  f.plate(c, t, y + h * 0.48, 0.09, w, 0.064)
  f.plate(c, t, y + h * 0.5, 0.094, 0.038, h)
  if (!round) f.box(c, t, y + h + 0.09, 0.1, w + 0.32, 0.13, 0.185)
}
function door(f: Face, t: number, y: number, w = 1.43, h = 2.57) {
  f.box(lace, t, y + h * 0.5, 0.02, w + 0.38, h + 0.28, 0.23)
  f.plate(oak, t, y + h * 0.5, 0.15, w, h)
  f.plate(iron, t, y + h * 0.89, 0.159, w - 0.14, h * 0.144)
  for (const d of [-1, 1]) {
    const a = t + d * w * 0.237
    f.plate(0x39231c, a, y + h * 0.22, 0.162, w * 0.404, h * 0.313)
    f.plate(0x714732, a, y + h * 0.22, 0.168, w * 0.325, h * 0.24)
    f.plate(0x223238, a, y + h * 0.595, 0.162, w * 0.38, h * 0.356)
    f.box(0xc0924a, t + d * 0.078, y + 1.14, 0.192, 0.042, 0.228, 0.059)
  }
}
function foundation(o: Pass, r: Point[], bottom: number, top: number, c: number, roof: number) {
  for (let i = 0; i < r.length; i++) stone(face(o.g, r, i), c, bottom, top)
  o.g.cap(r, top, roof)
}
function hip(o: Pass, [r, h, H]: Plate, c: number, flat = 0.12, over = 0.23) {
  const g = o.g,
    uv = r.map(([x, z]) => inAvenue(x, z))
  const span = (i: number) => uv.map((p) => p[i])
  const u = Math.min(...span(0)) - over,
    v = Math.min(...span(1)) - over,
    U = Math.max(...span(0)) + over,
    V = Math.max(...span(1)) + over
  const dr = Math.min(U - u, V - v) * (1 - flat) * 0.5
  const e = rectangle(u, v, U, V),
    k = rectangle(u + dr, v + dr, U - dr, V - dr)
  function vertex([x, z]: Point, y: number): V {
    return [x, y, z]
  }
  for (let j = 0; j < 4; j++) {
    const i = (j + 1) % 4
    g.quad(vertex(e[j], h!), vertex(e[i], h!), vertex(k[i], H), vertex(k[j], H), c)
    if (o.near)
      face(g, e, j).box(chalk, face(g, e, j).m, h! - 0.075, 0, face(g, e, j).length, 0.157, 0.124)
  }
  g.cap(k, H, c)
}
function column(
  f: Face,
  x: number,
  y: number,
  Y: number,
  d: number,
  w: number,
  c: number,
  near: boolean
) {
  f.box(c, x, (Y + y) / 2, d, w, Y - y, w)
  if (!near) return
  for (const [k, scale] of [
    [0.105, 1.67],
    [0.255, 1.29],
    [Y - y - 0.24, 1.37],
    [Y - y - 0.078, 1.85],
  ])
    f.box(c, x, y + k, d, w * scale, k === 0.105 ? 0.21 : 0.118, w * scale)
}
function railing(
  f: Face,
  l: number,
  r: number,
  y: number,
  d: number,
  c: number,
  near: boolean,
  w = 0.039
) {
  f.box(c, (l + r) * 0.5, y + 0.856, d, r - l, 0.079, 0.087)
  f.plate(c, (l + r) * 0.5, y + 0.114, d, r - l, 0.067)
  const n = Math.max(2, Math.ceil((r - l) / (near ? 0.166 : 0.43)))
  for (let j = 1; j < n; j++) {
    const t = l + ((r - l) * j) / n
    f.plate(c, t, y + 0.478, d, w, 0.741)
    if (near) {
      f.plate(c, t, y + 0.257, d + 0.003, w * 1.85, 0.143)
      f.plate(c, t, y + 0.643, d + 0.003, w * 1.72, 0.11)
    }
  }
}
// A gallery face follows the outside edge of its roof. Recess the wall,
// leaving the posts, jigsaw brackets and rail in the light.
function gallery(
  o: Pass,
  f: Face,
  y: number,
  rise: number,
  levels: number,
  n: number,
  c: number,
  depth: number,
  entry = -1,
  paired = false
) {
  for (let k = 0; k < levels; k++) {
    const h = y + k * rise
    f.box(c, f.m, h + rise - 0.128, -depth * 0.5, f.length + 0.21, 0.255, depth + 0.38)
    f.plate(0x786951, f.m, h + rise - 0.185, 0.205, f.length + 0.21, 0.044)
    for (let j = 0; j <= n; j++) {
      const t = 0.113 + (j * (f.length - 0.226)) / n
      const Y = h + rise - 0.22
      column(f, t, h, Y, 0, 0.104, c, o.near)
      if (paired && j < n) column(f, t + 0.287, h, Y, 0, 0.092, c, o.near)
      if (j < n && !(k === 0 && entry === j))
        railing(f, t, t + (f.length - 0.226) / n, h, 0.005, c, o.near)
      if (o.near)
        for (const sign of [-1, 1]) {
          if ((j === 0 && sign < 0) || (j === n && sign > 0)) continue
          f.g.quad(
            f.at(t, Y - 0.62, 0.021),
            f.at(t + sign * 0.055, Y - 0.62, 0.021),
            f.at(t + sign * 0.569, Y, 0.021),
            f.at(t + sign * 0.46, Y, 0.021),
            c
          )
          f.plate(c, t + sign * 0.124, Y - 0.155, 0.024, 0.187, 0.282)
        }
    }
  }
}
function steps(o: Pass, key: keyof typeof porches) {
  const [u, v, top, w, run, du, dv, y] = porches[key]
  const f = cut(o.g, u - dv * w * 0.5, v + du * w * 0.5, u + dv * w * 0.5, v - du * w * 0.5)
  const t = f.m,
    c = pearl
  if (y > top - 0.04) return
  const n = Math.max(2, Math.ceil((top - y) / 0.176))
  for (let i = 0; i < n; i++) {
    const d = ((i + 0.5) * run) / n,
      level = top - ((top - y) * i) / n - (i === 0 ? 0.006 : 0)
    const [a, , b] = f.at(t, 0, d)
    const lo = Math.min(level - 0.28, o.ground(a, b) - 0.54)
    f.box(c, t, (level + lo) * 0.5, d, w, level - lo, run / n)
    if (o.near) f.plate(0x897668, t, level - 0.054, ((i + 1) * run) / n + 0.02, w, 0.045)
  }
}
function mansard(o: Pass, q: Plate, c: number, trimColor: number) {
  const [p, y, Y] = q
  const v = (j: number) => face(o.g, p, j)
  const lo = Y - 2.63
  for (let j = 0; j < p.length; j++) {
    const f = v(j)
    if (lo > y! && o.b.id !== walter) stone(f, honey, y! - 0.04, lo)
    const at = (x: number, k: number, r: number) => f.at(x, k, r)
    const strip = (a: number, b: number, h: number, H: number, d: number, D: number) =>
      o.g.quad(at(a, h, d), at(f.length - a, h, d), at(f.length - b, H, D), at(b, H, D), c)
    strip(-0.334, 0.09, lo, lo + 0.41, 0.334, -0.09)
    strip(0.09, 0.674, lo + 0.41, Y, -0.09, -0.674)
    trim(f, lo - 0.125, trimColor, 0.385)
    f.box(trimColor, f.m, Y, -0.67, Math.max(0.1, f.length - 1.21), 0.143, 0.223)
    if (f.length > 3)
      for (let i = 0, n = Math.max(1, Math.round(f.length / 5)); i < n; i++) {
        const t = ((i + 0.5) * f.length) / n
        f.box(trimColor, t, lo + 0.945, -0.109, 1.05, 1.24, 0.677)
        f.plate(glass, t, lo + 0.948, 0.251, 0.706, 1.084)
        arch(f, t, lo + 1.47, 0.36, 0.346, 0.162, 0.261, trimColor, 8)
        if (o.near) f.plate(trimColor, t, lo + 1.03, 0.264, 0.043, 1.2)
      }
  }
  const [u, v0] = inAvenue(...p[0]),
    [U, V0] = inAvenue(...p[2])
  o.g.cap(rectangle(u + 0.665, v0 + 0.665, U - 0.665, V0 - 0.665), Y, c)
}

// John Jr. The curved corner connects two stories of lacy verandas.
// The paired openings in the projecting west bay stop at the cornice.
function johnHouse(o: Pass, q: Plate[]) {
  const { g, near } = o
  const terrace = 29.65,
    cap = 37.09
  foundation(o, q[0][0], 23.2, terrace, sand, pearl)
  const main = rectangle(-426.62, 624.95, -412.92, 638.63)
  foundation(o, main, terrace, cap, honey, midnight)
  for (const [j, n, doorBay] of [
    [1, 4, 2],
    [2, 4, 1],
    [0, 4, -1],
    [3, 4, -1],
  ]) {
    const f = face(g, main, j)
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 2; k++) {
        const t = (f.length * (i + 0.5)) / n
        if (k === 0 && i === doorBay) door(f, j === 1 ? 7.57 : 6.78, terrace)
        else sash(o, f, t, terrace + 0.46 + k * 3.72, 1.05, 2.24, lace, true)
      }
  }
  for (const part of q.slice(1)) {
    const [r] = part
    if (part !== q[1]) {
      foundation(o, r, terrace, cap, honey, tin)
      for (let j = 0; j < 4; j++) {
        const f = face(g, r, j)
        if ((j === 3 && part === q[2]) || (j === 0 && part === q[3])) continue
        for (const k of [0, 1])
          for (const t of [f.m - 0.849, f.m + 0.849])
            sash(o, f, t, terrace + 0.38 + k * 3.72, 1.02, 2.32, lace, true, oak)
        trim(f, cap - 0.41, lace)
      }
    }
    mansard(o, part, 0x56606c, cream)
  }
  const edges: [Face, number, number][] = [
    [cut(g, -420.44, 641.23, -412.12, 641.23), 3, 0],
    [cut(g, -409.68, 638.79, -409.68, 630.46), 3, 2],
  ]
  for (const [f, n, entry] of edges) {
    gallery(o, f, terrace, 3.72, 2, n, lace, 2.84, entry)
    for (let i = 0; i < n; i++) {
      const x = (f.length * (i + 0.5)) / n
      arch(f, x, terrace - 1.5, 1.09, 1.12, 0.129, 0.26, sand)
      f.plate(iron, x, terrace - 1.935, 0.238, 2.18, 0.906)
      if (near)
        for (let j = -4; j <= 4; j++)
          f.plate(sand, x + 0.202 * j, terrace - 1.54, 0.278, 0.044, 1.63 - Math.abs(j) * 0.116)
    }
    steps(o, entry === 0 ? 'johnSouth' : 'johnEast')
  }
  for (let i = 0, n = near ? 10 : 4; i < n; i++) {
    const arc = (k: number) =>
      avenue(
        -412.12 + 2.44 * Math.sin((k * Math.PI) / (2 * n)),
        638.79 + 2.44 * Math.cos((k * Math.PI) / (2 * n))
      )
    const f = wall(g, arc(i), arc(i + 1), 0)
    for (let j = 0; j < 2; j++) {
      const y = terrace + j * 3.72
      railing(f, 0, f.length, y, 0, lace, near)
      const k = g.pos.length / 3
      g.vertex(...f.at(0, y + 3.72, 0), lace)
      g.vertex(...f.at(f.length, y + 3.72, 0), lace)
      g.vertex(...at(-413.32, 638.42, y + 3.72), lace)
      g.idx.push(k, k + 1, k + 2)
      f.plate(lace, f.m, y + 3.62, 0, f.length, 0.22)
    }
  }
  const gable = cut(g, -426.34, 641.73, -420.51, 641.73)
  for (const d of [-1, 1]) {
    const triangle = [
      gable.at(gable.m, 41.96, 0.16),
      gable.at(gable.m + d * 2.91, 38.75, 0.16),
      gable.at(gable.m, 38.75, 0.16),
    ]
    const k = g.pos.length / 3
    for (const v of triangle) g.vertex(...v, honey)
    g.idx.push(k, k + (d < 0 ? 1 : 2), k + (d < 0 ? 2 : 1))
    gable.box(lace, gable.m + d * 1.456, 40.35, 0.21, 4.35, 0.16, 0.23, 0, -d * 0.836)
  }
  arch(gable, gable.m, 39.36, 0.52, 0.59, 0.134, 0.26, cream)
}
// Pierre Bremond's balcony follows the front and curves back to the lawn.
function pierreHouse(o: Pass, q: Plate[]) {
  const { g } = o,
    h = 27.61
  foundation(o, q[0][0], 23, h, sand, cream)
  const body = rectangle(-452.79, 628, -444.26, 640.1)
  foundation(o, body, h, 34.72, honey, tin)
  foundation(o, q[2][0], h, 34.72, honey, tin)
  foundation(o, rectangle(-453.04, 618.46, -448.32, 627.95), h, 30.61, pearl, slate)
  for (const p of [body, q[2][0]])
    for (let i = 0; i < 4; i++) {
      const f = face(g, p, i),
        n = Math.max(1, Math.floor(f.length / 2.6))
      for (let j = 0; j < n; j++)
        for (let k = 0; k < 2; k++) {
          const t = (f.length * (j + 0.5)) / n
          if (i === 1 && p === body && !k && j === 0) door(f, t, h)
          else sash(o, f, t, h + 0.52 + k * 3.55, 1.24, 2.21, lace)
        }
    }
  hip(o, q[1], red, 0.156)
  hip(o, q[2], red)
  const front = cut(g, -453.12, 642.22, -443.59, 642.22)
  gallery(o, front, h, 3.55, 2, 3, cream, 2.12, 0)
  steps(o, 'pierre')
  const east = cut(g, -442.81, 639.94, -442.81, 628)
  gallery(o, east, h, 3.55, 2, 4, cream, 1.63)
  const turret = q[3]
  const ring = Array.from({ length: 8 }, (_, i) =>
    avenue(-451.53 + 2.51 * Math.cos((-i * Math.PI) / 4), 637.68 + 2.51 * Math.sin((-i * Math.PI) / 4))
  )
  foundation(o, ring, h, 35.7, honey, red)
  for (let i = 0; i < 8; i++) {
    const f = face(g, ring, i)
    trim(f, 35.38, lace)
    for (let j = 0; j < 2; j++) sash(o, f, f.m, h + 0.55 + j * 3.55, 0.845, 2.08, lace)
  }
  for (let j = 0; j < ring.length; j++) {
    const a = ring[j],
      b = ring[(j + 1) % ring.length],
      tip = at(-451.53, 637.68, turret[2])
    const k = g.pos.length / 3
    g.vertex(a[0], 35.71, a[1], red)
    g.vertex(b[0], 35.71, b[1], red)
    g.vertex(...tip, j % 2 ? 0x842e3e : 0x9d3343)
    g.idx.push(k, k + 1, k + 2)
    if (o.near) {
      const f = wall(g, avenue(-451.53, 637.68), a, 0)
      f.box(0x61333b, f.m, 38.72, 0, 6.54, 0.066, 0.079, 0, -1.174)
    }
  }
  g.cyl(iron, ...at(-451.53, 637.68, 42.015), 0.044, 0.766, 0, 0, 6)
  g.oval(0xb18d4b, ...at(-451.53, 637.68, 42.38), 0.134, 0.149, 0.134)
}
// Walter's blue crested mansard and projecting balcony face San Antonio.
function walterHouse(o: Pass, q: Plate[]) {
  const { g, near } = o
  foundation(o, q[0][0], 26, 35.34, 0xe0d1b2, tin)
  for (const part of q.slice(1)) {
    const [r, , top] = part
    foundation(o, r, 35.29, top - 2.62, 0xe4d6be, blue)
    mansard(o, part, 0x486b87, blue)
  }
  const west = cut(g, -485.23, 575, -485.23, 587.13)
  for (let i = 0; i < 3; i++) {
    const t = (west.length * (i + 0.5)) / 3
    for (let k = 0; k < 2; k++) {
      if (i === 1 && k === 0) door(west, t, 31.58)
      else {
        sash(o, west, t, 32 + k * 4, 1.12, 2.96, blue, false, 0x3e5065)
        if (near)
          for (const side of [-1, 1])
            west.plate(blue, t + side * 0.878, 33.49 + k * 4, 0.108, 0.396, 2.86)
      }
    }
  }
  west.box(blue, west.m, 35.43, 0.718, west.length, 0.18, 1.6)
  railing(west, 0, west.length, 35.52, 1.48, blue, near)
  for (let j = 0; j < 9; j++) {
    const t = 0.3 + (j * (west.length - 0.6)) / 8
    west.box(blue, t, 34.97, 0.68, 0.098, 0.098, 1.49, -0.59)
    west.box(blue, t, 39.55, 0.38, 0.095, 0.095, 0.95, -0.64)
  }
  const front = cut(g, -483.38, 590.4, -475.6, 589.82)
  for (let j = 0; j < 3; j++) sash(o, front, 1.44 + j * 2.41, 32.22, 1.92, 2.38, cream)
  trim(front, 35.16, blue)
  const north = cut(g, -469.6, 574.31, -483.88, 574.08)
  for (let j = 0; j < 4; j++)
    for (const k of [0, 1]) sash(o, north, 1.81 + j * 3.52, 32.15 + k * 4, 1.07, 2.68, blue)
}

function cottages(o: Pass, q: Plate[]) {
  const { b, g } = o
  if (b.id === eugene) {
    const r = rectangle(-481.36, 625.27, -468.74, 641.17)
    foundation(o, b.p, 24, 28.96, sand, cream)
    foundation(o, r, 28.96, 32.45, 0xded5bf, tin)
    foundation(o, q[2][0], 27.35, 35.31, pearl, slate)
    hip(o, q[1], slate, 0.25)
    hip(o, [q[2][0], 35.31, 36.13], tin, 0.23)
    const west = face(g, r, 0),
      south = face(g, r, 1)
    for (const f of [west, south, face(g, r, 2)])
      for (let i = 0; i < 5; i++) {
        if (f === south && i === 2) door(f, f.m, 28.97)
        else sash(o, f, ((i + 0.5) * f.length) / 5, 29.25, 1.27, 2.54, lace, false, 0x343934)
      }
    const front = cut(g, -483, 643.19, -466.32, 643.19)
    gallery(o, front, 28.96, 3.56, 1, 5, cream, 2.18, 2, true)
    gallery(o, cut(g, -483, 631.62, -483, 643.19), 28.96, 3.56, 1, 4, cream, 1.72, -1, true)
    gallery(o, cut(g, -466.32, 643.19, -466.32, 626.95), 28.96, 3.56, 1, 5, cream, 2.47, -1, true)
    steps(o, 'eugene')
  } else if (b.id === robinson) {
    const r = q[1][0]
    foundation(o, b.p, 27, 34.35, 0xd3c6ac, tin)
    foundation(o, r, 34.33, 38.3, pearl, slate)
    hip(o, [r, 38.3, 41.98], 0x565458, 0.21)
    const f = face(g, b.p, 6)
    for (let i = 0; i < 5; i++)
      if (i !== 2) sash(o, f, ((i + 0.5) * f.length) / 5, 31.36, 1.29, 2.4, lace)
    for (let j = 0; j < 4; j++) {
      const w = face(g, r, j)
      for (let i = 0; i < 4; i++) sash(o, w, ((i + 0.5) * w.length) / 4, 35.03, 1.06, 2.11, lace)
    }
    const front = cut(g, -487.71, 596, -487.71, 608.78)
    gallery(o, front, 30.93, 3.64, 2, 5, lace, 1.83, 2)
    door(f, 6.988, 30.93)
    steps(o, 'robinson')
    g.box(0x956c57, ...at(-486.25, 611.2, 36.79), 0.93, 9.84, 0.97, -0.306)
  } else if (b.id === houston) {
    foundation(o, b.p, 28, 35.67, 0xb7aa93, slate)
    for (const r of q.slice(1)) {
      foundation(o, r[0], 33.2, 37.6, sand, slate)
      hip(o, [r[0], 37.6, r[2]], 0x716d65, 0.24)
    }
    const front = face(g, b.p, 10)
    trim(front, 35.59, lace)
    for (let i = 0; i < 5; i++) {
      const t = (front.length * (i + 0.5)) / 5
      if (i === 2) door(front, t, 32.46)
      else sash(o, front, t, 32.65, 1.25, 2.39, lace, false, 0x343937)
    }
    steps(o, 'houston')
    const left = cut(g, -415, 581.13, -439, 581.13)
    for (let i = 0; i < 7; i++) sash(o, left, ((i + 0.5) * left.length) / 7, 32.38, 1.04, 2.38, cream)
  } else {
    foundation(o, b.p, 28.67, 35.22, 0xd9c79e, steel)
    hip(o, q[1], 0x726156)
    const f = face(g, b.p, 0)
    for (let j = 0; j < 2; j++) sash(o, f, f.m + (j - 0.5) * 3, 32.66, 1.33, 1.91, cream)
  }
}
// North–Evans. The Eighth Street corner, arcade and hall are three
// separate volumes because the grade falls away beneath the west wing.
function bellevue(o: Pass, q: Plate[]) {
  const { g, near } = o
  foundation(o, q[0][0], 16.29, 31.87, 0xb3a492, slate)
  for (const [i, r] of q.entries()) {
    if (i === 0) continue
    const [ring, y, Y] = r
    const body = i < 3
    foundation(o, ring, y! - 0.01, Y, body ? 0xc1b09a : 0xc6bfb3, slate)
    for (let j = 0; j < ring.length; j++) {
      const f = face(g, ring, j)
      trim(f, Y - 0.28, cream, 0.325)
      if (body) {
        const n = Math.max(1, Math.round(f.length / 3.11))
        for (let k = 0; k < n; k++) {
          const t = ((k + 0.5) * f.length) / n
          sash(o, f, t, 37.11, 1.22, 2.1, cream, true)
          if (i === 1 && j === 3) sash(o, f, t, 32.02, 1.31, 2.92, cream, true)
        }
        if (near) for (let i = 0; i < f.length; i += 0.47) f.box(sand, i, 40.09, 0.098, 0.2, 0.25, 0.27)
      }
    }
  }
  const arcade = cut(g, -524.95, 587.23, -511.19, 587.23)
  const curve = arcade.length / 3
  for (let j = 0; j < 3; j++) {
    const x = (j + 0.5) * curve
    arcade.plate(0x524840, x, 33.41, 0.302, curve - 0.55, 3.32)
    arch(arcade, x, 35.03, curve * 0.5 - 0.275, 1.89, 0.34, 0.396, cream)
    for (let i = 0; i < 15; i++) {
      const a = ((i + 0.5) * Math.PI) / 15
      arcade.box(
        i % 2 ? 0x776658 : 0x867564,
        x + (curve * 0.5 - 0.12) * Math.cos(a),
        35.03 + 2.08 * Math.sin(a),
        0.407,
        0.229,
        0.285,
        0.101,
        0,
        a
      )
    }
    if (j > 0) railing(arcade, x - 1.89, x + 1.89, 31.95, 0.473, cream, near, 0.13)
  }
  for (let j = 0; j <= 3; j++) column(arcade, j * curve, 31.86, 35.08, 0.373, 0.47, cream, near)
  trim(arcade, 37.62, chalk, 0.465)
  steps(o, 'chateau')
  const e = cut(g, -509.06, 584.45, -509.06, 574.57)
  for (let j = 1; j < 3; j++) sash(o, e, (e.length * (j + 0.5)) / 3, 32.04, 1.29, 2.94, cream)
  door(e, 1.92, 31.97, 1.66, 2.94)
  steps(o, 'east')
  const hall = face(g, o.b.p, 4)
  for (let i = 0; i < 5; i++) {
    const x = ((i + 0.5) * hall.length) / 5
    for (let k = 0; k < 2; k++) sash(o, hall, x, 22.21 + 4.42 * k, 2.04, 2.42, pearl, true)
  }
}
function westSlope(o: Pass, q: Plate[]) {
  const { g, b, near } = o
  const low = b.id === service || b.id === shed || b.id === westShop || b.id === eastShop
  const [r, , h] = q[0]
  const finish =
    b.id === northCottage
      ? 0xdfc6a7
      : b.id === northFlats
        ? 0xdbc6a8
        : b.id === boarding
          ? 0xc8bdb0
          : b.id === eastShop
            ? 0xb68469
            : 0xb6ac9d
  foundation(o, r, 13.6, h, finish, slate)
  for (let i = 0; i < r.length; i++) {
    const f = face(g, r, i)
    trim(f, h - 0.216, low ? steel : cream)
    if (f.length < 3) continue
    const n = Math.max(1, Math.round(f.length / (low ? 4.62 : 3.424)))
    for (let j = 0; j < n; j++) {
      const t = (f.length * (j + 0.5)) / n
      const [x, , z] = f.at(t, 0, 0.28)
      const grade = o.ground(x, z)
      for (let k = 0; k < (low ? 1 : 4); k++) {
        const base = h - (low ? 3.21 : 3.35) - k * 3.86
        if (base < grade - 0.12) break
        if (b.id === boarding && i === 3 && k === 1 && j === 1) door(f, t, 28.04)
        else
          sash(
            o,
            f,
            t,
            base,
            Math.min((f.length / n) * 0.59, low ? 2.44 : 1.32),
            low ? 2.01 : 2.38,
            low ? steel : cream,
            !low && b.id !== boarding
          )
      }
    }
  }
  for (const part of q.slice(1)) {
    if (b.id === service) mechanical(o, part)
    else hip(o, part, b.id === northCottage ? red : slate, b.id === eastShop ? 0.06 : 0.183)
  }
  if (b.id === northFlats) {
    const south = cut(g, -521.39, 661.03, -510.29, 661.03)
    for (let k = 0; k < 3; k++) gallery(o, south, 21.18 + k * 3.8, 3.8, 1, 4, 0xd4c3aa, 1.5)
  } else if (b.id === northCottage) {
    const f = face(g, b.p, 11)
    steps(o, 'cottage')
    door(face(g, b.p, 2), face(g, b.p, 2).m, 30.64)
    for (const i of [5, 6, 7]) {
      const bay = face(g, b.p, i)
      sash(o, bay, bay.m, 30.99, 0.82, 2.24, lace)
    }
    for (let j = 0; j < 4; j++) sash(o, f, ((j + 0.5) * f.length) / 4, 31.11, 1.15, 2.18, lace)
    if (near) trim(f, 33.91, red)
  } else if (b.id === boarding) {
    steps(o, 'boarding')
    const f = face(g, b.p, 3)
    f.box(steel, f.m, 31.09, 0.63, 3.01, 0.135, 1.44)
    trim(f, 34.94, cream)
  }
}

function historyCenter(o: Pass, q: Plate[]) {
  const { g, near } = o
  const [p, , h] = q[0]
  foundation(o, p, 26.5, h, 0xe6dbc4, 0xb5b1a9)
  const front = face(g, p, 7)
  for (let j = 0; j < p.length; j++) {
    const f = face(g, p, j)
    trim(f, 40.16, sand, 0.345)
    trim(f, 39.82, cream, 0.334)
    trim(f, 33.46, pearl)
    trim(f, 41.34, lace, 0.17)
    stone(f, 0xddd0b8, h, 41.4)
    if (j === 7 || f.length < 5) continue
    const n = f.length > 30 ? 9 : f.length > 15 ? 4 : 2
    for (let i = 0; i < n; i++)
      sash(o, f, (f.length * (i + 0.5)) / n, 34.02, 1.48, 3.49, sand, true, iron)
  }
  for (const d of [-1, 1])
    for (const k of [8.6, 12.73, 16.86, 24.63]) {
      const t = front.m + d * k
      sash(o, front, t, 33.89, 1.52, 3.91, pearl, true, 0x344346)
      if (near) {
        for (let j = 1; j <= 4; j++) front.plate(iron, t, 33.9 + j * 0.77, 0.11, 1.56, 0.051)
        front.plate(iron, t, 35.98, 0.12, 0.082, 4.18)
        front.plate(0x635f58, t, 31.97, 0.026, 1.62, 1.45)
      }
    }
  for (const part of q.slice(1)) mechanical(o, part, pearl)
  const floor = 33.5
  front.box(cream, front.m, 40.8, 0.4, 15.07, 2.76, 1.17)
  front.box(0xf2ead7, front.m, 41.8, 0.83, 10.72, 1.88, 0.425)
  front.box(pearl, front.m, 42.69, 0.88, 11.04, 0.13, 0.515)
  front.box(0xeadfc6, front.m, 39.69, 0.86, 15.47, 0.168, 0.792)
  front.box(sand, front.m, 39.51, 0.86, 15.22, 0.183, 0.557)
  for (let i = -1; i <= 1; i++) {
    const t = front.m + i * 3.46
    front.plate(0x8c7b66, t, 35.61, 0.02, 3.39, 4.32)
    arch(front, t, 37.7, 1.535, 1.53, 0.24, 1.07, cream, near ? 20 : 9)
    if (i === 0) door(front, t, floor, 2.18, 3.01)
    else sash(o, front, t, 34.04, 1.37, 2.81, sand)
    if (near) {
      front.box(iron, t, 37.98, 0.684, 0.037, 1.82, 0.037)
      g.oval(iron, ...front.at(t, 37.13, 0.695), 0.223, 0.398, 0.223)
      g.oval(0xe7b354, ...front.at(t, 37.1, 0.71), 0.21, 0.282, 0.229)
    }
  }
  for (let i = 0; i < 4; i++) {
    const t = front.m + 3.46 * (i - 1.5)
    column(front, t, floor, 37.78, 0.859, 0.38, cream, near)
    if (i === 0 || i === 3) front.box(chalk, t + (i ? 1 : -1) * 0.949, 36.41, 0.46, 1.72, 5.99, 1.12)
  }
  if (near) {
    const title = 'AUSTIN HISTORY CENTER'
    for (let i = 0; i < title.length; i++)
      for (const line of (capitals[title[i]] ?? '').split(' ')) {
        const at = (j: number) => [
          front.m + (i - title.length * 0.5) * 0.38 + Number(line[j]) * 0.064,
          41.41 + Number(line[j + 1]) * 0.078,
        ]
        for (let j = 2; j < line.length; j += 2) {
          const [a, h] = at(j - 2),
            [b, H] = at(j)
          front.box(
            0x927c5d,
            (a + b) * 0.5,
            (h + H) * 0.5,
            1.061,
            Math.hypot(a - b, h - H) + 0.036,
            0.044,
            0.048,
            0,
            Math.atan2(H - h, b - a)
          )
        }
      }
  }
  // Three flights divided by landings, from the high side of Ninth.
  for (const [v, end, y, Y, count] of historyFlights) {
    const span = (end - v) / count
    for (let i = 0; i < count; i++) {
      const z = v + (i + 0.5) * span,
        H = y + ((Y - y) * (i + 1)) / count
      const width = z < 469.233 ? 4.16 : 10.08
      g.box(sand, ...at(-440.21, z, H - 0.5), width, 1, span, -0.306)
      if (near)
        g.box(pearl, ...at(-440.21, z - span * 0.5, H - 0.036), width + 0.02, 0.068, 0.051, -0.306)
    }
    for (const x of v < 469.233 ? [-442.33, -438.09] : [-445.32, -435.1]) {
      const edge = cut(g, x, v, x, end)
      edge.box(
        sand,
        edge.m,
        (y + Y) * 0.5 - 0.22,
        0,
        Math.hypot(end - v, Y - y) + 0.023,
        1.39,
        0.315,
        0,
        Math.atan2(Y - y, end - v)
      )
      edge.box(
        cream,
        edge.m,
        (y + Y) * 0.5 + 0.45,
        0,
        Math.hypot(end - v, Y - y) + 0.076,
        0.17,
        0.42,
        0,
        Math.atan2(Y - y, end - v)
      )
    }
    if (near) {
      const rail = cut(g, -440.22, v, -440.22, end)
      rail.box(
        iron,
        rail.m,
        0.94 + (y + Y) * 0.5,
        0,
        Math.hypot(end - v, Y - y) + 0.04,
        0.051,
        0.049,
        0,
        Math.atan2(Y - y, end - v)
      )
      rail.box(iron, 0.05, 0.44 + y, 0, 0.051, 0.99, 0.048)
    }
  }
}
// Faulk's short face has nine deep bays. A screen of concrete piers
// stands forward of the curtain wall; the longer north wall has blind panels.
function library(o: Pass, q: Plate[]) {
  const { g, near } = o
  const [p, , h] = q[0],
    base = 36.43
  const inner = rectangle(-473.82, 518.33, -406.57, 546.87)
  foundation(o, inner, 28.2, base, 0x575653, slate)
  for (let j = 0; j < 4; j++) {
    const f = face(g, p, j),
      n = j % 2 ? 9 : 22
    const inside = face(g, inner, j === 0 ? 3 : j - 1)
    windows(inside, 0x203038, inside.m, inside.length - 0.1, 32.8, 36.23, 0.02, n, 1)
    if (j === 3) door(inside, inside.m, o.ground(...avenue(-406.21, 532.6)) + 0.1, 3.01, 2.49)
    const pitch = f.length / (n + 2)
    const corner = f.length / (n + 2)
    f.box(0xbdb2a4, f.m, base, -1.51, f.length, 0.28, 3.12)
    for (let i = 0; i < 3; i++) {
      const y = base + 5.02 * i
      const top = y + 4.94
      f.box(pearl, f.m, y + 0.654, -0.64, f.length, 1.44, 1.63)
      f.plate(0xb0a899, f.m, y + 0.56, 0.19, f.length, 0.036)
      for (let k = 0; k < n; k++) {
        const x = corner + pitch * (k + 0.5)
        if (j === 0 && ((k > 2 && k < 9) || (k > 12 && k < 17))) {
          f.box(0xd3cbbf, x, y + 3.174, -0.605, pitch + 0.02, 3.67, 1.58)
          continue
        }
        windows(f, 0x253240, x, pitch + 0.043, y + 1.2, top + 0.14, -1.381, 3, 1, i * 2 + k)
        f.box(cream, x, y + 3.77, -0.682, pitch + 0.06, 0.17, 1.61)
        if (near) f.plate(0x141820, x, y + 3.488, -1.353, pitch, 0.471)
      }
      for (let k = 0; k <= n; k++) {
        const x = corner + pitch * k
        f.box(cream, x, y + 3.16, -0.637, 0.237, 3.67, 1.67)
      }
      for (const x of [corner * 0.5, f.length - corner * 0.5])
        f.box(pearl, x, y + 3.141, -0.715, corner, 3.69, 1.41)
    }
    f.box(pearl, f.m, 52.138, -0.75, f.length, 2.144, 1.91)
    trim(f, 53.12, 0xe6decf, 0.29)
    for (let i = 0; i <= n + 1; i++) if (near) f.plate(0x988f84, pitch * i, 52.097, 0.217, 0.023, 2.03)
  }
  g.cap(p, h, 0xddd9cd)
  mechanical(o, q[1], chalk)
  for (let k = 0; k < 3; k++)
    g.box(0x928d87, ...at(-459.3 + k * 3.74, 525.18, 56.07), 1.31, 0.87, 2.79, -0.306)
}
export function bremondExterior(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  lighting?: Batch
) {
  const o = { b, g, ground, near, light: lighting },
    q = bremondPlates(b),
    start = g.uv.length
  switch (b.id) {
    case history:
      historyCenter(o, q)
      break
    case faulk:
      library(o, q)
      break
    case john:
      johnHouse(o, q)
      break
    case pierre:
      pierreHouse(o, q)
      break
    case walter:
      walterHouse(o, q)
      break
    case eugene:
    case robinson:
    case houston:
    case coach:
      cottages(o, q)
      break
    case chateau:
      bellevue(o, q)
      break
    default:
      westSlope(o, q)
  }
  probeWindows(g, start, probe)
}
export function bremondDisplays() {
  /* No commercial signs on the historic houses. */
}
