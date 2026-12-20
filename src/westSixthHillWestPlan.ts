import { avenue as a, inAvenue } from './avenuePlan'
import { landingHeight, landingRails, type Landings } from './hillLanding'
import type { Plates } from './lavacaDetails'
import { stairPoint, type Flight } from './ninthNorthPlan'
import { roofPlanes } from './roofPlanes'
import type { Building, Point } from './world'

export const office = '718092',
  venues = '1328995'
export const isWestSixthHillWest = (id: string) => id === office || id === venues
export const approaches: Flight[] = [
  { id: office, u: -801.65, v: 681.9, dx: 0, dz: -1, w: 2.94, n: 4, run: 1.22, top: 14.39, base: 13.68 },
]
export const landings: Landings = { [office]: [-810, 681.9, -792.48, 683.22] }
export function westSixthHillWestWalk(u: number, v: number, h: number) {
  return landingHeight(approaches, landings, u, v, h)
}
export const officeEave = 20.58,
  shedEave = 20.98
// Shallow office drain to the alley and the much steeper metal shed
// along the opposite side. Both are continuous across the cap triangles.
export function fittedTop(id: string, v: number) {
  return id === office ? 21.14 - 0.03 * (v - 683) : 21.05 + 0.237 * (v - 726)
}
export const isFitted = (id: string, h: number) =>
  (id === office && h === officeEave) || (id === venues && h === shedEave)

// Roof transitions in local avenue coordinates. A cover leaves an open
// terrace underneath it. The other cells rise from street grade.
type Cell = [south: number, top: number, deck?: number]
type Strip = [east: number, rows: Cell[]]
export const roofStrips: Strip[] = [
  [
    -800,
    [
      [752, 16.45],
      [755, 17.91],
      [766, 20.98, 16.45],
    ],
  ],
  [
    -790,
    [
      [744, 16.82],
      [748, 17.9],
      [762, 23.02],
      [766, 21.23, 17.56],
    ],
  ],
  [
    -781,
    [
      [735, 16.81],
      [762, 22.21],
      [766, 21.14, 17.71],
    ],
  ],
  [
    -774,
    [
      [737, 16.92],
      [758, 22.16],
      [766, 24.82, 18.46],
    ],
  ],
  [
    -766,
    [
      [758, 21.79],
      [766, 23.97, 18.57],
    ],
  ],
  [
    -759,
    [
      [742, shedEave],
      [766, 24.63],
    ],
  ],
  [
    -753,
    [
      [742, shedEave],
      [746, 24.63],
      [761, 22.31],
      [766, 18.66],
    ],
  ],
]
export function westSixthHillWestPlates({ id, p }: Building): Plates {
  if (id === office)
    return [
      [[p[0], p[1], p[2], p[5], p[6], p[7]], null, officeEave],
      [p.slice(2, 6), null, 18.45],
    ]
  if (id !== venues) return []
  const out: Plates = []
  const strips = roofPlanes(
    p.map((q) => inAvenue(...q)),
    roofStrips.slice(0, -1).map(([u]) => [1, 0, u])
  )
  for (const [i, strip] of strips.entries()) {
    const cells = roofStrips[i][1]
    const rows = roofPlanes(
      strip,
      cells.slice(0, -1).map(([v]) => [0, 1, v])
    )
    for (const [j, row] of rows.entries()) {
      const [, top, deck] = cells[j],
        ring = row.map((q) => a(...q))
      out.push([ring, null, deck ?? top])
      if (deck) out.push([ring, top - 0.32, top])
    }
  }
  for (const [u, v, w, d, b, h] of equipment) {
    const ring: Point[] = [
      a(u - w / 2, v - d / 2),
      a(u - w / 2, v + d / 2),
      a(u + w / 2, v + d / 2),
      a(u + w / 2, v - d / 2),
    ]
    out.push([ring, b, h])
  }
  return out
}
export const equipment = [
  [-779.5, 730.5, 1.95, 2.52, 16.92, 20.14],
  [-776.32, 730.5, 1.96, 2.5, 16.92, 20.24],
  [-793.5, 731.8, 2.2, 2.7, 16.82, 18.64],
  [-785.1, 731.8, 1.9, 2.35, 16.81, 18.52],
]

export function westSixthHillWestPosts() {
  const s = approaches[0],
    out: { x: number; z: number; r: number }[] = []
  // The planted retaining lip is up to 1.3 m above the West Avenue end.
  // Protect both ends and the stair cheeks without blocking the top tread.
  const edges = landingRails(landings, s)
  for (const sign of [-1, 1]) {
    const t = (sign * s.w) / 2
    edges.push([stairPoint(s, t, 0), stairPoint(s, t, s.run)])
  }
  for (const [[x, z], [X, Z]] of edges) {
    const n = Math.ceil(Math.hypot(x - X, z - Z) / 0.26)
    for (let k = 0; k <= n; k++)
      out.push({ x: x + ((X - x) * k) / n, z: z + ((Z - z) * k) / n, r: 0.064 })
  }
  return out
}
