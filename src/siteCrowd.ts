import { at, deck, floor } from './worksPlan'

// Who is left at the convention center's dig and at Downtown Station, and what
// lies there (src/worksPlan.ts, src/railPlan.ts): x, z and about the level.
type Spot = [x: number, z: number, y: number]
const spot = (u: number, v: number, y: number = floor): Spot => {
  const [x, z] = at(u, v)
  return [Math.round(x * 10) / 10, Math.round(z * 10) / 10, y]
}

/** The old hall, whose number the dig keeps. */
export const beside = '655736'

/** Among the columns, on the ramp, up on the deck, on the platform and in the train. Taken from the infected of the streets round it. */
export const crowd: Spot[] = [
  spot(-10, -14), spot(30, -100), spot(66, -44), spot(-50, 44), spot(8, 30), spot(84, 36), spot(-40, 102), spot(-54, 128), spot(43, 30, -0.4),
  spot(-60, 82, deck), spot(-34, 126, deck), spot(66, -148.6, 12.6), spot(24, -149, 13), spot(66, -145.2, 12.5), spot(88, -145.2, 12.3),
]
export const districts = ['Convention Center', 'Rainey']

/** Finds with names of their own, so that no other's changes: where the carpenters stopped, by the timber, and on a seat in the train. */
export const finds: [id: string, name: string, ...Spot][] = [
  ['site:deck', 'Nail gun', ...spot(-46, 110, deck)],
  ['site:timber', 'Sledgehammer', ...spot(-6, -70)],
  ['site:train', 'Flare gun', ...spot(79, -145.2, 12.4)],
]
/** Under the deck, by the stair. */
export const ammo: [id: string, ...Spot][] = [['site:ammo', ...spot(-27, 72)]]
/** The foreman's truck, at the foot of the ramp from Cesar Chavez. */
export const cart = [['site:truck', 'Pickup', ...spot(30, 14).slice(0, 2), 0.9]]
