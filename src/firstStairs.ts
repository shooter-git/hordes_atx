import { firstRoadHalf, firstWalk, firstWalkY } from './firstPlan'

// Drake Bridge south-bank connections, in firstPlan station and offset metres.
// USGS 3DEP 2017 tile 3097433c3, class 2 sections through the walks,
// NAVD88 minus 130.42039489746094 m. The foot approaches start on the
// City Butler Trail. Stations, landing heights and outer ramp bends are
// fitted to the lidar, which resolves the flights but not individual treads.
// © OpenStreetMap contributors, ODbL. West flights 1583288251, 1583288249,
// 1583288247, 1583288245. East 1583288235, 1583288237, 1583288239, 206110426.
// Each has eight concrete steps. Outer ramps are ways 206110443 and 206109262.
type Station = [number, number]
type Stair = {
  side: number
  d: number
  w: number
  profile: Station[] // station and walking height from trail to outer ramp exit
  join: [number, number] // top landing opening onto the bridge walk
}

const join: [number, number] = [237.85, 242.2]
const top = 7.11
const flights: Station[] = [
  [220.75, 2.0],
  [223.25, 3.29],
  [225.34, 3.29],
  [227.83, 4.56],
  [230.67, 4.56],
  [233.15, 5.83],
  [235.21, 5.83],
  [join[0], top],
  [join[1], top],
]

const ramp: Station[] = [
  [255, 6.48],
  [260, 6.2],
  [265, 6.01],
  [270, 5.73],
  [275, 5.52],
  [280, 5.3],
]

export const firstStairs: Stair[] = [
  {
    side: -1,
    d: -17.1,
    w: 3,
    join,
    profile: [
      [195.8, 1.72],
      [200, 1.85],
      [202, 1.75],
      [208, 1.76],
      [210, 1.93],
      [217, 1.94],
      ...flights,
      [250, 6.65],
      ...ramp,
      [285, 5.04],
      [290, 4.86],
      [295, 4.58],
      [300, 4.44],
      [305, 4.17],
      [310, 3.97],
    ],
  },
  {
    side: 1,
    d: 17.1,
    w: 3,
    join,
    profile: [
      [202, 1.69],
      [204, 1.58],
      [211, 1.7],
      [213, 1.89],
      [217, 1.85],
      ...flights,
      [246, 6.8],
      [250, 6.62],
      ...ramp,
      [285, 5.0],
      [290, 4.78],
      [295, 4.4],
      [299, 4.26],
    ],
  },
]

// The west ramp curves away from the street near its southern toe.
export function firstStairD(s: number, side: number) {
  const axis = firstStairs[side < 0 ? 0 : 1].d
  if (side > 0 || s <= 255) return axis
  if (s <= 275) return axis - (s - 255) * 0.0225
  return axis - 0.45 - Math.min(1, (s - 275) / 35) * 2.25
}

// firstLocal can round a shared landing or trail endpoint just outside its interval.
const epsilon = 1e-6
export function firstStairY(s: number, d: number): number | undefined {
  const { side, w, profile, join } = firstStairs[d < 0 ? 0 : 1]
  const t = d * side,
    center = side * firstStairD(s, side)
  const start = profile[0][0],
    end = profile[profile.length - 1][0]
  if (t > center + w / 2 + epsilon || s < start - epsilon || s > end + epsilon) return
  s = Math.max(start, Math.min(end, s))
  if (t < center - w / 2 - epsilon) {
    if (s < join[0] - epsilon || s > join[1] + epsilon) return
    const edge = firstRoadHalf(s) + firstWalk
    if (t < edge - epsilon) return
    // Join the small crossfall at the lower walk without a vertical seam.
    const y = firstWalkY(s, side)
    return y + ((top - y) * Math.max(0, t - edge)) / (center - w / 2 - edge)
  }
  for (let i = 1; i < profile.length; i++) {
    const [b, high] = profile[i]
    if (s > b) continue
    const [a, low] = profile[i - 1]
    return low + ((high - low) * (s - a)) / (b - a)
  }
}
