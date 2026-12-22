import { courtsGround, courtsId } from './civilCourtsPlan'
import { policeGround, policeId } from './policeHqPlan'
import type { World } from './world'

// The raised entrance courts of the police headquarters and the civil courts
// stand over the street's own grade. The walkers' ground and the drawn ground
// both pass through here, so feet and paving agree.
export const hasGuarded = (world: World) => world.buildings.some((b) => b.id === courtsId || b.id === policeId)
export const byCourts = (x: number, z: number) => x > -330 && x < -215 && z > -690 && z < -560
export const byPolice = (x: number, z: number) => x > 495 && x < 535 && z > 765 && z < 815
export function guardedGround(x: number, z: number, h: number) {
  if (byCourts(x, z)) return courtsGround(x, z, h)
  if (byPolice(x, z)) return policeGround(x, z, h)
  return h
}
