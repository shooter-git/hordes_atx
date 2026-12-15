import { lot, rectangle } from './brazosSixthPlan'
import type { BrazosPlate } from './brazosPairPlan'
import type { Building } from './world'

export const centreId = '677777',
  churchId = '612995',
  pairId = '716578',
  motorId = '590770',
  ninthId = '512794'
export const centre = [
  lot(
    [
      [120.63, 578.31],
      [111.85, 586.89],
      [111.73, 630.14],
      [143.87, 662.43],
      [186.79, 662.68],
      [195.88, 654.64],
      [195.65, 584.47],
      [189.98, 579.46],
    ],
    null,
    88.11
  ),
  lot(
    [
      [121.46, 583.31],
      [117.21, 587.65],
      [117.21, 622.08],
      [152.92, 657.09],
      [185.43, 657.09],
      [190.57, 652],
      [190.57, 588.58],
      [185.45, 583.31],
    ],
    88.11,
    91.31
  ),
  lot(
    [
      [119.21, 603.41],
      [119.21, 621.51],
      [155.65, 657.09],
      [167.52, 657.09],
      [167.52, 655.2],
      [153.53, 641.24],
      [153.53, 625.48],
      [138.06, 625.48],
      [127.05, 614.31],
      [127.05, 605.79],
    ],
    91.31,
    93.81
  ),
  rectangle(138.15, 625.48, 152.59, 636.2, 93.81, 94.82),
  rectangle(177.11, 602.3, 190.57, 622.77, 91.31, 93.98),
  rectangle(177.82, 609.19, 185.58, 619.78, 93.98, 96.52),
]
export const pair = [
  rectangle(112.79, 469.71, 140.94, 485.37, null, 63.77),
  rectangle(112.79, 485.37, 140.94, 509.26, null, 63.61),
  rectangle(140.94, 499.93, 153.2, 509.26, null, 35.66),
  rectangle(113.39, 480.8, 126.47, 485.37, 63.77, 69.49),
  rectangle(113.39, 485.37, 127.33, 491.55, 63.61, 68.35),
  rectangle(138.83, 502.82, 140.94, 509.26, 63.61, 66.07),
]
export const motor = [
  lot(
    [
      [169.21, 515.5],
      [169.21, 554.08],
      [169.85, 554.08],
      [169.85, 543.6],
      [183.25, 543.6],
      [183.25, 554.08],
      [196.66, 554.08],
      [196.66, 515.5],
    ],
    null,
    32.16
  ),
  rectangle(169.21, 515.5, 196.66, 534.9, 32.16, 49.58),
  rectangle(169.21, 534.9, 196.66, 554.08, 32.16, 51.11),
  rectangle(182.68, 517.27, 185.44, 522.72, 49.58, 52.15),
]
export const ninth = [
  lot(
    [
      [169, 475.75],
      [169, 509.22],
      [196.56, 509.22],
      [196.56, 475.75],
      [194.7, 475.75],
      [194.7, 470.21],
      [176.79, 470.21],
      [176.79, 475.75],
    ],
    null,
    46.66
  ),
  rectangle(176.79, 470.21, 194.7, 478.12, 46.66, 48.38),
  // Keep both surveyed crossing bands clear of the lane below.
  rectangle(180.27, 509.22, 182.64, 515.5, 33.91, 34.61),
  rectangle(180.27, 509.22, 182.64, 515.5, 39.96, 42.59),
]
// The cross gables have sloping skins over the eave-level collision footprint.
export const church = [
  rectangle(114.97, 514.99, 128.19, 555.04, null, 38.36),
  rectangle(111.45, 514.99, 114.97, 537.85, null, 38.36),
  rectangle(128.19, 514.99, 152.17, 526.37, null, 38.36),
  rectangle(152.17, 514.99, 164.35, 543.54, null, 38.36),
  rectangle(128.19, 526.37, 130.84, 537.86, null, 38.36),
  rectangle(128.19, 546.13, 135.97, 553.61, null, 37.28),
]
const plans = new Map<string, BrazosPlate[]>([
  [centreId, centre],
  [churchId, church],
  [motorId, motor],
  [pairId, pair],
  [ninthId, ninth],
])
export const isBrazosEighth = (id: string) => plans.has(id)
export function brazosEighthPlates(b: Building): BrazosPlate[] {
  return plans.get(b.id) ?? []
}
