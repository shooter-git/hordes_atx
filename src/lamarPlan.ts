import fit from './data/lamarGrade.json'
import { hangs } from './creekStreets'
import type { Point, Road } from './world'

// North Lamar dips under West Third Street and the Union Pacific railway,
// between retaining walls. The 10 m terrain draws that as a soft valley, so
// the road in the dip and the ground on each side come from the 2017 USGS
// flight, kept apart at the walls: pipeline/lamar_underpass.py. Heights are
// metres above the game lake. See docs/lamar-underpass.md.
//
// Everything is placed in the street's own frame: s metres north along it
// from below Third Street, d metres east of the northbound lanes' middle.
const origin: Point = [-1510.1, 770.1],
  ax = 0.36335,
  az = -0.93165
export const lamarAt = (s: number, d: number): Point => [origin[0] + s * ax - d * az, origin[1] + s * az + d * ax]
const alongOf = (x: number, z: number) => (x - origin[0]) * ax + (z - origin[1]) * az
const acrossOf = (x: number, z: number) => (z - origin[1]) * ax - (x - origin[0]) * az
export const inLamar = (x: number, z: number): Point => [alongOf(x, z), acrossOf(x, z)]

const south = fit.from,
  north = fit.from + fit.step * (fit.dip.length - 1),
  side = 44
/** The box every question here is first asked of. */
export const lamarBox: [number, number, number, number] = [-1557, 473, -1359, 794]
export function byLamar(x: number, z: number) {
  if (x < lamarBox[0] || x > lamarBox[2] || z < lamarBox[1] || z > lamarBox[3]) return false
  const s = alongOf(x, z),
    d = acrossOf(x, z)
  return s > south && s < north && d > -side && d < side
}

// The walls' street faces. The south end of the railway's bank is a wall too,
// across the lots east of the street.
export const westWall = { from: 114, to: 284, at: (s: number) => -14.35 + 0.35 * unit((s - 114) / 100) }
export const eastWall = { from: 125.2, to: 284, at: (s: number) => 6.95 - 1.05 * unit((s - 125) / 115) }
export const bankWall = { s: 125.2, from: 6.95, to: 38 }
function unit(t: number) {
  return t < 0 ? 0 : t > 1 ? 1 : t
}

function read(row: readonly number[], s: number, from = 0, to = row.length - 1) {
  const q = Math.max(from, Math.min(to, (s - south) / fit.step)),
    i = Math.min(to - 1, Math.floor(q))
  return (row[i] + (row[i + 1] - row[i]) * (q - i)) / 100
}
/** The road in the dip. */
export const lamarDip = (s: number) => read(fit.dip, s)
const bankRow = Math.floor((bankWall.s - south) / fit.step)
function beside(rows: readonly number[][], first: number, s: number, d: number, from?: number, to?: number) {
  const q = Math.max(0, Math.min(rows.length - 1, (d - first) / 4)),
    i = Math.min(rows.length - 2, Math.floor(q)),
    a = read(rows[i], s, from, to)
  return a + (read(rows[i + 1], s, from, to) - a) * (q - i)
}
/** The ground above the dip, west and east of the walls. */
export const westBank = (s: number, d: number) => beside(fit.west, -44, s, d)
export const eastBank = (s: number, d: number) =>
  s < bankWall.s ? beside(fit.east, 8, s, d, 0, bankRow) : beside(fit.east, 8, s, d, bankRow + 1)

function surveyed(s: number, d: number) {
  const west = westWall.at(s),
    east = eastWall.at(s)
  if (d <= west) {
    // South of the wall a bank of earth runs down to the walk.
    const y = westBank(s, d)
    return s >= westWall.from || d < -16 ? y : y + ((lamarDip(s) - y) * (d + 16)) / (west + 16)
  }
  if (d < east) return lamarDip(s)
  const y = eastBank(s, d)
  return s >= eastWall.from || d > 8 ? y : lamarDip(s) + ((y - lamarDip(s)) * (d - east)) / (8 - east)
}
export function lamarGrade(x: number, z: number, y: number) {
  if (!byLamar(x, z)) return y
  const s = alongOf(x, z),
    d = acrossOf(x, z),
    w = Math.min(1, (s - south) / 10, (north - s) / 12, (side - Math.abs(d)) / 8)
  return y + (surveyed(s, d) - y) * w
}

// The bridges cross a little askew. Edges are given along the street at d = 0.
const skew = 0.085
export type Crossing = { id: 'rail' | 'third'; from: number; to: number; y: number }
export const crossings: Crossing[] = [
  { id: 'rail', from: 142.4, to: 151.8, y: 12.6 },
  { id: 'third', from: 156, to: 167.4, y: 12.7 },
]
export const crossingAt = (c: Crossing, t: number, d: number): Point => lamarAt(t - skew * d, d)
/** West Third Street's piece over the dip, drawn with its bridge. */
export const isLamarSpan = (r: Road) => r.name === 'W 3RD ST' && r.p.length === 2 && r.p.every(([x, z]) => byLamar(x, z) && Math.abs(acrossOf(x, z)) < 21)
/** A mapped walk over one of the bridges, which have their own. */
export const isLamarWalk = (r: Road) => r.p.length === 2 && r.p.every(([x, z]) => byLamar(x, z)) && (acrossOf(...r.p[0]) + 4) * (acrossOf(...r.p[1]) + 4) < 0 && r.p.every(([x, z]) => Math.abs(alongOf(x, z) - 156) < 12)
const clearance = 1.1
function crossingOver(s: number, d: number) {
  if (d < westWall.at(s) || d > eastWall.at(s)) return
  const t = s + skew * d
  for (const c of crossings) if (t >= c.from && t <= c.to) return c
}
/** The deck over the street, unless whoever asks is below it. */
export function lamarDeck(x: number, z: number, level?: number) {
  if (!byLamar(x, z)) return
  const c = crossingOver(alongOf(x, z), acrossOf(x, z))
  if (c && (level === undefined || level >= c.y - clearance)) return c.y
}

/** Walls for those in the dip, and the rails above them. */
export function lamarBarrier(x: number, z: number, y: number, r: number) {
  if (!byLamar(x, z)) return false
  const s = alongOf(x, z),
    d = acrossOf(x, z),
    t = s + skew * d,
    west = westWall.at(s),
    east = eastWall.at(s),
    reach = r + 0.15
  let crossing = false
  for (const c of crossings)
    if (y >= c.y - clearance && t > c.from - reach && t < c.to + reach) {
      // The rails along both edges; the ends are open to the banks.
      if (d > west - 0.4 && d < east + 0.4 && (t < c.from + reach || t > c.to - reach)) return true
      if (t >= c.from && t <= c.to) crossing = true
    }
  if (crossing) return false
  return (
    (s > westWall.from - r && s < westWall.to && Math.abs(d - west) < reach) ||
    (s > eastWall.from - r && s < eastWall.to && Math.abs(d - east) < reach) ||
    (Math.abs(s - bankWall.s) < reach && d > bankWall.from - r && d < bankWall.to)
  )
}

/** Whether a piece of paving lies across one of the walls. */
export function straddles(ring: Point[]) {
  if (hangs(ring)) return true
  if (!ring.every(([x, z]) => byLamar(x, z))) return false
  const own = ring.map(([x, z]) => {
    const [s, d] = inLamar(x, z)
    if (s > westWall.from && d <= westWall.at(s)) return 1
    if (s > bankWall.s - 0.05 && d >= eastWall.at(s) && d < bankWall.to) return 2
    return 0
  })
  return own.some((v) => v !== own[0])
}

// The way round for the infected, who otherwise walk straight at a wall.
type Place = { x: number; y: number; z: number }
type Side = 'dip' | 'west' | 'east'
const standing = (s: number, d: number, y: number) => {
  const c = crossingOver(s, d)
  return c && y >= c.y - clearance ? c : undefined
}
const sideOf = (s: number, d: number, y: number): Side => {
  if (standing(s, d, y)) return d < -4 ? 'west' : 'east'
  if (d < westWall.at(s)) return 'west'
  return d < eastWall.at(s) || s < bankWall.s ? 'dip' : 'east'
}
// Where each two sides meet: a point on the first and one on the second.
const third = (crossings[1].from + crossings[1].to) / 2
const gates: [Side, Side, Point, Point][] = [
  ['dip', 'west', [108, -11], [108, -18.5]],
  ['dip', 'west', [289, -11], [289, -17]],
  ['dip', 'east', [289, 3], [289, 9]],
  ['west', 'east', [third + 1.4, -17], [third - 0.9, 10]],
  ['west', 'east', [289, -17], [289, 9]],
]
/** The next corner to walk to, or nothing when the straight line serves. */
export function lamarWay(m: Place, target: Place): Point | undefined {
  if (!byLamar(m.x, m.z) || !byLamar(target.x, target.z)) return
  const [s, d] = inLamar(m.x, m.z),
    [S, D] = inLamar(target.x, target.z),
    from = sideOf(s, d, m.y),
    to = sideOf(S, D, target.y),
    mine = standing(s, d, m.y),
    theirs = standing(S, D, target.y)
  // A bridge is entered and left by its ends.
  const end = (c: Crossing, side: Side) => crossingAt(c, (c.from + c.to) / 2, side === 'west' ? -17 : 10)
  if (mine) return mine === theirs ? undefined : end(mine, to === 'dip' ? from : to)
  const t = s + skew * d
  // Just off a bridge: clear its rails before turning.
  if (from !== 'dip' && from === to && !theirs && Math.abs(d - (from === 'west' ? westWall : eastWall).at(s)) < 2)
    for (const c of crossings) if (t > c.from && t < c.to) return end(c, from)
  // Clear the end of a wall before turning along it.
  for (const wall of [westWall, eastWall]) {
    const off = d - wall.at(s)
    if (((s > wall.to - 1 && S < wall.to) || (wall === westWall && s < wall.from + 1 && S > wall.from)) && Math.abs(off) < 1.5 && s < 292 && from === to)
      return lamarAt(s, wall.at(s) + (off > 0 ? 2.4 : -2.4))
  }
  if (theirs && from !== 'dip') {
    return t > theirs.from + 1 && t < theirs.to - 1 ? undefined : end(theirs, from)
  }
  // Round the corner of the railway's bank, between the street and the lots.
  if (from === 'dip' && s < bankWall.s + 1 && d > 5 && (to !== 'dip' || S > bankWall.s - 2)) return lamarAt(118, 3)
  if (from === 'dip' && to === 'dip' && s > bankWall.s - 2 && D > 5) return lamarAt(118, 3)
  if (from === to || (s < westWall.from - 2 && S < westWall.from - 2) || (s > 285 && S > 285)) return
  let best: Point | undefined,
    least = Infinity
  for (const [a, b, p, q] of gates) {
    if (!((a === from && b === to) || (b === from && a === to))) continue
    const [near, far] = a === from ? [p, q] : [q, p]
    const first = Math.hypot(s - near[0], d - near[1]),
      way = first + Math.hypot(S - far[0], D - far[1])
    if (way < least) {
      least = way
      best = first < 1.6 || (Math.abs(near[0] - s) < 2.5 && (d - near[1]) * (d - far[1]) < 0) ? far : near
    }
  }
  return best && lamarAt(...best)
}
