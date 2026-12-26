// The ground of Waterloo Park, for src/waterlooPlan.ts.
//
// The game's 10 m terrain is from before the park was built: a plain slope from
// Trinity Street to the creek. This writes what has to be added to it on the
// 2.5 m raster of src/creekBeds.ts: the bowl before the stage, the hill, the
// pond and the banks as the City's contours of March 2021 have them, right up
// to the foot of every wall, and beneath whatever is drawn and walked as a
// level of its own, earth that stays out of sight.
//
// Source: City of Austin, ELEVATION_contours_2021 (public domain), as fetched
// by pipeline/creek_beds.py into raw/real-austin/contours21.
// Run: node --import tsx pipeline/waterloo-ground.mjs, writes
// src/data/waterloo.json. Run it again after a change to the plan's walls.
import { readFileSync, writeFileSync } from 'node:fs'

const out = new URL('../src/data/waterloo.json', import.meta.url)
writeFileSync(out, '{"cells":[],"cuts":[]}\n')
const plan = await import('../src/waterlooPlan.ts')
const { bedCut } = await import('../src/creekBeds.ts')
const { inside, nearest, parkWalls, doors, bands, southBand, rooms, pond, pondLevel, drum, waterlooDeck, skywalk, bridge, onSpan, floor, yard, court, courtFloor, crescent, creekWalk, channel, creekLevel, inChannel, pastSill, rubbleBar, shores, stage, ramps } = plan

// The contours in the game's metres above the lake.
const foot = 1200 / 3937,
  lake = 130.42039489746094
const lines = [1, 2].flatMap((i) => [-1, 0, 1].flatMap((j) => JSON.parse(readFileSync(new URL(`../raw/real-austin/contours21/${i}_${j}.json`, import.meta.url), 'utf8'))))

// A raster of half a metre. What the contours leave open is filled in evenly
// from all sides, but never through a wall.
const [X, Z, W, H, pitch] = [280, -75, 400, 590, 0.5]
const known = new Float64Array(W * H).fill(NaN)
{
  const sum = new Float64Array(W * H),
    n = new Uint16Array(W * H)
  for (const [x, z, y] of lines) {
    const i = Math.floor((x - X) / pitch),
      j = Math.floor((z - Z) / pitch)
    if (i < 0 || j < 0 || i >= W || j >= H) continue
    sum[j * W + i] += y * foot - lake
    n[j * W + i]++
  }
  for (let k = 0; k < n.length; k++) if (n[k]) known[k] = sum[k] / n[k]
}
const at = (i, j) => [X + (i + 0.5) * pitch, Z + (j + 0.5) * pitch]
const walls = [...parkWalls, ...doors].map(({ a, b }) => [a, b]),
  drops = [...walls, ...bands.filter((b) => b !== southBand).map((b) => b.line), ...plan.returns.map(([a, b]) => [a, b])]
const off = (x, z, list) => Math.min(...list.map((l) => nearest(x, z, l).far))
const covered = (x, z) => {
  const y = waterlooDeck(x, z)
  return y !== undefined && ![skywalk, bridge].some((s) => onSpan(s, x, z))
}
const shut = new Uint8Array(W * H)
for (let j = 0; j < H; j++)
  for (let i = 0; i < W; i++) {
    const [x, z] = at(i, j)
    if (!plan.byPark(x, z)) continue
    const d = off(x, z, drops)
    // The lines of a wall's face are drawn up to a metre and a half beside it.
    if (d < 1.6 || covered(x, z)) known[j * W + i] = NaN
    if (d < 0.36) shut[j * W + i] = 1
  }
const land = Float64Array.from(known, (y) => (Number.isNaN(y) ? 19 : y))
for (let pass = 0; pass < 700; pass++)
  for (let j = 0; j < H; j++)
    for (let i = (j + pass) & 1; i < W; i += 2) {
      const k = j * W + i
      if (known[k] === known[k]) continue
      let sum = 0,
        n = 0
      const add = (q) => {
        if (shut[q] !== shut[k]) return
        sum += land[q]
        n++
      }
      if (i > 0) add(k - 1)
      if (i < W - 1) add(k + 1)
      if (j > 0) add(k - W)
      if (j < H - 1) add(k + W)
      if (n) land[k] += (sum / n - land[k]) * 1.92
    }
const seen = (x, z) => land[Math.max(0, Math.min(H - 1, Math.floor((z - Z) / pitch))) * W + Math.max(0, Math.min(W - 1, Math.floor((x - X) / pitch)))]

const world = JSON.parse(readFileSync(new URL('../public/data/world.json', import.meta.url), 'utf8')).terrain
function old(x, z) {
  const u = (x - world.x) / world.step,
    v = (z - world.z) / world.step,
    i = Math.floor(v) * world.cols + Math.floor(u),
    [s, q] = [u % 1, v % 1],
    [h, c] = [world.heights, world.cols]
  return (h[i] * (1 - s) + h[i + 1] * s) * (1 - q) + (h[i + c] * (1 - s) + h[i + c + 1] * s) * q + bedCut(x, z)
}
// Within a wall nothing was filled in.
const free = (x, z) => !shut[Math.floor((z - Z) / pitch) * W + Math.floor((x - X) / pitch)] && !covered(x, z)
/** Straight away from the edge of what is built, on its low side. */
function below(x, z) {
  let best
  for (let r = 0.5; r < 7 && !best; r += 0.5)
    for (let k = 0; k < 24; k++) {
      const [a, b] = [x + r * Math.cos((k * Math.PI) / 12), z + r * Math.sin((k * Math.PI) / 12)]
      if (!free(a, b) || inside(a, b, rooms) || off(a, b, drops) < 0.5) continue
      const y = seen(a, b)
      if (!best || y < best) best = y
    }
  return best
}
/** A post right at a wall takes the ground of its own side, but for the yard and the court, which are level up to their walls. */
function beside(x, z) {
  if (!plan.byPark(x, z) || free(x, z)) return seen(x, z)
  if (covered(x, z)) {
    if (!shut[Math.floor((z - Z) / pitch) * W + Math.floor((x - X) / pitch)]) return seen(x, z)
    // Below the lowest level near it.
    let y = waterlooDeck(x, z)
    for (let k = 0; k < 16; k++) y = Math.min(y, waterlooDeck(x + 2.5 * Math.cos((k * Math.PI) / 8), z + 2.5 * Math.sin((k * Math.PI) / 8)) ?? y)
    return y - 0.4
  }
  if (nearest(x, z, [...yard, yard[0]]).far < 1.2) return 19.4
  if (nearest(x, z, [...courtFloor, courtFloor[0]]).far < 1.2) return court
  for (let r = 0.25; r < 2.5; r += 0.25)
    for (let k = 0; k < 24; k++) {
      const [a, b] = [x + r * Math.cos((k * Math.PI) / 12), z + r * Math.sin((k * Math.PI) / 12)]
      if (free(a, b)) return seen(a, b)
    }
  return seen(x, z)
}
// Waller Creek's banks of earth and stone. Below them its water stands against the walls.
const natural = [31.6, 17].map((from, k) => channel.filter((r) => r[0] <= from).map((r) => [r[k + 1], r[0]]))
/** The bed of the creek, and the first steps out of it: an even slope through the water's edge, wherever the posts of the raster lie. */
function creekBed(x, z, y) {
  if (z > 57 || z < -61.4) return y
  const water = creekLevel(x, z),
    [w, e] = shores(z),
    far = Math.min(...natural.map((line) => nearest(x, z, line).far))
  if (inChannel(x, z)) {
    // Ankle-deep over the concrete floor below the sill and in the riffle, knee-deep elsewhere.
    const deep = pastSill(x, z) > 0 ? 0.17 : z > -2 ? 0.46 : z > -10 ? 0.16 : z > -52 ? 0.42 : 0.2
    y = water - Math.min(deep, 0.3 * far)
  } else if (far < 2.6 && ((x < w && z < natural[0][0][1]) || (x > e && z < natural[1][0][1]))) y = Math.min(y, water + 0.35 * far)
  return inside(x, z, rubbleBar) ? Math.max(y, water + 0.16) : y
}
function level(x, z) {
  let y = beside(x, z)
  if (Math.abs(x - 438) < 14) y = creekBed(x, z, y)
  // The pond can be waded.
  if (z > 57 && inside(x, z, pond)) y = pondLevel - 0.46
  // The yard behind the rooms is one sheet of concrete, whatever the walls and racks on it did to the contours.
  if (inside(x, z, yard)) y = 19 + 0.6 * Math.max(0, Math.min(1, (-24 - z) / 14))
  // The paving before the walls is level: what the contours have there is the wall itself.
  if (inside(x, z, courtFloor) || (z < 4 && nearest(x, z, [...courtFloor, courtFloor[0]]).far < 2.2)) y = court
  if (inside(x, z, crescent)) y = Math.min(y, 19.7)
  // Before both ends of a free walk one steps straight onto it.
  for (const s of [skywalk, bridge])
    for (const [t, u] of [[0, 1], [s.length, -1]]) {
      const [a, b] = s.at(t),
        [c, d] = s.at(t + u),
        along = (x - a) * (c - a) + (z - b) * (d - b)
      if (along > -3 && along < 2.7 && Math.abs((x - a) * (d - b) - (z - b) * (c - a)) < s.w + 1.2) y = Math.max(y, s.height(t) - 0.08)
    }
  const deck = waterlooDeck(x, z)
  if (deck === undefined || !covered(x, z)) {
    // Nothing of the earth shows inside the inlet.
    if (Math.hypot(x - drum.x, z - drum.z) < drum.r) return pondLevel - 0.46
    // Level with the inner side of the ring and of the east bank where the slope starts, not already over it.
    for (const band of [bands[0], bands[2], bands[5]]) {
      const { far, inner, right, past } = nearest(x, z, band.line)
      if (right && !past && far < band.wide + 2.8 && y < inner + 1.7) y = Math.min(y, inner - 0.02)
      if (right && past && band === bands[0] && far < band.wide + 0.5) y = Math.min(y, band.line[0][2])
    }
    // The walk along the creek does not lean with the bank.
    if (!inside(x, z, pond) && nearest(x, z, creekWalk).far < 3.3) return 17.1
    // Behind the path over the pond a bank of grass, not a step of a metre.
    const { far, y: path, right } = nearest(x, z, bands[3].line)
    if (right && far > bands[3].wide && far < bands[3].wide + 4.5) y = Math.max(y, path - 0.1 - 0.33 * (far - bands[3].wide))
    return y
  }
  // Beside an edge the ground of its far side, so that the bank between two
  // posts lies beneath the level and never outside.
  // Not where the ring begins, level with the ground.
  const [bx, bz] = bands[0].line[0]
  if (off(x, z, drops) < 3.7 && Math.hypot(x - bx, z - bz) > 3) y = Math.min(y, (below(x, z) ?? 99) - 0.05)
  if (nearest(x, z, [...rooms, rooms[0]]).far < 3.7 || inside(x, z, rooms)) y = Math.min(y, floor - 0.4)
  for (const [sheet, h] of [[courtFloor, court], [yard, 19]]) if (nearest(x, z, [...sheet, sheet[0]]).far < 3.7) y = Math.min(y, h)
  // And no higher than a lower floor beside it: the stage before the plaza, the
  // stairs below the wall of the south bank but for their head, a wall of the pond under the ring.
  const raised = bands.findIndex((b) => nearest(x, z, b.line).far <= b.wide)
  for (let r = 1; r < 3.7; r += 0.9)
    for (let k = 0; k < 16; k++) {
      const [a, b] = [x + r * Math.cos((k * Math.PI) / 8), z + r * Math.sin((k * Math.PI) / 8)]
      if (inside(a, b, stage) || (raised === 1 && x > ramps[1].p[0][0] && inside(a, b, ramps[1].p)) || (raised === 0 && bands.slice(2).some((q) => nearest(a, b, q.line).far <= q.wide))) y = Math.min(y, (waterlooDeck(a, b) ?? 99) - 0.15)
    }
  return Math.min(y, deck - 0.15)
}
// It runs out on Trinity Street, Red River Street and Twelfth, which stay.
const trinity = [[381, -138], [348, -29], [314, 70], [271, 199]],
  east = [[495, -102], [483, -69], [475, -49], [468, -10], [467, 2], [472, 54], [484, 128], [483, 139], [482, 150], [477, 175]]
const ease = (t) => Math.max(0, Math.min(1, t))
function weight(x, z) {
  const west = nearest(x, z, trinity),
    far = nearest(x, z, east)
  if (west.right || !far.right) return 0
  return Math.min(ease((west.far - 6) / 4), ease((far.far - 6) / 6), x > 424 ? ease((z + 62.5) / 5) : ease((z + 62) / 12), ease((200 - z) / 14))
}

const x0 = -2000,
  z0 = -1800,
  side = 10,
  n = 4,
  step = 0.05
const memo = new Map()
/** At one post of the raster, in steps of five centimetres. The smallest are left out. */
function cut(i, j) {
  const key = j * 1e4 + i
  if (memo.has(key)) return memo.get(key)
  const x = x0 + i * 2.5,
    z = z0 + j * 2.5,
    w = weight(x, z)
  let c = w > 0 ? Math.round(((level(x, z) - old(x, z)) * w) / step) : 0
  if (Math.abs(c) < 2) c = 0
  memo.set(key, c)
  return c
}
// Between a post in the pond and one under its wall the earth would stand out of the
// water before the wall. Those under the walls go down, each no further than it must.
const covers = new Set()
for (let pass = 0; pass < 60; pass++)
  for (let x = 385; x < 450; x += 0.25)
    for (let z = 17; z < 170; z += 0.25) {
      const creek = inChannel(x, z)
      if ((!creek && !inside(x, z, pond)) || waterlooDeck(x, z) !== undefined) continue
      // On the banks of earth it comes out of the water by itself.
      if (creek && natural.some((line) => nearest(x, z, line).far < 1.5)) continue
      const u = (x - x0) / 2.5,
        v = (z - z0) / 2.5,
        [i, j] = [Math.floor(u), Math.floor(v)],
        [s, t] = [u - i, v - j],
        // As walked, and as drawn in two triangles.
        flat = (pass & 1) === 0,
        posts = flat
          ? [[i, j, (1 - s) * (1 - t)], [i + 1, j, s * (1 - t)], [i, j + 1, (1 - s) * t], [i + 1, j + 1, s * t]]
          : [[i, j, Math.max(0, 1 - s - t)], [i + 1, j, s + t < 1 ? s : 1 - t], [i, j + 1, s + t < 1 ? t : 1 - s], [i + 1, j + 1, Math.max(0, s + t - 1)]],
        over = 0.05 - (creek ? creekLevel(x, z) : pondLevel) + posts.reduce((sum, [a, b, part]) => sum + (cut(a, b) * step + old(x0 + a * 2.5, z0 + b * 2.5)) * part, 0)
      if (over <= 0) continue
      const under = posts.filter(([a, b, part]) => part > 0 && covered(x0 + a * 2.5, z0 + b * 2.5)),
        all = under.reduce((sum, [, , part]) => sum + part * part, 0)
      for (const [a, b, part] of under) {
        const least = Math.floor((pondLevel - 0.46 - old(x0 + a * 2.5, z0 + b * 2.5)) / step)
        memo.set(b * 1e4 + a, Math.min(cut(a, b), Math.max(least, Math.floor(cut(a, b) - (over * part) / all / step))))
        covers.add(b * 1e4 + a)
      }
    }
console.log(covers.size, 'posts lowered under the walls of the pond')
const cells = [],
  cuts = []
for (let row = Math.floor((-80 - z0) / side); row <= Math.floor((215 - z0) / side); row++)
  for (let col = Math.floor((270 - x0) / side); col <= Math.floor((500 - x0) / side); col++) {
    let any = false
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) any ||= cut(col * n + i, row * n + j) !== 0
    if (!any) continue
    cells.push(row * 1000 + col)
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) cuts.push(cut(col * n + i, row * n + j))
  }
const text = JSON.stringify({ cells: cells.map((c, i) => c - (cells[i - 1] ?? 0)), cuts }) + '\n'
writeFileSync(out, text)
console.log(cells.length, 'squares', text.length, 'bytes; from', (Math.min(...cuts) * step).toFixed(2), 'to', (Math.max(...cuts) * step).toFixed(2), 'm')
// How the free walks stand over the ground: where one can pass beneath.
for (const s of [skywalk, bridge]) console.log(s.id, Array.from({ length: Math.floor(s.length / 2) + 1 }, (_, i) => `${i * 2}:${(s.height(i * 2) - seen(...s.at(i * 2))).toFixed(1)}`).join(' '))
