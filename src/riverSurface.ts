import { bridgeWidth } from './landingPlan'
import type { Batch, V } from './mesh'
import { riverPlans, riverAt, riverLocal, riverFor, type RiverPlan } from './riverPlan'
import { byRiver, riverDeck } from './riverGrade'
import { riverWalkSpan } from './riverSites'
import type { World, Road, Point } from './world'

const white = 0xe1ddd0,
  yellow = 0xe6ac46,
  stone = 0xb9b1a2
type Row = (d: number, h: number) => V
type Ground = (x: number, z: number) => number
// Both north-bank Butler branches stop just outside the west walk. The
// clearance envelope includes the last turn, but the walk mesh does not.
// End each strip square to the stone edge, even at the oblique approach.
export function butlerJoin(r: Road) {
  if (!r.foot || r.p.length < 2 || r.name !== 'Ann and Roy Butler Hike and Bike Trail') return
  const p = riverPlans[1], [x, z] = r.p[r.p.length - 1]
  const { s, d } = riverLocal(p, x, z)
  const edge = -p.width / 2
  if (s < 31 || s > 36 || Math.abs(d - edge) > 0.15) return
  return (side: number): V => {
    const end = riverAt(p, s - side, edge + 0.025)
    return [end.x, end.y + 0.006, end.z]
  }
}

function strip(g: Batch, a: Row, b: Row, l: number, r: number, color = 0xededef, h = 0) {
  const i = g.pos.length / 3
  for (const [x, y, z] of [a(l, h), b(l, h), b(r, h), a(r, h)]) g.vertex(x, y, z, color, x / 6, z / 6)
  g.idx.push(i, i + 1, i + 2, i, i + 2, i + 3)
}

export function riverSurface(g: Batch, b: Batch, p: RiverPlan, ground: Ground) {
  const lamar = p.id === 'lamar',
    half = p.half,
    walk = riverWalkSpan(p)
  const at =
    (s: number): Row =>
    (d, h) => {
      const v = riverAt(p, s, d)
      return [v.x, v.y + h, v.z]
    }
  // The north-bank crossing (OSM way 868358803) spans the
  // actual crowned roadway. Set the paint on each deck section.
  if(!lamar){
    const pitch=(2*half-.34)/18
    for(let i=0;i<18;i++){
      const d=-half+.17+(i+.25)*pitch
      for(const a of [12.2,13.2,14.2])strip(b,at(a),at(a+1),d,d+pitch/2,white,.026)
    }
    strip(b,at(15.86),at(16.18),.21,half-.3,white,.026)
  }
  const stations = [
    p.start,
    ...Array.from(
      { length: Math.ceil(p.end) - Math.floor(p.start) - 1 },
      (_, i) => i + Math.floor(p.start) + 1
    ),
    p.end,
    walk.from,
    walk.to,
  ]
  stations.sort((a, b) => a - b)
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1],
      c = stations[i]
    if (c - a < 1e-5) continue
    const A = at(a),
      B = at(c)
    strip(g, A, B, -half, 0)
    strip(g, A, B, 0, half)
    for (const side of [-1, 1]) {
      const stripe = (x: number, color: number, w = 0.061) =>
        strip(b, A, B, side * x - w, side * x + w, color, 0.023)
      if (a > p.start + (lamar ? 0 : 16) && c < p.end - 8) {
        stripe(0.12, yellow)
        if ((a + 36) % 12 < 3) stripe(lamar ? 3.14 : 3.36, white)
        if (!lamar) {
          stripe(6.96, white, 0.08)
          stripe(7.42, white)
        }
      }
      if (a >= walk.from && c <= walk.to) continue
      // Continue the pavement from each surveyed abutment to the street.
      const left = side < 0 ? -p.width / 2 : half + 0.001,
        right = side < 0 ? -half - 0.001 : p.width / 2
      strip(b, A, B, left, right, stone, 0.006)
      const d = side * (half + 0.001)
      b.quad(A(d, 0.006), B(d, 0.006), B(side * half, -0.12), A(side * half, -0.12), 0x807e72)
    }
  }
  if (!lamar) return
  // Two City lines describe a single undivided approach at the north end.
  // Join them 66 m before the upper walk, clear of the lower roadway.
  const approach =
    (s: number): Row =>
    (d, h) => {
      const t = Math.min(1, (p.start - s) / 66),
        off = d * (1 + t * 0.46) + t * 1.3
      const v = riverAt(p, s, off)
      const y = p.grade(p.start, d) * (1 - t) + (ground(v.x, v.z) + 0.073) * t
      return [v.x, y + h, v.z]
    }
  for (let i = 0; i < 66; i++) {
    const A = approach(p.start - i - 1),
      B = approach(p.start - i)
    for (let k = -3; k < 3; k++) strip(g, A, B, (k * half) / 3, ((k + 1) * half) / 3)
    for (const sign of [-1, 1]) {
      strip(b, A, B, sign * 0.12 - 0.055, sign * 0.12 + 0.055, yellow, 0.021)
      if (i % 12 < 3) strip(b, A, B, sign * 3.14 - 0.062, sign * 3.14 + 0.062, white, 0.021)
    }
  }
}

const split = (r: Road) => r.name === 'N LAMAR BLVD' && r.p[0][0] === -1566.8 && r.p[0][1] === 906.5
export function riverDisplay(world: World): World {
  if (!world.roads.some(riverFor)) return world
  const roads = world.roads.flatMap((r) => {
    if (r.foot && r.p[0][0] === -106.2 && r.p[0][1] === 1632.8 && r.bridge == null)
      return [{ ...r, p: [[-109.74, 1622.24] as Point, ...r.p.slice(4)] }]
    if (r.name === 'Boardwalk Trail') return [{ ...r, w: bridgeWidth(r) }]
    if (split(r)) {
      if (r.p[1][0] === -1561.3) return []
      const start = riverAt(riverPlans[0], -93, 1.3)
      return [{ ...r, p: [[start.x, start.z] as Point, r.p[r.p.length - 1]] }]
    }
    const p = riverFor(r)
    if (p) return [{ ...r, w: p.width }]
    return [r]
  })
  const sidewalks = world.sidewalks?.flatMap((r) => {
    const [x, z] = r.p[0]
    // clearRoads splits the old west bridge walk. Its landward fragment
    // shadows the 3.5 m trail and competes with its surface in depth.
    const last = r.p[r.p.length - 1]
    const prev = r.p[r.p.length - 2]
    if (last[0] === -464.1 && last[1] === 1269.6 && prev?.[0] === -465.5 && prev[1] === 1274.9) return []
    if (x === -426.9 && z === 1274.4) return []
    return [r]
  })
  const trees = world.trees?.filter(([x, z]) => riverDeck(x, z) === undefined)
  return { ...world, roads, sidewalks, trees }
}

export function nearRail(x: number, z: number) {
  const p = byRiver(x, z)
  if (!p) return false
  const { s, d } = riverLocal(p, x, z)
  return s > p.start && s < p.end && Math.abs(d) < p.width / 2 + 2.8
}
