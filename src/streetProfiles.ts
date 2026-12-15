import { northStreets } from './northStreets'
import { garagePoint, inGarage } from './garagePlan'
import { avenue } from './avenuePlan'
import { within } from './city'
import { bridgeWidth, congressDeck, landings } from './landingPlan'
import { isRiverside } from './southCongress'
import { inLane } from './clearance'
import type { Batch, V } from './mesh'
import type { World, Road, Point } from './world'

// Local City street chainage runs EAST. OSM lane direction runs WEST.
// See docs/east-sixth.md for source versions and clearance measurements.
type Plan = { block: number; start: Point; end: Point; lanes: number; width: number }
const plans: Plan[] = [
  { block: 400, start: [63.2, 846.4], end: [167.9, 878.1], lanes: 3, width: 12 },
  { block: 500, start: [167.9, 878.1], end: [269.9, 912.2], lanes: 4, width: 13.6 },
  { block: 600, start: [269.9, 912.2], end: [371.9, 945.5], lanes: 4, width: 13.6 },
]
type Ground = (x: number, z: number) => number
const same = ([x, z]: Point, [a, b]: Point) => Math.abs(x - a) < 0.06 && Math.abs(z - b) < 0.06
function match(road: Road) {
  if (road.name !== 'E 6TH ST' || road.p.length !== 2 || road.foot || road.bridge != null) return
  return plans.find((p) => same(p.start, road.p[0]) && same(p.end, road.p[1]))
}
function axis(road: Road) {
  const [[x, z], [a, b]] = road.p
  const length = Math.hypot(a - x, b - z),
    u = (a - x) / length,
    v = (b - z) / length
  const local = ([p, q]: Point): Point => [(p - x) * u + (q - z) * v, (p - x) * v - (q - z) * u]
  const point = (t: number, d: number): Point => [x + t * u + d * v, z + t * v - d * u]
  const at = (ground: Ground, t: number, d: number, raise: number): V => {
    const [X, Z] = point(t, d)
    return [X, ground(X, Z) + raise, Z]
  }
  return { length, local, point, at }
}

// Only reinstate a continuous, parallel City sidewalk when its whole paved
// width passes a fresh clearance check against the adjusted display roads.
function southernWalk(r: Road, frame: ReturnType<typeof axis>) {
  if (r.p.length !== 2) return false
  const [a, d] = frame.local(r.p[0]),
    [b, e] = frame.local(r.p[1])
  return (
    Math.min(a, b) > 8 &&
    Math.max(a, b) < frame.length - 8 &&
    Math.abs(b - a) > 30 &&
    Math.min(d, e) > -11 &&
    Math.max(d, e) < -7 &&
    Math.abs(e - d) < 3
  )
}
function clearWalk(w: World, r: Road) {
  for (let i = 1; i < r.p.length; i++) {
    const { point, length } = axis({ p: [r.p[i - 1], r.p[i]], w: r.w })
    const n = Math.ceil(length / 0.25)
    for (let j = 0; j <= n; j++) {
      for (const side of [-1, 0, 1])
        if (inLane(w, ...point((length * j) / n, r.w * 0.5 * side))) return false
    }
  }
  return true
}

// City 31507, north from River to Davis. The source line is much closer
// to the western sidewalk than the eastern one. Only the render mesh is
// recentered, tying both ends back to the original City junctions.
function isRainey(r: Road) {
  return (
    r.name === 'RAINEY ST' &&
    !r.foot &&
    r.bridge == null &&
    r.p.length === 2 &&
    same(r.p[0], [82.2, 1868.4]) &&
    same(r.p[1], [163.9, 1618.2])
  )
}
function raineyWalks(w: World, source: World, frame: ReturnType<typeof axis>) {
  if (!source.sidewalks || !w.sidewalks) return
  // The two perpendicular returns retain their far endpoints even after
  // clipping. Both clipped and original versions are selected together.
  const alongWest = (r: Road) => {
    const end = r.p[r.p.length - 1]
    if (frame.local(r.p[0])[1] < 8 && (same(end, [42.1, 1846.3]) || same(end, [141.2, 1620.4])))
      return true
    return r.p.every((p) => {
      const [t, d] = frame.local(p)
      return t > 8 && t < frame.length - 7 && d > 2.6 && d < 7.5
    })
  }
  const originals = source.sidewalks.filter(alongWest)
  // Fail closed on a changed extract. Never draw a path inside another
  // road or bridge the planned-only gap between the two existing walks.
  if (originals.length !== 11 || !originals.every((r) => clearWalk(w, r))) return
  w.sidewalks = w.sidewalks.filter((r) => !alongWest(r)).concat(originals)
}

// Recover the south walk by centering the first Riverside chord between
// opposing City sidewalks. Keep the existing junction and next City vertex.
function riverside(display: World, source: World): World {
  const street = display.roads.find(isRiverside)
  if (!street || !source.sidewalks || !display.sidewalks || !same(street.p[1], [-541.7, 2085]))
    return display
  const { point } = axis(street)
  const adjusted = {
    ...street,
    p: [street.p[0], point(28, 4.4), point(100, 3.7), point(168, 1.1), ...street.p.slice(1)],
  }
  const world = { ...display, roads: display.roads.map((r) => (r === street ? adjusted : r)) }
  // The two partial records retain a far endpoint after the clearance pass.
  const starts: Point[] = [
    [-656.4, 1988.9],
    [-605.2, 2023.8],
    [-593.6, 2037.9],
    [-589.6, 2042.9],
  ]
  const belongs = (r: Road) =>
    starts.some((p) => same(r.p[0], p)) || (r.w === 1.2 && same(r.p[r.p.length - 1], [-549.8, 2093.6]))
  const originals = source.sidewalks.filter(belongs)
  if (originals.length !== 6 || !originals.every((r) => clearWalk(world, r))) return display
  world.sidewalks = display.sidewalks.filter((r) => !belongs(r)).concat(originals)
  return world
}

/** Preserve source geometry and simulation data. All edits are display-only. */
export function profileStreets(display: World, source: World): World {
  display = northStreets(riverside(display, source), source)
  const changed: Road[] = []
  let garage = false
  const rainey = display.roads.find(isRainey)
  const roads = display.roads.map((road) => {
    if (congressDeck(road)) return { ...road, w: bridgeWidth(road) }
    // Median curb spacing from nine lidar sections, registered to the
    // west driveway mouths. Keep both City junctions in place.
    if (
      road.name === 'SAN ANTONIO ST' &&
      same(road.p[0], [-610.5, 283.7]) &&
      same(road.p[1], [-575.7, 179.5])
    ) {
      garage = true
      return {
        ...road,
        w: 12.16,
        p: [road.p[0], garagePoint(43.71, 66), garagePoint(43.71, -20), road.p[1]],
      }
    }
    if (road === rainey) {
      const { point, length } = axis(road)
      return { ...road, w: 8.4, p: [road.p[0], point(20, -2.15), point(length - 38, -2.15), road.p[1]] }
    }
    const profile = match(road)
    if (!profile) return road
    const copy = { ...road, w: profile.width }
    changed.push(copy)
    return copy
  })
  if (!garage && !changed.length && !rainey && !roads.some(congressDeck)) return display
  const w = { ...display, roads }
  if (w.trees) {
    const bridge = { ...w, roads: roads.filter(congressDeck) }
    w.trees = w.trees.filter(
      ([x, z]) =>
        !inLane(bridge, x, z) &&
        (x < -272 ||
          x > -159 ||
          z < 1548 ||
          z > 1655 ||
          !landings.docks.some((d) => within(x, z, d.p, 1.5)))
    )
  }
  if (rainey) raineyWalks(w, source, axis(rainey))
  if (garage && w.sidewalks) {
    w.sidewalks = w.sidewalks.map((road) => {
      if (road.w !== 1.5 || !road.p.every(([x, z]) => x > -607 && x < -586 && z > 185 && z < 236))
        return road
      // The nominal five-foot walk clips the registered wall near the stairs.
      return {
        ...road,
        p: road.p.map(([x, z]) => {
          const [u, v] = inGarage(x, z)
          return u > 31 && u < 32.26 && Math.abs(v) < 21 ? garagePoint(32.26, v) : ([x, z] as Point)
        }),
      }
    })
  }
  if (!changed.length) return w
  const frames = changed.map(axis)
  if (source.sidewalks && w.sidewalks) {
    for (const frame of frames) {
      const original = source.sidewalks.find((r) => southernWalk(r, frame))
      if (!original || w.sidewalks.includes(original) || !clearWalk(w, original)) continue
      w.sidewalks = w.sidewalks.filter((r) => !southernWalk(r, frame))
      w.sidewalks.push(original)
    }
  }
  if (source.trees && w.trees) {
    const kept = new Set(w.trees)
    const restored = source.trees.filter((p) => {
      if (kept.has(p)) return false
      const [x, z] = p
      if (x < 58 || x > 380 || z < 834 || z > 956) return false
      if (
        !frames.some((f) => {
          const [a, d] = f.local(p)
          return a >= 8 && a <= f.length - 8 && Math.abs(d) < 10
        })
      )
        return false
      for (const dx of [-0.14, 0, 0.14])
        for (const dz of [-0.14, 0, 0.14]) if (inLane(w, x + dx, z + dz)) return false
      return true
    })
    if (restored.length) w.trees = w.trees.concat(restored)
  }
  // At Eighth and Seventh the plaza widens around the clock pier,
  // theater columns and southwest corner of the hotel.
  if (w.sidewalks)
    w.sidewalks = w.sidewalks.map((r) => {
      const [a, b] = r.p
      if (!b) return r
      if (same(a, [-222.76, 534.97]))
        return {
          ...r,
          p: [avenue(-49.92, 577.24), avenue(-51.31, 581), avenue(-51.45, 648), avenue(-51.47, 664.69)],
        }
      if (same(a, [-201.2, 570.5]))
        return {
          ...r,
          p: [
            a,
            avenue(-20.23, 624),
            avenue(-21.5, 626),
            avenue(-21.5, 637),
            avenue(-20.3, 640),
            avenue(-20.3, 667.75),
          ],
        }
      if (same(a, [-219.7, 627.9]))
        return { ...r, p: [avenue(-20.3, 667.75), avenue(-18.6,666.35),avenue(-11.1,665.46),avenue(32.96,665.46), avenue(33.07, 665.28)] }
      if (same(a, [-170.3, 643.9])) return { ...r, p: [avenue(33.07, 665.28), b] }
      if (same(a, [-299.3, 602.2])) return { ...r, p: [a, avenue(-51.47, 664.69)] }
      return r
    })
  return w
}

const stripe = 0xded9c4

/** Paint the full segment once. The caller skips its normal center stripe. */
export function paintSixth(r: Road, g: Batch, ground: Ground): boolean {
  const plan = match(r)
  if (!plan) return false
  const { at, length } = axis(r)
  const paint = (a: number, d: number) => at(ground, a, d, 0.108)
  // Red River is wider than Trinity, Neches and Sabine. Leave its box clear.
  const start = plan.block === 600 ? 10.2 : 8.6
  const end = length - (plan.block === 500 ? 9.7 : 7.7)
  const half = plan.width / 2 - 0.29
  const pitch = (half * 2) / plan.lanes
  const line = (a: number, b: number, d: number, w: number) => {
    g.quad(paint(a, d - w), paint(b, d - w), paint(b, d + w), paint(a, d + w), stripe)
  }
  for (let j = 0; j <= plan.lanes; j++) {
    const side = -half + j * pitch
    const edge = j === 0 || j === plan.lanes
    for (let s = start; s < end; s += edge ? 2 : 8.8) {
      line(s, Math.min(s + (edge ? 2 : 2.9), end), side, edge ? 0.055 : 0.064)
    }
  }
  // Stop bar and west-facing directional arrows. Their dimensions and
  // offsets are illustrative, separate from the surveyed road alignment.
  for (let j = 0; j < plan.lanes; j++) {
    const d = -half + (j + 0.5) * pitch
    line(start, start + 0.32, d, pitch * 0.5)
    if (j === 0 || j === plan.lanes - 1) continue
    const t = start + 9.5
    line(t + 1.17, t + 4.43, d, 0.131)
    g.quad(
      paint(t, d - 0.041),
      paint(t + 1.77, d - 0.688),
      paint(t + 1.32, d),
      paint(t, d + 0.041),
      stripe
    )
    g.quad(
      paint(t, d - 0.041),
      paint(t + 1.32, d),
      paint(t + 1.77, d + 0.688),
      paint(t, d + 0.041),
      stripe
    )
  }
  return true
}

// Extend the narrow cast curb to the mapped sidewalk, leaving intersection
// boxes open. Use continuous slab coordinates in the shared concrete batch.
export function paveSixth(r: Road, g: Batch, ground: Ground, w: World) {
  const plan = match(r)
  if (!plan) return
  const { point, local, length, at } = axis(r)
  const half = r.w * 0.5
  const outer = plan.block === 400 ? [9.35, 13.16] : plan.block === 500 ? [9.63, 13.49] : [9.32, 14.08]
  const begin = plan.block === 600 ? 8.9 : 6.5
  const finish = length - (plan.block === 500 ? 8.9 : 6.5)
  const n = Math.ceil((finish - begin) / 1.6)
  for (const sign of [-1, 1]) {
    const width = outer[sign === 1 ? 1 : 0]
    const bands = [half + 0.925, half + 1.06, half + 1.27, width - 0.22, width]
    const col = [0x928979, 0xa56e51, 0xc4b79f, 0xd0b996]
    for (let j = 0; j < n; j++) {
      const a = begin + ((finish - begin) * j) / n,
        b = begin + ((finish - begin) * (j + 1)) / n
      if (inLane(w, ...point(a, sign * width), r) || inLane(w, ...point(b, sign * width), r)) continue
      for (let k = 0; k < 4; k++) {
        const index = g.pos.length / 3
        for (const s of [a, b])
          for (const d of [bands[k], bands[k + 1]])
            g.vertex(...at(ground, s, d * sign, 0.122), col[k], s, d * sign)
        g.idx.push(index, index + 1, index + 2, index + 2, index + 1, index + 3)
      }
    }
  }
  for (const p of w.trees ?? []) {
    const [t, d] = local(p)
    if (t < begin + 1 || t > finish - 1 || Math.abs(d) < half + 0.42 || Math.abs(d) > 10.3) continue
    // Flush tree wells sit outside the curb and share the pavement mesh.
    const radius = Math.min(0.74, Math.abs(d) - half - 0.122)
    const square = (width: number, height: number, color: number) => {
      const pt = (i: number, j: number) => at(ground, t + i * width, d + j * width, height)
      g.quad(pt(-1, -1), pt(1, -1), pt(1, 1), pt(-1, 1), color)
    }
    square(radius, 0.189, 0x635c4c)
    square(radius - 0.072, 0.203, 0x48402f)
  }
}
