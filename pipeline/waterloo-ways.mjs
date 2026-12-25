// Picks the places by which the infected walk through Waterloo Park: corners a
// step off every wall, thinned out as long as nobody's way grows much longer.
//   node --import tsx pipeline/waterloo-ways.mjs
// Prints the list for `stops` in src/waterlooWay.ts.
import { layersAt, link, open, ports } from '../src/waterlooWay.ts'
import { bands, bridge, drum, floor, gate, islands, kiosk, parked, parkWalls, piers, restroom, roomWalls, rooms, service, skywalk, southBand, spits, waterlooDeck, waterlooPlates, inletId, inside } from '../src/waterlooPlan.ts'

const half = 0.225,
  room = 0.62 + half
// Corners of the walls on each layer.
const corners = [
  [...parkWalls, gate, ...piers].flatMap((w) => [w.a, w.b]).concat(...bands.filter((b) => b !== southBand).map((b) => b.line), islands.flatMap(([p]) => p), spits.flat(), kiosk, parked.flatMap(({ p }) => p), service[0], restroom),
  [...parkWalls, ...roomWalls].flatMap((w) => [w.a, w.b]).filter(([x, z]) => x > 352 && x < 380 && z < 12 && z > -20),
]
corners[0].push(...Array.from({ length: 16 }, (_, i) => [drum.x + drum.r * Math.cos((i * Math.PI) / 8), drum.z + drum.r * Math.sin((i * Math.PI) / 8)]))
for (const s of [skywalk, bridge]) for (const t of [0, ...s.row.open, s.length]) for (const d of [-s.w, s.w]) corners[0].push(s.at(t, d))
const plates = waterlooPlates({ id: inletId }).filter((p) => p[1] === null)
const inWall = (x, z) => inside(x, z, restroom) || plates.some(([p]) => inside(x, z, p))
const nodes = []
for (const layer of [0, 1])
  for (const [x, z] of corners[layer])
    for (const r of [1.2, 2.2])
      for (let k = 0; k < 8; k++) {
        const p = [+(x + r * Math.cos((k * Math.PI) / 4 + 0.2)).toFixed(1), +(z + r * Math.sin((k * Math.PI) / 4 + 0.2)).toFixed(1)]
        const y = layer ? floor : (waterlooDeck(p[0], p[1], -50) ?? 19)
        if (inWall(...p) || !layersAt({ x: p[0], y, z: p[1] }).includes(layer) || (layer && !inside(...p, rooms))) continue
        if (!open(layer, p, [p[0] + 0.01, p[1]], room)) continue
        if (ports.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1)) continue
        if (nodes.every((q) => q[0] !== layer || Math.hypot(q[1] - p[0], q[2] - p[1]) > 0.7)) nodes.push([layer, ...p])
      }
const fixed = []
for (const p of ports) for (const k of [0, 1]) fixed.push([k, +p[0].toFixed(2), +p[1].toFixed(2)])
;[[2, skywalk], [3, bridge]].forEach(([k, s]) => {
  const m = Math.ceil(s.length / 6)
  for (let i = 0; i <= m; i++) {
    const t = Math.max(0.5, Math.min(s.length - 0.5, (s.length * i) / m)),
      p = s.at(t).map((v) => +v.toFixed(2))
    if (k === 2 || i === 0 || i === m) fixed.push([k, ...p])
    if (i === 0 || i === m) fixed.push([0, ...p])
  }
})
let all = [...fixed, ...nodes]
console.error(fixed.length, 'fixed and', nodes.length, 'corners')

// Somebody in every corner of the park, who must see a stop, and a few whose ways are measured.
const people = []
for (let x = 306; x < 460; x += 3.1)
  for (let z = -56; z < 200; z += 3.1) {
    if (inWall(x, z)) continue
    const deck = waterlooDeck(x, z, -50)
    if (open(0, [x, z], [x + 0.01, z], 0.45) && layersAt({ x, y: deck ?? 19, z }).includes(0)) people.push([0, x, z])
    if (inside(x, z, rooms) && open(1, [x, z], [x + 0.01, z], 0.45)) people.push([1, x, z])
  }
console.error(people.length, 'people')
const links = (list) => {
  const n = list.length,
    w = new Float64Array(n * n)
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) w[i * n + j] = w[j * n + i] = link(list[i], list[j])
  return w
}
const direct = links(all),
  N = all.length
const few = people.filter((_, i) => i % 37 === 0)
const see = (list) => list.map(([k, x, z]) => all.map(([m, u, v]) => (k === m && open(k, [x, z], [u, v], 0.34 + half) ? Math.hypot(x - u, z - v) : Infinity)))
const seenAll = see(people),
  seenFew = see(few)
const lost = people.filter((_, i) => seenAll[i].every((l) => l === Infinity))
console.error(lost.length, 'see nothing', lost.slice(0, 12).map((p) => p.map((v) => +v.toFixed(1)).join()).join(' '))
const solve = (keep) => {
  const n = keep.length,
    w = new Float64Array(n * n)
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) w[i * n + j] = direct[keep[i] * N + keep[j]]
  for (let k = 0; k < n; k++)
    for (let i = 0; i < n; i++) {
      const l = w[i * n + k]
      if (l < Infinity) for (let j = 0; j < n; j++) if (l + w[k * n + j] < w[i * n + j]) w[i * n + j] = l + w[k * n + j]
    }
  // From everybody of the few to every stop, then to every other of the few.
  const out = []
  for (let a = 0; a < few.length; a++) {
    const d = new Float64Array(n).fill(Infinity)
    for (let i = 0; i < n; i++) if (seenFew[a][keep[i]] < Infinity) for (let j = 0; j < n; j++) d[j] = Math.min(d[j], seenFew[a][keep[i]] + w[i * n + j])
    for (let b = 0; b < a; b++) {
      let best = few[a][0] === few[b][0] && open(few[a][0], few[a].slice(1), few[b].slice(1), 0.62, -1, true) ? Math.hypot(few[a][1] - few[b][1], few[a][2] - few[b][2]) : Infinity
      for (let j = 0; j < n; j++) best = Math.min(best, d[j] + seenFew[b][keep[j]])
      out.push(best)
    }
  }
  return out
}
let keep = all.map((_, i) => i)
const base = solve(keep)
const islandsOf = base.filter((d) => d === Infinity).length
console.error('pairs', base.length, 'cut off', islandsOf)
if (islandsOf) {
  const w = links(all)
  const group = Array(N).fill(-1)
  let g = 0
  for (let i = 0; i < N; i++) {
    if (group[i] >= 0) continue
    const q = [i]
    group[i] = g
    while (q.length) { const a = q.pop(); for (let b = 0; b < N; b++) if (group[b] < 0 && w[a * N + b] < Infinity) { group[b] = g; q.push(b) } }
    g++
  }
  for (let k = 0; k < g; k++) console.error('group', k, group.filter((v) => v === k).length, all.filter((_, i) => group[i] === k).slice(0, 4).map(String).join(' | '))
}
// First only those that somebody's shortest way touches, and enough others that
// everybody sees one.
{
  const w = direct.slice(),
    via = new Int32Array(N * N).fill(-1)
  for (let k = 0; k < N; k++)
    for (let i = 0; i < N; i++) {
      const l = w[i * N + k]
      if (l < Infinity) for (let j = 0; j < N; j++) if (l + w[k * N + j] < w[i * N + j] - 1e-9) { w[i * N + j] = l + w[k * N + j]; via[i * N + j] = k }
    }
  const used = new Set(fixed.map((_, i) => i))
  const walk = (i, j) => { const k = via[i * N + j]; if (k < 0) return; used.add(k); walk(i, k); walk(k, j) }
  for (let a = 0; a < few.length; a++)
    for (let b = 0; b < a; b++) {
      let best = [Infinity, 0, 0]
      for (let i = 0; i < N; i++) if (seenFew[a][i] < Infinity) for (let j = 0; j < N; j++) { const l = seenFew[a][i] + w[i * N + j] + seenFew[b][j]; if (l < best[0]) best = [l, i, j] }
      if (best[0] < Infinity) { used.add(best[1]); used.add(best[2]); walk(best[1], best[2]) }
    }
  let blind = people.map((_, p) => p).filter((p) => seenAll[p].some((l) => l < Infinity) && ![...used].some((i) => seenAll[p][i] < Infinity))
  while (blind.length) {
    let top = [0, -1]
    for (let i = 0; i < N; i++) { const c = blind.filter((p) => seenAll[p][i] < Infinity).length; if (c > top[0]) top = [c, i] }
    used.add(top[1])
    blind = blind.filter((p) => seenAll[p][top[1]] === Infinity)
  }
  keep = [...used].sort((a, b) => a - b)
  console.error('used', keep.length)
}
// Leave out one after the other, those that serve least first.
for (const slack of [1.04, 1.1])
  for (let i = N - 1; i >= fixed.length; i--) {
    if (!keep.includes(i)) continue
    const next = keep.filter((k) => k !== i)
    if (people.some((_, p) => seenAll[p][i] < Infinity && next.every((k) => seenAll[p][k] === Infinity))) continue
    const d = solve(next)
    if (d.every((l, k) => l <= base[k] * slack + 0.6)) keep = next
  }
console.error(keep.length, 'kept')
console.log(keep.map((i) => `[${all[i].join(', ')}]`).join(', '))
