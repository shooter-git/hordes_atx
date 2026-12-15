import { avenue } from './avenuePlan'
import type { Building, Point } from './world'

export const residenceId = 'osm-55932516',
  placeId = 'osm-231125471',
  innId = '718665',
  pubId = 'osm-1032979883',
  conventionId = '652515',
  clinicId = '612572'

export type BrazosPlate = [Point[], number | null, number]
function plate(uv: Point[], base: number | null, top: number): BrazosPlate {
  return [uv.map(([u, v]) => avenue(u, v)), base, top]
}
function rect(u: number, v: number, U: number, V: number, base: number | null, top: number): BrazosPlate {
  return plate(
    [
      [u, v],
      [u, V],
      [U, V],
      [U, v],
    ],
    base,
    top
  )
}

// Recess the vehicle bays, keeping the through alleys completely outside.
// A roof plate above each notch continues the occupied facade over the opening.
export const residence = [
  plate(
    [
      [108.6, 1125.32],
      [108.6, 1149.9],
      [117.4, 1149.9],
      [117.4, 1157.45],
      [108.6, 1157.45],
      [108.6, 1161.9],
      [150.3, 1161.9],
      [150.3, 1125.32],
    ],
    null,
    18.82
  ),
  rect(108.6, 1125.32, 150.3, 1161.9, 18.82, 47.85),
  rect(109.92, 1126.2, 149.85, 1160.36, 47.85, 162.25),
  rect(116.9, 1128.24, 149.3, 1159.84, 162.25, 169.99),
]
export const place = [
  plate(
    [
      [150.35, 1125.56],
      [150.35, 1162.26],
      [191.27, 1162.26],
      [191.27, 1157.38],
      [182.12, 1157.38],
      [182.12, 1149.42],
      [191.27, 1149.42],
      [191.27, 1125.56],
    ],
    null,
    18.22
  ),
  rect(150.35, 1125.56, 191.27, 1162.26, 18.22, 32.39),
  rect(150.64, 1145.38, 167.18, 1153.99, 32.39, 35.93),
  plate(
    [
      [150.43, 1125.56],
      [150.43, 1145.31],
      [173.88, 1145.31],
      [173.88, 1163.05],
      [191.27, 1163.05],
      [191.27, 1125.56],
    ],
    32.39,
    67.16
  ),
  rect(150.52, 1125.67, 156.04, 1131.72, 67.16, 70.66),
  rect(174.4, 1131.14, 182.88, 1140.1, 67.16, 71.12),
  rect(174.1, 1157.5, 177.13, 1162.19, 67.16, 71.38),
  rect(187.56, 1126.29, 191.19, 1136.69, 67.16, 74.16),
]

// Two-storey public house and one-storey neighbor enclose the shared patio.
// Its north boundary is clipped against the old municipal kitchen projection.
export const pub = [
  plate(
    [
      [107.72, 1168.68],
      [107.72, 1183.61],
      [126.76, 1183.61],
      [126.76, 1181.6],
      [136.29, 1181.6],
      [136.29, 1168.68],
    ],
    null,
    21.85
  ),
]
export const pubCourt = rect(107.79, 1183.64, 126.83, 1190.13, null, 13.62)
export const inn = [
  rect(136.58, 1168.84, 191.25, 1206.27, null, 19.06),
  rect(136.58, 1168.84, 151.13, 1187.84, 19.06, 20.51),
  rect(151.13, 1168.84, 165.39, 1187.84, 19.06, 24.17),
  rect(136.58, 1187.84, 165.39, 1206.27, 19.06, 21.93),
  rect(151.5, 1188.02, 164.13, 1193.31, 21.93, 27.62),
  rect(171.24, 1169.02, 191.21, 1206.22, 19.06, 58.28),
  rect(175.45, 1183.59, 181.28, 1192.52, 58.28, 63.53),
  rect(183.08, 1170.88, 187.48, 1174.14, 58.28, 61.21),
  rect(171.24, 1169.02, 191.21, 1170.62, 58.28, 62.38),
  rect(171.24, 1204.68, 191.21, 1206.22, 58.28, 62.38),
  rect(191.25, 1168.96, 195.52, 1206.22, 18.85, 19.61),
  rect(108.07, 1190.18, 126.95, 1206.56, null, 18.35),
  rect(126.95, 1181.75, 136.58, 1206.56, null, 19.11),
]
export const innPool = rect(156.8, 1172.78, 159.87, 1184.69, 24.17, 24.36)

// City driveways 599543 / 726014 / 498734. The north corners of the
// convention garage are both re-entrant. The north alley stays open.
export const convention = [
  plate(
    [
      [106.16, 1238.33],
      [106.16, 1254.52],
      [117.53, 1254.52],
      [117.53, 1262.67],
      [106.16, 1262.67],
      [106.16, 1271.43],
      [114.6, 1271.43],
      [114.6, 1270.88],
      [191.38, 1270.88],
      [191.38, 1262.68],
      [180.35, 1262.68],
      [180.35, 1254.28],
      [191.38, 1254.28],
      [191.38, 1238.93],
      [185.66, 1238.93],
      [185.66, 1232.67],
      [112.45, 1232.67],
      [112.45, 1238.33],
    ],
    null,
    16.67
  ),
  plate(
    [
      [106.16, 1238.33],
      [106.16, 1271.43],
      [114.6, 1271.43],
      [114.6, 1270.88],
      [191.38, 1270.88],
      [191.38, 1238.93],
      [185.66, 1238.93],
      [185.66, 1232.67],
      [112.45, 1232.67],
      [112.45, 1238.33],
    ],
    16.67,
    44.57
  ),
  rect(106.28, 1264.89, 114.46, 1271.32, 44.57, 50.01),
  rect(187.88, 1265.02, 191.29, 1270.78, 44.57, 47.47),
]
export const clinic = [
  plate(
    [
      [106.06, 1277.38],
      [106.06, 1282.58],
      [117.71, 1282.58],
      [117.71, 1295.15],
      [106.06, 1295.15],
      [106.06, 1312.62],
      [191.42, 1312.62],
      [191.42, 1292.56],
      [179.91, 1292.56],
      [179.91, 1283.93],
      [191.42, 1283.93],
      [191.42, 1277.38],
    ],
    null,
    16.73
  ),
  rect(106.06, 1277.38, 191.42, 1312.62, 16.73, 39.91),
  rect(120.15, 1281.73, 140.52, 1285.78, 39.91, 44.64),
  rect(106.46, 1309.16, 115.85, 1312.55, 39.91, 44.28),
  rect(188.85, 1308.98, 191.22, 1312.52, 39.91, 42.27),
]

const lots = new Map<string, BrazosPlate[]>([
  [residenceId, residence],
  [placeId, place],
  [pubId, pub],
  [innId, inn],
  [conventionId, convention],
  [clinicId, clinic],
])
export const isBrazosPair = (id: string) => lots.has(id)
export function brazosPairPlates(b: Building): BrazosPlate[] {
  return lots.get(b.id) ?? []
}
