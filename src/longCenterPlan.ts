import data from './data/longCenter.json'
import type { BrazosPlate } from './brazosPairPlan'
import type { Building, Point } from './world'

// The Long Center for the Performing Arts, the Palmer Events Center and their
// shared garage, fitted to USGS 2017 lidar tiles 3097424d4 and 3097433c3 by
// pipeline/long_center.py. Heights are metres above the game lake.
//
// The hall fills the south-west half of the old Palmer Auditorium circle. The
// dome's reused ring beam continues round the north-east half as an open
// white canopy on round columns over the City Terrace.
export const longCenterId = '1329477',
  palmerId = '27978',
  palmerGarageId = '1329594'
export const ring = data.ring
export const terraceY = data.terrace
// Photographs put the underside about 8.7 m above the terrace with a
// 1.3 m fascia; the lidar top is 19.9.
export const ringBase = ring.top - 1.3
export const ringMid = (ring.inner + ring.outer) / 2
export const columnRadius = 0.5
// Round white columns about 15 m apart, standing only where the ring is
// clear of the building (bearings -36 to 129 degrees, clockwise from north).
export const columns: Point[] = Array.from({ length: 9 }, (_, k) => {
  const b = ((-36 + k * 20.6) * Math.PI) / 180
  return [ring.cx + ringMid * Math.sin(b), ring.cz - ringMid * Math.cos(b)]
})
export function bearing(x: number, z: number) {
  return ((Math.atan2(x - ring.cx, ring.cz - z) * 180) / Math.PI + 360) % 360
}
// The stage of the old dome's compression ring, now a lit glass disc on
// the lawn, and the 3D-printed H-E-B Stage further down the slope.
export const glassDisc: Point = [-1024.1, 1560.6]
export const stage = { x: -1009.9, z: 1547.9, facing: (225 * Math.PI) / 180 }

const lc = data.longCenter
const solids = (name: keyof typeof lc) =>
  lc[name].p.map((p): BrazosPlate => [p as Point[], null, lc[name].top])
function annulus(count: number): BrazosPlate[] {
  const out: BrazosPlate[] = []
  for (let k = 0; k < count; k++) {
    const a = (k / count) * Math.PI * 2,
      b = ((k + 1) / count) * Math.PI * 2
    const at = (r: number, t: number): Point => [ring.cx + r * Math.sin(t), ring.cz - r * Math.cos(t)]
    out.push([
      [at(ring.inner, a), at(ring.outer, a), at(ring.outer, b), at(ring.inner, b)],
      ringBase,
      ring.top,
    ])
  }
  return out
}
const octagon = ([x, z]: Point, r: number): Point[] =>
  Array.from({ length: 8 }, (_, k): Point => [
    x + r * Math.cos((k * Math.PI) / 4),
    z + r * Math.sin((k * Math.PI) / 4),
  ])
const longCenterPlates: BrazosPlate[] = [
  ...solids('lobby'),
  ...solids('annex'),
  ...solids('service'),
  ...solids('dock'),
  ...solids('wing'),
  ...solids('hall'),
  ...solids('fly'),
  ...annulus(48),
  ...columns.map((c): BrazosPlate => [octagon(c, columnRadius), null, ringBase]),
]
const garagePlates: BrazosPlate[] = [
  ...data.garage.towers.map((p): BrazosPlate => [p as Point[], null, data.garage.towerTop]),
]

export const isLongCenterSite = (id: string) =>
  id === longCenterId || id === palmerId || id === palmerGarageId
export function longCenterSitePlates(b: Building): BrazosPlate[] {
  if (b.id === longCenterId) return longCenterPlates
  // The Palmer roof is a surface, not a plate; solid() samples palmerRoof.
  if (b.id === palmerId) return [[b.p, null, data.palmer.rim]]
  if (b.id === palmerGarageId) return [[b.p, null, data.garage.deck], ...garagePlates]
  return []
}

// Palmer Events Center: a standing-seam roof rising from the eaves to a
// raised rim round a flat central membrane, with concave sides in plan.
const palmer = data.palmer
const center = palmer.center as Point[]
function edgeDistance(x: number, z: number, ring: Point[]) {
  let best = Infinity
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[j],
      [bx, bz] = ring[i]
    const dx = bx - ax,
      dz = bz - az
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)))
    best = Math.min(best, Math.hypot(ax + t * dx - x, az + t * dz - z))
  }
  return best
}
export function inside(x: number, z: number, p: Point[]) {
  let hit = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [a, b] = p[i],
      [c, d] = p[j]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) hit = !hit
  }
  return hit
}
// One measured surface drives both the skin and the solid query.
const skin = palmer.skin
const bytes = (s: string) =>
  typeof atob === 'function' ? Uint8Array.from(atob(s), (c) => c.charCodeAt(0)) : Buffer.from(s, 'base64')
const sampled = bytes(skin.samples)
export function palmerRoof(x: number, z: number) {
  return inside(x, z, center) ? palmer.flat : palmerSlope(x, z)
}
export function palmerSlope(x: number, z: number) {
  const u = Math.max(0, Math.min(skin.cols - 1.0001, (x - skin.x) / skin.step))
  const v = Math.max(0, Math.min(skin.rows - 1.0001, (z - skin.z) / skin.step))
  const i = Math.floor(v) * skin.cols + Math.floor(u),
    s = u % 1,
    t = v % 1
  const a = sampled[i] * (1 - s) + sampled[i + 1] * s
  const b = sampled[i + skin.cols] * (1 - s) + sampled[i + skin.cols + 1] * s
  return 12 + 0.08 * (a * (1 - t) + b * t)
}
export const palmerFlat = center

// Ground: a 1 m lidar patch over the terrace, its retaining walls and the
// upper lawn, blended into the 10 m terrain over its last 4 m.
const G = data.ground
const cm = (() => {
  const raw = bytes(G.cm)
  return new Int16Array(raw.buffer, raw.byteOffset, raw.byteLength / 2)
})()
export const siteBox = [G.x, G.z, G.x + (G.cols - 1) * G.step, G.z + (G.rows - 1) * G.step] as const
const pond = (data.ponds[0] ?? []) as Point[]
export const pondLevel = data.pondLevels[0] ?? 0
const pondBox = pond.length
  ? [
      Math.min(...pond.map((p) => p[0])) - 3,
      Math.min(...pond.map((p) => p[1])) - 3,
      Math.max(...pond.map((p) => p[0])) + 3,
      Math.max(...pond.map((p) => p[1])) + 3,
    ]
  : [0, 0, 0, 0]
export const pondOutline = pond
// One box for the rendered retessellation covering both areas. gradePatch
// replaces whole 10 m cells. A partial cell leaves holes across the lawn.
const edge = (v: number, up: boolean) => 10 * (up ? Math.ceil(v / 10) : Math.floor(v / 10))
export const terrainBox = [
  edge(Math.min(siteBox[0], pondBox[0]), false),
  edge(Math.min(siteBox[1], pondBox[1]), false),
  edge(Math.max(siteBox[2], pondBox[2]), true),
  edge(Math.max(siteBox[3], pondBox[3]), true),
] as const
export function inSite(x: number, z: number) {
  return (
    (x >= siteBox[0] && x <= siteBox[2] && z >= siteBox[1] && z <= siteBox[3]) ||
    (x >= pondBox[0] && x <= pondBox[2] && z >= pondBox[1] && z <= pondBox[3])
  )
}
function patch(x: number, z: number) {
  const u = Math.max(0, Math.min(G.cols - 1.0001, (x - G.x) / G.step)),
    v = Math.max(0, Math.min(G.rows - 1.0001, (z - G.z) / G.step))
  const i = Math.floor(v) * G.cols + Math.floor(u),
    s = u % 1,
    q = v % 1
  return (
    ((cm[i] * (1 - s) + cm[i + 1] * s) * (1 - q) +
      (cm[i + G.cols] * (1 - s) + cm[i + G.cols + 1] * s) * q) /
    100
  )
}
// The surveyed surface at x,z given the coarse terrain value there.
export function siteGround(x: number, z: number, coarse: number) {
  let y = coarse
  const [l, t, r, b] = siteBox
  if (x >= l && x <= r && z >= t && z <= b) {
    const w = Math.max(0, Math.min(1, Math.min(x - l, r - x, z - t, b - z) / 4))
    y = coarse + (patch(x, z) - coarse) * w
  }
  // Palmer Pond: a shallow stone-edged basin under its water surface.
  if (pond.length && inside(x, z, pond))
    y = Math.min(y, pondLevel - Math.min(0.55, 0.25 + edgeDistance(x, z, pond) * 0.3))
  return y
}
export const sitePaths = data.paths as { w: number; p: Point[] }[]
export const fountains = data.fountains as Point[][]
export const hillTop = data.hill
export const garageDeck = data.garage.deck
export const palmerHeights = palmer
