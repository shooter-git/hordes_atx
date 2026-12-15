import { avenue } from './avenuePlan'
import { setbacks } from './roofPlan'
import type { Building, Point } from './world'

export const officesId = '505100',
  loftsId = '503010'
export const isFifthEast = (id: string) => id === officesId || id === loftsId
export type FifthPlate = [Point[], number | null, number]

function rect(x: number, z: number, X: number, Z: number) {
  return [avenue(x, z), avenue(x, Z), avenue(X, Z), avenue(X, z)]
}

// The original podium crossed two properties. Keep the surveyed tower and
// both elevator roofs in world coordinates. Split the glass office to its
// south at the overhang and at the recessed L-shaped terrace.
function offices(): FifthPlate[] {
  const [roof, shoulder, tower, cap, crown] = setbacks[officesId]
  return [
    [rect(-17.3, 795.46, 30.74, 839.91), null, 23.4],
    [tower.p!, 23.4, tower.top],
    [shoulder.p!, 23.4, shoulder.top],
    [cap.p!, tower.top, cap.top],
    [crown.p!, cap.top, crown.top],
    [
      [avenue(-17.6, 839.91), avenue(-17.6, 880.15), avenue(30, 880.15), avenue(30.74, 839.91)],
      null,
      22.8,
    ],
    [
      [avenue(-18.48, 839.91), avenue(-18.48, 881.05), avenue(30, 881.05), avenue(30.74, 839.91)],
      22.8,
      34.57,
    ],
    [
      [
        avenue(-18.48, 839.91),
        avenue(-18.48, 881.05),
        avenue(30, 881.05),
        avenue(30.74, 839.91),
        avenue(28.65, 839.91),
        avenue(28.65, 859.37),
        avenue(17.08, 859.37),
        avenue(17.08, 850.9),
        avenue(5.24, 850.9),
        avenue(5.24, 839.91),
      ],
      34.57,
      roof.top,
    ],
    [rect(4.2, 852.32, 16.25, 860.78), roof.top, 41.47],
    [rect(25.6, 868.55, 29.9, 873.94), roof.top, 41.51],
    [rect(-5.2, 844.4, -2.2, 856.52), roof.top, 40.73],
  ]
}

// Surveyed changes of slope. s advances south on the older deck, east
// on the southern one. Heights pair the first and last section per strip.
export const northStrips = [
  [37.4, 55.95, 797.3, 804, 41.8, 41.8],
  [37.4, 55.95, 804, 834.58, 41.8, 39.75],
  [37.4, 55.95, 834.58, 845.3, 42.58, 41.79],
  [55.95, 75.16, 797.3, 804, 41.8, 41.8],
  [55.95, 75.16, 804, 817.25, 41.8, 42.6],
  [55.95, 75.16, 817.25, 845.3, 39.8, 41.79],
  [75.16, 86.2, 797.3, 835, 42.51, 42.51],
  [75.16, 86.2, 835, 845.3, 41.79, 41.79],
  [37.4, 86.2, 845.3, 852.6, 41.79, 41.79],
]
export const southStrips = [
  [36.45, 55.5, 852.6, 881.3, 43.99, 43.99],
  [55.5, 71.9, 852.6, 862, 41.46, 42.92],
  [55.5, 71.9, 862, 881.3, 43.99, 42.92],
  [71.9, 86.67, 852.6, 881.3, 42.92, 42.92],
]
export const loftBase = 23.45
function garages(): FifthPlate[] {
  const plates: FifthPlate[] = [
    [rect(37.4, 797.3, 86.2, 852.6), null, 39.7],
    [rect(36.45, 852.6, 86.67, 881.3), null, 41.4],
    [rect(37.53, 874.34, 45, 881.3), 43.99, 49.9],
    [rect(82.52, 874.78, 86.67, 880.9), 42.92, 46.82],
    [rect(37.4, 797.3, 41.4, 801.84), 41.8, 44.5],
    [rect(78.4, 835.5, 81, 841.33), 41.79, 44.41],
    [rect(76.02, 795.76, 86.2, 797.3), loftBase, 38.7],
    [rect(86.2, 797.8, 87.74, 834.06), loftBase, 38.7],
  ]
  for (const [x, X, z, Z, a, b] of northStrips) plates.push([rect(x, z, X, Z), 39.7, (a + b) / 2])
  for (const [x, X, z, Z, a, b] of southStrips) plates.push([rect(x, z, X, Z), 41.4, (a + b) / 2])
  return plates
}
export function fifthEastPlates(b: Building): FifthPlate[] {
  if (b.id === officesId) return offices()
  if (b.id === loftsId) return garages()
  return []
}
