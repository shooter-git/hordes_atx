import { centre, type Frame, lake, lakeDeck, road } from './unionPlan'

// Who has strayed on to the Union Pacific's line and what lies there
// (src/unionPlan.ts): x, z and about the level.
type Spot = [x: number, z: number, y: number]
const on = (f: Frame, s: number, y: number, d = centre): Spot => {
  const [x, z] = f.at(s, d)
  return [Math.round(x * 10) / 10, Math.round(z * 10) / 10, y]
}

/** The Amtrak station's number, whose line it is. */
export const beside = '222269'

/** Along the bend over the painted wall, on both bridges, on the bank by the golf course. Taken from the infected of the streets round it. */
export const crowd: Spot[] = [
  [-1291, 757, 13], [-1281, 797, 13.2], [-1283.5, 846, 13.8],
  on(lake, 48, lakeDeck), on(lake, 139, lakeDeck), on(lake, 236, lakeDeck, -0.4), on(lake, 322, lakeDeck, -2),
  [-1496, 1272, 13.9], [-1550, 1379, 13.3], [-1595.5, 1467, 12.9],
  on(road, 14, 13.2), [-1660.5, 1594.5, 13.4],
]
/** Not from Auditorium Shores, which ends elsewhere where the park is there. */
export const districts = ['Seaholm', 'South First']

/** By the rail that waits to be laid, and halfway over the lake, where someone kept watch. */
export const finds: [id: string, name: string, ...Spot][] = [
  ['rail:bend', 'Crowbar', -1282.8, 806, 13.3],
  ['rail:watch', 'Crossbow', ...on(lake, 202, lakeDeck, 0.4)],
]
export const ammo: [id: string, ...Spot][] = [['rail:ammo', ...on(lake, 205, lakeDeck, -2.9)]]
