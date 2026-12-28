import type { Zombie } from './sim'

// Things thrown to draw a crowd to where they land. The throw itself is quiet:
// it is the bang that is heard, and where it is heard from.
export type Decoy = 'bomb' | 'crackers'
export const decoys: Record<string, { kind: Decoy; fuse: number }> = {
  // It lies there ticking, and then it goes off.
  'Pipe bomb': { kind: 'bomb', fuse: 3.5 },
  // One burst as it lands, and then the rest of the box for a while.
  Fireworks: { kind: 'crackers', fuse: 0 },
}
export const calls = { bomb: { radius: 35, time: 3.5 }, crackers: { radius: 160, time: 9 } }
// Small bangs among whoever has gathered round: a sting, not a kill. The whole
// box together does less than the health of a walker (90).
export const snap = { every: 30, reach: 2.6, damage: 4 }
// How far a throw and a burst are heard.
export const quiet = 7
export const heard: Record<string, number> = { 'Pipe bomb': 140, 'Propane tank': 140, Fireworks: 140, Molotov: 45 }
// So loud that it turns heads even close to somebody, down to this far off.
const lured = 2.6
/** Whether something else has this one's attention more than a person at this distance. */
export const turned = (m: Pick<Zombie, 'drawn'>, distance: number) => !!m.drawn && distance > (m.drawn > 1 ? lured : 12)
