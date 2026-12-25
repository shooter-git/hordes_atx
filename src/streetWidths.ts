import table from './data/streetWidths.json'
import { resolveBikeway } from './bikeway'
import { cutTrees, cutWalks, inLane } from './clearance'
import { congressBlock } from './congressStreet'
import { crossStreet } from './northStreets'
import { paving as fittedRoad } from './pavedEdges'
import { socoRoad } from './socoPlan'
import { atOnce } from './slices'
import { driveways, isRiverside } from './southCongress'
import { match as sixth } from './streetProfiles'
import { westEighthBounds } from './westEighthRoad'
import { westTenthBounds } from './westTenthRoad'
import type { Point, Road, World } from './world'

// Kerb-to-kerb widths of the streets, and the line through their middle, from
// the City's paving survey of early 2025: see pipeline/street_widths.py. The
// map gave every street the width of its class. Only what is drawn changes,
// with the lamps, trees and kerbs that stand by it.
const { count, loose, free, streets } = table as unknown as { count: number; loose: number[]; free: number[]; streets: Record<string, number[]> }

/** Ties each street of the first map to its measure. Copies made for display keep the tie. */
export function measureStreets(world: World) {
  if (world.roads.length !== count) return
  for (const [n, [w, ...line]] of Object.entries(streets)) {
    const r = world.roads[+n],
      p: Point[] = []
    for (let k = 0; k < line.length; k += 2) p.push([line[k] / 10, line[k + 1] / 10])
    // Junctions are found by the very numbers of the first map.
    if (!free.includes(+n)) p[0] = r.p[0]
    // Two carriageways that end side by side at a viaduct keep an end of their own.
    if (!loose.includes(+n)) p[p.length - 1] = r.p[r.p.length - 1]
    r.measured ??= { was: r.p, before: r.w, p, w: w / 10 }
  }
}

/** Whether a street was drawn by hand to a survey of its own. */
export const isFitted = (r: Road) =>
  crossStreet(r) ||
  fittedRoad(r) ||
  congressBlock(r) ||
  socoRoad(r) ||
  sixth(r) ||
  westEighthBounds(r) ||
  westTenthBounds(r) ||
  isRiverside(r) ||
  driveways(r, 1).length ||
  // Split by a planted island, one record to each side.
  (r.name === 'W 12TH ST' && r.w < 9)

/** A street in its measured shape, unless something else has a plan for it. */
function asMeasured(r: Road): Road {
  const m = r.measured
  // A street already cut, moved or widened has a plan of its own.
  if (!m || r.p !== m.was || r.w !== m.before || r.meet || r.bridge != null || isFitted(r)) return r
  return { ...r, p: m.p, w: m.w }
}
/** The streets as the lamps stand along them, for what is made before the city is drawn. */
export function lampStreets(world: World): World {
  measureStreets(world.zilker?.first ?? world)
  return { ...world, roads: world.roads.map(asMeasured) }
}

/** The stretches of a walk clear of every lane, from half a metre up. */
function clearOf(lanes: World, r: Road): Point[][] {
  const out: Point[][] = []
  let run: Point[] = []
  const close = () => {
    if (run.length > 1 && Math.hypot(run.at(-1)![0] - run[0][0], run.at(-1)![1] - run[0][1]) > 0.65)
      out.push(run)
    run = []
  }
  for (let i = 1; i < r.p.length; i++) {
    const [x, z] = r.p[i - 1],
      [X, Z] = r.p[i],
      n = Math.max(1, Math.ceil(Math.hypot(X - x, Z - z) / 0.5))
    let last: Point | undefined
    for (let k = i === 1 ? 0 : 1; k <= n; k++) {
      const q: Point = [x + ((X - x) * k) / n, z + ((Z - z) * k) / n]
      if (inLane(lanes, ...q)) {
        if (last) run.push(last)
        last = undefined
        close()
      } else if (!run.length || k === n) {
        run.push(q)
        last = undefined
      } else last = q
    }
  }
  close()
  return out
}

/** A tree at the edge of a lane, moved out to stand behind the kerb. */
function besideKerb([x, z]: Point, streets: Road[]): Point | undefined {
  let best: { d: number; q: Point } | undefined
  for (const r of streets) {
    const half = r.w / 2
    for (let i = 1; i < r.p.length; i++) {
      const [a, b] = r.p[i - 1],
        dx = r.p[i][0] - a,
        dz = r.p[i][1] - b,
        l2 = dx * dx + dz * dz,
        t = l2 && ((x - a) * dx + (z - b) * dz) / l2
      if (!(t >= 0 && t <= 1)) continue
      const u = x - a - t * dx,
        v = z - b - t * dz,
        d = Math.hypot(u, v),
        deep = half - d
      // Farther in than this it isn't a tree of this kerb.
      if (deep < -0.4 || deep > 2.6 || d < 1 || (best && best.d < deep)) continue
      const out = (half + 0.8) / d
      best = { d: deep, q: [x - u + u * out, z - v + v * out] }
    }
  }
  return best?.q
}

/** Gives every street that nothing else has fitted its measured shape. */
export const measuredStreets = (display: World, source: World) =>
  atOnce(measuringStreets(display, source))
export function* measuringStreets(display: World, source: World): Generator<void, World> {
  const roads = display.roads.map(asMeasured)
  if (roads.every((r, i) => r === display.roads[i])) return display
  const park = source.zilker,
    first = park?.first ?? source,
    walks = resolveBikeway(first).sidewalks ?? [],
    streets = roads.filter((r) => !r.foot)
  // Clear of the lanes by the margins of pipeline/clearance.py, inLane's own quarter metre included.
  const forWalks = { ...display, roads: streets.map((r) => ({ ...r, w: r.w + 1.5 })) },
    forTrees = { ...display, roads: streets.map((r) => ({ ...r, w: r.w + 0.7 })) },
    // Beside a street fitted by hand the walks and trees were fitted too.
    fitted = {
      ...display,
      roads: streets
        .filter((r) => r.bridge != null || r.meet || isFitted(r))
        .map((r) => ({ ...r, w: r.w + 16 })),
    }
  const own = (p: Point) => inLane(fitted, ...p) || !!park?.has(...p)
  // The class widths cut some walks short and hid some trees: put back what the real street leaves.
  const again = new Set(cutWalks.filter((i) => walks[i] && !walks[i].p.some(own)))
  yield
  const sidewalks: Road[] = []
  const all = (display.sidewalks ?? []).filter((r) => r.cut === undefined || !again.has(r.cut))
  for (const [n, r] of all.concat([...again].map((i) => walks[i])).entries()) {
    if (n % 400 === 399) yield
    if (r.p.some(own)) {
      sidewalks.push(r)
      continue
    }
    const parts = clearOf(forWalks, r)
    if (parts.length === 1 && parts[0].length === r.p.length) sidewalks.push(r)
    else for (const p of parts) sidewalks.push({ ...r, p })
  }
  yield
  const trees: Point[] = []
  const drawn = streets.filter((r) => r.measured && r.p === r.measured.p)
  let moved = 0
  for (const p of (display.trees ?? []).concat(
    cutTrees.map((i) => first.trees?.[i] as Point).filter((p) => p && !own(p))
  )) {
    if (!inLane(forTrees, ...p)) {
      trees.push(p)
      continue
    }
    if (++moved % 60 === 0) yield
    const q = besideKerb(p, drawn)
    if (q && !inLane(forTrees, ...q)) trees.push(q)
  }
  return { ...display, roads, sidewalks, trees }
}
