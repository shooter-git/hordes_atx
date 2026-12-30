// Who is after a player: the one test the music, the calls and the footsteps
// share. It repeats the simulation's own (Simulation.think, `active`): anyone
// near enough comes, farther off for someone running and much farther for a
// motor, and so does anyone alerted by noise or by their neighbours. `alert`
// alone would miss everyone who has simply walked into view. A third of the
// walkers are dull (src/instinct.ts) and let you come much nearer on foot, and on
// somebody's very first run nearly all of them do for a while (`mercy` there).
import { dist } from './city'
import { calls, turned } from './decoys'
import { dull, dullness, mercy, minding, spared } from './instinct'
import { electric, fitted, type Lure, type Player, type Simulation, type State, type Zombie } from './sim'
import { gear } from './upgrades'

export const noticed = { walking: 31, running: 48, driving: 89, quiet: 31, crew: 0.12 }

/** How far off a player is noticed now, in metres. */
export function reachOf(p: Player, s: Simulation['state']) {
  const keen = 1 + noticed.crew * ((s.crew ?? 1) - 1)
  if (!p.vehicle) return (p.speed > 5 ? noticed.running : noticed.walking) * keen
  const v = s.vehicles.find((a) => a.id === p.vehicle)
  if (v && fitted(v, 'silencer')) return gear.silencer.hearing * keen
  if (v && electric.has(v.name)) return gear.electric.hearing * keen
  if (v?.bag && v.bag.flame < 0.1 && !(v.bag.fans && v.bag.fans.spin > 0.1)) return noticed.quiet * keen
  return noticed.driving * keen
}

/** How far off one of them is to be heard or feared: from a high roof the whole street is a long way down. */
export const away = (m: Pick<Zombie, 'x' | 'y' | 'z'>, p: Pick<Player, 'x' | 'y' | 'z'>) => Math.hypot(m.x - p.x, m.y - p.y, m.z - p.z)

type One = Pick<Zombie, 'id' | 'kind' | 'x' | 'z' | 'hp' | 'inside' | 'alert' | 'meal' | 'roused' | 'trek' | 'act'>
/** Whether this one is after them. `reach` is `reachOf` the player, `run` the run they are in, which may have begun quietly. */
export const hunting = (m: One, p: Pick<Player, 'x' | 'z' | 'inside'> & Partial<Pick<Player, 'vehicle' | 'speed'>>, reach: number, run?: Pick<State, 'tick' | 'truce' | 'pace'>) => {
  const d = dist(m, p)
  return (
    m.hp > 0 &&
    m.inside === p.inside &&
    (m.alert > 0 ||
      (m.act !== 'heed' && !(run && spared(run, m)) && d < reach * (run ? mercy(run, d) * (run.pace?.lull ?? 1) : 1) * minding(run ?? {}, m, p.vehicle ? 9 : (p.speed ?? 0)) * (!p.vehicle && dull(m) ? dullness : 1)))
  )
}

const louder = new Set<string>(['speaker', 'flare', 'show'])
/**
 * Whether something louder than a person `d` metres off has this one's mind, so
 * that it has yet to see them (`turned` in src/decoys.ts). A friend's page is
 * told of the lures, not of who heeds them.
 */
export const distracted = (m: Pick<Zombie, 'x' | 'z' | 'inside' | 'drawn'>, d: number, lures: readonly Lure[] = []) =>
  turned(m, d) || lures.some((l) => (l.kind in calls || louder.has(l.kind)) && m.inside === (l.inside ?? '') && turned({ drawn: l.kind in calls ? 2 : 1 }, d) && dist(m, l) <= l.radius)
