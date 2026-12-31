// The light somebody carries on their head: when it burns, how far off it is
// seen, and what a press does about it. The rules, the words and the picture
// all read it from here.
import type { Command, Player } from './sim'

/** Dark from about here until the sun is up again. */
export const dark = 18.5,
  sunrise = 6.5
export const afterDark = (hours: number) => {
  const h = hours % 24
  return h >= dark || h < sunrise
}

export const goggles = 'Night vision goggles'
/** How far off a lit headlamp is seen, with the grid and without; what they notice of someone anyway; and what seeing it does. */
export const beacon = { lit: 55, out: 78, plain: 31, cone: 0.73, every: 30, alert: 7, again: 3 }

/** Whether the headlamp may burn. How brightly is up to how dark it is. Indoors it always does. */
export const lampOn = (p: Pick<Player, 'unlit' | 'goggles' | 'inside'>) => p.goggles !== 'down' && (!p.unlit || !!p.inside)

/**
 * How far it is seen by one whose direction from the lamp makes the cosine `c` with the way it points.
 * `plain`: what they notice without it. `ease`: 0 to 1, how much of the rest counts yet.
 */
export const seenFrom = (plain: number, most: number, c: number, ease = 1) =>
  plain + Math.max(0, most - plain) * ease * (c > beacon.cone ? 1 : c > 0 ? 0.35 + (0.65 * c) / beacon.cone : Math.max(0, 0.35 + 1.75 * c))

/** What a press asks for, said as the state wanted, so that a command carried out twice does no harm. */
export const asked = (p: Player, press: 'lamp' | 'goggles'): Command['head'] => {
  if (press === 'goggles') return p.goggles && (p.goggles === 'down' ? 'up' : 'down')
  if (p.goggles === 'down') return 'lit'
  return p.inside ? undefined : p.unlit ? 'lit' : 'out'
}
/** The one button of a touch screen: what it would do now, or nothing to offer. */
export const offered = (p: Player): Command['head'] => {
  if (p.goggles === 'down') return 'lit'
  if (p.inside || p.unlit) return p.goggles ? 'down' : p.inside ? undefined : 'lit'
  return 'out'
}
