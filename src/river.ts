import { windowBox } from './windowGrid'
import { Batch, type V } from './mesh'
import type { Building } from './world'

// 80 Red River. Preserve the City perimeter for the base. The inset and
// balcony details are inferred from the river photos, not surveyed levels.
export function riverTower(b: Building, y: number, g: Batch) {
  const base = 30.5,
    crown = 5.2
  const x = -28,
    z = 1625,
    theta = 0.283
  const c = Math.cos(theta),
    s = Math.sin(theta)
  const at = (a: number, h: number, d: number): V => [x + c * a - s * d, y + h, z + s * a + c * d]
  const block = (color: number, a: number, h: number, d: number, w: number, t: number, l: number) =>
    g.box(color, ...at(a, h, d), w, t, l, -theta)
  const pitch = (b.h - base - crown) / 41
  const blue = 0x37596b,
    trim = 0xcbd4d2,
    shadow = 0x1f3746
  block(blue, 0, base + pitch * 20.5, 0, 26, pitch * 41, 53)
  windowBox(g, 41, 587)
  block(0x2d4553, 1.7, b.h - crown / 2, 0, 19, crown, 33)
  block(trim, 1.7, b.h - 0.43, 0, 20, 0.86, 34)
  for (const side of [-1, 1]) {
    for (let i = -11; i <= 11; i++) {
      const accent = i % 4 === 0
      block(
        accent ? trim : 0x759eae,
        13 * side,
        base + pitch * 20.5,
        2.32 * i,
        accent ? 0.84 : 0.29,
        pitch * 41,
        accent ? 0.42 : 0.16
      )
    }
    for (let i = -5; i <= 5; i++)
      block(i % 3 ? 0x7399ae : trim, i * 2.36, base + pitch * 20.5, 26.5 * side, 0.24, pitch * 41, 0.44)
  }
  for (let i = 0; i <= 41; i++) {
    const level = base + i * pitch
    block(i % 4 === 0 ? trim : 0x97b2bd, 0, level, 0, 26.7, 0.27, 53.7)
    for (const side of [-1, 1]) {
      const end = side * 18
      block(trim, 13.98 * side, level, end, 2.29, 0.28, 16.5)
      if (i < 41) block(shadow, 14.96 * side, level + 0.64, end, 0.13, 0.88, 16.5)
    }
  }
  return base
}
