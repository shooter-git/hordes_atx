import type { Building, Point } from './world'
import type { Batch } from './mesh'
import { avenue as a } from './avenuePlan'
import { wall } from './frontage'
import { probeWindows } from './windowGrid'
import {
  hall,
  block21,
  guadalupeEastPlates,
  civicWalk,
  terrace,
  stage,
  plaza,
  theaterY,
  theaterSteps,
  stairNorth,
  stairSouth,
  houseY,
} from './guadalupeEastPlan'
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
  opening,
  cream,
  pearl,
  silver,
  steel,
  slate,
  iron,
  glass,
  sand,
  type Ground,
  type Pass,
  type Plates,
} from './lavacaDetails'
function paving(o: Pass, u: number, v: number, U: number, V: number, c: number, dy = 0.079) {
  const n = Math.ceil((U - u) / (o.near ? 2.25 : 4.96)),
    m = Math.ceil((V - v) / (o.near ? 2.34 : 4.8))
  function p(i: number, j: number) {
    const x = u + ((U - u) * i) / n,
      z = v + ((V - v) * j) / m
    const pt = a(x, z)
    // Gameplay includes the raised lobby, stairs and stage. Lay the paving
    // underneath them at the surrounding grade, including on coarse tiles.
    if (!Number.isFinite(civicWalk(...pt, NaN))) return at(x, z, o.ground(...pt) + dy)
    if (o.b.id === block21) return at(x, z, o.ground(...a(z >= stairNorth ? -303.1 : -305.4, z)) + dy)
    const left = z < 1278.03 ? -344.6 : -328.68,
      right = -319.8
    const y = o.ground(...a(left, z)),
      Y = o.ground(...a(right, z))
    return at(x, z, y + ((Y - y) * (x - left)) / (right - left) + dy)
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) o.g.quad(p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), c)
}

function tower(o: Pass, q: Plates) {
  const { g, near } = o,
    [p, , Y] = q[4]
  g.cap(p, Y, slate)
  for (const j of [0, 1, 2, 3]) {
    const f = face(g, p, j),
      wide = j % 2 === 1,
      n = wide ? 23 : 9
    curtain(f, 31.64, 69.51, 10, near, 0x546e8b, 0x6a767e, 31, n === 23 ? 1.72 : 1.41)
    shelf(f, iron, f.m, f.length, 69.51, 0.98, 0.469)
    windows(f, 0x38536b, f.m, f.length, 70.49, Y, 0, n, 20, 7 + j)
    if (!wide) {
      for (let i = 0; i < 20; i++) shelf(f, pearl, f.m, 8.51, 70.49 + i * 4.09, 0.25, 1.52, steel)
      for (const s of [-1, 1]) pier(f, 0x77828b, f.m + s * 7.876, 7.62, 70.49, Y, 0.306)
      continue
    }
    const w = f.length / 4
    for (let k = 0; k <= 4; k++) {
      const x = Math.min(f.length - 1.591, Math.max(1.591, k * w))
      pier(f, pearl, x, 3.18, 70.49, Y, 0.861)
      windows(f, 0x88989f, x, 1.985, 70.92, Y - 0.84, 0.899, 1, 20, k)
    }
    for (let k = 0; k < 20; k++) {
      const y = 70.49 + (k * (Y - 70.49)) / 20
      for (let i = 0; i < 4; i++) {
        const t = w * (i + 0.5),
          l = w - (i === 0 || i === 3 ? 5.06 : 3.38),
          x = t + (i === 0 ? 0.84 : i === 3 ? -0.84 : 0)
        if (near) shelf(f, 0xb7bec1, x, l, y, 0.269, 0.912, steel)
        else f.plate(pearl, x, y + 0.131, 0.823, l, 0.266)
        if (near) {
          f.plate(0x5d7681, x, y + 0.721, 0.897, l, 0.916)
          f.plate(silver, x, y + 1.187, 0.948, l, 0.045)
          for (let j = 1; j < 4; j++) f.plate(steel, x + l * (j / 4 - 0.5), y + 0.731, 0.928, 0.05, 0.89)
        }
      }
    }
  }
  for (const k of [5, 6, 7, 8]) mechanical(o, q[k], k === 8 ? steel : pearl)
}
function seats(o: Pass, p: Point[], j: number, y: number, Y: number) {
  const f = face(o.g, p, j)
  stone(f, 0x887e75, y, Y)
  if (f.length < 5) return
  for (const h of [21.61, 29.13]) {
    if (h < y) continue
    windows(f, glass, f.m, f.length - 0.51, h, h + 2.562, 0.084, Math.ceil(f.length / 1.647))
    shelf(f, steel, f.m, f.length, h - 0.18, 0.167, 0.311)
  }
  if (!o.near) return
  const n = Math.ceil(f.length / 2.22)
  for (let i = 1; i < n; i++) f.plate(0x766c64, (i * f.length) / n, (Y + y) / 2, 0.055, 0.055, Y - y)
}
function theater(o: Pass, q: Plates) {
  const { g, near } = o,
    [[p, , Y], [room, , H], [deck]] = q
  for (const [j, n] of [
    [5, 3],
    [6, 8],
    [8, 12],
  ]) {
    const f = face(g, p, j)
    shop(o, f, f.m, f.length, 18.91, n, j)
  }
  const south = face(g, room, 1)
  shop(o, south, south.m, south.length, 18.98, 8, 14)
  if (o.displayOnly) return
  g.cap(p, Y, slate)
  g.cap(room, H, slate)
  g.cap(deck, stage, sand)
  tower(o, q)
  mechanical(o, q[9], slate)
  for (const j of [0, 3, 4, 5, 6, 7, 8]) {
    const f = face(g, p, j)

    stone(f, 0xc1bbb3, 10.286, Y)
    for (const h of [19.69, 25.59])
      windows(f, 0x456179, f.m, f.length - 0.091, h, h + 2.93, 0.074, Math.ceil(f.length / 1.72))
    if (f.length > 4) {
      shelf(f, 0xd4d2cc, f.m, f.length, 18.94, 0.62, 0.615, 0xa06d41)
      shelf(f, silver, f.m, f.length, 28.45, 0.181, 0.215)
      if (near) {
        const n = Math.ceil(f.length / 2.04)
        for (let j = 1; j < n; j++) f.plate(0xb5b4ae, (j * f.length) / n, 25.51, 0.062, 0.022, 12.19)
      }
    }
    if (j === 6 || j === 5) {
      const n = Math.max(2, Math.round(f.length / 5.788))
      for (let i = 0; i < n; i++) pier(f, pearl, ((i + 0.5) * f.length) / n, 0.344, 11.78, 18.96, 0.634)
    }
  }
  const west = face(g, o.b.p, 0)
  opening(o, west, 34.83, 9.78)
  for (const j of [0, 1, 2, 3, 4]) seats(o, room, j, j === 2 ? 26.43 : 10.02, H)
  const lobby = face(g, room, 2)
  curtain(wall(g, room[2], room[3], 0), stage, 26.43, 1, near, 0x436175, iron, 4)
  shelf(lobby, iron, lobby.m, lobby.length, 26.31, 0.386, 4.07, steel)
  for (let i = 1; i < 4; i++) pier(lobby, steel, (i * lobby.length) / 4, 0.243, stage, 26.31, 3.92)
  shelf(south, steel, south.m, south.length, 19.081, 0.54, 1.229)
  for (let j = 0; j < deck.length; j++) {
    const f = face(g, deck, j)
    if (j !== 0) stone(f, slate, 11.98, stage)
    if (j >= 1 && j <= 4) {
      // Keep the top of the stairs open from the upper terrace.
      const w = j === 1 ? -306.7 - theaterSteps[1][0] : f.length,
        x = f.length - w / 2
      f.plate(0x42566c, x, stage + 0.526, 0.005, w, 0.995)
      shelf(f, silver, x, w, stage + 1.061, 0.054, 0.091)
    }
  }
  // Tread centres on the walking slope, continuous rails across each flight.
  for (let j = 0; j < theaterSteps.length - 1; j++) {
    const [x, y, n] = theaterSteps[j],
      [X, Y] = theaterSteps[j + 1],
      w = (X - x) / n
    for (let i = 0; i < n; i++) {
      const u = x + (i + 0.5) * w,
        top = theaterY(u)
      g.box(
        0xc1b9a9,
        ...at(u, (stairNorth + stairSouth) / 2, (top + 12.16) / 2),
        w,
        top - 12.16,
        stairSouth - stairNorth,
        -0.306
      )
    }
    for (const v of [stairNorth + 0.14, stairSouth - 0.08]) {
      if (!j && v < stairNorth + 1) continue
      const f = wall(g, a(x, v), a(X, v), 0)
      const rail = (c: number, h: number, H: number, d: number) => {
        const A = f.at(0, y + h, -d),
          B = f.at(f.length, Y + h, -d),
          C = f.at(f.length, Y + H, -d),
          D = f.at(0, y + H, -d),
          E = f.at(0, y + h, d),
          F = f.at(f.length, Y + h, d),
          G = f.at(f.length, Y + H, d),
          I = f.at(0, y + H, d)
        g.quad(D, C, B, A, c)
        g.quad(G, I, E, F, c)
        g.quad(I, G, C, D, c)
        g.quad(A, B, F, E, c)
        if (j === (v < stairNorth + 1 ? 1 : 0)) g.quad(I, D, A, E, c)
        if (j === theaterSteps.length - 2) g.quad(C, G, F, B, c)
      }
      rail(steel, 0.91, 1.028, 0.065)
      rail(0x6f8083, -0.096, 0.91, 0.039)
    }
  }
  paving(o, -307.91, 1182.03, -289.23, 1203.43, 0xb4ac9d)
}

const copper = 0x835744,
  patina = 0x735348,
  // Copper weathers dark where it lies flat: the photograph of 2025 shows no red.
  weathered = 0x57514e
// Tilted copper facets use plan corner heights, keeping the eaves aligned to each wall.
function shell(o: Pass, p: Point[], heights: number[], low: number, c: number) {
  const { g, near } = o
  const x = (i: number, h = heights[i]): [number, number, number] => [p[i][0], h, p[i][1]]
  g.quad(x(0), x(1), x(2), x(3), weathered)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4,
      f = face(g, p, i)
    g.quad(x(i, low), x(j, low), x(j), x(i), c)
    const h = Math.min(heights[i], heights[j]) - low
    if (h < 2.24 || f.length < 4.1) continue
    const n = Math.max(1, Math.floor(f.length / 2.62))
    windows(f, 0x41565a, f.m, f.length - 0.917, low + 0.67, low + Math.min(2.819, h - 0.212), 0.058, n)
    if (near)
      for (let k = 1; k < n; k++) {
        const y = (heights[i] - low) * (1 - k / n) + ((heights[j] - low) * k) / n
        f.plate(0x624539, (k * f.length) / n, low + y / 2, 0.091, 0.053, y)
      }
  }
}
function shield(o: Pass) {
  const { g, near } = o
  const solar = (u: number, v: number, h = 0) => at(u, v, 22.95 - (v - 1273.6) * 0.309 + h)
  const cell = (x: number, z: number, X: number, Z: number, d: number, c: number) =>
    g.quad(solar(x, z, d), solar(x, Z, d), solar(X, Z, d), solar(X, z, d), c)
  cell(-328.26, 1273.42, -320.11, 1296.06, -0.09, 0x959da0)
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 14; j++) {
      const u = -328.19 + i * 1.341,
        v = 1273.48 + j * 1.609
      cell(u, v, u + 1.29, v + 1.553, 0, j % 2 ? 0x334359 : 0x35465b)
      if (near) cell(u + 0.625, v, u + 0.663, v + 1.553, 0.014, 0x69767e)
    }
  for (const u of [-327.98, -320.32]) {
    g.quad(
      solar(u, 1273.42, -0.072),
      solar(u, 1295.99, -0.072),
      solar(u, 1295.99, -0.484),
      solar(u, 1273.42, -0.484),
      steel
    )
    for (const v of [1278.4, 1292.1]) {
      const y = houseY(v) - 0.35,
        h = solar(u, v)[1]
      g.cyl(steel, ...at(u, v, y + (h - y) / 2), 0.125, h - y, 0, 0, 7)
    }
  }
}
function plazaSteps(o: Pass) {
  const { g, near } = o
  const stand = 11.315
  g.box(sand, ...at(-324.34, 1310.645, stand - 0.421), 8.46, 0.842, 5.57, -0.306)
  for (let j = 0; j < 33; j++) {
    const v = 1278.21 + ((j + 0.5) * 17.66) / 33,
      h = houseY(v)
    g.box(
      j % 3 === 0 ? cream : pearl,
      ...at(-324.065, v, (h + 10.894) / 2),
      7.83,
      h - 10.894,
      17.66 / 33,
      -0.306
    )
  }
  for (const u of [-328.075, -319.955]) {
    const shade = (z: number, h: number) => at(u, z, houseY(z) + h)
    g.quad(shade(1278.18, 0.89), shade(1295.32, 0.89), shade(1295.32, -0.48), shade(1278.18, -0.48), sand)
    g.quad(
      shade(1278.18, 0.895),
      shade(1295.32, 0.895),
      at(u + 0.22, 1295.32, houseY(1295.32) + 0.895),
      at(u + 0.22, 1278.18, houseY(1278.18) + 0.895),
      cream
    )
    for (let j = 0; j < 9; j++) {
      const v = 1279.11 + 1.946 * j,
        y = houseY(v)
      g.box(sand, ...at(u, v, (y + 11.39) / 2), 0.438, Math.max(0.477, y - 9.813), 1.946, -0.306)
    }
  }
  g.box(pearl, ...at(-336.37, 1277.79, 17.31), 16.12, 0.99, 0.523, -0.306)
  g.box(pearl, ...at(-319.93, 1274.92, 17.31), 0.38, 0.99, 6.52, -0.306)
  for (const [x, z] of plaza) {
    const h = o.ground(...a(x, z)) + 0.088
    g.box(0xc7b99d, ...at(x, z, h + 0.128), 2.02, 0.499, 2.02, -0.306)
    g.box(0x51533a, ...at(x, z, h + 0.399), 1.6, 0.081, 1.59, -0.306)
    if (near)
      for (const i of [-1, 1])
        g.box(pearl, ...at(x, z + 0.913 * i, h + 0.393), 2.14, 0.122, 0.332, -0.306)
  }
  for (let i = 0; i < 3; i++) {
    const x = -334.06 - i * 2.641,
      z = 1306.79
    const h = o.ground(...a(x, z))
    g.cyl(silver, ...at(x, z, h + 6.511), 0.06, 13.2, 0, 0, 6)
  }
}
function cityHall(o: Pass, q: Plates) {
  const { g, near } = o,
    [[p, , Y], [low, , L], [mid], [east, , E], , [w], [e], [tip], [wing]] = q
  const north = face(g, p, 3)
  shop(o, north, 12.26, 15.63, 16.91, 3, 1)
  if (o.displayOnly) return
  g.cap(p, Y, slate)
  for (let j = 0; j < p.length; j++) {
    const f = face(g, p, j)
    stone(f, 0xcbbfa7, 9.27, 17.23)
    stone(f, copper, 17.23, Y)
    if (f.length < 4.3) continue
    for (const y of [18.48, 23.02]) {
      const n = Math.max(1, Math.round(f.length / 4.91))
      for (let i = 0; i < n; i++) {
        const x = ((i + 0.5) * f.length) / n
        windows(f, 0x334349, x, f.length / n - 1.21, y, y + 1.782, 0.064, 2, 1, 11 + j)
        if (near) shelf(f, patina, x, f.length / n - 0.85, y + 1.754, 0.142, 0.523)
      }
    }
    if (j === 4 || j === 10) {
      windows(f, 0x345053, f.m, f.length - 0.49, 12.387, 23.941, 0.678, Math.ceil(f.length / 1.421), 2, j)
    }
  }
  opening(o, face(g, p, 6), 25.27, 8.64)
  opening(o, face(g, p, p.length - 1), 4.03, 6.42)
  for (const [r, H] of [
    [low, L],
    [mid, terrace],
    [east, E],
  ] as const) {
    g.cap(r, H, pearl)
    for (let j = 0; j < r.length; j++) {
      const f = face(g, r, j)
      stone(f, sand, 9.72, H)
      if (f.length > 7) {
        shelf(f, cream, f.m, f.length, H - 0.37, 0.348, 0.313)
        if (r !== mid)
          windows(f, glass, f.m, f.length - 0.818, 13.11, 15.96, 0.091, Math.round(f.length / 2.36))
      }
    }
  }
  shell(o, w, [32.17, 31.48, 32.68, 32.27], Y, 0x885943)
  shell(o, e, [31.72, 31.38, 29.35, 29.97], Y, 0x906650)
  shell(o, tip, [24.44, 32.67, 25.62, 26.91], 23.88, copper)
  g.cap(tip, 23.88, weathered)
  shell(o, wing, [22.06, 21.83, 22.01, 21.98], L, patina)
  paving(o, -373.97, 1278.02, -291.7, 1313.71, 0xbeb49e)
  paving(o, -319.87, 1272.11, -291.7, 1278.02, 0xbeb49e)
  plazaSteps(o)
  shield(o)
}
function render(o: Pass) {
  const q = guadalupeEastPlates(o.b)
  if (o.b.id === block21) theater(o, q)
  if (o.b.id === hall) cityHall(o, q)
}
export function guadalupeEastExterior(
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
export function guadalupeEastDisplays(b: Building, g: Batch, ground: Ground) {
  render({ b, g, ground, near: true, displayOnly: true })
}
