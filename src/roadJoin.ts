import type { Road } from './world'

// The end cut of a road strip should bisect the turn. Shift each edge
// parallel to its own segment until both sides reach that common cut.
// Bound very sharp turns on short segments so inner lanes cannot fold.
function slope(r: Road, i: number, u: number, v: number, length: number, front: boolean) {
  const q = front ? i + 1 : i - 2
  if (q < 0 || q >= r.p.length) return 0
  const p = front ? i : i - 1
  const sign = front ? 1 : -1
  const x = (r.p[q][0] - r.p[p][0]) * sign
  const z = (r.p[q][1] - r.p[p][1]) * sign
  const l = Math.hypot(x, z)
  if (l < 0.05) return 0
  const denom = l + x * u + z * v
  if (denom < 0.0001) return 0
  const ratio = (z * u - x * v) / denom
  const limit = Math.min(1.25, (0.85 * Math.min(l, length)) / Math.max(0.1, r.w))
  return Math.max(-limit, Math.min(limit, ratio))
}
export function cut(r: Road, i: number) {
  if (r.bridge != null || r.p.length < 3) return flat
  const x = r.p[i][0] - r.p[i - 1][0],
    z = r.p[i][1] - r.p[i - 1][1]
  const length = Math.hypot(x, z)
  if (length < 0.05) return flat
  const start = slope(r, i, x / length, z / length, length, false)
  const end = slope(r, i, x / length, z / length, length, true)
  return (a: number, b: number) => b * (start + (end - start) * Math.min(1, Math.max(0, a / length)))
}
const flat: (a: number, b: number) => number = () => 0
export function joinShift(r: Road, i: number, a: number, b: number) {
  return cut(r, i)(a, b)
}

// Tight bends reach the slope bound before the cut edges meet. Keep
// the short inner edge and close the outer gap with one bevel triangle.
export function bevel(r: Road, i: number) {
  if (i <= 1 || r.bridge != null) return
  const [x, z] = r.p[i - 1],
    [prevX, prevZ] = r.p[i - 2],
    [nextX, nextZ] = r.p[i]
  const length = Math.hypot(x - prevX, z - prevZ),
    next = Math.hypot(nextX - x, nextZ - z)
  if (Math.min(length, next) < 0.05) return
  const u = (x - prevX) / length,
    v = (z - prevZ) / length
  const U = (nextX - x) / next,
    V = (nextZ - z) / next
  const turn = u * V - v * U
  if (Math.abs(turn) < 0.000001) return
  const b = (Math.sign(turn) * r.w) / 2
  const a = joinShift(r, i - 1, length, b),
    h = joinShift(r, i, 0, b)
  const first: [number, number] = [x + u * a + v * b, z + v * a - u * b]
  const second: [number, number] = [x + U * h + V * b, z + V * h - U * b]
  if (Math.hypot(first[0] - second[0], first[1] - second[1]) < 0.001) return
  return turn > 0 ? [r.p[i - 1], second, first] : [r.p[i - 1], first, second]
}
