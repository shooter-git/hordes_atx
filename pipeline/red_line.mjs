// Moves what stands in the way of the Red Line on Fourth Street in
// public/data/world.json: the street east of Red River is one narrow lane
// north of the tracks, Neches ends at the plaza, and the cycle path runs
// between the station and the dig. Lines after the City's aerial of early 2025
// and OpenStreetMap: docs/downtown-station.md. Run again it changes nothing.
//   node --import tsx pipeline/red_line.mjs
import { readFileSync, writeFileSync } from 'node:fs'
const { at, inSite } = await import('../src/worksPlan.ts')
const file = new URL('../public/data/world.json', import.meta.url),
  text = readFileSync(file, 'utf8'),
  world = JSON.parse(text)
const round = (u, v) => at(u, v).map((k) => Math.round(k * 10) / 10),
  near = ([x, z], [u, v]) => Math.hypot(...inSite(x, z).map((k, i) => k - [u, v][i])) < 0.4
/** Corners that several streets share: they move together. */
const moves = [
  [[114.4, -153.1], [114.4, -158.6]],
  [[219.4, -155.7], [219.4, -158.8]],
  [[254.5, -153.6], [254.5, -158.9]],
  [[329.6, -152.6], [329.6, -158.9]],
  [[2.7, -154], [2.9, -166]],
]
let n = 0
for (const r of world.roads) {
  if (r.foot) continue
  r.p = r.p.map((p) => {
    const m = moves.find(([from]) => near(p, from))
    if (!m) return p
    n++
    return round(...m[1])
  })
  if (r.name === 'E 4TH ST' && r.w === 11 && r.p.every((p) => inSite(...p)[0] > 110)) {
    // The signals of both corners belong to streets of six metres and more.
    r.w = 6
    n++
  }
}
const path = world.roads.find((r) => r.foot && r.name === 'LAB' && near(r.p[0], [-113.9, -146.2]) && r.p.some((p) => near(p, [21.3, -147.8])))
if (path) {
  path.p = [path.p[0], ...[[-98, -143.6], [-92, -141.9], [100.4, -141.7]].map((p) => round(...p)), ...path.p.slice(-2)]
  n++
}
// The street trees before the garage stand behind the kerb.
world.trees = world.trees.map((t) => {
  const [u, v] = inSite(t[0], t[1])
  if (u < 125 || u > 200 || v < -161 || v > -157.5) return t
  n++
  return [...round(u, -162.6), ...t.slice(2)]
})
if (n) writeFileSync(file, JSON.stringify(world) + (text.endsWith('\n') ? '\n' : ''))
console.log(n, 'changes')
