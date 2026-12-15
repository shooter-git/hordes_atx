import type { Batch, V } from './mesh'
import type { Point } from './world'
import { artwork, type Panel } from './signArt'
// Plan coordinates follow the surveyed wall. Height is relative to the
// local sill datum. Positive depth projects towards the pavement.
export function wall(g: Batch, a: Point, b: Point, y: number) {
  const [x, z] = a,
    length = Math.hypot(b[0] - x, b[1] - z),
    ux = (b[0] - x) / length,
    uz = (b[1] - z) / length
  const at = (t: number, h: number, d: number): V => [x + ux * t - uz * d, y + h, z + uz * t + ux * d]
  const box = (
    c: number,
    t: number,
    h: number,
    d: number,
    w: number,
    r: number,
    s: number,
    rx = 0,
    rz = 0
  ) => g.box(c, ...at(t, h, d), w, r, s, -Math.atan2(uz, ux), rx, rz)
  const plate = (c: number, t: number, h: number, d: number, w: number, r: number, batch = g) => {
    const l = t - w / 2,
      u = t + w / 2,
      lwr = h - r / 2,
      top = h + r / 2
    batch.quad(at(l, lwr, d), at(u, lwr, d), at(u, top, d), at(l, top, d), c)
  }
  return { at, box, plate, length, m: length / 2, g }
}
export type Face = ReturnType<typeof wall>

export function panel(
  f: Face,
  light: Batch,
  id: Panel,
  t: number,
  h: number,
  d: number,
  w: number,
  r: number
) {
  f.plate(0xffffff, t, h, d, w, r, light)
  artwork(light, id)
}
export function endFace(f: Face, t: number, d: number, width: number, s: number) {
  const [x, y, z] = f.at(t, 0, d + (s * width) / 2)
  const [X, , Z] = f.at(t, 0, d - (s * width) / 2)
  return wall(f.g, [x, z], [X, Z], y)
}
export function rail(f: Face, t: number, y: number, d: number, w: number, h: number, metal: number) {
  const count = Math.ceil(w / 0.16)
  for (let k = 0; k <= count; k++) {
    const post = k % 8 === 0 || k === count
    f.box(metal, t + w * (k / count - 0.5), y + h / 2, d, post ? 0.056 : 0.024, h, post ? 0.061 : 0.024)
  }
  for (const v of [0.11, h - 0.175, h]) f.box(metal, t, y + v, d, w, 0.043, 0.073)
}
export function radial(
  f: Face,
  color: number,
  t: number,
  y: number,
  d: number,
  rx: number,
  ry: number,
  semicircle = false,
  g = f.g
) {
  const n = semicircle ? 14 : 24
  const at = (i: number) =>
    f.at(
      t + rx * Math.cos((i * (semicircle ? 1 : 2) * Math.PI) / n),
      y + ry * Math.sin((i * (semicircle ? 1 : 2) * Math.PI) / n),
      d
    )
  const k = g.pos.length / 3
  g.vertex(...f.at(t, y, d), color)
  for (let i = 0; i <= n; i++) {
    g.vertex(...at(i), color)
    if (i) g.idx.push(k, k + i, k + i + 1)
  }
}
