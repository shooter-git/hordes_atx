// The bank of the Union Pacific railway on both sides of Lady Bird Lake, and
// the street below its wall. The game's 10 m terrain has smoothed the bank into
// low hills; this writes what is missing on the 2.5 m raster of
// src/creekBeds.ts, from the ground of the 2017 flight, and the earth right
// behind the walls, where the raster has to stay below them. Run after
// pipeline/union_scan.py and after any change to src/unionPlan.ts:
//   node --import tsx pipeline/union-ground.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { inside } from '../src/stadiumKit.ts'
import { depth, holds, lake, road, screen, stair, stairY, strips, terrace, toTrack, treads } from '../src/unionPlan.ts'

const file = new URL('../src/data/unionBank.json', import.meta.url)
writeFileSync(file, '{"cells":[],"cuts":[],"cover":[]}\n')
const { createSim } = await import('../src/sim.ts'),
  { unpackZilker, joinZilker } = await import('../src/zilker.ts'),
  { byLamar } = await import('../src/lamarPlan.ts'),
  raw = readFileSync(new URL('../public/data/zilker.bin', import.meta.url)),
  park = await unpackZilker(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)),
  world = joinZilker(JSON.parse(readFileSync(new URL('../public/data/world.json', import.meta.url), 'utf8')), park),
  { caps } = await import('../src/unionYard.ts'),
  game = await createSim(world, ['p'], 'runner')
// The concrete on the folded wall is no part of the ground.
for (const f of caps) f.p.length = 0

// The flight's ground on half-metre squares.
const [X, Z, W, H, S] = [-1760, 580, 1040, 2320, 0.5],
  scan = readFileSync(new URL('../raw/union/ground.f32', import.meta.url)),
  ground = new Float32Array(scan.buffer.slice(scan.byteOffset, scan.byteOffset + scan.length))
const pieces = strips(),
  // The tops of the folded wall belong to what lies behind it.
  tops = screen.slice(1).map((q, i) => [screen[i].face, q.face, q.rear, screen[i].rear].map(([x, , z]) => [x, z]))
/** The whole plaza over the garage lies behind its wall. */
const plaza = (x, z) => {
  const [r, c] = stair.of(x, z)
  return r > terrace.from && r < terrace.end && c < (r < 0 ? 0 : -terrace.wide) && c > -40
}
const behind = (x, z) => plaza(x, z) || tops.some((p) => inside(x, z, p)) || pieces.some(({ p }) => inside(x, z, p))
const edge = (x, z, [a, , b], [c, , d]) => {
  const [u, w] = [c - a, d - b],
    t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * w) / (u * u + w * w)))
  return Math.hypot(a + u * t - x, b + w * t - z)
}
const toWall = (x, z) => Math.min(...holds.flatMap(({ p }) => p.slice(1).map((q, i) => edge(x, z, p[i], q))))
const kept = new Int8Array(W * H).fill(-1)
/** Which side of the walls a square lies on. Close to a face the flight may have hit either. */
const sideOf = (i, j) => {
  const k = j * W + i,
    [x, z] = [X + (i + 0.5) * S, Z + (j + 0.5) * S]
  if (kept[k] < 0) kept[k] = toWall(x, z) < 0.9 ? 2 : behind(x, z) ? 1 : 0
  return kept[k]
}
/** The level of the ground before the walls, behind them or anywhere: the middle of what was hit nearest. */
function level(x, z, part) {
  const [a, b] = [Math.floor((x - X) / S), Math.floor((z - Z) / S)]
  for (const r of [2, 4, 7, 11, 16, 24, 34]) {
    const hit = []
    for (let j = b - r; j <= b + r; j++)
      for (let i = a - r; i <= a + r; i++) {
        if (i < 0 || j < 0 || i >= W || j >= H || Math.hypot(i - a, j - b) > r) continue
        const y = ground[j * W + i]
        if (Number.isFinite(y) && (part === 'all' || sideOf(i, j) === (part === 'behind' ? 1 : 0))) hit.push(y)
      }
    if (hit.length > 3) return hit.sort((p, q) => p - q)[hit.length >> 1]
  }
}
const ease = (v) => ((v = Math.max(0, Math.min(1, v))), v * v * (3 - 2 * v))
const toBuilding = (x, z) => {
  let d = Infinity
  for (const b of near) {
    if (inside(x, z, b.p)) return 0
    for (let i = 0, j = b.p.length - 1; i < b.p.length; j = i++) d = Math.min(d, edge(x, z, [b.p[j][0], 0, b.p[j][1]], [b.p[i][0], 0, b.p[i][1]]))
  }
  return d
}
const near = world.buildings.filter((b) => b.p.some(([x, z]) => x > -1740 && x < -1200 && z > 600 && z < 1740 && toTrack(x, z).d < 70))

/** Whether a place lies this deep inside a house. */
const into = (x, z, deep) => near.some((b) => inside(x, z, b.p) && b.p.every((p, i) => edge(x, z, [p[0], 0, p[1]], [b.p[(i + 1) % b.p.length][0], 0, b.p[(i + 1) % b.p.length][1]]) > deep))

/** How much of the flight's ground is taken over at a place: all of the bank, and the street below the folded wall. */
function share(x, z) {
  const track = toTrack(x, z).d,
    [s, d] = lake.of(x, z),
    [t, e] = road.of(x, z)
  let k = z < 890 ? ease((33 - track) / 8) : ease((21 - track) / 6)
  // Below the bridges the shore keeps its shape but for the feet of the banks.
  if (s > -8 && s < 380) k = Math.max(s < 100 ? ease((8 - s) / 14) : ease((s - 360) / 16), 0) * ease((22 - Math.abs(d)) / 7)
  if (t > -8 && t < 52) k = Math.max(ease((13 - t) / 3), ease((t - 27) / 3)) * ease((19 - Math.abs(e)) / 6)
  // The street and its walks, up to the houses across it.
  if (z > 742 && z < 902 && x > -1300) k = Math.max(k, Math.min(ease((z - 742) / 14), ease((902 - z) / 10), ease((-1246.5 - x) / 5)))
  // Up on the plaza across the street, to the foot of the houses, and before its wall.
  const [r, c] = stair.of(x, z)
  if (r > terrace.from - 0.1 && r < terrace.end + 1 && c < 6 && (c > -4 || behind(x, z) || !into(x, z, 3))) return ease((c + 26) / 9)
  if (z < 660) k *= ease((x + 1430) / 16)
  return k * ease((toBuilding(x, z) - 1) / 3)
}
const [x0, z0, pitch, n, step] = [-2000, -1800, 2.5, 4, 0.05],
  id = (a, b) => b * 4000 + a,
  posts = new Map(),
  /** The level behind the walls at the posts that had to go down. */
  low = new Set(),
  truth = new Map()
const heightBehind = (x, z, part = 'behind') => {
  // The plaza is level, and below it the flight looked into the garage.
  const [r, c] = stair.of(x, z)
  if (r > terrace.from - 8 && r < terrace.end + 4 && c < 6 && c > -40) return terrace.y
  const real = level(x, z, part),
    { d, y } = toTrack(x, z)
  if (real === undefined) return y
  return real + (y - real) * ease((6 - d) / 2)
}
for (let b = Math.ceil((600 - z0) / pitch); z0 + b * pitch < 1735; b++)
  for (let a = Math.ceil((-1740 - x0) / pitch); x0 + a * pitch < -1226; a++) {
    const [x, z] = [x0 + a * pitch, z0 + b * pitch]
    if (byLamar(x, z)) continue
    const k = share(x, z)
    if (!k) continue
    const had = game.ground(x, z, -3),
      wall = toWall(x, z),
      back = behind(x, z),
      [r, c] = stair.of(x, z),
      steps = treads[treads.length - 1][0],
      /** Below the stair to the plaza the ground lies on with the street, and meets the lowest step. */
      under = r > -3 && r < steps + 3 && c < 2 && c > -terrace.wide - 4 ? Math.min(stairY(r) - 0.05, 7.55 + 0.055 * Math.max(0, r)) : Infinity
    if (game.water(x, z) || (game.bridge(x, z) !== undefined && !back && under === Infinity)) continue
    let to
    if (back || wall > 14) {
      to = heightBehind(x, z, back ? 'behind' : 'all')
      if (wall < 3.6 && back) {
        const foot = level(x, z, 'before'),
          front = Math.min(Math.max(foot, had), foot + 0.75, under)
        // Where the wall is low its slope may show.
        if (to - front > 1.1) {
          low.add(id(a, b))
          to = front
        }
      }
    } else {
      const real = level(x, z, 'before'),
        { d, y } = toTrack(x, z)
      to = z > 742 && z < 900 && x > -1312 ? Math.min(had, real + 0.75) : real
      // Out of reach of the walls the bed is level under the track.
      if (wall > 7) to += (y - to) * ease((6 - d) / 2)
      if (under < Infinity) to = r < steps - 1.5 ? Math.min(to, under) : under
    }
    // Pits at the mouths of drains are left half open.
    if (!low.has(id(a, b)) && wall > 14) to = Math.max(to, had - 2)
    const cut = Math.round(((to - had) * k) / step)
    if (cut) posts.set(id(a, b), cut)
    truth.set(id(a, b), had + (to - had) * k)
  }
const squares = new Set()
for (const k of posts.keys()) {
  const [a, b] = [k % 4000, Math.floor(k / 4000)]
  for (const i of [a, a - 1]) for (const j of [b, b - 1]) squares.add((j >> 2) * 1000 + (i >> 2))
}
const cells = [...squares].sort((p, q) => p - q),
  cuts = cells.flatMap((k) => Array.from({ length: n * n }, (_, i) => posts.get(id((k % 1000) * n + (i % n), Math.floor(k / 1000) * n + (i >> 2))) ?? 0))

// The earth over the posts that went down, in the triangles the terrain is
// drawn with, so that both meet along the edges of the squares.
const clip = (p, q) => {
  const turn = Math.sign(q.reduce((s, [x, z], i) => ((e) => s + x * e[1] - e[0] * z)(q[(i + 1) % q.length]), 0))
  for (let i = 0; i < q.length && p.length; i++) {
    const [a, b] = [q[i], q[(i + 1) % q.length]],
      side = ([x, z]) => turn * ((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0])),
      out = []
    p.forEach((v, j) => {
      const w = p[(j + 1) % p.length],
        [s, t] = [side(v), side(w)]
      if (s >= 0) out.push(v)
      if (s > 0 !== t > 0 && s !== t && s !== 0 && t !== 0) out.push([v[0] + ((w[0] - v[0]) * s) / (s - t), v[1] + ((w[1] - v[1]) * s) / (s - t)])
    })
    p = out
  }
  return p
}
const area = (p) => Math.abs(p.reduce((s, [x, z], i) => ((e) => s + x * e[1] - e[0] * z)(p[(i + 1) % p.length]), 0)) / 2
const over = new Set()
for (const k of low) {
  const [a, b] = [k % 4000, Math.floor(k / 4000)]
  for (const i of [a, a - 1]) for (const j of [b, b - 1]) over.add(id(i, j))
}
const at = (a, b) => {
  const k = id(a, b),
    [x, z] = [x0 + a * pitch, z0 + b * pitch]
  return !low.has(k) && behind(x, z) ? (truth.get(k) ?? game.ground(x, z)) : heightBehind(x, z)
}
const cover = []
for (const k of over) {
  const [a, b] = [k % 4000, Math.floor(k / 4000)]
  for (const t of [[[a, b], [a, b + 1], [a + 1, b]], [[a + 1, b], [a, b + 1], [a + 1, b + 1]]]) {
    const [p, q, r] = t.map(([i, j]) => [x0 + i * pitch, z0 + j * pitch, at(i, j)]),
      det = (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1])
    const y = ([x, z]) => {
      const s = ((x - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (z - p[1])) / det,
        u = ((q[0] - p[0]) * (z - p[1]) - (x - p[0]) * (q[1] - p[1])) / det
      return p[2] + (q[2] - p[2]) * s + (r[2] - p[2]) * u
    }
    for (const { p: strip } of pieces) {
      const c = clip([p, q, r].map((v) => [v[0], v[1]]), strip)
      if (c.length > 2 && area(c) > 0.002) cover.push(c.flatMap((v) => [v[0], y(v), v[1]].map((e) => Math.round(e * 1000) / 1000)))
    }
  }
}
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify([...low].map((k) => [x0 + (k % 4000) * pitch, z0 + Math.floor(k / 4000) * pitch])))
writeFileSync(file, JSON.stringify({ cells, cuts, cover }) + '\n')
console.log(`${cells.length} squares, ${posts.size} posts from ${(Math.min(...cuts) * step).toFixed(2)} to ${(Math.max(...cuts) * step).toFixed(2)} m, ${low.size} lowered behind walls ${depth} m deep, ${cover.length} pieces of earth over them`)
