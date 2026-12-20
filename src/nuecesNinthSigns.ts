import { avenue } from './avenuePlan'
import { wall } from './frontage'
import type { Ground } from './lavacaDetails'
import type { Batch } from './mesh'
import { lettering } from './rioLetters'
import { drawTenthSigns, yieldFace } from './westTenthSigns'

// One City asset number per support. Street blades 757091–94 share
// the all-way stop, whose inventory point was just inside the lane.
const stop = [757089, -698.98, 444.96, 7, 'stop'] as const
const sites = [
  stop,
  [757087, -694.22, 445.12, 4, 'right'],
  [757084, -681.26, 445.21, 4, 'left'],
  [757081, -669.08, 445.4, 4, 'right'],
  [757078, -640.98, 445.64, 7, 'flag'],
  [64402, -617.49, 445.77, 4, 'left'],
  [64399, -610.14, 420.44, 1, 'flag'],
  [68998, -610, 364.04, 6, 'left'],
  [757754, -716.66, 359.99, 5, 'cross'],
  [757756, -718.46, 368.5, 7, 'left'],
  [757758, -719.07, 380.08, 5, 'stopAhead'],
  [757759, -719.7, 420.02, 5, 'flag'],
  [757766, -704.42, 369.7, 2, 'right'],
  [757768, -704.7, 377.58, 5, 'flag'],
  [757770, -704.68, 390.26, 1, 'left'],
  [844698, -707.49, 363.94, 4, 'cross'],
] as const
const service = [
  [845595, -609.93, 403.66],
  [845596, -609.91, 409.81],
] as const

export function nuecesNinthSignPosts() {
  return [...sites, ...service].map(([, u, v]) => {
    const [x, z] = avenue(u, v)
    return { x, z, r: 0.08 }
  })
}

export function nuecesNinthSigns(g: Batch, h: Ground) {
  drawTenthSigns(g, h, sites)
  // Asset 844699 shares the existing mapped Rio Grande blade support.
  const south = avenue(-706.21, 358.58)
  yieldFace(wall(g, south, [south[0] + 1, south[1]], h(...south) + 2.612))
  const [, u, v] = stop
  const p = avenue(u, v)
  const [x, z] = p
  const top = h(x, z) + 3.21
  g.cyl(0x919996, x, top - 0.04, z, 0.032, 0.78, 0, 0, 7)
  for (const [j, name] of ['RIO GRANDE ST', 'W 9TH ST'].entries()) {
    const length = name.length * 0.118 + 0.16
    for (const side of [0, 1]) {
      const angle = 0.306 + ((1 - j) * Math.PI) / 2 + side * Math.PI
      const f = wall(g, p, [x - Math.cos(angle), z - Math.sin(angle)], top + j * 0.317)
      if (!side) f.box(0xe8ece3, 0, 0, 0, length, 0.284, 0.066)
      f.plate(0x1b5142, 0, 0, 0.034, length - 0.034, 0.255)
      lettering(f, name, 0, 0, 0.037, 0.118, 0xf3f2e6)
    }
  }
  for (const [, u, v] of service) {
    const p = avenue(u, v),
      [x, z] = p
    const base = h(x, z) + 0.082
    const f = wall(g, p, [x - 1, z], base + 2.53)
    g.cyl(0x929897, x, base + 1.41, z, 0.031, 3.02, 0, 0, 7)
    g.cyl(0x656b67, x, base + 0.034, z, 0.062, 0.158, 0, 0, 7)
    f.box(0x8f9896, 0, 0, 0.035, 0.53, 0.728, 0.03)
    f.plate(0xf6f6ee, 0, 0, 0.053, 0.514, 0.71)
    const ink = 0x205644
    f.plate(ink, 0, 0.239, 0.056, 0.491, 0.191)
    lettering(f, '15 MIN', 0, 0.241, 0.061, 0.075, 0xf6f6ee)
    lettering(f, 'CUSTOMER', 0, 0.063, 0.061, 0.058, ink)
    lettering(f, 'SERVICE', 0, -0.04, 0.061, 0.061, ink)
    lettering(f, 'ZONE', 0, -0.161, 0.061, 0.078, ink)
    f.plate(ink, 0, -0.294, 0.056, 0.472, 0.022)
  }
}
