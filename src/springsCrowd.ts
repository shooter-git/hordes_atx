import { house } from './springsPlan'

// Who came for the last swim at Barton Springs, and what lies there
// (src/springsPlan.ts): x, z and about the level of the floor or the water.
type Spot = [x: number, z: number, y: number]
const room = (a: number, b: number): Spot => [...house(a, b), 7.7]

/** A building of the park's own that tells that the park is joined: the theater on the hillside beside the pool. */
export const beside = '420544'

/** On the walks, the lawns and the dam, in the water, in the bathhouse, by the gate and at the train. Taken from the park's own infected. */
export const crowd: Spot[] = [
  [-2900, 1183.4, 2], [-2990, 1210, 2.2], [-2935, 1181.6, 6], [-2979, 1196.6, 4.5], [-2884, 1217, 2.1], [-2904, 1232, 5], [-2823.3, 1200, 2.1],
  [-2890, 1199, 0.9], [-2935, 1208, 0.9], [-3050, 1235, 1.2],
  room(29, 9), room(50.4, 8), room(10, 11.2), room(72.4, 21.9), room(52.8, 20.4), [-2966, 1160.4, 7], [-2898, 1141.6, 7.2],
]
export const districts = ['Zilker']

/** Finds with names of their own, so that no other's changes: in the guards' room, on the shelf under the cliff, where the divers leave the board. */
export const finds: [id: string, name: string, ...Spot][] = [
  ['springs:guards', 'Fire axe', ...room(56.6, 29.6)],
  ['springs:cliff', 'Compound bow', -3069.6, 1254.8, 5.2],
  ['springs:board', 'Pipe bomb', -2966.4, 1223.2, 2],
]
/** In the far corner of the west court. */
export const ammo: [id: string, ...Spot][] = [['springs:ammo', ...room(1.1, 16.8)]]
/** What the guards drove round in, by the kerb. */
export const cart = [['springs:cart', 'Golf cart', -2993, 1156.4, 1.55]]
