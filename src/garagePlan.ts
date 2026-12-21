import type { Point } from './world'

export const countyGarage = '568150'
const c = Math.cos(0.312),
  s = Math.sin(0.312)
export const garagePoint = (u: number, v: number): Point => [
  -625.655 + c * u - s * v,
  196.45 + s * u + c * v,
]
export const inGarage = (x: number, z: number): Point => [
  c * (x + 625.655) + s * (z - 196.45),
  c * (z - 196.45) - s * (x + 625.655),
]

// The flight and the municipal ring differ slightly on the north and
// south. Keep the wall against the registered footprint and use the
// surveyed split, intermediate heights and turnarounds inside it.
export const halfWidth = 31.44,
  halfLength = 19.75,
  split = 1.18,
  turn = -18.05,
  upperEdge = 28.25
export const lampU = [-18, -9, 9.4, 18.5],
  lampY = [46.24, 46.83, 47.97, 48.55]
export const cores = [
  { a: -1.37, b: 1.84, n: -3.2, s: 5.2, y: 44.81 },
  { a: 1.84, b: 4.4, n: -3.2, s: 2, y: 43.96 },
  { a: 28.41, b: halfWidth, n: -17.93, s: -11.17, y: 45.46 },
]
export const stations = [-halfWidth, turn, -15.5, 15.5, 18.25, upperEdge, halfWidth]
// City Impervious Cover 2023. Each pair gives the ends of the
// paved driveway where it touches the registered exterior. The following
// points trace its two flared edges at the curb, in the same local axes.
export const driveCuts = [
  { id: 459645, north: true, a: -25.27, b: -18.05, mouth: [-27.74, -16.77], neck: [-25.82, -17.86] },
  { id: 580811, north: true, a: -7.84, b: -1.55, mouth: [-10.1, 0.48], neck: [-7.7, -1.26] },
  { id: 525055, north: false, a: -3.71, b: -0.16, mouth: [-4.38, 1.12], neck: [-3.63, 0.02] },
  { id: 607975, north: false, a: 5.11, b: 9.03, mouth: [3.9, 9.87], neck: [5.04, 9.13] },
] as const
// The old lobby save and map pin retain their surveyed apron anchor.
export const garageAccess = garagePoint((driveCuts[1].a + driveCuts[1].b) / 2, -21.4)
// San Antonio is nearly level across the two cuts. Ease into the
// surrounding terrain at both corners, away from the West 10th profile.
export function garageGrade(x: number, z: number, base: number) {
  if (x < -608 || x > -573 || z < 183 || z > 231) return base
  const [u, v] = inGarage(x, z)
  const w = Math.max(0, Math.min(1, (u - 26) / 5, (42 - u) / 4.38, (19 - Math.abs(v)) / 8))
  const t = Math.max(0, Math.min(1, (u - 32.5) / 5.12))
  const y = 30.57 - 0.0047 * (v + 1.5) - t * (0.07 + 0.01765 * (v + 1.5))
  return base + (y - base) * w
}
export const westY = 41.29
export const landing = garagePoint(-25, 0)
export function slab(u: number, south: boolean) {
  if (u <= turn) return westY
  if (u >= 18.25) return south ? 42.77 : 39.77
  const h = (x: number) => (south ? 42.094 + 0.04092 * x : 40.5905 - 0.04326 * x)
  if (u < -15.5) return westY + ((h(-15.5) - westY) * (u - turn)) / 2.6
  // Short transitions join the independently fitted lines to the flat ends.
  const end = south ? 42.77 : 39.77
  return h(u) + (end - h(18.25)) * Math.max(0, (u - 15.5) / 2.75)
}
export function garageFloor(u: number, v: number) {
  return slab(u, v >= split || (u >= upperEdge && v >= -11.17))
}
// The north and south strips meet at the west. At the opposite turn
// a lower south strip meets the north strip one storey above it.
export const storey = 3.05,
  eastTurn = 18.25,
  bayRun = 4.1
export const columns = [-halfWidth + 0.36, -17.82, -8.78, 0.3, 9.35, 18.4, halfWidth - 0.36]
type Grade = (x: number, z: number) => number
export function deckHeight(u: number, south: boolean, level: number) {
  const join = south && level > 0 ? 0.05 * Math.min(1, Math.max(0, (u - 15.5) / (eastTurn - 15.5))) : 0
  return slab(u, south) - storey * level + join
}
export function northDrive(u: number) {
  if (u >= driveCuts[0].a && u <= driveCuts[0].b) return 6
  if (u >= driveCuts[1].a && u <= driveCuts[1].b) return 5
}
export function driveFloor(u: number, depth: number, level: number, ground: Grade) {
  const y = deckHeight(u, false, level)
  const sill = ground(...garagePoint(u, -halfLength)) + 0.089
  return sill + (y - sill) * Math.min(1, Math.max(0, depth / bayRun))
}
export const byGarage = (x: number, z: number) => x > -663 && x < -588 && z > 166 && z < 227
export function garageInterior(x: number, z: number) {
  const [u, v] = inGarage(x, z)
  return Math.abs(u) <= halfWidth && Math.abs(v) <= halfLength
}
function levelAt(u: number, south: boolean, feet: number) {
  return Math.max(0, Math.round((slab(u, south) - feet) / storey))
}
function driveAt(u: number, v: number, level: number, r: number) {
  return driveCuts.some((d, i) => {
    const along = d.north ? u : v
    if (along < d.a + r || along > d.b - r) return false
    if (d.north) return v < 0 && level === 6 - i
    return u > 0 && level === i + 1
  })
}
function pillar(u: number, v: number, r: number) {
  return (
    (Math.abs(Math.abs(v - split) - 0.38) < 0.264 + r ||
      Math.abs(Math.abs(v) - (halfLength - 0.296)) < 0.264 + r) &&
    columns.some((t) => Math.abs(u - t) < 0.279 + r)
  )
}
function jamb(u: number, v: number, level: number, r: number) {
  if (v > -halfLength + bayRun + r || level < 5) return false
  const drive = driveCuts[6 - level]
  return Math.min(Math.abs(u - drive.a), Math.abs(u - drive.b)) < r
}
function floorAt(u: number, v: number, level: number, ground?: Grade) {
  if (ground && v < -halfLength + bayRun && northDrive(u) === level)
    return driveFloor(u, v + halfLength, level, ground)
  return deckHeight(u, v >= split, level)
}

// The northeast stair, inside the east core. Each storey from the San Antonio
// level (30.58) climbs a half flight north on the east side to a landing by
// the north wall, then a second half flight back south on the west side to a
// floor landing. The floor landings open south onto the north deck at levels
// 3 to 1, and the top one onto the raised pad (42.78). The third (39.73) faces
// the closed space under the pad. Lanes, landings and treads follow the drawn
// flights (parkingGarage.ts); the decks above the San Antonio level are open
// over the well.
export const stairWell = { a: 28.41, b: halfWidth, n: -17.93, s: -11.17 }
export const stairBase = 30.58,
  stairFlights = 4,
  stairCap = 45.16,
  padY = 42.77
const flightRise = storey / 2,
  flightNear = -12.565,
  flightFar = flightNear - 3.31,
  // Tread tops sit 47 mm above the line through the flight's ends.
  nosing = 0.047
export const inStairWell = (u: number, v: number) =>
  u > stairWell.a && u < stairWell.b && v > stairWell.n && v < stairWell.s
// Every surface at u, v in the well, lowest first. Away from the treads and
// landings the well is open.
export function stairFloors(u: number, v: number) {
  const out: number[] = []
  const landing = u > 28.7 && u < 31,
    east = u > 29.65 && u < 30.5,
    west = u > 28.7 && u < 29.2
  for (let i = 0; i <= stairFlights; i++) {
    const y = stairBase + storey * i
    if (v >= flightNear) {
      if (landing) out.push(y)
    } else if (i === stairFlights) continue
    else if (v <= flightFar) {
      if (landing && v > -17.15) out.push(y + flightRise)
    } else if (east) out.push(y + (flightRise * (flightNear - v)) / 3.31 + nosing)
    else if (west) out.push(y + flightRise * (1 + (v - flightFar) / 3.31) + nosing)
  }
  return out
}
function stairWalk(u: number, v: number, feet: number) {
  const floors = stairFloors(u, v)
  if (feet === Infinity) return floors.at(-1)
  let best: number | undefined
  for (const h of floors) if (Math.abs(h - feet) < 1 && (best === undefined || Math.abs(h - feet) < Math.abs(best - feet))) best = h
  return best
}

// The default is still the exposed roof. With a foot height, follow the
// nearest continuous ramp. A normal jump is less than half a storey.
export function garageWalk(x: number, z: number, feet = Infinity, ground?: Grade) {
  const [u, v] = inGarage(x, z)
  if (inStairWell(u, v)) return u < halfWidth - 0.58 ? stairWalk(u, v, feet) : undefined
  const south = v >= split,
    level = levelAt(u, south, feet)
  if (level > 6 || (level === 6 && !south && u > turn - 0.37)) return
  if (Math.abs(u) > halfWidth + 0.52 || Math.abs(v) > halfLength + 0.52) return
  if (Math.abs(u) > halfWidth - 0.58 || Math.abs(v) > halfLength - 0.58) {
    if (!ground || !driveAt(u, v, level, 0.39)) return
  }
  if (u >= turn - 0.44 && Math.abs(v - split) < 0.58 && (u < eastTurn + 0.42 || (south && level === 0)))
    return
  // The raised pad over the east end of the north roof, reached by the stair.
  // The space below it, at the north roof's height, stays closed.
  if (!south && level === 0 && u >= upperEdge - 0.55) {
    if (feet === Infinity || feet > padY - 1.5)
      if (u > upperEdge + 0.35 && u < halfWidth - 0.58 && v >= stairWell.s && v < split - 0.58) return padY
    return
  }
  if (cores.some((b) => b !== cores[2] && u > b.a - 0.4 && u < b.b + 0.4 && v > b.n - 0.4 && v < b.s + 0.4)) return
  // The well's west wall and its open north edge.
  if (u > stairWell.a - 0.4 && v > stairWell.n - 0.4 && v < stairWell.s && (v < stairWell.n + 0.35 || u < 28.7))
    return
  if (level > 0 && (pillar(u, v, 0.35) || jamb(u, v, level, 0.39))) return
  if (level === 0 && Math.abs(v - 1.7) < 0.52 && lampU.some((a) => Math.abs(u - a) < 0.52)) return
  // Leave toe clearance at the wheel stops along the outer rows.
  if (level === 0 && Math.abs(Math.abs(v) - (halfLength - 1.16)) < 0.39) {
    const bay = (u + 19.23) / 2.68
    if (bay >= 0 && bay < 15 && Math.abs(bay - Math.floor(bay) - 0.5) * 2.68 < 1.13) return
  }
  return floorAt(u, v, level, ground)
}

// Ground-level pedestrians must cross an actual opening. Higher decks
// remain enclosed at the same coordinates, even on the uphill frontage.
export function garageMouth(x: number, z: number) {
  const [u, v] = inGarage(x, z)
  return u > halfWidth - 0.9 || v < -halfLength + 0.9
}
// Keep jumping eyes and weapons below lintels and overhead beams.
export function garageCeiling(x: number, z: number, floor: number) {
  const [u, v] = inGarage(x, z)
  if (inStairWell(u, v))
    return Math.min(stairCap, ...stairFloors(u, v).filter((h) => h > floor + 0.3).map((h) => h - 0.28))
  const south = v >= split,
    level = levelAt(u, south, floor)
  if (level === 0) return Infinity
  if (u > halfWidth - 0.53 && driveAt(u, v, level, 0)) return 32.55
  if (v < -halfLength + bayRun && northDrive(u) === level) {
    return deckHeight(driveCuts[6 - level].b, false, level - 1) - 0.8
  }
  return deckHeight(u, south, level - 1) - (Math.abs(v) > 14.6 ? 0.67 : 0.43)
}
export function garageSolid(x: number, y: number, z: number, ground: Grade) {
  const [u, v] = inGarage(x, z)
  if (y >= garageTop(x, z)) return false
  if (Math.abs(v - 1.7) < 0.14 && y >= slab(u, true) && lampU.some((a) => Math.abs(u - a) < 0.14))
    return true
  if (inStairWell(u, v) && u <= halfWidth - 0.25) {
    // The west wall, the cap's walls and roof, then treads and landings.
    if (u < stairWell.a + 0.19 && y >= 30.51) return true
    if (y >= stairCap || (y >= 43.74 && v < stairWell.n + 0.2)) return true
    if (stairFloors(u, v).some((h) => y >= h - 0.28 && y < h)) return true
    for (let n = 3; n <= 5; n++) {
      const h = floorAt(u, v, n, ground)
      if (y >= h - 0.285 && y < h) return true
    }
    return y < floorAt(u, v, 5, ground)
  }
  if (cores.some((b) => b !== cores[2] && u > b.a && u < b.b && v > b.n && v < b.s) || pillar(u, v, 0))
    return true
  if (u < -halfWidth + 0.21) return true
  if (u >= turn && v >= split && v <= split + 0.204 && (u < eastTurn || y >= 42.77 - 0.285)) return true
  if (Math.abs(u - upperEdge) < 0.12 && v >= -11.17 && v <= split && y >= 39.74) return true
  const north = v < split
  const last = north && u > turn ? 5 : 6
  if (y < floorAt(u, v, last, ground)) return true
  if (jamb(u, v, last, 0.07) && y < deckHeight(u, false, last - 1)) return true
  if (north && u > turn - 0.16 && u <= turn && y < deckHeight(u, false, 5)) return true
  const edge = Math.abs(v) > halfLength - 0.26
  if (v < -halfLength + bayRun) {
    const level = northDrive(u)
    if (
      level &&
      y >= deckHeight(driveCuts[6 - level].b, false, level - 1) - 0.8 &&
      y < deckHeight(u, false, level - 1)
    )
      return true
  }
  if (u > halfWidth - 0.25) {
    if (y < 32.55) return !driveAt(u, v, north ? 3 : 4, 0) || y < 30.62
    return (y - 32.55) % storey < 1.59
  }
  for (let n = 0; n <= last; n++) {
    const h = floorAt(u, v, n, ground)
    if (y >= h - 0.285 && y < h) return true
    if (edge && y >= h - 0.79 && y < h + 1.05 && !driveAt(u, v, n, 0)) return true
  }
  return edge && y < ground(x, z) + 1.61 && !driveAt(u, v, last, 0)
}
export function garageTop(x: number, z: number) {
  const [u, v] = inGarage(x, z)
  for (const b of cores) if (u >= b.a && u <= b.b && v >= b.n && v <= b.s) return b.y
  if (Math.abs(v - 1.7) < 0.14) {
    const i = lampU.findIndex((a) => Math.abs(u - a) < 0.14)
    if (i >= 0) return lampY[i]
  }
  if (u > halfWidth - 0.23) return 43.82
  const barrier = Math.abs(u) > halfWidth - 0.21 || Math.abs(v) > halfLength - 0.21
  if (u >= turn && v >= split && v <= split + 0.204) return slab(u, true) + 1.05
  if (Math.abs(u - upperEdge) < 0.12 && v >= -11.17 && v <= split) return slab(u, true) + 1.05
  return garageFloor(u, v) + (barrier ? 1.05 : 0)
}
