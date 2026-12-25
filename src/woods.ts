import * as T from 'three'
import data from './data/woods.json'
import type { City } from './city'
import { inLane } from './clearance'
import { isDrive } from './southCongress'
import { grove } from './trees'
import type { Point, World } from './world'

// What pipeline/woods.py found in the 2017 lidar, the City's canopy of 2022
// and the aerial of August 2024: crowns that no list had, light ones for the
// country beyond the map's edge, and listed trees that are no longer there.
export type Crown = [x: number, z: number, height: number, spread: number, wood: 1]

function crowns(flat: number[]): Crown[] {
  const rows: Crown[] = []
  for (let i = 0, block = 0; i < flat.length;) {
    block += flat[i++]
    const x = -3300 + 64 * (block % 100) + 0.125,
      z = -1800 + 64 * Math.floor(block / 100) + 0.125
    for (let left = flat[i++]; left > 0; left--, i += 4)
      rows.push([x + flat[i] / 4, z + flat[i + 1] / 4, flat[i + 2] / 4, flat[i + 3] / 10, 1])
  }
  return rows
}
/** Crowns inside the map's edge and a few steps past it. */
export const standing = crowns(data.near)
/** The country round the city, where nobody walks. */
export const country = crowns(data.far)

const cut = new Map<number, Point[]>()
const square = (x: number, z: number) => Math.floor(x / 4) * 4096 + Math.floor(z / 4)
for (let i = 0; i < data.gone.length; i += 2) {
  const p: Point = [data.gone[i] / 10, data.gone[i + 1] / 10],
    k = square(...p)
  cut.set(k, [...(cut.get(k) ?? []), p])
}
/** Whether a listed tree has gone since it was listed. */
export function felled(x: number, z: number) {
  for (const a of [-0.1, 0.1])
    for (const b of [-0.1, 0.1])
      if (
        cut.get(square(x + a, z + b))?.some((p) => Math.abs(p[0] - x) < 0.11 && Math.abs(p[1] - z) < 0.11)
      )
        return true
  return false
}

/** The found crowns whose trunks have room among what the game has there. */
export function* rooting(
  world: World,
  city: City,
  taken: Iterable<ArrayLike<number>>
): Generator<void, Crown[]> {
  const near = new Map<number, ArrayLike<number>[]>()
  const mark = (p: ArrayLike<number>) => {
    const k = square(p[0], p[1])
    if (!near.has(k)) near.set(k, [])
    near.get(k)!.push(p)
  }
  for (const p of taken) mark(p)
  const crowded = (x: number, z: number) => {
    for (const a of [-4, 0, 4])
      for (const b of [-4, 0, 4])
        if (near.get(square(x + a, z + b))?.some((p) => (p[0] - x) ** 2 + (p[1] - z) ** 2 < 5))
          return true
    return false
  }
  const kept: Crown[] = []
  for (const [i, t] of standing.entries()) {
    if (i % 400 === 399) yield
    const [x, z] = t
    if (
      crowded(x, z) ||
      city.blocked(x, z, 0.6) ||
      city.water(x, z) ||
      isDrive(x, z, 0.6) ||
      inLane(world, x, z)
    )
      continue
    if (city.access.some((a) => (a.door.x - x) ** 2 + (a.door.z - z) ** 2 < 12)) continue
    mark(t)
    kept.push(t)
  }
  return kept
}

const size = 320
type Block = { x: number; z: number; rows: Crown[]; made?: T.Group }
/**
 * Woods and gardens beyond the map's edge, a crown of three leaf sprays each.
 * One draw a block; the trunks of the nearest are a second.
 */
export class Country {
  readonly group = new T.Group()
  private blocks: Block[]
  constructor(private ground: (x: number, z: number) => number) {
    this.group.name = 'Country round the city'
    const blocks = new Map<number, Block>()
    for (const t of country) {
      const i = Math.floor(t[0] / size),
        j = Math.floor(t[1] / size),
        k = i * 4096 + j
      let b = blocks.get(k)
      if (!b) blocks.set(k, (b = { x: (i + 0.5) * size, z: (j + 0.5) * size, rows: [] }))
      b.rows.push(t)
    }
    this.blocks = [...blocks.values()]
  }
  update(x: number, z: number, quality: number, far: number, all = false) {
    const reach = Math.min(far, [900, 1500, 2600, 3400][quality])
    let left = all ? Infinity : 1
    for (const b of this.blocks) {
      const away = Math.hypot(b.x - x, b.z - z) - size * 0.6,
        show = away < reach
      if (show && !b.made && left > 0) {
        b.made = grove(b.rows, this.ground, true)
        for (const m of b.made.children) m.receiveShadow = false
        this.group.add(b.made)
        left--
      }
      if (!b.made) continue
      b.made.visible = show
      b.made.children[0].visible = away < 320
    }
  }
}
