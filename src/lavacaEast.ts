import { wall, type Face } from './frontage'
import { avenue } from './avenuePlan'
import {
  eaves,
  lavacaApartments,
  lavacaEnclosure,
  lavacaOffices,
  lavacaEastPlates,
  lavacaFixtures,
  poolDeck,
  trees,
} from './lavacaEastPlan'
import type { Building, Point } from './world'
import type { Batch, V } from './mesh'
import { windowBand, probeWindows } from './windowGrid'
import { display } from './shopGlass'

type Grade = (x: number, z: number) => number
type Plates = ReturnType<typeof lavacaEastPlates>
const brick = 0xbd714a,
  stone = 0xd6ccbc,
  tan = 0xc4a079,
  cream = 0xefe7d6,
  slate = 0x656665,
  roof = 0x60666b,
  metal = 0x4b5055,
  iron = 0x2b3033,
  smoke = 0x243441,
  glass = 0x445c6b,
  white = 0xf0eee6,
  silver = 0xb7bdbd,
  walnut = 0x6f4831
function pt(u: number, v: number, y: number): V {
  const [x, z] = avenue(u, v)
  return [x, y, z]
}
function side(g: Batch, p: Point[], i: number) {
  return wall(g, p[i], p[(i + 1) % p.length], 0)
}
function base(f: Face, t: number, ground: Grade) {
  const [x, , z] = f.at(t, 0, 0.33)
  return ground(x, z) + 0.118
}
function blocks(f: Face, c: number, t: number, w: number, y: number, Y: number, d = 0, red = false) {
  f.plate(c, t, (y + Y) / 2, d, w, Y - y)
  const u = red ? 1000 : 3000,
    U = u + w / (red ? 0.23 : 1.216),
    v = y / (red ? 0.081 : 0.607),
    V = Y / (red ? 0.081 : 0.607)
  f.g.uv.splice(-8, 8, u, v, U, v, U, V, u, V)
}
function pane(
  f: Face,
  c: number,
  t: number,
  w: number,
  y: number,
  Y: number,
  d: number,
  n: number,
  level: number,
  seed: number,
  rows = 1
) {
  f.plate(c, t, (y + Y) / 2, d, w, Y - y)
  windowBand(f.g, n, level, seed)
  const a = f.g.uv
  a[a.length - 1] = a[a.length - 3] = level + rows
}
function pier(f: Face, c: number, t: number, w: number, y: number, Y: number, d: number, back = 0) {
  const l = t - w / 2,
    r = t + w / 2
  f.plate(c, t, (y + Y) / 2, d, w, Y - y)
  f.g.quad(f.at(l, y, back), f.at(l, y, d), f.at(l, Y, d), f.at(l, Y, back), c)
  f.g.quad(f.at(r, y, d), f.at(r, y, back), f.at(r, Y, back), f.at(r, Y, d), c)
}
function ledge(f: Face, c: number, t: number, w: number, y: number, h: number, d: number, back = 0) {
  const l = t - w / 2,
    r = t + w / 2
  pier(f, c, t, w, y, y + h, d, back)
  for (const a of [y, y + h])
    f.g.quad(f.at(l, a, back), f.at(l, a, d), f.at(r, a, d), f.at(r, a, back), c)
}
function rail(f: Face, x: number, w: number, y: number, d: number, near: boolean) {
  f.plate(metal, x, y + 0.503, d - 0.053, w, 0.852)
  f.plate(silver, x, y + 0.997, d, w, 0.071)
  if (near) {
    for (let k = 0; k < 5; k++) f.plate(0x929596, x + w * (k / 4 - 0.5), y + 0.49, d, 0.042, 0.981)
    for (const t of [x - w / 2, x + w / 2])
      f.g.quad(f.at(t, y, 0.04), f.at(t, y, d), f.at(t, y + 0.989, d), f.at(t, y + 0.989, 0.04), metal)
  }
}
// Small awnings at Lavaca. Shorter flat steel shades and blades on Second.
function shade(f: Face, x: number, w: number, y: number, c: number, tilt: boolean, near: boolean) {
  if (tilt) {
    const l = x - w / 2,
      r = x + w / 2
    f.g.quad(f.at(l, y, 1.14), f.at(r, y, 1.14), f.at(r, y + 0.76, 0.038), f.at(l, y + 0.76, 0.038), c)
    f.plate(c, x, y - 0.122, 1.14, w, 0.261)
    if (near)
      for (const k of [l, r]) {
        const i = f.g.pos.length / 3
        for (const v of [f.at(k, y, 1.14), f.at(k, y + 0.76, 0.038), f.at(k, y, 0.038)])
          f.g.vertex(...v, c)
        f.g.idx.push(i, i + 1, i + 2)
      }
  } else {
    ledge(f, c, x, w, y, 0.169, 0.881)
    if (near) f.plate(steelRim(c), x, y + 0.042, 0.897, w, 0.037)
  }
}
function steelRim(c: number) {
  return c === iron ? metal : silver
}
function greenTile(f: Face, x: number, w: number, y: number) {
  for (let j = 0; j < 9; j++) {
    const t = x + w * ((j + 0.5) / 9 - 0.5),
      s = w / 18
    f.g.quad(
      f.at(t - s, y, 0.094),
      f.at(t, y - 0.238, 0.094),
      f.at(t + s, y, 0.094),
      f.at(t, y + 0.238, 0.094),
      0x487363
    )
  }
}
function retail(
  f: Face,
  ground: Grade,
  start: number,
  end: number,
  count: number,
  kind: 'third' | 'second' | 'east' | 'west' | 'south',
  near: boolean,
  displayOnly: boolean,
  light?: Batch
) {
  const office = kind === 'second',
    span = (end - start) / count
  for (let i = 0; i < count; i++) {
    const x = start + (i + 0.5) * span,
      y = base(f, x, ground)
    const outlet = kind === 'third',
      corner = kind === 'south' && i < 2
    const vacant = (kind === 'south' && (i === 7 || i === 8)) || (outlet && i < 2) || (office && i < 2)
    const blue = outlet && i === 8,
      tiled = outlet && i === 3
    const trim = blue
      ? 0x2f5573
      : tiled
        ? 0x46695f
        : [iron, slate, walnut, 0x493d33, metal][(i * 3 + count) % 5]
    const w = span - (office ? 0.83 : 0.663),
      n = w > 5 ? 4 : 3,
      step = w / n
    const Y = y + (office ? 3.97 : 4.23)
    if (displayOnly) {
      if (!vacant) {
        const tile = office ? [1, 4, 2, 4, 3][i % 5] : blue ? 2 : corner || tiled ? 5 : (i + count) % 6
        f.plate(white, x, y + 1.445, 0.056, w, 2.805)
        display(f.g, tile, w, i * 5 + count)
      }
      continue
    }
    const high = office ? 17.95 : poolDeck
    blocks(f, office ? tan : stone, x, span, y - 1.31, high)
    f.plate(0x827267, x, y - 0.178, 0.023, span, 0.597)
    pane(f, vacant ? 0x46525a : smoke, x, w, y + 0.028, Y, 0.037, n, 0, i * n + count)
    f.plate(trim, x, y + 2.886, 0.108, w, 0.136)
    f.plate(silver, x, y + 0.118, 0.113, w, 0.126)
    if (vacant) f.plate(0x878780, x, y + 1.146, 0.067, w - 0.18, 2.001)
    const h = Y - 0.437
    const cloth = corner || kind === 'west'
    shade(f, x, w + 0.252, h, cloth ? 0x6d6258 : trim, cloth, near)
    if (!near) continue
    if (tiled) {
      f.plate(cream, x, h - 0.48, 0.075, w, 0.523)
      greenTile(f, x, w, h - 0.48)
    }
    for (let j = 0; j <= n; j++) {
      const t = x - w / 2 + j * step
      f.plate(trim, t, (y + Y) / 2, 0.129, j === 0 || j === n ? 0.128 : 0.07, Y - y)
    }
    if (!vacant) {
      for (const t of [x - 0.18, x + 0.18]) f.box(silver, t, y + 1.153, 0.202, 0.036, 0.539, 0.068)
      if (i % 3 !== 2) {
        const d = x - w / 2 - 0.17
        f.box(iron, d, h - 0.246, 0.367, 0.081, 0.087, 0.798)
        f.box(trim, d, h - 0.563, 0.551, 0.099, 0.57, 0.552)
        f.box(steelRim(trim), d, h - 0.551, 0.551, 0.116, 0.43, 0.427)
      }
      if (light) f.plate(0xffdda1, x, h - 0.142, 0.181, w * 0.76, 0.047, light)
    }
    pier(f, office ? stone : cream, x - span / 2 + 0.141, 0.249, y - 0.177, high - 0.18, 0.162)
  }
}
function parking(f: Face, x: number, w: number, ground: Grade, near: boolean, Y = poolDeck) {
  const y = base(f, x, ground)
  blocks(f, stone, x, w, y - 1.2, Y)
  f.plate(0x14181d, x, y + 1.832, 0.042, w - 0.68, 3.979)
  for (const s of [-1, 1]) pier(f, slate, x + (w / 2 - 0.227) * s, 0.42, y - 0.26, y + 3.962, 0.183)
  ledge(f, metal, x, w + 0.077, y + 3.842, 0.321, 0.462)
  if (near) {
    for (let j = 0; j < 9; j++) f.plate(0x343b43, x, y + 1.643 + j * 0.237, 0.07, w - 0.841, 0.045)
    f.plate(silver, x, y + 3.913, 0.486, w - 0.382, 0.046)
  }
}
function shops(g: Batch, p: Point[], ground: Grade, near: boolean, displayOnly: boolean, light?: Batch) {
  const east = side(g, p, 0),
    north = side(g, p, 1),
    west = side(g, p, 2),
    south = side(g, p, 3)
  retail(north, ground, 0, north.length, 12, 'third', near, displayOnly, light)
  retail(east, ground, 0, east.length, 10, 'east', near, displayOnly, light)
  retail(south, ground, 0, south.length, 12, 'south', near, displayOnly, light)
  retail(west, ground, 0, 31.18, 4, 'west', near, displayOnly, light)
  retail(west, ground, 53.85, west.length, 4, 'west', near, displayOnly, light)
  if (displayOnly) return
  for (const x of [34.97, 50.06]) parking(west, x, 7.58, ground, near)
  blocks(west, stone, 42.515, 7.51, 11.42, poolDeck)
  pane(west, glass, 42.515, 5.926, 13.11, 17.44, 0.038, 4, 0, 75)
  for (const f of [west, south, east, north]) {
    f.plate(stone, f.m, 18.811, 0.061, f.length, 0.418)
    if (near) ledge(f, slate, f.m, f.length, 18.943, 0.113, 0.176)
  }
}

// Four orange brick storeys under two grey stucco levels. The inner
// court uses cream plaster and regularly paired balcony pockets.
function homesFace(f: Face, near: boolean, court: boolean, seed: number) {
  const step = (eaves - poolDeck) / 6,
    n = Math.max(1, Math.round(f.length / 5.83)),
    span = f.length / n
  const mid = poolDeck + 4 * step
  blocks(f, court ? cream : brick, f.m, f.length, poolDeck, mid, 0, !court)
  blocks(f, court ? stone : 0x74797e, f.m, f.length, mid, eaves, 0)
  const quick = n < 2 || f.length < 5
  for (let j = 0; j < n; j++) {
    const x = (j + 0.5) * span,
      balcony = !quick && (court ? j % 2 === 0 : (j + seed) % 4 < 2),
      lightBay = !court && !quick && (j + seed) % 5 === 1 && !balcony
    const w = span * (balcony ? 0.765 : lightBay ? 0.927 : 0.616)
    pane(
      f,
      court ? glass : 0x394550,
      x,
      w,
      poolDeck,
      eaves,
      0.037,
      balcony || lightBay ? 3 : 2,
      1,
      j * 3 + seed * 5,
      6
    )
    for (let k = 0; k < 6; k++) {
      const y = poolDeck + step * k
      if (!balcony) {
        if (!near) {
          f.plate(k < 4 && !court ? brick : stone, x, y + 0.035, 0.051, w + 0.052, 1.278)
          continue
        }
        f.plate(
          lightBay ? silver : k < 4 && !court ? brick : stone,
          x,
          y + 0.312,
          0.061,
          w + 0.044,
          0.641
        )
        f.plate(lightBay ? cream : k < 3 ? tan : silver, x, y + step - 0.342, 0.072, w + 0.051, 0.701)
        f.plate(silver, x, y + 0.688, 0.085, w + 0.119, 0.089)
      } else {
        const d = court ? 1.109 : 1.274
        if (near) ledge(f, stone, x, w + 0.174, y + 0.038, 0.189, d)
        else f.plate(stone, x, y + 0.141, d, w + 0.174, 0.212)
        rail(f, x, w + 0.09, y + 0.188, d, near)
      }
    }
    if (near) {
      if (!balcony) f.plate(silver, x, (poolDeck + eaves) / 2, 0.097, 0.079, eaves - poolDeck)
      if (lightBay)
        for (const t of [x - w * 0.45, x + w * 0.45]) pier(f, silver, t, 0.111, poolDeck, eaves, 0.201)
    }
  }
  f.plate(stone, f.m, mid, 0.103, f.length, 0.184)
  f.plate(cream, f.m, eaves - 0.266, 0.081, f.length, 0.42)
}
function covered(g: Batch, q: Plates, near: boolean) {
  // Model continuous street fronts across the joints between the four
  // arms, then return into the pair of slots beside each shorter wing.
  const v = (u: number, z: number, U: number, Z: number, i: number, c = false) =>
    homesFace(wall(g, avenue(u, z), avenue(U, Z), 0), near, c, i)
  v(-267.83, 1122.12, -267.83, 1196.05, 2)
  v(-259.27, 1204.62, -194.18, 1204.62, 3)
  v(-185.35, 1197.7, -185.35, 1122.12, 5)
  v(-185.35, 1122.12, -267.83, 1122.12, 7)
  v(-206.9, 1134.67, -206.9, 1191.47, 1, true)
  v(-245.46, 1191.47, -245.46, 1134.67, 2, true)
  for (const i of [5, 6]) {
    const [p] = q[i]
    for (const j of [0, i === 5 ? 1 : 3, 2]) homesFace(side(g, p, j), near, true, j + 3 * i)
  }
  for (const i of [2, 3]) homesFace(side(g, q[2][0], i), near, false, 11 + i)
  for (const i of [1134.67, 1191.47]) {
    const short = (u: number, U: number) =>
      blocks(
        wall(g, avenue(u, i), avenue(U, i), 0),
        stone,
        Math.abs(U - u) / 2,
        Math.abs(U - u),
        poolDeck,
        eaves
      )
    short(-245.46, -241.4)
    short(-210.38, -206.9)
  }
  // Slender exposed concrete bays frame the southwest corner lattice.
  for (const [A, B] of [
    [avenue(-267.83, 1196.05), avenue(-267.83, 1204.62)],
    [avenue(-267.83, 1204.62), avenue(-259.27, 1204.62)],
  ]) {
    const f = wall(g, A, B, 0)
    pane(f, smoke, f.m, f.length, poolDeck, eaves, 0, 5, 1, 94, 6)
    for (let k = 0; k < 6; k++) {
      const h = poolDeck + (k * (eaves - poolDeck)) / 6
      ledge(f, stone, f.m, f.length, h, 0.193, 1.129)
      rail(f, f.m, f.length - 0.058, h + 0.192, 1.091, near)
    }
    for (const x of [0.083, f.m, f.length - 0.083])
      pier(f, 0xb6b0a5, x, 0.545, poolDeck, eaves + 1.84, 1.142)
    f.plate(iron, f.m, 27.91, 1.169, 1.24, 15.68)
    if (near) for (const s of [-1, 1]) f.plate(silver, f.m + s * 0.578, 27.91, 1.205, 0.045, 15.728)
  }
  const frame = wall(g, avenue(-268.71, 1205.49), avenue(-257.23, 1205.49), 0)
  for (let i = 0; i < 7; i++)
    frame.box(metal, 0.13 + i * 1.699, eaves + 1.782, -4.936, 0.163, 0.208, 10.337)
  for (let i = 0; i < (near ? 16 : 6); i++)
    frame.box(slate, 5.388, eaves + 1.941, -i * (near ? 0.626 : 1.83), 11.426, 0.127, 0.112)
}
function hip(g: Batch, q: Plates, near: boolean) {
  for (let i = 1; i < 7; i++) g.cap(q[i][0], eaves, roof)
  // Sloped zinc planes and overhanging eaves around an open light court.
  const edges = [
    [-268.51, 1121.55, -268.51, 1205.12, -258.41, 1131.63, -258.41, 1193.32, 42.24],
    [-268.51, 1205.12, -193.79, 1205.12, -258.41, 1193.32, -194.77, 1193.32, 42.24],
    [-184.82, 1197.89, -184.82, 1121.55, -194.77, 1193.32, -194.77, 1131.63, 42.24],
    [-184.82, 1121.55, -268.51, 1121.55, -194.77, 1131.63, -258.41, 1131.63, 42.24],
  ]
  for (const [a, b, c, d, l, t, r, s, h] of edges) {
    const f = wall(g, avenue(a, b), avenue(c, d), 0)
    const n = near ? Math.ceil(f.length / 1.21) : 1
    for (let j = 0; j < n; j++) {
      const point = (i: number, top: boolean) =>
        pt(
          top ? l + ((r - l) * i) / n : a + ((c - a) * i) / n,
          top ? t + ((s - t) * i) / n : b + ((d - b) * i) / n,
          top ? h + 0.016 : eaves + 0.071
        )
      g.quad(
        point(j, false),
        point(j + 1, false),
        point(j + 1, true),
        point(j, true),
        near && j % 4 === 0 ? 0x666a6d : roof
      )
    }
    ledge(f, cream, f.m, f.length, eaves - 0.171, 0.245, 0.034, -0.774)
    const rafter = wall(g, avenue(l, t), avenue(r, s), 0)
    rafter.plate(slate, rafter.m, (eaves + h + 0.016) / 2, 0, rafter.length, h + 0.016 - eaves)
  }
  // Recessed southeast corner leaves the terrace uncovered.
  g.quad(
    pt(-194.77, 1193.32, 42.256),
    pt(-184.82, 1197.89, eaves + 0.071),
    pt(-193.79, 1197.89, eaves + 0.071),
    pt(-193.79, 1205.12, eaves + 0.071),
    roof
  )
  for (let i = 11; i <= 12; i++) utility(g, q[i], near)
}
function utility(g: Batch, [r, h, H]: Plates[number], near: boolean) {
  g.cap(r, H, metal)
  for (let j = 0; j < 4; j++) {
    const f = side(g, r, j)
    blocks(f, slate, f.m, f.length, h!, H)
    f.plate(metal, f.m, H - 0.16, 0.091, f.length, 0.32)
    if (near) {
      const n = Math.round(f.length / 0.478)
      for (let i = 0; i < n; i++)
        f.plate(0x898d90, (f.length * (i + 0.5)) / n, (h! + H) / 2, 0.085, 0.087, H - h! - 0.328)
    }
  }
}

function pool(g: Batch, p: Point[], near: boolean) {
  const y = poolDeck
  const pad = (u: number, v: number, w: number, d: number, Y: number, c: number) => {
    g.quad(pt(u, v, Y), pt(u, v + d, Y), pt(u + w, v + d, Y), pt(u + w, v, Y), c)
  }
  g.cap(p, y, 0xc8bbaa)
  for (const f of [
    wall(g, avenue(-193.9, 1205.33), avenue(-185.59, 1205.39), 0),
    wall(g, avenue(-185.59, 1205.39), avenue(-185.54, 1197.71), 0),
  ])
    rail(f, f.m, f.length, y, 0.132, near)
  g.box(white, ...pt(-227.285, 1164.48, y + 0.101), 9.3, 0.227, 17.37, -0.306)
  pad(-231.54, 1156.34, 8.51, 16.28, y + 0.231, 0x48999d)
  if (!near) return
  for (let i = 0; i < 13; i++) {
    pad(-244.51 + i * 3, 1145, 0.108, 37.87, y + 0.026, brick)
    pad(-244.51, 1145 + 3 * i, 37.16, 0.108, y + 0.025, brick)
  }
  for (const s of [-1, 1]) {
    const u = -227.285 + s * 7.92
    for (let i = 0; i < 7; i++) {
      const v = 1157.86 + i * 2.19
      g.box(metal, ...pt(u, v, y + 0.183), 1.697, 0.298, 0.727, -0.306)
      g.box(cream, ...pt(u, v, y + 0.386), 1.839, 0.169, 0.771, -0.306)
      g.box(cream, ...pt(u + 1.184 * s, v, y + 0.701), 0.819, 0.146, 0.784, -0.306, 0, 0.816 * s)
    }
    for (const v of [1152.56, 1175.89]) {
      const x = u + s * 3.24
      g.box(tan, ...pt(x, v, y + 0.381), 4.14, 0.762, 3.33, -0.306)
      g.box(0x6f523b, ...pt(x, v, y + 1.86), 0.242, 2.38, 0.239)
      g.oval(0x607746, ...pt(x, v, y + 4.64), 2.476, 2.603, 2.27, 0.087, 0, 0.114, true)
    }
    for (const v of [1159.28, 1166.31]) {
      const x = u + s * 6.11
      for (const i of [-1, 1])
        for (const j of [-1, 1])
          g.box(cream, ...pt(x + i * 1.5, v + j * 2.193, y + 1.265), 0.113, 2.53, 0.113, -0.306)
      g.box(white, ...pt(x, v, y + 2.48), 3.45, 0.207, 4.72, -0.306)
    }
  }
}

function officeBands(f: Face, Y: number, near: boolean, seed: number) {
  const L = f.length,
    n = Math.round(L / 6.48),
    w = L / n
  const h = 17.95,
    cap = Y - 2.403,
    step = (cap - h) / 4
  blocks(f, tan, f.m, L, h, Y)
  pane(f, glass, f.m, L, h, cap, 0.028, 4 * n, 1, seed, 4)
  for (let k = 0; k < 4; k++) {
    const y = h + k * step
    f.plate(0x273b49, f.m, y + 0.44, 0.055, L, 0.91)
    f.plate(silver, f.m, y + 0.093, 0.072, L, 0.156)
    if (near) f.plate(silver, f.m, y + step - 0.801, 0.063, L, 0.061)
  }
  f.plate(metal, f.m, cap + 0.834, 0.061, L, 1.623)
  if (near) for (let j = 0; j < 6; j++) f.plate(0x99a4a9, f.m, cap + 0.174 + j * 0.259, 0.084, L, 0.086)
  for (let i = 0; i <= n; i++) {
    const t = i === 0 ? 0.26 : i === n ? L - 0.26 : w * i
    const accent = i % 3 === 1
    const width = i > 0 && i < n ? (accent ? 1.242 : 0.884) : 0.512
    if (!near) {
      f.plate(stone, t, (h + Y) / 2, 0.709, width, Y - h)
      continue
    }
    pier(f, stone, t, width, h - 0.07, Y - 0.19, accent ? 0.885 : 0.596)
    const d = accent ? 0.909 : 0.621
    blocks(f, accent ? cream : stone, t, width - 0.097, h, Y - 0.45, d)
    if (accent) f.plate(0x9a8e80, t + 0.217, (h + Y) / 2, d + 0.018, 0.092, Y - h - 0.92)
  }
  ledge(f, cream, f.m, L, h - 0.173, 0.227, 0.761)
  ledge(f, stone, f.m, L, cap - 0.175, 0.282, 1.005)
  ledge(f, silver, f.m, L, Y - 0.219, 0.234, 1.142)
}
function officeBase(f: Face, ground: Grade, l: number, r: number, near: boolean, lobby = false) {
  const n = Math.max(1, Math.round((r - l) / 6.83)),
    w = (r - l) / n
  const Y = 17.95
  for (let i = 0; i < n; i++) {
    const t = l + (i + 0.5) * w,
      y = base(f, t, ground)
    blocks(f, tan, t, w, y - 1.7, Y)
    pane(f, smoke, t, w - 0.7, y + 0.095, Y - 0.257, 0.04, 4, 0, i * 4 + 87)
    f.plate(silver, t, y + 3.412, 0.066, w - 0.7, 0.136)
    f.plate(slate, t, y + 0.102, 0.081, w - 0.7, 0.184)
    if (near) {
      for (let j = 0; j <= 4; j++)
        f.plate(iron, t + (w - 0.7) * (j / 4 - 0.5), (y + Y) / 2, 0.118, 0.081, Y - y)
      for (const x of [t - w / 2 + 0.176, t + w / 2 - 0.176]) {
        pier(f, stone, x, 0.351, y - 0.59, Y - 0.128, 0.418)
        f.plate(slate, x, y + 0.248, 0.426, 0.351, 0.738)
      }
    }
  }
  if (!lobby) return
  const y = base(f, f.m, ground),
    x = f.m
  ledge(f, metal, x, 11.24, 15.38, 0.26, 2.44)
  pane(f, glass, x, 6.484, y, 15.348, 0.17, 4, 0, 86)
  if (near) {
    f.plate(iron, x, y + 2.697, 0.234, 6.484, 0.132)
    f.plate(silver, x, 15.481, 2.457, 11.218, 0.051)
    for (let i = -2; i <= 2; i++) f.plate(iron, x + i * 1.602, (15.383 + y) / 2, 0.251, 0.09, 15.383 - y)
    for (const s of [-1, 1]) {
      f.box(silver, x + 0.217 * s, y + 1.24, 0.308, 0.059, 1.395, 0.131)
      f.box(metal, x + 3.311 * s, (15.392 + y) / 2, 0.252, 0.17, 15.392 - y, 0.198)
    }
  }
}
function court(g: Batch, ground: Grade, near: boolean, b: Building, light?: Batch) {
  const [shadePlan, y, Y] = lavacaEastPlates(b)[5]
  g.cap(shadePlan, Y, slate)
  g.cap(shadePlan, y!, stone)
  for (let i = 0; i < shadePlan.length; i++) {
    const f = side(g, shadePlan, i)
    blocks(f, silver, f.m, f.length, y!, Y)
    if (near) f.plate(iron, f.m, Y - 0.113, 0.049, f.length, 0.072)
  }
  const loc = (u: number, v: number) => pt(u, v, ground(...avenue(u, v)) + 0.065)
  const cols = near ? 20 : 8,
    rows = near ? 15 : 6
  const corner = (i: number, j: number) => loc(-240.98 + (27.12 * i) / cols, 1295.05 + (18.64 * j) / rows)
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      g.quad(
        corner(i, j),
        corner(i, j + 1),
        corner(i + 1, j + 1),
        corner(i + 1, j),
        i === Math.round(cols * 0.25) || i === cols - Math.round(cols * 0.25) - 1
          ? 0xa3917d
          : (j + i) % 4 === 0
            ? 0xc4bfaf
            : 0xcac5b6
      )
    }
  const beds = lavacaFixtures(b.id)
  for (const [index, [u, v]] of trees.entries()) {
    const h = ground(...avenue(u, v)) + 0.48
    const p = beds[index].p
    g.cap(p, h, cream)
    for (let j = 0; j < 4; j++) {
      const f = side(g, p, j)
      blocks(f, tan, f.m, f.length, h - 1, h)
      if (near) f.plate(cream, f.m, h - 0.04, 0.025, f.length, 0.119)
    }
    g.box(0x584936, ...pt(u, v, h + 0.009), 2.677, 0.029, 2.087, -0.306)
    if (near)
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3
        g.oval(
          i % 2 ? 0x56763b : 0x688752,
          ...pt(u + 0.841 * Math.cos(a), v + 0.62 * Math.sin(a), h + 0.137),
          0.493,
          0.288,
          0.431,
          0.126,
          a,
          0.142,
          true
        )
      }
  }
  if (light && near)
    for (let i = 0; i < 4; i++)
      light.box(0xffdfa2, ...pt(-231.67 + 2.853 * i, 1297.084, 15.351), 1.724, 0.071, 0.125, -0.306)
}
function offices(g: Batch, ground: Grade, near: boolean, b: Building, q: Plates, light?: Batch) {
  const [p, , Y] = q[0],
    [r, , H] = q[1]
  g.cap(p, Y, slate)
  g.cap(r, H, slate)
  for (let i = 2; i <= 4; i++) utility(g, q[i], near)
  for (const i of [0, 1, 3]) {
    const f = side(g, p, i)
    officeBands(f, Y, near, 34 + i * 62)
    if (!i) retail(f, ground, 0, f.length, 13, 'second', near, false, light)
    else {
      const x = i === 1 ? 24.06 : 7.43
      officeBase(f, ground, 0, x - 3.6, near)
      parking(f, x, 7.2, ground, near, 17.95)
      if (i === 3) parking(f, x + 7.2, 7.2, ground, near, 17.95)
      officeBase(f, ground, x + (i === 1 ? 3.6 : 10.8), f.length, near)
    }
  }
  for (let i = 0; i < r.length; i++) {
    const f = side(g, r, i)
    if (!i) {
      blocks(f, slate, f.m, f.length, Y, H)
      continue
    }
    officeBands(f, H, near, 11 + i * 31)
    officeBase(f, ground, 0, f.length, near, i === 4)
  }
  court(g, ground, near, b, light)
}
export function lavacaEastExterior(
  b: Building,
  g: Batch,
  ground: Grade,
  near: boolean,
  probe = 0.5,
  lighting?: Batch
) {
  const q = lavacaEastPlates(b),
    start = g.uv.length
  if (b.id === lavacaApartments) {
    shops(g, b.p, ground, near, false, lighting)
    covered(g, q, near)
    hip(g, q, near)
    pool(g, b.p, near)
  } else if (b.id === lavacaOffices) offices(g, ground, near, b, q, lighting)
  else if (b.id === lavacaEnclosure) {
    const H = q[0][2]
    g.cap(b.p, H, metal)
    for (let i = 0; i < b.p.length; i++) {
      const f = side(g, b.p, i)
      f.plate(0x747875, f.m, H - 0.757, 0, f.length, 1.493)
      if (near) {
        f.plate(iron, f.m, H - 0.972, 0.011, f.length, 0.166)
        f.plate(slate, f.m, H - 0.073, 0.013, f.length, 0.121)
      }
    }
  }
  probeWindows(g, start, probe)
}
export function lavacaEastDisplays(b: Building, g: Batch, ground: Grade) {
  if (b.id === lavacaApartments) shops(g, b.p, ground, true, true)
  if (b.id === lavacaOffices) {
    const f = side(g, b.p, 0)
    retail(f, ground, 0, f.length, 13, 'second', true, true)
  }
}
