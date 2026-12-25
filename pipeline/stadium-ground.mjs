// The earth under Memorial Stadium. The game's terrain rises evenly through the
// stands from the grass to the streets; this writes what has to be taken from it,
// on the 2.5 m raster of src/creekBeds.ts, so that it stays below the grass, the
// lowest concourse and the ways out. Run after any change to src/stadiumPlan.ts:
//   node --import tsx pipeline/stadium-ground.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { yard } from '../src/stadiumPlan.ts'

const { terrain: t } = JSON.parse(readFileSync(new URL('../public/data/world.json', import.meta.url), 'utf8'))
const land = (x, z) => {
  const u = (x - t.x) / t.step,
    v = (z - t.z) / t.step,
    i = Math.floor(v) * t.cols + Math.floor(u),
    [s, q] = [u % 1, v % 1],
    h = t.heights
  return (h[i] * (1 - s) + h[i + 1] * s) * (1 - q) + (h[i + t.cols] * (1 - s) + h[i + t.cols + 1] * s) * q
}
const [x0, z0, pitch, n, step, under] = [-2000, -1800, 2.5, 4, 0.05, 0.1]
const [X0, X1, Z0, Z1] = yard.box
const posts = new Map(),
  id = (a, b) => b * 4000 + a
for (let b = Math.ceil((Z0 - z0) / pitch); z0 + b * pitch <= Z1; b++)
  for (let a = Math.ceil((X0 - x0) / pitch); x0 + a * pitch <= X1; a++) {
    const [x, z] = [x0 + a * pitch, z0 + b * pitch]
    // The lowest floor within reach of the slopes down from this post.
    let y = land(x, z)
    for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) for (const d of yard.decks(x + i / 2, z + j / 2)) y = Math.min(y, d - under)
    const cut = Math.floor((y - land(x, z)) / step)
    if (cut < 0) posts.set(id(a, b), cut)
  }
// A square is needed if any post on its edges is moved.
const squares = new Set()
for (const k of posts.keys()) {
  const [a, b] = [k % 4000, Math.floor(k / 4000)]
  for (const i of [a, a - 1]) for (const j of [b, b - 1]) squares.add((j >> 2) * 1000 + (i >> 2))
}
const cells = [...squares].sort((p, q) => p - q),
  cuts = cells.flatMap((k) => Array.from({ length: n * n }, (_, i) => posts.get(id((k % 1000) * n + (i % n), Math.floor(k / 1000) * n + (i >> 2))) ?? 0))
writeFileSync(new URL('../src/data/stadium.json', import.meta.url), JSON.stringify({ cells, cuts }) + '\n')
console.log(`${cells.length} squares, ${posts.size} posts, deepest ${(Math.min(...cuts) * step).toFixed(2)} m`)
