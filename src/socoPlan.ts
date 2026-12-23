import { avenue } from './avenuePlan'
import { lot, rectangle as rect } from './brazosSixthPlan'
import type { BrazosPlate } from './brazosPairPlan'
import type { Building, Point } from './world'

// South Congress from Academy to Monroe. City outlines give the plans; roof
// levels are medians of the class 6 returns in USGS 3097424d4 (January 2017),
// metres above the lake. 611712 and 528130 were built since, so their upper
// levels are the City's 2023 heights shared over an estimated storey count.
// See docs/soco.md.
export const shops = {
  corner: '589709',
  motel: '570041',
  motelMid: '550766',
  motelTall: '506614',
  motelBack: '502654',
  motelRear: '507945',
  coffee: '591564',
  hotelLong: '528816',
  hotelLobby: '466559',
  hotelRooms: '463976',
  hotelNorthwest: '622012',
  hotelSouthwest: '715739',
  hotelNortheast: '732369',
  hotelSoutheast: '622467',
  tiled: '732373',
  modern: '594044',
  garage: '622657',
  burger: '613868',
  stage: '550561',
  taco: '570328',
  block15: '550179',
  block16: '718546',
  next16: '1329481',
  luxury: '611712',
  booth: '466755',
  cream: '734180',
  tattoo: '505215',
  club: '676303',
  whiteBrick: '529773',
  pale: '528680',
  brick3: '528130',
  bungalow: '551224',
  gabled: '463047',
  church: '676975',
  school: '653933',
  hotel16: '466075',
  trailer: '661083',
  trailer2: '533876',
  stall: '594915',
} as const
const names = new Map<string, keyof typeof shops>(
  Object.entries(shops).map(([k, id]) => [id, k as keyof typeof shops])
)
export const isSoco = (id: string) => names.has(id)
export const socoName = (id: string) => names.get(id)

const plates: Partial<Record<keyof typeof shops, BrazosPlate[]>> = {
  corner: [
    lot([[-85.3, 2629.7], [-85.3, 2634.8], [-65, 2634.8], [-65, 2629.9]], null, 26.6),
    rect(-92.2, 2634.8, -65, 2650.8, null, 30.8),
    lot([[-94.5, 2650.8], [-94.5, 2666.7], [-65.1, 2666.8], [-65, 2650.8]], null, 26.4),
    rect(-101, 2654.9, -94.5, 2666.6, null, 30.4),
  ],
  motel: [
    lot([[-73, 2685.7], [-73, 2694.2], [-76.4, 2694.2], [-76.4, 2699.8], [-76.4, 2733], [-65.6, 2733.9], [-65.9, 2717.3], [-64.4, 2717.3], [-64.6, 2694.4], [-65.4, 2685.4]], null, 25.1),
    rect(-82, 2699.9, -76.4, 2726, null, 27.6),
    rect(-81.4, 2726, -76.4, 2733.2, null, 25.4),
  ],
  coffee: [rect(-69.55, 2765.9, -64.55, 2772.15, null, 26.9), rect(-75, 2772.05, -65.95, 2781.8, null, 25.3)],
  tiled: [lot([[-82, 2862.2], [-82.1, 2865.2], [-87.7, 2865.1], [-87.8, 2870.8], [-68.2, 2871.3], [-68, 2862.5]], null, 33.1)],
  modern: [
    lot([[-109.1, 2900.4], [-109.1, 2922.3], [-88.3, 2922.3], [-88.3, 2914.3], [-81.3, 2914.3], [-81.3, 2898.1], [-107.3, 2898.1]], null, 40.95),
  ],
  burger: [
    lot([[-89.5, 2926.4], [-89.5, 2947.9], [-66.2, 2948], [-66.2, 2926.5]], null, 34.6),
    lot([[-106.9, 2926.1], [-106.9, 2946.3], [-101.4, 2946.3], [-101.4, 2948], [-89.5, 2948], [-89.5, 2926.2]], null, 36.4),
    rect(-98, 2932.5, -85, 2941, 34, 38.1),
  ],
  taco: [lot([[-110, 2993.6], [-110.1, 3008.3], [-66.9, 3008.5], [-67.1, 2993.6]], null, 38.2)],
  block15: [
    lot([[-93.7, 3027.1], [-93.9, 3056.4], [-67.3, 3056.4], [-67.3, 3027.2]], null, 38.7),
    rect(-106.4, 3045.4, -93.8, 3056.4, null, 37.4),
    rect(-91, 3056.4, -67.35, 3070, null, 41.8),
    rect(-110.6, 3056.4, -91, 3064, null, 39.5),
    rect(-110.3, 3072.6, -67.45, 3084.6, null, 42.2),
    lot([[-95, 3084.6], [-95, 3117.8], [-68.7, 3117.7], [-68.6, 3084.6]], null, 40.2),
    lot([[-101.8, 3085.9], [-101.8, 3118.1], [-95, 3118.1], [-95, 3085.9]], null, 43.1),
  ],
  luxury: [
    lot([[-26.4, 2646.6], [-26.4, 2675], [34.5, 2675.4], [34.5, 2646.5]], null, 37.2),
    lot([[-28.1, 2675], [-28.1, 2713.8], [1.2, 2713.8], [1.2, 2675.2]], null, 37.2),
    rect(-22, 2652, 28, 2671, 37.2, 41.6),
    rect(-22, 2675, -4, 2708, 37.2, 41.6),
  ],
  cream: [
    lot([[-30, 2766.6], [-29.5, 2779], [-22.7, 2779], [-22.7, 2773.4], [-24, 2773.3], [-25.1, 2766.6]], null, 25.4),
    lot([[-29.3, 2779], [-29.3, 2795.6], [-25.2, 2795.6], [-15.9, 2794.6], [-20.9, 2779]], null, 26.8),
    rect(-32, 2780.4, -29.3, 2795.6, null, 25.3),
  ],
  tattoo: [
    rect(-29.6, 2808.9, -14.2, 2819.8, null, 31.2),
    lot([[-14.2, 2810.3], [-14.2, 2819.8], [-7.4, 2819.8], [-10.8, 2810.3]], null, 31.7),
    lot([[-32.8, 2819.8], [-32.8, 2826.6], [-4.6, 2826.5], [-7.4, 2819.8]], null, 28.7),
  ],
  club: [rect(-31.75, 2827.1, -4.1, 2838.4, null, 30.1)],
  whiteBrick: [rect(-29.75, 2838.9, -3, 2850.9, null, 30.4)],
  pale: [
    lot([[-32.2, 2851.5], [-32.2, 2859.6], [10.2, 2859.6], [10.1, 2851.1]], null, 32.1),
    lot([[-31.4, 2859.6], [-31.4, 2869.6], [16.1, 2869.8], [16.1, 2859.6]], null, 31.2),
  ],
  brick3: [
    lot([[-24.4, 2872.6], [-24.4, 2882], [-31, 2882], [-31.4, 2900.8], [-18.7, 2900.8], [-18.7, 2899], [-7.4, 2899], [-7.4, 2872.6]], null, 40.4),
    rect(-30.4, 2872.6, -24.4, 2882, null, 31.9),
    rect(-20, 2878, -11, 2894, 40.4, 42.2),
  ],
  church: [
    lot([[-29.9, 3066.5], [-29.9, 3089.2], [15.6, 3089.2], [15.6, 3066.5]], null, 39.6),
    lot([[-3.1, 3036.4], [-3.1, 3059], [16.9, 3059], [16.9, 3035.3], [2.7, 3035.3]], null, 38),
    rect(2.6, 3059, 15.6, 3066.5, null, 38.9),
    rect(2.7, 3030.5, 9.8, 3035.3, null, 38.2),
    lot([[2.2, 3089.2], [2.2, 3113.9], [12, 3113.9], [12.2, 3097.7], [15.6, 3097.7], [15.6, 3089.2]], null, 39.1),
  ],
  school: [rect(18.9, 3079.1, 36.9, 3113.4, null, 46.9)],
  hotel16: [
    lot([[-31.4, 3135.8], [-31.7, 3203], [-22, 3203], [-22, 3167.9], [-10.8, 3167.9], [-10.8, 3203], [0.5, 3203], [6, 3190], [6.2, 3167.9], [-10.8, 3167.8], [-10.8, 3153.2], [2, 3153.2], [2, 3135.8]], null, 50),
    rect(-34.2, 3203, 0.3, 3225.8, null, 46.2),
    lot([[2, 3136], [2, 3153.2], [8.3, 3153.3], [8.4, 3136.1]], null, 43.6),
  ],
}
// Open-sided or single-volume structures keep the whole City outline.
const tops: Partial<Record<keyof typeof shops, number>> = {
  motelMid: 27.1,
  motelTall: 30.7,
  motelBack: 33.6,
  motelRear: 29.6,
  hotelLong: 26.7,
  hotelLobby: 27.9,
  hotelRooms: 31.4,
  hotelNorthwest: 27.7,
  hotelNortheast: 27.7,
  hotelSouthwest: 28.2,
  hotelSoutheast: 28.2,
  stage: 34.4,
  block16: 41.4,
  next16: 41.7,
  booth: 25.2,
  bungalow: 33.5,
  gabled: 37.2,
  trailer: 37.2,
  trailer2: 37.1,
  stall: 36.6,
  garage: 48.6,
}
export function socoPlates(b: Building): BrazosPlate[] {
  const name = socoName(b.id)
  if (!name) return []
  return plates[name] ?? [[b.p, null, tops[name]!]]
}

// The avenue's centre line, from the City junctions.
const axis = [
  [2206.8, -47],
  [2623.7, -44.9],
  [2636.8, -46.1],
  [2759.3, -47.7],
  [2890.1, -47.5],
  [2910.3, -49],
  [3015.3, -50.7],
  [3128.4, -48.6],
  [3236.3, -50.2],
]
export function center(v: number) {
  let i = 1
  while (i < axis.length - 1 && v > axis[i][0]) i++
  const [a, u] = axis[i - 1],
    [b, U] = axis[i]
  return u + ((U - u) * (v - a)) / (b - a)
}
// Five lanes, angled stalls, curb, then pavement to the shopfronts.
export const lanes = 7.65,
  curb = 12.85,
  stall = 2.95
export type Block = { side: -1 | 1; from: number; to: number; gaps: [number, number][] }
// Curb runs between the corner bulbs, with the drives that cut them.
export const blocks: Block[] = [
  { side: -1, from: 2645, to: 2750, gaps: [[2668, 2675], [2735.5, 2743]] },
  { side: -1, from: 2769, to: 2880.5, gaps: [[2783.5, 2792]] },
  { side: -1, from: 2900, to: 3006, gaps: [] },
  { side: -1, from: 3025, to: 3118.5, gaps: [] },
  { side: 1, from: 2648, to: 2752, gaps: [[2716, 2724]] },
  { side: 1, from: 2771, to: 2902, gaps: [[2797, 2807]] },
  { side: 1, from: 2920.5, to: 3006, gaps: [] },
  { side: 1, from: 3026, to: 3118, gaps: [] },
]
// Where the shopfronts stand: pavement runs from the curb to this offset.
const fronts: Record<string, number[][]> = {
  '-1': [[2640, 19.2], [2668, 19.4], [2685, 18.2], [2734, 18.2], [2760, 18.6], [2783, 18.4], [2802, 19.6], [2862, 20.4], [2873, 20.4], [2898, 20.4], [2949, 17.4], [2992, 17.6], [3009, 16.8], [3027, 16.9], [3118, 19]],
  '1': [[2640, 19.4], [2660, 19.6], [2674, 18.6], [2714, 18.8], [2740, 20.4], [2766, 17.8], [2796, 15.9], [2812, 16.4], [2851, 16.6], [2870, 16.6], [2901, 16.8], [2944, 19.6], [2990, 18], [3010, 18.8], [3035, 19.8], [3066, 18.8], [3118, 19.4]],
}
export function frontage(side: number, v: number) {
  const rows = fronts[side]
  let i = 1
  while (i < rows.length - 1 && v > rows[i][0]) i++
  const [a, d] = rows[i - 1],
    [b, D] = rows[i]
  return d + (D - d) * Math.max(0, Math.min(1, (v - a) / (b - a)))
}
export const socoPoint = (side: number, d: number, v: number): Point => avenue(center(v) + side * d, v)
// Stretches of the City centre line whose stripes and curbs are drawn here.
export function socoRoad(r: { name?: string; foot?: boolean; bridge?: number; p: Point[] }) {
  if (r.name !== 'S CONGRESS AVE' || r.foot || r.bridge != null) return false
  const z = (r.p[0][1] + r.p[r.p.length - 1][1]) / 2
  return z > 2485 && z < 2975
}
