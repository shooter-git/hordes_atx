import data from './data/eastAvenueLevel.json'

// The 10 m terrain cuts across the banks and terraces beside the freeway.
// Where the 2017 flight disagrees by a quarter metre or more, this layer
// holds the difference on a 2.5 m raster. Walkers and the drawn ground read
// the same values; the edges of the refined cells fall to zero.
export const levels = data as { x: number; z: number; cols: number; rows: number; runs: number[]; data: string }
export const pitch = 2.5
const n = 4
const cells = new Map<number, Int8Array>()
{
  const bytes = Uint8Array.from(atob(levels.data), (c) => c.charCodeAt(0))
  let cell = 0,
    at = 0
  for (let i = 0; i < levels.runs.length; i += 2) {
    cell += levels.runs[i]
    for (let k = 0; k < levels.runs[i + 1]; k++, cell++, at += n * n) cells.set(cell, new Int8Array(bytes.buffer, at, n * n))
  }
}
export const refinedCells = cells.size
const node = (a: number, b: number) => {
  const c = Math.floor(a / n),
    r = Math.floor(b / n)
  if (c < 0 || c >= levels.cols || r < 0) return 0
  return (cells.get(r * levels.cols + c)?.[(b - r * n) * n + a - c * n] ?? 0) * 0.05
}
/** Whether the 10 m terrain cell at this corner is drawn at 2.5 m. */
export const isRefined = (x: number, z: number) => {
  const c = Math.floor((x - levels.x) / 10),
    r = Math.floor((z - levels.z) / 10)
  return c >= 0 && c < levels.cols && r >= 0 && cells.has(r * levels.cols + c)
}
/** Metres to add to the 10 m terrain. */
export function avenueLevel(x: number, z: number) {
  if (x < levels.x || !isRefined(x, z)) return 0
  const u = (x - levels.x) / pitch,
    v = (z - levels.z) / pitch,
    a = Math.floor(u),
    b = Math.floor(v),
    s = u - a,
    t = v - b
  return (node(a, b) * (1 - s) + node(a + 1, b) * s) * (1 - t) + (node(a, b + 1) * (1 - s) + node(a + 1, b + 1) * s) * t
}
/** For coarseIndices: the corner of a block three cells across. */
export function refineAvenue(x: number, z: number) {
  if (x < levels.x - 30 || x > levels.x + levels.cols * 10) return false
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (isRefined(x + i * 10 + 5, z + j * 10 + 5)) return true
  return false
}
type Tile = { x: number; z: number; dx: number; dz: number; position: ArrayLike<number>; fine: ArrayLike<number>; coarse: ArrayLike<number> }
/** Replace each refined 10 m square of a terrain tile with sixteen squares. */
export function avenueTerrain(tile: Tile) {
  const { x, z, dx, dz, position } = tile,
    stride = dx + 1,
    xyz: number[] = [],
    index: number[] = [],
    seen = new Map<number, number>(),
    old = position.length / 3
  const add = (i: number, j: number) => {
    // Shared nodes keep the refined ground smooth across cells.
    const key = j * (dx * n + 1) + i
    let k = seen.get(key)
    if (k !== undefined) return k
    const a = Math.min(dx - 1, Math.floor(i / n)),
      b = Math.min(dz - 1, Math.floor(j / n)),
      s = i / n - a,
      t = j / n - b,
      c = b * stride + a,
      y = (q: number) => position[q * 3 + 1]
    const X = x + i * pitch,
      Z = z + j * pitch
    const h = (y(c) * (1 - s) + y(c + 1) * s) * (1 - t) + (y(c + stride) * (1 - s) + y(c + stride + 1) * s) * t
    k = old + xyz.length / 3
    xyz.push(X, h + avenueLevel(X, Z), Z)
    seen.set(key, k)
    return k
  }
  const cut = new Set<number>()
  for (let b = 0; b < dz; b++)
    for (let a = 0; a < dx; a++) {
      if (!isRefined(x + a * 10 + 5, z + b * 10 + 5)) continue
      cut.add(b * dx + a)
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const p = add(a * n + i, b * n + j),
            q = add(a * n + i + 1, b * n + j),
            r = add(a * n + i, b * n + j + 1),
            s = add(a * n + i + 1, b * n + j + 1)
          index.push(p, r, q, r, s, q)
        }
    }
  if (!cut.size) return
  const keep = (indices: ArrayLike<number>) => {
    const out: number[] = []
    for (let k = 0; k < indices.length; k += 3) {
      const [a, b, c] = [indices[k], indices[k + 1], indices[k + 2]]
      const u = (position[a * 3] + position[b * 3] + position[c * 3]) / 3,
        v = (position[a * 3 + 2] + position[b * 3 + 2] + position[c * 3 + 2]) / 3
      if (!cut.has(Math.floor((v - z) / 10) * dx + Math.floor((u - x) / 10))) out.push(a, b, c)
    }
    return out.concat(index)
  }
  return { xyz, fine: keep(tile.fine), coarse: keep(tile.coarse) }
}
