import { type Batch, type V } from './mesh'
import { countyPoint, southWing, southCrown } from './civicGrade'
export { countyPoint } from './civicGrade'
import { windowBand } from './windowGrid'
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
    floors = 0,
    narrow = false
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
      const n = Math.max(2, Math.round((L - 2) / (narrow ? 3.9 : 3.06)))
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
        const w = pitch * (narrow ? 0.65 : 0.39),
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
  mass(-82.5, -12.2, -44.87, 25.82, plinth, 75.82, limestone, 7)
  mass(-82.5, -12.2, -44.87, 1.29, 75.82, 80.68, limestone, 1)
  mass(-70.4, 1.29, -56.9, 18.6, 75.82, 80.63, 0xb4b0a3, 1)
  mass(-78.75, -21.17, -47.72, -12.2, plinth, 46.28, limestone, 1)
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
        i % 3 ? 0x4b897e : 0x518f84
      )
      for (const x of [left, right]) {
        const j = g.pos.length / 3
        for (const p of [at(x, center, base - 0.06), at(x, v, h), at(x, V, H)])
          g.vertex(...p, i % 2 ? 0xb7b9af : 0xc6c6b9)
        g.idx.push(j, j + 1, j + 2)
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
  for (const [x, z, X, Z, y] of southWing) mass(x, z, X, Z, plinth, y, 0xaaa194, 3, true)
  for (const [x, z, X, Z, y] of southCrown) mass(x, z, X, Z, 52.82, y, y > 58 ? 0x918d82 : 0xbeb8ab)
  mass(-40, -24, -34, -10, plinth, 45.46, 0xa29883)
  mass(-22.34, -12.6, -14.86, -7.84, plinth, 47.86, 0x978f7f)
  mass(-24.6, -23.7, -19.6, -17.48, plinth, 46.18, 0xada598)
  mass(-57.56, 27.8, -48.5, 32.5, plinth, 44.83, 0xaca196)
  // Sweatt upper slab is set back on both sides of the entrance.
  mass(47.2, -7.27, 93.73, 17.31, 46.86, 54.83, 0xd8cfbe, 2)
  mass(54.65, -25.37, 87.19, -7.27, 46.86, 60.16, 0xd8cfbe, 3)
  mass(57.7, -7.27, 84.65, 17.1, 54.83, 60.16, 0xd8cfbe, 1)
  mass(66, -2.7, 76.4, 5.34, 60.16, 63.22, 0x9c9588)
  mass(49.75, -20.69, 54.81, -13.04, 46.86, 63.27, 0xb9ad99)
}
