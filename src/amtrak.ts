import type { File } from './unionArt'
import { wall } from './frontage'
import type { Batch, V } from './mesh'
import { block, face, legend, stow, tube } from './springsKit'
import type { Point } from './world'

// The railway station at 250 North Lamar, beyond the edge of the map and seen
// across it. Its plan and roofs are measured from the 2017 flight and the
// City's aerial of January 2025; its brick and its doors are known only from
// photographs of 2008 and 2014: docs/union-pacific.md.
export const stationId = '222269'

const tile = 0xa4523a,
  ridge = 0x8c4431,
  buff = 0xc3ac83,
  base = 0x74453a,
  green = 0x2f4a42,
  glass = 0x2b3533,
  tar = 0x5a5752,
  walk = 0xa39d90,
  yellow = 0xc99a2b
/** u runs east along the track, v away from it, y above the floor. */
const [ox, oz, ux, uz] = [-1641, 565, 0.91, 0.414]
const at = (u: number, v: number): Point => [ox + ux * u - uz * v, oz + uz * u + ux * v]

/** Slopes of the roofs, each from corner to corner. */
const slopes: [number, number, number][][] = [
  // The long hall, whose roof comes lower where it is deeper.
  [[-14.3, 2, 5.45], [15, 2, 5.45], [15, -2.9, 3.69], [-14.3, -2.9, 3.69]],
  [[9, -2.9, 3.69], [15, -2.9, 3.69], [15, -5.8, 2.65], [9, -5.8, 2.65]],
  [[-14.3, 2, 5.45], [15, 2, 5.45], [15, 6.3, 3.9], [-14.3, 6.3, 3.9]],
  [[0.3, 6.3, 3.9], [15, 6.3, 3.9], [15, 9.3, 2.82], [0.3, 9.3, 2.82]],
  // The wing to the track.
  [[6, 1.2, 5.17], [6, -2.6, 5.17], [2.4, -5.9, 3.95], [2.4, 1.2, 3.95]],
  [[6, 1.2, 5.17], [6, -2.6, 5.17], [9.6, -5.9, 3.95], [9.6, 1.2, 3.95]],
  [[6, -2.6, 5.17], [9.6, -5.9, 3.95], [2.4, -5.9, 3.95]],
  // And the one to the south.
  [[3.8, 2.4, 5.3], [3.8, 10.3, 5.3], [0.1, 10.3, 4.05], [0.1, 2.4, 4.05]],
  [[3.8, 2.4, 5.3], [3.8, 10.3, 5.3], [7.5, 10.3, 4.05], [7.5, 2.4, 4.05]],
  // The porch before the doors, and its arm along the drive.
  [[15.7, -7.2, 3.58], [15.7, -5.4, 3.58], [12.5, -5.4, 2.95], [12.5, -10.3, 2.95]],
  [[15.7, -7.2, 3.58], [18.8, -10.3, 2.95], [12.5, -10.3, 2.95]],
  [[15.7, -7.2, 3.58], [15.7, 3, 3.58], [18.8, 3, 2.95], [18.8, -10.3, 2.95]],
  [[15, 5.7, 4.05], [19.7, 5.7, 4.05], [22.6, 2.7, 3.1], [15, 2.7, 3.1]],
  [[15, 5.7, 4.05], [19.7, 5.7, 4.05], [22.6, 8.7, 3.1], [15, 8.7, 3.1]],
  [[19.7, 5.7, 4.05], [22.6, 2.7, 3.1], [22.6, 8.7, 3.1]],
  // The bay window's own hood.
  [[-9.5, -2.6, 3.4], [-7.6, -4.1, 2.75], [-11.3, -4.1, 2.75]],
  [[-9.5, -2.6, 3.4], [-7.6, -4.1, 2.75], [-7.6, -2.6, 2.75]],
  [[-9.5, -2.6, 3.4], [-11.3, -4.1, 2.75], [-11.3, -2.6, 2.75]],
]
/** The walls as they go round, seen from outside from the left to the right, and how high each is. */
const outline: [number, number, number][] = [
  [-14, 5.7, 3.85], [0, 5.7, 3.6], [0, 9.2, 3.9], [7, 9.2, 2.85], [7, 8.2, 2.95], [13.2, 8.2, 3.5], [13.2, -5.4, 2.65],
  [9, -5.4, 3.9], [2.5, -5.4, 3.9], [2.5, -2.6, 3.65], [-14, -2.6, 3.65],
]
const pillars: Point[] = [[12.9, -9.8], [18.3, -9.8], [18.3, -5], [18.3, -0.6], [18.3, 3.2], [22.1, 3.2], [22.1, 8.2], [18.5, 8.2], [15.4, 8.2], [12.9, -7.4]]

export function station(file: File) {
  file(...at(2, 2), (g, _, near, bare) => {
    const floor = Math.max(...[[-14, 6], [13, 8], [13, -5], [-14, -3], [21, 8]].map(([u, v]) => bare(...at(u, v)))) + 0.12,
      put = ([u, v, y]: readonly [number, number, number]): V => {
        const [x, z] = at(u, v)
        return [x, floor + y, z]
      }
    for (const s of slopes) {
      stow(g)
      const p = s.map(put),
        // Seen from above, whichever way it was told.
        up = p.reduce((n, a, i) => ((b) => n + a[2] * b[0] - b[2] * a[0])(p[(i + 1) % p.length]), 0) > 0,
        n = g.pos.length / 3,
        [a, b] = [s[1][0] - s[0][0], s[1][1] - s[0][1]],
        along = Math.abs(a) > Math.abs(b) ? 0 : 1
      s.forEach((q, i) => g.vertex(...p[i], tile, 3000 + (q[along] + 40) / 0.3, (q[2] * 2.9) / 0.4, 0.9 + 0.035 * q[2]))
      for (let i = 2; i < p.length; i++) g.triangle(n, ...((up ? [n + i - 1, n + i] : [n + i, n + i - 1]) as [number, number]))
      // The green board under the eaves.
      for (let i = 0; i < s.length; i++) {
        const [q, r] = [s[i], s[(i + 1) % s.length]]
        if (q[2] > 3.96 || r[2] !== q[2] || Math.hypot(q[0] - r[0], q[1] - r[1]) < 1.5) continue
        const [c, d] = up ? [p[i], p[(i + 1) % p.length]] : [p[(i + 1) % p.length], p[i]]
        g.quad([c[0], c[1] - 0.26, c[2]], [d[0], d[1] - 0.26, d[2]], d, c, green)
      }
    }
    if (near) for (const [a, b] of [[[-14.3, 2, 5.47], [15, 2, 5.47]], [[3.8, 2.4, 5.32], [3.8, 10.3, 5.32]], [[6, 1.2, 5.19], [6, -2.6, 5.19]], [[15, 5.7, 4.07], [19.7, 5.7, 4.07]]] as [[number, number, number], [number, number, number]][]) tube(g, put(a), put(b), 0.26, ridge)
    // The three gables.
    const gable = (a: readonly [number, number, number], b: readonly [number, number, number], c: readonly [number, number, number]) => {
      stow(g)
      const n = g.pos.length / 3
      for (const q of [a, b, c]) g.vertex(...put(q), buff, 0, 0, 0.92)
      g.triangle(n, n + 1, n + 2)
    }
    gable([14.4, 9.2, 2.8], [14.4, -5.7, 2.65], [14.4, 2, 5.35])
    gable([-14, -2.6, 3.7], [-14, 5.9, 3.95], [-14, 2, 5.4])
    gable([0.3, 10, 4.1], [7.3, 10, 4.1], [3.8, 10, 5.2])
    outline.forEach(([u, v, h], i) => {
      const [U, V] = outline[(i + 1) % outline.length],
        [a, b] = [at(u, v), at(U, V)]
      face(g, a, b, floor - 1, floor + 0.95, base, near ? 'stone' : 'plain')
      face(g, a, b, floor + 0.95, floor + h, buff, near ? 'stone' : 'plain')
    })
    // The store at the west end, with a flat roof of its own.
    const ring = (u: number, U: number, v: number, V: number): Point[] => [at(u, v), at(u, V), at(U, V), at(U, v)]
    block(g, ring(-18.6, -14, -3.2, 2.6), floor - 1, floor + 3.85, buff, near ? 'stone' : 'plain', 0x59372f)
    for (const [u, v] of pillars) block(g, ring(u - 0.32, u + 0.32, v - 0.32, v + 0.32), floor - 0.8, floor + 2.95, buff)
    if (!near) return
    // Windows, doors, and machines behind their low wall.
    const pane = (u: number, v: number, U: number, V: number, lo: number, hi: number, c = glass) => {
      const f = wall(g, at(u, v), at(U, V), floor)
      f.plate(green, f.m, (lo + hi) / 2, 0.03, f.length + 0.24, hi - lo + 0.24)
      f.plate(c, f.m, (lo + hi) / 2, 0.05, f.length, hi - lo)
      for (let k = 1; k < Math.round(f.length); k++) f.plate(green, (f.length * k) / Math.round(f.length), (lo + hi) / 2, 0.06, 0.08, hi - lo)
    }
    for (const [u, U] of [[12, 10.2], [7.6, 4.2]]) pane(u, -5.4, U, -5.4, 1, 2.45)
    for (const [u, U, c] of [[1.6, 0.6, green], [-1.4, -3.8, green], [-5, -6, green], [-12, -13.2, glass]]) pane(u, -2.6, U, -2.6, c === green ? 0.05 : 1, 2.3, c)
    for (const [v, V] of [[7.2, 5.4], [4, 2.2], [1.2, -0.8], [-2, -4]]) pane(13.2, v, 13.2, V, v === 1.2 ? 0.05 : 0.95, 2.4)
    for (const [u, U] of [[1.4, 3], [4.2, 5.8]]) pane(u, 9.2, U, 9.2, 1, 2.45)
    for (const [u, U] of [[-12, -10], [-8, -6], [-4, -2]]) pane(u, 5.7, U, 5.7, 1.2, 2.3)
    block(g, ring(-10.9, -8, -3.7, -2.6), floor - 1, floor + 0.95, base, 'stone')
    block(g, ring(-10.9, -8, -3.7, -2.6), floor + 0.95, floor + 2.75, glass)
    for (const u of [-9.5, -7, -4.4]) block(g, ring(u - 0.9, u + 0.9, 7.2, 8.6), floor - 0.6, floor + 1.15, 0x9a9d98)
    block(g, ring(-11.4, -2.6, 9.3, 9.5), floor - 0.8, floor + 1.45, buff, 'stone')
    // The board with the name of the place, on two posts by the track.
    const sign = wall(g, at(-22.4, -10.4), at(-25.6, -10.4), floor)
    for (const t of [0.1, sign.length - 0.1]) sign.box(0x9aa09f, t, 1.35, -0.06, 0.1, 3, 0.1)
    sign.plate(0xe6e4da, sign.m, 2.45, 0, sign.length, 0.62)
    legend(sign, 'AUSTIN, TX', sign.m, 2.45, 0.02, 0.36, 0x1d3d5c, 2.7)
    for (const [u, v, turn] of [[-20, -8.6, 0], [2, -8.8, 0], [25, -8.6, 0], [32, 9.6, 1]]) {
      const [x, z] = at(u, v),
        y = bare(x, z)
      g.cyl(0x3b3a37, x, y + 4, z, 0.09, 8.2, 0, 0, 5)
      for (const s of [-1, 1]) block(g, ring(u + (turn ? s * 0.55 : 0) - 0.4, u + (turn ? s * 0.55 : 0) + 0.4, v + (turn ? 0 : s * 0.5) - 0.3, v + (turn ? 0 : s * 0.5) + 0.3), y + 8, y + 8.22, 0x3b3a37)
    }
  })
  // The platform and the drive, laid on the ground in sheets of six metres.
  const lay = (u: number, U: number, v: number, V: number, c: number, lift: number, keep: (u: number, v: number) => boolean = () => true) =>
    file(...at((u + U) / 2, (v + V) / 2), (g: Batch, _, near, bare) => {
      if (!near) return
      const [n, m] = [Math.max(1, Math.round((U - u) / 5)), Math.max(1, Math.round((V - v) / 5))],
        spot = (i: number, j: number): V => {
          const [x, z] = at(u + ((U - u) * i) / n, v + ((V - v) * j) / m)
          return [x, bare(x, z) + lift, z]
        }
      for (let i = 0; i < n; i++)
        for (let j = 0; j < m; j++) {
          if (!keep(u + ((U - u) * (i + 0.5)) / n, v + ((V - v) * (j + 0.5)) / m)) continue
          stow(g)
          g.quad(spot(i, j), spot(i, j + 1), spot(i + 1, j + 1), spot(i + 1, j), c)
        }
    })
  lay(-34, 13, -11.5, 12, tar, 0.1)
  lay(-6, 24, -11.4, 9, walk, 0.14, (u, v) => v < 4 || u > 13)
  for (const u of [24, 48]) lay(u, u + 24, -11.4, -8.8, walk, 0.14)
  lay(-28.2, 35.7, -11.5, -10.9, yellow, 0.17)
  lay(13, 58, -8.6, 14, tar, 0.1, (u, v) => u > 22 && (u > 32 || Math.hypot(u - 32, v - 2) < 12))
}
