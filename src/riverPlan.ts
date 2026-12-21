import type { Road } from './world'

export type RiverPlan = {
  id: 'lamar' | 'congress'
  start: number
  end: number
  half: number
  width: number
  deckStart: number
  deckEnd: number
  dx: number
  dz: number
  x: number
  z: number
  grade: (s: number, d: number) => number
}

// Stations run south in metres. d > 0 is the east side. The origin is
// the surveyed road axis at the normal through the north City road node.
// The deck axis follows the measured curb and rail lines.
export function riverLocal(p: RiverPlan, x: number, z: number) {
  const a = x - p.x,
    b = z - p.z
  return { s: a * p.dx + b * p.dz, d: a * p.dz - b * p.dx }
}

export function riverAt(p: RiverPlan, s: number, d = 0) {
  return {
    x: p.x + s * p.dx + d * p.dz,
    z: p.z + s * p.dz - d * p.dx,
    y: p.grade(s, d),
  }
}

// USGS 2017 3DEP tiles 3097424d2, 3097424d4, 3097433c3. Non-withheld
// class 13 deck and class 2 approach sections, NAVD88 minus 130.42039489746094.
// Each row gives station, road crown, west/east gutter, west/east walk
// center. On the approaches the walks merge with the shoulders.
type Section = [number, number, number, number, number, number]
const lamar: Section[] = [
  [-27, 8.26, 8.2, 8.2, 8.52, 8.5],
  [-18, 8.28, 8.23, 8.23, 8.54, 8.53],
  [-8, 8.31, 8.25, 8.25, 8.55, 8.53],
  [0, 8.32, 8.26, 8.26, 8.56, 8.55],
  [10, 8.34, 8.28, 8.28, 8.58, 8.57],
  [25, 8.37, 8.31, 8.31, 8.61, 8.62],
  [40, 8.39, 8.33, 8.33, 8.62, 8.63],
  [55, 8.42, 8.36, 8.36, 8.66, 8.66],
  [85, 8.44, 8.37, 8.37, 8.67, 8.67],
  [115, 8.42, 8.35, 8.35, 8.66, 8.65],
  [130, 8.39, 8.33, 8.33, 8.63, 8.63],
  [145, 8.37, 8.31, 8.31, 8.61, 8.61],
  [160, 8.34, 8.29, 8.29, 8.59, 8.58],
  [175, 8.3, 8.25, 8.25, 8.54, 8.54],
  [186, 8.29, 8.23, 8.23, 8.53, 8.53],
  [194, 8.29, 8.22, 8.22, 8.52, 8.53],
  [197, 8.3, 8.22, 8.22, 8.48, 8.5],
  [199, 8.3, 8.22, 8.21, 8.25, 8.3],
  [205, 8.29, 8.17, 8.15, 8.17, 8.15],
  [215, 8.23, 8.11, 8.09, 8.11, 8.09],
  [225, 8.12, 8.04, 8.01, 8.04, 8.01],
  [235.9, 8.05, 7.98, 7.96, 7.98, 7.96],
]
const congress: Section[] = [
  [0, 13.05, 12.78, 12.9, 12.78, 12.9],
  [8, 13.08, 12.78, 12.82, 12.78, 12.82],
  [20, 13.1, 12.78, 12.72, 12.78, 12.72],
  [35, 13.18, 12.9, 12.77, 13.04, 12.77],
  [50, 13.25, 12.95, 12.8, 13.08, 12.8],
  [60, 13.33, 12.97, 12.96, 13.04, 12.96],
  [70, 13.41, 13.13, 13.17, 13.15, 13.17],
  [77, 13.43, 13.2, 13.23, 13.38, 13.3],
  [82, 13.43, 13.26, 13.26, 13.49, 13.43],
  [86, 13.44, 13.31, 13.31, 13.57, 13.58],
  [95, 13.45, 13.31, 13.31, 13.57, 13.56],
  [105, 13.44, 13.29, 13.29, 13.56, 13.54],
  [125, 13.46, 13.31, 13.31, 13.58, 13.58],
  [170, 13.45, 13.29, 13.29, 13.56, 13.57],
  [195, 13.47, 13.31, 13.31, 13.57, 13.57],
  [230, 13.46, 13.3, 13.3, 13.58, 13.58],
  [270, 13.44, 13.31, 13.31, 13.57, 13.58],
  [320, 13.44, 13.3, 13.3, 13.55, 13.56],
  [345, 13.44, 13.29, 13.29, 13.56, 13.56],
  [360, 13.41, 13.27, 13.27, 13.53, 13.55],
  [375, 13.42, 13.29, 13.29, 13.54, 13.56],
  [380, 13.41, 13.27, 13.27, 13.5, 13.5],
  [386, 13.36, 13.21, 13.21, 13.41, 13.4],
  [390, 13.32, 13.15, 13.15, 13.32, 13.32],
  [395, 13.26, 13.06, 13.07, 13.21, 13.18],
  [402.53, 13.06, 12.86, 12.84, 13.01, 12.98],
]

// Dimensions in feet from TxDOT bridge records G02, G05, G06. Width
// includes both rail assemblies, half stops at the road face of each curb.
const foot = 0.3048
function plan(
  id: RiverPlan['id'],
  sections: Section[],
  north: [number, number],
  south: [number, number],
  shift: number,
  drift: number,
  deckStart: number,
  length: number,
  outer: number,
  curbs: number
): RiverPlan {
  const a = south[0] - north[0],
    b = south[1] - north[1]
  const chord = Math.hypot(a, b),
    span = chord * Math.hypot(1, drift)
  const half = (curbs * foot) / 2
  return {
    id,
    x: north[0] + (b * shift) / chord,
    z: north[1] - (a * shift) / chord,
    dx: (a + b * drift) / span,
    dz: (b - a * drift) / span,
    start: sections[0][0],
    end: sections[sections.length - 1][0],
    half,
    width: outer * foot,
    deckStart,
    deckEnd: deckStart + length * foot,
    grade(s, d) {
      let low = 0,
        high = sections.length - 1
      while (high - low > 1) {
        const mid = (low + high) >> 1
        if (s >= sections[mid][0]) low = mid
        else high = mid
      }
      const u = sections[low],
        v = sections[high]
      const t = Math.min(1, Math.max(0, (s - u[0]) / (v[0] - u[0])))
      const r = Math.abs(d),
        edge = d < 0 ? 2 : 3
      if (r > half + 1e-7) {
        const walk = edge + 2
        return u[walk] + t * (v[walk] - u[walk])
      }
      const center = u[1] + t * (v[1] - u[1])
      const gutter = u[edge] + t * (v[edge] - u[edge])
      return center + ((gutter - center) * r) / half
    },
  }
}

export const riverPlans: RiverPlan[] = [
  // City 66420, TxDOT 142270011312065. Pavement intensity transitions
  // near −15 and 186 and the 33.5 m lamp pitch locate the six spans.
  // The class 13 point envelope extends ~11 m farther at each approach.
  plan('lamar', lamar, [-1566.8, 906.5], [-1646.3, 1128.6], 1.3, 0.00122, -15.05, 659, 51, 41.2),
  // City 12696/11988, TxDOT 142270B00425007. Class 13 spans 86…379.
  // Check against © OpenStreetMap contributors (ODbL), South Congress
  // way 15377301 and separate walks 206110434 and 206110436.
  plan('congress', congress, [-440.1, 1255.5], [-562.4, 1639], 2.75, -0.00314, 86.9, 954, 81.2, 60),
]
export function riverFor(road: Road): RiverPlan | undefined {
  if (road.bridge == null) return
  if (road.name === 'S LAMAR BLVD') return riverPlans[0]
  if (road.name === 'CONGRESS AVE' || road.name === 'S CONGRESS AVE') return riverPlans[1]
}
