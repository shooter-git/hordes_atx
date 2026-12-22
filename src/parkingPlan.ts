import { parkingSites, parkingLocal, parkingPoint, type ParkingSite } from './parkingSites'
import type { Ground } from './lavacaDetails'
import type { Body } from './sim'

// On this sloping block the two garage drives meet different streets.
// Distances in this module are in each building's parking frame.
export const flats = '674970'
export const court = '502964'
export const returnGate = (p: ParkingSite) =>
  p.id === flats
    ? { side: true, center: 40, half: 2.5, level: 1, sill: 23.1 }
    : p.id === court
      ? { side: false, center: 2.78, half: 2.67, level: 0, sill: p.base }
      : undefined
export const taperWidth = 0.46
export const approachLength = 3.2
export const turn = 1.08
export function upperDrive(p: ParkingSite, u: number) {
  const exit = returnGate(p)!
  const level = p.base + p.rise
  return level + (exit.sill - level) * Math.max(0, Math.min(1, (u - turn) / (p.width / 2 - turn)))
}
export function secondMouth(p: ParkingSite, u: number, v: number, r = 0, reach = 1) {
  const g = returnGate(p)
  if (!g) return false
  const d = g.side ? u - p.width / 2 : v - p.length
  return d >= -reach && d <= reach && Math.abs((g.side ? v : u) - g.center) < g.half - r
}
function nearExit(p: ParkingSite, x: number, z: number) {
  const g = returnGate(p)
  if (!g) return false
  const [u, v] = parkingLocal(p, x, z)
  return g.side
    ? u >= p.width / 2 && (u - p.width / 2) ** 2 + (v - g.center) ** 2 < 36
    : v >= p.length && (v - p.length) ** 2 + (u - g.center) ** 2 < 36
}
export const slabThickness = 0.23
export const rampWidth = 5.2
export const rampStart = 6
export const rampEnd = (site: ParkingSite) => site.length - 5
export const parkingKey = (site: ParkingSite) => 'parking:' + site.id
const sites = new Map(parkingSites.map((site) => [parkingKey(site), site]))
export const parkingRoom = (id: string) => sites.get(id)
export const gateFloor = (p: ParkingSite, ground: Ground) => ground(...parkingPoint(p, p.gate, 0))
// The approach on the street deck starts at the pavement elevation.
// Lower decks use the same slope, offset by their full storey heights.
export const bottomSill = (p: ParkingSite, entry: number) => entry - (p.entryLevel ?? 0) * p.rise
// Ease the driveway crossfall into the level slab across the entire
// usable width. The centre of the sill is its surveyed street height.
export function apronGrade(p: ParkingSite, u: number, v: number, street: number, sill: number) {
  const weight = Math.max(
    0,
    Math.min(1, 1 - Math.abs(v) / 2.8, (p.span / 2 - Math.abs(u - p.gate)) / 0.5)
  )
  return street + weight * (sill - street)
}
export const rampCenter = (p: ParkingSite) => -p.width / 2 + rampWidth / 2
export function nearParkingGate(p: ParkingSite, target: Body) {
  const [u, v] = parkingLocal(p, target.x, target.z)
  return (v < 0 && (u - p.gate) ** 2 + v ** 2 < 36) || nearExit(p, target.x, target.z)
}
export function atGate(p: ParkingSite, u: number, r = 0) {
  return Math.abs(u - p.gate) < p.span * 0.5 - r
}
export function isRamp(p: ParkingSite, u: number, v: number) {
  return p.levels > 1 && u < rampWidth - p.width * 0.5 && v >= rampStart && v <= rampEnd(p)
}
// Each ramp links the front of deck k to the back of deck k+1.
// The return aisle runs the full length at a constant elevation.
export function parkingBase(p: ParkingSite, u: number, v: number, entry: number) {
  if (isRamp(p, u, v)) return p.base + (p.rise * (v - rampStart)) / (rampEnd(p) - rampStart)
  const apron = p.apron ?? 3
  return p.base + (bottomSill(p, entry) - p.base) * Math.max(0, Math.min(1, 1 - v / apron))
}
export function levelAt(p: ParkingSite, u: number, v: number, h: number, entry: number) {
  const first = parkingBase(p, u, v, entry)
  return Math.max(0, Math.min(p.levels - (isRamp(p, u, v) ? 2 : 1), Math.round((h - first) / p.rise)))
}
/** Whole storeys that a height lies above the highest deck at this spot. */
export function spareStoreys(p: ParkingSite, x: number, z: number, y: number, entry: number) {
  const [u, v] = parkingLocal(p, x, z)
  const k = Math.floor((y - parkingBase(p, u, v, entry) + 0.3) / p.rise)
  return Math.max(0, k - (p.levels - (isRamp(p, u, v) ? 2 : 1)))
}
// Keep the drive aisle, approach to each ramp and first landing clear.
// Rows of piers share the stall stripe pitch and stand on the same
// grid on every floor. A shot and a walker see the same concrete.
const grid = new WeakMap<
  ParkingSite,
  { rows: number[]; columns: number[]; min: number; pitch: number; count: number }
>()
export const pierHalf = 0.272
export function parkingGrid(p: ParkingSite) {
  let layout = grid.get(p)
  if (!layout) {
    const min = Math.max(6, (p.apron ?? 3) + 1),
      count = Math.max(1, Math.floor((p.length - 5 - min) / 2.72)),
      pitch = (rampEnd(p) - min) / count
    const right = p.width / 2,
      left = -right + (p.levels > 1 ? rampWidth : 0)
    const rows: number[] = [],
      columns: number[] = []
    for (let j = 2; j < count; j += 3) rows.push(min + j * pitch)
    const n = Math.max(1, Math.round((right - left - 8) / 15))
    for (let i = 0; i <= n; i++) {
      const u = left + 4 + ((right - left - 8) * i) / n
      if (Math.abs(u) < 2.1 || Math.abs(u - p.gate) < 1.6 || Math.abs(u - (right - 3.2)) < 0.78) continue
      if (columns.length && u - columns[columns.length - 1] < 6) continue
      columns.push(u)
    }
    layout = { min, count, pitch, rows, columns }
    grid.set(p, layout)
  }
  return layout
}
function pier(p: ParkingSite, u: number, v: number, r = 0) {
  if (v < 9 || v > p.length - 5) return false
  const { rows, columns } = parkingGrid(p)
  for (const x of columns)
    if (Math.abs(u - x) < pierHalf + r)
      for (const z of rows) if (Math.abs(v - z) < pierHalf + r) return true
  return false
}
export function walkParking(p: ParkingSite, u: number, v: number, h: number, entry: number, r = 0.34) {
  if (pier(p, u, v, r)) return
  if (Math.abs(u) > p.width / 2 || v > p.length || v < 0) return
  const floor = levelAt(p, u, v, h, entry)
  if (
    (Math.abs(u) > p.width / 2 - r || v > p.length - r) &&
    !(secondMouth(p, u, v, r) && floor === returnGate(p)?.level)
  )
    return
  if (p.id === flats && u > turn - r && v > rampEnd(p) - r) {
    if (floor === 0 || v < rampEnd(p) + r || v > p.length - r) return
    return upperDrive(p, u)
  }
  if (v < r && (floor !== (p.entryLevel ?? 0) || !atGate(p, u, r))) return
  if (p.levels > 1) {
    const divider = rampWidth - p.width * 0.5
    if (Math.abs(u - divider) < r + 0.12 && v > rampStart - r && v < rampEnd(p) + r) return
    if (u < divider) {
      // The top deck has no further climb and the bottom no lower ramp.
      if (v <= rampStart && v > rampStart - r - 0.12 && floor === p.levels - 1) return
      if (v >= rampEnd(p) && v < rampEnd(p) + r + 0.12 && floor === 0) return
    }
  }
  return parkingBase(p, u, v, entry) + floor * p.rise
}
export function parkingSolid(p: ParkingSite, u: number, v: number, y: number, entry: number) {
  const h = parkingBase(p, u, v, entry)
  if (v < 0) return false
  if (p.id === flats && u > turn && v >= rampEnd(p) - 0.08)
    return (
      v <= rampEnd(p) + 0.08 ||
      v >= p.length - 0.08 ||
      y < upperDrive(p, u) ||
      y > p.base + 2 * p.rise - slabThickness
    )
  if (pier(p, u, v) || y < h) return true
  if ((Math.abs(u) > p.width / 2 - 0.12 || v > p.length - 0.12) && !secondMouth(p, u, v)) return true
  const k = Math.floor((y - h) / p.rise)
  if (v < 0.12 && (k !== (p.entryLevel ?? 0) || !atGate(p, u))) return true
  if (p.levels > 1) {
    const edge = rampWidth - p.width * 0.5
    if (Math.abs(u - edge) < 0.12 && v >= rampStart && v <= rampEnd(p)) return true
    if (u < edge) {
      if (v >= rampStart - 0.12 && v < rampStart && k === p.levels - 1) return true
      if (v > rampEnd(p) && v <= rampEnd(p) + 0.12 && k === 0) return true
    }
  }
  return k >= p.levels - (isRamp(p, u, v) ? 1 : 0) || y >= h + (k + 1) * p.rise - slabThickness
}

// Limit the extra narrow slab checks to segments crossing a garage.
const cell = (x: number, z: number) => Math.floor(x / 40) * 8192 + Math.floor(z / 40)
export class ParkingIndex {
  private grid = new Map<number, ParkingSite[]>()
  private mouths = new Map<number, ParkingSite[]>()

  readonly active: ParkingSite[]
  constructor(ids: Set<string>) {
    this.active = parkingSites.filter((p) => ids.has(p.building ?? p.id))
    for (const p of this.active) {
      const g = returnGate(p)
      if (g) {
        const [x, z] = g.side
          ? parkingPoint(p, p.width / 2, g.center)
          : parkingPoint(p, g.center, p.length)
        for (const map of [this.grid, this.mouths])
          for (const i of [-7, 7])
            for (const j of [-7, 7]) {
              const k = cell(x + i, z + j)
              if (!map.has(k)) map.set(k, [])
              if (!map.get(k)!.includes(p)) map.get(k)!.push(p)
            }
      }
      for (const [map, center, w, end] of [
        [this.grid, 0, p.width / 2, p.length],
        [this.mouths, p.gate, p.span / 2, 1],
      ] as const) {
        const corners = [center - w, center + w].flatMap((u) =>
          [map === this.mouths ? -3 : -1, end].map((v) => parkingPoint(p, u, v))
        )
        const X = corners.map(([x]) => Math.floor(x / 40)),
          Z = corners.map(([, z]) => Math.floor(z / 40))
        for (let i = Math.min(...X); i <= Math.max(...X); i++)
          for (let j = Math.min(...Z); j <= Math.max(...Z); j++) {
            const k = i * 8192 + j
            if (!map.has(k)) map.set(k, [])
            if (!map.get(k)!.includes(p)) map.get(k)!.push(p)
          }
      }
    }
  }
  approach(x: number, z: number, h: number, grade: Ground) {
    const candidates = this.mouths.get(cell(x, z))
    if (candidates)
      for (const p of candidates) {
        const X = x - p.x,
          Z = z - p.z,
          v = X * p.dx + Z * p.dz
        const u = X * p.dz - Z * p.dx
        const g = returnGate(p)
        if (g && secondMouth(p, u, v, 0, approachLength)) {
          const d = g.side ? u - p.width / 2 : v - p.length
          if (d >= -0.001)
            return (
              h +
              (g.sill - h) *
                Math.min(
                  1 - d / approachLength,
                  (g.half - Math.abs((g.side ? v : u) - g.center)) / taperWidth
                )
            )
        }
        if (v < -2.8 || v > 0.001) continue
        if (atGate(p, u)) return apronGrade(p, u, v, h, gateFloor(p, grade))
      }
    return h
  }
  at(x: number, z: number, mouth = false) {
    const sites = (mouth ? this.mouths : this.grid).get(cell(x, z))
    if (!sites) return
    for (const p of sites) {
      const X = x - p.x,
        Z = z - p.z,
        v = X * p.dx + Z * p.dz
      const u = X * p.dz - Z * p.dx
      if (secondMouth(p, u, v)) return p
      if (v < -1 || v > (mouth ? 1 : p.length)) continue
      if (mouth ? atGate(p, u) : Math.abs(u) <= p.width / 2 && (v >= 0 || atGate(p, u))) return p
    }
  }
  crosses(x: number, z: number, X: number, Z: number) {
    const key = cell(x, z)
    const nearby = key === cell(X, Z) ? this.grid.get(key) : this.active
    if (!nearby) return false
    for (const p of nearby) {
      const a = (x - p.x) * p.dx + (z - p.z) * p.dz,
        b = (X - p.x) * p.dx + (Z - p.z) * p.dz
      if ((a < -1 && b < -1) || (a > p.length && b > p.length)) continue
      const i = (x - p.x) * p.dz - (z - p.z) * p.dx,
        j = (X - p.x) * p.dz - (Z - p.z) * p.dx
      if (Math.min(i, j) <= p.width / 2 && Math.max(i, j) >= -p.width / 2) return true
    }
    return false
  }
}
export function parkingMove(p: ParkingSite, body: Body, dx: number, dz: number, ground: Ground) {
  const [origU, origV] = parkingLocal(p, body.x, body.z)
  const entry = gateFloor(p, ground),
    current = body.jumpFloor ?? body.y
  const old =
    origV < 0 ? ground(body.x, body.z) : (walkParking(p, origU, origV, current, entry, 0) ?? current)
  const second = returnGate(p)
  let u = origU,
    v = origV
  let y = old
  function valid(U: number, V: number) {
    if (second && (second.side ? U > p.width / 2 : V > p.length)) {
      if (!secondMouth(p, U, V, 0.34, 1.5) || Math.abs(old - second.sill) > 0.48) return false
      y = ground(...parkingPoint(p, U, V))
      return true
    }
    if (V < 0) {
      if (!atGate(p, U, 0.34) || Math.abs(old - entry) > 0.48) return false
      y = ground(...parkingPoint(p, U, V))
      return true
    }
    const height = walkParking(p, U, V, old, entry)
    if (height === undefined || Math.abs(height - old) > 0.34) return false
    y = height
    return true
  }
  const du = dx * p.dz - dz * p.dx,
    dv = dx * p.dx + dz * p.dz
  if (du && valid(u + du, v)) u += du
  if (dv && valid(u, v + dv)) v += dv
  // Apply only the displacement in world space to avoid accumulating
  // gate orientation rounding error during a long walk.
  body.x += (u - origU) * p.dz + (v - origV) * p.dx
  body.z -= (u - origU) * p.dx - (v - origV) * p.dz
  body.roof = v >= 0 && u <= p.width / 2 && v <= p.length ? parkingKey(p) : ''
  if (!('vy' in body) || body.vy === 0) body.y = y
  return y
}
// A pursuer uses the flank aisle to reach the correct end of the
// next ramp. This depends only on saved actor positions, including
// a player in mid-jump. No per-zombie navigation state is retained.
export function parkingPursuit(p: ParkingSite, m: Body, target: Body, ground: Ground) {
  const inHere = parkingKey(p)
  const exit = returnGate(p)
  if (m.roof !== inHere) {
    if (exit && nearExit(p, m.x, m.z))
      return exit.side
        ? parkingPoint(p, p.width / 2 - 1.65, exit.center)
        : parkingPoint(p, exit.center, p.length - 1.65)
    const [u, v] = parkingLocal(p, m.x, m.z)
    return parkingPoint(p, p.gate, v < 0.15 && atGate(p, u, 0.66) ? 2.1 : -1.76)
  }
  const [u, v] = parkingLocal(p, m.x, m.z),
    entry = gateFloor(p, ground)
  const exiting = target.roof !== inHere
  const other = exiting && exit && nearExit(p, target.x, target.z)
  const [U, V] = !exiting
    ? parkingLocal(p, target.x, target.z)
    : other
      ? exit.side
        ? [p.width / 2 + 1.65, exit.center]
        : [exit.center, p.length + 1.65]
      : [p.gate, -1.65]
  const y = exiting ? (other ? exit.sill : entry) : (target.jumpFloor ?? target.y)
  const here = levelAt(p, u, v, m.y, entry),
    there = levelAt(p, U, V, y, entry)
  const edge = -p.width / 2 + rampWidth,
    center = rampCenter(p),
    lane = edge + 2.1
  const front = 4,
    rear = p.length - 2.5
  function go(x: number, z: number) {
    // Steer to the near flank of the first support in the way.
    const dx = x - u,
      dz = z - v,
      d = Math.hypot(dx, dz)
    if (d > 0.72 && v > 7 && v < p.length - 3) {
      const { columns, rows } = parkingGrid(p)
      for (const X of columns)
        if (Math.abs(X - u) < 2.6)
          for (const Z of rows)
            if (Math.abs(Z - v) < 2.6) {
              const forward = ((X - u) * dx + (Z - v) * dz) / d
              const side = ((X - u) * dz - (Z - v) * dx) / d
              if (forward <= 0 || forward > d || Math.abs(side) > 0.9) continue
              const sign = side < 0 ? 1 : -1
              return parkingPoint(p, X + (sign * dz * 1.34) / d, Z - (sign * dx * 1.34) / d)
            }
    }
    return parkingPoint(p, x, z)
  }
  function arrive() {
    if (
      other &&
      exit &&
      !exit.side &&
      (v < p.length - 2.1 || Math.abs(u - exit.center) > exit.half - 0.7)
    )
      return go(exit.center, p.length - 1.28)
    if (other) return go(U, V)
    if (exiting && (v > 2.1 || !atGate(p, u, 0.8))) return go(p.gate, 1.28)
    return go(U, V)
  }
  if (p.levels === 1) return arrive()
  if (p.id === flats) {
    const onDrive = u > turn && v >= rear - 2.5
    const toDrive = U > turn && V >= rear - 2.5
    // Clear the ramp end before steering across its 1.08 m divider.
    if (onDrive && !toDrive) return go(-0.25, rear)
    if (here === 1 && !toDrive && there === 1 && V < rampEnd(p) && v > rear - 3.6 && u >= -0.96)
      return go(-0.25, rear - 4.2)
    if (toDrive && !onDrive && here === there && (Math.abs(v - rear) > 0.8 || u > turn))
      return go(0.16, rear)
  }
  const onRamp = isRamp(p, u, v),
    goalRamp = isRamp(p, U, V)
  if (onRamp) {
    if (goalRamp && here === there) return go(U, V)
    return go(center, there > here ? rear : front)
  }
  if (goalRamp || here !== there) {
    const upward = there > here || (goalRamp && here === there)
    const depart = upward ? front : rear
    if (u <= edge - 0.99 && (upward ? v < rampStart : v > rampEnd(p)))
      return go(center, upward ? rear : front)
    if (Math.abs(v - depart) < 1.17) {
      return go(center, depart)
    }
    if (u < edge + 0.61 && (v < rampStart || v > rampEnd(p)))
      return go(lane, v < rampStart ? front : rear)
    return go(lane, depart)
  }
  if (
    u < edge + 0.5 &&
    Math.abs(v - V) > 1.08 &&
    ((v < rampStart && V > rampStart - 1) || (v > rampEnd(p) && V < rampEnd(p) + 1))
  )
    return go(lane, v < rampStart ? front : rear)
  if (U < edge + 0.58 && ((V < rampStart && v > rampStart - 1) || (V > rampEnd(p) && v < rampEnd(p) + 1)))
    return go(lane, V < rampStart ? front : rear)
  return arrive()
}
