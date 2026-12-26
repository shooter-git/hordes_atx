import data from './data/springs.json'
import { floors, frame, inside, pool, swimLevel, waterline, type Floor } from './springsPlan'
import type { Point } from './world'

// The ground at Barton Springs: which floor a place is on, the pool's bed, and
// what the park's own survey, whose posts stand 2.5 m apart, has to give way by
// beside a wall. pipeline/springs-ground.mjs writes the numbers.

/** Told apart from the shape: `mask` holds no more than a few outlines for each 2.5 m square. */
type Shape = { p: Point[]; floor?: Floor; x: number; z: number; X: number; Z: number }
const shape = (p: Point[], floor?: Floor): Shape => {
  const xs = p.map((q) => q[0]),
    zs = p.map((q) => q[1])
  return { p, floor, x: Math.min(...xs), z: Math.min(...zs), X: Math.max(...xs), Z: Math.max(...zs) }
}
export const shapes = [...floors.map((f) => shape(f.p, f)), shape(pool)]
const step = 2.5,
  cols = (frame.X - frame.x) / step,
  rows = (frame.Z - frame.z) / step
const mask: (Shape[] | undefined)[] = Array.from({ length: cols * rows })
for (const s of shapes)
  for (let r = Math.max(0, Math.floor((s.z - frame.z) / step)); r <= Math.min(rows - 1, Math.floor((s.Z - frame.z) / step)); r++)
    for (let c = Math.max(0, Math.floor((s.x - frame.x) / step)); c <= Math.min(cols - 1, Math.floor((s.X - frame.x) / step)); c++)
      (mask[r * cols + c] ??= []).push(s)

/** The made floor, or the pool, that a place is on. */
export function shapeAt(x: number, z: number) {
  if (x < frame.x || z < frame.z || x >= frame.X || z >= frame.Z) return
  const list = mask[Math.floor((z - frame.z) / step) * cols + Math.floor((x - frame.x) / step)]
  if (list) for (const s of list) if (x >= s.x && x <= s.X && z >= s.z && z <= s.Z && inside(x, z, s.p)) return s
}

/** The west end's bed, dry in the survey: posts 2.5 m apart, in twentieths of a metre. */
export const shallows = { x: -3112.5, z: 1210, cols: 59, rows: 18, step }
let height = 0
const bed = (data.bed as number[]).map((d) => (height += d))
const deepest = -3.9
/** The pool's bed: as surveyed where the water had been let down, and elsewhere a trench as deep as is told. */
export function poolBed(x: number, z: number) {
  const u = (x - shallows.x) / step,
    v = (z - shallows.z) / step
  if (bed.length && u > 0 && v > 0 && u < shallows.cols - 1.001 && v < shallows.rows - 1.001) {
    const i = Math.floor(v) * shallows.cols + Math.floor(u),
      s = u % 1,
      t = v % 1
    return ((bed[i] * (1 - s) + bed[i + 1] * s) * (1 - t) + (bed[i + shallows.cols] * (1 - s) + bed[i + shallows.cols + 1] * s) * t) / 20
  }
  return deepest
}
/** Whether a place is in the pool, and where one floats there rather than wades. */
export const inPool = (x: number, z: number) => {
  const s = shapeAt(x, z)
  return !!s && (!s.floor || s.floor.id.startsWith('steps'))
}
export const afloat = (x: number, z: number) => inPool(x, z) && springsGround(x, z)! <= swimLevel + 0.02
/** What one stands on there, or floats at, or nothing where the lawns go on. */
export function springsGround(x: number, z: number) {
  const s = shapeAt(x, z)
  if (!s) return
  if (!s.floor) return Math.max(swimLevel, poolBed(x, z))
  const y = s.floor.y(x, z)
  return s.floor.id.startsWith('steps') ? Math.max(swimLevel, y) : y
}
/** What the park's posts, by their number in its list, are higher by: pairs of how many to skip and by how much, in its own units. */
export function mendLawns(heights: Int16Array) {
  const list = data.lawn as number[]
  for (let i = 0, k = 0; i < list.length; i += 2) heights[(k += list[i])] += list[i + 1]
}

/** The height of the lawns, told by the park once it is unpacked. */
let land: (x: number, z: number) => number = () => 0
export const landAt = (of: typeof land) => (land = of)
export const landHere = (x: number, z: number) => land(x, z)
/** As high as one can climb without stairs, out of the water too. */
export const reach = 0.85
/** A wall too high to step up on from where one stands or swims. Down one may always go. */
export function tooHigh(x: number, z: number, y: number) {
  if (x < frame.x || z < frame.z || x >= frame.X || z >= frame.Z) return false
  // Out of the creek, anywhere but up a dam.
  if (y < 0.1 && !shapeAt(x, z)) return false
  // One who swims or wades has the water's surface to lift from.
  const from = y < 0 ? 0 : y >= swimLevel - 0.05 && y < waterline ? waterline : y
  const up = land(x, z) - from
  if (up > reach) return true
  // The cliff is no slope to walk up, though the ground's posts make one of it.
  if (x > -2968 || z < 1238 || up < 0.02 || shapeAt(x, z)) return false
  return Math.hypot(land(x + 0.4, z) - land(x - 0.4, z), land(x, z + 0.4) - land(x, z - 0.4)) > steep * 0.8
}
const steep = 1.3
