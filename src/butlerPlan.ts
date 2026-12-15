import type { Point, Road } from './world'
import { avenue, inAvenue } from './avenuePlan'

// City planimetrics 565668 and 577746. The road overhead obscures
// the middle. Join the two curved approaches by their end tangents.
function join(west: Point[], east: Point[]) {
  const [u, v] = west[west.length - 1],
    [U, V] = east[0]
  const length = U - u
  const run = [...west]
  for (let i = 1; i < 16; i++) {
    const t = i / 16,
      k = 1 - t
    run.push([
      u + t * length,
      v + (V - v) * t * t * (1 + 2 * k) + length * t * k * (0.381 * k + 0.159 * t),
    ])
  }
  return [...run, ...east]
}
export const north = join(
  [
    [-67.725, 1415.212],
    [-63.014, 1418.538],
    [-61.862, 1419.4],
    [-60.627, 1420.257],
    [-59.363, 1421.068],
    [-58.069, 1421.833],
    [-56.749, 1422.551],
    [-55.404, 1423.22],
    [-54.036, 1423.84],
    [-52.425, 1424.495],
  ],
  [
    [-27.769, 1426.356],
    [-25.808, 1426.052],
    [-23.74, 1425.828],
    [-21.663, 1425.7],
    [-19.431, 1425.67],
  ]
)
export const south = join(
  [
    [-71.097, 1417.888],
    [-68.896, 1419.988],
    [-66.86, 1421.745],
    [-64.725, 1423.381],
    [-62.5, 1424.89],
    [-60.191, 1426.267],
    [-57.806, 1427.509],
    [-55.043, 1428.737],
    [-52.54, 1429.663],
  ],
  [
    [-27.796, 1431.361],
    [-25.774, 1431.003],
    [-23.628, 1430.745],
    [-21.78, 1430.617],
    [-19.619, 1430.576],
    [-19.201, 1430.531],
  ]
)
// The semicircular turnout is City deck 643885, opening onto
// the eastern apron of sidewalk 533160.
export const overlook: Point[] = [
  [-19.201, 1430.531],
  [-19.792, 1430.787],
  [-20.382, 1431.136],
  [-21.007, 1431.634],
  [-21.479, 1432.131],
  [-21.884, 1432.685],
  [-22.063, 1433.197],
  [-22.196, 1433.892],
  [-22.202, 1434.699],
  [-22.053, 1435.494],
  [-21.8, 1436.154],
  [-21.67, 1436.317],
  [-21.35, 1436.555],
  [-20.647, 1436.933],
  [-19.886, 1437.167],
  [-19.093, 1437.248],
  [-18.3, 1437.173],
  [-17.628, 1436.983],
  [-16.808, 1436.826],
  [-16.22, 1436.611],
  [-15.581, 1436.259],
  [-14.931, 1435.735],
  [-14.451, 1435.184],
  [-14.067, 1434.563],
  [-13.758, 1433.787],
  [-13.59, 1432.863],
  [-14.078, 1430.949],
]
export const apron: Point[] = [
  north[north.length - 1],
  [-13.061, 1426.691],
  overlook[overlook.length - 1],
  overlook[0],
]
export const spanRing = [
  ...north,
  apron[1],
  ...overlook.slice().reverse(),
  ...south.slice(0, -1).reverse(),
]
export const piers: Point[] = [
  [-61.3, 1424.7],
  [-48.4, 1428.4],
  [-34.8, 1429.4],
  [-21.9, 1428.55],
]
// Estimated flat deck between the lidar heights on the two banks.
export const spanHeight = 3.38
export function isTrailBridge(r: Road) {
  return r.foot && r.bridge !== undefined && r.p[0][0] === -449.6 && r.p[0][1] === 1356.2
}
export const spanPolygon = spanRing.map((p) => avenue(...p))
export function atTrailBridge(x: number, z: number) {
  return x > -499 && x < -439 && z > 1324 && z < 1368
}
const rails = [north, south, overlook]
export function trailBarrier(x: number, z: number, y: number, r: number) {
  if (!atTrailBridge(x, z) || y > 4.65) return false
  const [u, v] = inAvenue(x, z)
  if (y < 2.35) return piers.some(([a, b]) => (u - a) ** 2 + (v - b) ** 2 < (r + 0.42) ** 2)
  for (const line of rails)
    for (let i = 1; i < line.length; i++) {
      const [a, b] = line[i - 1],
        [A, B] = line[i]
      const dx = A - a,
        dz = B - b
      const t = Math.max(0, Math.min(1, ((u - a) * dx + (v - b) * dz) / (dx * dx + dz * dz)))
      if ((u - a - t * dx) ** 2 + (v - b - t * dz) ** 2 < (r + 0.105) ** 2) return true
    }
  return false
}

// A save on the old flat trail may lie against a newly modeled railing.
// Preserve clear positions and return the rest to the nearest centerline.
export function recoverTrail(x: number, z: number, r: number) {
  let best = Infinity,
    point
  for (let i = 1; i < north.length; i++) {
    const [u, v] = north[i - 1],
      [U, V] = north[i]
    const n = Math.ceil(Math.hypot(U - u, V - v) / 0.25)
    for (let j = 0; j <= n; j++) {
      const a = u + ((U - u) * j) / n,
        b = v + ((V - v) * j) / n
      const [X, Z] = avenue(a, b + 2.4)
      const d = (x - X) ** 2 + (z - Z) ** 2
      if (d < best && !trailBarrier(X, Z, spanHeight, r)) {
        point = { x: X, z: Z, y: spanHeight }
        best = d
      }
    }
  }
  return point
}

// The old bare-earth grid cuts through the sides of the new crossing.
// Limit only high ground and fade out beyond the abutments and rails.
export function trailSoil(x: number, z: number, y: number) {
  if (x < -504 || x > -433 || z < 1320 || z > 1373 || y < spanHeight - 0.15) return y
  const [u, v] = inAvenue(x, z)
  let d2 = 36,
    inside = false
  for (let i = 0, j = spanRing.length - 1; i < spanRing.length; j = i++) {
    const [a, b] = spanRing[j],
      [A, B] = spanRing[i]
    if (b > v !== B > v && u < ((A - a) * (v - b)) / (B - b) + a) inside = !inside
    const dx = A - a,
      dz = B - b
    const t = Math.max(0, Math.min(1, ((u - a) * dx + (v - b) * dz) / (dx * dx + dz * dz)))
    d2 = Math.min(d2, (u - a - t * dx) ** 2 + (v - b - t * dz) ** 2)
  }
  const weight = inside ? 1 : Math.max(0, Math.min(1, (5 - Math.sqrt(d2)) / 3.1))
  return y + (spanHeight - 0.15 - y) * weight
}
