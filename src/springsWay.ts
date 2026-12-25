import data from './data/springsRoutes.json'
import { inPool } from './springsGround'
import { waterline } from './springsPlan'
import { stepNet, type Footing, type Net, type Place } from './stepNet'

// The way for the infected at Barton Springs: round the fences, through the
// bathhouse, down the stairs, into the water and out of it again wherever the
// edge is low enough. pipeline/springs-routes.mjs lays the net.
const net = stepNet(data as unknown as Net, () => undefined)
export const { nodes, links } = net

/** One in the water lifts themself from its surface, not from where their feet are. */
export const swum = (world: Footing): Footing => ({
  ground: (x, z, level) => Math.max(world.ground(x, z, level), inPool(x, z) ? waterline : 0),
  blocked: (x, z, r) => world.blocked(x, z, r),
})
const lifted = ({ x, y, z }: Place) => ({ x, z, y: Math.max(y, inPool(x, z) ? waterline : 0) })
let last: { of: Footing; as: Footing } | undefined
export function springsWay(m: Place, target: Place, world: Footing) {
  if (m.x > -2760 || m.z < 1120) return
  if (last?.of !== world) last = { of: world, as: swum(world) }
  return net.way(lifted(m), lifted(target), last.as)
}
