import { nerves } from './nerves'
import { store } from './store'
import type { Player, Simulation } from './sim'

// The end of a run in words: who got you, where and when, and how long you
// held out. src/ui.ts has the panel it goes in.

const killers: Record<string, string> = {
  shambler: 'A shambler got you',
  runner: 'A runner got you',
  crawler: 'A crawler got you',
  heavy: 'A Heavy got you',
  gorger: 'A Gorger got you',
  howler: 'The Howler got you',
  spire: 'The Spire got you',
  brood: 'The Brood got you',
  drowned: 'The Drowned got you',
  drowning: 'You were held under',
  Fire: 'You burned to death',
  Blast: 'You were too close to the blast',
  Landing: 'You fell to your death',
  Fall: 'You fell to your death',
  Wall: 'You hit a wall at speed',
  Wreck: 'You died in the wreck',
}
// A district as it stands in a sentence; the rest are simply 'in' theirs.
const places: Record<string, string> = {
  Capitol: 'at the Capitol',
  Courthouse: 'at the Courthouse',
  Waterloo: 'at Waterloo',
  Seaholm: 'at Seaholm',
  'Republic Square': 'at Republic Square',
  'Convention Center': 'at the Convention Center',
  'Auditorium Shores': 'at Auditorium Shores',
  'Museum District': 'in the Museum District',
  'Medical District': 'in the Medical District',
  'Market District': 'in the Market District',
  'Old West': 'in the Old West',
  Warehouse: 'in the Warehouse District',
  Congress: 'on Congress',
  'Red River': 'on Red River',
  'Sixth Street': 'on Sixth Street',
  Rainey: 'on Rainey',
  'South First': 'on South First',
}
/** Where the longest run is kept, in seconds. */
export const best = 'atx-longest'
export const span = (seconds: number) => {
  const m = Math.floor(seconds / 60)
  return m < 1 ? 'under a minute' : m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60) + ' min'
}
/** What to say of it, and whether nobody here has lasted as long. */
export function epitaph(sim: Simulation, p: Player) {
  const s = sim.state,
    near = s.sectors.reduce<(typeof s.sectors)[number] | undefined>((a, b) => (!a || Math.hypot(b.x - p.x, b.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? b : a), undefined),
    clock = [Math.floor(s.hours % 24), Math.floor((s.hours % 1) * 60)].map((n) => String(n).padStart(2, '0')).join(':')
  const { name = '', held, many = 0 } = nerves.ending ?? {},
    common = name === 'shambler' || name === 'runner'
  // Whoever has been dragged down by a crowd is told so, and not only who was the last of them.
  const who = common && held && many > 1 ? killers[name].replace('got', 'held') + ' for the others' : common && many > 3 ? (name === 'runner' ? 'A pack of runners got you' : 'A crowd got you') : (killers[name] ?? 'The infected got you')
  // This life's own time: a friend may have come late to a long run, or died in it before.
  const lasted = nerves.lived
  let longest = 0
  try {
    longest = +(store.getItem(best) ?? 0) || 0
    if (lasted > longest) store.setItem(best, String(Math.round(lasted)))
  } catch {
    /* nowhere to keep it */
  }
  const kills = p.kills + (p.kills === 1 ? ' kill' : ' kills')
  return {
    who: who + (near ? ' ' + (places[near.name] ?? 'in ' + near.name) : '') + ' at ' + clock + '.',
    tally: `${kills} in ${span(lasted)}.` + (longest < 60 ? '' : lasted > longest ? ' Your longest run yet.' : ` Your longest run is ${span(longest)}.`),
  }
}
