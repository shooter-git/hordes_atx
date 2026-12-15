import { avenue as a, inAvenue } from './avenuePlan'
import type { Building, Point } from './world'

export const ashton = '653992',
  congress100 = '622486'
export function isFirstWest(id: string) {
  return id === ashton || id === congress100
}
export const rampPortal = { west: -122, east: -112, v: 1282.2, soffit: 13.03, top: 14.9 }

type Plate = [Point[], number | null, number]
function slice(p: Point, q: Point, v: number) {
  const y = inAvenue(...p)[1],
    t = (v - y) / (inAvenue(...q)[1] - y)
  return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t] as Point
}
function box(u: number, v: number, U: number, V: number, base: number, top: number): Plate {
  return [[a(u, v), a(u, V), a(U, V), a(U, v)], base, top]
}

function residence(p: Point[]): Plate[] {
  // The roof projection includes awnings. Class 6 wall strips put the
  // actual lobby and west wall 1–2 metres behind the roof edge.
  const A = a(-160.24, 1234.2),
    B = a(-160.24, 1291.82),
    C = slice(p[9], p[8], 1291.82),
    D = slice(p[2], p[3], 1299.77),
    E = slice(p[9], p[8], 1299.77),
    F = slice(p[10], p[11], 1231.29),
    G = a(-157.1, 1231.29)
  return [
    [[A, B, C, p[9], p[10], F, G], null, 34.62],
    [[B, p[2], D, E, C], null, 30.41],
    [[D, p[3], p[4], p[7], p[8], E], null, 27.38],
    [p.slice(4, 8), null, 24.38],
    box(-159.65, 1231.1, -112.42, 1256.4, 34.62, 132.42),
    box(-159.65, 1231.1, -137.17, 1256.4, 132.42, 136.0),
    box(-157.06, 1237.1, -137.66, 1249.92, 136.0, 139.5),
    box(-136.64, 1241.05, -115.34, 1246.02, 132.42, 135.55),
  ]
}

function office(p: Point[]): Plate[] {
  const n = slice(p[4], p[5], 1232.23),
    m = slice(p[4], p[5], 1236.77),
    s = slice(p[4], p[5], 1308.74)
  // Trace the three interlocking setbacks at each corner. Successive
  // levels lose a pair of shoulders but keep the street-end projections.
  const steps = [
    [-105.35, 1246.71, 1299.76, -74.59],
    [-102.47, 1243.63, 1302.93, -77.57],
    [-99.38, 1240.58, 1305.94, -80.56],
    [-96.35, 1237.71, 1308.8, -83.63],
  ]
  function outline(first: number) {
    const r: Point[] = []
    for (let i = 3; i >= first; i--) {
      const [x, v] = steps[i]
      r.push(a(x, v))
      if (i > first) r.push(a(x, steps[i - 1][1]))
    }
    for (let i = first; i <= 3; i++) {
      const [x, , v] = steps[i]
      r.push(a(x, v))
      if (i < 3) r.push(a(steps[i + 1][0], v))
    }
    for (let i = 3; i >= first; i--) {
      const [, , v, x] = steps[i]
      r.push(a(x, v))
      if (i > first) r.push(a(x, steps[i - 1][2]))
    }
    for (let i = first; i <= 3; i++) {
      const [, v, , x] = steps[i]
      r.push(a(x, v))
      if (i < 3) r.push(a(steps[i + 1][3], v))
    }
    return r
  }
  return [
    [[p[0], m, s, ...p.slice(7)], null, 26.75],
    [[p[0], p[1], p[2], n, m], null, 22.96],
    [[p[2], p[3], p[4], n], null, 18.31],
    [[s, p[5], p[6], p[7]], null, 18.25],
    [outline(0), 26.75, 77.23],
    [outline(1), 77.23, 88.65],
    [outline(2), 88.65, 99.97],
    box(-93.89, 1237.71, -86.13, 1308.8, 99.97, 106.38),
    box(-91.16, 1237.71, -88.86, 1308.8, 106.38, 111.64),
  ]
}
export function firstWestPlates(b: Building): Plate[] {
  if (b.id === ashton) return residence(b.p)
  if (b.id === congress100) return office(b.p)
  return []
}

// Way 794169288 ends inside the outer wall. Leave room through
// the surveyed end of the driveway, with a shallow covered recess.
// Retain the full projection above the garage lintel.
export const coloradoBay = { face: -160.24, back: -158.28, center: 1263.4, half: 3.76, soffit: 16.04 }
export function firstWestVolumes(b: Building): Plate[] {
  const plates = firstWestPlates(b)
  if (b.id !== ashton) return plates
  const { face, back, center, half, soffit } = coloradoBay
  const opening = box(face, center - half, back, center + half, soffit, plates[0][2])
  const [l, r, R, L] = opening[0]
  plates[0][0].splice(1, 0, l, L, R, r)
  return [...plates, opening]
}
