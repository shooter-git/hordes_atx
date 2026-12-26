import { Strip } from './confluencePlan'
import type { BrazosPlate } from './brazosPairPlan'
import { crosses } from './wallWay'
import type { Building, Point } from './world'

// Waterloo Park as it stands since August 2021: the Moody Amphitheater with its
// stage, rooms and roof terrace dug into the bank below Trinity Street, the
// lawns, the walk round the hill, the tunnel's inlet in its pond, the skywalk
// and the bridge. Lines come from the City's aerial of early 2025, its contours
// of March 2021 and OpenStreetMap, heights from the contours and a photograph
// of August 2026: docs/waterloo-park.md. Nothing here may import the renderer.
//
// Everything is in metres of the map, and levels are metres above the lake.
export const inletId = '716259'
export const isWaterloo = (id: string) => id === inletId
/** The plaza on Trinity Street with the terrace, all one level; the rim of its walls; the stage; the hard ground before it; the court. */
export const top = 23.25,
  rim = 24.5,
  floor = 19.8,
  foot = 18.5,
  court = 19.6
const soffit = 22.35

const bow = (a: Point, b: Point, deep: number, n: number): Point[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n,
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      d = 4 * deep * t * (1 - t)
    return [a[0] + (b[0] - a[0]) * t + ((b[1] - a[1]) / l) * d, a[1] + (b[1] - a[1]) * t - ((b[0] - a[0]) / l) * d]
  })
/** The concrete wall behind the stage, from its south corner to its north one. */
export const backdrop = bow([346, 40], [357.6, 4.6], 2.4, 8)
const [southCorner, northCorner] = [backdrop[0], backdrop[backdrop.length - 1]]
/** A door in the north corner leads to the rooms; the one in the south corner is shut. */
export const northWall: Point[] = [[360.3, 5.9], [364, 7.7], [367.5, 8.6], [376, 8.9]]
export const ivyWall: Point[] = [southCorner, [350, 40.9], [356, 42], [361, 44], [367.2, 48.3], [369.8, 53.2], [372.6, 59.7]]
export const crescentWall: Point[] = [[372.6, 59.7], [367.9, 64.7], [365.3, 69.1], [364, 73.6], [363.7, 79.9], [353.5, 75.2]]
export const southWall: Point[] = [[351.9, 78], [356, 79.6], [362, 82.6], [368.3, 84.4], [376, 85.2], [375.3, 90.8], [376, 97.4]]
/** The glass front of the lounge on the court, with its door in the middle. */
export const lounge: Point[] = [[376, 8.9], [375.9, 5.5], [375.6, 1.4], [375.3, -2], [375, -5.2], [375.1, -8.6], [376.5, -13.8], [379.9, -18.7]]
export const terraceWall: Point[] = [[379.9, -18.7], [386.9, -15], [394.3, -8.4], [397.1, -11.6], [399.2, -16.4], [399, -20.3], [392, -24.4], [385, -27.7]]
/** The small house at the head of the terrace stairs, and the wall beside them. */
export const kiosk: Point[] = [[389.5, -28.3], [392.9, -26.6], [395.4, -28.1], [395.1, -31.7], [391.2, -31.2]]
export const kioskTop = 25.8
export const yardSouth: Point[] = [[354.2, -14.5], [366, -11.1], [369.4, -10.1], [370.5, -9.7]]
export const yardEast: Point[] = [[370.5, -9.7], [378, -33], [381, -42]]
export const yardWest: Point[] = [[354.2, -14.5], [364.3, -48], [369.6, -46.2]]
export const plazaEdge: Point[] = [[354.2, -14.5], [350.2, -1.3], [347.8, 8]]

export type Wall = {
  a: Point
  b: Point
  /** From this level, or from the ground, up to that one. */
  from?: number
  to: number
  /** Drawn and touched, but no shelter. */
  rail?: boolean
}
const run = (p: Point[], to: number | number[], more: Partial<Wall> = {}): Wall[] =>
  p.slice(1).map((b, i) => ({ a: p[i], b, to: typeof to === 'number' ? to : (to[i] + to[i + 1]) / 2, ...more }))
const lintel = { from: soffit }
/** The three doors to the rooms, each with the wall over it. */
export const doors: Wall[] = [
  { a: northCorner, b: northWall[0], to: rim, ...lintel },
  { a: lounge[2], b: lounge[3], to: rim, ...lintel },
  { a: yardSouth[1], b: yardSouth[2], to: rim, ...lintel },
]
export const parkWalls: Wall[] = [
  ...run(backdrop, rim),
  ...run(northWall, rim),
  ...run(ivyWall, rim),
  ...run(crescentWall, rim),
  ...run(southWall, [rim, rim, rim, rim, rim, 24.1, 23.4]),
  ...run(lounge, rim).filter((_, i) => i !== 2),
  ...run(terraceWall, rim),
  ...run([[386.2, -30.3], kiosk[0]], rim),
  ...run([kiosk[3], [394.3, -33.3], [391.4, -38.3], [387.3, -41.8]], [24.2, 24.2, 22.4, 20.9]),
  ...run(yardSouth, rim).filter((_, i) => i !== 1),
  ...run(yardEast, [rim, rim, 22.4]),
  ...run(yardWest, 23.4),
  ...run(plazaEdge, 24.35),
]
export const thick = 0.45

/** The rooms under the plaza, between stage, court and yard. */
export const rooms: Point[] = [northCorner, ...northWall, ...lounge.slice(1, 7), [373.2, -12.6], [370.5, -9.7], yardSouth[2], yardSouth[1], [361.6, -12.4]]
export const roomWalls: Wall[] = [
  { a: northCorner, b: [361.6, -12.4], to: soffit },
  { a: lounge[6], b: [373.2, -12.6], to: soffit },
  { a: [373.2, -12.6], b: [370.5, -9.7], to: soffit },
]
/** The plaza, the planted roofs and the terrace. */
export const roof: Point[] = [
  yardEast[0], [378, -33], [381.5, -33.2], [386.7, -32], [391.2, -34.6], [394.3, -33.3], ...kiosk.slice(3), kiosk[0], [386.2, -30.3],
  ...[...terraceWall].reverse(), ...[...lounge].reverse().slice(1), ...[...northWall].reverse().slice(1), ...[...backdrop].reverse(),
  ...ivyWall.slice(1), ...crescentWall.slice(1), [345.5, 74], [343.5, 60], [343, 44], [342.3, 30], [344.6, 16], plazaEdge[2], plazaEdge[1], plazaEdge[0],
]
/** The stage, its front edge and the line at the foot of its six broad steps. */
export const front: [Point, Point] = [[367.4, 8.6], [361.2, 44.1]]
export const steps: [Point, Point] = [[370.7, 8.7], [364.4, 46.4]]
export const stage: Point[] = [front[0], ...[...northWall].reverse().slice(2), ...[...backdrop].reverse(), ...ivyWall.slice(1, 3), front[1]]

type Ramp = { p: [Point, Point, Point, Point]; from: number; to: number }
/** From the first edge down to the second: before the stage, below the Tree Deck, off the terrace, and into the court. */
export const ramps: Ramp[] = [
  { p: [front[0], front[1], steps[1], steps[0]], from: floor, to: foot },
  { p: [[353.5, 75.2], [351.9, 78], [362, 82.6], [363.7, 79.9]], from: top, to: 19.95 },
  { p: [[386.2, -30.3], [385, -27.7], [399, -20.3], [396.4, -26.8]], from: top, to: 19.3 },
  { p: [[376, 5], [380.9, 3.6], [380.4, 9.4], [376, 9.6]], from: court, to: 18.75 },
]

// Bands of raised ground: the outer edge, x, z and level, and how far it runs in
// to the right of it. A fourth number is the level at its inner side, to which
// it rises from a metre behind the edge. Nobody passes beneath.
export type Band = { line: number[][]; wide: number; rail?: boolean }
export const ring: Band = {
  line: [
    [418.5, 48.6, 19.65], [426, 50, 19.85], [431.5, 54.5, 20], [436.5, 60.5, 20.15], [440, 68, 20.4], [441.3, 75, 20.6], [441.6, 81, 20.85], [440.5, 89, 21.05],
    [438, 96.7, 21.2], [434.5, 102, 21.3], [431, 105.6, 21.35], [425.5, 109.5, 21.45], [420, 112.5, 21.5], [413.5, 115.5, 21.6], [407.5, 117, 21.65], [402.5, 117.6, 21.75],
    [397.5, 117.2, 21.8], [391.5, 114.8, 21.95], [386.7, 111.7, 22.05],
  ],
  wide: 7.3,
  rail: true,
}
export const southBand: Band = { line: southWall.map(([x, z], i) => [x, z, i < 5 ? 23.2 : i < 6 ? 22.9 : 22.5]), wide: 4 }
/** The walls of the pond: east below the creek's own bank, south-east below the path, west below the loose rock, where one can drop into the water but not climb out. */
export const eastBank: Band = {
  line: [[445.8, 153, 15.9, 17.4], [445.83, 146, 15.85, 16.55], [445.87, 138, 15.8, 16.05], [446, 110, 15.6, 15.9], [446.3, 64, 15.4, 16.5], [447.8, 47, 15.35, 16.6], [447.6, 38, 15.25, 16.6], [447.1, 32, 15.15, 16.4], [446.4, 29.4, 15.1, 16.15]],
  wide: 3.6,
  rail: true,
}
export const pathBank: Band = { line: [[427.3, 166.6, 17.3], [429, 166.3, 17.3], [434, 163.6, 17.2], [437, 161.2, 17.1], [441, 157.9, 17.1], [445.8, 153.9, 17.15], [445.8, 153, 17.15]], wide: 4.4, rail: true }
export const westBank: Band = { line: [[408.4, 117, 17.8, 20.9], [403, 122.6, 17.7, 19.3], [397.4, 128.6, 17.7, 18.8], [394.3, 135.6, 17.7, 18.8], [393, 141, 17.7, 19], [394.4, 147, 17.7, 18.9], [397.6, 152.4, 17.8, 19.2]], wide: 3.6 }
/** Further up Waller Creek: the east wall without its rail to where the natural bank begins, and the wall of the ramp on the west. */
export const creekBank: Band = { line: [[446.4, 29.4, 15.1, 16.15], [445.2, 25, 15.05, 15.75], [443.9, 20, 15, 15.3], [443.2, 17, 14.95, 15.2]], wide: 3.6 }
export const rampBank: Band = {
  line: [[431.1, 31.6, 15.85], [430.9, 35, 15.55], [430.2, 38, 15.3], [429.3, 41, 15.08], [428.8, 44, 14.86], [428.8, 47, 14.66], [429.2, 50.6, 14.55], [429.2, 52.6, 14.5]],
  wide: 3.4,
}
export const bands = [ring, southBand, eastBank, pathBank, westBank, creekBank, rampBank]
/** Where these two walls end they turn into the bank. */
export const returns: [Point, Point, number][] = [[[446.7, 16.2], [443.2, 17], 14.95], [[427.7, 31.4], [431.1, 31.6], 15.85]]

/** The skywalk above the garden and the old Fourteenth Street bridge, both free beneath. */
export const skywalk = new Strip({
  id: 'skywalk',
  kind: 'deck',
  w: 2.3,
  rails: [[0, 99], [0, 99]],
  open: [11, 63.5],
  columns: [16, 30, 44, 58],
  p: [
    [316.7, 132.5, 29.4], [320.2, 129.6, 29.25], [324.2, 127.9, 29.05], [328, 126.9, 28.85], [331.7, 126.7, 28.7], [335.2, 127.4, 28.5], [338.3, 129.2, 28.35], [341.2, 131.8, 28.2],
    [343.3, 135, 28], [344.2, 141.7, 27.75], [343.6, 148.3, 27.45], [344.2, 155, 27.2], [348.3, 161.7, 26.95], [351, 164.2, 26.8], [354.4, 165.9, 26.7], [357.5, 166.9, 26.65], [360.5, 167.1, 26.6],
  ].flat(),
})
export const bridge = new Strip({
  id: 'bridge',
  kind: 'deck',
  w: 5.7,
  rails: [[0.4, 32.5], [0.4, 34]],
  open: [9.8, 29.8],
  p: [420.5, -9.83, 19.1, 431, -6.53, 19.3, 443, -2.75, 19.4, 454.5, 0.87, 19.45],
})
const spans = [skywalk, bridge]
export const headroom = 1.2

export const inside = (x: number, z: number, p: readonly (readonly number[])[]) => {
  let odd = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [a, b] = p[i],
      [c, d] = p[j]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) odd = !odd
  }
  return odd
}
/** Along a leg, 0 to 1, and how far off to the right of it. */
function beside(x: number, z: number, a: readonly number[], b: readonly number[]) {
  const u = b[0] - a[0],
    v = b[1] - a[1],
    l = u * u + v * v || 1
  return [((x - a[0]) * u + (z - a[1]) * v) / l, ((z - a[1]) * u - (x - a[0]) * v) / Math.sqrt(l)]
}
/** The nearest place on a line, its level and how far off it is, whether to the right of it, and whether past either end. */
export function nearest(x: number, z: number, line: readonly (readonly number[])[]) {
  let far = Infinity,
    y = 0,
    inner = 0,
    right = true,
    past = false
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1],
      b = line[i],
      [raw, d] = beside(x, z, a, b),
      t = Math.max(0, Math.min(1, raw)),
      l = Math.hypot(x - a[0] - (b[0] - a[0]) * t, z - a[1] - (b[1] - a[1]) * t)
    if (l < far) {
      far = l
      y = (a[2] ?? 0) + ((b[2] ?? 0) - (a[2] ?? 0)) * t
      inner = (a[3] ?? a[2] ?? 0) + ((b[3] ?? b[2] ?? 0) - (a[3] ?? a[2] ?? 0)) * t
      // Nearest to a corner it lies on the outside of the turn.
      const c = line[i + 1],
        turn = raw > 1 && c ? beside(c[0], c[1], a, b)[1] : raw < 0 && i > 1 ? beside(b[0], b[1], line[i - 2], a)[1] : 0
      right = turn ? turn < 0 : d >= 0
      past = (raw < 0 && i === 1) || (raw > 1 && !c)
    }
  }
  return { far, y, inner, right, past }
}
/** Where on a free walk, and how far off its middle. */
export function onSpan(s: Strip, x: number, z: number, reach = 0) {
  let best: { s: number; d: number } | undefined
  s.legs.forEach((q, i) => {
    const e = x - q.a,
      f = z - q.b,
      raw = e * q.u + f * q.v
    if ((i === 0 && raw < 0) || (i === s.legs.length - 1 && raw > q.l)) return
    const t = Math.max(0, Math.min(q.l, raw)),
      d = Math.hypot(e - q.u * t, f - q.v * t)
    if (d <= s.w + reach && (!best || d < Math.abs(best.d))) best = { s: q.s + t, d: f * q.u - e * q.v < 0 ? -d : d }
  })
  return best
}
const box = [305, 470, -56, 176]
export const byPark = (x: number, z: number) => x > box[0] && x < box[1] && z > box[2] && z < box[3]
const reach = (p: readonly (readonly number[])[], by = 0) => {
  const x = p.map((q) => q[0]),
    z = p.map((q) => q[1])
  return [Math.min(...x) - by, Math.max(...x) + by, Math.min(...z) - by, Math.max(...z) + by]
}
const within = ([x0, x1, z0, z1]: number[], x: number, z: number) => x >= x0 && x <= x1 && z >= z0 && z <= z1
const spanBox = spans.map((s) => reach(s.legs.map((q) => [q.a, q.b]).concat([s.at(s.length)]), s.w + 1)),
  bandBox = bands.map((b) => reach(b.line, b.wide)),
  rampBox = ramps.map((r) => reach(r.p)),
  roomBox = reach(rooms),
  roofBox = reach(roof),
  stageBox = reach(stage)
/** Halfway down a ramp and how far, or nothing beside it. */
function down({ p: [a, b, c, d], from, to }: Ramp, x: number, z: number) {
  if (!inside(x, z, [a, b, c, d])) return
  const off = (p: Point, q: Point) => Math.abs(beside(x, z, p, q)[1]),
    [s, t] = [off(a, b), off(d, c)]
  return from + ((to - from) * s) / (s + t || 1)
}
export const inRooms = (x: number, z: number, y: number) => y < soffit && within(roomBox, x, z) && inside(x, z, rooms)
/** The floor of whatever is built here, unless one is beneath it. */
export function waterlooDeck(x: number, z: number, level?: number) {
  if (!byPark(x, z)) return
  for (let i = 0; i < spans.length; i++) {
    if (!within(spanBox[i], x, z)) continue
    const at = onSpan(spans[i], x, z)
    if (!at) continue
    const y = spans[i].height(at.s)
    if (level === undefined || level > y - headroom || !spans[i].passable(at.s)) return y
  }
  if (level !== undefined && inRooms(x, z, level)) return floor
  for (let i = 0; i < ramps.length; i++) if (within(rampBox[i], x, z)) {
    const y = down(ramps[i], x, z)
    if (y !== undefined) return y
  }
  if (within(stageBox, x, z) && inside(x, z, stage)) return floor
  if (within(roofBox, x, z) && inside(x, z, roof)) return top
  for (let i = 0; i < bands.length; i++) if (within(bandBox[i], x, z)) {
    const { far, y, inner, right, past } = nearest(x, z, bands[i].line)
    if (right && !past && far <= bands[i].wide) return across(y, inner, far, bands[i].wide)
  }
}
/** The level on a band so far in from its edge. */
export const across = (y: number, inner: number, far: number, wide: number) => y + (inner - y) * Math.max(0, (far - 1) / (wide - 1))

/** The gate of the yard is slid back along its wall; the bridge's one pier parts the creek, with a cutwater at both ends. */
export const gate: Wall = { a: [364.6, -47.4], b: [369.4, -45.77], to: 21.9, rail: true }
export const pier = 19.8
export const piers: Wall[] = [-0.42, 0.42].map((d) => ({ a: bridge.at(pier + d, -bridge.w - 0.9), b: bridge.at(pier + d, bridge.w + 0.9), to: 18.4 }))
/** What only a body notices: walls over doors, inside the rooms, below a band's edge, and rails. */
const guards: Wall[] = [
  ...doors,
  ...roomWalls,
  gate,
  ...piers,
  ...bands.filter((b) => b !== southBand).flatMap((b) => run(b.line.map(([x, z]) => [x, z]), b.line.map((p) => p[2] + (b.rail ? 1.1 : 0.05)))),
  ...returns.map(([a, b, y]): Wall => ({ a, b, to: y + 0.05 })),
]
const guardBox = guards.map((g) => reach([g.a, g.b], 1.5))
export function waterlooBarrier(x: number, z: number, y: number, r: number) {
  if (!byPark(x, z)) return false
  for (let i = 0; i < guards.length; i++) {
    if (!within(guardBox[i], x, z)) continue
    const { a, b, from = -99, to } = guards[i]
    if (y < to - 0.1 && y > from - 1.7 && nearest(x, z, [a, b]).far < r + 0.1) return true
  }
  for (let i = 0; i < spans.length; i++) {
    if (!within(spanBox[i], x, z)) continue
    const s = spans[i],
      at = onSpan(s, x, z, r)
    if (!at) continue
    const deck = s.height(at.s)
    if (y < deck - headroom) {
      if (!s.passable(at.s) || (Math.abs(at.d) < 0.35 + r && s.columns.some((c) => Math.abs(c - at.s) < 0.35 + r))) return true
    } else if (y < deck + 1.6) {
      const rail = s.row.rails[at.d < 0 ? 0 : 1]
      if (typeof rail !== 'number' && at.s > rail[0] && at.s < Math.min(rail[1], s.length) && Math.abs(Math.abs(at.d) - s.w + 0.1) < r) return true
    }
  }
  return false
}

type Eye = { x: number; y: number; z: number }
const solids = [...parkWalls, ...doors].map((w) => ({ ...w, box: reach([w.a, w.b]) })),
  solidBox = reach(solids.flatMap((w) => [w.a, w.b]))
/** Whether a wall of the park cuts a line of sight or fire. The walls are thinner than the distance at which such lines are tried. */
export function parkShut(from: Eye, to: Eye) {
  const [x0, x1, z0, z1] = [Math.min(from.x, to.x), Math.max(from.x, to.x), Math.min(from.z, to.z), Math.max(from.z, to.z)]
  if (x0 > solidBox[1] || x1 < solidBox[0] || z0 > solidBox[3] || z1 < solidBox[2]) return false
  return solids.some(({ a, b, from: low = -99, to: high, box: o }) => {
    if (x0 > o[1] || x1 < o[0] || z0 > o[3] || z1 < o[2] || !crosses([from.x, from.z], [to.x, to.z], a, b)) return false
    const s = Math.abs(beside(from.x, from.z, a, b)[1]),
      t = Math.abs(beside(to.x, to.z, a, b)[1]),
      y = from.y + ((to.y - from.y) * s) / (s + t || 1)
    return y > low && y < high
  })
}

// The inlet: a round wall in the pond with an open roof on it, and its hall.
export const drum = { x: 411.2, z: 160.9, r: 17.2, inner: 8.7, deck: 17.7, rim: 18.5, eave: 22.4 }
export const pondLevel = 13.6
export const pond: Point[] = [[393, 141], [394.3, 135.6], [397.4, 128.6], [403, 122.6], [408.4, 117], [411, 113.4], [419, 110], [424.3, 107.3], [429.2, 103.8], [432.4, 100.4], [435.7, 95.8], [438.1, 88.4], [439.1, 81], [438.8, 75.3], [437.6, 69], [434.5, 62], [430.4, 57], [429.2, 52.6], [429.2, 50.6], [428.8, 47], [447.8, 47], [446.3, 64], [445.8, 153.9], [441, 157.9], [434, 163.6], [429, 166.5], [397.6, 154], [397.6, 152.4], [394.4, 147]]
/**
 * Waller Creek from the pond up to the weir of boulders: z, and x of its water's
 * west and east edge, off the City's aerial of early 2025 and, in the shade of
 * the bridge and the trees, a photograph of August 2026.
 */
export const channel: [z: number, west: number, east: number][] = [
  [57, 430.4, 446.9], [52, 429.2, 447.4], [47, 428.8, 447.8], [44, 428.8, 447.75], [41, 429.3, 447.7], [38, 430.2, 447.6], [35, 430.9, 447.4], [31.6, 431.1, 447.1], [30, 431.5, 446.6], [27, 432.1, 445.7],
  [23, 432.2, 444.7], [20, 431.9, 443.9], [17, 431.1, 443.2], [14, 430.3, 442], [11, 429.6, 441.2], [8, 429, 440.7], [4, 429, 440.7], [0, 429.4, 441.3], [-4, 430.2, 441.9], [-8, 431.2, 441.4],
  [-11, 431.4, 439], [-14, 431.3, 437.2], [-18, 431.2, 436.6], [-24, 431.5, 436.2], [-30, 432, 435.9], [-35, 432, 435.9], [-40, 431.3, 436.8], [-46, 430.8, 437.2], [-52, 431.1, 437.6], [-57, 431.6, 438.1], [-61.4, 431.8, 437.6],
]
/** Both edges of the creek's water at one z. */
export function shores(z: number): [number, number] {
  let i = 1
  while (i < channel.length - 1 && channel[i][0] > z) i++
  const [a, b] = [channel[i - 1], channel[i]],
    t = Math.max(0, Math.min(1, (a[0] - z) / (a[0] - b[0])))
  return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
}
/** Whether the creek's water lies here, or no further off than so. */
export function inChannel(x: number, z: number, by = 0) {
  if (z > 57 || z < -61.4 || x < 428 || x > 449) return false
  const [w, e] = shores(z)
  return x > w - by && x < e + by
}
/** How far below the sill, the upper edge of the concrete floor that runs aslant from wall to wall. */
export const pastSill = (x: number, z: number) => z - 31.2 + 0.32 * (x - 431.1)
/**
 * The creek's level. The contours of 2021 have it between 13.45 and 14.06 all the
 * way from the pond to the weir, and above that between 14.06 and 14.67. On the
 * photograph it lies as high as the pond but for a step of a few centimetres at
 * the sill, and comes down a riffle by the bridge.
 */
export function creekLevel(x: number, z: number) {
  const step = (from: number, to: number) => Math.max(0, Math.min(1, (z - from) / (to - from)))
  if (z > -3) {
    const t = Math.max(0, Math.min(1, pastSill(x, z) / 2.5))
    return pondLevel + 0.06 * (1 - t * t * (3 - 2 * t))
  }
  return z > -50 ? pondLevel + 0.06 + 0.19 * step(-3, -9) : pondLevel + 0.25 + 0.63 * step(-53.6, -57.4)
}
/** The rock that just breaks the water, and the rubble under the western arch. */
export const flatRock: Point[] = [[434.4, 34.2], [435, 33.5], [436.1, 33.6], [436.6, 34.6], [436.3, 35.8], [435.7, 36.4], [435, 35.6]]
export const rubbleBar: Point[] = [[428.6, 5.6], [431, 5.8], [433.4, 4.8], [434.6, 1.4], [436.2, 0.2], [437.2, -2.2], [436.4, -5.6], [433, -7.2], [429.6, -5]]
/** The bar of gravel above the bridge, and the courses of limestone on both banks below it. */
export const gravelBar: Point[] = [[435.9, -37.4], [439.2, -38], [441.2, -31], [442.4, -23], [442.6, -16], [442.1, -13.2], [440.5, -12.1], [438.2, -13], [436.7, -13.6], [436.2, -15.6], [435.8, -22], [435.3, -30]]
export const ledges: Point[][] = [
  [[431.4, 31.4], [432.3, 27], [432.4, 23], [432.1, 20], [431.3, 17], [430.5, 14], [429.8, 11], [429.2, 8], [429.2, 5.5], [427.2, 5.5], [427.2, 8], [427.8, 11], [428.4, 14], [427.2, 17.5], [427.3, 21], [428.4, 24.5], [430.3, 29.8]],
  [[440.6, 3], [440.5, 8], [441, 11], [441.8, 14], [443, 16.6], [445, 16.4], [443.8, 14], [443, 11], [442.6, 8], [442.6, 3]],
]
/** Two spits of concrete that part the water before the inlet. */
export const spits: Point[][] = [
  [[440.2, 49.3], [441.3, 49.3], [441.4, 56.5], [442.8, 60.6], [442.6, 64.1], [440.3, 66.5], [437.5, 61], [439.9, 56.5]],
  [[432.7, 104.6], [430, 104.8], [426, 121.5], [420.4, 129.6], [420.8, 138], [421.8, 138], [432.4, 115.3]],
]
export const spitTop = [16.5, 15.9]
const ringOf = (points: Point[]): Point[] => {
  let area = 0
  points.forEach(([x, z], i) => {
    const [X, Z] = points[(i + 1) % points.length]
    area += x * Z - X * z
  })
  return area < 0 ? points : [...points].reverse()
}
export const service: BrazosPlate = [ringOf([[383.3, 159.4], [375.6, 183.6], [420.3, 197.6], [428, 173.4]]), null, 23.8]
const drumRing = ringOf(Array.from({ length: 24 }, (_, i): Point => [drum.x + drum.r * Math.cos((i * Math.PI) / 12), drum.z + drum.r * Math.sin((i * Math.PI) / 12)]))

/** Garages across Trinity Street, buildings 592310, 529265 and 529639, for whoever is led past them; their western recesses are left out. */
export const neighbours: Point[][] = [
  [[353.35, -95.29], [364.03, -128.84], [286.22, -153.66], [260.41, -72.78], [338.49, -47.87], [349.13, -81.33], [344.26, -82.87], [348.69, -96.77]],
  [[329.67, -24.52], [294.95, -36.07], [284.68, -18.33], [298.31, -14.04], [299.6, -18.15], [325.15, -10.1]],
  [[243.53, -16.69], [226.48, 28.44], [304.98, 53.28], [319.49, 7.35]],
]
/** The small house by Trinity Street that was there before, building 677405. */
export const restroom: Point[] = [[323.76, 88.63], [321.97, 103.26], [327.71, 103.95], [329.49, 89.34]]
/** Planted islands with a kerb to sit on: before the crescent wall, and in the court. */
export const islands: [Point[], number][] = [
  [[[373.3, 62.6], [371.3, 64.9], [370.6, 69.1], [371.5, 73.6], [374, 77], [376.8, 77.9], [375, 69]], 20.5],
  [[[380.7, 7.6], [382.2, 1.4], [385.5, -2.8], [390.3, -4.7], [394, -4.2], [395, -1.6], [388.3, 5.2]], 20.6],
]
const slab = ({ a, b, from, to }: Wall): BrazosPlate => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    u = ((b[0] - a[0]) / l) * thick * 0.5,
    v = ((b[1] - a[1]) / l) * thick * 0.5,
    // A little past both ends, so that no corner stands open.
    e = 0.5
  return [ringOf([[a[0] - u * e - v, a[1] - v * e + u], [b[0] + u * e - v, b[1] + v * e + u], [b[0] + u * e + v, b[1] + v * e - u], [a[0] - u * e + v, a[1] - v * e - u]]), from ?? null, to]
}
/** The canopy's own frame: metres along its beams to the east, and across them to the south. */
const [cu, cv] = [Math.cos(Math.PI / 10), Math.sin(Math.PI / 10)]
export const lattice = (a: number, b: number): Point => [356 + a * cu - b * cv, 22 + a * cv + b * cu]
export const canopyLevel = 27.5
export const canopy: Point[] = [[342.4, 2], [347.3, -0.9], [350.8, -2.2], [355.3, -6.4], [361.5, -8.7], [368.9, -6.8], [373.1, -2.9], [374.7, 1.3], [377.6, 9.1], [377, 14.9], [374.7, 25.2], [372.1, 36.9], [370.9, 43], [367, 48.5], [362.4, 51.7], [356.6, 50.1], [354.1, 47.2], [346.3, 45.9], [339.8, 46.5], [335.6, 42], [334.7, 37.5], [335.3, 31], [338.9, 18.8], [341.5, 7.1]]
/** The nine great beams from west to east and the six across them, 6.1 m apart. */
export const beams = { across: [-27, -20.9, -14.8, -8.7, -2.6, 3.5, 9.6, 15.7, 21.8], along: [-15, -8.8, -2.7, 3.4, 9.6, 15.7] }
/** What stands in the yard behind the rooms: the walled plant, racks of barriers, and a tour bus. */
export const parked: { kind: 'plant' | 'racks' | 'bus'; p: Point[]; top: number }[] = [
  { kind: 'plant', p: ringOf([[358.6, -28.4], [362.6, -27.1], [359.2, -13.3], [354.3, -14.7]]), top: 22 },
  { kind: 'racks', p: ringOf([[365, -43.4], [367.6, -42.6], [363.6, -29], [361, -29.8]]), top: 21 },
  { kind: 'bus', p: ringOf([[371.4, -27.4], [373.9, -26.7], [370.7, -15.9], [368.2, -16.6]]), top: 22.8 },
]
export const inletPlates: BrazosPlate[] = [
  [drumRing, null, drum.rim],
  service,
  ...[...parkWalls, ...doors].map(slab),
  ...spits.map((p, i): BrazosPlate => [ringOf(p), null, spitTop[i]]),
  ...islands.map(([p, y]): BrazosPlate => [ringOf(p), null, y]),
  [ringOf(kiosk), null, kioskTop],
  ...parked.map(({ p, top }): BrazosPlate => [p, null, top]),
  [ringOf(canopy), canopyLevel, canopyLevel + 0.9],
]
export const waterlooPlates = (b: Building) => (isWaterloo(b.id) ? inletPlates : [])

/** Columns read off the photograph of August 2026: four on the hard ground, the rest on the stage. */
export const columns: Point[] = [
  [367, 35.8], [367.9, 33.6], [371.1, 18.2], [371.6, 15.6],
  [360.2, 33.9], [358.1, 32.6], [363.5, 16.4], [364.1, 11.7],
  [349.8, 38.4], [348.8, 31.2], [349.2, 26.1], [350, 23.2], [351.6, 18.9], [354.2, 13.2], [356.5, 9.2],
]
// And those on the plaza and the planted roofs, under the crossings of the beams.
beams.along.forEach((a, i) =>
  beams.across.forEach((b, j) => {
    const p = lattice(a + 0.9 * Math.sin(i * 7 + j * 3), b + 1.1 * Math.sin(i * 3 + j * 5))
    if (!inside(p[0], p[1], canopy) || !inside(p[0], p[1], roof)) return
    if (parkWalls.some((w) => nearest(p[0], p[1], [w.a, w.b]).far < 0.6)) return
    columns.push(p)
  })
)
/** What was left standing on the stage and before it: x, z, turn, length, depth, height. */
export const gear: [string, number, number, number, number, number, number][] = [
  ['amp', 352.5, 29.6, 1.88, 1.5, 0.7, 1.35],
  ['amp', 354.4, 21.4, 1.88, 1.5, 0.7, 1.35],
  ['case', 357.4, 38.8, 0.4, 1.2, 0.8, 1],
  ['case', 361.6, 9.6, 1.2, 1.2, 0.8, 1],
  ['case', 366.9, -5.6, 0.3, 1.2, 0.8, 1],
  ['case', 372.6, 6.2, 0.2, 1.2, 0.8, 1],
  ['desk', 401.2, 37.6, 1.88, 2.6, 0.9, 1.1],
]
/** Live oaks and other trees of the park that no older list has. */
export const waterlooPosts = () => [
  ...columns.map(([x, z]) => ({ x, z, r: 0.17 })),
  ...gear.map(([, x, z, , w, d]) => ({ x, z, r: (w + d) / 4 })),
]

export const inPond = (x: number, z: number) => x > 393 && x < 448.5 && z > 55 && z < 167 && inside(x, z, pond)
/** The crest of the weir, where the creek's own water ends. */
export const weir = -57.8
/** Where the park draws the creek itself, from the weir down, and under the pond's east bank, where its middle once ran. */
export const stillWater = (x: number, z: number) => x > 393 && x < 450 && z > weir && z < 167
/** Where its water falls and is heard, the riffle by the bridge and the weir: x and z of the middle, half its width, and from which level to which. */
export const rapids = [[436.3, -6, 5.1, 13.85, 13.66], [434.8, -55.5, 3.3, 14.48, 13.85]]
/** Whether something of the park now stands here, or its own floor lies over the ground. */
export const onPark = (x: number, z: number) => byPark(x, z) && (waterlooDeck(x, z) !== undefined || inletPlates.some(([p, base]) => base === null && inside(x, z, p)))

const circle = (x: number, z: number, r: number, n = 18): Point[] => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i * 2 * Math.PI) / n), z + r * Math.sin((i * 2 * Math.PI) / n)])
/** Even ground laid out in the park, from the aerial of 2025. */
export const promenade: Point[] = [
  [368, -62], [380, -68], [389, -52], [398, -37], [402, -26], [407, -17.6], [416, -13.6], [422.4, -15.4], [418.6, -4.2], [415.4, -2], [412.4, 0], [407, 5], [405, 14], [404.4, 26], [406.4, 37],
  [410, 45], [419.4, 49], [417.6, 54.6], [412, 53.4], [407, 62], [396, 71], [384, 78.4], [379.6, 82.4], [377, 84.6], [374.4, 78], [380, 76], [394, 66], [400, 58], [407, 49.4], [399, 39], [400, 30], [401, 18], [400.6, 7],
  [397.4, -4.4], [394.3, -8.2], [397.1, -11.6], [399.2, -16.4], [399, -20.3], [396.4, -26.8], [395.1, -31.7], [391.4, -38.3], [387.3, -41.8], [381, -42], [374, -44.6], [364.3, -48],
]
export const apron: Point[] = [steps[0], [376, 9.1], [381, 9.6], [378.7, 13], [377.8, 20], [376.7, 29], [374.4, 38], [371.9, 45.4], [371.9, 51.5], [374, 60.6], [370, 53], [367.4, 48.6], steps[1]]
export const courtFloor: Point[] = [[376, 9], [375.6, 1.4], [375, -5.2], [375.1, -8.6], [376.5, -13.8], [379.9, -18.7], [386.9, -15], [394.3, -8.4], [397.4, -4.4], [395, -1.6], [381, 9.4]]
export const crescent: Point[] = [[372.6, 59.7], [367.9, 64.7], [365.3, 69.1], [364, 73.6], [363.7, 79.9], [362, 82.6], [368.3, 84.4], [376, 85.2], [377, 84.6], [374.4, 78], [378.4, 77.4], [374, 60.4]]
export const yard: Point[] = [yardWest[1], yardWest[0], yardEast[0], yardEast[1], yardEast[2], [374, -44.6], [369.6, -46.2]]
export const commons: Point[] = [[329, 75.6], [336, 76], [345.5, 74], [352, 78], [352.6, 84], [354, 89], [346, 88], [340, 90], [335, 94], [334.6, 103], [330.6, 104.5], [330.6, 88], [324, 87.4]]
export const mulch: Point[] = [[345, 107.5], [350, 105.8], [353.3, 108.8], [354.2, 104.2], [355, 100], [358.3, 99.2], [362, 100.8], [361.7, 105], [360, 108.3], [361.2, 111.7], [365, 112.9], [369.2, 115.8], [370.4, 122.5], [366.7, 126.7], [350, 122.9], [345, 122], [340.8, 119.2], [340, 115], [342.5, 111.7]]
export const playLawn: Point[] = [[354.2, 95.4], [361.7, 95], [366.7, 100], [373.3, 105.8], [370.8, 110.8], [366.7, 112.9], [362, 111.7], [360.4, 108.3], [362, 102.5], [358.3, 99.2]]
export const lawn: Point[] = [
  [378.6, 14], [381.2, 10], [388.6, 6], [395.4, -0.4], [398.4, 1.6], [400, 8], [400.6, 17], [399.6, 30], [398.6, 39], [405.8, 48.8], [399.6, 57.4], [393.6, 65.2], [380.2, 75.4], [378.6, 76], [376.8, 72], [374.6, 61],
  [372.4, 51.6], [372.4, 45.6], [374.8, 38], [377.1, 29], [378.2, 20],
]
/** The grey granite at the head of the lawn, and the loose rock over the pond. */
export const pavers: Point[] = [[400.8, 9], [405.8, 11], [404.8, 16], [404.4, 26], [406, 36], [399.6, 38.4], [400.4, 30], [401.3, 18]]
export const rock: Point[] = [[391.7, 116.8], [408.2, 117.2], [403, 122.6], [397.4, 128.6], [394.3, 135.6], [393, 141], [394.4, 147], [397.6, 152.4], [394, 155.4], [385.4, 154], [383.3, 141.7], [386.7, 126.7]]
export const lebermann = { x: 360, z: 149.2, r: 8.7 }
/** Along the creek behind the inlet's hall, level on its bank. */
export const creekWalk: Point[] = [[432, 167.4], [431, 174], [428.2, 184], [423.6, 197]]
/** Paths on the ground: width, then their middle. */
export const walks: [number, Point[]][] = [
  [2.4, [[376.6, 17.4], [388, 19.8], [400.4, 19.2]]],
  [2.6, [[372, 40.6], [380.4, 48], [388, 58], [394.6, 67]]],
  [4.4, [[381.6, 105.6], [372, 99.4], [364, 94], [355, 90], [346, 91.4], [338, 96.6], [333.6, 104], [333, 114], [336.4, 122.6], [342.4, 129.6], [349, 133.8]]],
  [4.6, [[349, 133.8], [357.5, 133.9], [365, 134.9], [371.7, 139.2], [375.4, 145], [375.8, 152.5], [372.5, 160], [366.7, 165.4], [360, 167.1]]],
  [4.6, [[283, 188], [295, 181], [302.5, 177.4], [308, 168.3], [306.7, 157.5], [306.4, 148.3], [310, 140], [317, 132.3]]],
  [3.2, [[351.6, 167.4], [354.6, 171.6], [356.9, 175.4], [356.3, 178.4], [354.6, 181.8], [352.9, 185.2], [351.3, 187.7], [349.4, 187.6], [347.4, 184.6], [345.2, 181.4], [342.6, 178], [339.4, 174.8], [336, 172], [332.8, 169.7], [329.6, 167.6], [326.8, 166.2], [324.4, 166.6], [323.8, 169], [325, 173.3], [326.4, 177.4], [327.6, 181], [328.7, 185], [328, 188.4], [324.4, 190.7], [320.6, 192.2], [314.4, 192.2], [308, 191]]],
  [2.4, [[357.8, 177], [357.6, 196]]],
  [2.6, [[350.4, 147], [345.6, 148.6]]],
  [5.6, [[412.8, -2], [417.4, 8], [421.4, 16], [425, 24], [427, 31], [427.2, 36], [426.4, 42], [426.2, 51]]],
  [4, [[443, 158.6], [448.4, 154.4], [458, 144], [473, 138]]],
  [3, creekWalk],
  [3.4, [[343.6, 44], [343.8, 56], [346, 66]]],
]
const under = [promenade, apron, courtFloor, crescent, yard, commons, mulch, playLawn, lawn, rock, circle(lebermann.x, lebermann.z, 9), stage, pond, ...ramps.map((r) => r.p)]
const underBox = under.map((p) => reach(p, 0.6))
/** Whether paving, water or turf of the park lies here, a little to spare. */
export function paved(x: number, z: number, by = 0) {
  if (!byPark(x, z)) return false
  return under.some((p, i) => within(underBox[i], x, z) && inside(x, z, p)) || inChannel(x, z, by) || walks.some(([w, p]) => nearest(x, z, p).far < w / 2 + by) || spans.some((s) => !!onSpan(s, x, z, by))
}

// Trees: x, z, height, and how far the crown reaches, from the aerial. The two
// giant live oaks of the Tree Deck come first.
export const parkTrees: [number, number, number, number][] = [
  [345.6, 70.4, 13, 9.4], [355.6, 63.6, 11.5, 8], [349.6, 57, 7, 4],
  [416.4, 57.4, 8.5, 5.6], [393, 98.6, 9, 6], [407.6, 100, 9, 6], [416.6, 100.4, 6, 3.4], [382.4, 84.6, 6, 3.2], [380.6, 113, 10, 6.4], [377.4, 121, 10, 6.4], [386.8, 1.2, 7, 4.2], [373, 70, 5.4, 3],
  [418, 36.4, 6, 3.4], [417.2, 27, 5, 2.4], [424.7, 9, 9, 5.8],
  [345, 100.8, 9.6, 6.4], [358, 127.6, 10, 7], [339.6, 121.4, 6.4, 3.6], [345.6, 126.8, 6, 3.4],
  [318.8, 137.4, 7, 4.4], [327.8, 144.4, 6.4, 3.6], [336, 158, 9.6, 6.4], [313.6, 178.6, 8, 5.4], [334, 180, 7, 4.4], [321.4, 167.2, 5, 2.6], [329, 172.4, 5, 2.4], [340, 166, 6, 3.4], [355, 140.4, 5, 2.6], [367, 139.8, 5, 2.4], [351.4, 157.2, 5, 2.4],
  [375, 131.4, 7, 3.8], [381.4, 146, 6, 3.2], [381, 158, 6, 3.4], [371.6, 175, 7, 4], [365, 180, 7, 4], [368, 190, 7, 4],
  [315, 104, 6, 3.6], [318, 113, 7, 4.4], [323, 108, 6, 3.6], [327.4, 118, 6, 3.8], [312.6, 123, 6, 3.4], [306, 130, 6, 3.4], [334.4, 58, 5, 2.8], [336.6, 52, 5, 2.6], [330.6, 66.6, 5, 2.8],
  [357.6, -45.6, 4.6, 1.4], [355.2, -39, 4.6, 1.4], [352.6, -31, 4.6, 1.4], [348.6, -17.6, 4.6, 1.4], [345.4, -8.4, 4.6, 1.4], [329.4, 41, 4.6, 1.4], [326.8, 49, 4.6, 1.4], [324.4, 57, 4.6, 1.4], [316.6, 82, 4.6, 1.4], [313.8, 91, 4.6, 1.4],
]
/** Where the lists of older trees no longer hold: the ground that was dug over from 2017 to 2021. */
const dug: Point[] = [[371, -62], [392, -62], [405, -30], [414, -13], [447, -12], [447.6, 154], [430, 170], [429, 205], [262, 205], [307, 112], [348, -11]]
export const waterlooCleared = ([x, z]: readonly number[]) => x > 262 && x < 448 && z > -62 && z < 205 && (inside(x, z, dug) || inChannel(x, z, 0.5))
