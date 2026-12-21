import type { Building } from './world'
import type { Batch } from './mesh'
import { avenue as a, inAvenue } from './avenuePlan'
import { radial, type Face } from './frontage'
import { probeWindows } from './windowGrid'
import { bankers, thompson, ninthGarage, deckY, lobby, lavacaTenthPlates } from './lavacaTenthPlan'
import {
  at,
  face,
  pier,
  shelf,
  windows,
  stone,
  shop,
  curtain,
  mechanical,
  level,
  cream,
  pearl,
  silver,
  steel,
  slate,
  iron,
  glass,
  sand,
  type Pass,
  type Plates,
  type Ground,
} from './lavacaDetails'

function paving(o: Pass, u: number, v: number, U: number, V: number, c: number, dy = 0.079) {
  const n = Math.ceil((U - u) / (o.near ? 2.25 : 4.96)),
    m = Math.ceil((V - v) / (o.near ? 2.34 : 4.8))
  function p(i: number, j: number) {
    const x = u + ((U - u) * i) / n,
      z = v + ((V - v) * j) / m
    return at(x, z, o.ground(...a(x, z)) + dy)
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) o.g.quad(p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), c)
}
function bays(f: Face, n: number, near: boolean, offset = 0) {
  const h = lobby,
    H = 66.52,
    m = H - h,
    step = (f.length - offset) / n
  const end = (f.length + offset) / 2
  windows(f, 0x416177, end, f.length - offset, h, H, 0.006, n * 2, 7, n)
  f.plate(0x525c62, end, h + 4.8, 0.042, f.length - offset, 9.6)
  for (let i = 0; i <= n; i++) {
    const x = offset + i * step
    if (near) pier(f, pearl, x, 0.852, h, H, 0.41)
    else f.plate(pearl, x, h + m / 2, 0.365, 0.852, m)
    if (i < n) f.plate(0xc8c5ba, x + step / 2, h + m / 2, 0.316, 0.761, m)
  }
  for (const y of [
    h + 0.28,
    h + 1.97,
    h + 4.89,
    h + 7.84,
    h + 10.94,
    h + 14.67,
    h + 18.52,
    h + 22.38,
    H - 0.22,
  ]) {
    f.plate(cream, end, y, 0.419, f.length - offset, 0.436)
    if (near) f.plate(0x968e7c, end, y - 0.234, 0.377, f.length - offset, 0.069)
  }
  if (near) {
    for (let i = 0; i < n * 2; i++)
      for (let j = 0; j < 6; j++)
        f.plate(
          0x39414a,
          offset + ((i + 0.5) * step) / 2,
          h + 1.3 + j * 1.54,
          0.084,
          step / 2 - 0.53,
          0.097
        )
  }
}
function offices(o: Pass, q: Plates) {
  const { g, near } = o,
    [[p], [upper, , Y], [hall, , H], core, ...posts] = q
  const lobbyWall = face(g, p, 7)
  shop(o, lobbyWall, lobbyWall.m, lobbyWall.length, 40.21, 7, 0)
  const west = face(g, p, 2)
  shop(o, west, 13.24, 25.62, 40.21, 5, 6)
  if (o.displayOnly) return
  for (let j = 0; j < p.length; j++) {
    const f = face(g, p, j)
    stone(f, j === 7 ? glass : pearl, 29.7, j < 2 ? 35.61 : lobby)
    if (j === 0 || j === 1) curtain(f, 35.61, lobby, 1, near, 0x3b5e60, steel, 19)
  }
  g.cap(upper, lobby, 0xaba899)
  g.cap(upper, Y, 0x9d978b)
  g.cap(hall, H, slate)
  for (let j = 0; j < upper.length; j++) {
    const f = face(g, upper, j)
    if (j < 2) curtain(f, lobby, Y, 7, near, 0x376065, 0x6a7474, j)
    else if (j === 4) {
      curtain(f, lobby, Y, 7, near, glass, steel, 11)
      for (let i = 0; i < 7; i++) shelf(f, silver, f.m, f.length, lobby + 3.68 * i, 0.259, 0.381)
    } else {
      const side = j === 5
      bays(f, j === 2 ? 6 : side ? 9 : 11, near, side ? 7.71 : 0)
      if (side) {
        f.plate(steel, 3.86, 53.44, 0.011, 7.73, 26.16)
        for (let i = 0; i < 7; i++) shelf(f, pearl, 3.86, 7.73, lobby + 3.68 * i, 0.311, 0.424)
        pier(f, pearl, 1.18, 2.35, lobby, H, 0.434)
      }
    }
  }
  for (let j = 0; j < hall.length; j++) {
    const f = face(g, hall, j)
    if (j === 0) curtain(f, Y, H, 1, near, glass, steel, 3)
    else stone(f, pearl, Y, H)
  }
  mechanical(o, core, pearl)
  paving(o, -255.96, 359.49, -214.28, 364.28, 0xc6c0b2, 0.13)
  for (const [r] of posts) {
    for (let j = 0; j < 4; j++) stone(face(g, r, j), pearl, 31.88, lobby)
    if (near) {
      const f = face(g, r, 3),
        h = level(f, f.m, o.ground)
      f.box(iron, f.m, h + 0.157, 0.175, 1.86, 0.383, 0.481)
      f.box(0x536841, f.m, h + 0.42, 0.181, 1.74, 0.245, 0.414)
      for (const d of [-2.97, -1.019]) f.box(iron, f.m - 1.84, lobby - 0.106, d, 0.136, 0.213, 0.127)
    }
  }
  const [u, v] = inAvenue(...p[6])
  if (near)
    for (let i = 0; i < 8; i++) {
      const z = v + 0.22 + i * 0.499
      g.box(pearl, ...at(u - 1.31, z, lobby - 0.131), 0.24, 0.261, 0.261, -0.306)
    }
  paving(o, -205.86, 359.54, -197.6, 398.95, 0x666567)
  paving(o, -197.6, 393.45, -179.79, 399.6, 0x666567)
}
const granite = 0x786366
function sash(f: Face, x: number, w: number, y: number, H: number, n: number, near: boolean) {
  const h = (H - y) / n
  for (let i = 0; i < n; i++) {
    const t = y + i * h + 0.53
    windows(f, glass, x, w, t, t + h - 1.01, 0.064, 2, 1, i)
    f.plate(silver, x, t + (h - 1.01) / 2, 0.113, 0.069, h - 1.01)
    if (near) {
      f.plate(silver, x, t + h - 1.51, 0.127, w, 0.063)
      f.plate(cream, x, t - 0.076, 0.132, w + 0.22, 0.152)
    }
  }
}
function newsroom(o: Pass, q: Plates) {
  const { g, near } = o,
    [[main, , H], [dock, , D], [curve, , K], [pent, , P]] = q
  const east = face(g, main, 5),
    north = face(g, main, 9)
  shop(o, north, north.m, north.length, 37.11, 4, 13)
  if (o.displayOnly) return
  const base = 37.23,
    Y = 68.21
  g.cap(main, H, slate)
  g.cap(dock, D, steel)
  g.cap(curve, K, pearl)
  g.cap(pent, P, slate)
  for (let j = 0; j < main.length; j++) {
    const f = face(g, main, j)
    stone(f, granite, 28.76, base)
    stone(f, pearl, base, 40.56)
    stone(f, 0xd9c398, 40.56, H, true)
    shelf(f, cream, f.m, f.length, 40.352, 0.208, 0.16)
    shelf(f, cream, f.m, f.length, Y - 0.331, 0.632, 0.192)
    if (j === 10 || j === 4) {
      const n = j === 4 ? 3 : 6
      for (let i = 0; i < n; i++)
        sash(f, ((i + 0.5) * f.length) / n, j === 4 ? 2.531 : 2.01, base, Y, 9, near)
    }
    if (j > 5 && j < 9) sash(f, f.m, f.length - 0.169, base, Y, 9, near)
  }
  for (let j = 0; j < pent.length; j++) {
    const f = face(g, pent, j)
    stone(f, 0xd9c398, H, P, true)
    if (f.length > 5)
      for (let i = 0; i < 4; i++) sash(f, ((i + 0.5) * f.length) / 4, 1.632, H, P, 1, near)
  }
  for (let i = 0; i < 6; i++) sash(east, 2.18 + i * 4.097, 2.46, base, Y, 9, near)
  for (let i = 0; i < 4; i++) sash(north, 4.83 + i * 2.529, 1.61, base, Y, 9, near)
  pier(north, cream, 2.077, 2.76, base, Y, 0.145)
  pier(east, cream, east.length - 1.404, 2.68, base, Y, 0.161)
  for (let i = 0; i < 9; i++) {
    const y = base + ((Y - base) * (i + 0.5)) / 9
    radial(north, steel, 2.08, y, 0.185, 0.583, 0.583)
    radial(north, glass, 2.08, y, 0.218, 0.486, 0.486)
    if (near) {
      const x = east.length - 1.41
      for (const d of [-1, 1]) {
        east.plate(sand, x + d * 0.383, y, 0.186, 0.123, 1.52)
        east.plate(sand, x + d * 0.141, y + d * 0.71, 0.194, 0.551, 0.103)
        east.plate(sand, x - d * 0.08, y + d * 0.553, 0.191, 0.106, 0.372)
      }
    }
  }
  for (let j = 0; j < 3; j++) {
    const t = 5.83 + j * 4.34,
      y = level(east, t, o.ground) + 0.66
    windows(east, glass, t, 3.49, y, 36.512, 0.091, 3, 1, j)
    for (let i = 1; i < 3; i++) {
      east.plate(silver, t, y + ((36.51 - y) * i) / 3, 0.15, 3.52, 0.093)
      east.plate(silver, t - 1.75 + 1.167 * i, (y + 36.51) / 2, 0.14, 0.083, 36.51 - y)
    }
  }
  const t = 21.85,
    y = level(east, t, o.ground)
  windows(east, glass, t, 5.19, y - 0.316, 36.411, 0.074, 4)
  shelf(east, pearl, t, 6.414, 36.405, 0.775, 0.693)
  pier(east, granite, t - 2.19, 0.449, y - 0.811, 36.405, 0.626)
  if (near) {
    for (const i of [-1, 1]) east.box(silver, t + i * 0.188, y + 1.24, 0.157, 0.055, 0.83, 0.086)
    const x = east.length - 1.406
    east.box(granite, x, y + 0.296, 0.381, 2.51, 0.719, 0.771)
    east.box(0x455939, x, y + 0.77, 0.371, 2.392, 0.291, 0.685)
    for (let j = 0; j < 11; j++)
      east.plate(0x644e4a, x, y + 1.261 + j * 0.127, 0.052, j === 10 ? 1.416 : 2.149, 0.036)
  }
  for (let j = 0; j < 3; j++) stone(face(g, dock, j), sand, 28.72, D)
  // Three windows wrap around the curved two-storey extension.
  for (let j = 0; j < curve.length - 1; j++) {
    const f = face(g, curve, j)
    stone(f, granite, 28.71, 33.47)
    stone(f, cream, 33.47, K)
    if (j === 1 || j === 3 || j === 5) {
      windows(f, glass, f.m, f.length - 0.156, 32.91, 41.53, 0.064, 2, 3, j)
      for (let i = 1; i < 6; i++) f.plate(silver, f.m, 32.91 + i * 1.437, 0.119, f.length, 0.065)
      f.plate(silver, f.m, 37.22, 0.134, 0.072, 8.62)
    }
    shelf(f, pearl, f.m, f.length, K - 0.38, 0.38, 0.112)
  }
  for (const p of q.slice(4)) mechanical(o, p, 0xcdb892)
}
function deck(o: Pass, q: Plates) {
  if (o.displayOnly) return
  const { g, near } = o
  const ramp = (x: number, v: number, north: boolean, d = 0) => at(x, v, deckY(x, north) + d)
  // Both slopes share a single measured break line. Interpolating
  // separately from two skewed outer corners left an open hairline.
  const [left, low] = inAvenue(...q[0][0][1])
  const [right, high] = inAvenue(...q[0][0][2])
  const joint = (u: number) => low + (u-left)*(high-low)/(right-left)
  for (const north of [true, false]) {
    const p = q[north ? 0 : 1][0]
    const [U, V] = inAvenue(...p[0]),
      [E, Z] = inAvenue(...p[2])
    const [, SW] = inAvenue(...p[1]),
      [, NE] = inAvenue(...p[3])
    const v = (u: number, s: boolean) => s === north ? joint(u) : (s ? SW : V) + ((u - U) / (E - U)) * (s ? Z - SW : NE - V)
    const west = face(g, p, 0),
      east = face(g, p, 2),
      front = face(g, p, north ? 3 : 1)
    for (const [f, x] of [
      [west, U],
      [east, E],
    ] as const) {
      const Y = deckY(x, north)
      f.plate(0x23272b, f.m, (Y + 30.58) / 2, 0, f.length, Y - 28.58)
      for (let j = 0; j < 7; j++) {
        const y = Y - 3.025 * j
        f.plate(pearl, f.m, y + 0.231, 0.133, f.length, 1.472)
        if (near) f.plate(steel, f.m, y - 0.53, 0.117, f.length, 0.093)
      }
      if (!north && f === west)
        for (let k = 0; k < 3; k++) pier(f, pearl, 0.32 + k * 9.4, 0.58, 32.61, Y + 0.968, 0.192)
    }
    const cap = [U, -255.18, -228.57, E]
    const x = (u: number) => (front.length * (north ? E - u : u - U)) / (E - U)
    for (let i = 0; i < 3; i++) {
      const l = cap[i],
        r = cap[i + 1],
        a = deckY(l, north),
        b = deckY(r, north)
      g.quad(
        ramp(l, v(l, false), north),
        ramp(l, v(l, true), north),
        ramp(r, v(r, true), north),
        ramp(r, v(r, false), north),
        slate
      )
      if (north && i === 2)
        g.quad(
          ramp(l, v(l, true), true),
          ramp(l, v(l, true), false),
          ramp(r, v(r, true), false),
          ramp(r, v(r, true), true),
          pearl
        )
      if (north && i === 1) {
        const k = g.pos.length / 3
        for (const point of [
          ramp(l, v(l, true), true),
          ramp(r, v(r, true), false),
          ramp(r, v(r, true), true),
        ])
          g.vertex(...point, pearl)
        g.idx.push(k, k + 1, k + 2)
      }
      const ribbon = (y: number, Y: number, d: number, c: number) =>
        g.quad(
          front.at(x(l), a + y, d),
          front.at(x(r), b + y, d),
          front.at(x(r), b + Y, d),
          front.at(x(l), a + Y, d),
          c
        )
      ribbon(-24, 0.95, 0, 0x1e242a)
      for (let j = 0; j < 7; j++) {
        const y = -3.025 * j
        ribbon(y - 0.51, y + 0.96, 0.126, pearl)
        if (near) {
          ribbon(y + 0.884, y + 0.976, 0.146, cream)
          ribbon(y - 0.657, y - 0.51, 0.111, steel)
        }
      }
    }
    for (let i = 0; i < 6; i++)
      pier(
        front,
        pearl,
        0.31 + (i * (front.length - 0.62)) / 5,
        0.504,
        29.71,
        deckY(U + ((E - U) * (north ? 5 - i : i)) / 5, north) + 0.934,
        0.197
      )
  }
  for (const [p, , H] of q.slice(2)) {
    g.cap(p, H, slate)
    for (let j = 0; j < 4; j++) {
      const f = face(g, p, j)
      stone(f, pearl, 51.96, H)
      if (j === 1 && H > 59) {
        const h = level(f, f.m, o.ground)
        pier(f, pearl, f.m, f.length, h - 1.181, H, 0.761)
        windows(f, glass, f.m, 2.76, h, H - 0.76, 0.782, 3, 8, 5)
      }
    }
  }
  const f = face(g, o.b.p, 1)
  const y = level(f, 37, o.ground)
  f.plate(0x191d20, 37, y + 1.3, 0.351, 5.295, 3.632)
  shelf(f, pearl, 37, 5.832, y + 2.86, 0.508, 0.531)
  for (const i of [-1, 1]) pier(f, pearl, 37 + i * 2.613, 0.364, y - 0.532, y + 2.9, 0.424)
  if (near) f.plate(0xdcb454, 37, y + 2.749, 0.587, 4.6, 0.136)
  paving(o, -222.39, 404.3, -179.98, 443.98, 0x5d6061)
  if (near)
    for (const u of [-221.96, -207.68, -200.38, -185.35])
      for (let i = 0; i <= 11; i++)
        paving(o, u, 407.34 + i * 2.771, u + 4.88, 407.43 + i * 2.771, 0xbcb8ac, 0.111)
}
function render(o: Pass) {
  const q = lavacaTenthPlates(o.b)
  switch (o.b.id) {
    case bankers:
      offices(o, q)
      break
    case thompson:
      newsroom(o, q)
      break
    case ninthGarage:
      deck(o, q)
      break
  }
}
export function lavacaTenthExterior(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  lighting?: Batch
) {
  const first = g.uv.length
  render({ b, g, ground, near, light: lighting })
  probeWindows(g, first, probe)
}
export function lavacaTenthDisplays(b: Building, g: Batch, ground: Ground) {
  render({ b, g, ground, near: true, displayOnly: true })
}
