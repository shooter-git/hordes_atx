// The lawns and the bed at Barton Springs, for src/springsPlan.ts.
//
// The park's posts stand 2.5 m apart and know nothing of a wall between two of
// them: one in a walk pulls the lawn behind it down, and the creek below the
// dam ended in a bank. This writes how far each post has to move so that the
// lawns keep their height right up to every kerb, and the creek its bed. It
// also writes the bed of the pool's shallow end.
//
// Source: USGS lidar of 2017 (public domain), as binned by pipeline/springs_scan.py.
// Run: node --import tsx pipeline/springs-ground.mjs, writes src/data/springs.json.
// Run it again after a change to the plan's floors, and pipeline/springs-routes.mjs after it.
import { readFileSync, writeFileSync } from 'node:fs'

const out = new URL('../src/data/springs.json', import.meta.url)
writeFileSync(out, '{"lawn":[],"bed":[]}\n')
const { unpackZilker } = await import('../src/zilker.ts')
const { creek, frame, inside, shelf, waterline, withCreek } = await import('../src/springsPlan.ts')
const { shapeAt, shallows } = await import('../src/springsGround.ts')
const file = readFileSync(new URL('../public/data/zilker.bin', import.meta.url))
const park = await unpackZilker(file.buffer.slice(file.byteOffset, file.byteOffset + file.length))
const { x: X, z: Z, step, cols, unit } = park.grid

const scan = { x: -3200, z: 1140, cols: 1120, rows: 360, step: 0.5 },
  raw = readFileSync(new URL('../raw/springs/ground.f32', import.meta.url)),
  all = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)),
  size = scan.cols * scan.rows
const ground = all.subarray(0, size),
  water = all.subarray(size)
const middle = (i) => [scan.x + ((i % scan.cols) + 0.5) * scan.step, scan.z + (Math.floor(i / scan.cols) + 0.5) * scan.step]

const ring = withCreek(park.water)
const inLake = (x, z) => inside(x, z, ring)
const off = (x, z, line) =>
  Math.min(
    ...line.slice(1).map(([bx, bz], i) => {
      const [ax, az] = line[i],
        u = bx - ax,
        v = bz - az,
        t = Math.max(0, Math.min(1, ((x - ax) * u + (z - az) * v) / (u * u + v * v)))
      return Math.hypot(ax + u * t - x, az + v * t - z)
    })
  )
// The lawn alone: no floor, no water, and nothing within half a metre of either.
const lawn = Float32Array.from(ground, (y, i) => {
  if (Number.isNaN(y)) return NaN
  const [x, z] = middle(i)
  for (const [a, b] of [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) if (shapeAt(x + a, z + b) || inLake(x + a, z + b)) return NaN
  return y
})
/** The mean of the squares about a place, those nearest first, until there are enough of them. */
function near(list, x, z, reach, enough) {
  const c = Math.floor((x - scan.x) / scan.step),
    r = Math.floor((z - scan.z) / scan.step),
    n = Math.ceil(reach / scan.step),
    found = []
  for (let j = Math.max(0, r - n); j <= Math.min(scan.rows - 1, r + n); j++)
    for (let i = Math.max(0, c - n); i <= Math.min(scan.cols - 1, c + n); i++) {
      const y = list[j * scan.cols + i],
        d = Math.hypot(i - c, j - r) * scan.step
      if (d <= reach && !Number.isNaN(y)) found.push([d, y])
    }
  if (found.length < Math.min(enough, 3)) return
  found.sort((a, b) => a[0] - b[0])
  const best = found.slice(0, enough)
  return best.reduce((s, [, y]) => s + y, 0) / best.length
}

const moved = []
let last = 0
for (let r = Math.floor((1145 - Z) / step); r <= (1310 - Z) / step; r++)
  for (let c = Math.floor((-3190 - X) / step); c <= (-2650 - X) / step; c++) {
    const x = X + c * step,
      z = Z + r * step,
      was = park.post(c, r)
    let y = was
    if (x < -2674 && inLake(x, z)) y = -Math.min(2.2, 0.3 + 0.5 * off(x, z, creek))
    else {
      const beside = shapeAt(x, z) || [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [0.7, -0.7], [-0.7, 0.7], [-0.7, -0.7]].some(([a, b]) => shapeAt(x + a * 2, z + b * 2))
      if (beside) y = near(lawn, x, z, 9, 8) ?? was
      else if (x < -2674 && x > -2824 && z > 1156 && z < 1212 && y < 0.2) y = 0.2
    }
    // No lip stands up between the shelf under the cliff and the water: from its
    // far side on down the rock is no higher than the shelf.
    for (let i = 1; i < shelf.length; i++) {
      const [ax, az, ay] = shelf[i],
        [bx, bz, by] = shelf[i - 1]
      if (x < ax || x > bx) continue
      const t = (x - ax) / (bx - ax),
        beyond = z - (az + (bz - az) * t)
      if (beyond < 1.5 && z > 1240) y = Math.min(y, ay + (by - ay) * t - (beyond < -1 ? 0.25 : 0.1))
    }
    // On the frame's own rim the park's sheet and this one meet.
    if ((x === frame.x || x === frame.X || z === frame.z || z === frame.Z) && !inLake(x, z)) y = shapeAt(x, z) ? y : was
    const d = Math.round(y / unit) - Math.round(was / unit)
    if (!d) continue
    const at = r * cols + c
    moved.push(at - last, d)
    last = at
  }

// The shallow end. A thin stream still ran over it, a quarter of a metre deep
// as it seems, and past the diving board's rock the old bed falls away.
const bed = []
let before = 0
for (let r = 0; r < shallows.rows; r++)
  for (let c = 0; c < shallows.cols; c++) {
    const x = shallows.x + c * shallows.step,
      z = shallows.z + r * shallows.step
    let y = near(ground, x, z, 1.3, 6) ?? Math.max(-3.9, (near(water, x, z, 4, 6) ?? 0.5) - 0.25 - Math.max(0, x + 3005) * 0.11)
    // A post in the walk or the cliff has the bed's height beside it.
    // So has one under the north walk's edge: early in 2025 there was open water all along it.
    if (!shapeAt(x, z) || shapeAt(x, z).floor || (z < 1234 && y > waterline - 0.45)) y = NaN
    bed.push(y)
  }
// Posts under the walls take their nearest neighbour's.
const filled = bed.map((y, i) => {
  if (!Number.isNaN(y)) return Math.min(y, waterline + 0.75)
  let best = 99,
    found = 0
  bed.forEach((k, j) => {
    const d = Math.hypot((i % shallows.cols) - (j % shallows.cols), Math.floor(i / shallows.cols) - Math.floor(j / shallows.cols))
    if (!Number.isNaN(k) && d < best) [best, found] = [d, k]
  })
  return Math.min(found, waterline + 0.75)
})
const rows = filled.map((y) => {
  const v = Math.round(y * 20),
    d = v - before
  before = v
  return d
})
writeFileSync(out, JSON.stringify({ lawn: moved, bed: rows }) + '\n')
console.log(moved.length / 2, 'posts moved,', rows.length, 'of the bed,', JSON.stringify({ lawn: moved, bed: rows }).length, 'bytes')
