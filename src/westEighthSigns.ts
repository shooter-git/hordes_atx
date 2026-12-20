import { westEighthBankPosts } from './westEighthStreet'
import { avenue } from './avenuePlan'
import { wall } from './frontage'
import type { Ground } from './lavacaDetails'
import type { Batch } from './mesh'
import { peaseSignArt } from './peaseSigns'
import { drawTenthSigns } from './westTenthSigns'

// City asset numbers. A two-sided crossing sign uses a single pole.
// Positions snapped to the nearest safe land-side edge at skewed corners.
const sites = [
  [13294, -719.75, 580.48, 4, 'cross'],
  [13300, -705.48, 582.53, 0, 'cross'],
  [13305, -696.46, 568.76, 2, 'cross'],
  [13310, -693.98, 553.28, 6, 'cross'],
  [13315, -704.22, 546.28, 4, 'cross'],
  [13320, -719.46, 544.8, 0, 'cross'],
  [13325, -733.6, 553.9, 2, 'cross'],
  [13331, -732.21, 568.38, 6, 'cross'],
  [757055, -750.5, 568.14, 7, 'school'],
  [757057, -749.2, 567.95, 3, 'right'],
  [757068, -723.65, 569.47, 7, 'yield'],
  [757154, -777.82, 553.76, 4, 'right'],
  [757164, -700.02, 553.82, 2, 'yield'],
  [757234, -719.54, 501.88, 1, 'flag'],
  [757246, -719.64, 546.79, 1, 'yield'],
  [757291, -705.28, 574.13, 5, 'yield'],
  [757295, -704.91, 515.48, 1, 'stopAhead'],
  [757300, -704.88, 501.98, 1, 'left'],
  [757312, -828.57, 492.48, 1, 'flag'],
  [757318, -828.94, 537.95, 5, 'left'],
  [757329, -815.02, 506.51, 1, 'flag'],
  [845929, -738.93, 554.12, 4, 'left'],
  [845968, -750.25, 553.92, 2, 'flag'],
] as const

const arrows = [
  [757160, -716.16, 562.52],
  [757161, -711.16, 564.74],
  [757162, -709.41, 559.93],
  [757163, -714.54, 558.4],
] as const
export function westEighthSignPosts() {
  return [...sites, ...arrows]
    .map(([, u, v]) => {
      const [x, z] = avenue(u, v)
      return { x, z, r: 0.08 }
    })
    .concat(westEighthBankPosts())
}

export function westEighthSigns(g: Batch, h: Ground) {
  // On Rio the grass verge drops below the sidewalk. Socket each
  // shaft through the coarse terrain while keeping the sign at eye level.
  drawTenthSigns(g, h, sites, 0.28)
  const { stroke } = peaseSignArt
  const [a, b] = avenue(-712.78, 561.26)
  for (const [, u, v] of arrows) {
    const p = avenue(u, v),
      [x, z] = p
    const y = h(x, z) + 0.214
    const f = wall(g, p, [x + z - b, z - x + a], y + 1.56)
    g.cyl(0x808b8a, x, y + 0.89, z, 0.037, 1.96, 0, 0, 8)
    g.cyl(0x555852, x, y + 0.033, z, 0.076, 0.172, 0, 0, 8)
    f.box(0x979e9e, 0, 0, 0.044, 1.25, 0.62, 0.038)
    f.plate(0xf0f0e7, 0, 0, 0.066, 1.224, 0.597)
    f.plate(0x1f2323, 0, 0, 0.07, 1.192, 0.56)
    for (const t of [-0.373, 0, 0.373]) {
      for (const j of [-1, 1]) stroke(f, t - 0.12, j * 0.222, t + 0.108, 0, 0.095, 0xf8f8ee, 0.074)
    }
  }
}
