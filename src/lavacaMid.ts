import type { PlaneGeometry } from 'three'
import type { Building, Point } from './world'
import type { Batch, V } from './mesh'
import { wall, type Face } from './frontage'
import { windowBand, probeWindows } from './windowGrid'
import { display } from './shopGlass'
import { gradePatch } from './squareTerrain'
import { avenue as a, inAvenue } from './avenuePlan'
import {
  lavacaMidPlates,
  thirdTower,
  thirdCorner,
  fourthNorth,
  fourthSouth,
  fifthSite,
  fifthTower,
  flights,
  cedarWalk,
} from './lavacaMidPlan'
type Grade = (x: number, z: number) => number
type Plan = ReturnType<typeof lavacaMidPlates>
type Pass = { g: Batch; b: Building; ground: Grade; near: boolean; light?: Batch; displayOnly: boolean }
const steel = 0x535c61,
  metal = 0x31373c,
  iron = 0x191f24,
  silver = 0xb5b7b2,
  stone = 0xaea394,
  warm = 0xc89160,
  brick = 0x8d513a,
  clay = 0xb17f62,
  limestone = 0xd8c9aa,
  tar = 0x565654,
  cream = 0xe0d8c6,
  glass = 0x293943,
  blue = 0x415e75
function at(u: number, v: number, y: number): V {
  const [x, z] = a(u, v)
  return [x, y, z]
}
function edge(g: Batch, p: Point[], i: number) {
  return wall(g, p[i], p[(i + 1) % p.length], 0)
}
function between(g: Batch, u: number, v: number, U: number, V: number) {
  return wall(g, a(u, v), a(U, V), 0)
}
function grade(f: Face, x: number, ground: Grade) {
  const [u, , v] = f.at(x, 0, 0.37)
  return ground(u, v) + 0.132
}
function masonry(f: Face, c: number, y: number, Y: number, block = false) {
  const u = block ? 3000 : 1000,
    U = u + f.length / (block ? 1.11 : 0.24),
    h = block ? 0.61 : 0.083
  f.plate(c, f.m, (y + Y) / 2, 0, f.length, Y - y)
  f.g.uv.splice(-8, 8, u, y / h, U, y / h, U, Y / h, u, Y / h)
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
  phase: number,
  rows = 1
) {
  f.plate(c, t, (y + Y) / 2, d, w, Y - y)
  windowBand(f.g, n, 0, phase)
  const uv = f.g.uv
  uv[uv.length - 3] = uv[uv.length - 1] = rows
}
function canopy(
  f: Face,
  x: number,
  w: number,
  y: number,
  d: number,
  h: number,
  c: number,
  soffit: number
) {
  const l = x - w / 2,
    r = x + w / 2
  f.plate(c, x, y + h / 2, d, w, h)
  for (const t of [l, r]) f.g.quad(f.at(t, y, 0), f.at(t, y, d), f.at(t, y + h, d), f.at(t, y + h, 0), c)
  for (const q of [y, y + h])
    f.g.quad(f.at(l, q, 0), f.at(l, q, d), f.at(r, q, d), f.at(r, q, 0), q === y ? soffit : c)
}
function blade(f: Face, c: number, x: number, y: number, Y: number, w: number, d: number) {
  f.plate(c, x, (y + Y) / 2, d, w, Y - y)
  for (const t of [x - w / 2, x + w / 2])
    f.g.quad(f.at(t, y, 0), f.at(t, y, d), f.at(t, Y, d), f.at(t, Y, 0), c)
}
const northPalette = [brick, 0x8b4939, 0x905c49, 0x9b5f3c, 0x966046, 0x534340]
const southPalette = [0x363838, 0x67554d, 0x384354, 0xe2ddd1, clay, 0x378788, 0x46424a]
function shell(o: Pass, q: Plan, palette: number[]) {
  const { g, ground, near } = o
  for (const [i, [p, h, Y]] of q.entries()) {
    if (o.b.id === fourthNorth && i === 9) continue
    // Omit collinear party-wall joints on the horizontal cap only.
    const ring = p.filter(([x, z], k) => {
      const [l, t] = p[(k + p.length - 1) % p.length],
        [r, s] = p[(k + 1) % p.length]
      return Math.abs((x - l) * (s - z) - (z - t) * (r - x)) > 1e-7
    })
    g.cap(ring, Y, tar)
    for (let j = 0; j < p.length; j++) {
      const f = edge(g, p, j)
      const joint = q.find(([ring]) => {
        const a = ring.indexOf(p[(j + 1) % p.length])
        return a >= 0 && ring[(a + 1) % ring.length] === p[j]
      })
      const y = joint ? joint[2] : (h ?? Math.min(13.2, grade(f, f.m, ground) - 1.4))
      if (Y <= y) continue
      masonry(f, palette[i] ?? steel, y, Y, h !== null)
      f.plate(h ? metal : stone, f.m, Y - 0.129, 0.028, f.length, 0.258)
      if (f.length < 3 || !near) continue
      if (!joint && !h) f.plate(0x615646, f.m, grade(f, f.m, ground) - 0.467, 0.028, f.length, 1.43)
      if (h) {
        const n = Math.floor(f.length / 1.4)
        for (let t = 0; t < n; t++)
          f.plate(metal, ((t + 0.5) * f.length) / n, (Y + y) / 2, 0.062, 0.09, Y - y - 0.23)
      }
    }
  }
}
function fascia(f: Face, t: number, w: number, y: number, color: number, slope: boolean) {
  if (!slope) return canopy(f, t, w, y, 0.875, 0.206, color, metal)
  const l = t - w / 2,
    r = t + w / 2
  f.g.quad(
    f.at(l, y, 1.18),
    f.at(r, y, 1.18),
    f.at(r, y + 0.601, 0.034),
    f.at(l, y + 0.601, 0.034),
    color
  )
  f.plate(color, t, y - 0.105, 1.18, w, 0.239)
  for (const x of [l, r]) {
    const i = f.g.pos.length / 3
    for (const p of [f.at(x, y, 1.18), f.at(x, y, 0.032), f.at(x, y + 0.601, 0.032)])
      f.g.vertex(...p, color)
    f.g.idx.push(i, i + 1, i + 2)
  }
}
function textile(f: Face, t: number, Y: number, near: boolean) {
  if (!near) return
  f.box(metal, t, Y, 0.716, 0.048, 0.05, 1.516)
  for (const [j, c] of [0xbf4545, 0xe68a3b, 0xf6ca46, 0x498e54, 0x3e70a0, 0x78558d].entries()) {
    const a = Y - j * 0.161,
      b = a - 0.161
    f.g.quad(f.at(t, a, 0.22), f.at(t - 0.12, a, 1.378), f.at(t - 0.12, b, 1.378), f.at(t, b, 0.22), c)
  }
}
type Style =
  'cafe' | 'patio' | 'stone' | 'green' | 'blue' | 'charcoal' | 'loft' | 'white' | 'dining' | 'glass'
const color: Record<Style, number> = {
  cafe: 0x4c3e36,
  patio: 0x633529,
  stone: limestone,
  green: 0x314d42,
  blue: 0x116380,
  charcoal: 0x3b3f4d,
  loft: iron,
  white: metal,
  dining: 0x613933,
  glass: steel,
}
function frontage(o: Pass, f: Face, n: number, Y: number, style: Style, seed: number, upper = false) {
  const { g, ground, near, light, displayOnly } = o
  const w = f.length / n,
    trim = color[style]
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * w,
      y = grade(f, x, ground)
    const lobby = style === 'glass',
      loft = style === 'loft',
      patio = style === 'patio'
    const clear = w - (loft ? 0.245 : lobby ? 0.17 : 0.62)
    const h = Math.min(upper ? Y - 4.64 : Y - 0.679, y + (lobby ? 5.83 : loft ? 4.254 : 3.735))
    const doorway = i === Math.floor(n / 2)
    if (displayOnly) {
      const H = Math.min(h - y - 0.104, 2.742)
      f.plate(0xffffff, x, y + 0.054 + H / 2, 0.124, clear, H)
      display(g, lobby ? 4 : loft ? 3 : style === 'cafe' ? 5 : (seed + i) % 6, clear, seed + i)
      continue
    }
    const cols = clear < 4 ? 3 : 4
    pane(f, glass, x, clear, y - 0.07, h, 0.105, cols, seed + i * cols)
    f.plate(trim, x, h - 0.378, 0.146, clear, 0.117)
    f.plate(steel, x, y + 0.117, 0.152, clear, 0.18)
    if (upper) {
      const H = h + 0.748
      pane(f, loft ? 0x465969 : glass, x, clear, H, Y - 0.68, 0.086, cols, seed + 28 + i * cols)
      f.plate(steel, x, H, 0.147, clear, 0.142)
      if (near)
        for (let k = 0; k <= cols; k++)
          f.plate(trim, x + clear * (k / cols - 0.5), (Y - 0.68 + H) / 2, 0.159, 0.096, Y - 0.68 - H)
    }
    if (style === 'blue') {
      f.plate(trim, x, y + 0.347, 0.222, w, 0.753)
      for (let k = 0; k < 4; k++) {
        const t = x + w * (k / 4 - 0.5),
          a = h + 0.185,
          b = Y - 0.314
        g.quad(
          f.at(t, a, 0.06),
          f.at(t + w * 0.12, b, 0.06),
          f.at(t + w * 0.24, b, 0.06),
          f.at(t + w * 0.12, a, 0.06),
          [0x355685, 0x5eaea2, 0xca854c, 0x495b95][k]
        )
      }
    } else if (!lobby && !loft && style !== 'white') {
      fascia(f, x, clear + 0.265, h - 0.184, trim, patio || style === 'dining' || style === 'cafe')
    }
    if (!near) continue
    for (let k = 0; k <= cols; k++) {
      const t = x + clear * (k / cols - 0.5)
      f.plate(trim, t, (h + y) / 2, 0.151, k === 0 || k === cols ? 0.155 : 0.066, h - y)
    }
    if (doorway) {
      for (const t of [x - 0.144, x + 0.144]) f.box(silver, t, y + 1.122, 0.229, 0.044, 0.681, 0.084)
      f.plate(trim, x, y + 2.527, 0.179, clear, 0.083)
    }
    if (!lobby && !loft) {
      const t = x - w / 2 + 0.172
      blade(
        f,
        style === 'white' ? cream : style === 'blue' ? 0x386071 : clay,
        t,
        y - 0.25,
        Y - 0.18,
        0.275,
        0.239
      )
      f.box(iron, t, h - 0.475, 0.309, 0.198, 0.448, 0.212)
      f.plate(0xc39860, t, h - 0.484, 0.439, 0.123, 0.281)
      if (light) f.plate(0xffcf8e, t, h - 0.484, 0.457, 0.112, 0.247, light)
    } else if (light) f.plate(0xffdaa2, x, h - 0.216, 0.186, clear * 0.7, 0.047, light)
  }
  if (displayOnly) return
  if (style === 'loft' || style === 'glass')
    canopy(f, f.m, f.length, Y - 0.573, 1.106, 0.398, steel, warm)
  else {
    f.plate(
      style === 'blue' ? 0x5ca092 : style === 'white' ? cream : trim,
      f.m,
      Y - 0.23,
      0.161,
      f.length,
      0.237
    )
    if (style === 'white' || (style === 'charcoal' && o.b.id === fourthSouth)) {
      const d = style === 'white'
      if (d)
        for (let i = 0; i < 2; i++)
          f.box(
            i ? cream : 0xc7c6bc,
            f.m,
            Y + 0.13 + 0.219 * i,
            -0.088,
            f.length * (0.7 - 0.27 * i),
            0.254,
            0.403
          )
      for (const x of [f.length * 0.14, f.length * 0.87]) textile(f, x, Y - 0.521, near)
    }
  }
}

function railing(f: Face, y: number, d: number, near: boolean) {
  f.plate(iron, f.m, y + 1.093, d, f.length, 0.081)
  f.plate(iron, f.m, y + 0.137, d, f.length, 0.096)
  const n = Math.ceil(f.length / (near ? 0.252 : 1.68))
  for (let i = 0; i <= n; i++) f.plate(metal, (f.length * i) / n, y + 0.59, d, 0.047, 1.021)
}
function southRow(o: Pass, q: Plan) {
  const { g, near, b, displayOnly } = o
  if (!displayOnly) shell(o, q, southPalette)
  for (const [j, s] of (['loft', 'green', 'charcoal', 'white', 'patio', 'blue'] as const).entries()) {
    const [p, , Y] = q[j]
    frontage(o, edge(g, p, p.length - 1), [3, 3, 3, 3, 2, 2][j], Y, s, 12 + 9 * j, !j)
  }
  frontage(o, edge(g, b.p, 0), 8, q[0][2], 'loft', 103, true)
  frontage(o, edge(g, b.p, 38), 4, q[5][2], 'blue', 111)
  for (const i of [28, 32, 36]) frontage(o, edge(g, b.p, i), 1, 19.68, 'green', i + 125)
  if (displayOnly) return
  // The occupied roof terraces keep a low rail above each brick parapet.
  for (const j of [0, 5, 6]) {
    const [p, , Y] = q[j]
    for (const i of j === 0 ? [0, p.length - 1] : j === 5 ? [2, 3] : [4, 8, 12])
      railing(edge(g, p, i), Y, 0.089, near)
  }
  const f = edge(g, b.p, 38)
  if (near) {
    textile(f, 3.3, 21.25, true)
    for (let i = 0; i < 7; i++) f.box(cream, 3.054 + 2.28 * i, 23.594, -2.029, 0.108, 0.138, 4.17)
  }
}
function northRow(o: Pass, q: Plan) {
  const { g, near, b, displayOnly } = o,
    p = b.p
  if (!displayOnly) shell(o, q, northPalette)
  for (const [i, style, n, Y] of [
    [1, 'patio', 1, 21.29],
    [5, 'patio', 3, 21.29],
    [9, 'cafe', 2, 21.29],
    [12, 'cafe', 3, 21.29],
    [24, 'stone', 2, 26.22],
    [26, 'dining', 6, 26.37],
  ] as const)
    frontage(o, edge(g, p, i), n, Y, style, 26 + i, Y > 22)
  for (const j of [1, 2]) {
    const [r, , Y] = q[j]
    frontage(o, edge(g, r, j === 1 ? 4 : 0), j === 1 ? 3 : 2, Y, j === 1 ? 'green' : 'charcoal', 79 + j)
  }
  frontage(o, edge(g, q[4][0], 1), 4, 26.37, 'dining', 102, true)
  frontage(o, edge(g, q[5][0], 0), 4, 24.39, 'loft', 113, true)
  if (displayOnly) return
  const arch = edge(g, p, 12)
  for (const x of [1.15, 3.21, 6.48, 9.18, 11.74]) {
    const h = grade(arch, x, o.ground)
    arch.box(stone, x, h + 0.201, 0.22, 0.883, 0.536, 0.453)
    g.oval(0x597035, ...arch.at(x, h + 0.647, 0.227), 0.446, 0.352, 0.307, 0, 0, 0.18, true)
  }
  courtyard(o)
  if (near) {
    const post = edge(g, p, 5)
    for (let i = 0; i < 5; i++)
      post.box(brick, 0.29 + (i * (post.length - 0.58)) / 4, 18.046, 0.236, 0.268, 4.494, 0.294)
  }
}
function corner(o: Pass, q: Plan) {
  const { g, b, near, displayOnly } = o
  if (!displayOnly) shell(o, q, [0x99543d])
  const [p, , Y] = q[0]
  const split = a(-268.22, 1069.41)
  frontage(o, wall(g, p[8], split, 0), 2, Y, 'patio', 117)
  frontage(o, wall(g, split, p[9], 0), 5, Y, 'dining', 54)
  frontage(o, edge(g, b.p, 9), 6, Y, 'dining', 63)
  if (displayOnly) return
  const terrace = between(g, -268.21, 1070.04, -268.21, 1087.38)
  railing(terrace, Y, 0.021, near)
  const awning = between(g, -267.94, 1087.52, -253.42, 1087.52)
  pane(awning, glass, awning.m, awning.length, Y + 0.17, 21.76, -0.039, 8, 161)
  for (const i of [1, 2]) {
    const [r, , H] = q[i]
    for (const j of i === 1 ? [0, 1] : [1]) {
      const f = edge(g, r, j)
      pane(
        f,
        0x384448,
        f.m,
        f.length - 0.47,
        Y + 0.54,
        H - 0.632,
        0.089,
        Math.ceil(f.length / 1.48),
        j * 20
      )
    }
  }
  if (near)
    for (let i = 0; i < 4; i++) {
      const x = 2.09 + i * 3.58
      terrace.box(metal, x, Y + 0.382, -1.73, 0.292, 0.751, 0.292)
      terrace.box(tanTop, x, Y + 0.805, -1.73, 1.631, 0.108, 0.853)
      for (const d of [-1, 0.987]) terrace.box(iron, x + d * 0.995, Y + 0.216, -1.73, 0.413, 0.432, 0.532)
    }
}
const tanTop = 0x996845

export function refineCedar(x: number, z: number) {
  return x + 30 > -520 && x <= -490 && z + 30 > 830 && z <= 890
}
export function cedarTerrain(g: PlaneGeometry, coarse: ArrayLike<number>, ground: Grade) {
  return gradePatch(g, coarse, [-520, 830, -490, 890], (x, z, dem) => {
    const [u, v] = inAvenue(x, z)
    const influence = Math.min(
      1,
      (u + 232) / 1.4,
      (-215 - u) / 1.36,
      (v - 959) / 1.35,
      (992.5 - v) / 1.34
    )
    if (influence <= 0) return dem
    const y = v < 988.25 ? 13.74 : ground(x, z) - 0.169
    return dem + influence * Math.min(0, y - dem)
  })
}
function courtyard(o: Pass) {
  const { g, near, ground, light } = o
  const u = -227.19,
    U = -219.21
  function floor(v: number, V: number, y: number, c: number) {
    g.quad(at(u, v, y), at(u, V, y), at(U, V, y), at(U, v, y), c)
  }
  // A broad landing across the entrance and one between the two flights.
  floor(965.06, 983.94, 14.165, 0x88796a)
  floor(985.12, 986.5, 14.932, stone)
  for (const [v, V, y, Y, n] of flights) {
    for (let j = 0; j < n; j++) {
      const h = y + ((Y - y) * (j + 1)) / n,
        t = v + ((V - v) * (j + 0.5)) / n
      const H = j ? y + ((Y - y) * j) / n : y
      if (!j) floor(v, t, y, stone)
      floor(t, v + (V - v) * Math.min(1, (j + 1.5) / n), h, j % 2 ? 0xb09d85 : 0xb6a58d)
      const f = between(g, u, t, U, t)
      f.plate(0x7b7166, f.m, (H + h) / 2, 0, f.length, h - H)
      if (near) f.plate(cream, f.m, h - 0.026, -0.009, f.length, 0.047)
    }
  }
  for (const x of [u, U]) {
    const pad = (v: number, y: number) => at(x, v, y)
    for (const [l, t, h, H] of [
      [983.94, 985.12, 14.165, 14.932],
      [985.12, 986.5, 14.932, 14.932],
      [986.5, 987.84, 14.932, 15.87],
    ])
      g.quad(pad(l, 13.32), pad(t, 13.32), pad(t, H), pad(l, h), brick)
  }
  const join = (x: number, v: number) => {
    const [X, Z] = a(x, v)
    return at(x, v, cedarWalk(X, Z, ground(X, Z) + 0.086))
  }
  for (let i = 0; i < 6; i++) {
    const x = u + ((U - u) * i) / 6,
      X = u + ((U - u) * (i + 1)) / 6
    g.quad(join(x, 987.84), join(x, 988.4), join(X, 988.4), join(X, 987.84), stone)
  }
  const front = between(g, -226.84, 965.11, -219.31, 965.11)
  front.plate(iron, front.m, 15.687, 0.039, front.length, 3.09)
  front.box(tar, front.m, 17.774, 0.009, front.length, 0.11, 0.324)
  const edgeWall = between(g, -226.75, 952.54, -219.25, 952.54)
  edgeWall.plate(metal, edgeWall.m, 19.67, 0.033, edgeWall.length - 0.155, 3.612)
  g.box(steel, ...at(-223.04, 961.78, 22.1), 7.53, 0.84, 12.12, -0.306)
  for (const s of [-1, 1]) {
    const x = s < 0 ? -226.71 : -219.56
    g.box(steel, ...at(x, 967.495, 17.956), 0.153, 7.67, 0.164, -0.306)
    const f = between(g, x, s < 0 ? 983.52 : 965.16, x, s < 0 ? 965.16 : 983.52)
    for (let i = 0; i < 4; i++) {
      const t = ((i + 0.5) * f.length) / 4
      pane(f, glass, t, 3.784, 14.41, 16.901, 0.042, 3, 140 + i)
      if (near) for (let j = -1; j < 2; j++) f.plate(metal, t + j * 1.155, 15.627, 0.078, 0.092, 2.523)
    }
    f.plate(iron, f.m, 17.215, 0.044, f.length, 0.231)
    if (near)
      for (let i = 0; i < 5; i++) f.box(iron, (i * f.length) / 4, 15.7, 0.026, 0.138, 3.093, 0.148)
  }
  for (let j = 0; j < 4; j++) {
    const f = between(g, -226.94, 968.33 + j * 4.84, -219.49, 968.33 + j * 4.84)
    for (const s of [-1, 1]) {
      f.box(metal, f.m + (s * f.m) / 2, 20.064, 0, f.m + 0.059, 0.024, 0.027, 0, s * 0.159)
      if (near)
        for (let i = 0; i < 4; i++) {
          const t = ((i + 0.5) * f.m) / 4
          f.plate(0xffdfad, f.m + s * t, 19.716 + t * 0.16, 0.014, 0.101, 0.127, light ?? g)
        }
    }
  }
}

function works(o: Pass, q: Plan) {
  if (o.displayOnly) return
  const { g, ground, near } = o
  const [p, , Y] = q[0]
  g.cap(p, 18.23, 0x956f4c)
  for (let j = 0; j < p.length; j++) {
    const f = edge(g, p, j),
      count = Math.ceil(f.length / 2.81),
      w = f.length / count
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) * w,
        y = grade(f, t, ground) - 0.84
      const gate = j === 0 && (i === 7 || i === 8)
      f.plate(gate ? 0x555e61 : i % 3 ? 0x374749 : 0x394b4c, t, (y + Y) / 2, 0, w, Y - y)
      f.plate(steel, i * w, (Y + y) / 2, 0.037, 0.079, Y - y)
      if (!near) continue
      f.box(silver, i * w, (Y + y) / 2, 0.045, 0.052, Y - y, 0.063)
      if (i % 5 === 2) {
        f.plate(cream, t, Y - 0.72, 0.049, 0.684, 0.532)
        f.plate(0xc38439, t, Y - 0.544, 0.069, 0.682, 0.161)
        for (let k = 0; k < 3; k++) f.plate(iron, t, Y - 0.711 - k * 0.081, 0.069, 0.511, 0.024)
      }
    }
    f.plate(silver, f.m, Y - 0.062, 0.041, f.length, 0.124)
  }
  if (!near) return
  // Precast sections and earthworks in the cleared lot. Keep the future
  // hotel absent until the built structural envelope can be documented.
  for (let i = 0; i < 6; i++) {
    const u = -264.1 + (i % 3) * 5.41,
      v = 908 + Math.floor(i / 3) * 4.46
    g.box(0xa69e8f, ...at(u, v, 18.91), 3.995, 1.371, 2.683, -0.306)
    g.box(0x665f53, ...at(u, v, 19.6), 3.621, 0.032, 2.31, -0.306)
  }
  for (let i = 0; i < 7; i++) {
    g.oval(
      i % 2 ? 0xaa7a53 : 0xae835d,
      ...at(-256 + i * 0.906, 920 + i * 2.01, 18.01),
      4.824,
      1.537,
      3.178,
      0,
      i * 0.8,
      -0.04,
      true
    )
  }
}
function garages(f: Face, x: number, w: number, h: number, near: boolean) {
  const y = h - 4.118
  f.plate(iron, x, y + 1.44, 0.334, w, 5.326)
  canopy(f, x, w + 0.6, h, 0.844, 0.224, metal, steel)
  if (!near) return
  for (const s of [-1, 1]) blade(f, steel, x + (s * w) / 2, y - 1.53, h, 0.369, 0.435)
  for (let j = 0; j < 9; j++) f.plate(steel, x, h - 0.155 - j * 0.151, 0.348, w - 0.475, 0.072)
  f.plate(silver, x, h - 0.378, 0.381, w - 0.66, 0.074)
}
function directory(f: Face, x: number, y: number, h: number) {
  f.box(iron, x, y + h * 0.5, 0.451, 0.886, h, 0.183)
  f.plate(steel, x, y + h * 0.644, 0.548, 0.763, h * 0.643)
  for (let i = 0; i < 7; i++)
    f.plate(silver, x, y + h * (0.87 - i * 0.075), 0.557, 0.542 - (i % 3) * 0.063, 0.015)
}
function strip(f: Face, g: Batch, l: number, r: number) {
  const [x, , z] = f.at(l, 0, 0),
    [X, , Z] = f.at(r, 0, 0)
  return wall(g, [x, z], [X, Z], 0)
}
function lobby(o: Pass, q: Plan, isThird: boolean) {
  const { g, b, near, displayOnly, light, ground } = o
  const p = q[0][0],
    h = isThird ? 23.65 : 24.31
  if (!displayOnly) {
    for (let j = 0; j < p.length; j++) {
      const f = edge(g, p, j)
      masonry(
        f,
        j === 0 && !isThird ? limestone : steel,
        Math.min(grade(f, f.m, ground) - 2.29, 11.41),
        h,
        true
      )
      if (near) f.plate(iron, f.m, grade(f, f.m, ground) - 0.273, 0.063, f.length, 0.905)
    }
  }
  const f = edge(g, p, isThird ? 6 : 11)
  const t = isThird ? 23.182 : 8.404
  const l = t - 3.562,
    r = t + 3.562
  frontage(o, strip(f, g, 0, l), isThird ? 4 : 1, h, 'glass', 125)
  frontage(o, strip(f, g, r, f.length), isThird ? 1 : 5, h, 'glass', 93)
  if (isThird) {
    const dining = edge(g, p, 3)
    frontage(o, dining, 9, h, 'glass', 134, true)
    for (const [i, n] of [
      [4, 1],
      [5, 2],
    ])
      frontage(o, edge(g, p, i), n, h, 'glass', i * 20, true)
    if (!displayOnly) {
      canopy(dining, dining.m + 1.1, dining.length - 5.1, 18.115, 2.091, 0.282, steel, warm)
      railing(strip(dining, g, 3.65, dining.length - 1.45), 18.393, 2.013, near)
      if (near) {
        for (let j = 0; j < 13; j++)
          dining.box(metal, 4.01 + j * 3.136, 20.748, 1.994, 0.108, 4.709, 0.124)
        for (let j = 0; j < 10; j++) {
          const x = 5.041 + j * 4.1
          dining.box(warm, x, 19.146, 1.144, 0.551, 0.087, 0.573)
          dining.box(iron, x, 18.752, 1.144, 0.128, 0.738, 0.124)
        }
      }
    }
  } else frontage(o, edge(g, b.p, 0), 10, h, 'glass', 25)
  if (displayOnly) return
  const door = isThird ? 8.067 : 23.926
  const y = grade(f, door, ground)
  garages(f, t, 7.124, grade(f, t, ground) + 4.118, near)
  pane(f, glass, door, 5.314, y, h - 0.898, 0.256, 4, 75)
  f.plate(metal, door, y + 2.68, 0.302, 5.378, 0.131)
  for (let i = -2; i <= 2; i++) blade(f, silver, door + i * 1.323, y - 0.091, h - 0.762, 0.086, 0.334)
  canopy(f, door, 7.224, h - 0.755, 2.46, 0.421, metal, warm)
  if (!near) return
  for (const s of [-1, 1]) f.box(silver, door + 0.144 * s, y + 1.145, 0.401, 0.058, 1.134, 0.118)
  directory(f, door - (isThird ? 4.145 : 4.612), y, isThird ? 1.8288 : 1.524)
  if (!isThird) {
    f.box(0x7e2c2c, door - 6.24, y + 1.132, 0.24, 1.062, 1.807, 0.131)
    f.plate(iron, door - 6.24, y + 1.206, 0.321, 0.723, 0.564)
  }
  for (let j = -3; j <= 3; j++) {
    const pos = f.at(door + j * 0.895, h - 0.779, 1.761)
    if (light) light.box(0xffebb8, ...pos, 0.105, 0.063, 0.094)
  }
}
function curtain(
  f: Face,
  h: number,
  Y: number,
  levels: number,
  seed: number,
  near: boolean,
  third: boolean
) {
  const n = Math.max(1, Math.round(f.length / (third ? 1.51 : 1.45))),
    step = (Y - h) / levels
  pane(f, third ? 0x31485e : blue, f.m, f.length, h, Y, 0, n, seed, levels)
  for (let j = 0; j < levels; j++) {
    const t = h + step * j
    f.plate(third ? 0x263a4b : 0x263e50, f.m, t + 0.522, 0.037, f.length, 1.07)
    f.plate(steel, f.m, t + 0.146, 0.043, f.length, 0.094)
    if (near) f.plate(metal, f.m, t + step - 0.57, 0.056, f.length, 0.065)
  }
  const pitch = third ? 3 : 5
  for (let i = 0; i <= n; i++) {
    const x = (i * f.length) / n
    if (i % pitch === 0 || i === n) {
      if (near) blade(f, third ? iron : steel, x, h, Y, third ? 0.121 : 0.187, 0.196)
      else f.plate(metal, x, (h + Y) / 2, 0.086, 0.103, Y - h)
    } else if (near) f.plate(third ? steel : silver, x, (h + Y) / 2, 0.076, 0.052, Y - h)
  }
}
function podium(f: Face, h: number, Y: number, near: boolean, third: boolean) {
  const count = third ? 13 : 8,
    step = (Y - h) / count,
    n = Math.max(1, Math.round(f.length / (third ? 2.23 : 2.88)))
  pane(f, third ? 0x243140 : 0x294559, f.m, f.length, h, Y, 0, n * 2, 1, count)
  for (let j = 0; j < count; j++) {
    const t = h + j * step
    f.plate(third ? steel : metal, f.m, t + 0.453, 0.047, f.length, 0.91)
    if (near)
      for (const dy of [0.13, 0.738])
        f.plate(third ? 0x777e83 : 0x4a5863, f.m, t + dy, 0.067, f.length, 0.069)
  }
  if (f.length < 1.68) return
  for (let j = 0; j < n; j++) {
    const t = (f.length * (j + 0.5)) / n
    const odd = j % 3 === 1
    const c = third ? (odd ? 0x656c72 : 0x49545c) : 0x536774
    if (near) blade(f, c, t, h, Y, third ? 0.459 : 0.262, 0.319)
    else f.plate(c, t, (Y + h) / 2, 0.253, third ? 0.461 : 0.277, Y - h)
    if (near)
      for (let k = 1; k <= 3; k++)
        f.plate(
          steel,
          (j * f.length) / n + (((k - 1) * f.length) / n) * 0.157,
          (Y + h) / 2,
          0.196,
          0.064,
          Y - h
        )
  }
  canopy(f, f.m, f.length, h, 0.714, 0.288, metal, warm)
  canopy(f, f.m, f.length, Y - 0.451, 0.676, 0.451, steel, metal)
}
function highrise(o: Pass, q: Plan) {
  const { g, b, near, displayOnly } = o,
    isThird = b.id === thirdTower
  lobby(o, q, isThird)
  if (displayOnly) return
  for (const [i, [p, y, Y]] of q.entries()) {
    g.cap(p, Y, tar)
    if (i === 1 || (isThird && i === 2)) g.cap(p, y! - 0.007, metal)
    for (let j = 0; j < p.length; j++) {
      const f = edge(g, p, j)
      if (i === 0) {
        podium(f, isThird ? 23.65 : 24.31, Y, near, isThird)
        continue
      }
      if (isThird && i === 1) {
        pane(f, glass, f.m, f.length, y!, Y, 0, Math.ceil(f.length / 1.62), j * 31)
        const n = Math.ceil(f.length / 6.88)
        for (let k = 0; k < n; k++) blade(f, silver, ((k + 0.5) * f.length) / n, y!, Y, 0.348, 1.275)
        railing(f, y! + 0.087, 1.56, near)
        continue
      }
      if (i === (isThird ? 2 : 1)) {
        curtain(f, y!, Y, isThird ? 16 : 9, 34 + j * 29, near, isThird)
        canopy(f, f.m, f.length, Y - 0.279, 0.403, 0.279, isThird ? metal : steel, iron)
        continue
      }
      f.plate(isThird ? 0x3a4650 : steel, f.m, (y! + Y) / 2, 0, f.length, Y - y!)
      f.plate(silver, f.m, Y - 0.119, 0.022, f.length, 0.238)
      if (near) {
        const n = Math.round(f.length / 0.745)
        for (let k = 0; k < n; k++)
          f.plate(metal, ((k + 0.5) * f.length) / n, (y! + Y) / 2, 0.053, 0.16, Y - y! - 0.41)
      }
    }
  }
}
function render(o: Pass) {
  const q = lavacaMidPlates(o.b)
  switch (o.b.id) {
    case thirdTower:
    case fifthTower:
      highrise(o, q)
      break
    case thirdCorner:
      corner(o, q)
      break
    case fifthSite:
      works(o, q)
      break
    case fourthNorth:
      northRow(o, q)
      break
    case fourthSouth:
      southRow(o, q)
      break
  }
}
export function lavacaMidExterior(
  b: Building,
  g: Batch,
  ground: Grade,
  near: boolean,
  probe = 0.5,
  lighting?: Batch
) {
  const start = g.uv.length
  render({ b, g, ground, near, light: lighting, displayOnly: false })
  probeWindows(g, start, probe)
}
export function lavacaMidDisplays(b: Building, g: Batch, ground: Grade) {
  render({ b, g, ground, near: true, displayOnly: true })
}
