import { avenue } from './avenuePlan'
import type { Building, Point } from './world'

export type FirstPlate = [Point[], number | null, number]
export const oneElevenId = '527480',
  pavilionId = '589044',
  lakeHotelId = '462758',
  lakeAnnexId = '507616'
export const isFirstEast = (id: string) =>
  id === oneElevenId || id === pavilionId || id === lakeHotelId || id === lakeAnnexId
function plate(p: Point[], base: number | null, top: number): FirstPlate {
  return [p.map(([u, v]) => avenue(u, v)), base, top]
}
function rect(u: number, v: number, U: number, V: number, low: number | null, top: number): FirstPlate {
  return plate(
    [
      [u, v],
      [u, V],
      [U, V],
      [U, v],
    ],
    low,
    top
  )
}

// Class 6 returns isolate both stepped ends. The three-storey setbacks
// follow the diagonal, so both the u and v coordinates diminish.
export const oneElevenTiers = [73.07, 84.94, 96.8, 108.66, 120.57, 132.32].map((top, i, h) => {
  const w = 12.9 + 4.28 * i,
    e = 76.8 - 4.28 * i,
    n = 1249.58 + 4.33 * i,
    s = 1314.55 - 4.33 * i
  return plate(
    [
      [w, n],
      [w, n + 19],
      [e - 18.85, s],
      [e, s],
      [e, s - 19],
      [w + 18.85, n],
    ],
    i ? h[i - 1] : null,
    top
  )
})
export const lowerRear = plate(
  [
    [40.14, 1258.29],
    [76.8, 1295.55],
    [77.12, 1278.34],
    [56.24, 1258.79],
  ],
  null,
  17.86
)
export const summit = rect(42.6, 1276.2, 51.67, 1283.4, 132.32, 134.21)
export const pavilion = plate(
  [
    [-17.15, 1235.3],
    [-18.62, 1235.3],
    [-18.62, 1247.9],
    [-11.05, 1255.56],
    [-7.22, 1254.71],
  ],
  null,
  17.377
)
export const pavilionRoof = plate(
  [
    [-17.3, 1232],
    [-19.8, 1231.9],
    [-19.9, 1247.9],
    [-11.9, 1256.3],
    [-12, 1259.5],
    [-3.8, 1260.4],
    [-3.3, 1254.9],
  ],
  17.377,
  19.41
)

// The lower court sits more than four metres down from the street.
// Keep all fixed shade feet clear of the two flights and common paths.
export const shadeFeet = [
  [4.21, 1268.61],
  [10.95, 1283.78],
  [19.84, 1287.11],
  [15.45, 1281.91],
]
export const mist = Array.from({ length: 12 }, (_, i) => [
  14.17 + 1.49 * Math.cos(i * 2.4),
  1297.16 + 1.68 * Math.sin(i * 2.4),
  12.73 + ((i * 7) % 13) * 0.34,
])
export const lawnY = 8.8
export const shade = plate(
  [
    [4.43, 1266.52],
    [11, 1285.2],
    [20.27, 1289.46],
    [21.24, 1285.41],
    [15.42, 1280.6],
    [7.28, 1266.76],
  ],
  12.64,
  14.14
)
export const courtWall = rect(14.88, 1315.22, 57.8, 1315.53, null, 13.54)

export const hotel = rect(-20.95, 1360.5, 82.24, 1382, null, 47.45)
export const riverWing = rect(57.1, 1382, 82.24, 1407.04, null, 47.45)
export const highBay = rect(38.01, 1363.6, 51.22, 1378.89, 47.45, 53.91)
export const lakeLobby = rect(0.32, 1350.68, 21.13, 1360.5, 17.16, 18.1)
export const lobbyPosts = [2.21, 8.09, 13.97, 19.85].map((u) =>
  rect(u - 0.304, 1352.38, u + 0.304, 1352.99, null, 17.16)
)
const curve: Point[] = Array.from({ length: 13 }, (_, i) => {
  const a = 1.18 - (i * 2.36) / 12
  return [63 + 15.7 * Math.sin(a), 1353.99 - 15.7 * Math.cos(a)]
})
export const garage = plate(
  [
    [43.16, 1352.71],
    [43.16, 1360.5],
    [82.24, 1360.5],
    [82.24, 1352.71],
    [80.05, 1352.71],
    [80.05, 1348],
    ...curve,
    [45.42, 1348],
    [45.42, 1352.71],
  ],
  null,
  26.08
)
export const balcony = plate(
  [
    [10.34, 1382],
    [10.34, 1401.64],
    [28.06, 1407.06],
    [41.5, 1403.76],
    [41.5, 1382],
  ],
  null,
  22.74
)
export const deckShade = rect(13.4, 1382, 40.99, 1396.8, 25.89, 26.26)
export const connector = rect(41.5, 1382, 57.1, 1405.91, null, 26.24)

function guard([x, z]: Point, [X, Z]: Point): FirstPlate {
  const d = 0.046 / Math.hypot(X - x, Z - z)
  const a = (Z - z) * d,
    b = (x - X) * d
  return [
    [
      [x + a, z + b],
      [x - a, z - b],
      [X - a, Z - b],
      [X + a, Z + b],
    ],
    null,
    13.963,
  ]
}
const office = [
  ...oneElevenTiers,
  lowerRear,
  summit,
  shade,
  courtWall,
  rect(7.755, 1289.32, 8.45, 1301.19, null, 9.336),
  ...mist.map(([u, v, h]) => rect(u - 0.047, v - 0.047, u + 0.047, v + 0.047, null, h)),
  ...shadeFeet.map(([u, v]) => rect(u - 0.084, v - 0.084, u + 0.084, v + 0.084, null, 12.64)),
]
const lake = [hotel, riverWing, highBay, lakeLobby, garage, connector, ...lobbyPosts]
export function firstEastPlates(b: Building): FirstPlate[] {
  switch (b.id) {
    case oneElevenId:
      return office
    case pavilionId:
      return [pavilion, pavilionRoof]
    case lakeHotelId:
      // No public stair reaches this raised deck. Reserve it for placement
      // and save recovery, with the actual low deck height for visibility.
      return [...lake, ...lakeGuards, [lakeDeck, null, lakePoolY]]
    case lakeAnnexId:
      return [balcony, deckShade]
    default:
      return []
  }
}

// The lakefront pool is a separate, shallow exterior surface. Use a
// single terrace datum beneath its coping to avoid sampling the steep
// bank beyond the infinity edge as part of the pool.
export const lakeDeck: Point[] = [
  [-20.83, 1381.8],
  [-20.83, 1395.56],
  [-7.31, 1399.4],
  [10.34, 1399.4],
  [10.34, 1381.8],
].map(([u, v]) => avenue(u, v))
// The raised terrace has three fixed rails and a privacy screen.
const lakeGuards = [
  ...lakeDeck.slice(0, 3).map((p, i) => guard(p, lakeDeck[i + 1])),
  rect(6.895, 1385.13, 7.075, 1397.62, null, 15.424),
]
export const lakePool: Point[] = [
  [-13.53, 1388.89],
  [-13.46, 1394.96],
  [-0.23, 1398.81],
  [2.52, 1398.62],
  [2.81, 1388.77],
].map(([u, v]) => avenue(u, v))
export const lakePoolY = 12.804
const poolFloor = 12.78

export type PathVertex = [number, number, number]
export const lawnRamp: PathVertex[] = [
  [-19.63, 1253.2, 13.01],
  [-13.81, 1258.77, 12.54],
  [-15.15, 1271.24, 11.71],
  [1.95, 1269.06, 10.46],
  [6.75, 1286, 9.19],
  [12.84, 1289.26, lawnY],
]
export const gardenStairs = [
  {
    a: -1.48,
    b: 1254.43,
    u: 6.2,
    v: 1268.19,
    top: 13.01,
    width: 3.05,
    treads: [
      [0, 4.79, 10],
      [6.77, 10, 7],
      [11.78, 15.76, 9],
    ],
  },
  {
    a: -16.11,
    b: 1310.91,
    u: 8.01,
    v: 1303.98,
    top: 12.84,
    width: 4.22,
    treads: [
      [0, 3.56, 8],
      [6.74, 9.4, 6],
      [13.39, 16.91, 8],
      [23.14, 25.1, 4],
    ],
  },
]
export function stairAt(stair: (typeof gardenStairs)[number], t: number) {
  let n = 0
  for (const [a, b, k] of stair.treads) n += k * unit((t - a) / (b - a))
  return stair.top + ((lawnY - stair.top) * n) / 26
}
const unit = (n: number) => Math.min(1, Math.max(0, n))

// Only the garden needs high-resolution terrain. Each ramp/stair is
// level across the clear width, feathering into planted banks beyond.
export function firstEastGrade(u: number, v: number): number | undefined {
  if (
    v >= 1381.8 &&
    v <= 1399.4 &&
    u >= -20.83 &&
    u <= 10.34 &&
    v <= 1399.4 + (Math.min(0, u + 7.31) * 3.84) / 13.52
  )
    return poolFloor
  if (u < -20 || u > 60 || v < 1248 || v > 1316) return
  const street = 13.03 - ((v - 1248) * (0.17 + 0.004 * (u + 20))) / 68
  const apron = Math.min(1, (u + 18) / 26, (v - 1254) / 14, (1316 - v) / 3.75, (60 - u) / 11)
  let h = street + (lawnY - street) * unit(apron)
  if (u > 16 || v < 1250 || v > 1314.75) return h
  if (v < 1292) {
    let dist = Infinity,
      rise = 0
    for (let i = 1; i < lawnRamp.length; i++) {
      const [x, z, H] = lawnRamp[i - 1],
        [X, Z, Y] = lawnRamp[i],
        dx = X - x,
        dz = Z - z
      const t = unit(((u - x) * dx + (v - z) * dz) / (dx * dx + dz * dz))
      const d = (u - x - dx * t) ** 2 + (v - z - dz * t) ** 2
      if (d < dist) {
        dist = d
        rise = H + (Y - H) * t
      }
    }
    h += unit((3.01 - Math.sqrt(dist)) / 1.54) * (rise - h)
  }
  const stair = gardenStairs[+(v > 1296)]
  const { a, b, width } = stair
  const dx = stair.u - a,
    dz = stair.v - b,
    L = Math.sqrt(dx * dx + dz * dz)
  const t = ((u - a) * dx + (v - b) * dz) / L,
    q = Math.abs(((v - b) * dx - (u - a) * dz) / L)
  const amount = unit(Math.min((width * 0.5 + 1.44 - q) / 1.27, (t + 2.5) / 1.85, (L + 2.5 - t) / 1.85))
  h += (stairAt(stair, t) - h) * amount
  return h + (street - h) * (1 - unit(Math.min(u + 20, 1316 - v)))
}
