import { lot, rectangle as rect } from './brazosSixthPlan'
import type { BrazosPlate } from './brazosPairPlan'
import type { Building } from './world'

export const northId = '549629',
  southId = '617611',
  westId = '466030',
  eastId = '677163'
// West and east lot limits, rear, street face, roof, address indicator.
// Split the former warehouses at measured changes of roof level.
export const north = [
  [219.15, 226.02, 743.09, 772.94, 26.86, 300],
  [226.02, 232.57, 743.09, 773.17, 26.52, 302],
  [232.57, 238.96, 733.44, 773.17, 26.52, 304],
  [238.96, 246.71, 733.44, 773.17, 26.3, 306],
  [246.71, 260.98, 733.44, 772.66, 27.43, 310],
  [260.98, 267.78, 744.84, 772.53, 23.24, 314],
  [267.78, 275.42, 739.23, 772.33, 28.4, 316],
  [275.42, 288.55, 733.74, 772.22, 28.43, 320],
  [288.55, 303.79, 744.99, 773.26, 26.31, 324],
]
export const south = [
  [218.42, 225.01, 824.97, 796.66, 27.03, 301],
  [225.01, 232.31, 824.97, 796.66, 27.03, 303],
  [232.31, 239.33, 828.16, 796.92, 25.47, 305],
  [239.33, 246.67, 835.72, 796.92, 23.06, 309],
  [246.67, 253.68, 835.83, 796.92, 22.86, 311],
  [253.68, 257.64, 829.72, 796.92, 22.97, 311],
  [257.64, 261.02, 834.38, 796.92, 22.91, 313],
  [261.02, 267.41, 834.38, 796.92, 24.57, 315],
  [267.41, 274.93, 834.38, 796.92, 24.56, 317],
  [274.93, 282.51, 835.71, 796.53, 25.66, 319],
  [282.51, 292.42, 835.79, 796.61, 25.93, 321],
  [292.42, 303.09, 835.87, 796.71, 26.57, 325],
]
export const upper = north.map(([u, U, a, b, h]) => rect(u, a, U, b, null, h))
export const lower = south.map(([u, U, a, b, h]) => rect(u, b, U, a, null, h))
export const northRear = [
  rect(219.15, 733.32, 232.57, 743.09, null, 28.77),
  rect(288.55, 734.21, 306.46, 744.99, null, 23.61),
]
// The northern shed pitches east. Its plate uses the high edge.
export const shed = rect(269.76, 736.06, 275.42, 739.23, null, 25.58)
export const alleySteps = [
  rect(232.31, 828.16, 233.02, 830.11, null, 23.95),
  rect(233.02, 828.16, 234.54, 830.11, null, 21.43),
  rect(234.54, 828.16, 237.01, 830.11, null, 20.8),
]
export const southRear = rect(218.84, 824.97, 232.31, 835.73, null, 22.76)
export const southShades = [
  rect(219.28, 793.74, 232.28, 796.66, 21.84, 22.11),
  rect(232.46, 794.82, 254.2, 796.92, 20.66, 20.91),
  rect(254.21, 795.39, 274.61, 796.92, 20.98, 21.27),
]
export const northShades = [
  rect(247.65, 772.66, 257.35, 774.55, 21.96, 22.26),
  rect(261.36, 772.53, 267.67, 775.01, 21.92, 22.27),
  rect(282.38, 772.22, 288.53, 775.61, 22.71, 23.75),
]
export const west = [
  rect(218.54, 842.81, 260.01, 881.16, null, 35.33),
  rect(218.54, 842.81, 237.82, 862.61, 35.33, 82.87),
  rect(218.54, 862.61, 260.01, 881.16, 35.33, 78.76),
  rect(218.77, 843.02, 227.96, 862.61, 82.87, 86.71),
  rect(218.77, 862.61, 235.84, 874.71, 78.76, 86.78),
  rect(238.92, 866.93, 257.11, 871.54, 78.76, 82.86),
  rect(235.64, 881.16, 251.32, 884.72, 21.38, 21.98),
]
export const pool = rect(237.88, 873.48, 255.93, 879.19, 78.76, 79.13)
export const east = [
  lot(
    [
      [266.15, 842.32],
      [266.15, 857.54],
      [274.61, 857.54],
      [274.61, 881.74],
      [302.46, 881.74],
      [302.46, 842.32],
    ],
    null,
    21.19
  ),
  rect(274.61, 857.54, 302.46, 881.74, 21.19, 21.99),
  rect(298.16, 873.52, 301.43, 878.12, 21.99, 23.46),
]
const plans = new Map<string, BrazosPlate[]>([
  [westId, west],
  [eastId, east],
  [northId, [...upper, ...northRear, ...northShades, shed]],
  [southId, [...lower, southRear, ...southShades, ...alleySteps]],
])
export const isJacintoSixth = (id: string) => plans.has(id)
export const jacintoSixthPlates = (b: Building): BrazosPlate[] => plans.get(b.id) ?? []
