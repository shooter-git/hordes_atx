import { avenue as a, inAvenue } from './avenuePlan'
import type { Building, Point } from './world'
export const lavacaApartments = '527469',
  lavacaEnclosure = '528250',
  lavacaOffices = '624210'
export function isLavacaEast(id: string) {
  return id === lavacaApartments || id === lavacaOffices || id === lavacaEnclosure
}
export const trees = [
  [-234.5, 1309.5, 13.62, 4.09],
  [-232.6, 1304.7, 14.31, 4.24],
  [-219.4, 1309.5, 15.53, 4.41],
  [-221.5, 1305.5, 14.86, 4.19],
]
export const lavacaCanopy = trees.map(
  ([u, v, h, r]) => [...a(u, v), h, r, 0] as [number, number, number, number, 0]
)
type Plate = [Point[], number | null, number]
function rect(u: number, v: number, U: number, V: number): Point[] {
  return [a(u, v), a(u, V), a(U, V), a(U, v)]
}
function box(u: number, v: number, U: number, V: number, y: number, h: number): Plate {
  return [rect(u, v, U, V), y, h]
}

// The court and southeast terrace are over the retail base. Keep
// the open strips beside the shorter north and south cross wings.
export const poolDeck = 19.01,
  eaves = 38.7
function homes(p: Point[]): Plate[] {
  return [
    [p, null, poolDeck],
    box(-267.83, 1122.12, -245.46, 1204.62, poolDeck, eaves),
    [
      [
        a(-206.9, 1122.12),
        a(-206.9, 1204.62),
        a(-194.18, 1204.62),
        a(-194.18, 1197.7),
        a(-185.35, 1197.7),
        a(-185.35, 1122.12),
      ],
      poolDeck,
      eaves,
    ],
    box(-245.46, 1122.12, -206.9, 1134.67, poolDeck, eaves),
    box(-245.46, 1191.47, -206.9, 1204.62, poolDeck, eaves),
    box(-241.4, 1134.67, -210.38, 1144.65, poolDeck, eaves),
    box(-241.4, 1183.28, -210.38, 1191.47, poolDeck, eaves),
    box(-258.41, 1131.63, -255.44, 1193.32, eaves, 42.36),
    box(-197.22, 1131.63, -194.77, 1193.32, eaves, 42.05),
    box(-255.44, 1131.63, -197.22, 1134.67, eaves, 42.17),
    box(-255.44, 1191.47, -197.22, 1193.32, eaves, 42.36),
    box(-254.16, 1135.73, -246.04, 1142.4, eaves, 44.95),
    box(-205.91, 1184.02, -198.28, 1191.17, eaves, 44.68),
  ]
}
function cross(a: Point, b: Point, v: number): Point {
  const V = inAvenue(...a)[1],
    t = (v - V) / (inAvenue(...b)[1] - V)
  return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]
}
function offices(p: Point[]): Plate[] {
  const w = cross(p[1], p[2], 1267.63),
    e = cross(p[0], p[7], 1267.63)
  return [
    [[p[0], p[1], w, e], null, 35.22],
    [[e, w, ...p.slice(2)], null, 37.91],
    box(-255.24, 1247.97, -242.01, 1267.61, 35.22, 37.89),
    box(-242.01, 1247.97, -202.02, 1267.61, 35.22, 36.53),
    box(-244.96, 1268.01, -208.17, 1277.38, 37.91, 42.38),
    // Shade above the entrance court. Leave the paving open underneath.
    [
      [
        a(-240.81, 1295.23),
        a(-240.87, 1313.11),
        a(-237.84, 1313.11),
        a(-237.76, 1299.39),
        a(-216.07, 1299.39),
        a(-216.07, 1313.37),
        a(-214.05, 1313.37),
        a(-213.96, 1295.39),
      ],
      32.91,
      33.31,
    ],
  ]
}
export function lavacaEastPlates(b: Building): Plate[] {
  if (b.id === lavacaApartments) return homes(b.p)
  if (b.id === lavacaOffices) return offices(b.p)
  if (b.id === lavacaEnclosure) return [[b.p, null, 13.68]]
  return []
}
export function lavacaFixtures(id: string): Building[] {
  if (id !== lavacaOffices) return []
  return trees.map(([u, v], i) => ({
    id: 'lavaca-bed-' + i,
    p: rect(u - 1.56, v - 1.35, u + 1.56, v + 1.35),
    h: 0.48,
  }))
}
