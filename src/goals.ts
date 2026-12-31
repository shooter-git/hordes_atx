// What to do next, in a line; the controls, shown once to someone who has never
// played; and words for a district cleared or a night lasted. All of it is read
// from the run's own state, so a save or a friend's page needs nothing more.
import { dist } from './city'
import { outageHour } from './gridPower'
import { horns } from './horns'
import { hunting, reachOf } from './hunting'
import { afterDark, dark, lampOn, sunrise } from './lamp'
import { launcher } from './launchers'
import { compass, crowded, few, inWords, last, metres, opening, side } from './placeWords'
import { atArmsLength, push } from './shove'
import { Director } from './soundtrack'
import { supplied, weapons, type Cache, type Player, type Pos, type Sfx, type Simulation, type State } from './sim'
import { imager } from './thermal'

export type Line = { title: string; text: string }
export type Device = 'keys' | 'pad' | 'touch'

export { dark, sunrise }
/** Kills to the first goal, and to not needing to be told of the caches. */
const start = 15,
  veteran = 80
const minutes = (hours: number, s: State) => Math.ceil((hours * s.secondsPerHour) / 60)
const count = (n: number, one: string) => n + ' ' + one + (n === 1 ? '' : 's')
const clock = (hours: number) => [Math.floor(hours % 24), Math.floor((hours % 1) * 60)].map((n) => String(n).padStart(2, '0')).join(':')

/** The nearest cache with something in it. They all stand in the street: `from` is the door, for someone indoors. */
export function supply(s: State, from: Pos): Cache | undefined {
  let best: Cache | undefined
  for (const c of s.caches ?? []) if (c.ready <= s.hours && !c.inside && (!best || dist(c, from) < dist(best, from))) best = c
  return best
}
/** Where they are in the city: at the door, for someone indoors. */
export const outside = (sim: Simulation, p: Player): Pos => (p.inside ? (sim.access.find((a) => a.id === p.inside)?.door ?? p) : p)
/** How far, and which way to turn or, from indoors, which way it lies from the door. */
export const wayTo = (sim: Simulation, p: Player, to: Pos) => {
  const from = outside(sim, p)
  return metres(dist(to, from)) + ' ' + (from === p ? side(p, to) : compass(from, to) + ' of the door')
}
const nearest = (s: State, p: Pos) => s.sectors.filter((a) => a.count).sort((a, b) => dist(a, p) - dist(b, p))[0]
export type Goal = 'kill' | 'restock' | 'dusk' | 'night' | 'clear' | 'hold'
/** Whether what they have for their guns wouldn't see them through another fight. A cache has no rockets, so those don't count. */
export const low = (p: Player) => {
  const guns = p.gear.filter((g) => supplied(weapons[g.name]))
  return guns.length > 0 && guns.reduce((sum, g) => sum + (g.ammo + g.reserve) / weapons[g.name].mag, 0) < 3
}
/** The goal now. `aim` is the district being cleared, which stays the same until it is; `stocked`, that they have found a cache. */
export function goal(s: State, p: Player, aim?: { count: number }, stocked = false): Goal {
  const hour = s.hours % 24
  if (!s.remaining) return 'hold'
  if (p.kills < start && s.hours < 24) return 'kill'
  const bare = !stocked && p.kills < veteran && p.gear.some((g) => supplied(weapons[g.name])) && supply(s, p)
  // The first night is there to be lasted. After that they know what dark is.
  // A run that begins at dusk is in it before anyone has found a cache, and that comes first.
  if (s.hours < 24 + sunrise && !(aim && aim.count <= few)) {
    if (afterDark(hour) && !bare) return 'night'
    if (!afterDark(hour) && hour > 12 && minutes(dark - hour, s) <= 10) return 'dusk'
  }
  return bare ? 'restock' : 'clear'
}

const crowds = { Clear: 'Clear', Few: '', Scattered: 'The crowd is thinning', Crowded: 'The streets are crowded', Packed: 'The streets are packed' }
/** The district a place is in. */
const within = (s: State, at: Pos) => s.sectors.reduce((best, a, i) => (dist(a, at) < dist(s.sectors[best], at) ? i : best), 0)
// The district of every door, which stays where it is.
const doors = new WeakMap<Simulation, Map<string, number>>()
let counted: { sim?: Simulation; key: string; indoors: number } = { key: '', indoors: 0 }
/** How many of a district's last ones are behind a door: looked at once a second, for they come out. */
function indoors(sim: Simulation, i: number) {
  // A friend's page knows only of those near its own player.
  if (sim.puppet) return 0
  const s = sim.state,
    key = [i, s.sectors[i].count, Math.floor(s.tick / 60)].join()
  if (counted.sim !== sim || counted.key !== key) {
    let of = doors.get(sim),
      n = 0
    if (!of) doors.set(sim, (of = new Map(sim.access.map((a) => [a.id, within(s, a.door)]))))
    for (const m of s.zombies) if (m.inside && m.hp > 0 && of.get(m.inside) === i) n++
    counted = { sim, key, indoors: Math.min(n, s.sectors[i].count) }
  }
  return counted.indoors
}
/** The words for a district: how it is, or how many are left and where they hide. */
export function left(sim: Simulation, i: number): string {
  const n = sim.state.sectors[i].count
  if (!n || n > few) return crowds[crowded(n)]
  const inside = indoors(sim, i)
  return n + ' left' + (inside === n ? ', indoors' : inside ? ', ' + inside + ' indoors' : '') + (n > last ? '' : n > 1 ? '. They are on the map' : '. It is on the map')
}

// The controls, one at a time, each gone once done. `keyless`: what to say
// instead with no key for it. `stays`: seconds in all, for one that is left
// alone. `foot`: of no use at the wheel, in a seat or in the air. `tip`: for
// anyone, whenever its moment comes, and only into a silence.
type Words = Record<Device, string> & { keyless?: string }
/** What to say to someone with this in their hands. `bound`: whether an action has a key. */
export const wording = (words: Words, device: Device, bound: (action: string) => boolean) =>
  device !== 'keys' || [...words.keys.matchAll(/\[(\w+)\]/g)].every(([, action]) => bound(action)) ? words[device] : words.keyless
type Lesson = { id: string; say: Words; stays?: number; foot?: true; tip?: true; done(t: Teacher, p: Player, events: Sfx[]): boolean; when?(t: Teacher, p: Player): boolean }
const lessons: Lesson[] = [
  // Ahead of the rest, and only with one of them at arm's length: it is the way out.
  {
    id: 'shove',
    say: { keys: '[shove] to shove them back', pad: 'Press [Right stick] to shove them back', touch: '[Shove] pushes them back' },
    // Two or three times over, for someone who has other ways out.
    stays: 12,
    foot: true,
    done: (_, p, e) => e.some((x) => x.id === p.id && x.type === 'shove'),
    when: (t) => t.pressed > 0,
  },
  { id: 'move', foot: true, say: { keys: '[forward][left][back][right] to move', pad: '[Left stick] to move', touch: 'Left thumb to move, right thumb to look' }, done: (t) => t.walked > 4 },
  // How to get away comes before how to shoot: a shot wakes the street.
  { id: 'run', foot: true, say: { keys: 'Hold [sprint] to run', pad: 'Press [Left stick] to run', touch: 'Push the stick all the way to run' }, done: (t) => t.ran > 0.6 },
  {
    id: 'fire',
    foot: true,
    say: { keys: '[Left click] to fire, [Right click] to aim', pad: '[RT] to fire, [LT] to aim', touch: '[Fire] to shoot, and slide it to turn' },
    done: (_, p, e) => e.some((x) => x.id === p.id && x.type === 'shot'),
    when: (t) => !t.calm,
  },
  {
    id: 'reload',
    foot: true,
    say: { keys: '[reload] to reload', pad: '[Y] to reload', touch: '[Reload] before it runs dry' },
    done: (_, p) => p.reload > 0,
    when: (t, p) => !!p.gear[p.slot]?.reserve && p.gear[p.slot].ammo <= t.full * 0.6,
  },
]
const chart: Lesson = { id: 'map', say: { keys: '[map] for the map', pad: '[View] for the map', touch: '[Map] shows where the rest are' }, done: (t) => t.charted, when: (t) => t.calm || t.time > 30 }
/** For whoever knew the screen as it was before, once. */
const quiet: Lesson = {
  id: 'quiet',
  say: {
    keys: 'The screen is quiet now. Hold [status] to see everything, or choose Full in Settings',
    pad: 'The screen is quiet now. Hold [D-pad left] to see everything, or choose Full in Settings',
    touch: 'The screen is quiet now. To see everything, choose Full in Settings',
    keyless: 'The screen is quiet now. To see everything, choose Full in Settings',
  },
  stays: 12,
  done: (t) => t.looked,
}
// Three things no button shows, for whoever hasn't found them: at the wheel of
// something with a horn, bitten on foot, and with a shoulder tube in the hands.
const horn: Lesson = {
  id: 'horn',
  say: {
    keys: 'Hold [horn] for the horn, which draws the infected to you',
    pad: 'Hold [B] for the horn, which draws the infected to you',
    touch: 'Hold [Horn] to draw the infected to you',
    keyless: 'The horn draws the infected to you. Choose a key for it in Controls',
  },
  stays: 8,
  tip: true,
  done: (_, p, e) => e.some((x) => x.id === p.vehicle && x.type === 'horn'),
  when: (t, p) => t.horned && !!p.vehicle,
}
const turn: Lesson = {
  id: 'turn',
  say: {
    keys: '[turn] to turn right around',
    pad: '[B] to turn right around',
    touch: 'Tap the view twice to turn right around',
    keyless: 'You can turn right around. Choose a key for it in Controls',
  },
  stays: 8,
  tip: true,
  done: (t) => t.turned,
  when: (t) => t.bitten > 0,
}
// As it happens, and to somebody who can do something about it there and then.
const lamp: Lesson = {
  id: 'lamp',
  say: {
    keys: 'The infected saw your headlamp. [lamp] puts it out',
    pad: 'The infected saw your headlamp. [D-pad up] puts it out',
    touch: 'The infected saw your headlamp. [Lamp out] puts it out',
    keyless: 'The infected saw your headlamp. Choose a key to put it out in Controls',
  },
  stays: 8,
  foot: true,
  tip: true,
  done: (_, p) => !lampOn(p),
  // Not in the thick of it: whoever is after them for a shot stays on them, lamp or no lamp.
  when: (t, p) => t.seen > 0 && t.out && !p.inside && (t.few || t.showing === 'lamp'),
}
const goggles: Lesson = {
  id: 'goggles',
  say: {
    keys: '[goggles] for the goggles. Your lamp goes out, and you can still shoot',
    pad: '[D-pad right] for the goggles. Your lamp goes out, and you can still shoot',
    touch: '[Goggles] puts them on. Your lamp goes out, and you can still shoot',
    keyless: 'Your lamp goes out with the goggles on, and you can still shoot. Choose a key for them in Controls',
  },
  stays: 8,
  foot: true,
  tip: true,
  done: (_, p) => p.goggles === 'down',
  when: (t, p) => !!p.goggles && t.down && (t.few || t.showing === 'goggles'),
}
const behind = 'Fire it with no wall and no friend close behind you: the blast out of the back hurts'
const tube: Lesson = {
  id: 'tube',
  say: { keys: behind, pad: behind, touch: behind },
  stays: 8,
  foot: true,
  tip: true,
  done: (_, p, e) => e.some((x) => x.id === p.id && x.type === 'shot' && launcher(x.name)),
  when: (_, p) => launcher(p.gear[p.slot]?.name),
}
// And what is in their hands, for whoever has just found one.
const camera: Lesson = {
  id: 'imager',
  say: {
    keys: '[Right click] to look through it, [Left click] to swap black and white',
    pad: '[LT] to look through it, [RT] to swap black and white',
    touch: '[Look] to look through it, [Invert] to swap black and white',
  },
  stays: 8,
  tip: true,
  done: (_, p) => p.lens?.black !== undefined,
  when: (_, p) => p.gear[p.slot]?.name === imager.name,
}
/** How things stand as the lessons look at them. */
type Now = {
  /** One of them is at arm's length. */
  close: boolean
  /** Or will be in a moment. */
  near: boolean
  calm: boolean
  horned: boolean
  /** Something else is being said. */
  busy: boolean
  /** The middle of the screen is taken, or their hands are: held fast, or helping a friend up. */
  covered: boolean
  /** Hardly any of them are after the player. */
  few: boolean
  /** The lamp can be put out, and the goggles lowered, with one press: always, but for a button that offers something else. */
  out: boolean
  down: boolean
}
export class Teacher {
  /** Told once they know it all, to remember it. */
  taught = () => {}
  /** Told of each one as they have it, or have left it alone. */
  learnt: (id: string) => void = () => {}
  /** The lessons, or the word on the quiet screen, are under way. Tips may be left after them. */
  on = false
  time = 0
  /** Seconds of it on foot. */
  afoot = 0
  walked = 0
  ran = 0
  full = 1
  charted = false
  /** They have held everything up to see. */
  looked = false
  /** A first run's quiet start, with none of them near: no time for shooting. */
  calm = false
  /** Seconds more that somebody counts as being at arm's length, so the words don't come and go with every step. */
  pressed = 0
  /** Seconds more that a bite is fresh, for someone on foot. */
  bitten = 0
  /** Seconds more that it is fresh that their headlamp has been seen. */
  seen = 0
  few = true
  out = true
  down = true
  /** At the wheel of something with a horn. */
  horned = false
  /** They have turned right around. */
  turned = false
  private left: Lesson[] = []
  private at?: { x: number; z: number }
  private pause = 1.2
  /** Seconds what is up has been up, and each of them in all. */
  private shown = 0
  private had: Record<string, number> = {}
  /** What to show now: the words, with each key in brackets. */
  words?: Words
  /** For a first run the lessons, for any other only that the screen is quiet now, and for both the tips: whatever isn't among those `known`. */
  begin(first: boolean, known: readonly string[] = [quiet.id]) {
    // At the wheel the horn is the first thing to know.
    const left = [...(first ? [...lessons, horn, chart] : [quiet, horn]), turn, lamp, goggles, tube, camera].filter((l) => !known.includes(l.id))
    Object.assign(this, { on: left.some((l) => !l.tip), time: 0, afoot: 0, had: {}, walked: 0, ran: 0, full: 1, charted: false, looked: false, calm: false, pressed: 0, bitten: 0, seen: 0, horned: false, turned: false, left, at: undefined, pause: 1.2, shown: 0, words: undefined })
  }
  /** Which of them is up. */
  get showing() {
    return this.left.find((l) => l.say === this.words)?.id
  }
  private drop(gone: (l: Lesson) => boolean) {
    for (const l of this.left) if (gone(l)) this.learnt(l.id)
    this.left = this.left.filter((l) => !gone(l))
  }
  step(p: Player, events: Sfx[], dt: number, now: Partial<Now> = {}) {
    if (!this.left.length || p.hp <= 0) return void (this.words = undefined)
    const afoot = !p.vehicle && !p.seat && (!p.rig || p.rig.phase === 'spent')
    this.time += dt
    if (afoot) this.afoot += dt
    this.calm = !!now.calm
    this.horned = !!now.horned
    this.few = now.few ?? true
    this.out = now.out ?? true
    this.down = now.down ?? true
    this.seen = events.some((e) => e.type === 'saw' && e.name === p.id) ? 10 : Math.max(0, this.seen - dt)
    this.pressed = now.close ? 2.5 : Math.max(0, this.pressed - dt)
    this.bitten = afoot && events.some((e) => e.id === p.id && e.type === 'hurt') ? 10 : afoot ? Math.max(0, this.bitten - dt) : 0
    const gun = p.gear[p.slot]
    if (gun?.reserve) this.full = Math.max(this.full, gun.ammo)
    if (this.at && afoot) {
      const moved = dist(this.at, p)
      if (moved < 2) this.walked += moved
      if (p.speed > 5.2) this.ran += dt
    }
    this.at = { x: p.x, z: p.z }
    this.drop((l) => l.done(this, p, events))
    // Whoever hasn't taken it up after five minutes on foot has no use for it.
    if (this.afoot > 300) this.left = this.left.filter((l) => l.tip)
    if (this.on && !this.left.some((l) => !l.tip)) {
      this.on = false
      this.taught()
    }
    const up = this.left.find((l) => l.say === this.words)
    if (!up) this.words = undefined
    // Nobody can read it now: it waits, and so does the next.
    if (now.covered) return
    const able = (l: Lesson) => afoot || !l.foot,
      ready = this.left.filter((l) => able(l) && (!l.when || l.when(this, p))),
      first = ready[0],
      wayOut = first?.id === 'shove',
      // But for the way out, a tip is finished before the next, and a lesson
      // stays for long enough to be read.
      stays = up && !wayOut && (up.tip ? ready.includes(up) : this.shown < 3 && able(up)),
      // A tip waits for what is being said, and nothing begins as somebody
      // comes up to be shoved.
      waits = first && first !== up && ((first.tip && now.busy) || (!up && !wayOut && now.near && this.left.some((l) => l.id === 'shove'))),
      next = stays ? up : waits ? ready.find((l) => l === up) : first
    if (next && next === up) {
      this.shown += dt
      this.had[up.id] = (this.had[up.id] ?? 0) + dt
      // Read and left alone: on to the next.
      if (this.had[up.id] > (up.stays ?? 25)) this.drop((l) => l === up)
      return
    }
    // A tip cut short, but up for long enough to be read.
    if (up?.tip && this.had[up.id] > 4) this.drop((l) => l === up)
    // A breath between one and the next.
    this.words = undefined
    if ((this.pause = Math.max(0, this.pause - dt)) || !next) return
    this.pause = 0.7
    this.shown = 0
    this.words = next.say
  }
}
const thresholds = [20, 10, 5, 1]
/** So many after somebody at once is a fight. */
const brawl = 8
/** So many there at some time make a district one that was cleared, and not a stray gone. */
const crowd = 5
export class Goals {
  readonly teacher = new Teacher()
  /** A line that has just come up, and for how long yet. */
  private news?: { line: () => Line; left: number }
  /** What went last, and how long ago; and the same again, which waits a little or it would only have blinked. */
  private gone = { title: '', ago: 0 }
  private due?: { line: () => Line; left: number }
  /** In the middle of the screen: a district cleared, a night lasted. */
  moment?: Line
  private momentLeft = 0
  private of?: Simulation
  private tick = 0
  private was?: Goal
  private aim = -1
  private here = -1
  private stayed = 0
  private counts: number[] = []
  private most: number[] = []
  private hour = 0
  private wait = 0
  private stocked = false
  private kills = 0
  /** The last fight: how many are after them, how many were at its worst, how long none has been, and how long ago anything was said. */
  private fight = { now: 0, most: 0, over: 0, said: 0 }
  private director = new Director()
  /** The district the player is in. */
  district(sim: Simulation, p: Player) {
    return within(sim.state, outside(sim, p))
  }
  private say(line: () => Line, seconds = 6) {
    const { title } = line(),
      { news, gone } = this
    this.due = undefined
    if (news) this.news = { line, left: Math.max(seconds, news.line().title === title ? news.left : 0) }
    else if (gone.title === title && gone.ago < 4) this.due = { line, left: seconds }
    else this.news = { line, left: seconds }
  }
  private lies = { at: -Infinity, sim: undefined as Simulation | undefined, way: undefined as string | undefined }
  /** The way to the nearest cache, if there is one: looked at once a second, or the words would change with every turn of the head. */
  way(sim: Simulation, p: Player) {
    const { tick } = sim.state
    if (this.lies.sim !== sim || Math.abs(tick - this.lies.at) >= 60) {
      const at = supply(sim.state, outside(sim, p))
      this.lies = { at: tick, sim, way: at && wayTo(sim, p, at) }
    }
    return this.lies.way
  }
  // Once a fight is over there is a minute to use, and this is what for.
  private rest(sim: Simulation, p: Player, passed: number) {
    const { fight } = this,
      reach = reachOf(p, sim.state)
    fight.said = this.news ? 0 : fight.said + passed
    let after = 0
    for (const m of sim.active ?? sim.state.zombies) if (dist(m, p) < 34 && hunting(m, p, reach, sim.state)) after++
    fight.now = after
    fight.most = p.hp > 0 ? Math.max(fight.most, after) : 0
    fight.over = after ? 0 : fight.over + passed
    if (fight.most < brawl || fight.over < 5 || this.news || this.moment || this.teacher.words) return
    fight.most = 0
    if (!p.vehicle && low(p) && this.way(sim, p)) this.say(() => ({ title: 'Fill up at an ammo cache', text: this.way(sim, p) ?? '' }), 8)
    else if (fight.said > 90) this.say(() => this.now(sim, p))
  }
  /** A lesson is up, or only taking a breath before the next: one thing at a time. */
  private hush = 0
  private announce(title: string, text: string) {
    this.moment = { title, text }
    this.momentLeft = 5
  }
  /** The goal as it stands, for the pause menu as well. */
  now(sim: Simulation, p: Player): Line {
    const s = sim.state,
      i = this.aim < 0 ? s.sectors.indexOf(nearest(s, p)) : this.aim,
      aim = s.sectors[i],
      hour = s.hours % 24
    switch (goal(s, p, aim, this.stocked)) {
      case 'kill':
        return { title: 'Thin the crowd', text: start - p.kills + ' to go' }
      case 'restock':
        return { title: 'Fill up at an ammo cache', text: this.way(sim, p) ?? '' }
      case 'dusk':
        return { title: 'Dark in ' + count(Math.max(1, minutes(dark - hour, s)), 'minute'), text: 'Get indoors, or find a vehicle' }
      case 'night':
        return { title: 'Last until sunrise', text: clock(s.hours) + ' now. Sunrise is at ' + clock(sunrise) }
      case 'hold':
        return { title: 'Keep Austin clear', text: '24 hours without one of them' }
      default:
        return aim ? { title: 'Clear ' + inWords(aim.name), text: left(sim, i) } : { title: 'Clear every district', text: '' }
    }
  }
  /** Every frame. `busy`: something is being said beside what is said here; `telling`: and it is of what is coming, so all of this waits. `can`: what a press does on a touch screen (Now). */
  step(sim: Simulation, p: Player, events: Sfx[], dt: number, busy = false, telling = false, can: Partial<Pick<Now, 'out' | 'down'>> = {}) {
    const s = sim.state
    // A friend's page takes its clock from whoever runs the game, and a little
    // step back is no other run.
    if (this.of !== sim || s.tick < this.tick - 600) {
      this.of = sim
      this.was = this.news = this.due = this.moment = undefined
      this.gone = { title: '', ago: 0 }
      this.aim = this.here = -1
      this.counts = []
      // A saved run may hold a district's last few: clearing them counts.
      this.most = s.sectors.map((a) => a.count && crowd)
      this.hour = s.hours
      this.wait = 1
      this.kills = p.kills
      this.stocked = false
      this.fight = { now: 0, most: 0, over: 0, said: 0 }
      this.director = new Director()
    }
    this.tick = s.tick
    const them = this.teacher.on ? (sim.active ?? s.zombies) : [],
      calm = s.tick < (s.truce ?? 0) && !them.some((m) => m.hp > 0 && m.inside === p.inside && dist(m, p) < 8),
      car = p.vehicle ? s.vehicles.find((v) => v.id === p.vehicle) : undefined
    this.teacher.step(p, events, dt, {
      close: them.some((m) => atArmsLength(p, m, push.reach + 0.5)),
      near: them.some((m) => m.hp > 0 && m.inside === p.inside && dist(m, p) < 5),
      calm,
      horned: !!car && car.hp > 0 && !!horns[car.name],
      few: this.fight.now < brawl,
      busy: busy || !!this.news,
      covered: !!this.moment || telling || !!p.held || !!p.helping,
      ...can,
    })
    this.hush = this.teacher.words ? 1 : Math.max(0, this.hush - dt)
    if (this.moment && (this.momentLeft -= dt) <= 0) this.moment = undefined
    this.gone.ago += dt
    if (this.news && !telling && !this.hush && (this.news.left -= dt) <= 0) {
      this.gone = { title: this.news.line().title, ago: 0 }
      this.news = undefined
    }
    if (this.due && this.gone.ago >= 4) {
      this.news = this.due
      this.due = undefined
    }
    // Ten looks a second are plenty.
    if ((this.wait += dt) < 0.1) return
    const passed = Math.min(this.wait, 0.5)
    this.wait = 0
    this.stocked ||= (s.caches ?? []).some((c) => c.ready > s.hours)
    const here = this.district(sim, p)
    // Which one went quiet is ours to find. Whether it was a fight won is the
    // music's to say near the middle of one; in a big one that may be far off,
    // so the one they are in or came to clear counts wherever they stand, and
    // the last of all anywhere.
    const won = this.director.clears(s, p),
      gone = s.sectors.reduce(
        (best, a, k) =>
          !a.count && this.counts[k] && (won || !s.remaining || (this.most[k] >= crowd && [here, this.here, this.aim].includes(k))) && (best < 0 || dist(a, p) < dist(s.sectors[best], p)) ? k : best,
        -1
      )
    if (gone >= 0 && p.hp > 0) this.cleared(s, p, gone)
    this.most = s.sectors.map((a, k) => a.count && Math.max(a.count, this.most[k] ?? 0))
    const dawn = 24 + sunrise
    if (this.hour < dawn && s.hours >= dawn && p.hp > 0 && s.remaining)
      this.announce('You lasted the night', count(s.sectors.filter((a) => a.count).length, 'district') + ' to take back.')
    const outage = s.outage ?? outageHour
    if (this.hour < outage && s.hours >= outage && p.hp > 0)
      this.announce('The power is out', p.goggles ? 'Tonight the only light on the street is yours.' : 'There are night vision goggles at Dell Seton Medical Center.')
    this.hour = s.hours
    // The district being cleared: the one the fight is in, kept until it is won.
    if (this.aim < 0 || !s.sectors[this.aim]?.count) this.aim = s.sectors.indexOf(nearest(s, p))
    const which = goal(s, p, s.sectors[this.aim], this.stocked)
    // How it is coming along, every five; and it counts on for as long as it is up.
    if (which === 'kill' && p.kills > this.kills) {
      if (Math.floor(p.kills / 5) > Math.floor(this.kills / 5)) this.say(() => this.now(sim, p), 3)
      else if (this.news?.line().title === this.now(sim, p).title) this.news.left = Math.max(3, this.news.left)
    }
    this.kills = p.kills
    if (which !== this.was) {
      this.was = which
      this.say(() => this.now(sim, p), which === 'kill' ? 8 : 6)
    }
    if (here !== this.here) {
      // Not for someone only crossing a corner of it.
      if ((this.stayed += passed) > 1.5 || this.here < 0) {
        if (this.here >= 0 && s.sectors[here].count) this.aim = here
        if (this.here >= 0 && !this.news) this.say(() => this.about(sim, here))
        this.here = here
        this.stayed = 0
      }
    } else {
      this.stayed = 0
      const now = s.sectors[here].count,
        then = this.counts[here] ?? now
      if (thresholds.some((n) => now <= n && then > n && now)) this.say(() => this.about(sim, here))
    }
    this.counts = s.sectors.map((a) => a.count)
    this.rest(sim, p, passed)
  }
  private about(sim: Simulation, i: number): Line {
    return { title: opening(inWords(sim.state.sectors[i].name)), text: left(sim, i) }
  }
  private cleared(s: State, p: Player, i: number) {
    const more = s.sectors.filter((a) => a.count).length,
      next = nearest(s, p)
    if (next) this.announce(opening(inWords(s.sectors[i].name)) + ' is clear', more > 1 ? more + ' districts left. ' + opening(inWords(next.name)) + ' is closest.' : 'Only ' + inWords(next.name) + ' is left.')
    else this.announce('Austin is empty', 'Keep it that way for 24 hours.')
    this.news = this.due = undefined
  }
  /** What the quiet interface says at the top: news, or a district down to its last few. */
  line(sim: Simulation): Line | undefined {
    if (this.moment || this.hush) return
    if (this.news) return this.news.line()
    const a = sim.state.sectors[this.here]
    if (a?.count && a.count <= few) return this.about(sim, this.here)
  }
  /** News only, for the full interface, which has the rest on show. */
  get fresh() {
    return this.news?.line()
  }
}
