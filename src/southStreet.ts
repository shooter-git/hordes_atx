import { avenue, inAvenue } from './avenuePlan'
import type { Ground } from './brazosFacade'
import { inLane } from './clearance'
import type { Fixture } from './furniture'
import type { Batch } from './mesh'
import { blocks, center, curb, frontage, lanes, socoRoad, stall, type Block } from './socoPlan'
import type { Road, World } from './world'

// South Congress carries two lanes each way round a centre turn lane, with
// back-in stalls at an angle between the outer lane and the curb. The City
// centre line is only 19 m wide, so the parking aprons, bulbs, curbs and
// pavement out to the shopfronts are laid here. Widths are read off the 2017
// lidar intensity raster. See docs/soco.md.
const white = 0xd3cfbf,
  yellow = 0xdbac57
const shoulder = 9.5,
  taper = 3.4

const blockAt = (side: number, v: number) => blocks.find((b) => b.side === side && v >= b.from && v <= b.to)
// 1 along the stalls, easing to 0 at the bulb by each corner.
function open(b: Block, v: number) {
  const t = Math.max(0, Math.min(1, Math.min(v - b.from, b.to - v) / taper))
  return t * t * (3 - 2 * t)
}
export function curbAt(side: number, v: number) {
  const b = blockAt(side, v)
  return b ? shoulder + (curb - shoulder) * open(b, v) : shoulder
}
// How far the curb is dropped for a drive: 1 across it, 0 beside it.
function dropped(side: number, v: number) {
  const b = blockAt(side, v)
  if (!b) return 0
  return b.gaps.reduce((k, [a, z]) => Math.max(k, Math.min(1, v - a + 1, z + 1 - v)), 0)
}
// The default curb and verge stop where these begin.
export function socoCurb(x: number, z: number) {
  const [u, v] = inAvenue(x, z)
  return !!blockAt(Math.sign(u - center(v)), v)
}
// Where those begin, as distances along one piece of the City centre line.
export function socoBreaks(x: number, z: number, u: number, v: number, length: number) {
  const a = inAvenue(x, z)[1],
    k = (inAvenue(x + u * length, z + v * length)[1] - a) / length
  return blocks.flatMap((b) => [(b.from - a) / k, (b.to - a) / k]).filter((t) => t > 0.05 && t < length - 0.05)
}
export function socoLamp(x: number, z: number) {
  const [u, v] = inAvenue(x, z)
  return curbAt(Math.sign(u - center(v)), v) + 0.62
}
export const inDrive = (x: number, z: number) => {
  const [u, v] = inAvenue(x, z)
  return dropped(Math.sign(u - center(v)), v) > 0
}

function reach(r: Road): [number, number] {
  const v = [r.p[0], r.p[r.p.length - 1]].map((p) => inAvenue(...p)[1])
  return [Math.min(...v), Math.max(...v)]
}
function stations(b: Block, lo: number, hi: number) {
  const from = Math.max(b.from, lo),
    to = Math.min(b.to, hi)
  if (to - from < 0.1) return []
  const out = [from, to]
  for (let v = b.from; v < to; v += 2.4) if (v > from) out.push(v)
  for (const t of [0.6, 1.2, 1.8, 2.6, taper])
    for (const v of [b.from + t, b.to - t]) if (v > from && v < to) out.push(v)
  for (const [a, z] of b.gaps) for (const v of [a - 1, a, z, z + 1]) if (v > from && v < to) out.push(v)
  out.sort((a, b) => a - b)
  return out.filter((v, i) => !i || v - out[i - 1] > 0.05)
}
type Row = [d: number, h: number, c: number]
// Join two cross sections. Offsets grow away from the centre line.
function loft(g: Batch, ground: Ground, side: number, v0: number, v1: number, rows: [Row[], Row[]], road = false) {
  const base = g.pos.length / 3,
    n = rows[0].length
  for (const [k, v] of [v0, v1].entries())
    for (const [d, h, c] of rows[k]) {
      const [x, z] = avenue(center(v) + side * d, v)
      if (road) g.vertex(x, ground(x, z) + h, z, c, x / 6, z / 6)
      else g.vertex(x, ground(x, z) + h, z, c, v, d)
    }
  for (let i = 0; i < n - 1; i++) {
    const [a, b, c, e] = [base + i, base + i + 1, base + n + i, base + n + i + 1]
    if (side > 0) g.idx.push(a, c, b, b, c, e)
    else g.idx.push(a, b, c, c, b, e)
  }
}

export function socoApron(r: Road, paving: Batch, paint: Batch, ground: Ground) {
  if (!socoRoad(r)) return
  const [lo, hi] = reach(r)
  for (const b of blocks) {
    const vs = stations(b, lo, hi)
    for (let i = 1; i < vs.length; i++) {
      const row = (v: number): Row[] => {
        const edge = curbAt(b.side, v) + 0.04
        return [shoulder - 0.05, (shoulder + edge) / 2, edge].map((d) => [d, 0.073, 0xe6e4e2])
      }
      loft(paving, ground, b.side, vs[i - 1], vs[i], [row(vs[i - 1]), row(vs[i])], true)
    }
    // Stalls lean with the traffic: a car backs in and leaves nose first.
    const lean = 3
    for (let v = b.from + taper + 1; v < b.to - taper - 1; v += stall) {
      if (v < lo || v >= hi) continue
      if (dropped(b.side, v) || dropped(b.side, v - b.side * lean)) continue
      const p = (t: number, off: number) => {
        const s = v - b.side * lean * (1 - t) + off
        const [x, z] = avenue(center(s) + b.side * (lanes + 0.1 + (curb - lanes - 0.2) * t), s)
        return [x, ground(x, z) + 0.101, z] as [number, number, number]
      }
      for (let k = 0; k < 3; k++)
        if (b.side > 0) paint.quad(p(k / 3, -0.055), p(k / 3, 0.055), p((k + 1) / 3, 0.055), p((k + 1) / 3, -0.055), white)
        else paint.quad(p(k / 3, 0.055), p(k / 3, -0.055), p((k + 1) / 3, -0.055), p((k + 1) / 3, 0.055), white)
    }
  }
}

type Strip = (a: number, b: number, left: number, right: number, color: number, height: number) => void
// Turn lane, lane and edge lines for one 4 m station of the centre line.
export function socoLines(strip: Strip, a: number, b: number) {
  for (const s of [-1, 1]) {
    strip(a, b, s * 1.5 - 0.055, s * 1.5 + 0.055, yellow, 0.026)
    const dash = Math.min(b, a + 1.9)
    strip(a, dash, s * 1.26 - 0.05, s * 1.26 + 0.05, yellow, 0.026)
    strip(a, dash, s * 4.6 - 0.05, s * 4.6 + 0.05, white, 0.03)
    strip(a, b, s * lanes - 0.055, s * lanes + 0.055, white, 0.03)
  }
}

// Curb, gutter and pavement out to the shopfronts.
export function socoWalk(r: Road, g: Batch, ground: Ground, world: World) {
  if (!socoRoad(r)) return
  const [lo, hi] = reach(r)
  const slabs = [0xb0a899, 0xa9a192, 0xb4ac9e, 0xa59d8e]
  for (const b of blocks) {
    const vs = stations(b, lo, hi)
    // Lap the City curb a little at each bulb so no joint shows.
    if (!vs.length) continue
    if (vs[0] === b.from) vs.unshift(b.from - 0.45)
    if (vs[vs.length - 1] === b.to) vs.push(b.to + 0.45)
    for (let i = 1; i < vs.length; i++) {
      const row = (v: number): Row[] => {
        const d = curbAt(b.side, v),
          k = 1 - dropped(b.side, v)
        const y = (h: number) => 0.088 + (h - 0.088) * k
        return [
          [d - 0.42, 0.083, 0x8d887d],
          [d - 0.02, 0.079, 0x79746a],
          [d, y(0.176), 0xa7a195],
          [d + 0.03, y(0.196), 0xd5ccba],
          [d + 0.19, y(0.198), 0xc8c1b5],
          [d + 0.205, y(0.186), 0x8f897d],
        ]
      }
      loft(g, ground, b.side, vs[i - 1], vs[i], [row(vs[i - 1]), row(vs[i])])
      const mid = (vs[i - 1] + vs[i]) / 2
      const tone = slabs[Math.floor(mid / 9.1) & 3]
      const walk = (v: number): Row[] => {
        const d = curbAt(b.side, v) + 0.205,
          f = frontage(b.side, v),
          k = 1 - dropped(b.side, v)
        return [0, 0.22, 0.5, 0.78, 1].map((t) => [d + (f - d) * t, 0.058 + (0.186 - 0.1 * t - 0.058) * (1 - (1 - k) * (1 - t * 0.6)), tone])
      }
      loft(g, ground, b.side, vs[i - 1], vs[i], [walk(vs[i - 1]), walk(vs[i])])
    }
  }
  // Corners between the bulbs and the cross streets keep the City curb.
  const step = 1.8
  for (const side of [-1, 1])
    for (let v = Math.max(lo, 2640); v < Math.min(hi, 3124); v += step) {
      const end = Math.min(v + step, hi)
      if (blockAt(side, v) && blockAt(side, end)) continue
      const row = (v: number): Row[] => {
        const near = shoulder + 0.205,
          far = frontage(side, v)
        return [0, 0.5, 1].map((t) => [near + (far - near) * t, 0.19 - 0.105 * t, 0xaca495])
      }
      const rows: [Row[], Row[]] = [row(v), row(end)]
      for (let k = 0; k < 2; k++) {
        const part = rows.map((a) => a.slice(k, k + 2)) as [Row[], Row[]]
        const clear = [v, end].every((s, j) =>
          part[j].every(([d]) => !inLane(world, ...avenue(center(s) + side * d, s), r)))
        if (clear) loft(g, ground, side, v, end, part)
      }
    }
}

// Racks, bins and benches behind the curb, clear of drives and doors.
const along = 0.306 + Math.PI / 2
export const socoSites: [Fixture['kind'], number, number, number, ...number[]][] = []
for (const [side, kind, v] of [
  [-1, 'rack', 2657], [-1, 'rack', 2658.1], [-1, 'bin', 2662], [-1, 'bench', 2690], [-1, 'bin', 2694], [-1, 'rack', 2729],
  [-1, 'bench', 2777], [-1, 'bin', 2780], [-1, 'rack', 2782], [-1, 'rack', 2826], [-1, 'bin', 2850], [-1, 'rack', 2906],
  [-1, 'bin', 2924], [-1, 'rack', 2943], [-1, 'rack', 2944.1], [-1, 'bench', 2972], [-1, 'bin', 3002], [-1, 'rack', 3036],
  [-1, 'bench', 3052], [-1, 'bin', 3062], [-1, 'rack', 3079], [-1, 'rack', 3098], [-1, 'bin', 3110],
  [1, 'bench', 2662], [1, 'rack', 2676], [1, 'bin', 2690], [1, 'bench', 2704], [1, 'bin', 2748], [1, 'bench', 2776],
  [1, 'bin', 2790], [1, 'rack', 2816], [1, 'rack', 2817.1], [1, 'bin', 2836], [1, 'rack', 2846], [1, 'bench', 2865],
  [1, 'bin', 2880], [1, 'rack', 2895], [1, 'rack', 2929], [1, 'bin', 2952], [1, 'rack', 2978], [1, 'bench', 2988],
  [1, 'bin', 3000], [1, 'bin', 3044], [1, 'rack', 3060], [1, 'bench', 3086], [1, 'rack', 3104],
] as [number, Fixture['kind'], number][]) {
  const u = center(v) + side * (curbAt(side, v) + (kind === 'bench' ? 1 : 0.86))
  if (kind === 'bench') socoSites.push([kind, u, v, along + (side < 0 ? Math.PI : 0), 1, 1, 3])
  else socoSites.push([kind, u, v, kind === 'rack' ? along - 0.78 * side : along])
}
