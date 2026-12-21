import { avenue } from './avenuePlan'
import { wall } from './frontage'
import type { Ground } from './lavacaDetails'
import { lettering } from './rioLetters'
import type { Batch } from './mesh'
import type { Point } from './world'

// City roadway sign inventory. Only the missing payment types are added.
// Keep the native coordinates of the existing W 11th posts in blades.json.
export const grangerPosts: Point[] = [
  avenue(-373.71, 143.06), // 757484/85, opposing flag faces
  avenue(-374.72, 162.48), // 844788
  avenue(-374.88, 184.24), // 844789
  avenue(-374.84, 226.24), // 844822
]
export const grangerPanels: Point[] = [
  [-416.1, 108],
  [-403.2, 112.5],
  [-371.2, 122.6],
] // 849490, 68115, 849489
const silver = 0xa6aaa7,
  paper = 0xe3e7df,
  green = 0x166247

// Facing follows the inventory, clockwise from north. P and PAY are
// original symbols. Omit all service branding, text numbers and codes.
export function paymentPanel(g: Batch, p: Point, y: number, a: number, arrow: number, flag = false) {
  const f = wall(g, p, [p[0] - Math.cos(a), p[1] - Math.sin(a)], y)
  const w = flag ? 0.61 : 0.381,
    h = flag ? 0.457 : 0.533
  f.plate(silver, 0, 0, 0.044, w, h)
  f.plate(paper, 0, 0, 0.048, w - 0.01, h - 0.01)
  f.plate(green, 0, flag ? 0 : 0.078, 0.051, w - 0.033, flag ? h - 0.035 : 0.338)
  lettering(f, 'P', 0, flag ? 0 : 0.078, 0.056, flag ? 0.325 : 0.24, paper)
  if (flag) return
  f.plate(green, 0, -0.17, 0.055, 0.204, 0.024)
  for (const s of [-1, 1]) {
    if (arrow && s !== arrow) continue
    const k = g.pos.length / 3
    for (const [x, z] of [
      [0.157, -0.17],
      [0.08, -0.219],
      [0.08, -0.121],
    ])
      g.vertex(...f.at(x * s, z, 0.056), green)
    g.idx.push(k, k + 1, k + 2)
  }
}
export function grangerStreet(g: Batch, grade: Ground, _light: Batch) {
  for (const [i, p] of grangerPosts.entries()) {
    const y = grade(...p) + 0.12
    g.cyl(silver, p[0], y + 1.303, p[1], 0.034, 2.906, 0, 0, 7)
    if (i === 0) {
      for (const a of [Math.PI / 4, (5 * Math.PI) / 4]) paymentPanel(g, p, y + 2.5, a, 0, true)
      continue
    }
    const a = (3 * Math.PI) / 2
    paymentPanel(g, p, y + 2.464, a, i === 3 ? -1 : 0)
    const f = wall(g, p, [p[0] - Math.cos(a), p[1] - Math.sin(a)], y)
    f.plate(silver, 0, 1.982, 0.044, 0.254, 0.381)
    f.plate(paper, 0, 1.982, 0.048, 0.24, 0.367)
    lettering(f, 'PAY', 0, 2.059, 0.054, 0.063, green)
    for (let j = 0; j < 4; j++) f.plate(green, 0, 1.982 - 0.038 * j, 0.054, 0.15 + 0.03 * (j % 2), 0.014)
  }
  for (const [i, p] of grangerPanels.entries())
    paymentPanel(g, p, grade(...p) + 2.026, 3.439, i === 2 ? -1 : 1)
}
