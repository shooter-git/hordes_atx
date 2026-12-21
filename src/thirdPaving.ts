import { avenue } from './avenuePlan'
import type { Batch, V } from './mesh'
import plan from './data/thirdPaving.json'
import type { Road } from './world'

type Ground = (x: number, z: number) => number
// Profiles of the four southern refuge islands, excluding the level
// crosswalks, and the seven diagonal bay outlines in City pavement 1329703.
// Divide the long caps into narrow strips which can follow the local grade.
function surface(g: Batch, grade: Ground, ring: number[][], height: number, color: number, wall = false) {
  function pt(u: number, v: number, h: number): V {
    const [x, z] = avenue(u, v)
    return [x, grade(x, z) + h, z]
  }
  const levels = [...new Set(ring.map(([u]) => u))].sort((a, b) => a - b)
  for (let i = 1; i < levels.length; i++) {
    const low = levels[i - 1],
      high = levels[i],
      mid = (low + high) / 2
    const sides = ring
      .flatMap(([u, v], j) => {
        const [x, y] = ring[(j + 1) % ring.length]
        if (u < mid === x < mid) return []
        return [(a: number) => v + ((a - u) * (y - v)) / (x - u)]
      })
      .sort((a, b) => a(mid) - b(mid))
    const n = Math.ceil((high - low) / 1.2)
    for (let j = 0; j < sides.length; j += 2) {
      const a = sides[j],
        b = sides[j + 1]
      for (let k = 0; k < n; k++) {
        const u = low + ((high - low) * k) / n,
          v = low + ((high - low) * (k + 1)) / n
        const p = pt(u, a(u), height),
          q = pt(u, b(u), height),
          r = pt(v, b(v), height),
          s = pt(v, a(v), height)
        const start = g.pos.length / 3
        for (const [x, y, z] of [p, q, r, s]) g.vertex(x, y, z, color, x * 0.92, z * 0.92)
        if (b(u) - a(u) > 1e-5) g.idx.push(start, start + 1, start + 2)
        if (b(v) - a(v) > 1e-5) g.idx.push(start, start + 2, start + 3)
      }
    }
  }
  if (wall)
    for (let i = 0; i < ring.length; i++) {
      const [a, b] = ring[i],
        [c, d] = ring[(i + 1) % ring.length]
      g.quad(pt(a, b, 0.018), pt(c, d, 0.018), pt(c, d, height), pt(a, b, height), 0x9f9785)
    }
}
export function thirdRefuges(r: Road, g: Batch, grade: Ground) {
  if (r.p[0][1] !== 1049.2 || !r.name?.endsWith('3RD ST')) return
  const east = r.name === 'E 3RD ST'
  // The muted red track is visible by the depot on West Third.
  // Follow the southern edge through the gaps behind the refuge noses.
  if (!east) {
    for (let i = 0; i < 66; i++) {
      const u = -157 + i * 1.53
      const v = 1115.7 + 0.0038 * (u + 115)
      surface(
        g,
        grade,
        [
          [u, v - 0.12],
          [u, v - 1.76],
          [u + 1.53, v - 1.754],
          [u + 1.53, v - 0.114],
        ],
        0.089,
        0x955449
      )
    }
  }
  for (const ring of plan.islands)
    if (east === ring[0][0] > -38) surface(g, grade, ring, 0.226, 0xd8d1c0, true)
  for (const ring of plan.paths) if (east === ring[0][0] > -38) surface(g, grade, ring, 0.095, 0xbeb7aa)
}
export function thirdWorks(g: Batch, grade: Ground) {
  // City December bulletin. Work started on the west and moved around
  // the block. Exact paving colours, temporary closure and dates inferred.
  for (const ring of plan.west) surface(g, grade, ring, 0.158, 0xc9c3b6)
  for (const ring of plan.east) surface(g, grade, ring, 0.159, 0x89837a)
  for (let i = 0; i < 17; i++) {
    const v = 1091.5 - 4.6 * i
    const u = -31.98 + Math.max(0, 3 - i) * 0.8
    const [x, z] = avenue(u, v)
    const y = grade(x, z) + 0.075
    g.cyl(0x2d2c27, x, y + 0.043, z, 0.308, 0.097, 0, 0, 8)
    for (let j = 0; j < 5; j++)
      g.cyl(
        j % 2 === 0 ? 0xe5621f : 0xefe7da,
        x,
        y + 0.175 + j * 0.17,
        z,
        0.239 - j * 0.013,
        0.17,
        0,
        0,
        10
      )
    g.box(0x632e1b, x, y + 0.96, z, 0.15, 0.068, 0.05, -0.306)
  }
}
