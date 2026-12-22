import type { Batch, V } from './mesh'
import type { Ground } from './lavacaDetails'
import { siteFrame } from './siteFrame'
import { policeAngle, policePoint } from './policeHqPlan'

// The yard, the front lot and the garage lot, drawn in the asphalt the
// streets use so that they share its cracks and aggregate. Repairs, sealed
// joints and oil are inferred; no photograph shows this paving closely.
const tarmac = 0xd0d1d3,
  fresh = 0x8f9092,
  worn = 0xe6e4de
type Sheet = [number, number, number, number]
const sheets: Sheet[] = [
  [-3.8, 46.5, 12, 81.8],
  [12, 57.2, 23.4, 81.8],
  [-3.8, 40, 3.6, 46.5],
  [-73, 65.6, -46.2, 82.4],
]
// Utility cuts and patched holes, as rectangles in the same frame.
const repairs: [...Sheet, number][] = [
  [5.2, 46.5, 6.6, 81.8, fresh],
  [-1.2, 63.5, 2.6, 67, fresh],
  [15.4, 66.4, 19.4, 69.2, worn],
  [-66.5, 69, -61.2, 72.6, fresh],
  [-54.4, 65.6, -53.2, 82.4, worn],
]
const noise = (a: number, b: number) => {
  const n = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453
  return n - Math.floor(n)
}
export const stalls = (() => {
  // [u, v, turn]: the head of each bay, and which way a car noses in.
  const out: [number, number, number][] = []
  for (let u = 12.6; u < 20.8; u += 2.7) out.push([u + 1.4, 58.75, 0], [u + 1.4, 81.05, 0])
  for (let v = 58.6; v < 78; v += 2.7) out.push([-3.2, v + 1.4, Math.PI / 2])
  for (let u = -72; u < -50.5; u += 2.7) out.push([u + 1.4, 81.6, 0])
  return out
})()

export function policeYard(road: Batch, ground: Ground, near: boolean) {
  const { point } = siteFrame(policePoint(0, 0), policeAngle)
  const put = (u: number, v: number, lift: number, c: number, k: number) => {
    const [x, z] = point(u, v)
    road.vertex(x, ground(x, z) + lift, z, c, x / 6, z / 6, k)
  }
  // Broad fading across the lot, continuous from one strip to the next.
  const fade = (u: number, v: number) =>
    0.93 + 0.07 * Math.sin(u * 0.41 + 1.3 * Math.sin(v * 0.17)) + 0.05 * Math.sin(v * 0.63 + u * 0.12)
  const step = near ? 2.7 : 9
  for (const [u, v, U, V] of sheets) {
    // Cut the grid at every repair so each one keeps its own square edge.
    const cuts = (a: number, b: number, k: 0 | 1) => {
      const at = [a, b]
      for (const r of repairs) if (near) for (const x of [r[k], r[k + 2]]) if (x > a + 0.05 && x < b - 0.05) at.push(x)
      at.sort((p, q) => p - q)
      return at.flatMap((x, i) => {
        if (!i) return [x]
        const n = Math.ceil((x - at[i - 1]) / step)
        return Array.from({ length: n }, (_, j) => at[i - 1] + ((x - at[i - 1]) * (j + 1)) / n)
      })
    }
    const us = cuts(u, U, 0),
      vs = cuts(v, V, 1)
    for (let i = 1; i < us.length; i++)
      for (let j = 1; j < vs.length; j++) {
        const a = (us[i - 1] + us[i]) / 2,
          b = (vs[j - 1] + vs[j]) / 2
        const patch = near && repairs.find((r) => a > r[0] && a < r[2] && b > r[1] && b < r[3])
        const c = patch ? patch[4] : tarmac,
          s = road.pos.length / 3
        for (const [p, q] of [[us[i - 1], vs[j - 1]], [us[i - 1], vs[j]], [us[i], vs[j]], [us[i], vs[j - 1]]])
          put(p, q, 0.05, c, fade(p, q))
        road.idx.push(s, s + 1, s + 2, s, s + 2, s + 3)
      }
  }
  if (!near) return
  // Oil where engines stand, darkest in the middle.
  const oil = (u: number, v: number, r: number, k: number) => {
    const s = road.pos.length / 3,
      n = 9
    put(u, v, 0.061, tarmac, k)
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n,
        q = r * (0.7 + 0.5 * noise(i, u + v))
      put(u + q * Math.cos(a), v + q * Math.sin(a), 0.061, tarmac, fade(u, v))
    }
    for (let i = 0; i < n; i++) road.idx.push(s, s + 1 + ((i + 1) % n), s + 1 + i)
  }
  for (const [u, v, turn] of stalls) {
    const k = noise(u, v)
    if (k < 0.3) continue
    const inward = turn ? 0 : v > 70 ? -1 : 1
    oil(u + (turn ? 1.5 : 0) + k * 0.3, v + inward * 1.5, 0.35 + 0.5 * k, 0.62 - 0.36 * k)
  }
  for (const [u, v, r] of [[7.6, 59.8, 0.8], [8.4, 73, 0.6], [2.2, 50.4, 0.9], [-58, 74, 0.7], [-49.6, 70.4, 0.8]]) oil(u, v, r, 0.4)
  // Tar poured along the longer cracks.
  const seal = (u: number, v: number, U: number, V: number, seed: number) => {
    const n = Math.ceil(Math.hypot(U - u, V - v) / 1.1)
    const at = (i: number): [number, number] => {
      const w = i && i < n ? (noise(i, seed) - 0.5) * 0.7 : 0
      return [u + ((U - u) * i) / n + (V === v ? 0 : w), v + ((V - v) * i) / n + (V === v ? w : 0)]
    }
    for (let i = 0; i < n; i++) {
      const [a, b] = at(i),
        [A, B] = at(i + 1),
        l = Math.hypot(A - a, B - b),
        p = (-(B - b) / l) * 0.035,
        q = ((A - a) / l) * 0.035,
        s = road.pos.length / 3
      put(a - p, b - q, 0.062, tarmac, 0.26)
      put(a + p, b + q, 0.062, tarmac, 0.26)
      put(A + p, B + q, 0.062, tarmac, 0.26)
      put(A - p, B - q, 0.062, tarmac, 0.26)
      road.idx.push(s, s + 1, s + 2, s, s + 2, s + 3)
    }
  }
  seal(-3.6, 70.6, 12, 71.4, 3)
  seal(9.2, 47, 10.2, 81, 5)
  seal(12.4, 73.4, 23.2, 73.4, 8)
  seal(1.4, 47, 0.6, 57, 11)
  seal(-72.6, 74.6, -47, 74.6, 14)
  seal(-58.4, 66, -57.6, 82, 17)
}

/** Stands behind the garage openings until its real decks have loaded. */
export function policeBacking(): number[] {
  const out: number[] = [],
    corners = [[-81.4, -1.4], [-81.4, 63], [-47, 63], [-47, -1.4]].map(([u, v]) => policePoint(u, v))
  corners.forEach(([x, z], i) => {
    const [X, Z] = corners[(i + 1) % 4]
    const [a, b, c, d]: V[] = [[x, 12.2, z], [X, 12.2, Z], [X, 20, Z], [x, 20, z]]
    out.push(...a, ...b, ...c, ...a, ...c, ...d)
  })
  return out
}
