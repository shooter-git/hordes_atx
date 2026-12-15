import { avenue } from './avenuePlan'
import { bicycleDocks } from './fourthWalk'
import type { Fixture } from './furniture'
import type { Batch, V } from './mesh'
import layout from './data/secondStreet.json'

type Ground = (x: number, z: number) => number
const a = 0.306
// 200 block design registration. The paired sets face one another,
// leaving the walking strip between the tree wells and building edge.
export const secondCanopy = layout.canopy.map(
  ([u, v, h, r]) => [...avenue(u, v), h, r, 0] as [number, number, number, number, number]
)
export const secondSites: [Fixture['kind'], number, number, number, ...number[]][] = []
for (const benches of [layout.benchEast, layout.benchWest])
  benches.forEach(([u, v], i) => secondSites.push(['bench', u, v, a + (i % 2 ? Math.PI : 0), 4, 1, 2]))
for (const [u, v] of [...layout.rackEast, ...layout.rackWest]) secondSites.push(['rack', u, v, a])
for (const [u, v] of layout.bins) {
  secondSites.push(['bin', u, v - 0.41, a], ['bin', u, v + 0.41, a])
}
secondSites.push(['rack', 17.22, 1227.64, a])
export const secondDocks = layout.docks.map(([u, v]) => [u, v] as const)

export function secondWalk(g: Batch, lights: Batch, grade: Ground) {
  function pt(u: number, v: number, h: number): V {
    const [x, z] = avenue(u, v)
    return [x, grade(x, z) + h, z]
  }
  function box(c: number, u: number, v: number, h: number, width: number, depth: number, t: number) {
    g.box(c, ...pt(u, v, h), width, t, depth, -a)
  }
  bicycleDocks(secondDocks, g, lights, grade, -1, [0, 2, 3, 5, 8, 10, 12, 14])
  const steel = 0x464949
  // The depot marker faces the trail along Third. Raised casting
  // and relief bands keep the plaque readable as a silhouette at dusk.
  const u = -65.17,
    v = 1116.59
  g.cyl(steel, ...pt(u, v, 0.93), 0.05, 1.65, 0, 0, 9)
  box(steel, u, v, 1.86, 0.82, 0.058, 0.89)
  box(0xc2bda9, u, v - 0.034, 1.86, 0.77, 0.022, 0.85)
  box(0x373c3a, u, v - 0.049, 1.85, 0.71, 0.014, 0.79)
  for (let j = 0; j < 12; j++)
    box(
      0xb3ad99,
      u,
      v - 0.058,
      2.09 - 0.049 * j,
      j === 0 ? 0.35 : j === 11 ? 0.28 : 0.59,
      0.012,
      j === 0 ? 0.027 : 0.013
    )
  g.cyl(0xc2bda9, ...pt(u, v - 0.057, 2.18), 0.059, 0.02, Math.PI / 2, -a, 10)
  for (const [x, z] of layout.utilityCovers) {
    g.cyl(steel, ...pt(x, z, 0.19), 0.31, 0.038, 0, 0, 18)
    g.cyl(0x6f6d65, ...pt(x, z, 0.214), 0.265, 0.013, 0, 0, 16)
    for (let i = -2; i <= 2; i++) box(steel, x, z + i * 0.074, 0.223, 0.4, 0.021, 0.006)
  }
  const [p, q] = layout.utilityBox
  box(0x60635b, p, q, 0.307, 0.86, 0.82, 0.32)
  box(0xa6a69b, p, q, 1.08, 0.75, 0.72, 1.28)
  box(0x77786e, p, q, 1.74, 0.79, 0.77, 0.052)
  for (let j = 0; j < 6; j++) box(steel, p + 0.379, q, 1.45 - j * 0.054, 0.018, 0.43, 0.022)
  // Low mixed planting on the former east parking bays. Leave a break
  // around each measured tree so the trunk is visible above the mulch.
  for (let j = 0; j < 30; j++)
    for (let i = 0; i < 4; i++) {
      const x = -27.55 + i * 1.1 + 0.13 * Math.cos(j * 7 + i),
        z = 1125.51 + j * 0.61 + 0.12 * Math.sin(i * 3 + j)
      if (layout.treesEast.some(([u, v]) => Math.hypot(u - x, v - z) < 0.77) || (z > 1142.0 && i > 1))
        continue
      const l = (j + 3 * i) % 5
      g.oval(
        [0x536138, 0x748250, 0x535e3c, 0x67733d, 0x889050][l],
        ...pt(x, z, 0.415),
        0.46,
        0.24 + 0.026 * l,
        0.39,
        0.25 * Math.sin(j),
        a,
        0.32 * Math.cos(i + j),
        true
      )
    }
}
