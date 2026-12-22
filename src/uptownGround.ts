import type { Batch } from './mesh'
import type { Point, Road } from './world'
import type { Ground } from './lavacaDetails'
import data from './data/uptownWalks.json'

/** Paths across the campus that the City sidewalk layer leaves out. */
export const uptownWalks = (data as unknown as [number, Point[]][]).map(([w, p]) => ({ p, w }))

// Speedway between 21st and Dean Keeton has been a brick walking street since
// 2017. The road layer still holds its old centre line, which the mall follows.
export const isMall = (r: Road) => r.name === 'SPEEDWAY' && r.p.every(([, z]) => z < -770 && z > -1410)
const line: Point[] = [
  [228, -774],
  [237, -854],
  [246, -974],
  [259, -1114],
  [286, -1404],
]
const half = 5.6
const brick = [0x96806c, 0xa08a74, 0x8c7461],
  lime = 0xb9b0a0
export function speedway(r: Road, g: Batch, ground: Ground) {
  for (let i = 1; i < r.p.length; i++) {
    const [x, z] = r.p[i - 1],
      [X, Z] = r.p[i],
      L = Math.hypot(X - x, Z - z),
      u = (X - x) / L,
      v = (Z - z) / L,
      n = Math.ceil(L / 2.4)
    const at = (a: number, b: number): [number, number, number] => {
      const px = x + u * a - v * b,
        pz = z + v * a + u * b
      return [px, ground(px, pz) + 0.085, pz]
    }
    const cells = [-half, -half + 0.45, -half / 2, 0, half / 2, half - 0.45, half]
    for (let k = 0; k < n; k++) {
      const a = (k * L) / n,
        b = ((k + 1) * L) / n + 0.02,
        band = k % 4 === 0
      for (let j = 0; j + 1 < cells.length; j++) {
        const edge = j === 0 || j === cells.length - 2,
          l = cells[j],
          m = cells[j + 1]
        g.quad(at(a, m), at(b, m), at(b, l), at(a, l), edge ? lime : brick[(k * 3 + j * 5 + i) % 3])
        if (!edge) g.uv.splice(-8, 8, 1000 + (m + 8) / 0.2, a / 0.1, 1000 + (m + 8) / 0.2, b / 0.1, 1000 + (l + 8) / 0.2, b / 0.1, 1000 + (l + 8) / 0.2, a / 0.1)
        // A pale course marks every fourth panel.
        if (band && !edge) {
          const h = (p: [number, number, number]): [number, number, number] => [p[0], p[1] + 0.012, p[2]]
          g.quad(h(at(a, m)), h(at(a + 0.42, m)), h(at(a + 0.42, l)), h(at(a, l)), lime)
        }
      }
    }
  }
  for (const [px, pz, turn] of planters) {
    if (!r.p.some((_, i) => i && near(px, pz, r.p[i - 1], r.p[i]))) continue
    const y = ground(px, pz)
    g.box(lime, px, y + 0.24, pz, 1.5, 0.6, 3.4, turn)
    g.box(0x4a3d2e, px, y + 0.55, pz, 1.2, 0.04, 3.1, turn)
    for (let k = 0; k < 9; k++) {
      const a = (k - 4) * 0.34,
        b = ((k * 7) % 5) * 0.16 - 0.32,
        s = 0.42 + ((k * 3) % 4) * 0.08
      g.box([0x51683a, 0x66793f, 0x45592f][k % 3], px + a * Math.sin(turn) + b * Math.cos(turn), y + 0.56 + s / 2, pz + a * Math.cos(turn) - b * Math.sin(turn), s, s, s, k * 0.7, 0.3, 0.2)
    }
  }
}
const near = (x: number, z: number, [a, b]: Point, [c, d]: Point) => {
  const l = (c - a) ** 2 + (d - b) ** 2,
    t = ((x - a) * (c - a) + (z - b) * (d - b)) / l
  return t >= 0 && t < 1 && Math.hypot(x - a - t * (c - a), z - b - t * (d - b)) < half
}
/** Long limestone planters on alternate sides, clear of the cross walks. */
export const planters: [number, number, number][] = (() => {
  const out: [number, number, number][] = []
  let side = 1
  for (let i = 1; i < line.length; i++) {
    const [x, z] = line[i - 1],
      [X, Z] = line[i],
      L = Math.hypot(X - x, Z - z),
      u = (X - x) / L,
      v = (Z - z) / L
    for (let a = 16; a < L - 12; a += 23) {
      side = -side
      out.push([x + u * a - v * side * 3.6, z + v * a + u * side * 3.6, Math.atan2(u, v)])
    }
  }
  return out
})()
export const planterPosts = () =>
  planters.flatMap(([x, z, turn]) => [-1.1, 0, 1.1].map((k) => ({ x: x + k * Math.sin(turn), z: z + k * Math.cos(turn), r: 0.72 })))

/** Pale paving between the museum's two buildings, up to their back walls. */
export function museumPlaza(g: Batch, ground: Ground) {
  const n = 26,
    m = 8
  const at = (i: number, j: number): [number, number, number] => {
    const z = -671 - (72 * i) / n,
      l = z > -687 ? 180 - (z + 687) * 0.1 : 180 + (-687 - z) * 0.27,
      r = z > -678 ? 211 : 211 + (-678 - z) * 0.1,
      x = l + ((r - l) * j) / m
    return [x, ground(x, z) + 0.07, z]
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)] as const
      g.quad(...q, [0xaba594, 0xb3ad9c, 0xa49e8d][(i * 5 + j * 3) % 3])
      g.uv.splice(-8, 8, ...q.flatMap(([x, , z]) => [11000 + (x - 170), z + 760]))
    }
}
