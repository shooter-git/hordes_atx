import { lot, rectangle } from './brazosSixthPlan'
import type { BrazosPlate } from './brazosPairPlan'
import type { Building } from './world'

export const towerId = '465188',
  cathedralId = '657311',
  officeId = '613254',
  kioskId = '654648',
  classicalId = '675955',
  annexId = '676151'

export const tower = [
  lot(
    [
      [126.17, 407.95],
      [126.17, 447.43],
      [197.29, 447.43],
      [197.29, 420.45],
      [187.07, 420.45],
      [187.07, 410.55],
      [197.29, 410.55],
      [197.29, 407.95],
    ],
    null,
    36.67
  ),
  rectangle(126.17, 407.05, 197.29, 447.43, 36.67, 66.54),
  rectangle(131.62, 407.05, 192.14, 447.43, 66.54, 78.55),
  rectangle(133.51, 407.05, 190.24, 447.43, 78.55, 91.34),
  rectangle(135.71, 410.03, 188.06, 445.01, 91.34, 94.7),
  rectangle(136.01, 419.67, 187.55, 432.29, 94.7, 98.51),
  rectangle(136.88, 423.46, 149.49, 430.44, 98.51, 104.51),
]
// USGS facade returns start near v363.1 on the projections. The footprint at
// v361.8 includes the landing. Set the wall behind the projecting stone.
export const cathedralFace = 363.46
export const cathedral = [
  // Main nave, apse and east bell tower. The raised diagonal roofs are
  // separate meshes resting at these eaves.
  lot(
    [
      [112.81, cathedralFace],
      [112.81, 395.89],
      [129.08, 395.89],
      [129.08, 369.85],
      [126.43, 369.85],
      [126.43, cathedralFace],
    ],
    null,
    44.02
  ),
  rectangle(113.54, 395.89, 134.09, 401.47, null, 39.6),
  rectangle(126.43, cathedralFace, 132.28, 369.85, null, 51.91),
  rectangle(132.28, 365.63, 147.37, 369.31, null, 41.44),
  rectangle(133.8, 369.31, 144.79, 390.31, null, 41.44),
  rectangle(147.37, 362.86, 197.07, 373.09, null, 42.12),
  rectangle(164.63, 373.09, 175.69, 379.36, null, 41.88),
  rectangle(157.06, 379.36, 173.07, 393.06, null, 41.59),
  rectangle(173.07, 379.36, 175.69, 392.19, null, 39.87),
  rectangle(175.69, 373.09, 191.99, 389.18, null, 41.23),
  rectangle(175.69, 389.18, 191.11, 394.09, null, 41.86),
  rectangle(191.99, 373.09, 197.03, 375.83, null, 42.04),
  // Lower returns beside the bell tower, separate from the high nave.
  // The north porch only has sparse returns, around 41 m above the datum.
  rectangle(132.28, 359.77, 137.37, 365.63, null, 40.89),
  rectangle(130.53, 369.31, 133.8, 373.46, null, 35.34),
  // The bell chamber continues the tower above the nave.
  rectangle(126.43, cathedralFace, 132.28, 369.85, 51.91, 63.09),
]
export const rudder = [
  rectangle(115.71, 255.13, 151.24, 291.21, null, 54.66),
  rectangle(129.39, 267.87, 139.17, 271.4, 54.66, 58.59),
  rectangle(116.54, 287.88, 120.34, 291.21, 54.66, 58.86),
  rectangle(133.82, 286.19, 136.24, 289.42, 54.66, 59.19),
]
export const annex = [
  lot(
    [
      [158.85, 252.83],
      [158.85, 274.17],
      [196.9, 274.17],
      [196.9, 271.08],
      [198.06, 271.08],
      [198.06, 252.83],
    ],
    null,
    50.51
  ),
  lot(
    [
      [158.85, 274.17],
      [158.85, 286.71],
      [164.32, 286.71],
      [164.32, 292.06],
      [164.59, 292.06],
      [164.59, 283.65],
      [170.33, 283.65],
      [170.33, 292.06],
      [178.84, 292.06],
      [178.84, 274.17],
    ],
    null,
    37.26
  ),
  lot(
    [
      [158.85, 274.17],
      [158.85, 286.71],
      [164.32, 286.71],
      [164.32, 292.06],
      [178.84, 292.06],
      [178.84, 274.17],
    ],
    37.26,
    39.24
  ),
  rectangle(178.84, 274.17, 196.9, 292.06, null, 41.68),
  rectangle(170.93, 263.13, 178.71, 274.17, 50.51, 54.94),
]
export const offices = [
  lot(
    [
      [115.03, 306.66],
      [129.44, 318.69],
      [126.61, 322.39],
      [129.96, 324.96],
      [132.67, 321.4],
      [146.65, 333.07],
      [168.11, 329.31],
      [168.78, 333.11],
      [174.12, 332.17],
      [173.46, 328.38],
      [196.09, 324.42],
      [181.43, 312.17],
      [171.73, 304.17],
      [164.69, 297.96],
    ],
    null,
    59.51
  ),
  lot(
    [
      [136.81, 307.11],
      [152.56, 322.86],
      [177.08, 319.38],
      [180.33, 315.11],
      [163.47, 300.91],
    ],
    59.51,
    64.09
  ),
  lot(
    [
      [171.73, 304.17],
      [181.43, 312.17],
      [185.47, 307.49],
      [189.95, 298.88],
      [177.44, 298.7],
    ],
    null,
    38.54
  ),
]
export const kiosk = lot(
  [
    [195.47, 326.67],
    [188.3, 330.87],
    [190.76, 335.07],
    [195.04, 332.57],
    [193.73, 330.34],
    [196.62, 328.66],
  ],
  null,
  37.69
)
// The jambs flare towards the street. Keep the centre open all the way
// to the door, without letting a walker pass through a projecting plinth.
const jambs = [
  lot(
    [
      [118.565, 362.93],
      [118.565, cathedralFace],
      [120.47, cathedralFace],
      [120.47, 363.15],
      [119.92, 362.65],
      [118.91, 362.65],
      [118.91, 362.93],
    ],
    null,
    36.76
  ),
  lot(
    [
      [122.99, 363.15],
      [122.99, cathedralFace],
      [124.895, cathedralFace],
      [124.895, 362.93],
      [124.55, 362.93],
      [124.55, 362.65],
      [123.54, 362.65],
    ],
    null,
    36.76
  ),
]
const plans = new Map<string, BrazosPlate[]>([
  [towerId, tower],
  [cathedralId, [...cathedral, ...jambs]],
  [officeId, offices],
  [classicalId, rudder],
  [annexId, annex],
  [kioskId, [kiosk]],
])
export const isBrazosTenth = (id: string) => plans.has(id)
export function brazosTenthPlates(b: Building): BrazosPlate[] {
  return plans.get(b.id) ?? []
}
