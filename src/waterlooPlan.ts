import { avenue } from './avenuePlan'
import type { BrazosPlate } from './brazosPairPlan'
import type { Building, Point } from './world'

// Waterloo Park as rebuilt in 2021: the tunnel inlet in its pond, the
// amphitheater, the raised walk over the creek bank and the two lawns.
// Outlines are measured from OpenStreetMap and from public-domain USGS NAIP
// imagery of 2022; heights are inferred (docs/waterloo-park.md).
export const inletId = '716259'
type Line = [number, number][]
export const drum = { x: 411.2, z: 160.9, r: 17.2, inner: 8.7, deck: 18.2, rim: 19 }
export const pondLevel = 15.05
// Low concrete sills that hold the pond above the creek at both ends.
export const weirs: Line = [
  [429.5, 104.6],
  [447, 90.4],
  [432.6, 160.6],
  [447, 147.2],
  [418.6, 112.6],
  [429.5, 104.6],
]
export const pond: Line = [
  [394.5, 122.7],
  [406.7, 114.1],
  [420.8, 111.5],
  [435, 105.4],
  [447.8, 89.7],
  [447.8, 147.9],
  [433.4, 160],
  [394, 160],
]
// Raised walk: x, z and deck level.
export const skywalk: [number, number, number][] = [
  [412.2, 53.6, 18.36],
  [424, 55.4, 18.42],
  [434.2, 62.2, 18.5],
  [440.5, 73.2, 18.58],
  [442.5, 83.4, 18.66],
  [439.7, 92.8, 18.74],
  [431.8, 101.5, 18.82],
  [420.8, 107.8, 18.9],
  [408.3, 109.8, 18.96],
  [395.7, 107.8, 19.02],
]
export const creekBridge: [number, number, number][] = [
  [418.4, -8.2, 17.62],
  [430, -4.8, 17.66],
  [441, -1.6, 17.6],
  [451, 1.2, 17.4],
]
export const walkWidth = 5.4,
  bridgeWidth = 8
// Walks on the ground: width, then their centre lines.
export const walks: [number, Line][] = [
  [8.6, [[370.6, -51.7], [380, -39.1], [392.6, -26.6], [402, -14], [407, 1.7], [403.2, 17.4], [401.4, 33.1], [405.1, 45.7], [412.2, 53.6]]],
  [5, [[395.7, 107.8], [386.3, 103.1], [380, 96], [377.6, 86.6], [380, 81.8], [389.4, 77.1], [400.4, 68.5], [408.3, 58.3], [412.2, 53.6]]],
  [4, [[382.4, 103.1], [372.1, 103.8], [364.3, 94.4], [354.9, 91.3], [343.9, 94.4], [334.4, 102.3], [332.1, 110.1], [334.4, 118], [342.3, 124.3], [351.7, 128.2]]],
  [3.6, [[288.9, 173], [306.9, 165.1], [306.9, 152.6], [305.4, 143.1], [309.3, 130.6], [320.3, 121.9], [332.9, 120.3], [342.3, 125.1], [345.7, 133.7], [345.1, 143.1], [348.6, 152.6], [356.4, 160.4], [359.6, 168.3], [355.6, 177.7], [358, 190.3], [373.7, 196.9]]],
  [3.6, [[472.7, 135.3], [455.4, 140], [439.7, 151], [431.8, 165.1], [424, 184], [414.6, 196.6], [403.6, 203.6]]],
  [2.4, [[372.9, 47.3], [394.9, 67.7]]],
  [2.2, [[380, 27.2], [398.1, 26.9]]],
  // Ring around the small terrace garden.
  [3.4, Array.from({ length: 25 }, (_, i): [number, number] => [361.6 + 15.4 * Math.cos((i * Math.PI) / 12), 141.2 + 14.6 * Math.sin((i * Math.PI) / 12)])],
]
export const lawns: Line[] = [
  [[412.2, 59.1], [424, 59.1], [433.4, 65.3], [437.4, 75.6], [437.6, 86.6], [431.8, 96], [420.8, 103.5], [408.3, 105.9], [395.7, 103.5], [387.1, 99.1], [381.9, 91.3], [381.1, 84.2], [392.6, 79], [403.6, 70.1]],
  [[383.9, 12.7], [397.6, 9.9], [398.4, 26.9], [396.8, 40.2], [403.4, 53.6], [394.1, 63.6], [380.4, 73.8], [371.4, 53.6], [375.6, 44.1], [380, 28.4]],
]
export const plaza: Line = [[378.4, -1.4], [380, -17.1], [400.4, -12.4], [403.6, 9.6], [394.1, 8], [383.1, 11.9]]
export const woodchips: Line = [[340.1, 108.6], [350.1, 104.2], [356.4, 98.8], [361.1, 101.1], [361, 108.6], [367, 111.7], [363.3, 118], [351.7, 114.4], [341.7, 116.2]]
export const terraceRing: Line = Array.from({ length: 14 }, (_, i): [number, number] => [361.6 + 9.8 * Math.cos((i * Math.PI) / 7), 141.2 + 9.2 * Math.sin((i * Math.PI) / 7)])

// Amphitheater in the avenue frame. The stage looks along +u at the lawn.
export const stage = { u: 338, U: 356, v: -104, V: -68, y: 21.55, wall: 27.6, roof: 31 }
export const canopy: Line = [[339.4, 47.2], [334.5, 40.4], [336, 31.5], [341.1, 20.1], [342.1, 12.1], [343, 5.1], [344.6, 0.7], [350.1, -1.1], [354.9, -4.1], [358.4, -7.9], [361.6, -8.5], [365.3, -7.5], [368, -6.7], [371.9, -2.3], [375.5, 4.7], [378.1, 11.5], [377.9, 18.9], [374.6, 29.7], [372.3, 34.8], [372.2, 39.3], [370.5, 43.6], [368.3, 48.2], [365.7, 50.3], [361.4, 52.1], [352.9, 47.5], [346.2, 46.7]]
export const columns: Point[] = []
for (const u of [336.4, 345, 353.6, 361])
  for (let v = -114; v <= -58; v += 8) {
    // Keep the middle of the stage clear, as built.
    if (u > 340 && u < 357 && v > -96 && v < -76) continue
    columns.push([u, v])
  }
const ring = (points: Point[]): Point[] => {
  let area = 0
  points.forEach(([x, z], i) => {
    const [X, Z] = points[(i + 1) % points.length]
    area += x * Z - X * z
  })
  return area < 0 ? points : [...points].reverse()
}
const uv = (points: Point[], base: number | null, top: number): BrazosPlate => [
  ring(points.map(([u, v]) => avenue(u, v))),
  base,
  top,
]
const rect = (u: number, v: number, U: number, V: number, base: number | null, top: number) =>
  uv([[u, v], [u, V], [U, V], [U, v]], base, top)
const drumRing = ring(
  Array.from({ length: 24 }, (_, i): Point => [
    drum.x + drum.r * Math.cos((i * Math.PI) / 12),
    drum.z + drum.r * Math.sin((i * Math.PI) / 12),
  ])
)
export const service = rect(415, 38, 457.4, 61, null, 23.8)
export const inletPlates: BrazosPlate[] = [
  [drumRing, null, drum.rim],
  service,
  // Stage, backstage and the splayed walls either side.
  rect(stage.u, stage.v, stage.U, stage.V, null, stage.y),
  rect(327.4, -106, 338, -66, null, 25.2),
  rect(337.2, stage.v - 0.4, 338, stage.V + 0.4, null, stage.wall),
  uv([[338, -104.6], [338, -104], [359, -111.4], [359, -112]], null, 26.2),
  uv([[338, -68], [338, -67.4], [359, -60], [359, -60.6]], null, 26.2),
]
export const isWaterloo = (id: string) => id === inletId
export const waterlooPlates = (b: Building) => (isWaterloo(b.id) ? inletPlates : [])
export const waterlooPosts = () =>
  columns.map(([u, v]) => {
    const [x, z] = avenue(u, v)
    return { x, z, r: 0.17 }
  })

function along(line: [number, number, number][], half: number, x: number, z: number) {
  let best = Infinity,
    y = 0
  for (let i = 1; i < line.length; i++) {
    const [a, b, p] = line[i - 1],
      [c, d, q] = line[i],
      t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))),
      far = Math.hypot(x - a - (c - a) * t, z - b - (d - b) * t)
    if (far < best) {
      best = far
      y = p + (q - p) * t
    }
  }
  return best <= half ? y : undefined
}
export function waterlooDeck(x: number, z: number, level?: number) {
  if (x < 390 || x > 456 || z < -20 || z > 116) return
  const y = along(skywalk, walkWidth / 2, x, z) ?? along(creekBridge, bridgeWidth / 2, x, z)
  if (y !== undefined && (level === undefined || level > y - 1.2)) return y
}
const within = (x: number, z: number, p: Line) => {
  let inside = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [a, b] = p[i],
      [c, d] = p[j]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) inside = !inside
  }
  return inside
}
// The terrain falls two metres below the water here, deeper than a player is
// tall, so the pond has a flat bed to wade on.
export const pondBed = pondLevel - 0.5
export const inPond = (x: number, z: number) => x > 393 && x < 448 && z > 89 && z < 161 && within(x, z, pond)
// Older canopy points where the rebuilt park is open.
export function waterlooCleared([x, z]: Point) {
  if (x < 280 || x > 476 || z < -56 || z > 208) return false
  if (Math.hypot(x - drum.x, z - drum.z) < drum.r + 2 || within(x, z, service[0] as Line)) return true
  if ([...lawns, plaza, woodchips, canopy, pond, terraceRing].some((p) => within(x, z, p))) return true
  if (inletPlates.some(([p]) => within(x, z, p as Line))) return true
  if (along(skywalk, 5, x, z) !== undefined || along(creekBridge, 5.4, x, z) !== undefined) return true
  return walks.some(([w, line]) => along(line.map(([a, b]) => [a, b, 0]), w / 2 + 0.5, x, z) !== undefined)
}
