// What a vehicle stands up to. Every vehicle has 100 health; what differs is
// how much of a blow reaches it.
//
// Measured against real ones where that plays well (docs/vehicle-damage.md has
// the sources and what each number comes to in the game). Real cars shrug off
// bodies, fists and small arms far better than the first version of this did,
// and walls far worse: one crash at 40 mph ends a real car, and here costs it
// a fifth of its health.

/** What did the damage: a crash; a body run over, or a bin; the hands of the
 * infected; one of the big ones; bullets and tools; a blast. Anything else
 * (fire, falls, flying into a roof) is counted in full. */
export type Cause = 'crash' | 'ram' | 'blow' | 'beast' | 'shot' | 'blast' | 'other'

// A crash costs this much per (m/s)², as energy does: a bump in a car park is
// nothing, twice the speed is four times the harm. A body run over costs this
// much, and so does each bin, bench or stop knocked flat.
export const impact = { crash: 0.06, ram: 1.2, fixture: 0.6 }

type Toughness = {
  /** Kilograms, laden: in a crash between two, the lighter one gets the worst of it. */
  mass: number
} & Record<Exclude<Cause, 'other'>, number>
// prettier-ignore
const rows: Record<string, [mass: number, crash: number, ram: number, blow: number, beast: number, shot: number, blast: number]> = {
  'E-scooter':         [   95, 3.2,  1.5,  0.8,  1,    0.5,  1.2],
  Bike:                [   95, 2.6,  1.5,  0.8,  1,    0.5,  1.2],
  Pedicab:             [  250, 2.2,  1.5,  0.6,  1,    0.45, 1.1],
  'Golf cart':         [  500, 1.6,  1.3,  0.4,  1,    0.35, 1.1],
  Sedan:               [ 1600, 1,    1,    0.2,  0.7,  0.2,  1],
  'Tesla Model 3':     [ 1850, 1,    1,    0.2,  0.7,  0.2,  1],
  'Tesla Model Y':     [ 2000, 1,    1,    0.2,  0.7,  0.2,  1],
  Cybercab:            [ 1300, 1,    1,    0.2,  0.7,  0.2,  1],
  Waymo:               [ 2200, 1,    1,    0.2,  0.7,  0.2,  1],
  Zoox:                [ 2400, 1,    1,    0.2,  0.7,  0.2,  1],
  'Police cruiser':    [ 2100, 0.85, 0.85, 0.18, 0.65, 0.18, 0.9],
  Pickup:              [ 2400, 0.85, 0.8,  0.17, 0.65, 0.17, 0.85],
  'State trooper SUV': [ 2700, 0.8,  0.8,  0.17, 0.65, 0.16, 0.85],
  Cybertruck:          [ 3100, 0.8,  0.8,  0.17, 0.65, 0.12, 0.8],
  'City bus':          [13500, 0.6,  0.5,  0.1,  0.4,  0.07, 0.45],
  'Fire truck':        [18000, 0.55, 0.45, 0.09, 0.4,  0.07, 0.4],
  Kayak:               [  110, 2,    1.5,  0.6,  1,    0.5,  1.2],
  'Pontoon boat':      [ 1100, 1.2,  1,    0.3,  1,    0.3,  1],
}
export const toughness: Record<string, Toughness> = Object.fromEntries(
  Object.entries(rows).map(([name, [mass, crash, ram, blow, beast, shot, blast]]) => [
    name,
    { mass, crash, ram, blow, beast, shot, blast },
  ])
)
// Aircraft are as they were: what they fall to is flying, not the street.
const plain: Toughness = { mass: 1500, crash: 1, ram: 1, blow: 1, beast: 1, shot: 1, blast: 1 }
const of = (name: string) => toughness[name] ?? plain

/** How much of a blow of this kind reaches this vehicle. */
export const share = (name: string, cause: Cause) => (cause === 'other' ? 1 : of(name)[cause])

/** Damage of driving into something at this speed (m/s), before the
 * vehicle's own share. `square`: how squarely, the sine of the angle to it.
 * `other`: what was hit, if that can give way. */
export function crashed(name: string, speed: number, square = 1, other?: string) {
  const { mass } = of(name),
    theirs = other === undefined ? Infinity : of(other).mass
  // Two bodies that stay together after: each loses speed as the other is heavy.
  const lost = speed * Math.max(grazed, square) * (theirs === Infinity ? 1 : theirs / (mass + theirs))
  return impact.crash * lost * lost
}
// Even a scrape takes the mirror off.
const grazed = 0.2
