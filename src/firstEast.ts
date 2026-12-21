import { avenue, inAvenue } from './avenuePlan'
import {
  isFirstEast,
  oneElevenTiers,
  oneElevenId,
  lowerRear,
  summit,
  pavilionId,
  pavilion,
  pavilionRoof,
  shadeFeet,
  mist,
  lawnY,
  shade,
  courtWall,
  hotel,
  lakePool,
  lakeDeck,
  lakePoolY,
  riverWing,
  highBay,
  lakeHotelId,
  lakeLobby,
  lobbyPosts,
  garage,
  balcony,
  deckShade,
  connector,
  gardenStairs,
  stairAt,
  lawnRamp,
  firstEastGrade,
  type FirstPlate,
} from './firstEastPlan'
import { wall, type Face } from './frontage'
import type { Batch, V } from './mesh'
import { display } from './shopGlass'
import { probeWindows, windowBand } from './windowGrid'
import type { Building, Point } from './world'
type Ground = (x: number, z: number) => number
const granite = 0xaa7663,
  reveal = 0x744838,
  sand = 0xd8ab8c,
  tinted = 0x392e35,
  dark = 0x21202a,
  white = 0xf3f2e8,
  cream = 0xe7dcc7,
  shadeTint = 0x98999b,
  glass = 0x20344b,
  wood = 0xa5663a,
  warm = 0xffdb9f,
  brass = 0xd49f60,
  metal = 0x8d928e,
  pavement = 0xd8cfc2
const at = (u: number, v: number, y: number): V => {
  const [x, z] = avenue(u, v)
  return [x, y, z]
}
function side(g: Batch, q: FirstPlate, i: number) {
  const p = q[0]
  return wall(g, p[i], p[(i + 1) % p.length], 0)
}
function face(g: Batch, u: number, v: number, U: number, V: number) {
  return wall(g, avenue(u, v), avenue(U, V), 0)
}
function masonry(f: Face, c: number, y: number, Y: number, d = 0, brick = false) {
  f.plate(c, f.m, (y + Y) / 2, d, f.length, Y - y)
  const u = brick ? 1000 : 3000,
    U = u + f.length / (brick ? 0.245 : 1.32),
    pitch = brick ? 0.089 : 0.643
  f.g.uv.splice(-8, 8, u, y / pitch, U, y / pitch, U, Y / pitch, u, Y / pitch)
}
function shell(g: Batch, p: FirstPlate, c: number, roof: number, brick = false) {
  for (let i = 0; i < p[0].length; i++) masonry(side(g, p, i), c, p[1] ?? 6.6, p[2], 0, brick)
  g.cap(p[0], p[2], roof)
}
function pane(
  f: Face,
  c: number,
  t: number,
  y: number,
  d: number,
  w: number,
  h: number,
  count: number,
  phase: number
) {
  f.plate(c, t, y, d, w, h)
  windowBand(f.g, count, Math.floor(y / 3.98), phase)
}
function pier(f: Face, c: number, t: number, lo: number, hi: number, d: number, w: number, back = 0) {
  f.plate(c, t, (lo + hi) / 2, d, w, hi - lo)
  if (c === granite) {
    const u = 3000.11,
      U = u + w / 1.3,
      y = lo / 0.644,
      Y = hi / 0.644
    f.g.uv.splice(-8, 8, u, y, U, y, U, Y, u, Y)
  }
  for (const s of [-1, 1]) {
    const x = t + (s * w) / 2
    f.g.quad(f.at(x, lo, back), f.at(x, lo, d), f.at(x, hi, d), f.at(x, hi, back), c)
  }
}
function slab(f: Face, c: number, h: number, d: number, a: number, b: number, w: number) {
  f.g.quad(f.at(a, h, d), f.at(b, h, d), f.at(b, h, d + w), f.at(a, h, d + w), c)
}

function light(
  f: Face,
  lights: Batch | undefined,
  t: number,
  h: number,
  d: number,
  w: number,
  r: number,
  color = warm
) {
  if (lights) f.plate(color, t, h, d, w, r, lights)
}
function run(g: Batch, c: number, a: V, b: V, w: number, h = w) {
  const dx = b[0] - a[0],
    dz = b[2] - a[2],
    dy = b[1] - a[1]
  g.box(
    c,
    a[0] + dx / 2,
    a[1] + dy / 2,
    a[2] + dz / 2,
    Math.hypot(dx, dy, dz),
    h,
    w,
    -Math.atan2(dz, dx),
    0,
    Math.atan2(dy, Math.hypot(dx, dz))
  )
}
// Each frontage gets a real recessed opening above the lower apron.
// The separate shop pass shares its spacing with the dark inner glass.
function shops(id: string, g: Batch, near: boolean, interiors: boolean, lights?: Batch) {
  type Shop = [Face, number, number, number, number, number?]
  const list: Shop[] = []
  if (id === oneElevenId)
    list.push(
      [face(g, 31.75, 1249.58, 14.515, 1249.58), 4, 13.06, 17.67, 6, 3],
      [face(g, 12.9, 1259.66, 12.9, 1268.58), 2, 8.95, 15.55, 2],
      [face(g, 12.9, 1268.58, 47.31, 1303.69), 10, 8.95, 15.55, 2, 3]
    )
  if (id === lakeHotelId)
    list.push(
      [face(g, 38.87, 1360.5, -20.95, 1360.5), 14, 12.84, 16.73, 6, 6],
      [face(g, -20.95, 1360.5, -20.95, 1382), 5, 12.97, 16.77, 2],
      [face(g, -20.95, 1382, 8.94, 1382), 7, 12.81, 16.86, 2]
    )
  if (id === pavilionId) list.push([side(g, pavilion, 1), 5, 13.04, 16.95, 1])
  for (const [f, n, y, Y, k, door] of list) {
    const step = f.length / n,
      w = step - (id === oneElevenId ? 0.87 : 0.44)
    for (let i = 0; i < n; i++) {
      const t = step * (i + 0.5),
        head = Math.min(Y, y + 3.02)
      if (interiors) {
        if (i !== door) {
          f.plate(white, t, (y + head) / 2, 0.114, w, head - y - 0.1)
          display(g, k, w, 17 + i * 3)
        }
        continue
      }
      pane(f, glass, t, (y + Y) / 2, 0.079, w + 0.02, Y - y, 2, 870 + 3 * i)
      pier(f, id === oneElevenId ? granite : dark, t - w / 2 - 0.084, y - 0.49, Y + 0.06, 0.28, 0.17)
      if (near || i === door) {
        f.plate(dark, t, head, 0.171, w, 0.092)
        f.plate(dark, t, (y + head) / 2, 0.168, 0.083, head - y)
        f.plate(metal, t, y + 0.097, 0.14, w, 0.17)
        if (i === door) {
          f.box(dark, t, head + 0.209, 0.72, w + 0.56, 0.188, 1.68)
          for (const s of [-1, 1]) f.box(brass, t + s * 0.14, y + 1.21, 0.182, 0.058, 0.94, 0.166)
        }
      }
      light(f, lights, t, head + 0.113, 0.169, w - 0.39, 0.054)
    }
  }
}
export function firstEastDisplays(b: Building, g: Batch, _ground: Ground) {
  if (isFirstEast(b.id)) shops(b.id, g, true, true)
}

// Granite end walls step back three storeys at once. The projecting
// paired fins are indexed to each continuous diagonal window stack.
function office(g: Batch, near: boolean, lights?: Batch) {
  for (const [k, p] of oneElevenTiers.entries()) {
    const top = p[2],
      base = p[1] ?? 17.98,
      n = k ? 3 : 14,
      rise = (top - base) / n
    shell(g, p, granite, shadeTint)
    for (let i = 0; i < 6; i++) {
      const f = side(g, p, i),
        diag = i === 1 || i === 4
      const bays = diag ? 11 - k * 2 : 4,
        w = f.length / bays
      for (let j = 0; j < n; j++) {
        const y = base + rise * (j + 0.52)
        pane(f, tinted, f.m, y, 0.077, f.length - 0.32, rise * 0.572, bays * 2, 31 + i * 64 + k)
        if (near || diag) f.plate(sand, f.m, y - 0.358 * rise, 0.103, f.length - 0.09, 0.134 * rise)
        if (near) f.plate(reveal, f.m, y + 0.277 * rise, 0.109, f.length - 0.31, 0.096)
      }
      if (!k && i >= 2) {
        pane(f, tinted, f.m, 15.44, 0.083, f.length - 0.412, 4.55, bays * 2, 401 + i)
        if (i === 2) {
          for (let j = 0; j < 5; j++) {
            const t = (j + 0.5) * w * 0.8
            pier(f, granite, t, 12.1, 17.94, 0.414, 0.56)
            light(f, lights, t, 16.41, 0.456, 0.12, 1.51)
          }
        }
      }
      for (let j = 0; j <= bays; j++) {
        const t = j * w
        if (diag) {
          const y = base - 0.01
          if (near) {
            pier(f, reveal, t, y, top, 0.58, 0.74)
            f.plate(granite, t, (top + y) / 2, 0.614, 0.643, top - y)
          } else f.plate(granite, t, (top + y) / 2, 0.134, 0.733, top - y)
          if (j && near) {
            const x = t - w / 2
            f.plate(granite, x, (top + y) / 2, 0.189, 0.416, top - y)
            f.plate(sand, x + 0.164, (top + y) / 2, 0.191, 0.064, top - y)
          }
        } else {
          const x = j === 0 ? 0.196 : j === bays ? f.length - 0.196 : t
          f.plate(granite, x, (top + base) / 2, 0.122, j === 0 || j === bays ? 0.394 : 0.811, top - base)
        }
      }
      if (near || !diag) {
        f.plate(reveal, f.m, top - 0.15, 0.172, f.length, 0.145)
        f.plate(sand, f.m, top + 0.127, 0.189, f.length, 0.288)
      }
      light(f, lights, f.m, top + 0.265, 0.202, f.length, 0.081, 0x9bdcff)
    }
  }
  shell(g, summit, shadeTint, metal)
  shell(g, lowerRear, granite, metal)
  const canopy = side(g, lowerRear, 3)
  canopy.box(sand, canopy.m, 17.659, 0.32, canopy.length, 0.378, 0.79)
  for (const i of [1, 2, 3]) {
    const f = side(g, lowerRear, i),
      n = Math.ceil(f.length / 3.56)
    pane(f, glass, f.m, 15.01, 0.102, f.length - 0.32, 3.246, n * 2, 222 + 26 * i)
    for (let j = 1; j < n; j++) f.plate(sand, (j * f.length) / n, 15.27, 0.145, 0.245, 4.52)
  }
  // The court sees a second tier of tall glass. Its sill follows the
  // floor below street level, with illuminated dividing transoms.
  const f = side(g, oneElevenTiers[0], 1)
  pane(f, glass, f.m, 16.61, 0.091, f.length - 0.12, 1.889, 27, 323)
  const tail = face(g, 47.31, 1303.69, 57.95, 1314.55)
  pane(tail, tinted, tail.m, 12.25, 0.075, tail.length - 0.19, 6.61, 8, 71)
  const entry = face(g, 12.9, 1249.58, 12.9, 1259.6)
  pane(entry, glass, entry.m, 15.18, 0.095, entry.length - 0.42, 4.51, 5, 444)
  for (const w of [entry, f]) {
    w.box(granite, w.m, 17.61, 0.37, w.length, 0.484, 0.878)
    light(w, lights, w.m, 17.365, 0.785, w.length - 0.31, 0.081)
  }
}

function walkways(g: Batch, near: boolean) {
  // The terrace is flat through the food hall apron. The north and south
  // stair strips have a level surface through the intermediate landings.
  g.cap(
    [
      [8.2, 1268.1],
      [8.2, 1312.02],
      [47.7, 1312.02],
      [47.7, 1305.4],
      [12.85, 1268.1],
    ].map(([u, v]) => avenue(u, v)),
    lawnY + 0.045,
    pavement
  )
  for (const stair of gardenStairs) {
    const { a, b, u, v, width, treads } = stair,
      f = face(g, a, b, u, v),
      half = width / 2
    let end = 0
    function tread(start: number, stop: number, y: number, back: number) {
      slab(f, pavement, y, -half, start, stop, width)
      g.quad(
        f.at(stop, back, -half),
        f.at(stop, y, -half),
        f.at(stop, y, half),
        f.at(stop, back, half),
        shadeTint
      )
      if (near) slab(f, cream, y + 0.004, -half, start, start + 0.051, width)
      for (const d of [-half, half])
        g.quad(
          f.at(start, back - 0.17, d),
          f.at(stop, back - 0.17, d),
          f.at(stop, y, d),
          f.at(start, y, d),
          shadeTint
        )
    }
    for (const [a, b, k] of treads) {
      if (a > end) tread(end, a, stairAt(stair, a) + 0.113, stairAt(stair, a) - 0.12)
      const step = (b - a) / k
      for (let i = 0; i < k; i++) {
        const x = a + i * step
        tread(x, x + step, stairAt(stair, x) + 0.064, stairAt(stair, x + step) - 0.023)
      }
      end = b
    }
    for (const s of [-1, 1]) {
      const d = (half - 0.09) * s
      let prev = 0
      for (const t of treads.flatMap(([l, r]) => [l, r])) {
        const h = stairAt(stair, t)
        if (t > prev) {
          const first = stairAt(stair, prev)
          run(g, metal, f.at(prev, first + 1.144, d), f.at(t, h + 1.144, d), 0.062)
          if (near) run(g, cream, f.at(prev, first + 0.26, d), f.at(t, h + 0.26, d), 0.104, 0.139)
          if (near && t - prev > 2.81)
            f.box(metal, (t + prev) / 2, (first + h) / 2 + 0.575, d, 0.045, 1.155, 0.045)
        }
        f.box(metal, t, h + 0.558, d, 0.053, 1.201, 0.053)
        prev = t
      }
    }
  }
  // Shared miters keep the ramp continuous even at its sharp turns.
  const corners = lawnRamp.map(([u, v, h], i) => {
    const perp = (a: number, b: number) => {
      const [x, z] = lawnRamp[a],
        [X, Z] = lawnRamp[b],
        l = Math.hypot(X - x, Z - z)
      return [-(Z - z) / l, (X - x) / l]
    }
    const j = Math.max(1, i),
      k = Math.min(i + 1, lawnRamp.length - 1)
    const [x, z] = perp(j - 1, j),
      [X, Z] = perp(k - 1, k),
      r = 1.06 / (1 + x * X + z * Z)
    return (s: number, H: number) => at(u + (x + X) * r * s, v + (z + Z) * r * s, h + H)
  })
  for (let i = 1; i < corners.length; i++) {
    const a = corners[i - 1],
      b = corners[i]
    g.quad(a(-1, 0.099), a(1, 0.099), b(1, 0.099), b(-1, 0.099), pavement)
    for (const s of [-1, 1]) {
      g.quad(a(s, -0.24), b(s, -0.24), b(s, 0.099), a(s, 0.099), shadeTint)
      const x = a(0.94 * s, 1.042),
        X = b(0.94 * s, 1.042)
      run(g, metal, x, X, 0.066)
      const n = Math.ceil(Math.hypot(x[2] - X[2], x[0] - X[0]) / (near ? 2.67 : 5.17))
      for (let j = 0; j < n; j++) {
        const t = j / n
        g.box(
          metal,
          x[0] + (X[0] - x[0]) * t,
          x[1] + (X[1] - x[1]) * t - 0.49,
          x[2] + (X[2] - x[2]) * t,
          0.049,
          1,
          0.049
        )
      }
    }
  }
}
function garden(g: Batch, near: boolean, lights?: Batch) {
  walkways(g, near)
  shell(g, courtWall, 0x84878a, metal)
  const retaining = side(g, courtWall, 3)
  masonry(retaining, granite, 7.8, 12.42, 0.08)
  pane(retaining, 0x728386, retaining.m, 12.97, 0.114, retaining.length, 1.057, 25, 551)
  retaining.box(metal, retaining.m, 13.55, 0.13, retaining.length, 0.086, 0.17)
  // The shade is a folded open lattice, with ribs turning at the bend.
  const [a, b, c, d, e, f] = shade[0]
  const start = (p: Point, y: number): V => [p[0], y, p[1]]
  const P = start(a, 13.08),
    Q = start(b, 14.14),
    R = start(c, 13.39),
    S = start(d, 12.89),
    T = start(e, 12.64),
    U = start(f, 12.95)
  const mix = (a: V, b: V, t: number): V => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ]
  for (const [A, B, C, D, n] of [
    [P, U, Q, T, 46],
    [Q, T, R, S, 26],
  ] as [V, V, V, V, number][]) {
    for (const [a, b] of [
      [A, C],
      [B, D],
      [A, B],
    ])
      run(g, white, a, b, 0.177, 0.267)
    const count = near ? n : Math.floor(0.43 * n)
    for (let k = 1; k <= count; k++) {
      const t = k / count,
        r = (k - 0.57) / count
      g.quad(mix(A, C, r), mix(A, C, t), mix(B, D, t), mix(B, D, r), white)
    }
    if (near) {
      for (let j = 1; j < 8; j++) run(g, white, mix(A, B, j / 8), mix(C, D, j / 8), 0.061, 0.11)
    }
  }
  run(g, white, R, S, 0.17, 0.21)
  for (const [i, [u, v]] of shadeFeet.entries()) {
    const H = [P, Q, S, T][i],
      foot = at(u, v, lawnY - 0.151)
    const base = at(u, v, H[1] - 0.571)
    run(g, white, foot, base, 0.15)
    run(g, white, base, H, 0.135)
  }
  for (const [u, v, h] of mist) {
    const p = at(u, v, h)
    run(g, metal, at(u, v, lawnY - 0.046), p, 0.094)
    if (lights)
      lights.quad(
        [p[0] - 0.064, h - 0.15, p[2]],
        [p[0] + 0.064, h - 0.15, p[2]],
        [p[0] + 0.064, h, p[2]],
        [p[0] - 0.064, h, p[2]],
        0xedfff7
      )
  }
  // Wood seat blocks, thin planter rims, and a few movable chairs.
  const seat = face(g, 7.77, 1289.32, 7.77, 1301.19)
  seat.box(wood, seat.m, 9.073, -0.333, seat.length, 0.448, 0.695)
  if (near) {
    for (let j = 0; j < 6; j++)
      seat.box(brass, seat.m, 9.315, -0.055 - j * 0.112, seat.length, 0.041, 0.099)
    for (const [u, v] of [
      [10.22, 1276.7],
      [12.54, 1281.64],
      [18.34, 1287.02],
      [22.81, 1296.87],
      [28.56, 1301.36],
    ]) {
      const f = face(g, u, v, u + 1, v)
      f.box(white, 0, 9.592, 0, 1.172, 0.073, 0.73)
      f.box(metal, 0, 9.209, 0, 0.12, 0.768, 0.12)
      for (const s of [-1, 1]) {
        f.box(cream, s * 0.877, 9.291, 0, 0.478, 0.082, 0.46)
        f.box(cream, s * 1.089, 9.497, 0, 0.061, 0.416, 0.47)
        f.box(metal, s * 0.877, 9.066, 0, 0.083, 0.468, 0.145)
      }
    }
  }
}

// The canopy drops towards the oak, with the south screen continuing
// down the slope. The innermost edge is glazed, the outer fins are open.
function oakBar(g: Batch, ground: Ground, near: boolean, lights?: Batch) {
  const height = (v: number) => 19.36 - 0.0605 * (v - 1232)
  const p = pavilionRoof[0]
  const slope = (point: Point, dy = 0): V => [point[0], height(inAvenue(...point)[1]) + dy, point[1]]
  // Project a triangulated cap onto the same plane as the rim.
  for (const delta of [0, -0.19]) {
    const k = g.pos.length
    g.cap(p, 0, delta ? 0x543f31 : dark)
    for (let i = 0; i < p.length; i++) g.pos[k + 3 * i + 1] = slope(p[i], delta)[1]
  }
  for (let i = 0; i < p.length; i++) {
    const a = p[i],
      b = p[(i + 1) % p.length],
      f = side(g, pavilionRoof, i)
    g.quad(slope(a), slope(b), slope(b, -0.19), slope(a, -0.19), dark)
    if (i === 5 || i === 2) continue
    const n = Math.ceil(f.length / (near ? 0.44 : 0.878))
    for (let j = 0; j < n; j++) {
      const t = ((j + 0.12) * f.length) / n
      const [x, , z] = f.at(t, 0, -0.111)
      const [u, v] = inAvenue(x, z)
      if (i === 6 && v > 1238 && v < 1252) continue
      const y = firstEastGrade(u, v) ?? ground(x, z),
        Y = height(v) - 0.15
      const bottom = i === 1 || i === 4 ? y : Math.max(y + 0.26, 14.46)
      f.box(j % 4 ? wood : brass, t, (bottom + Y) / 2, -0.11, 0.102, Y - bottom, 0.27)
      if (near && i !== 1 && i !== 4) f.box(dark, t, (y + bottom) / 2, -0.18, 0.053, bottom - y, 0.073)
    }
  }
  for (let i = 0; i < pavilion[0].length; i++) {
    const f = side(g, pavilion, i),
      a = pavilion[0][i],
      b = pavilion[0][(i + 1) % pavilion[0].length]
    g.quad(f.at(0, 9.21, 0), f.at(f.length, 9.21, 0), slope(b, -0.17), slope(a, -0.17), wood)
    if (i === 1 || i === 4) {
      const top = Math.min(slope(a)[1], slope(b)[1])
      f.plate(glass, f.m, 17 + (top - 17) * 0.5, 0.048, f.length - 0.19, top - 17)
    }
  }
  const east = side(g, pavilion, 4)
  east.plate(dark, east.m, 14.85, 0.121, 9.92, 3.852)
  east.box(0x287774, east.m, 13.66, 0.337, 9.661, 1.13, 0.542)
  east.box(cream, east.m, 14.238, 0.578, 9.831, 0.105, 0.951)
  for (let i = 0; i < 3; i++) {
    east.plate(wood, east.m, 14.69 + i * 0.417, 0.221, 9.32, 0.096)
    light(east, lights, east.m, 14.741 + i * 0.417, 0.228, 9.23, 0.048)
  }
  if (near) {
    for (let i = 0; i < 9; i++) {
      const t = east.m + 1.025 * (i - 4)
      east.box(dark, t, 13.402, 1.43, 0.071, 1.021, 0.071)
      east.box(wood, t, 13.932, 1.43, 0.411, 0.072, 0.39)
    }
    for (let j = 0; j < 38; j++) east.plate(brass, east.m - 4.61 + 0.249 * j, 13.643, 0.616, 0.032, 0.985)
  }
  // The tree passes through a cut-out in the wood deck.
  const clear: Point[] = [
    [1.1, 1241.3],
    [4.7, 1241.3],
    [4.7, 1244.9],
    [1.1, 1244.9],
  ]
  const deck: Point[] = [
    [-7, 1238.7],
    [-3.1, 1246.1],
    [8.7, 1246.1],
    [8.7, 1238.7],
  ]
  g.cap(
    deck.map((q) => avenue(...q)),
    13.115,
    wood,
    [clear.map((q) => avenue(...q))]
  )
  const edge = face(g, -3.1, 1246.1, 8.7, 1246.1)
  edge.plate(wood, edge.m, 12.89, 0.01, edge.length, 0.45)
  if (near) {
    for (const t of [1.2, 4.43, 7.66, 10.89]) edge.box(wood, t, 13.327, -0.449, 2.204, 0.47, 0.67)
    for (const offset of [0, 3]) {
      for (let j = 0; j < 9; j++) {
        const t = 0.657 + 1.26 * j
        const h = 16.25 + 0.061 * (j - 4) ** 2
        if (j)
          run(
            g,
            dark,
            edge.at(t - 1.26, 16.25 + 0.061 * (j - 5) ** 2, -offset),
            edge.at(t, h, -offset),
            0.028
          )
        g.oval(warm, ...edge.at(t, h - 0.073, -offset), 0.292, 0.322, 0.292, 0, 0, 0, true)
        light(edge, lights, t, h - 0.073, -offset + 0.122, 0.122, 0.134)
      }
      for (const t of [0.657, 10.737]) edge.box(dark, t, 15.121, -offset, 0.075, 4.32, 0.075)
    }
  }
}

function pool(g: Batch, near: boolean, lights?: Batch) {
  const deck = 12.89
  g.cap(lakeDeck, deck, pavement, [lakePool])
  g.cap(lakePool, lakePoolY, 0x308a91)
  for (let i = 0; i < 5; i++) {
    const rim = wall(g, lakePool[i], lakePool[(i + 1) % 5], 0)
    rim.box(cream, rim.m, 12.856, 0.069, rim.length, 0.136, 0.182)
    const f = wall(g, lakeDeck[i], lakeDeck[(i + 1) % 5], 0)
    if (i === 4 || i === 3) continue
    f.plate(cream, f.m, 11.86, 0.002, f.length, 2.061)
    f.box(white, f.m, 13.929, 0, f.length, 0.068, 0.085)
    const n = Math.ceil(f.length / 2.18)
    for (let j = 0; j < n; j++) f.plate(metal, (j * f.length) / n, 13.4, 0.03, 0.065, 1.057)
    if (near) for (let j = 0; j < 4; j++) f.plate(metal, f.m, 13.08 + 0.221 * j, 0.017, f.length, 0.029)
    light(f, lights, f.m, 12.635, 0.041, f.length, 0.049)
  }
  const east = face(g, 6.91, 1385.13, 6.91, 1397.62)
  east.box(wood, east.m, 14.15, -0.075, east.length, 2.548, 0.179)
  if (near)
    for (let j = 0; j < 57; j++)
      east.plate(j % 3 ? 0xca844a : brass, ((j + 0.5) * east.length) / 57, 14.15, 0.034, 0.174, 2.538)
  if (!near) return
  for (const v of [1389.3, 1393.7]) {
    const p = at(-16.98, v, 15.477)
    g.cyl(metal, ...at(-16.98, v, 14.28), 0.048, 2.726, 0, 0, 6)
    const rim = (a: number): V => [p[0] + 1.693 * Math.sin(a), p[1] - 0.382, p[2] + 1.693 * Math.cos(a)]
    for (let j = 0; j < 12; j++) {
      const A = rim((j * Math.PI) / 6),
        B = rim(((j + 1) * Math.PI) / 6)
      const k = g.pos.length / 3,
        c = j % 2 ? 0xb98c79 : cream
      for (const q of [A, B, p]) g.vertex(...q, c)
      g.idx.push(k, k + 1, k + 2)
    }
    for (const d of [-0.787, 0.787]) {
      g.box(wood, ...at(-16.84, v + d, 13.05), 2.04, 0.26, 0.918, -0.306)
      g.box(cream, ...at(-16.84, v + d, 13.222), 2.011, 0.169, 0.886, -0.306)
      g.box(cream, ...at(-17.673, v + d, 13.449), 0.641, 0.168, 0.896, -0.306, 0, -0.573)
    }
  }
}

// Rows of white cast openings with curved upper corners. Horizontal
// glass strips carry the reflection coordinates continuously across piers.
function hotelWindows(f: Face, count: number, near: boolean, start = 0, finish = f.length, lowest = 0) {
  const w = (finish - start) / count,
    pitch = 2.76
  for (let j = lowest; j < 11; j++) {
    const y = 16.78 + (j + 0.5) * pitch
    pane(
      f,
      glass,
      (start + finish) / 2,
      y,
      0.057,
      finish - start,
      2.381,
      count * 2,
      331 + Math.round(f.length)
    )
    if (!near) continue
    const H = y + 1.21
    for (let i = 0; i < count; i++) {
      for (const s of [-1, 1]) {
        const x = start + (i + 0.5) * w + s * (w / 2 - 0.167),
          r = 0.557
        f.g.quad(
          f.at(x, H, 0.128),
          f.at(x - s * r, H, 0.128),
          f.at(x - 0.155 * s, H - 0.154, 0.128),
          f.at(x, H - r, 0.128),
          white
        )
      }
    }
  }
  for (let i = 0; i <= count; i++) {
    const t = start + i * w,
      a = 16.53 + lowest * pitch
    if (near) pier(f, white, t, a, 47.46, 0.137, 0.365, 0.044)
    else f.plate(white, t, (a + 47.46) / 2, 0.104, 0.365, 47.46 - a)
  }
}
function narrow(f: Face, t: number, low = 0) {
  for (let j = low; j < 11; j++)
    pane(f, glass, t, 18.18 + 2.76 * j, 0.084, 1.922, 1.844, 1, 182 + Math.ceil(t))
}
function parking(g: Batch, p: FirstPlate, edges: number[], start: number, near: boolean, lights?: Batch) {
  for (const i of edges) {
    const f = side(g, p, i),
      pitch = 2.707
    const n = Math.ceil(f.length / 7.9)
    for (let y = p[2] - 0.423; y > start + pitch * 0.935; y -= pitch) {
      f.plate(0x28292a, f.m, y - pitch * 0.5, 0.07, f.length, pitch - 0.54)
      f.plate(white, f.m, y, 0.108, f.length, 0.571)
      if (near) f.plate(0x707273, f.m, y - 0.391, 0.151, f.length, 0.166)
      light(f, lights, f.m, y - 0.73, 0.092, 0.951, 0.066)
    }
    for (let j = 0; j < n; j++) {
      const t = ((j + 0.06) * f.length) / n
      f.plate(cream, t, (start + p[2]) / 2, 0.149, 0.387, p[2] - start)
    }
  }
}
function lake(g: Batch, near: boolean, lights?: Batch) {
  shell(g, hotel, white, metal)
  shell(g, riverWing, white, metal)
  shell(g, highBay, 0xd6d4c9, 0xb6b6b1)
  const n = side(g, hotel, 3),
    s = side(g, hotel, 1)
  hotelWindows(n, 15, near, 45.31, 97.68)
  narrow(n, 100.44)
  narrow(n, 42.69)
  narrow(n, 32.17, 3)
  hotelWindows(n, 7, near, 3.8, 29.78, 3)
  narrow(n, 1.85, 3)
  pane(n, glass, 37.47, 35.614, 0.12, 4.242, 18.113, 2, 441)
  for (const t of [35.16, 39.81]) pier(n, white, t, 16.94, 47.42, 0.601, 0.414)
  n.box(white, 37.5, 46.52, 0.871, 5.616, 0.422, 2.695)
  hotelWindows(s, 15, near, 4.98, 57.36)
  narrow(s, 2.46)
  narrow(s, 59.41, 2)
  hotelWindows(s, 2, near, 69.58, 77.69, 4)
  const long = face(g, 82.24, 1407.04, 82.24, 1360.5)
  hotelWindows(long, 11, near, 3.84, long.length - 3.84)
  narrow(long, 1.89)
  narrow(long, long.length - 1.89)
  hotelWindows(side(g, riverWing, 0), 6, near, 0.879, 24.22, 4)
  const end = side(g, riverWing, 1)
  hotelWindows(end, 5, near, 3.59, end.length - 2.92, 3)
  for (const f of [n, s, side(g, hotel, 0), long, end, side(g, riverWing, 0)]) {
    f.box(cream, f.m, 47.558, 0.149, f.length + 0.318, 0.428, 0.89)
    f.box(white, f.m, 47.95, 0.382, f.length + 0.34, 0.235, 0.854)
    light(f, lights, f.m, 47.811, 0.642, f.length, 0.063)
  }
  // A broad colour field on the west end preserves the mural's scale
  // while using original forms, without reproducing the protected art.
  // The scan picks up the outer eave and lower projecting slab
  // west of the room wall. Keep the path below the slab open.
  const west = side(g, hotel, 0)
  west.box(white, west.m, 48.036, 0.494, west.length, 0.404, 1.146)
  west.box(cream, west.m, 16.058, 0.621, west.length, 0.324, 1.405)
  west.plate(0x225358, west.m, 32.145, 0.13, west.length - 0.047, 29.414)
  const colours = [0x70b8a6, 0xdfc387, 0xc67d58, 0xa74840, 0xedb447, 0xebd8ab]
  const subdivisions = near ? 27 : 11
  for (let j = 0; j < subdivisions; j++) {
    const x = (west.length * j) / subdivisions,
      X = (west.length * (j + 1)) / subdivisions
    const rise = (i: number, t: number) =>
      20.7 + i * 3.42 + 1.073 * Math.sin(t * 0.419 - i * 0.2) + 1.198 * Math.cos(t * 0.202 + i * 0.561)
    for (let i = 0; i < 6; i++)
      g.quad(
        west.at(x, rise(i, x), 0.183),
        west.at(X, rise(i, X), 0.183),
        west.at(X, rise(i + 1, X), 0.183),
        west.at(x, rise(i + 1, x), 0.183),
        colours[i]
      )
  }
  // Street service opening and low concrete projecting counter.
  west.box(cream, 14.28, 15.866, 0.786, 6.21, 0.26, 1.969)
  west.box(wood, 14.28, 14.049, 0.376, 5.21, 0.142, 0.947)
  light(west, lights, 14.28, 15.695, 1.426, 4.7, 0.083)
  // Garage and covered arrival court.
  shell(g, garage, cream, metal)
  shell(g, connector, white, metal)
  parking(
    g,
    garage,
    [0, ...Array.from({ length: garage[0].length - 2 }, (_, i) => i + 2)],
    12,
    near,
    lights
  )
  parking(g, connector, [0, 1], 8, near, lights)
  const entrance = side(g, lakeLobby, 3)
  for (const post of lobbyPosts) shell(g, post, cream, shadeTint)
  entrance.box(cream, entrance.m, 17.832, -4.9, entrance.length, 0.356, 9.821)
  for (const t of [1.28, 7.07, 12.95, 18.86]) {
    entrance.box(white, t, 17.688, -4.853, 0.674, 1.073, 11.401)
  }
  for (const d of [-2.013, -5.109, -8.468]) {
    entrance.box(cream, entrance.m, 17.392, d, entrance.length + 0.99, 0.419, 0.416)
    for (let j = 0; j < 3; j++) {
      const t = 4.2 + 5.78 * j
      entrance.box(dark, t, 17.119, d, 0.361, 0.17, 0.373)
      if (lights) lights.box(warm, ...entrance.at(t, 17.021, d), 0.311, 0.058, 0.281)
    }
  }
}
function roofDeck(g: Batch, near: boolean, lights?: Batch) {
  shell(g, balcony, cream, 0xb79273)
  parking(g, balcony, [0, 1, 2, 3], 8, near, lights)
  for (let i = 0; i < 4; i++) {
    const f = side(g, balcony, i)
    f.box(white, f.m, 22.626, 0, f.length, 0.363, 0.534)
    const n = Math.ceil(f.length / 2.34)
    for (let j = 0; j < n; j++) f.plate(white, ((j + 0.1) * f.length) / n, 23.297, 0.047, 0.078, 1.151)
    f.box(cream, f.m, 23.855, 0, f.length, 0.072, 0.128)
    if (near) for (let k = 1; k < 6; k++) f.plate(metal, f.m, 22.792 + k * 0.173, 0.023, f.length, 0.024)
    light(f, lights, f.m, 22.398, 0.168, f.length, 0.088)
  }
  shell(g, deckShade, cream, white)
  g.cap(deckShade[0], deckShade[1]!, 0xce867e)
  for (let i = 0; i < 3; i++) {
    const f = side(g, deckShade, i),
      n = Math.ceil(f.length / 6.98)
    for (let j = 0; j <= n; j++)
      f.box(white, ((j + 0.02) * f.length) / n, 24.362, -0.15, 0.164, 3.245, 0.182)
    light(f, lights, f.m, 25.776, 0.098, f.length, 0.144, 0xffb189)
    if (near)
      for (let j = 0.185; j < f.length; j += 0.372)
        f.plate(
          j % 1 > 0.5 ? 0xc8685b : 0xe09a90,
          j,
          25.79,
          0.04,
          0.36,
          0.472 + 0.386 * Math.sin(0.76 * j)
        )
  }
  if (near)
    for (let j = 0; j < 5; j++) {
      const f = side(g, deckShade, 1),
        x = ((j + 0.5) * f.length) / 5
      f.box(0xdabca9, x, 23.101, -1.062, 3.386, 0.596, 0.246)
      f.box(cream, x, 22.96, -0.503, 3.386, 0.368, 1.101)
    }
}

export function firstEastExterior(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  lighting?: Batch
) {
  if (!isFirstEast(b.id)) return
  const start = g.uv.length
  if (b.id === oneElevenId) {
    office(g, near, lighting)
    garden(g, near, lighting)
  } else if (b.id === pavilionId) oakBar(g, ground, near, lighting)
  else if (b.id === lakeHotelId) {
    lake(g, near, lighting)
    pool(g, near, lighting)
  } else roofDeck(g, near, lighting)
  shops(b.id, g, near, false, lighting)
  probeWindows(g, start, probe)
}
