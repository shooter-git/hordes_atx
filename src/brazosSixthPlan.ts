import { avenue } from './avenuePlan'
import type { BrazosPlate } from './brazosPairPlan'
import type { Building, Point } from './world'

export const hotelId = '527903',
  northId = '566651',
  southId = '588427',
  annexId = '654878',
  seventhId = '697223'

export function lot(uv: Point[], base: number | null, top: number): BrazosPlate {
  return [uv.map(([u, v]) => avenue(u, v)), base, top]
}
export function rectangle(u: number, v: number, U: number, V: number, base: number | null, top: number) {
  return lot(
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
const hotelRim: Point[] = [
  [110.18, 845.73],
  [110.18, 880.55],
  [193.38, 880.55],
  [193.38, 842.48],
  [171.46, 842.48],
  [171.46, 843.81],
  [134.82, 843.81],
  [134.82, 845.73],
]
export const hotel = [
  lot(
    [
      hotelRim[0],
      [110.18, 847.52],
      [119.8, 847.52],
      [119.8, 853.55],
      [110.18, 853.55],
      ...hotelRim.slice(1),
    ],
    null,
    23.05
  ),
  lot(hotelRim, 23.05, 34.02),
  rectangle(110.28, 846.57, 174.28, 869.98, 34.02, 126.3),
  rectangle(161.88, 869.98, 174.28, 880.45, 34.02, 66.18),
  rectangle(174.28, 843.15, 192.52, 867.35, 34.02, 38.21),
]
export const hotelPool = rectangle(115.68, 874.25, 138.31, 877.42, 34.02, 34.21)
export const office = [
  rectangle(110.82, 686.74, 162.12, 708.55, null, 72.82),
  rectangle(132.55, 708.55, 162.12, 726.34, null, 42.47),
  rectangle(126.45, 691.72, 146.46, 707.7, 72.82, 78.38),
  rectangle(134.46, 692.7, 143.46, 702.7, 78.38, 79.5),
  rectangle(110.74, 714.38, 132.55, 726.34, null, 31.42),
  lot(
    [
      [162.12, 689.84],
      [162.12, 726.34],
      [195.16, 726.34],
      [195.16, 702.02],
      [184.51, 702.02],
      [184.51, 697.08],
      [195.16, 697.08],
      [195.16, 689.84],
    ],
    null,
    29.11
  ),
  rectangle(162.12, 689.84, 195.16, 710.2, 29.11, 34.86),
  rectangle(162.12, 710.2, 195.16, 726.34, 29.11, 36.22),
]
// Each facade width is bounded by its own party lines. The southern bar
// and the alley kiosk leave a slot between the two eastern buildings.
export const upperSixth = [
  [110.61, 124.44, 27.46, 4],
  [124.44, 137.46, 33.27, 6],
  [137.46, 148.55, 33.24, 5],
  [148.55, 159.81, 27.55, 4],
  [159.81, 173.14, 28.29, 4],
  [173.14, 182.21, 28.44, 3],
  [182.21, 188.19, 25.89, 2],
  [188.19, 195.26, 29.23, 3],
]
export const lowerSixth = [
  [110.9, 124.06, 25.98, 6],
  [124.06, 138.36, 29.14, 4],
  [138.36, 145.11, 33.57, 3],
  [145.11, 152.11, 26.74, 3],
  [152.11, 159.22, 26.48, 3],
  [159.22, 166.76, 27.74, 3],
  [166.76, 173.74, 27.82, 3],
  [173.74, 181.45, 27.79, 3],
  [181.45, 187.72, 23.87, 2],
  [187.72, 194.93, 23.29, 2],
]
export const upperLots = upperSixth.map(([u, U, h]) => rectangle(u, 733.53, U, 772.44, null, h))
export const lowerLots = lowerSixth.map(([u, U, h], i) =>
  rectangle(u, 796.82, U, i === 0 ? 819.06 : i >= 5 && i <= 7 ? 823.88 : 835.87, null, h)
)
export const alley = [
  rectangle(110.9, 819.06, 124.06, 835.87, null, 22.31),
  rectangle(159.22, 823.88, 166.76, 835.87, null, 22.34),
  rectangle(166.76, 823.88, 173.74, 835.87, null, 22.91),
  rectangle(173.74, 823.88, 181.45, 829.46, null, 23.54),
]
export const kiosk = lot(
  [
    [175.14, 833.8],
    [175.36, 836.35],
    [178.86, 836.08],
    [178.65, 833.54],
  ],
  null,
  20.66
)
export const balcony = rectangle(160.06, 772.44, 172.91, 775.1, 22.25, 22.59)
const plans = new Map<string, BrazosPlate[]>([
  [hotelId, hotel],
  [northId, [...upperLots, balcony]],
  [southId, [...lowerLots, ...alley]],
  [annexId, [kiosk]],
  [seventhId, office],
])
export const isBrazosSixth = (id: string) => plans.has(id)
export function brazosSixthPlates(b: Building): BrazosPlate[] {
  return plans.get(b.id) ?? []
}
