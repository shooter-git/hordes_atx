import type { Point } from './world'

export const countyGarage = '568150'
const c = Math.cos(0.312),
  s = Math.sin(0.312)
// The way u runs on the map.
export const garageAxis: Point = [c, s]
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
export function levelAt(u: number, south: boolean, feet: number) {
  return Math.max(0, Math.round((slab(u, south) - feet) / storey))
}
function driveAt(u: number, v: number, level: number, r: number) {
  if (level === 3 && u > 0 && v > stairDoor.a + r && v < stairDoor.b - r) return true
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

// The northeast stair, inside the east core. Street views the owner supplied
// show its arrangement: from each floor landing at the south end a half flight
// climbs north on the west side to a landing by the north screen, and a second
// climbs back south on the street side. The flights fill the well between its
// west wall and the San Antonio wall, with a narrow slot and rails between
// them. Every floor landing opens south onto its deck: levels 3, 2 and 1, the
// north roof under the raised pad, and the pad itself (42.77). The decks above
// the San Antonio level are open over the well.
export const stairWell = { a: 28.41, b: halfWidth, n: -17.93, s: -11.17 }
export const stairBase = 30.58,
  stairFlights = 4,
  stairCap = 45.16,
  padY = 42.77,
  // The faces the flights meet, and the slot between them.
  stairSides = { a: 28.6, b: 31.194 },
  stairSlot = { a: 29.82, b: 29.97 },
  flightRise = storey / 2,
  flightNear = -12.565,
  flightFar = flightNear - 3.31,
  stairSteps = 9,
  riser = flightRise / (stairSteps + 1)
// The street door is the break in the low wall south of the stair. A painted
// column stands just inside its north jamb on every storey below the pad.
export const stairDoor = { a: -11, b: -9.1 },
  stairPost = { u: 30.95, v: -10.96, half: 0.23 },
  // A way through the divider joins the pad to the long south roof.
  padGap = { a: 28.95, b: 30.95 }
const padSoffit = padY - 0.285,
  padBeam = padY + 0.13 - 0.92
export const inStairWell = (u: number, v: number) =>
  u > stairWell.a && u < stairWell.b && v > stairWell.n && v < stairWell.s
// Every surface at u, v in the well, lowest first. The slope of a flight runs
// through the middle of its treads. The slot between the flights is open.
export function stairFloors(u: number, v: number) {
  const out: number[] = []
  if (u < stairSides.a || u > stairSides.b) return out
  const west = u <= stairSlot.a,
    east = u >= stairSlot.b
  for (let i = 0; i <= stairFlights; i++) {
    const y = stairBase + storey * i
    const climb = (t: number) => riser * (0.5 + t * stairSteps)
    if (v >= flightNear) out.push(y)
    else if (i === stairFlights) continue
    else if (v <= flightFar) out.push(y + flightRise)
    else if (west) out.push(y + climb((flightNear - v) / 3.31))
    else if (east) out.push(y + flightRise + climb((v - flightFar) / 3.31))
  }
  return out
}
// The tread or landing underfoot, at any height of a jump above it. A walker
// keeps clear of the walls, the rails and the screen at the north end.
function stairWalk(u: number, v: number, feet: number) {
  if (u < stairSides.a + 0.25 || u > halfWidth - 0.58 || v < stairWell.n + 0.35) return
  const sloped = v < flightNear && v > flightFar
  if (sloped && u > stairSlot.a - 0.22 && u < stairSlot.b + 0.22) return
  let best: number | undefined
  for (const h of stairFloors(u, v)) if (h < feet + 0.6) best = h
  return best
}
const inPadGap = (u: number) => u > padGap.a && u < padGap.b
const byPost = (u: number, v: number, r: number) =>
  Math.abs(u - stairPost.u) < stairPost.half + r && Math.abs(v - stairPost.v) < stairPost.half + r

// The default is still the exposed roof. With a foot height, follow the
// nearest continuous ramp. A normal jump is less than half a storey.
export function garageWalk(x: number, z: number, feet = Infinity, ground?: Grade) {
  const [u, v] = inGarage(x, z)
  if (inStairWell(u, v))
    return byPost(u, v, 0.3) && !(feet > padY - 1.5) ? undefined : stairWalk(u, v, feet)
  const south = v >= split,
    level = levelAt(u, south, feet)
  if (level > 6 || (level === 6 && !south && u > turn - 0.37)) return
  if (Math.abs(u) > halfWidth + 0.52 || Math.abs(v) > halfLength + 0.52) return
  if (Math.abs(u) > halfWidth - 0.58 || Math.abs(v) > halfLength - 0.58) {
    if (!ground || !driveAt(u, v, level, 0.39)) return
  }
  const pad = !south && level === 0 && u >= upperEdge - 0.55 && v >= stairWell.s && feet > padY - 1.5
  const divided =
    u < eastTurn + 0.42 || ((south || pad) && level === 0 && (u < padGap.a + 0.35 || u > padGap.b - 0.35))
  if (u >= turn - 0.44 && Math.abs(v - split) < 0.58 && divided) return
  // The raised pad over the east end of the north roof. The north roof runs
  // on beneath it to the stair.
  if (pad) return u > upperEdge + 0.35 ? padY : undefined
  if (!south && byPost(u, v, 0.3)) return
  if (
    cores.some((b) => b !== cores[2] && u > b.a - 0.4 && u < b.b + 0.4 && v > b.n - 0.4 && v < b.s + 0.4)
  )
    return
  // The well's west wall and the screen across its north end.
  if (
    u > stairWell.a - 0.4 &&
    v > stairWell.n - 0.4 &&
    v < stairWell.s + 0.3 &&
    (v < stairWell.n || u < 28.85)
  )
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
    return Math.min(
      stairCap,
      ...stairFloors(u, v)
        .filter((h) => h > floor + 0.3)
        .map((h) => h - 0.28)
    )
  const south = v >= split,
    level = levelAt(u, south, floor)
  if (level === 0) {
    if (south || floor > padY - 1.5 || u < upperEdge - 0.4 || v < stairWell.s) return Infinity
    return u < upperEdge + 0.4 ? padBeam : padSoffit
  }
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
    if (u < stairSides.a && y >= 30.51) return true
    if (y < padSoffit && byPost(u, v, 0)) return true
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
  if (
    u >= turn &&
    v >= split &&
    v <= split + 0.204 &&
    (u < eastTurn || (y >= padSoffit && !(y >= padY && inPadGap(u))))
  )
    return true
  if (v >= stairWell.s && v <= split) {
    if (Math.abs(u - upperEdge) < 0.12 && y >= padBeam) return true
    if (u >= upperEdge && y >= padSoffit && y < padY) return true
    if (y < padSoffit && y >= 30.51 && byPost(u, v, 0)) return true
  }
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
  if (u >= turn && v >= split && v <= split + 0.204 && !inPadGap(u)) return slab(u, true) + 1.05
  if (Math.abs(u - upperEdge) < 0.12 && v >= -11.17 && v <= split) return slab(u, true) + 1.05
  return garageFloor(u, v) + (barrier ? 1.05 : 0)
}
