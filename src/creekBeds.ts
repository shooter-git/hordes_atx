import data from './data/creekBeds.json'
import { sports } from './sportsPlan'
import { bed, stream as moved } from './confluencePlan'
import { ground as terrace } from './lbjPlan'
import stadium from './data/stadium.json'
import union from './data/unionBank.json'

// The creeks lie in beds two to five metres below the 10 m terrain, which
// smooths them into shallow dips. This layer holds what is missing on a 2.5 m
// raster, from the 2017 flight and the City's contours of 2021, and the course
// and level of the water: see pipeline/creek_beds.py and docs/creek-beds.md.
// Walkers, cars and the drawn ground read the same values, and the edges of
// the squares fall to zero.
const { cells, cuts, water } = data as { cells: number[]; cuts: number[]; water: number[][] }
export const pitch = 2.5
const x0 = -2000,
  z0 = -1800,
  side = 10,
  n = 4,
  step = 0.05
const squares = new Map<number, number>()
cells.reduce((k, d, i) => {
  squares.set(k + d, i * n * n)
  return k + d
}, 0)
// The skate park on Shoal Creek has its bowl and its upper deck the same way,
// the Confluence its banks, the LBJ Library the lawn below its terrace, and the
// stadium's stands the earth beneath them (pipeline/stadium-ground.mjs). The
// railway's bank rises the same way (pipeline/union-ground.mjs).
let gone = 0
const layers = [sports.bed, { cells: bed.cells.map((d) => (gone += d)), cuts: bed.cuts }, terrace, stadium, union]
let count = cuts.length
for (const { cells } of layers)
  for (const k of cells)
    if (!squares.has(k)) {
      squares.set(k, count)
      count += n * n
    }
const cut = new Int16Array(count)
cut.set(cuts)
for (const { cells, cuts } of layers)
  cells.forEach((k, i) => {
    for (let j = 0; j < n * n; j++) cut[squares.get(k)! + j] += cuts[i * n * n + j]
  })
const post = (a: number, b: number) => {
  const at = squares.get((b >> 2) * 1000 + (a >> 2))
  return at === undefined ? 0 : cut[at + (b & 3) * n + (a & 3)] * step
}
/** Whether the 10 m square of the terrain here is drawn at 2.5 m. */
export const inBed = (x: number, z: number) =>
  squares.has(Math.floor((z - z0) / side) * 1000 + Math.floor((x - x0) / side))
/** Metres to add to the ground. */
export function bedCut(x: number, z: number) {
  if (!inBed(x, z)) return 0
  const u = (x - x0) / pitch,
    v = (z - z0) / pitch,
    a = Math.floor(u),
    b = Math.floor(v),
    s = u - a,
    t = v - b
  return (
    (post(a, b) * (1 - s) + post(a + 1, b) * s) * (1 - t) +
    (post(a, b + 1) * (1 - s) + post(a + 1, b + 1) * s) * t
  )
}
/** For coarseIndices: the corner of a block three squares across. */
export function refineBed(x: number, z: number) {
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) if (inBed(x + i * side + 5, z + j * side + 5)) return true
  return false
}

type Tile = {
  x: number
  z: number
  dx: number
  dz: number
  position: Float32Array
  fine: ArrayLike<number>
  coarse: ArrayLike<number>
  other: (x: number, z: number) => boolean
}
/**
 * Dig the beds out of a tile of the drawn terrain. Squares of two triangles
 * are drawn anew, at 2.5 m nearby and 5 m far off. Where a bridge has its own
 * finer patch, the vertices of that go down. `other` has the squares that a
 * finer sheet draws itself.
 */
export function bedTerrain({ x, z, dx, dz, position, fine, coarse, other }: Tile) {
  // Triangles to each square that is dug, -1 for the others.
  const count = new Int32Array(dx * dz).fill(-1)
  let any = false
  for (let j = 0; j < dz; j++)
    for (let i = 0; i < dx; i++)
      if (inBed(x + i * side + 5, z + j * side + 5)) {
        any = true
        if (!other(x + i * side + 5, z + j * side + 5)) count[j * dx + i] = 0
      }
  if (!any) return
  const squareOf = (index: ArrayLike<number>, k: number) => {
    const [a, b, c] = [index[k] * 3, index[k + 1] * 3, index[k + 2] * 3],
      i = Math.floor(((position[a] + position[b] + position[c]) / 3 - x) / side),
      j = Math.floor(((position[a + 2] + position[b + 2] + position[c + 2]) / 3 - z) / side)
    return j * dx + i
  }
  for (let k = 0; k < fine.length; k += 3) if (count[squareOf(fine, k)] >= 0) count[squareOf(fine, k)]++
  const xyz: number[] = [],
    old = position.length / 3,
    wide = dx * n + 1,
    seen = new Int32Array(wide * (dz * n + 1)).fill(-1)
  const height = (a: number, b: number) => {
    const i = Math.min(dx - 1, a >> 2),
      j = Math.min(dz - 1, b >> 2),
      s = a / n - i,
      t = b / n - j,
      k = j * (dx + 1) + i,
      y = (v: number) => position[v * 3 + 1]
    return (
      (y(k) * (1 - s) + y(k + 1) * s) * (1 - t) +
      (y(k + dx + 1) * (1 - s) + y(k + dx + 2) * s) * t +
      post(a + ((x - x0) / side) * n, b + ((z - z0) / side) * n)
    )
  }
  const vertex = (a: number, b: number) => {
    let v = seen[b * wide + a]
    if (v < 0) {
      v = seen[b * wide + a] = old + xyz.length / 3
      // The neighbouring tile may be drawn at 5 m: keep the posts between on its line.
      const along =
        (a === 0 || a === dx * n) && b % 2 ? [0, 1] : (b === 0 || b === dz * n) && a % 2 ? [1, 0] : null
      const y = along
        ? (height(a - along[0], b - along[1]) + height(a + along[0], b + along[1])) / 2
        : height(a, b)
      xyz.push(x + a * pitch, y, z + b * pitch)
    }
    return v
  }
  const dig = (index: ArrayLike<number>, by: number) => {
    const out: number[] = []
    for (let k = 0; k < index.length; k += 3)
      if (count[squareOf(index, k)] !== 2) out.push(index[k], index[k + 1], index[k + 2])
    for (let j = 0; j < dz; j++)
      for (let i = 0; i < dx; i++) {
        if (count[j * dx + i] !== 2) continue
        for (let b = j * n; b < (j + 1) * n; b += by)
          for (let a = i * n; a < (i + 1) * n; a += by) {
            const [p, q, r, s] = [
              vertex(a, b),
              vertex(a, b + by),
              vertex(a + by, b),
              vertex(a + by, b + by),
            ]
            out.push(p, q, r, r, q, s)
          }
      }
    return out
  }
  const result = { xyz, fine: dig(fine, 1), coarse: dig(coarse, 2) }
  // The tile's own posts go on serving the squares beside these, where nothing is dug.
  for (let k = 0; k < position.length; k += 3) position[k + 1] += bedCut(position[k], position[k + 2])
  return result
}

// Water: courses of stations downstream, 5 m apart.
export type Station = {
  x: number
  z: number
  y: number
  left: number
  right: number
  u: number
  v: number
}
export const courses: Station[][] = water.map((row, n) => {
  const list: Station[] = []
  for (let k = 0; k < row.length; k += 5)
    list.push({
      x: row[k],
      z: row[k + 1],
      y: row[k + 2],
      left: row[k + 3],
      right: row[k + 4],
      u: 0,
      v: 0,
    })
  // The Confluence laid Waller Creek a few metres to the west.
  for (const [c, i, x, z, half] of moved) if (c === n) Object.assign(list[i], { x, z, left: half, right: half })
  list.forEach((p, i) => {
    const a = list[Math.max(0, i - 1)],
      b = list[Math.min(list.length - 1, i + 1)],
      l = Math.hypot(b.x - a.x, b.z - a.z) || 1
    p.u = (b.x - a.x) / l
    p.v = (b.z - a.z) / l
  })
  return list
})
const near = new Map<number, Station[]>()
const key = (x: number, z: number) => Math.floor(x / 16) * 4096 + Math.floor(z / 16)
for (const c of courses)
  for (const p of c)
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const k = key(p.x + i * 16, p.z + j * 16)
        near.set(k, [...(near.get(k) ?? []), p])
      }
/** The level of a creek's water here, if this is in it. */
export function stream(x: number, z: number, beyond = 0) {
  let best: Station | undefined,
    least = 5
  for (const p of near.get(key(x, z)) ?? []) {
    const along = Math.abs((x - p.x) * p.u + (z - p.z) * p.v)
    if (along < least) {
      const d = (z - p.z) * p.u - (x - p.x) * p.v
      if (d < -p.left - beyond || d > p.right + beyond) continue
      least = along
      best = p
    }
  }
  return best?.y
}
