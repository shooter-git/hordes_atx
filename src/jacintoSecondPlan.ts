import { avenue } from './avenuePlan'
import { lot, rectangle as rect } from './brazosSixthPlan'
import type { BrazosPlate } from './brazosPairPlan'
import type { Building } from './world'

export const hotelId = '612352',
  clearedId = '596899',
  counterId = '611992',
  arcadeId = '548918',
  westId = '551482',
  eastId = '504868'
export const hotel = [
  lot(
    [
      [216.04, 1277.57],
      [216.04, 1302.03],
      [226.18, 1302.03],
      [226.18, 1305.36],
      [216.04, 1305.36],
      [216.04, 1315.58],
      [268.63, 1315.58],
      [268.63, 1313.34],
      [299.42, 1313.34],
      [299.42, 1276.57],
      [270.68, 1276.57],
      [270.68, 1277.57],
    ],
    null,
    18.31
  ),
  lot(
    [
      [216.04, 1277.57],
      [216.04, 1315.58],
      [268.63, 1315.58],
      [268.63, 1317.42],
      [303.64, 1317.42],
      [303.64, 1276.57],
      [270.68, 1276.57],
      [270.68, 1277.57],
    ],
    18.31,
    56.54
  ),
  rect(267.26, 1278.34, 299.42, 1317.34, 56.54, 129.64),
  rect(224.43, 1279.17, 256.27, 1288.63, 56.54, 61.02),
]
export const pool = rect(227.51, 1300.32, 251.17, 1310.66, 56.54, 56.91)
export const jacintoSecondLanding = { point: avenue(283.68, 1290.15), y: 129.64 }
export const counter = [
  lot(
    [
      [215.06, 1231.57],
      [215.06, 1270.93],
      [229.5, 1270.93],
      [229.5, 1266.72],
      [245.25, 1266.72],
      [245.25, 1244.21],
      [244.43, 1244.21],
      [244.43, 1239],
      [241.68, 1239],
      [241.68, 1231.57],
    ],
    null,
    17.27
  ),
  rect(224.12, 1236.12, 227.31, 1239.43, 17.27, 18.75),
]
export const arcade = [
  lot(
    [
      [216.49, 1183.82],
      [216.49, 1207.44],
      [258.28, 1207.44],
      [258.28, 1184.22],
      [255.62, 1184.22],
      [255.62, 1181.18],
      [239.01, 1181.18],
      [239.01, 1183.82],
    ],
    null,
    18.86
  ),
  rect(258.28, 1168.36, 280.09, 1207.58, null, 18.97),
  rect(280.09, 1168.36, 299.63, 1199.15, null, 18.97),
  rect(217.16, 1189.55, 221.13, 1204.63, 18.86, 21.38),
  rect(288.39, 1172.31, 295.47, 1181.94, 18.97, 20.48),
]
export const west = [
  lot(
    [
      [216.63, 1128.44],
      [216.63, 1161.8],
      [244.26, 1161.8],
      [244.26, 1158.78],
      [248.98, 1158.78],
      [248.98, 1133.85],
      [244.26, 1133.85],
      [244.26, 1128.44],
    ],
    null,
    20.99
  ),
  rect(234.65, 1147.66, 239.74, 1151.46, 20.99, 23.25),
]
export const east = [
  lot(
    [
      [259.16, 1127.81],
      [259.16, 1162.3],
      [271.63, 1162.3],
      [271.63, 1157.36],
      [278.04, 1157.36],
      [278.04, 1161.95],
      [285.39, 1161.95],
      [285.39, 1127.81],
    ],
    null,
    19.02
  ),
  rect(285.39, 1127.81, 300.11, 1161.95, null, 18.3),
  rect(285.39, 1123.4, 301.31, 1127.81, 15.97, 16.22),
  rect(260.98, 1124.81, 263.79, 1132.12, null, 22.05),
  rect(281.64, 1126.78, 283.59, 1140.81, null, 23.62),
  rect(298.31, 1129.66, 300.11, 1154.43, 18.3, 22.54),
]
// Outer posts around the open dining gallery. Furniture remains behind
// the seating strip, leaving circulation at the window line and outer edge.
export const galleryPosts = Array.from({ length: 6 }, (_, i) => [
  rect(268.86 + i * 5.996, 1317.0, 269.15 + i * 5.996, 1317.3, null, 18.31),
  rect(303.22, 1276.84 + i * 7.192, 303.52, 1277.13 + i * 7.192, null, 18.31),
]).flat()
const seats = rect(269.79, 1314.78, 298.09, 1315.96, null, 13.03)
const plans = new Map<string, BrazosPlate[]>([
  [hotelId, [...hotel, ...galleryPosts, seats]],
  [clearedId, []],
  [counterId, counter],
  [arcadeId, arcade],
  [westId, west],
  [eastId, east],
])
export const isJacintoSecond = (id: string) => plans.has(id)
export const jacintoSecondStatus = (id: string) =>
  id === clearedId ? 'demolished' : plans.has(id) ? 'standing' : undefined
export const jacintoSecondHeight = (id: string) =>
  id === clearedId ? 0 : id === hotelId ? 117.7 : undefined
export function jacintoSecondPlates(b: Building): BrazosPlate[] {
  return plans.get(b.id) ?? []
}
