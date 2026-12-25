// Joins places into a net of steps that the infected can walk both ways, for
// src/stepNet.ts, and stores the part that hangs together.
import { readFileSync, writeFileSync } from 'node:fs'
import { reaches } from '../src/stepNet.ts'

export function join(nodes, sim, out) {
  // Every step that can be walked both ways, the ten shortest from each place.
  const near = nodes.map((a, i) =>
    nodes
      .map((b, j) => [j, Math.hypot(a.x - b.x, a.z - b.z), Math.abs(a.y - b.y)])
      .filter(([j, l, h]) => j !== i && l < 9.2 && h < 1 + l)
      .sort((p, q) => p[1] - q[1])
  )
  const open = new Set()
  nodes.forEach((a, i) => {
    let n = 0
    for (const [j] of near[i]) {
      if (n >= 10) break
      const k = i < j ? i * 1e5 + j : j * 1e5 + i
      if (open.has(k) || (reaches(a, nodes[j], sim, 0.42) && reaches(nodes[j], a, sim, 0.42))) {
        open.add(k)
        n++
      }
    }
  })
  // The parts that hang together with the rim.
  const links = nodes.map(() => [])
  for (const k of open) {
    links[Math.floor(k / 1e5)].push(k % 1e5)
    links[k % 1e5].push(Math.floor(k / 1e5))
  }
  const part = new Int32Array(nodes.length).fill(-1),
    sizes = []
  nodes.forEach((_, i) => {
    if (part[i] >= 0) return
    const line = [i]
    part[i] = sizes.length
    for (const n of line) for (const m of links[n]) if (part[m] < 0) line.push((part[m] = sizes.length, m))
    sizes.push(line.length)
  })
  const main = sizes.indexOf(Math.max(...sizes))
  const lost = sizes.map((n, k) => [n, nodes[part.indexOf(k)]]).filter(([n], k) => k !== main && n > 1)
  if (process.env.GAPS)
    for (const [k, n] of sizes.entries()) {
      if (k === main || n < 20) continue
      const own = nodes.filter((_, i) => part[i] === k),
        gaps = own.flatMap((a) => nodes.filter((b, j) => part[j] === main && Math.abs(a.y - b.y) < 2.5).map((b) => [Math.hypot(a.x - b.x, a.z - b.z), a, b])).sort((p, q) => p[0] - q[0]),
        show = (q) => `${q.x},${q.z},${q.y}`
      console.log(n, 'nearest:', gaps.slice(0, 200).filter((_, i) => i % 20 === 0).map(([l, a, b]) => `${l.toFixed(1)} ${show(a)} > ${show(b)}`).join(' | '))
    }
  console.log('apart from the rest:', lost.map(([n, q]) => `${n} at ${q.x},${q.z},${q.y}`).join(' | ') || 'none')
  const kept = nodes.map((_, i) => i).filter((i) => part[i] === main),
    place = new Map(kept.map((n, i) => [n, i]))
  const p = [],
    l = [],
    rim = []
  kept.forEach((n, i) => {
    p.push(Math.round(nodes[n].x * 10), Math.round(nodes[n].z * 10), Math.round(nodes[n].y * 10))
    const later = links[n].map((m) => place.get(m) - i).filter((d) => d > 0).sort((a, b) => a - b)
    l.push(later.length, ...later)
    if (nodes[n].rim) rim.push(i)
  })
  writeFileSync(out, JSON.stringify({ p, l, rim }) + '\n')
  console.log(kept.length, 'of', nodes.length, 'places', open.size, 'steps', rim.length, 'at the rim', readFileSync(out).length, 'bytes')
}
