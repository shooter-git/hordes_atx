import districts from './data/districts.json'
import { avenue as a, inAvenue } from './avenuePlan'
import type { Building, Point } from './world'

export const austonian = '504193',
  colorado201 = '549930'
export const austonianDoor = a(districts.austonian.door[0], districts.austonian.door[1])
export const austonianLanding = a(districts.austonian.east, districts.austonian.south),
  austonianDeckY = districts.austonian.deck
export function isSecondWest(id: string) {
  return id === austonian || id === colorado201
}
type Plate = [Point[], number | null, number]
function box(u: number, v: number, U: number, V: number, y: number, Y: number): Plate {
  return [[a(u, v), a(u, V), a(U, V), a(U, v)], y, Y]
}

// Half widths taken on the 2017 USGS flight, reflected about the long
// axis. Start at the north end and walk the Colorado side first.
function floor(quarter: Point[]) {
  const ring: Point[] = []
  const n = quarter.length - 1
  for (let i = 0; i < 4 * n; i++) {
    const k = i % (2 * n)
    const [u, v] = quarter[k < n ? k : 2 * n - k]
    ring.push(
      a(
        districts.austonian.east + (i < 2 * n ? -u : u),
        districts.austonian.south + (i < n || i > 3 * n ? -v : v)
      )
    )
  }
  return ring
}
function tower(p: Point[]): Plate[] {
  return [
    [p, null, 41.25],
    [
      floor([
        [0, 25.31],
        [5.68, 24.27],
        [9.68, 20.84],
        [11.85, 16.12],
        [13.62, 10.47],
        [14.44, 5.42],
        [14.73, 0],
      ]),
      41.25,
      151.76,
    ],
    [
      floor([
        [0, 24.33],
        [5.27, 22.71],
        [9.8, 19.48],
        [12.27, 14.66],
        [12.53, 10.02],
        [13.1, 5.17],
        [13.43, 0],
      ]),
      151.76,
      203.14,
    ],
    [
      floor([
        [0, 16.51],
        [4.96, 15.15],
        [7.91, 12.43],
        [9.7, 9.37],
        [10.76, 6.19],
        [11.46, 3.25],
        [11.68, 0],
      ]),
      203.14,
      217.86,
    ],
    // Upper strip above the rounded screen. The flat centre carries the
    // playable rooftop, keeping a full four metre radius clear.
    box(-93.9, 1163.94, -84.01, 1193.74, 217.86, austonianDeckY),
  ]
}
function split(A: Point, B: Point) {
  const v = inAvenue(...A)[1]
  const t = (1177.93 - v) / (inAvenue(...B)[1] - v)
  return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t] as Point
}
function warehouse(p: Point[]): Plate[] {
  const w = split(p[1], p[2]),
    e = split(p[0], p[3])
  return [
    [[p[0], p[1], w, e], null, 22.02],
    [[e, w, p[2], p[3]], null, 21.04],
    box(-143.82, 1158.85, -122.65, 1171.4, 22.02, 24.13),
    box(-145.13, 1190.92, -141.43, 1193.49, 21.04, 23.42),
  ]
}
export function secondWestPlates(b: Building): Plate[] {
  if (b.id === austonian) return tower(b.p)
  if (b.id === colorado201) return warehouse(b.p)
  return []
}
