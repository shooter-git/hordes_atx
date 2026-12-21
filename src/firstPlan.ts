import type { Road } from './world'

// Drake Bridge. Stations are metres south from the normal through the City
// north junction. Positive d points east. The road and both low walks have
// separate profiles. The physical span continues north into the fork,
// and the southern approaches continue past the City split at 254 m.
//
// City of Austin street 51598, sidewalks 180320105 and 180334493.
// USGS 3DEP 2017 3097433c3.laz, non-withheld classes 13 (deck) and 2
// (approaches), NAVD88 less 130.42039489746094 m. Paired stripe returns
// and deck edges fit a straight axis 1.76 m east of the north node,
// diverging east by 0.0125 m per metre relative to the City's chord.
// Cross-check: © OpenStreetMap contributors, ODbL. Ways 15396293 (six
// lanes and buffered cycle lanes), 206109260 and 206109246 (walks).
export const firstLength = 254
// TxDOT 142270B00003017. Account for the outside concrete edge on each side.
const roadHalf = (77 * 0.3048) / 2
export const firstWalk = (101 * 0.3048) / 2 - roadHalf - 0.43
export const firstStart = -19
export const firstEnd = 274
export const firstAbutment = firstStart + 812 * 0.3048

const chord = Math.hypot(81, 240.7)
const eastX = 240.7 / chord,
  eastZ = 81 / chord
const tilt = 0.0125
const scale = Math.hypot(1, tilt)
const dx = (-eastZ + tilt * eastX) / scale
const dz = (eastX + tilt * eastZ) / scale
const x0 = -741.8 + 1.76 * eastX
const z0 = 1226.5 + 1.76 * eastZ

export function isFirst(r: Road) {
  return r.name === 'S 1ST ST' && r.bridge != null
}

export function firstLocal(x: number, z: number) {
  const a = x - x0,
    b = z - z0
  return { s: a * dx + b * dz, d: a * dz - b * dx }
}

// Station, road crown, west walk, east walk. Heights represent median
// returns near each centerline. Both walks descend about a metre at
// the north split and climb independently on the south bank.
const survey = [
  [-19, 9.93, 8.69, 8.7],
  [-16, 9.93, 8.52, 8.56],
  [-12, 9.91, 8.31, 8.33],
  [-8, 9.9, 8.07, 8.09],
  [-5, 9.89, 7.92, 7.96],
  [-3, 9.88, 7.81, 7.8],
  [0, 9.85, 7.73, 7.74],
  [12, 9.8, 7.71, 7.7],
  [30, 9.76, 7.65, 7.62],
  [50, 9.73, 7.62, 7.6],
  [70, 9.67, 7.55, 7.52],
  [80, 9.66, 7.51, 7.5],
  [100, 9.6, 7.48, 7.49],
  [120, 9.54, 7.4, 7.42],
  [140, 9.48, 7.39, 7.35],
  [160, 9.45, 7.32, 7.28],
  [180, 9.38, 7.27, 7.23],
  [200, 9.33, 7.18, 7.18],
  [220, 9.27, 7.14, 7.12],
  [228, 9.25, 7.13, 7.14],
  [236, 9.2, 7.11, 7.12],
  [240, 9.16, 7.11, 7.11],
  [244, 9.12, 7.18, 7.17],
  [248, 9.05, 7.3, 7.28],
  [254, 8.93, 7.45, 7.43],
  [262, 8.72, 7.7, 7.66],
  [266, 8.59, 7.82, 7.76],
  [270, 8.47, 7.9, 7.82],
  [274, 8.32, 7.87, 7.83],
  [278, 8.18, 7.74, 7.77],
  [290, 7.72, 7.28, 7.34],
]

function grade(s: number, column: number) {
  let i = 0,
    j = survey.length - 1
  while (j - i > 1) {
    const mid = (i + j) >> 1
    if (survey[mid][0] <= s) i = mid
    else j = mid
  }
  const a = survey[i],
    b = survey[j]
  const t = Math.max(0, Math.min(1, (s - a[0]) / (b[0] - a[0])))
  return a[column] + t * (b[column] - a[column])
}

export function firstWalkY(s: number, side = 1) {
  return grade(s, side < 0 ? 2 : 3)
}

export function firstRoadHalf(s: number) {
  // Six lanes to |d|=9.18, buffer stripes at 9.75, cycle lanes out to the curbs.
  return roadHalf + (14.8 - roadHalf) * Math.max(0, Math.min(1, (-3 - s) / 16))
}

export function firstRoadY(s: number, d = 0) {
  const center = grade(s, 1)
  if (d === 0) return center
  const crossfall = 0.1 + 0.24 * Math.min(1, Math.max(0, (s - 224) / 50))
  return center - crossfall * Math.min(1, Math.abs(d) / firstRoadHalf(s))
}

export function firstAt(s: number) {
  // Two matching overlooks flare out along the outer walks.
  const overlook = 1.5 * Math.max(0, Math.min(1, (s - 70) / 5, (94 - s) / 7))
  return {
    x: x0 + dx * s,
    z: z0 + dz * s,
    y: firstRoadY(s),
    w: 2 * (firstRoadHalf(s) + firstWalk + overlook),
    dx,
    dz,
  }
}
