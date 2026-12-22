import {
  freewayCeiling,
  freewayCell,
  freewayDecks,
  freewayFloor,
  freewayKind,
  groundKinds,
} from './freeway'
import { freewayAt, freewayStation } from './freewayPlan'
import { approaches } from './junction'
import { direction } from './northStreets'
import type { World } from './world'

// Traffic signals where the frontage roads meet the cross streets. The City's
// table gives the junctions, as everywhere else in the city. The surveyed
// pavement is wider than the City's lines, so each pole steps back to the
// verge beside it. Poles and arms are inferred.

type Arm = NonNullable<ReturnType<typeof approaches>['start']>
export interface Signal {
  /** The road's own frame: a point, its direction and the pole within it. */
  x: number
  z: number
  u: number
  v: number
  y: number
  arm: Arm
  name: string
  at: [number, number]
}
const { earth, slope, lot } = groundKinds
const drawnHere = (x: number, z: number) =>
  freewayCell(Math.floor((x + 2500) / 10), Math.floor((z + 2400) / 10))

/** Loose ground clear of the traffic, with sky above. */
function verge(x: number, z: number) {
  const y = freewayFloor(x, z)
  if (y === undefined || freewayDecks(x, z).length) return
  for (const [a, b] of [
    [0, 0],
    [0.45, 0],
    [-0.45, 0],
    [0, 0.45],
    [0, -0.45],
  ]) {
    const k = freewayKind(x + a, z + b),
      h = freewayFloor(x + a, z + b)
    if ((k !== earth && k !== slope && k !== lot) || Math.abs(h! - y) > 0.4) return
  }
  return y
}

export function freewaySignals(world: World): Signal[] {
  const out: Signal[] = []
  const frontage = new Set<string>()
  for (const r of world.roads)
    if (/\b35 SVRD\b/.test(r.name ?? '')) for (const p of r.p) frontage.add(p.join())
  for (const r of world.roads) {
    if (r.foot || r.bridge != null || !r.name) continue
    const service = /\b35 SVRD (NB|SB)\b/.exec(r.name)
    if (/\b35\b/.test(r.name) && !service) continue
    for (let i = 1; i < r.p.length; i++) {
      const [[x, z], [X, Z]] = [r.p[i - 1], r.p[i]]
      const starts = frontage.has(r.p[i - 1].join()),
        ends = frontage.has(r.p[i].join()),
        length = Math.hypot(X - x, Z - z)
      if ((!starts && !ends) || length < 0.25 || x < 60 || x > 1740 || z < -1580 || z > 3300) continue
      const u = (X - x) / length,
        v = (Z - z) / length,
        { start, end } = approaches(world, r, i)
      let flow = direction(r)
      if (service) {
        const here = freewayStation(x, z)
        if (!here) continue
        const axis = freewayAt(here.s)
        flow = (u * axis.dx + v * axis.dz) * (service[1] === 'NB' ? -1 : 1) > 0 ? 1 : -1
      }
      for (const arm of [starts && start, ends && end]) {
        if (!arm || (flow && flow !== arm.sign)) continue
        const place = (along: number, side: number): [number, number] => [
          x + u * along + v * side,
          z + v * along - u * side,
        ]
        if (!drawnHere(...place(arm.post, arm.side))) continue
        const found = [0, 1.5, 3, 4.5, 6]
          .flatMap((on) => [0, 0.5, 1, 1.5, 2, 3, 4, 5, 6].map((by) => [on, by]))
          .sort((a, b) => a[0] + a[1] - b[0] - b[1])
          .map(([on, by]) => [arm.post + arm.sign * on, arm.side + Math.sign(arm.side) * by])
          .find(([along, side]) => {
            const y = verge(...place(along, side))
            // The arm hangs 6.3 m up, across the lanes.
            return (
              y !== undefined &&
              [0, 0.3, 0.6, 0.9].every((k) => {
                const p = place(along, side * (1 - k * 1.18)),
                  lid = freewayCeiling(p[0], p[1], y)
                return lid === undefined || lid > y + 6.8
              }) &&
              !out.some(
                (s) => Math.hypot(s.at[0] - place(along, side)[0], s.at[1] - place(along, side)[1]) < 1.2
              )
            )
          })
        if (!found) continue
        const at = place(found[0], found[1])
        const y = freewayFloor(...at)!
        out.push({ x, z, u, v, y, arm: { ...arm, post: found[0], side: found[1] }, name: r.name, at })
      }
    }
  }
  return out
}
