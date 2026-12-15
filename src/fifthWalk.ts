import { avenue } from './avenuePlan'
import type { Batch, V } from './mesh'
import type { Fixture } from './furniture'

// Keep hand-seated furniture in the same reservation list as the automatic
// inventory. Positions in avenue metres, with bench backs towards the shops.
const across = 0.306
const along = across + Math.PI / 2
export const fifthSites: [Fixture['kind'], number, number, number, ...number[]][] = [
  ['bench', -47.14, 819.62, along, 4, 1, 3],
  ['bench', -47.14, 821.73, along, 4, 1, 3],
  ['bin', -59.4, 790.42, across],
  ['bin', -162.08, 879.7, along],
  ['rack', -162.08, 877.13, along],
  ['rack', -143.41, 789.98, across],
  ['rack', -125.84, 790.1, across],
]
for (const u of [-88.32, -87.18, -86.04]) fifthSites.push(['rack', u, 790.17, across])
for (const v of [826.13, 827.27]) fifthSites.push(['rack', -163.16, v, along])
for (const v of [824.05, 825.18, 828.17, 829.3]) fifthSites.push(['rack', -177.85, v, along])
export const coloradoTree = avenue(-162.07, 874.55)

// The property and leasing photographs show steel planters, a street
// terrace, wood seats and strings of lights. Spacing is approximate.
export function fifthWalk(id: string, g: Batch, lights: Batch, grade: (x: number, z: number) => number) {
  if (id !== '505100' && id !== '569132') return
  function point(u: number, v: number, h: number): V {
    const [x, z] = avenue(u, v)
    return [x, grade(x, z) + 0.12 + h, z]
  }
  function box(color: number, u: number, v: number, h: number, w: number, d: number, height: number) {
    g.box(color, ...point(u, v, h), w, height, d, -across)
  }
  const steel = 0x394444,
    wood = 0xb48656
  function planter(u: number, v: number, w: number, d: number) {
    box(steel, u, v, 0.294, w, d, 0.664)
    box(0x7e8378, u, v, 0.61, w + 0.032, d + 0.032, 0.054)
    box(0x373126, u, v, 0.641, w - 0.055, d - 0.055, 0.023)
    // Taper each blade to its own point. Vary the bend within clumps.
    for (let k = 0; k < 18; k++) {
      const a = u + 0.39 * Math.sin(2.41 * k) * w,
        b = v + 0.38 * Math.cos(1.71 * k) * d
      for (let j = 0; j < 7; j++) {
        const theta = j * 2.4 + k
        const x = Math.cos(theta) * 0.037,
          z = Math.sin(theta) * 0.037
        const h = 0.9 + 0.34 * Math.cos(theta * 0.67) ** 2
        const base = g.pos.length / 3
        const color = [0x637133, 0x87934c, 0x435831, 0x9b9944][(k + j) % 4]
        for (const p of [
          point(a - x, b - z, 0.635),
          point(a + x, b + z, 0.635),
          point(a - 5 * z, b + 5 * x, h),
        ])
          g.vertex(...p, color)
        g.idx.push(base, base + 1, base + 2, base, base + 2, base + 1)
      }
    }
  }
  if (id === '569132') {
    for (const u of [-65, -67.32, -76.32]) planter(u, 790.32, 2.19, 0.64)
    for (const v of [800.33, 802.65, 811.6]) planter(-46.72, v, 0.62, 2.19)
    return
  }
  for (const v of [804, 808.68]) {
    planter(-23.65, v, 2.4, 0.52)
    for (let i = 0; i < 6; i++)
      box(wood, -23.65, v + (v < 806 ? 0.51 : -0.51) + 0.068 * (i - 2.5), 0.432, 2.36, 0.061, 0.068)
    for (const u of [-24.62, -22.68]) box(steel, u, v + (v < 806 ? 0.51 : -0.51), 0.2, 0.09, 0.37, 0.445)
    for (const u of [-24.32, -23.04]) {
      const t = v + (v < 806 ? 1.21 : -1.21)
      box(0x706558, u, t, 0.045, 0.344, 0.344, 0.144)
      box(0x93978b, u, t, 0.37, 0.082, 0.082, 0.73)
      for (const side of [-1, 1]) box(0xd8c7a9, u + side * 0.169, t, 0.735, 0.333, 0.7, 0.045)
    }
  }
  for (const [u, v] of [
    [-24.5, 810.43],
    [-24.18, 824.06],
    [-23.45, 840.3],
  ]) {
    for (let i = 0; i < 32; i++) {
      const a = i * 2.4
      lights.box(
        0xffcc81,
        ...point(u + 0.21 * Math.cos(a), v + 0.21 * Math.sin(a), 1.31 + 0.051 * i),
        0.038,
        0.04,
        0.038
      )
    }
  }
}
