import { centre, type Frame, holds, lake, lakeDeck, lakeEnds, road, roadDeck, roadEnds, screen, stair, treads } from './unionPlan'
import { wallWay, type Wall } from './wallWay'
import type { Point } from './world'

// The way for the infected on to the railway's bridges, which are entered at
// their ends, and round the walls that hold its bank.
type Place = { x: number; z: number; y?: number }
const run = (p: Point[]): Wall[] => p.slice(1).map((b, i) => ({ a: p[i], b }))
const face = (id: string) => holds.find((h) => h.id === id)!.p.map(([x, , z]): Point => [x, z])
// Along the flat stretches between the folds: who stands in a fold is before it.
const flats = screen.filter((q, i) => i < 2 || (!q.tip && i % 9 === 3) || i >= screen.length - 2).map(({ face: [x, , z] }): Point => [x, z])
const limits = { near: 45, far: 60, wide: 0.15 }
// The plaza's wall goes on inside the houses at both its ends, so that the way up is by the stair.
const plaza = [[-1240, 800], ...face('plaza')] as Point[],
  flank = [...face('stairs'), [-1236, 893]] as Point[],
  cheek: Wall = { a: stair.at(0, 0.1), b: stair.at(treads[treads.length - 1][0], 0.1) }
const ways = [wallWay([...run(plaza), cheek, ...run(flank)], { ...limits, wide: 0.4 }), wallWay([...run(flats), ...run(face('north'))], limits), wallWay(run(face('south')), limits), wallWay(run(face('above')), limits), wallWay(run(face('below')), limits)]
const round = (m: Place, target: Place) => {
  for (const way of ways) {
    const p = way(m, target)
    if (p) return p
  }
}
type Bridge = { f: Frame; ends: Point; y: (s: number) => number }
const bridges: Bridge[] = [
  { f: lake, ends: lakeEnds, y: () => lakeDeck },
  { f: road, ends: roadEnds, y: roadDeck },
]
/** How far along its deck somebody stands, if there. */
function along({ f, ends, y }: Bridge, m: Place) {
  const [s, d] = f.of(m.x, m.z)
  if (s > ends[0] && s < ends[1] && Math.abs(d - centre) < 3 && (m.y ?? 0) > y(s) - 1.5) return s
}
/** On the track a step off the bridge. */
const off = ({ f, ends }: Bridge, i: number) => f.at(ends[i] + (i ? 3.5 : -3.5), centre)
/** The end by which the way is shorter. */
const shorter = (b: Bridge, s: number, x: number, z: number) => {
  const by = [0, 1].map((i) => Math.abs(b.ends[i] - s) + Math.hypot(off(b, i)[0] - x, off(b, i)[1] - z))
  return by[0] < by[1] ? 0 : 1
}
export function unionWay(m: Place, target: Place): Point | undefined {
  if (Math.max(m.x, target.x) < -1760 || Math.min(m.x, target.x) > -1160 || Math.max(m.z, target.z) < 640 || Math.min(m.z, target.z) > 1700) return
  for (const b of bridges) {
    const [from, to] = [along(b, m), along(b, target)]
    if (from !== undefined && to !== undefined) return
    if (from !== undefined) return off(b, shorter(b, from, target.x, target.z))
    if (to === undefined) continue
    const i = shorter(b, to, m.x, m.z),
      gate = off(b, i),
      [s, d] = b.f.of(m.x, m.z)
    // Off the end already, in line with the deck: straight on.
    if (Math.abs(d - centre) < 1.2 && (i ? s > b.ends[1] : s < b.ends[0])) return Math.abs(s - b.ends[i]) < 5 ? b.f.at(b.ends[i] + (i ? -1.5 : 1.5), centre) : gate
    return round(m, { x: gate[0], z: gate[1] }) ?? gate
  }
  return round(m, target)
}
