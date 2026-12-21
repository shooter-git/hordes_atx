import { avenue as a, inAvenue } from './avenuePlan'
import { landingHeight, landingRails, type Landings } from './hillLanding'
import { stairPoint, type Flight } from './ninthNorthPlan'
import type { Building, Point } from './world'
import type { Plates } from './lavacaDetails'
import { westSeventhHillPlates } from './westSeventhHillPlan'

export const upper = '466199',
  lower = '656609',
  craft = '614091',
  pair = '677960',
  rear = '733650',
  store = '554703',
  shed = '675864',
  utility = '623983'
type Ridge = [number, number, number, number, number, number]
type House = { eave: number; base: number; paint: number; roof: number; ridges: Ridge[] }
// The ridge segments and slopes are fitted independently in the street frame.
// The long annex of 717 and the three small service roofs use flat caps.
export const buildings: Record<string, House> = {
  [upper]: {
    eave: 18.38,
    base: 15.53,
    paint: 0xb6a890,
    roof: 0x886958,
    ridges: [
      [-800.773, 576, -800.773, 588, 20.263, 0.509],
      [-800.845, 579.719, -794.35, 579.719, 20.258, 0.544],
      [-795.35, 579.35, -795.35, 588, 20.19, 0.516],
    ],
  },
  [lower]: {
    eave: 18.21,
    base: 15.39,
    paint: 0xb6a68e,
    roof: 0x8d5b43,
    ridges: [
      [-801.011, 598, -801.011, 612, 20.455, 0.524],
      [-800.95, 602.606, -792, 602.606, 20.442, 0.512],
    ],
  },
  [craft]: {
    eave: 22.82,
    base: 19.96,
    paint: 0xe9dec9,
    roof: 0x794c3b,
    ridges: [
      [-737.753, 570, -737.753, 585, 28.363, 0.726],
      [-737.632, 577.31, -730, 577.31, 28.158, 0.67],
    ],
  },
  [pair]: {
    eave: 19.86,
    base: 16.72,
    paint: 0xb8a28d,
    roof: 0x594941,
    ridges: [[-770.809, 575, -770.809, 610, 21.78, 0.329]],
  },
  [rear]: {
    eave: 18.71,
    base: 16.17,
    paint: 0xb2a892,
    roof: 0x71645a,
    ridges: [[-787.418, 591.999, -780.903, 591.999, 19.901, 0.432]],
  },
  [store]: { eave: 20.22, base: 17.96, paint: 0xb7b5aa, roof: 0x918f87, ridges: [] },
  [shed]: { eave: 17.7, base: 15.77, paint: 0x998f81, roof: 0x746f68, ridges: [] },
  [utility]: { eave: 19.44, base: 16.78, paint: 0x9e947e, roof: 0x797969, ridges: [] },
}
export const isWestSeventhHillNorth = (id: string) => Object.hasOwn(buildings, id)
export const endStacks: Record<string, [number, number, number]> = {
  [upper]: [-800.68, 575.47, 21.24],
  [lower]: [-800.93, 610.72, 21.16],
}
// The porch eave continues below the projecting window band. Split the
// surveyed outline at the dormer face so the vertical drop stays sharp.
export const dormerFront = -730.96
export function craftRoofParts(p: Point[]) {
  const edge = (i: number, j: number) => {
    const [u, v] = inAvenue(...p[i]),
      [U, V] = inAvenue(...p[j])
    return a(dormerFront, v + ((V - v) * (dormerFront - u)) / (U - u))
  }
  const north = edge(0, 1),
    south = edge(6, 7)
  return [
    [north, ...p.slice(1, 7), south],
    [p[0], north, south, p[7]],
  ]
}
export function apronTop(u: number) {
  return Math.max(buildings[craft].eave, 28.363 - 0.726 * (u + 737.753))
}
export function hillRoof(id: string, u: number, v: number) {
  if (id === craft && u > dormerFront + 0.131) return apronTop(u)

  let y = buildings[id].eave
  for (const [x, z, X, Z, h, k] of buildings[id].ridges)
    y = Math.max(y, h - k * Math.max(0, x - u, u - X, z - v, v - Z))
  return y
}

export const approaches: Flight[] = [
  {
    id: upper,
    u: -807.49,
    v: 581.925,
    dx: -1,
    dz: 0,
    w: 1.49,
    n: 5,
    run: 1.53,
    base: 14.77,
    top: buildings[upper].base,
  },
  {
    id: lower,
    u: -807.21,
    v: 604.53,
    dx: -1,
    dz: 0,
    w: 1.28,
    n: 5,
    run: 1.49,
    base: 14.61,
    top: buildings[lower].base,
  },
  {
    id: craft,
    u: -730.08,
    v: 577.37,
    dx: 1,
    dz: 0,
    w: 2.24,
    n: 6,
    run: 1.84,
    base: 18.98,
    top: buildings[craft].base,
  },
]
export const landings: Landings = {
  [upper]: [-807.49, 575.05, -805.47, 588.44],
  [lower]: [-807.21, 597.69, -805.21, 611.31],
  [craft]: [-732.55, 573.76, -730.08, 580.93],
}
export const spans: Record<string, number[]> = {
  [upper]: [-6.24, -3.11, -1.13, 1.13, 3.3, 6.51],
  [lower]: [-6.52, -3.41, -1.11, 1.11, 3.41, 6.48],
  [craft]: [-3.29, -1.55, 1.55, 3.24],
}
export function recessedWalls(b: Building) {
  const { id, p } = b
  if (id === upper || id === lower)
    return p.map((q, i) => {
      if (i !== 0 && i !== p.length - 1) return q
      const [u, v] = inAvenue(...q),
        [U, V] = inAvenue(...p[i === 0 ? 1 : i - 1])
      const inset = landings[id][2]
      return a(inset, v + ((V - v) * (inset - u)) / (U - u))
    })
  if (id === craft) return [p[1], p[2], p[3], p[4], p[5], p[6]]
  return p
}
export function westSeventhHillNorthPlates(b: Building): Plates {
  const { id } = b
  if (!isWestSeventhHillNorth(id)) return []
  const { eave } = buildings[id],
    body = recessedWalls(b)
  const out: Plates = [[body, null, eave]]
  if (body !== b.p) {
    const p = b.p
    const cover =
      id === craft ? [p[0], p[1], p[6], p[7]] : [p[0], body[0], body[body.length - 1], p[p.length - 1]]
    out.push([cover, eave - 0.26, eave])
  }
  if (endStacks[id]) {
    const [u, v, y] = endStacks[id]
    out.push([
      [
        a(u - 0.405, v - 0.355),
        a(u - 0.405, v + 0.355),
        a(u + 0.405, v + 0.355),
        a(u + 0.405, v - 0.355),
      ],
      eave,
      y,
    ])
  }
  if (id === lower) out.push(...westSeventhHillPlates())
  return out
}
export function westSeventhHillNorthWalk(u: number, v: number, h: number) {
  return landingHeight(approaches, landings, u, v, h)
}
export function porchRails(s: Flight) {
  return landingRails(landings, s)
}
export function westSeventhHillNorthPosts(b: Building) {
  const out: { x: number; z: number; r: number }[] = []
  function post([x, z]: Point, r: number) {
    out.push({ x, z, r })
  }
  for (const s of approaches)
    if (s.id === b.id)
      for (const sign of [-1, 1]) {
        if (s.n > 3)
          for (let i = 0; i <= s.n; i++) post(stairPoint(s, (sign * s.w) / 2, (i * s.run) / s.n), 0.043)
      }
  for (const s of approaches)
    if (s.id === b.id) {
      for (const t of spans[s.id]) post(stairPoint(s, t, -0.185), s.id === craft ? 0.214 : 0.108)
      for (const [[x, z], [X, Z]] of porchRails(s)) {
        const n = Math.ceil(Math.hypot(x - X, z - Z) / 0.26)
        for (let k = 0; k <= n; k++) post([x + ((X - x) * k) / n, z + ((Z - z) * k) / n], 0.046)
      }
    }
  return out
}
