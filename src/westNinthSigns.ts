import { avenue } from './avenuePlan'
import { wall } from './frontage'
import type { Ground } from './lavacaDetails'
import type { Batch } from './mesh'
import { peaseSignArt } from './peaseSigns'
import { lettering } from './rioLetters'
import { terracePosts } from './westNinthStreet'
import { drawTenthSigns } from './westTenthSigns'

// Keep the existing multi-face stop at West and Ninth and the earlier
// splitter signs. Asset locations 808139 and 808332 are only 43 cm apart.
const sites = [
  [757099, -737.71, 444.51, 7, 'flag'],
  [757101, -758.55, 444.18, 2, 'stopAhead'],
  [757837, -827.28, 354.73, 5, 'left'],
  [757839, -827.61, 389.08, 5, 'stopAhead'],
  [757856, -815.11, 414.2, 4, 'stopAhead'],
  [757857, -814.98, 432.19, 1, 'left'],
  [780487, -828.5, 377.75, 2, 'right'],
  [808139, -725.64, 400.59, 1, 'left'],
  [821753, -815.15, 425.26, 0, 'flag'],
] as const
const service = [
  [757106, -771.11, 444.04, 4, -1],
  [810826, -784.81, 444.27, 3, 1],
  [757213, -766.62, 458.99, 3, -1],
] as const
export function westNinthSignPosts() {
  return [...sites, ...service]
    .map(([, u, v]) => {
      const [x, z] = avenue(u, v)
      return { x, z, r: 0.08 }
    })
    .concat(terracePosts())
}

export function westNinthSigns(g: Batch, h: Ground) {
  drawTenthSigns(g, h, sites)
  for (const [, u, v, bearing, direction] of service) {
    const p = avenue(u, v),
      [x, z] = p
    const base = h(x, z) + 0.082,
      angle = (bearing * Math.PI) / 4
    const f = wall(g, p, [x - Math.cos(angle), z - Math.sin(angle)], base + 2.53)
    g.cyl(0x949c99, x, base + 1.41, z, 0.031, 3.04, 0, 0, 7)
    g.cyl(0x656b67, x, base + 0.028, z, 0.062, 0.147, 0, 0, 7)
    const ink = 0x205644,
      white = 0xf6f6ee
    f.box(0x858d8d, 0, 0, 0.036, 0.526, 0.75, 0.03)
    f.plate(white, 0, 0, 0.054, 0.51, 0.73)
    f.plate(ink, 0, 0.25, 0.058, 0.49, 0.18)
    lettering(f, '15 MIN', 0, 0.25, 0.064, 0.074, white)
    lettering(f, 'CUSTOMER', 0, 0.08, 0.062, 0.058, ink)
    lettering(f, 'SERVICE', 0, -0.024, 0.062, 0.063, ink)
    lettering(f, 'ZONE', 0, -0.138, 0.062, 0.072, ink)
    const { stroke } = peaseSignArt
    for (const y of [-0.323, -0.207]) stroke(f, 0.092 * direction, y, 0.171 * direction, -0.265, 0.033)
    stroke(f, -0.159 * direction, -0.265, 0.145 * direction, -0.265, 0.033)
  }
}
