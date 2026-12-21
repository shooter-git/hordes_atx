import { avenue } from './avenuePlan'
import type { BrazosPlate } from './brazosPairPlan'
import type { Building, Point } from './world'
export const loftId = '530183',
  hallId = '699336',
  yardId = '623539',
  parkingId = '675735',
  whitleyId = '593096'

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
// Party lines of the five loft warehouses and the taller San Jacinto end.
// Only the roof seam at the west pair is interpolated.
const breaks = [110.1, 124.06, 138.32, 152.29, 165.45, 179.65, 193.91]
export const warehouses = [24.72, 24.67, 26.36, 25.64, 25.51, 34.57].map((h, i) => {
  const u = breaks[i],
    U = breaks[i + 1],
    v = 905.37 + 0.106 * i
  return rect(u, v, U, 944.15 + 0.08 * i, null, h)
})
export const hallBase = rect(109.17, 951.21, 150.78, 989.14, null, 20.95)
export const hallCover = rect(114.87, 959.59, 138.32, 982.73, 26.83, 27.21)
export const service = rect(111.9, 952.04, 129.82, 958.48, 20.95, 22.66)
export const office = [
  plate(
    [
      [150.78, 972.82],
      [150.78, 988.44],
      [193.87, 988.44],
      [193.87, 976.33],
      [161.54, 976.33],
      [161.54, 973.19],
    ],
    null,
    27.94
  ),
  rect(185.84, 969.42, 193.87, 976.33, null, 20.54),
  rect(159.44, 979.81, 166.4, 982.42, 27.94, 29.78),
]

// 201 East Fourth. Each longitudinal section has its own ridge. The
// stepped opening between them remains continuous to the east court.
export const yardSections = [
  [114.05, 1013.44, 147.05, 1020.7, 24.06, 27.63],
  [148.88, 1013.68, 181.51, 1021.7, 23.86, 27.42],
  [109.11, 1024.37, 169.65, 1032.09, 24.01, 26.94],
  [109.11, 1032.09, 193.8, 1039.52, 23.9, 27.42],
  [181.51, 1014.19, 193.8, 1032.09, 23.95, 27.16],
  [109.11, 1020.7, 115.36, 1024.37, 23.89, 25.13],
]
export const yard = yardSections.map(([u, v, U, V, , h]) => rect(u, v, U, V, null, h))
// Two raised roof projections measured over the interior passage. The
// ground outline and circulation between the wings remain independent.
export const yardEaves = [
  rect(128.61, 1019.28, 142.62, 1022.73, 23.91, 24.98),
  rect(149.75, 1020.06, 169.78, 1023.0, 23.72, 24.86),
]
// An open canopy, not a solid wall between the drive and alley.
export const parking = Array.from({ length: 15 }, (_, i) => {
  const x = 109.21 + 5.93 * i
  return rect(x - 0.101, 1049.67, x + 0.101, 1049.95, null, 17.25)
})
export const canopy = rect(108.87, 1046.75, 192.73, 1052.51, 17.25, 17.58)
export const tower = [
  plate(
    [
      [109.5, 1060.71],
      [109.5, 1095.52],
      [109.82, 1096.46],
      [110.44, 1097.12],
      [111.35, 1097.57],
      [112.22, 1097.71],
      [192.91, 1098.78],
      [192.91, 1084.92],
      [193.11, 1084.92],
      [193.11, 1074.31],
      [183.3, 1074.31],
      [183.3, 1064.39],
      [193.11, 1064.39],
      [193.11, 1061.23],
      [190.84, 1061.23],
      [190.84, 1059.23],
      [171.25, 1059.23],
      [171.25, 1061.36],
      [138.68, 1061.36],
      [138.68, 1058.76],
      [114.74, 1058.76],
      [114.74, 1060.71],
    ],
    null,
    19.72
  ),
  plate(
    [
      [109.5, 1060.71],
      [109.5, 1095.52],
      [109.82, 1096.46],
      [110.44, 1097.12],
      [111.35, 1097.57],
      [112.22, 1097.71],
      [192.91, 1098.78],
      [192.91, 1084.92],
      [193.11, 1084.92],
      [193.11, 1061.23],
      [190.84, 1061.23],
      [190.84, 1059.23],
      [171.25, 1059.23],
      [171.25, 1061.36],
      [138.68, 1061.36],
      [138.68, 1058.76],
      [114.74, 1058.76],
      [114.74, 1060.71],
    ],
    19.72,
    32.91
  ),
  plate(
    [
      [109.62, 1060.88],
      [109.62, 1086.36],
      [169.81, 1086.36],
      [169.81, 1098.36],
      [191.96, 1098.36],
      [191.96, 1061.53],
      [190.72, 1061.53],
      [190.72, 1059.47],
      [171.47, 1059.47],
      [171.47, 1062.14],
      [138.52, 1062.14],
      [138.52, 1058.94],
      [114.96, 1058.94],
      [114.96, 1060.88],
    ],
    32.91,
    69.44
  ),
  rect(114.31, 1084.66, 136.95, 1086.28, 69.44, 73.58),
  rect(114.31, 1061.11, 116.02, 1084.66, 69.44, 73.56),
  rect(135.19, 1061.11, 136.95, 1084.66, 69.44, 73.52),
  rect(124.52, 1066.33, 130.88, 1075.36, 69.44, 72.78),
  rect(169.99, 1073.95, 177.13, 1078.92, 69.44, 72.39),
]
export const towerPool = rect(119.34, 1089.32, 136.49, 1094.52, 32.91, 33.17)
const plots = new Map<string, BrazosPlate[]>([
  [loftId, warehouses],
  [hallId, [hallBase, hallCover, service, ...office]],
  [yardId, [...yard, ...yardEaves]],
  [parkingId, [canopy, ...parking]],
  [whitleyId, tower],
])
export const isBrazosNorth = (id: string) => plots.has(id)
export function brazosNorthPlates(b: Building): BrazosPlate[] {
  return plots.get(b.id) ?? []
}
