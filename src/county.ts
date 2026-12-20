import { wall } from './frontage'
import { type Batch, type V } from './mesh'
import { countyPoint, southCrown } from './civicGrade'
export { countyPoint } from './civicGrade'
import { windowBand } from './windowGrid'
import { recreationFrame } from './yard'
import { justiceTower } from './justiceTower'
export const plinth = 41.5
const vaults = [
  { center: -5.426, y: 74.585, base: 80.68 },
  { center: 18.976, y: 69.73, base: 75.82 },
]
export function countySkyline(g: Batch, near: boolean) {
  const at = (u: number, v: number, h: number): V => {
    const [x, z] = countyPoint(u, v)
    return [x, h, z]
  }
  const limestone = 0xcfc7b7,
    cap = 0xe1dacf,
    pewter = 0x455358
  function mass(
    u: number,
    v: number,
    U: number,
    V: number,
    y: number,
    Y: number,
    color: number,
    floors = 0
  ) {
    const corners = [
      [u, v],
      [u, V],
      [U, V],
      [U, v],
    ]
    const roof = 0x827f79
    g.quad(at(u, v, Y), at(u, V, Y), at(U, V, Y), at(U, v, Y), roof)
    g.quad(at(u, v, y - 0.04), at(U, v, y - 0.04), at(U, V, y - 0.04), at(u, V, y - 0.04), 0x79736b)
    for (let k = 0; k < 4; k++) {
      const [a, b] = corners[k],
        [A, B] = corners[(k + 1) % 4]
      const L = Math.hypot(A - a, B - b)
      const dx = (A - a) / L,
        dz = (B - b) / L
      const pos = (t: number, h: number, d: number) => at(a + t * dx - d * dz, b + t * dz + d * dx, h)
      function plate(t: number, h: number, w: number, r: number, d: number, tint: number) {
        g.quad(pos(t, h, d), pos(t + w, h, d), pos(t + w, h + r, d), pos(t, h + r, d), tint)
      }
      plate(0, y - 0.04, L, Y - y + 0.04, 0, color)
      if (!near || !floors) continue
      const n = Math.max(2, Math.round((L - 2) / 3.06))
      const pitch = (L - 2) / n,
        rise = (Y - y - 0.63) / floors
      for (let j = 0; j < floors; j++) {
        const level = y + rise * (j + 0.19)
        plate(0.9, level, L - 1.8, rise * 0.64, 0.032, j % 3 ? 0x445965 : 0x344a56)
        windowBand(g, n, j, k * 31 + floors)
        plate(0.85, level - 0.1, L - 1.7, 0.097, 0.056, pewter)
        plate(0.9, level + rise * 0.41, L - 1.8, 0.065, 0.061, 0x829496)
      }
      for (let j = 0; j <= n; j++) {
        const w = pitch * 0.39,
          t = 1 + j * pitch
        g.box(
          color,
          ...pos(t, (y + Y - 0.43) / 2, 0.09),
          w,
          Y - y - 0.43,
          0.25,
          -0.306 - Math.atan2(dz, dx)
        )
        plate(t - w * 0.5, y, w * 0.17, Y - y - 0.43, 0.22, cap)
      }
      for (const h of [Y - 0.48, Y - 0.19])
        g.box(cap, ...pos(L * 0.5, h, 0.09), L + 0.16, 0.17, 0.4, -0.306 - Math.atan2(dz, dx))
    }
  }
  // Blackwell-Thurman upper floors and stepped center.
  mass(-82.5, -12.2, -44.87, 25.82, plinth, 75.82, limestone)
  mass(-82.5, -12.2, -44.87, 1.29, 75.82, 80.68, limestone)
  mass(-70.4, 1.29, -56.9, 18.6, 75.82, 80.63, 0xb4b0a3, 1)
  mass(-78.75, -21.17, -47.72, -12.2, plinth, 46.28, limestone)
  justiceTower(g, near)
  // Sweep both curved copper surfaces to their eaves. Keep the same
  // arc at both detail levels and close the exposed gable ends.
  for (const { center, y, base } of vaults) {
    const angle = Math.acos((base - y) / 9)
    const steps = 24
    const edge = (i: number) => {
      const a = ((i / steps) * 2 - 1) * angle
      return [center + 9 * Math.sin(a), y + 9 * Math.cos(a)]
    }
    const left = -82.5,
      right = -44.87
    for (let i = 0; i < steps; i++) {
      const [v, h] = edge(i),
        [V, H] = edge(i + 1)
      g.quad(
        at(left, v, h),
        at(left, V, H),
        at(right, V, H),
        at(right, v, h),
        i % 3 ? 0x286963 : 0x33756d
      )
      for (const x of [left, right]) {
        const j = g.pos.length / 3
        for (const p of [at(x, center, base - 0.06), at(x, v, h), at(x, V, H)])
          g.vertex(...p, i % 2 ? 0xb7b9af : 0xc6c6b9)
        g.idx.push(j, j + (x === right ? 1 : 2), j + (x === right ? 2 : 1))
      }
      if (near)
        for (let j = 0; j <= 32; j++) {
          const u = left + 0.05 + ((right - left - 0.1) * j) / 32
          // Fold each standing seam down to the copper on both sides.
          for (const sign of [-1, 1]) {
            const a = u + 0.045 * sign
            g.quad(
              at(a, v, h - 0.004),
              at(a, V, H - 0.004),
              at(u, V, H + 0.046),
              at(u, v, h + 0.046),
              sign < 0 ? 0x336158 : 0x699d8c
            )
          }
        }
    }
  }
  // South block, raised mechanical levels and a lower connection to the courthouse.
  for (const [x, z, X, Z, y] of southCrown) {
    mass(x, z, X, Z, 52.62, y, 0xc7b69f)
    if (near) {
      g.box(
        0x928875,
        ...at((x + X) / 2, (z + Z) / 2, y - 0.083),
        X - x + 0.13,
        0.16,
        Z - z + 0.13,
        -0.306
      )
      for (const a of [x + 0.24, X - 0.24])
        g.box(0xdcd0bb, ...at(a, (z + Z) / 2, (y + 52.62) / 2), 0.14, y - 52.62, Z - z + 0.066, -0.306)
    }
  }
  recreationFrame(g, near)
  // Paired circular fan housings and the taller louvered block appear on
  // the north podium in the Commons northeast view. The housings share
  // the survey cap envelope. Small vents and fasteners are approximate.
  mass(-22.34, -12.6, -14.86, -7.84, plinth, 47.86, 0x848381)
  mass(-24.6, -23.7, -19.6, -17.48, plinth, 43.25, 0x8f877b)
  for (const v of [-22, -19.17]) {
    g.cyl(0xbeb9ac, ...at(-22.14, v, 44.51), 1.27, 2.79, 0, 0, near ? 20 : 10)
    g.cyl(0x5f6666, ...at(-22.14, v, 45.96), 1.35, 0.16)
    g.cyl(0x454b48, ...at(-22.14, v, 46.105), 0.99, 0.14)
    if (near)
      for (let j = 0; j < 6; j++)
        g.box(0x939484, ...at(-22.14, v, 46.176), 1.93, 0.018, 0.039, (j * Math.PI) / 6)
  }
  if (near)
    for (const [u, v, U, V] of [
      [-22.34, -12.6, -22.34, -7.84],
      [-22.34, -7.84, -14.86, -7.84],
      [-14.86, -7.84, -14.86, -12.6],
      [-14.86, -12.6, -22.34, -12.6],
    ]) {
      const f = wall(g, countyPoint(u, v), countyPoint(U, V), 0)
      f.plate(0x404343, f.m, 44.15, 0.031, f.length - 0.23, 4.16)
      for (let i = 0; i < 15; i++) f.plate(0x797b78, f.m, 42.2 + i * 0.28, 0.052, f.length - 0.23, 0.13)
      for (let j = 0; j <= 4; j++) f.box(0x95938e, (f.length * j) / 4, 44.87, 0.044, 0.092, 5.94, 0.18)
      for (const y of [46.34, 47.71]) f.box(0x656865, f.m, y, 0.05, f.length + 0.1, 0.17, 0.19)
    }
  mass(-57.56, 27.8, -48.5, 32.5, plinth, 44.83, 0xaca196)
  for (const [u, v, U, V] of [
    [-19.2, -36.6, -16, -30.8],
    [-19.2, -3.75, -16, 2.18],
    [-9.2, -17.56, 1.95, -14.3],
  ])
    mass(u, v, U, V, plinth, 43.45, 0xc1ad91)
  // Small pyramidal roof lights visible against the southern glazing.
  for (let i = 0; i < 3; i++) {
    const u = -67.2 + 3.02 * i
    g.box(0xb4ad9d, ...at(u, 33.1, 41.64), 2.65, 0.32, 2.65, -0.306)
    for (let j = 0; j < 4; j++) {
      const pt = (k: number, r: number, h: number) =>
        at(u + [-1, -1, 1, 1][k % 4] * r, 33.1 + [-1, 1, 1, -1][k % 4] * r, h)
      g.quad(
        pt(j, 1.3, 41.8),
        pt(j + 1, 1.3, 41.8),
        pt(j + 1, 0.08, 43.11),
        pt(j, 0.08, 43.11),
        j % 2 ? 0x457f7e : 0x345c60
      )
    }
  }
  // Sweatt upper slab is set back on both sides of the entrance.
  mass(47.2, -7.27, 93.73, 17.31, 46.86, 54.83, 0xd8cfbe, 2)
  mass(54.65, -25.37, 87.19, -7.27, 46.86, 60.16, 0xd8cfbe, 3)
  mass(57.7, -7.27, 84.65, 17.1, 54.83, 60.16, 0xd8cfbe, 1)
  mass(66, -2.7, 76.4, 5.34, 60.16, 63.22, 0x9c9588)
  mass(49.75, -20.69, 54.81, -13.04, 46.86, 63.27, 0xb9ad99)
}
