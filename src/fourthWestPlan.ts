import { avenue, inAvenue } from './avenuePlan'
import type { Building, Point } from './world'

export const fourthRow = '610792',
  colorado405 = '554736',
  colorado415 = 'osm-328631279'

export function isFourthWest(id: string) {
  return id === fourthRow || id === colorado405 || id === colorado415
}
type Plate = [Point[], number | null, number]

function between(a: Point, b: Point, t: number): Point {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
}
function cut(a: Point, b: Point, v: number, axis = 1) {
  const x = inAvenue(...a)[axis]
  return between(a, b, (v - x) / (inAvenue(...b)[axis] - x))
}
function box(u: number, v: number, U: number, V: number, low: number, high: number): Plate {
  return [[avenue(u, v), avenue(u, V), avenue(U, V), avenue(U, v)], low, high]
}

// City perimeter with the returns of all five lots. Split the party walls
// at both neighbours' changes of height to share exact reversed edges.
function row(p: Point[]): Plate[] {
  const a = cut(p[3], p[4], 918.95),
    b = cut(p[8], a, -82.62, 0),
    c = cut(p[6], b, 911.12),
    d = cut(p[7], p[8], 910.87)
  const r = cut(p[11], p[3], -87, 0),
    f = cut(p[1], p[2], 947.21)
  const s = cut(p[13], f, -87, 0),
    t = cut(p[13], f, -78, 0),
    u = cut(p[13], f, -68, 0)
  const z = cut(p[13], p[14], 953.25),
    w = cut(z, p[1], -68, 0),
    x = cut(z, p[1], -78, 0),
    j = cut(z, p[1], -82, 0),
    y = cut(p[14], p[15], -82, 0)
  return [
    // 422 has a two-storey street wall under a separate roof frame.
    [[a, p[4], p[5], p[6], c, b], null, 25.17],
    [[c, p[6], p[7], d], null, 23.8],
    [[b, c, d, p[8]], null, 27.22],
    // Robertson, then the surviving two floors of 412 and its taller back.
    [[p[3], a, b, p[8], p[9], p[10], p[11], r], null, 32.11],
    [[f, p[2], p[3], r, s, t, u], null, 28.23],
    [[s, r, p[11], p[12], p[13]], null, 31.75],
    // Telephone building, then 408 and its painted wall above the open lot.
    [[p[1], f, u, w], null, 26.84],
    [[w, u, t, x], null, 26.26],
    [[x, t, s, p[13], z, j], null, 22.3],
    [[p[15], p[0], p[1], w, x, j, y], null, 22.28],
    [[y, j, z, p[14]], null, 20.95],
    box(-82.23, 904.18, -55.7, 918.32, 28.51, 28.79),
    box(-83.14, 924.27, -75.38, 927.69, 32.11, 34.74),
    box(-65.09, 934.28, -62.48, 936.61, 28.23, 33.61),
    box(-102.83, 954.46, -98.42, 957.26, 20.95, 23.73),
  ]
}

// The west and south faces fold into V-shaped facets above the terrace.
// Each upper edge has four points matching the sections of the glazing.
export function facets405(p: Point[]) {
  const ring: Point[] = []
  for (let i = 0; i < 4; i++) {
    ring.push(p[i])
    if (i > 1) continue
    const a = p[i],
      b = p[i + 1],
      len = Math.hypot(b[0] - a[0], b[1] - a[1])
    for (const t of [0.42, 0.59]) {
      const [x, z] = between(a, b, t)
      ring.push([x + (3.45 * (b[1] - a[1])) / len, z - (3.45 * (b[0] - a[0])) / len])
    }
  }
  return ring
}

function office(p: Point[]): Plate[] {
  return [
    [p, null, 62.38],
    box(-155.7, 957.1, -113.75, 983.14, 62.38, 68.09),
    [facets405(p), 68.09, 124.78],
  ]
}

// The finished 415 has a pool deck facing 405, a setback above the
// residential floors, and a curved glass screen over the highest terrace.
function apartments(p: Point[]): Plate[] {
  const crown: Point[] = [avenue(-124.26, 910.16), avenue(-147.93, 910.16)]
  for (let i = 0; i <= 10; i++) {
    const a = (i * Math.PI) / 20
    crown.push(avenue(-147.93 + 23.67 * (1 - Math.cos(a)), 917.43 + 18.58 * Math.sin(a)))
  }
  return [
    [p, null, 89.85],
    box(-157.06, 905.7, -112.18, 942.19, 89.85, 195.22),
    box(-151.49, 907.61, -115.44, 939.21, 195.22, 201.54),
    [crown, 201.54, 213.09],
  ]
}

export function fourthWestPlates(b: Building): Plate[] {
  if (b.id === fourthRow) return row(b.p)
  if (b.id === colorado405) return office(b.p)
  if (b.id === colorado415) return apartments(b.p)
  return []
}
