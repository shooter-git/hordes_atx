import type { Batch, V } from './mesh'
import type { Point } from './world'
import { rod } from './substation'
import { tint } from './uptownKit'

export type Flag = 'country' | 'state'
/** A tall pole with the flag of the country or the state, or bare; the cloth flies along `u`, its folds go along `v`. */
export function flagpole(g: Batch, near: boolean, [x, z]: Point, foot: number, high: number, metal: number, u: Point, v: Point, phase: number, kind?: Flag, long = 3.6) {
  const at = (d: number, t: number, y: number): V => [x + u[0] * d + v[0] * t, y, z + u[1] * d + v[1] * t]
  rod(g, metal, at(0, 0, foot), at(0, 0, foot + high), near ? 0.2 : 0.3)
  if (near) g.cyl(0x55524f, ...at(0, 0, foot + 0.12), 0.45, 0.24)
  if (!kind) return
  const drop = long / 1.5,
    n = near ? 8 : 2
  const cloth = (k: number, h: number): V => {
    const s = (k * long) / n
    return at(0.12 + s * 0.94, 0.28 * Math.sin(k * (8 / n) * 0.9 + phase) * (s / long) + s * 0.2, foot + high - 0.35 - drop * h - s * 0.12)
  }
  const piece = (k: number, K: number, h: number, H: number, c: number) => {
    for (let j = k; j < K; j++) {
      const q = [cloth(j, H), cloth(j + 1, H), cloth(j + 1, h), cloth(j, h)] as const
      const [s, t] = [j, j + 1].map((k) => 13000 + (k / n) * 1.9)
      g.quad(...q, c)
      g.uv.splice(-8, 8, s, phase, t, phase, t, phase, s, phase)
      g.quad(q[1], q[0], q[3], q[2], tint(c, 0.86))
      g.uv.splice(-8, 8, t, phase, s, phase, s, phase, t, phase)
    }
  }
  const third = Math.round(n * 0.38)
  if (kind === 'state') {
    piece(0, third, 0, 1, 0x1f3566)
    piece(third, n, 0, 0.5, 0xe9e6df)
    piece(third, n, 0.5, 1, 0xa82832)
  } else {
    const m = near ? 13 : 3
    for (let k = 0; k < m; k++) piece(k / m < 0.53 ? third : 0, n, k / m, (k + 1) / m, k % 2 ? 0xe9e6df : 0xa82832)
    piece(0, third, 0, near ? 7 / 13 : 0.6, 0x26365f)
  }
}
