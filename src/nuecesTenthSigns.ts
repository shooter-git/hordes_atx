import { avenue } from './avenuePlan'
import { wall } from './frontage'
import type { Ground } from './lavacaDetails'
import type { Batch } from './mesh'
import { lettering } from './rioLetters'
import { drawTenthSigns } from './westTenthSigns'

// Inventory location 757969 also carries two W 10TH ST blades. Keep
// them on that support, with no extra collision point in the crossing.
const yieldPost = [757969, -697.46, 337.41, 7, 'yield'] as const
const sites = [
  yieldPost,
  [68992, -609.46, 274.96, 5, 'stopAhead'],
  [844919, -609.49, 280.43, 0, 'flag'],
  [757956, -694.28, 350.76, 3, 'cross'],
  [757962, -661.99, 351.02, 3, 'flag'],
  [757973, -687.43, 337.34, 4, 'right'],
  [757979, -663.47, 337.39, 4, 'left'],
  [844772, -690.22, 337.38, 2, 'cross'],
] as const

export function nuecesTenthSignPosts() {
  return sites.map(([, u, v]) => {
    const [x, z] = avenue(u, v)
    return { x, z, r: 0.08 }
  })
}

export function nuecesTenthSigns(g: Batch, h: Ground) {
  drawTenthSigns(g, h, sites)
  const [, u, v] = yieldPost
  const p = avenue(u, v)
  const [x, z] = p
  const top = h(x, z) + 3.17
  g.cyl(0x919996, x, top - 0.207, z, 0.032, 0.43, 0, 0, 7)
  for (const heading of [1, 5]) {
    const angle = (heading * Math.PI) / 4
    const f = wall(g, p, [x - Math.cos(angle), z - Math.sin(angle)], top)
    if (heading === 1) f.box(0xe8ece3, 0, 0, 0, 1.47, 0.282, 0.066)
    f.plate(0x1b5142, 0, 0, 0.034, 1.436, 0.255)
    lettering(f, 'W 10TH ST', 0, 0, 0.037, 0.14, 0xf3f2e6)
  }
}
