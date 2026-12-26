import { crosses, off } from './wallWay'
import { bands, bridge, doors, drum, gate, headroom, inRooms, islands, kiosk, neighbours, onSpan, parked, parkWalls, piers, restroom, returns, roomWalls, service, skywalk, southBand, spits, thick } from './waterlooPlan'
import type { Point } from './world'
import type { Strip } from './confluencePlan'

// The way through Waterloo Park for whoever chases somebody: round its walls,
// through the three doors to the rooms under the plaza, and onto the skywalk
// and the bridge by their ends. A few places to walk by, and the shortest way
// from each to each, worked out once when first needed. Every answer depends
// only on the two places asked about.
type Place = { x: number; y: number; z: number }
type Leg = { a: Point; b: Point }
/** The ground with all that stands on it, the rooms, and the two free walks. */
export type Layer = 0 | 1 | 2 | 3
const legs = (p: readonly (readonly number[])[], closed = false): Leg[] =>
  (closed ? [...p, p[0]] : p).slice(1).map((b, i) => ({ a: [p[i][0], p[i][1]], b: [b[0], b[1]] }))
/** The filled ends of a free walk. */
const ends = (s: Strip): Leg[] => {
  const [from, to] = s.row.open!
  return [
    ...[-s.w, s.w].flatMap((d) => [...legs([0, from / 2, from].map((t) => s.at(t, d))), ...legs([to, (to + s.length) / 2, s.length].map((t) => s.at(t, d)))]),
    ...[from, to].map((t) => ({ a: s.at(t, -s.w), b: s.at(t, s.w) })),
  ]
}
/** Garages next door: whoever walks from place to place goes round them, but between two places far from the park they alone send nobody through it. */
const garages = neighbours.flatMap((p) => legs(p, true))
const round = Array.from({ length: 16 }, (_, i): Point => [drum.x + drum.r * Math.cos((i * Math.PI) / 8), drum.z + drum.r * Math.sin((i * Math.PI) / 8)])
const walls: Leg[][] = [
  [
    ...parkWalls, gate, ...piers, ...bands.flatMap((b) => (b === southBand ? [] : legs(b.line))), ...returns.map(([a, b]) => ({ a, b })), ...islands.flatMap(([p]) => legs(p, true)), ...spits.flatMap((p) => legs(p, true)),
    ...legs(kiosk, true), ...parked.flatMap(({ p }) => legs(p, true)), ...legs(round, true), ...legs(service[0], true), ...legs(restroom, true), ...ends(skywalk), ...ends(bridge),
    // The columns beneath them, as square as waterlooBarrier has them.
    ...[skywalk, bridge].flatMap((s) => s.columns.flatMap((c) => legs([s.at(c - 0.27, -0.27), s.at(c + 0.27, -0.27), s.at(c + 0.27, 0.27), s.at(c - 0.27, 0.27)], true))),
    ...garages,
  ],
  [...parkWalls, ...roomWalls],
]
export const ports = doors.map(({ a, b }): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])
const spans: [Layer, Strip][] = [[2, skywalk], [3, bridge]]
const half = thick / 2
/** Six numbers to a wall: its box first, for most walls are far off. */
const rows = walls.map((list) => Float64Array.from(list.flatMap(({ a, b }) => [Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1]), a[0], a[1], b[0], b[1]])))

/** Which layers a place belongs to: in a doorway two. */
export function layersAt({ x, y, z }: Place): Layer[] {
  for (const [k, s] of spans) {
    const at = onSpan(s, x, z)
    if (at && y > s.height(at.s) - headroom) return at.s < 1.6 || at.s > s.length - 1.6 ? [k, 0] : [k]
  }
  const own: Layer = inRooms(x, z, y) ? 1 : 0
  return doorOf({ x, y, z }) < 0 ? [own] : [own, own ? 0 : 1]
}
const portAt = (p: Point, r: number) => ports.findIndex((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < r)
/** The doorway somebody stands in. */
const doorOf = ({ x, y, z }: Place) => (y < 22 ? portAt([x, z], 1.1) : -1)
const sideOf = ({ a, b }: Leg, [x, z]: Point) => (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0])
const within: Point = [366, -4]
/** Whether a post stands so near a stretch, between its two ends. */
function hinders(p: Point, q: Point, [x, z]: Point, room: number) {
  const u = q[0] - p[0],
    v = q[1] - p[1],
    l = u * u + v * v,
    t = (x - p[0]) * u + (z - p[1]) * v
  return t > 0 && t < l && ((z - p[1]) * u - (x - p[0]) * v) ** 2 < room * room * l
}
/**
 * Whether a straight line on one layer keeps its distance from the walls
 * there; without a distance it only must not cross them. From the ground a
 * doorway is a wall, but for one who stands in it. `alone` leaves the houses next door out.
 */
export function open(layer: Layer, p: Point, q: Point, room?: number, doorway = -1, leave = false, alone = false) {
  if (layer > 1) {
    // A little further from the rails than a body has to be, or as near as it already is.
    const s = spans[layer - 2][1],
      n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.4),
      edge = Math.max(s.w - 0.55, Math.abs(onSpan(s, p[0], p[1], 0.4)?.d ?? 0))
    for (let i = 0; i <= n; i++) {
      const at = onSpan(s, p[0] + ((q[0] - p[0]) * i) / (n || 1), p[1] + ((q[1] - p[1]) * i) / (n || 1), 0.4)
      if (!at || (i && i < n && Math.abs(at.d) > edge + 0.01)) return false
    }
    return true
  }
  const near = room ?? 0,
    [x0, x1, z0, z1] = [Math.min(p[0], q[0]) - near, Math.max(p[0], q[0]) + near, Math.min(p[1], q[1]) - near, Math.max(p[1], q[1]) + near],
    row = rows[layer],
    count = row.length - (alone && !layer ? garages.length * 8 : 0)
  for (let i = 0; i < count; i += 8) {
    if (row[i] > x1 || row[i + 1] < x0 || row[i + 2] > z1 || row[i + 3] < z0) continue
    const { a, b } = walls[layer][i / 8]
    if (crosses(p, q, a, b)) return false
    if (!near) continue
    // One who stands by a wall may leave it, and somebody may be sought there: only what lies on the way counts.
    if (leave ? hinders(p, q, a, near) || hinders(p, q, b, near) : off(p, q, a) < near * near || off(p, q, b) < near * near || off(a, b, p) < near * near || off(a, b, q) < near * near) return false
  }
  if (!layer) {
    const [k, l] = [portAt(p, 0.05), portAt(q, 0.05)]
    for (let i = 0; i < doors.length; i++)
      // A doorway is seen only from outside, for the plaza lies over the rooms.
      if (i === k || i === l || i === doorway ? sideOf(doors[i], i === l ? p : q) * sideOf(doors[i], within) > 0 : crosses(p, q, doors[i].a, doors[i].b)) return false
  }
  return true
}

/** Places to walk by: layer, x, z. Picked by pipeline/waterloo-ways.mjs. */
export const stops: [Layer, number, number][] = [
  [0, 358.95, 5.25], [1, 358.95, 5.25], [0, 375.45, -0.3], [1, 375.45, -0.3], [0, 367.7, -10.6], [1, 367.7, -10.6], [2, 317.09, 132.18], [0, 317.09, 132.18], [2, 321.19, 129.18], [2, 326.48, 127.3],
  [2, 332.04, 126.77], [2, 337.28, 128.61], [2, 341.5, 132.26], [2, 343.61, 137.32], [2, 344.09, 142.9], [2, 343.62, 148.5], [2, 344.12, 154.11], [2, 346.67, 159.03], [2, 350.13, 163.4], [2, 355.01, 166.1],
  [2, 360, 167.07], [0, 360, 167.07], [3, 420.98, -9.68], [0, 420.98, -9.68], [3, 454.02, 0.72], [0, 454.02, 0.72], [0, 345, 40.7], [0, 353.3, 9.9], [0, 356.4, 4.4], [0, 357.8, 3.4],
  [0, 359.9, 8.1], [0, 368.2, 9.6], [0, 376.7, 9.9], [0, 377.8, 7.7], [0, 354.8, 40.2], [0, 367.6, 46.1], [0, 373.8, 59.9], [0, 370.1, 65.1], [0, 364.9, 80.1], [0, 363.5, 81.1],
  [0, 351.7, 76.4], [0, 350.7, 77.8], [0, 377.2, 85.4], [0, 376.2, 84], [0, 377.2, 97.6], [0, 376.7, 98.4], [0, 376.8, 1.6], [0, 376.5, -1.8], [0, 374.4, -9.6], [0, 375.8, -14.8],
  [0, 378.7, -18.9], [0, 380.1, -19.9], [0, 395, -7.4], [0, 399.3, -11.2], [0, 400.2, -17.1], [0, 400.2, -20.1], [0, 399.2, -21.5], [0, 392.2, -25.6], [0, 393.8, -25.6], [0, 383.8, -27.9],
  [0, 385.2, -28.9], [0, 387.5, -43], [0, 382.2, -41.8], [0, 379.8, -42.2], [0, 381.2, -43.2], [0, 363.1, -48.2], [0, 364.5, -49.2], [0, 370.8, -46], [0, 370.3, -45.2], [0, 369.8, -47.4],
  [0, 348.4, -0.1], [0, 346.8, 8.7], [0, 443.1, -9.9], [0, 417.3, 48.4], [0, 442.7, 89.4], [0, 385.7, 112.4], [0, 386, 110.7], [0, 445, 110.7], [0, 448.8, 46.3], [0, 438.2, 163],
  [0, 447, 154.1], [0, 392, 141.7], [0, 442.5, 16], [0, 432.3, 31.8], [0, 431.3, 30.4], [0, 378, 78.1], [0, 380.5, 8.8], [0, 385.7, -4], [0, 396.2, -1.4], [0, 440.4, 48.1],
  [0, 442, 48.1], [0, 443.8, 59.9], [0, 419.2, 129.4], [0, 420.6, 139.2], [0, 419.6, 137.8], [0, 422.5, 139], [0, 433.1, 116.3], [0, 363.8, -26.9], [0, 362.8, -28.3], [0, 360.8, -28.6],
  [0, 359.8, -30], [0, 367.8, -43.8], [0, 364.3, -44.4], [0, 382.6, 158.4], [0, 375.4, 184.8], [0, 374.4, 183.4], [0, 421.5, 197.8], [0, 420.1, 198.8], [0, 323.1, 87.6], [0, 330.7, 89.6],
  [0, 339.2, -46.9], [0, 330.8, -24.3], [0, 326.3, -9.9], [0, 320.5, 6.7], [0, 447.9, 16.4], [0, 446.9, 15], [0, 427, 30.4], [0, 397.8, 146.9], [0, 333.6, 127.4], [0, 343.6, 132.8],
  [0, 349.8, 160.6], [0, 314.2, 131.4], [0, 314, 128.9], [0, 317.9, 135.4], [0, 349.1, 167], [0, 351.3, 168.2], [0, 361.5, 169.6], [0, 421, -15.5], [0, 418.6, -3.2], [0, 417.6, -4.6],
  [0, 396.1, -27.5],
]

type Stop = (typeof stops)[number]
/** How far it is from one stop straight to another; one layer leads to the next in a doorway and at the ends of a free walk. */
export function link([k, x, z]: Stop, [m, u, v]: Stop) {
  const l = Math.hypot(x - u, z - v)
  return (k === m ? l < 0.01 || open(k, [x, z], [u, v], 0.62 + half) : l < 0.1 && (k > 1 || m > 1 || portAt([x, z], 0.05) >= 0)) ? l : Infinity
}
const n = stops.length
let known: { step: Float64Array; way: Float64Array } | undefined
function plan() {
  const step = new Float64Array(n * n)
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) step[i * n + j] = step[j * n + i] = link(stops[i], stops[j])
  const way = step.slice()
  for (let k = 0; k < n; k++)
    for (let i = 0; i < n; i++) {
      const l = way[i * n + k]
      if (l < Infinity) for (let j = 0; j < n; j++) if (l + way[k * n + j] < way[i * n + j]) way[i * n + j] = l + way[k * n + j]
    }
  return { step, way }
}
/** What a body needs beside a wall, and what it is given. */
const body = 0.35 + half,
  ample = 0.62
/** The ways to somebody: from every stop straight, or by others. `room`: how much there is beside the straight line from a stop, less where nobody can be reached with ample room. */
type Goal = { x: number; y: number; z: number; last: Float64Array; rest: Float64Array; room?: number }
const goals: Goal[] = []
function toward(t: Place): Goal {
  const old = goals.find((g) => g.x === t.x && g.y === t.y && g.z === t.z)
  if (old) return old
  const { way } = (known ??= plan()),
    on = layersAt(t),
    door = doorOf(t),
    last = new Float64Array(n),
    rest = new Float64Array(n).fill(Infinity)
  let room: number | undefined = ample
  // Somebody behind the garages is sought as if they were not there.
  for (const [wide, alone] of [[ample, false], [body - 0.01, false], [undefined, false], [ample, true], [body - 0.01, true], [undefined, true]] as const) {
    room = wide
    for (let j = 0; j < n; j++) {
      const [k, x, z] = stops[j]
      last[j] = on.includes(k) && open(k, [t.x, t.z], [x, z], room, door, true, alone) ? Math.hypot(x - t.x, z - t.z) : Infinity
    }
    if (last.some((l) => l < Infinity)) break
  }
  for (let j = 0; j < n; j++) if (last[j] < Infinity) for (let i = 0; i < n; i++) rest[i] = Math.min(rest[i], way[i * n + j] + last[j])
  const goal = { x: t.x, y: t.y, z: t.z, last, rest, room }
  goals.push(goal)
  if (goals.length > 6) goals.shift()
  return goal
}
const by = ({ x, z }: Place, d: number) => x > 306 - d && x < 458 + d && z > -48 - d && z < 198 + d
/** Answers with the next place to walk to, or nothing where the straight line serves. */
export function parkWay(m: Place, target: Place): Point | undefined {
  if (!by(m, 40) || !by(target, 150)) return
  const from: Point = [m.x, m.z],
    to: Point = [target.x, target.z],
    on = layersAt(m),
    there = layersAt(target),
    door = doorOf(m),
    // Far from the park the garages are left to whoever leads round houses.
    far = !by(m, 12) && !by(target, 12),
    straight = (room?: number) => on.some((k) => there.includes(k) && open(k, from, to, room, door, true, far))
  if (straight(ample)) return
  const goal = toward(target)
  if (straight(goal.room)) return
  // One who hugs a wall may leave it at a slant, but nobody drifts closer.
  let gap = 81
  if (on[0] < 2) for (const w of walls[on[0]]) gap = Math.min(gap, off(w.a, w.b, from))
  gap = Math.sqrt(gap)
  // From some places every stop lies past a corner that leaves a body just room enough.
  const wide = gap > 0.5 + half ? [0.5 + half, body - 0.01] : [gap > body - 0.01 ? body - 0.01 : Math.max(0.02, gap - 0.01)],
    list: [number, number][] = []
  for (let i = 0; i < n; i++) if (goal.rest[i] < Infinity && on.includes(stops[i][0])) list.push([Math.hypot(stops[i][1] - m.x, stops[i][2] - m.z) + goal.rest[i], i])
  list.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  for (const room of wide)
    for (const [all, i] of list) {
      const [k, x, z] = stops[i]
      if (!open(k, from, [x, z], room, door)) continue
      if (all - goal.rest[i] > 0.25) return [x, z]
      // Come to a stop: on to the next, which is known to be open from its middle.
      if (goal.last[i] <= goal.rest[i] + 1e-9) return to
      let next = i,
        least = Infinity
      for (let j = 0; j < n; j++) {
        const l = known!.step[i * n + j] + goal.rest[j]
        if (j !== i && l < least - 1e-9 && Math.hypot(stops[j][1] - x, stops[j][2] - z) > 0.1) [next, least] = [j, l]
      }
      // Where layers meet, the next one is that of the other layer.
      const twin = stops.findIndex((q, j) => j !== i && Math.hypot(q[1] - x, q[2] - z) < 0.1 && known!.step[i * n + j] < Infinity)
      if (twin >= 0 && goal.rest[twin] < goal.rest[i] - 1e-9 + 0.1 && goal.rest[twin] + 1e-9 < least) {
        if (goal.last[twin] <= goal.rest[twin] + 1e-9) return to
        for (let j = 0; j < n; j++) {
          const l = known!.step[twin * n + j] + goal.rest[j]
          if (l < least - 1e-9 && Math.hypot(stops[j][1] - x, stops[j][2] - z) > 0.1) [next, least] = [j, l]
        }
      }
      return [stops[next][1], stops[next][2]]
    }
}
