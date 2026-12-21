import type { Point } from './world'
import type { Batch } from './mesh'
import { wall, rail } from './frontage'
import { podium, towerDepth } from './avenuePlan'
import { windowBand } from './windowGrid'

const charcoal = 0x2a3238,
  ivory = 0xe7e6df,
  mullion = 0x454a4c
export function terraceHotel(lot: Point[], g: Batch, light: Batch, y: number, near: boolean) {
  const face = wall(g, lot[0], lot[1], y)
  const inset = (along: number, d: number): Point => {
    const [x, , z] = face.at(along, 0, -d)
    return [x, z]
  }
  const ring = [inset(0, towerDepth), inset(face.length, towerDepth), lot[2], lot[3]]
  for (const [site, low, top, n] of [
    [lot, -2, podium, 7],
    [ring, podium, 105.461, 24],
  ] as const) {
    const upper = low > 0
    g.cap(site, y + top, upper ? 0x898682 : 0xbab4a5)
    for (let i = 0; i < site.length; i++) {
      const f = wall(g, site[i], site[(i + 1) % 4], y)
      f.plate(upper ? ivory : charcoal, f.m, (low + top) * 0.5, 0, f.length, top - low)
      const count = Math.round(f.length / (upper ? 2.55 : 2.23))
      const w = f.length / count,
        pitch = upper ? (top - low - 1.62) / n : (top - 5.12) / (n - 1)
      for (let j = upper ? 0 : 1; j < n; j++) {
        const h = upper ? low + j * pitch + pitch * 0.51 : 5.12 + (j - 0.5) * pitch
        const glass = upper ? 0.72 : 0.866
        f.plate(j % 4 === 0 ? 0x3a4c55 : 0x435158, f.m, h, 0.044, f.length, pitch * glass)
        windowBand(g, count, j, i * 64 + 16)
        if (near || i === 0) f.plate(mullion, f.m, h - 0.5 * pitch * glass, 0.079, f.length, 0.09)
      }
      const level = upper ? low : 4.68
      for (let j = 0; j <= count; j++) {
        const t = w * j,
          end = j === 0 || j === count
        const width = upper ? (j % 3 === 0 ? 0.71 : 0.37) : 0.28
        f.box(
          upper || i !== 2 ? ivory : mullion,
          t,
          (top + level) / 2,
          0.103,
          end ? width * 0.62 : width,
          top - level,
          upper ? 0.213 : 0.4
        )
      }
      f.box(upper ? ivory : charcoal, f.m, top - 0.26, 0.1, f.length, 0.53, 0.318)
      if (!upper && i !== 2) {
        f.plate(0x26373e, f.m, 2.07, 0.056, f.length, 4.86)
        windowBand(g, count, 0, 71)
        for (let j = 0; j <= count; j++) f.box(charcoal, j * w, 2.05, 0.13, 0.143, 5.08, 0.282)
        f.box(charcoal, f.m, 4.56, 0.29, f.length, 0.26, 0.78)
        if (near) f.plate(0xffce8f, f.m, 4.36, 0.155, f.length - 0.195, 0.05, light)
      }
      if (!upper && i === 0) {
        f.box(charcoal, f.m, 3.54, 1.05, f.length - 0.33, 0.25, 2.12)
        f.box(0x92765c, f.m, 3.37, 1.09, f.length - 0.43, 0.103, 1.99)
      }
    }
  }
  // Eighth floor garden, facing the avenue. Keep the skyline at the
  // surveyed register height while exposing the full terrace from below.
  for (const [a, b] of [
    [lot[0], lot[1]],
    [lot[1], ring[1]],
    [ring[0], lot[0]],
  ]) {
    const f = wall(g, a, b, y + podium)
    f.box(0xa7acaa, f.m, 0.18, 0, f.length, 0.38, 0.27)
    f.plate(0x657477, f.m, 0.702, 0, f.length, 0.746)
    if (near) rail(f, f.m, 0, 0, f.length, 1.16, mullion)
    else f.box(mullion, f.m, 1.16, 0, f.length, 0.082, 0.115)
  }
  for (let i = 0; i < 4; i++) {
    const t = 1.28 + i * 3.31
    face.box(0x918576, t, podium + 0.353, -1.12, 2.38, 0.714, 1.38)
    face.box(0x56623c, t, podium + 0.83, -1.12, 2.3, 0.472, 1.32)
    const [x, h, z] = face.at(t, podium, -1.14)
    g.cyl(0x74624c, x, h + 1.62, z, 0.076, 2.24, 0, 0, 6)
    g.oval(0x53653d, x, h + 2.48, z, 1.14, 1.38, 0.877, 0, i, 0, true)
  }
}
