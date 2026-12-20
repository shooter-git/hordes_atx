import { parkingSites, parkingLocal, parkingPoint, type ParkingSite } from './parkingSites'
import type { Ground } from './lavacaDetails'
import type { Body } from './sim'

export const slabThickness = 0.23
export const rampWidth = 5.2
export const rampStart = 6
export const rampEnd = (site: ParkingSite) => site.length - 5
export const parkingKey = (site: ParkingSite) => 'parking:' + site.id
const sites = new Map(parkingSites.map((site) => [parkingKey(site), site]))
export const parkingRoom = (id: string) => sites.get(id)
export const gateFloor = (p: ParkingSite, ground: Ground) => ground(...parkingPoint(p, p.gate, 0))
export const rampCenter = (p: ParkingSite) => -p.width / 2 + rampWidth / 2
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
  return p.base + (entry - p.base) * Math.max(0, Math.min(1, 1 - v / apron))
}
export function levelAt(p: ParkingSite, u: number, v: number, h: number, entry: number) {
  const first = parkingBase(p, u, v, entry)
  return Math.max(
    0,
    Math.min(p.levels - (isRamp(p, u, v) ? 2 : 1), Math.round((h - first) / p.rise))
  )
}
export function walkParking(
  p: ParkingSite,
  u: number,
  v: number,
  h: number,
  entry: number,
  r = 0.34
) {
  if (Math.abs(u) > p.width / 2 - r || v > p.length - r || v < 0) return
  const floor = levelAt(p, u, v, h, entry)
  if (v < r && (floor !== 0 || !atGate(p, u, r))) return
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
  if (y < h || Math.abs(u) > p.width / 2 - 0.12 || v > p.length - 0.12) return true
  const k = Math.floor((y - h) / p.rise)
  if (v < 0.12 && (k !== 0 || !atGate(p, u))) return true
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
    this.active = parkingSites.filter((p) => ids.has(p.id))
    for (const p of this.active) {
      for (const [map, center, w, end] of [
        [this.grid, 0, p.width / 2, p.length],
        [this.mouths, p.gate, p.span / 2, 1],
      ] as const) {
        const corners = [center - w, center + w].flatMap((u) =>
          [-1, end].map((v) => parkingPoint(p, u, v))
        )
        const X = corners.map(([x]) => Math.floor(x / 40)),
          Z = corners.map(([, z]) => Math.floor(z / 40))
        for (let i = Math.min(...X); i <= Math.max(...X); i++)
          for (let j = Math.min(...Z); j <= Math.max(...Z); j++) {
            const k = i * 8192 + j
            if (!map.has(k)) map.set(k, [])
            map.get(k)!.push(p)
          }
      }
    }
  }
  at(x: number, z: number, mouth = false) {
    const sites = (mouth ? this.mouths : this.grid).get(cell(x, z))
    if (!sites) return
    for (const p of sites) {
      const X = x - p.x,
        Z = z - p.z,
        v = X * p.dx + Z * p.dz
      if (v < -1 || v > (mouth ? 1 : p.length)) continue
      const u = X * p.dz - Z * p.dx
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
    origV < 0
      ? ground(body.x, body.z)
      : (walkParking(p, origU, origV, current, entry, 0) ?? current)
  let u = origU,
    v = origV
  let y = old
  function valid(U: number, V: number) {
    if (V < 0) {
      if (!atGate(p, U, 0.34) || old > entry + 0.48) return false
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
  body.roof = v >= 0 ? parkingKey(p) : ''
  if (!('vy' in body) || body.vy === 0) body.y = y
  return y
}
// A pursuer uses the flank aisle to reach the correct end of the
// next ramp. This depends only on saved actor positions, including
// a player in mid-jump. No per-zombie navigation state is retained.
export function parkingPursuit(p: ParkingSite, m: Body, target: Body, ground: Ground) {
  const inHere = parkingKey(p)
  if (m.roof !== inHere) {
    const [u, v] = parkingLocal(p, m.x, m.z)
    return parkingPoint(p, p.gate, v < 0.15 && atGate(p, u, 0.66) ? 2.1 : -1.76)
  }
  const [u, v] = parkingLocal(p, m.x, m.z),
    entry = gateFloor(p, ground)
  const exiting = target.roof !== inHere
  const [U, V] = exiting ? [p.gate, -1.65] : parkingLocal(p, target.x, target.z)
  const y = exiting ? entry : (target.jumpFloor ?? target.y)
  const here = levelAt(p, u, v, m.y, entry),
    there = levelAt(p, U, V, y, entry)
  const edge = -p.width / 2 + rampWidth,
    center = rampCenter(p),
    lane = edge + 2.1
  const front = 4,
    rear = p.length - 2.5
  function go(x: number, z: number) {
    return parkingPoint(p, x, z)
  }
  function arrive() {
    if (exiting && (v > 2.1 || !atGate(p, u, 0.8))) return go(p.gate, 1.28)
    return go(U, V)
  }
  if (p.levels === 1) return arrive()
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
  if (
    U < edge + 0.58 &&
    ((V < rampStart && v > rampStart - 1) || (V > rampEnd(p) && v < rampEnd(p) + 1))
  )
    return go(lane, V < rampStart ? front : rear)
  return arrive()
}
