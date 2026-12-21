import { avenue } from './avenuePlan'
import type { Ground } from './lavacaDetails'
import type { Batch } from './mesh'
import { westSeventhHillSupports } from './westSeventhHillPlan'
import { drawTenthSigns } from './westTenthSigns'

// One surveyed asset reference per location. Existing pay signs, street
// blades and the roundabout assemblies remain on their own earlier layers.
const hillSites = [
  [757013, -699.89, 662.25, 7, 'stop'],
  [757015, -730.83, 662.16, 7, 'left'],
  [757019, -767.1, 661.86, 7, 'flag'],
  [757034, -815.24, 624.52, 1, 'flag'],
  [757043, -815.87, 603.34, 1, 'left'],
  [757247, -719.68, 620.72, 1, 'flag'],
  [757276, -704.78, 643.97, 1, 'flag'],
  [757278, -705.57, 620.18, 5, 'right'],
  [767362, -719.64, 600.21, 2, 'right'],
  [767365, -720.17, 612.79, 2, 'left'],
  [840948, -815.35, 660.25, 1, 'cross'],
  [840956, -829.72, 655.82, 1, 'cross'],
  [840979, -816.08, 644.35, 5, 'left'],
  [846045, -738.04, 567.77, 0, 'right'],
] as const

export function westSeventhHillSignPosts() {
  return hillSites
    .map(([, u, v]) => {
      const [x, z] = avenue(u, v)
      return { x, z, r: 0.08 }
    })
    .concat(westSeventhHillSupports())
}

export function westSeventhHillSigns(g: Batch, ground: Ground) {
  drawTenthSigns(g, ground, hillSites, 0.29)
}
