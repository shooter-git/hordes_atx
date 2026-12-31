// What gives a run its shape. The city starts with everyone in it, and left to
// itself is one long mowing. This watches how hard-pressed each player is and
// goes round and round four phases: quiet, a build-up of strays and warnings, a
// peak, and a fade in which nothing new is sent. It conjures nobody: a crowd is
// made of infected who already stood somewhere out of sight, so the streets
// round about empty before it comes and the count only falls because someone
// made it fall. The rare creatures are brought within reach the same way, one
// at a time. Nobody is ever taken from where a player could see it, nor put down
// where one could (`hid`): whatever comes into view has walked there.
//
// Only the machine that keeps the run does any of this; friends see the bodies.
// It has random numbers of its own, so nothing else in the city changes with
// it. What a load must bring back is in State.pace. The crowd it was gathering,
// the places it had tried and when the next strays come are worked out afresh,
// so the next crowd may be another size and come at another moment.
import table from './data/events.json'
import windows from './data/fronts.json'
import { dist } from './city'
import { dress } from './clothes'
import { begin as strike, makeBeast } from './creatures/beast'
import { addCues } from './creatures/cues'
import { heart } from './creatures/broodMind'
import { on as hold } from './creatures/spireMind'
import { minds } from './creatures/minds'
import { distracted } from './hunting'
import { dull, dullness, gaze, heed, held, mercy, minding, passing, spared, wary } from './instinct'
import { destitute } from './scavenge'
import { compass } from './placeWords'
import { seeds } from './attacks'
import type { Access, Kind, Player, Pos, Simulation, State, Vehicle, Zombie } from './sim'
import { Ground, Way } from './ways'
import type { World } from './world'

export type Phase = 'quiet' | 'build' | 'peak' | 'fade'
type Peak = 'mob' | 'doors' | 'rare' | 'breach' | 'noise'
export type Pace = {
  /** Its own random numbers. */
  seed: number
  phase: Phase
  /** The tick the phase began, and the one it ends by. */
  since: number
  until: number
  /** How hard-pressed each player is: 0 at ease, 1 as much as anyone wants. */
  heat: { [player: string]: number }
  /** How hard these players are pressed: up when they have it easy, down when they don't. */
  power: number
  /** The most that may come to: less for a while once somebody has been badly hurt. */
  top?: number
  /** Peaks so far, and the health this one has cost. */
  peaks: number
  cost: number
  /** Whom it is about, and what the peak will be. */
  on?: string
  plan?: Peak
  /** The crowd on its way, and how many it was. */
  mob: string[]
  size: number
  /** A herd going by: who is in it and where it is bound. */
  herd?: { ids: string[]; to: { x: number; z: number }; until: number; /** Deaf till this tick: nobody can heed a notice at once. */ from?: number; /** What is still to be said of it. */ say?: string }
  /** The tick each event last happened, and the last of them. */
  did: { [event: string]: number }
  last?: string
  /** Rare creatures met, by the tick; the one brought near now; when the next may be. */
  met: { [kind: string]: number }
  guest?: { id: string; kind: Kind; since: number; out?: boolean; /** It has come as far as it had to be led. */ here?: boolean }
  rare: number
  /** How far the calm ones notice, as a share: less while someone gets their breath back. */
  lull?: number
  /** Until this tick, those who have turned away from someone nearly dead pay nobody any heed. */
  spared?: number
  /** A breach that is due, by the tick it came due. */
  due?: number
}
/**
 * A run taken up again where it kept itself: time to look about first, and what
 * comes then is not what came before. After a death it is a little less as well.
 */
export function again(s: State, seed: number, died: boolean) {
  const pace = s.pace
  if (!pace) return
  pace.seed = seed >>> 0
  if (pace.phase !== 'quiet') Object.assign(pace, { phase: 'quiet', since: s.tick, until: 0 })
  pace.until = Math.max(pace.until, s.tick + (died ? 26 : 18) * second)
  pace.heat = {}
  delete pace.plan
  // Kept on a pause with a crowd on its way: they are called off, but for those
  // already beside somebody, and go off again like those a relief sends away.
  const crowd = new Set(pace.mob),
    players = Object.values(s.players).filter((p) => p.hp > 0)
  for (const m of crowd.size ? s.zombies : []) {
    const p = players.reduce<Player | undefined>((a, b) => (a && dist(a, m) < dist(b, m) ? a : b), undefined)
    if (!crowd.has(m.id) || m.hp <= 0 || !p || dist(m, p) < 9) continue
    m.alert = 0
    delete m.drawn
    delete m.roused
    const l = dist(m, p)
    m.trek = { x: m.x + ((m.x - p.x) / l) * 45, z: m.z + ((m.z - p.z) / l) * 45 }
    pace.spared = pace.until
  }
  pace.mob = []
  pace.size = 0
  if (!died) return
  Object.assign(pace.did, lately(s.tick))
  pace.power = Math.max(table.power.low, pace.power * 0.88)
  pace.top = Math.min(pace.top ?? table.power.high, Math.max(table.scar.low, pace.power))
}
// As if they had been badly hurt and let go just now, or half a minute ago: sooner it could not happen again.
const lately = (tick: number) => ({ hurt: tick, relief: tick - 30 * second })
/** Who may come from where somebody is running to, how far round from that they start and come into sight (as a cosine), and how many of them run. */
type Cut = { from: number[]; sight: number[]; runners: number }
const cuts = {
  ahead: { from: [0.7, 1], sight: [0.8, 1], runners: 0.8 },
  side: { from: [-0.1, 0.75], sight: [-0.2, 0.9], runners: 0.8 },
  bar: { from: [0.7, 1], sight: [0.8, 1], runners: 0 },
} satisfies Record<string, Cut>
type Row = (typeof table.events)[number]
type Meet = (typeof table.meet)[number]
type Spot = Pos & { walk: number }
type Flat = { x: number; z: number }

const second = 60,
  minute = 3600
const rows = new Map(table.events.map((e) => [e.id, e]))
/** How each of the rare ones is brought up: from how near it is left to itself, by day and in the dark, and how it goes and sounds until then. */
const leads: Partial<Record<Kind, { near: number; dark?: number; move: string; speed: number; cue: string; every: number }>> = {
  spire: { near: 34, move: 'run', speed: 4.6, cue: 'spire-near', every: 170 },
  howler: { near: 26, dark: 21, move: 'run', speed: 3.6, cue: 'howler-near', every: 230 },
  gorger: { near: 30, dark: 22, move: 'walk', speed: 3.4, cue: 'gorger-near', every: 200 },
  brood: { near: 0, move: '', speed: 0, cue: 'brood-near', every: 420 },
}
/** Not before the crowds could be on foot: how a run opens. `at`: the tick of a save from before there was any of this. Nobody knows how it went for them. */
export function newPace(seed: number, at = 0): Pace {
  return { seed: (seed ^ 0x5bd1e995) >>> 0, phase: 'build', since: 0, until: 0, heat: {}, power: table.power.start, peaks: 0, cost: 0, mob: [], size: 0, did: at ? lately(at) : {}, met: {}, rare: 0 }
}
// How many minutes more a very first run stays gentle.
const late = 4
// A friend further off than this, in metres, is no help to someone nearly dead.
const beside = 80
// How long after the notice a herd can hear, in seconds.
const deaf = 2.5
// What to do about it, for someone nobody is after yet.
const still = 'Stand still and hold your fire.'

const share = (n: number, [a, b]: number[]) => Math.min(1, Math.max(0, (n - a) / (b - a)))

/**
 * How hard-pressed someone is after one more tick. Hurt and kills raise it, being
 * held or down raises it most, and it drains over forty seconds, slowly while
 * anyone still hunts them close by. `ease`: with a run well under way it is blows
 * that count, and a crowd that hasn't touched them isn't called off for being
 * there, least of all (`power`) for someone who does well.
 */
export function press(heat: number, { damage = 0, kills = 0, held = false, down = false, close = 0, ease = 0, power = 0.8 }) {
  const crowded = 0.0004 - ease * (0.00015 + 0.00024 * share(power, [0.8, 1.3]))
  heat += damage / 55 + kills * (0.012 - 0.009 * ease) + (held ? 0.3 : 0) + (down ? 0.6 : 0) + (close > 5 ? crowded * (close - 5) : 0)
  return Math.max(0, Math.min(1.4, heat - (close ? 0.25 : 1) / (40 * second)))
}

addCues({
  // Many throats a street away, before a crowd comes from there.
  'crowd-cry': { sounds: [['zombie-growl', 1.5, 0.68], ['zombie-snarl', 1.2, 0.6, 0.12], ['zombie-growl', 1.4, 0.8, 0.3], ['zombie-attack', 1.1, 0.62, 0.55], ['zombie-growl', 1.4, 0.62, 0.8], ['zombie-snarl', 1.1, 0.72, 1.15], ['zombie-growl', 1.2, 0.74, 1.5]], clear: 1700, over: 2.2, every: 1 },
  // Hands on the inside of a door, then the glass starting to go.
  'door-pound': { sounds: [['breach', 1.4, 0.62], ['hit-blunt', 1.7, 0.5, 0.05], ['hit-blunt', 1.4, 0.56, 0.28]], shake: 0.12, dust: [3, 0.8], every: 0.3 },
  'door-crack': { sounds: [['breach', 1.3, 0.72], ['glass', 1.6, 0.86, 0.03], ['zombie-snarl', 1.3, 0.7, 0.25]], shake: 0.25, dust: [5, 1.2] },
  'door-give': { sounds: [['breach', 1, 0.8], ['glass', 0.9, 0.8, 0.05], ['glass', 0.7, 1.05, 0.3], ['zombie-attack', 1, 0.8, 0.35], ['zombie-growl', 1, 0.8, 0.6]], shake: 0.45, dust: [9, 1.6] },
  // A herd's feet and breath, all of them together.
  'herd-pass': { sounds: [['step', 0.5, 0.62], ['step', 0.45, 0.7, 0.21], ['zombie-growl', 0.42, 0.56, 0.1], ['step', 0.5, 0.58, 0.44], ['step', 0.4, 0.74, 0.7]], every: 0.4 },
  // The same from streets away: many throats, none of them after anyone.
  'herd-far': { sounds: [['zombie-growl', 1.1, 0.5], ['step', 1.2, 0.56, 0.1], ['zombie-growl', 1, 0.58, 0.55], ['step', 1.2, 0.6, 0.62], ['zombie-growl', 1.1, 0.46, 1.1], ['step', 1.2, 0.55, 1.2]], every: 1.5 },
  // The rare ones, before anybody sees them: a harness that rattles, breath and
  // a voice that has gone, something heavy that eats, and what is behind a door.
  // Its steps and its teeth are what a phone's small speaker can give of the Gorger.
  'spire-near': { sounds: [['zombie-growl', 2, 0.44], ['beast-crack', 2.2, 0.6, 0.2], ['beast-gear', 3, 0.7, 0.25], ['zombie-growl', 1.8, 0.4, 1], ['beast-crack', 2, 0.76, 1.15], ['beast-gear', 3, 0.84, 1.2]], every: 2 },
  'howler-near': { sounds: [['beast-breath', 2.2, 0.7], ['howl', 0.32, 0.42, 0.3], ['beast-breath', 2.2, 0.62, 1.3]], every: 2 },
  'gorger-near': { sounds: [['gorger-growl', 1.4, 0.72], ['gorger-crunch', 1.2, 0.6, 0.9], ['gorger-crunch', 1.5, 1.25, 0.15], ['body-fall', 1.6, 1.1, 0.5], ['gorger-crunch', 1.4, 1.1, 0.95], ['body-fall', 1.6, 1.2, 1.2]], clear: 1700, every: 2 },
  'brood-near': { sounds: [['gorger-growl', 1.5, 0.46], ['beast-bubbles', 1.6, 0.6, 0.5], ['zombie-growl', 0.9, 0.42, 1.2]], every: 3 },
  // Somebody else is out there with a gun, some streets off, and then is not.
  'far-shots': { sounds: [['shot-rifle', 3.6, 0.94], ['shot-rifle', 3.6, 0.95, 0.42], ['shot-rifle', 3.3, 0.94, 0.74], ['shot-rifle', 3.6, 0.96, 1.9], ['shot-rifle', 3.3, 0.94, 2.16], ['shot-rifle', 3.6, 0.95, 4.3]], clear: 4200, over: 5, loose: true },
  // One of them, behind you.
  'pack-call': { sounds: [['zombie-snarl', 1, 0.86], ['zombie-growl', 0.8, 1.05, 0.4]], every: 2 },
})

const walkers = new Set<Kind>(['shambler', 'runner', 'heavy'])
const rares = new Set<Kind>(['spire', 'howler', 'gorger', 'brood'])
const eyes = 1.62
// As far as one of them is drawn on anybody's screen: the best picture there is (src/horde.ts).
const drawn = 780
// Nobody is taken away from nearer to a player than this, seen or not.
const keep = 45
// How tall they stand, where that is not as tall as anybody.
const tall: Partial<Record<Kind, number>> = { crawler: 0.7, heavy: 2.2, spire: 2.2, howler: 2, gorger: 5 }
// What of a body is looked for: how high up it, as a share, and how far to the side.
const parts = [[1, 0], [0.75, 0.4], [0.75, -0.4], [0.2, 0]]
// How far ahead of this page a friend's own can be, in seconds.
const sooner = 0.35
// How far behind a window or a door they start, in the dark of the room, and how
// far before it they are on their own again, if there is room there.
const deep = 1.1,
  outside = 0.75

export class Pacing {
  private readonly ground: Ground
  // The way to whoever this is about, and the next one being worked out.
  private way?: Way
  private coming?: Way
  private herdWay?: Way
  // `lately`: what they have lost in the last second or so.
  private was = new Map<string, { hp: number; kills: number; held: boolean; lately: number }>()
  // Those picked for the next crowd, still standing where they were.
  private band: Zombie[] = []
  private pool?: { at: number; shells: Zombie[][] }
  private again = 0
  // Where the next crowd comes from: tried and walkable. `ghost` tries them.
  private spots: Spot[] = []
  private ghost?: { spot: Spot; body: Zombie; steps: number; best: number; ahead?: { going: number; sight: number[] } }
  private bad: Flat[] = []
  private queue: { m: Zombie; at: Pos; i: number; after?: (m: Zombie) => void }[] = []
  private mob: Zombie[] = []
  private herdlings: Zombie[] = []
  private hidden = new WeakMap<Zombie, boolean>()
  private stood = new WeakMap<Zombie, { x: number; z: number; tick: number }>()
  private door?: Door & { since: number; give: boolean; out?: Zombie[]; first: Zombie[] }
  // Those on their way out through a window or a door.
  private through: Through[] = []
  private hung = new WeakMap<Zombie, number>()
  // How fast each player goes, and which way.
  private going = new Map<string, Flat & { u: number; v: number }>()
  // How many of a crowd could not be put where they were to come from.
  private late = 0
  // How far off one of a crowd is left behind.
  private leash = 85
  private rank = 0
  private body = 0
  // Where they were over the last two seconds, for which way they are going.
  private trail: Flat[] = []
  private more = false
  private cried = false
  private stray = 0
  // The tick a second wind was called for.
  private wind = 0
  private visitor?: Zombie
  private hunters = 0
  private around = 0
  // Whoever has heard them, from however far, and is on the way.
  private called: Zombie[] = []
  // The last tick there was a crowd of them after somebody, and whether it is a new
  // one: what is left of the last peak is not the next.
  private pressed = -9999
  private fresh = false
  // Not yet, in a run taken up from a save or another page: whoever is after them there is no new crowd.
  private counted: boolean

  /** What it goes by, to tell when a save or another player's copy has replaced it. */
  readonly kept: Pace
  constructor(private readonly sim: Simulation) {
    this.ground = new Ground(sim)
    // From a save, or from someone else's page: the lists are ids there.
    const s = sim.state,
      pace = (this.kept = s.pace = { ...newPace(s.seed), ...s.pace })
    this.counted = !pace.until
    if (!pace.until) {
      pace.since = s.tick
      pace.until = s.tick + this.between(table.first) * second
      pace.rare = s.tick
    }
    // Not in the very first moments, when the page has enough to do.
    this.again = s.tick + 3 * second
    this.streets = sim.world.roads
      .filter((r) => r.name && / (ST|AVE|BLVD|DR|RD|LN)$/i.test(r.name) && !/TRN|RAMP|SVRD|IH /i.test(r.name))
      .map((r) => {
        const xs = r.p.map((a) => a[0]),
          zs = r.p.map((a) => a[1])
        return { r, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }
      })
    const ids = new Set([...pace.mob, ...(pace.herd?.ids ?? [])])
    if (!ids.size) return
    const by = new Map(s.zombies.filter((m) => ids.has(m.id)).map((m) => [m.id, m]))
    const find = (list: string[]) => list.map((id) => by.get(id)).filter((m) => m && m.hp > 0) as Zombie[]
    this.mob = find(pace.mob)
    this.herdlings = find(pace.herd?.ids ?? [])
  }

  // Kept while they were in a shop window, or on their way out of one: out they come.
  // They are known by where they stand, as the lift of their step is over at once.
  private resumed = false
  private resume() {
    this.resumed = true
    const { sim, s } = this,
      near = (m: Zombie, a: Flat) => Math.abs(a.x - m.x) < 7 && Math.abs(a.z - m.z) < 7
    for (const m of s.zombies) {
      if (m.hp <= 0 || m.inside || m.roof || m.pile || m.wall || !sim.blocked(m.x, m.z, 0.1)) continue
      const doors: Mouth[] = [...this.fronts.filter((f) => near(m, f)).map((f) => mouthOf(before(f, sim), f.to, 1.4, f.sill)), ...sim.access.filter((a) => near(m, a.door)).flatMap((a) => this.doorOf(a) ?? [])],
        off = (d: Mouth) => {
          const { back, side } = placed(m, d)
          return back > 0 && back < d.wall + deep + 0.5 ? Math.abs(side) : Infinity
        },
        door = doors.sort((a, b) => off(a) - off(b))[0]
      if (door && off(door) < 4) this.comeOut(m, door)
      else if (m.climb > 0) Object.assign(m, sim.free(m.x, m.z, 0.5))
    }
  }

  private get s(): State {
    return this.sim.state
  }
  private get pace(): Pace {
    return this.s.pace!
  }
  private random() {
    const p = this.pace
    p.seed = (p.seed + 0x6d2b79f5) >>> 0
    let t = p.seed
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  private between([a, b]: number[]) {
    return a + (b - a) * this.random()
  }
  private get horde() {
    return (this.s.setup?.horde ?? 'heavy') as keyof typeof table.mob.size
  }
  // A phone runs the short sight of the Low preset: smaller crowds there.
  private get lean() {
    return this.sim.sight <= 240
  }

  /** The first minutes are as gentle as can be: what is sharper comes in bit by bit after them, a little sooner for whoever does very well, and on someone's very first run later still. */
  private eased() {
    return share(this.s.tick / minute + (this.s.truce ? -late : table.early.by * share(this.pace.power, table.early.power)), table.ease)
  }
  /** How far that has come, for what else begins gently (`lampsSeen` in src/sim.ts). */
  get ease() {
    return this.eased()
  }
  /** How well they do, from 0 to 1: what presses them harder goes by it. */
  private keen() {
    return this.eased() * share(this.pace.power, table.keen)
  }
  /** The same, only for those of them whom nothing has brought below half their health for a good while. */
  private bold() {
    return this.keen() * share((this.s.tick - (this.pace.did.hurt ?? 0)) / minute, table.bold.after)
  }
  /** Whether what waits for people who do this well has begun. */
  private ripe(power: number) {
    return this.eased() > 0.4 && this.pace.power >= power
  }

  /** Whether a blow of this kind may take hold of somebody now (`cling` in src/sim.ts), so many ticks after the last that did: only while others are on their way to them, and not beside them yet. */
  grips(style: string, p: Player, ago: number) {
    const k = table.grip,
      bold = this.bold()
    return (
      (style === 'grab' || style === 'leap') &&
      this.ripe(k[style]) &&
      this.s.tick > (this.pace.spared ?? 0) &&
      // Counted from when the last one began: never with less than a second and a half between two of them.
      ago >= Math.max(k.time + 1.5, k.rest - table.bold.hold * bold) * second &&
      (this.close.get(p.id) ?? 0) >= k.others - table.bold.others * bold &&
      // The one that takes hold and so many more: with a crowd round them already it would be the end.
      this.sim.active.filter((m) => m.hp > 0 && m.alert && m.inside === p.inside && dist(m, p) < 4).length <= k.beside + 1 + Math.round(table.bold.beside * bold)
    )
  }

  /** Whether one more may lay into them now. Whoever is down to a third, or held, has them one after another and not five at once: that goes as badly, but not before anything can be done about it. */
  turn(p: Player) {
    if (!this.ripe(0)) return true
    const k = table.turns,
      { tick } = this.s,
      // Those that have begun and are still to land count as if they had.
      begun = (this.begun.get(p.id) ?? []).filter((at) => tick - at < k.lands * second),
      gap = p.hp - k.costs * begun.length <= k.least ? k.low : p.held ? k.held : 0
    if (gap && begun.length && tick - begun[begun.length - 1] < gap * second) return false
    this.begun.set(p.id, [...begun, tick])
    return true
  }
  private begun = new Map<string, number[]>()

  /** One tick, after everyone has moved. */
  step(players: Player[]) {
    const s = this.s,
      pace = this.pace,
      tick = s.tick
    this.feel(players)
    if (!this.resumed) this.resume()
    if (this.through.length) this.emerge(players)
    this.march(players)
    this.pass(players)
    if (this.staring.length || this.turning.length) this.waver()
    if (this.leaving.length && tick > this.gone) this.leave()
    if (this.queue.length) this.move()
    this.led = undefined
    if (pace.guest?.out) this.lead(players)
    if (pace.guest && !this.led && pace.phase !== 'fade') this.stir(players)
    // Whom it was about may be gone, with the page that ran it.
    if (!this.counted) this.about(players)
    if (tick % 30 === 0 || !this.counted) this.count(players)
    const p = this.about(players)
    if (!p) {
      // They have gone where nobody can follow: whoever hung through a window comes down from it.
      if (this.door) this.climbOut(this.door)
      this.door = undefined
      return
    }
    this.look(p)
    if (tick % 30 === 0) this.heed(p)
    const left = pace.until - tick
    switch (pace.phase) {
      case 'quiet':
        this.gather(players)
        // A rest in name only is none: it is over some time after the fight is, or
        // after the few minutes in which any fight should be.
        if (this.hottest() > 0.9 && tick - pace.since < 3 * minute) pace.until = Math.max(pace.until, tick + 15 * second)
        if (left > 0) break
        this.go('build', this.between(table.build))
        // Someone who was badly off has it easier till the next of them come. For
        // the others too a shot carries less far than it did, or their own noise
        // would be every peak and nothing planned would ever happen.
        if (!(pace.lull && pace.lull < table.lull)) this.hush(table.hush[0])
        break
      case 'build':
        this.build(p, players, left)
        break
      case 'peak':
        this.high(p, players, left)
        break
      case 'fade':
        this.fade(p, players, left)
    }
    if (tick % 30 === 15) this.creatures(p)
    else if (this.quest) this.fetch(p, players)
  }

  /** The wave clock has one due. It is the next peak; only when nobody can be reached for six minutes does it come in at the city's edge, unannounced: then this is true. */
  overdue() {
    const pace = this.pace
    pace.due ??= this.s.tick
    if (this.s.tick - pace.due < 6 * minute) return false
    delete pace.due
    return true
  }
  /** Places about there where nobody can see them come in. None if it lies open to somebody: then it is tried again soon. */
  covert(x: number, z: number) {
    const out: Pos[] = []
    for (let k = 0; k < 36 && (out.length || k < 12); k++) {
      const at = this.sim.free(x + this.random() * 16, z + this.random() * 16)
      if (this.hid(at)) out.push(at)
    }
    if (!out.length) this.pace.due = this.s.tick - 6 * minute + 5 * second
    return out
  }

  // ---- How the players are doing ----
  private feel(players: Player[]) {
    const { heat } = this.pace
    for (const p of players) {
      const from = this.going.get(p.id) ?? { x: p.x, z: p.z },
        u = (p.x - from.x) * second,
        v = (p.z - from.z) * second
      // Put somewhere else, they went nowhere.
      this.going.set(p.id, Math.hypot(u, v) < 90 ? { x: p.x, z: p.z, u, v } : { x: p.x, z: p.z, u: 0, v: 0 })
      const was = this.was.get(p.id) ?? { hp: p.hp, kills: p.kills, held: false, lately: 0 },
        damage = Math.max(0, was.hp - p.hp),
        lately = was.lately * (1 - 1 / 45) + damage,
        down = damage > 0 && p.hp <= 0
      heat[p.id] = press(heat[p.id] ?? 0, { damage, kills: Math.max(0, p.kills - was.kills), held: !!p.held && !was.held, down, close: this.close.get(p.id) ?? 0, ease: this.eased(), power: this.pace.power })
      if (this.pace.phase === 'peak' || this.pace.phase === 'fade') this.pace.cost += damage
      if (p.hp < 50) this.pace.did.hurt = this.s.tick
      this.was.set(p.id, { hp: p.hp, kills: p.kills, held: !!p.held, lately })
      // Down, or as good as: a packed crowd takes sixty health in a second, so
      // that is sooner with thirty of them about than with three, and sooner
      // the faster it goes. One blow alone, however hard, doesn't count.
      if (down || (damage && p.hp <= this.edge(p) + Math.min(20 - (20 - table.letoff.crowd) * this.eased(), Math.max(0, (this.close.get(p.id) ?? 0) - 12, (lately - 24) * 1.2)))) this.needy.set(p.id, this.needy.get(p.id) ?? this.s.tick)
      const due = this.needy.get(p.id)
      if (due === undefined || (!down && this.waits(p, due))) continue
      this.needy.delete(p.id)
      if (down || p.hp < 50) this.relieve(p, down)
    }
    for (const id of Object.keys(heat)) if (!this.s.players[id]) delete heat[id]
  }
  /** With how little health left they are let off: less the better they do, and less for whoever has not needed it for a good while. */
  private edge(p: Player) {
    const { edge, late, power } = table.letoff,
      low = this.rested(p) ? late : edge[0]
    return 28 + (low + (edge[1] - low) * share(this.pace.power, power) - 28) * this.eased()
  }
  /** Whether this one has not had to be let off for a good while, alone or among friends. */
  private rested(p: Player) {
    const { did } = this.pace
    return this.eased() === 1 && this.s.tick - Math.max(did.relief ?? -Infinity, did['relief ' + p.id] ?? -Infinity) > table.letoff.after * minute
  }
  // Since when each of them ought to be let off. It waits a little for a moment in
  // which nobody is right in their face, unless the next blows could be the last.
  private needy = new Map<string, number>()
  private waits(p: Player, since: number) {
    const { wait, hold } = table.letoff,
      last = p.hp <= Math.max(11, this.edge(p) - 5)
    if (this.eased() < 0.4 || this.s.tick - since > (last ? (this.rested(p) ? hold : 0) : wait) * second) return false
    return this.sim.active.some((m) => m.hp > 0 && m.alert && m.inside === p.inside && dist(m, p) < 3)
  }
  private close = new Map<string, number>()
  // Whoever is near enough comes for them without ever having been roused, unless
  // that is a deck further up. A dull one has to be nearer (src/instinct.ts).
  private minds(m: Zombie, p: Player, near: number) {
    const d = dist(m, p)
    if (passing(this.s, m) && (spared(this.s, m) || d > 31 * minding(this.s, m, p.vehicle ? 9 : p.speed))) return false
    return d < near * mercy(this.s, d) * (dull(m) ? dullness : 1) && Math.abs(m.y - p.y) < 4 && !m.trek && !m.meal && !m.beast && !m.pile
  }
  private count(players: Player[]) {
    this.close.clear()
    this.hunters = this.around = 0
    this.called = []
    const p = players.find((q) => q.id === this.pace.on)
    if (p) this.trail.push({ x: p.x, z: p.z })
    if (this.trail.length > 5) this.trail.shift()
    for (const m of this.sim.active) {
      if (m.hp <= 0 || m.inside) continue
      for (const q of players) {
        if (q.hp <= 0) continue
        const d = dist(m, q)
        if (!m.alert && !this.minds(m, q, 20)) continue
        if (d < 20) this.close.set(q.id, (this.close.get(q.id) ?? 0) + 1)
        if (q !== p) continue
        if (d < 45) this.hunters++
        if (d < 60) this.around++
        if (m.alert && !m.beast && !m.pile && d < 150 && dist({ x: m.tx, z: m.tz }, q) < 25) this.called.push(m)
      }
    }
    const many = Math.max(this.called.length, this.around) > 7
    if (many && this.counted && this.s.tick - this.pressed > 10 * second) this.fresh = true
    if (many) this.pressed = this.s.tick
    this.counted ||= !!p
  }
  /**
   * What their own noise brings is a crowd like any other, be it a shot, a horn or
   * a bell: it is the peak, whatever was planned, and none are sent on top of it.
   */
  private heed(p: Player) {
    const pace = this.pace
    // Someone just let go has that time to themselves, whatever they wake meanwhile.
    if (this.s.tick < (pace.spared ?? 0)) return
    // With a crowd on its way already, those still to go stay where they are, and of
    // the others as many come along as make it the bigger of the two and not both.
    if (pace.phase === 'peak') {
      const others = this.called.filter((m) => !this.mob.includes(m))
      if (others.length < 10) return
      const some = Math.min(others.length, table.mob.most)
      if (some <= this.mob.length + this.queue.length + this.late) {
        // Fewer than are here and on their way: only so many of the rest are called off
        // for them. A few a street or two away used to send all the others home.
        this.late = Math.min(this.late, Math.max(0, pace.size - this.mob.length - others.length))
        return
      }
      this.queue = []
      this.late = 0
      this.more = true
      others.sort((a, b) => dist(a, p) - dist(b, p)).length = some - this.mob.length
      this.leash = 175
      for (const m of others) this.join(m, p, false, true)
      pace.size = Math.max(pace.size, this.mob.length)
      return
    }
    if ((pace.phase !== 'quiet' && pace.phase !== 'build') || !this.fresh || this.door || this.called.length < Math.max(10, this.usual() * (0.6 + 0.5 * this.keen()))) return
    this.leash = 175
    for (const m of this.called.slice(0, table.mob.most)) if (!this.mob.includes(m)) this.join(m, p, false, true)
    pace.plan = 'noise'
    this.peak(this.mob.length)
  }
  private hottest() {
    return Math.max(0, ...Object.values(this.pace.heat))
  }
  /**
   * They lose their hold on this one: something a few streets off takes the minds
   * of all but two, and those two stand back for a moment. Alone, that is the end
   * of the peak and nothing is sent for a while. With friends beside them who are
   * well it is those they go for, and the fight goes on round them. One streets
   * away is no help, and keeps the crowd that is after them.
   */
  private relieve(p: Player, down: boolean) {
    const pace = this.pace,
      s = this.s,
      crew = Object.values(s.players),
      off = (q: Player) => q.hp > 0 && dist(q, p) > beside,
      about = crew.filter((q) => !off(q)),
      others = about.filter((q) => q !== p && q.hp > 45).length,
      alone = others < about.length / 2,
      key = alone && about.length === crew.length ? 'relief' : 'relief ' + p.id,
      last = s.tick - (pace.did[key] ?? -9999)
    if (last < 30 * second) return
    const rested = this.rested(p)
    pace.did[key] = s.tick
    pace.power = Math.max(table.power.low, pace.power * (!alone ? 0.92 : down ? 0.6 : 0.8))
    pace.spared = Math.max(pace.spared ?? 0, s.tick + (alone ? table.relief : 15) * second)
    // A car alarm beside them would only call them all back: it gives out.
    for (const l of s.lures ?? []) if (l.kind === 'car' && dist(l, p) < l.radius) l.left = 0
    // In a lobby it is those in the same room.
    const after: { m: Zombie; d: number }[] = []
    for (const m of this.sim.active) {
      if (m.hp <= 0 || m.inside !== p.inside || m.beast || m.pile) continue
      const d = dist(m, p)
      if (m.alert ? d < 90 : d < 34 && (this.minds(m, p, 34) || (d < 12 && passing(s, m)))) after.push({ m, d })
    }
    // The rest of a herd they are in goes on by, and pays them no heed for as long.
    if (pace.herd) {
      const gone = new Set(after.map((a) => a.m))
      this.herdlings = this.herdlings.filter((m) => !gone.has(m))
      Object.assign(pace.herd, { ids: this.herdlings.map((m) => m.id), from: Math.max(pace.herd.from ?? 0, pace.spared) })
    }
    // Nor does anybody hang on to them.
    if (this.sim.clung(p)) delete p.held
    after.sort((a, b) => a.d - b.d)
    // Whoever still walks off from the last time goes on at its own pace, and
    // whoever stands and stares at somebody else goes as well.
    for (const m of this.leaving) this.sim.haste.delete(m)
    for (const { m } of this.staring) if (m.hp > 0) this.calm(m, s.players[this.whom] ?? p)
    this.leaving = []
    this.whom = p.id
    this.gone = s.tick
    // Nobody stays with someone who has nothing left to fight with, nor do the last
    // one or two when it is the second time in two minutes that they are let go.
    // One is enough for someone with little left, and two if they do very well. With
    // more left it is two, one more with someone who does well and one with someone who
    // hasn't been let off for a good while, and some of the others think again.
    const k = table.letoff,
      late = this.eased() > 0.4,
      strong = alone && !destitute(p) ? share(pace.power, k.power) : 0,
      most = destitute(p) || (last < 2 * minute && after.length < 3) ? 0 : late && p.hp < k.little ? 1 + Math.round(strong) : 2 + Math.round(strong) + (alone && rested ? k.more : 0),
      out = this.opening(p, after)
    let stay = 0,
      back = Math.round(k.back * strong)
    this.staring = []
    this.turning = []
    const near = Object.values(s.players).filter((q) => q !== p && q.hp > 0).sort((a, b) => dist(a, p) - dist(b, p))[0],
      call = alone || !near ? this.summons(p, after.map((a) => a.m)) : near
    if (call === near) this.call = undefined
    for (const { m, d } of after) {
      if (stay < most && m.kind !== 'heavy' && d < (down ? 3 : 9)) {
        // Too little of it left to call the others back, what they were about to
        // do comes to nothing, and there are two seconds to do something about them.
        // Later on they stop and look first, or those with little left are dead before they have turned round.
        m.alert = 6
        delete m.blow
        m.attack = rested ? 1.3 + 0.6 * stay : 2 + stay
        if (late) gaze(m, k.pause + 0.5 * stay)
        stay++
        continue
      }
      // Those beside a friend are after that one, but not when the friend is as badly off.
      if (crew.some((q) => q !== p && q.hp > (alone ? 45 : 0) && dist(m, q) < (alone ? 15 : d))) continue
      const own = (seeds(m.id) * 29) % 1
      // They leave off at once. Head after head goes round to it, and then they go:
      // straight off for a start and then, a few of them a tick, along the street.
      this.calm(m, p)
      if (alone && back && d < 14 && Math.cos(bearing(p, m) - out) < 0.35) {
        // On the way out stands nobody. Behind them and to the sides are some who only look round.
        back--
        const wait = 1.3 + 1.7 * own
        heed(m, call, wait)
        this.turning.push({ m, at: s.tick + wait * second })
        continue
      }
      // Nobody turns their back on someone within arm's reach: they look round at it
      // and then at them again, and stand there until they have got away.
      if (alone && late && d < k.stare) {
        heed(m, call, 0.4 + 0.5 * own)
        m.attack = 3.4
        this.staring.push({ m, till: s.tick + (2.4 + 0.9 * ((own * 13) % 1)) * second, call })
        continue
      }
      this.leaving.push(m)
      heed(m, call, (m.inside ? 0.5 : 0.7) + (m.inside ? 0.5 : 1.3) * own)
      // Out in the open its own feet do it, one quicker than another.
      if (!m.inside) this.sim.haste.set(m, (d < 16 ? 1.5 : 0.7) + 1.1 * ((own * 7) % 1))
    }
    const on = s.players[pace.on ?? '']
    if (!alone || (on && off(on))) {
      const gone = new Set(after.filter(({ m }) => !m.alert).map(({ m }) => m))
      this.mob = this.mob.filter((m) => !gone.has(m))
      pace.mob = this.mob.map((m) => m.id)
      return
    }
    pace.lull = 0.25
    // Those too far off to be told are in no hurry any more either.
    for (const m of this.mob) {
      if (this.leaving.includes(m)) continue
      this.sim.haste.delete(m)
      delete m.drawn
    }
    this.mob = []
    pace.mob = []
    this.queue = []
    if (this.door) this.climbOut(this.door)
    this.door = undefined
    this.go('quiet', table.relief)
  }

  private calm(m: Zombie, p: Pos) {
    m.alert = 0
    delete m.roused
    delete m.drawn
    delete m.blow
    this.sim.haste.delete(m)
    m.trek = this.off(m, p)
    this.stood.delete(m)
  }
  /** Which way they had best go: where the fewest of them stand and it leads on. */
  private opening(p: Player, them: { m: Zombie; d: number }[]) {
    let best = -Infinity,
      way = p.yaw
    for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI) / 8
      let n = 0.3 * Math.cos(a - p.yaw)
      for (const r of [3, 6, 10, 15]) if (this.sim.blocked(p.x + Math.sin(a) * r, p.z - Math.cos(a) * r, 0.5)) n -= 9 / r
      for (const { m, d } of them) n -= (Math.max(0, Math.cos(bearing(p, m) - a)) * 2) / Math.max(1.5, d)
      if (n <= best) continue
      best = n
      way = a
    }
    return way
  }
  // Those who stand and stare at whom they had in their hands, and those who only
  // look round at what called and then come back.
  private staring: { m: Zombie; till: number; call: Flat }[] = []
  private turning: { m: Zombie; at: number }[] = []
  private waver() {
    const { tick } = this.s,
      p = this.s.players[this.whom]
    this.staring = this.staring.filter(({ m, till, call }) => {
      if (m.hp <= 0) return false
      // Shot at, it turns on them again, like any other.
      if (m.hit) {
        delete m.trek
        return false
      }
      if (p?.hp > 0 && tick < till && dist(m, p) < table.letoff.clear) {
        if (!m.act) {
          m.alert = 6
          gaze(m, (till - tick) / second)
        }
        return true
      }
      if (p) this.calm(m, p)
      this.leaving.push(m)
      heed(m, call, 0.7 + 1.3 * ((seeds(m.id) * 29) % 1))
      if (!m.inside) this.sim.haste.set(m, 1.5)
      return false
    })
    this.turning = this.turning.filter(({ m, at }) => {
      if (m.hp <= 0 || m.alert) return false
      if (tick < at) return true
      delete m.trek
      if (!(p?.hp > 0)) return false
      // Heard, or nobody would know that it isn't over: the first of them calls for all.
      if (tick - this.sounded > 4 * second) this.shout(m)
      this.sim.arena.rouse(m, p, 20)
      return false
    })
  }

  // The ones closest in get out of the way first, rather than shuffle off. All of
  // them keep away from whom they let go for as long as that is to last.
  private leaving: Zombie[] = []
  private gone = 0
  private whom = ''
  // What has called them away: where it is, and the way there that keeps off whom they let go.
  private call?: { at: Flat; way: Way }
  /** A car alarm, or somebody's gun, on the side most of them stand on already. Which of the two, in turn. */
  private summons(p: Player, them: Zombie[]): Flat {
    const { way, s, pace } = this,
      sum = (part: (m: Zombie) => number) => them.reduce((n, m) => n + part(m) / (dist(m, p) + 0.1), 0),
      side = Math.atan2(
        sum((m) => m.x - p.x),
        sum((m) => p.z - m.z)
      ),
      score = (at: Flat, walk: number) => Math.cos(bearing(p, at) - side) - Math.abs(walk - 85) / 70
    this.call = undefined
    const known = way?.ready && !p.inside && dist(way.to, p) < 20 ? way : undefined
    let at: (Pos & { car?: Vehicle }) | undefined
    if (known) {
      const cars = s.vehicles
        .filter((v) => dist(v, p) > 45 && dist(v, p) < 125 && Math.abs(v.y - this.sim.ground(v.x, v.z)) < 2 && this.sim.alarmable(v))
        .map((v) => ({ x: v.x, y: v.y, z: v.z, car: v, walk: known.from(v) }))
        .filter((v) => v.walk > 50 && v.walk < 135)
        .sort((a, b) => score(b, b.walk) - score(a, a.walk))
      if (cars.length && !((pace.did['call car'] ?? -1) > (pace.did['call shots'] ?? 0))) at = cars[0]
      const spots = Array.from({ length: at ? 0 : 70 }, () => known.pick(this.random())).filter((c) => c.walk > 60 && c.walk < 125 && dist(c, p) > 50)
      at ??= spots
        .sort((a, b) => score(b, b.walk) - score(a, a.walk))
        .slice(0, 6)
        .find((c) => !this.seen(c, [p]))
      if (at) this.call = { at, way: new Way(this.ground, at, this.round(at, (x, z) => Math.hypot(x - p.x, z - p.z) < 9)) }
    }
    at ??= { x: p.x + Math.sin(side) * 90, y: p.y, z: p.z - Math.cos(side) * 90 }
    pace.did[at.car ? 'call car' : 'call shots'] = s.tick
    if (at.car) {
      // Heard as far as any, but nobody new comes for it.
      at.car.alarmed = true
      ;(s.lures ??= []).push({ id: 'car:' + at.car.id, kind: 'car', x: at.x, y: at.y, z: at.z, left: table.call.time, radius: table.call.radius, source: { x: at.x, y: at.y + 1, z: at.z } })
    } else this.sim.arena.cue('far-shots', { x: at.x, y: at.y + 1.4, z: at.z, id: 'shots' })
    return at
  }
  // Off along the street, round its corners, and straight away where there is none.
  private off(m: Zombie, p: Pos, ahead = 0): Flat {
    let to = m.inside || !ahead ? undefined : ((this.call?.way.ready && this.call.way.next(m, ahead)) || this.way?.away(m, ahead))
    // Not past them, when they have run since the way was found.
    if (to && dist(m, p) < 14 && (to.x - m.x) * (p.x - m.x) + (to.z - m.z) * (p.z - m.z) > 0) to = undefined
    const x = to ? to.x - m.x : m.x - p.x,
      z = to ? to.z - m.z : m.z - p.z,
      l = Math.hypot(x, z) || 1
    return { x: m.x + (x / l) * 45, z: m.z + (z / l) * 45 }
  }
  private leave() {
    const p = this.s.players[this.whom],
      { tick, pace } = this.s,
      quick = tick < this.gone + 6 * second,
      { call } = this
    call?.way.spread(this.lean ? 12 : 24)
    this.leaving = this.leaving.filter((m, i) => {
      if (p && m.hp > 0 && !m.alert && m.trek && tick < (pace!.spared ?? 0)) {
        if ((tick + i) % 20 || m.inside) return quick || !m.inside
        const near = dist(m, p) < 14,
          own = (seeds(m.id) * 53) % 1
        // Round what called them they stand, and look for whoever that was.
        if (call && !near && dist(m, call.at) < 4 + 9 * own) {
          this.sim.haste.delete(m)
          if (!held(m)) heed(m, call.at, 1 + 3 * own)
          return true
        }
        // Nowhere further to go: it stands there with its back to them.
        const was = this.stood.get(m)
        if (held(m) || !was || dist(was, m) > 0.8) this.stood.set(m, { x: m.x, z: m.z, tick })
        else if (tick - was.tick > (call ? 170 : 80) && dist(m, p) > 7) {
          heed(m, m.trek, 3 + 4 * own)
          return true
        }
        if (!quick) this.sim.haste.set(m, near ? 1.6 : call ? 0.8 + 0.8 * own : 0)
        if (quick || near || call || dist(m, m.trek) < 24) m.trek = this.off(m, p, 4)
        return true
      }
      this.sim.haste.delete(m)
      return false
    })
    // Indoors it is only to the far wall, where they stand about: it turns there itself.
    for (const m of this.leaving) {
      if (!m.inside || held(m) || m.topple) continue
      const l = dist(m, m.trek!) || 1
      const { x, z } = m
      this.sim.arena.walk(m, ((m.trek!.x - x) / l) * 0.024, ((m.trek!.z - z) / l) * 0.024)
      m.speed += 1.4
      if (Math.hypot(m.x - x, m.z - z) < 0.006) continue
      const turn = Math.atan2(m.trek!.x - x, z - m.trek!.z) - m.yaw
      m.yaw += Math.max(-0.12, Math.min(0.12, Math.atan2(Math.sin(turn), Math.cos(turn))))
    }
  }

  // Whom the next crowd is for: someone it can reach, and of those who have it
  // equally easy the one whose last crowd is longest ago. Whom nobody can walk to,
  // out on the lake or where a build-up has just come to nothing, comes after the
  // others, also in the middle of one.
  private missed = new Map<string, Flat>()
  private about(players: Player[]) {
    const pace = this.pace,
      s = this.s
    const able = (p: Player) => p.hp > 0 && !p.inside && (!p.held || this.sim.clung(p)) && this.low(p) && Math.abs(this.speed(p)) < 8
    const now = pace.on ? s.players[pace.on] : undefined
    const off = (p: Player) => {
      const at = this.missed.get(p.id)
      return +(this.sim.wet(p.x, p.z) || (!!at && dist(at, p) < 30))
    }
    if (now && able(now) && (players.length < 2 || (pace.phase !== 'quiet' && !(pace.phase === 'build' && !this.door && off(now) && players.some((p) => able(p) && !off(p)))))) return now
    const hot = (p: Player) => Math.floor((pace.heat[p.id] ?? 0) / 0.15),
      had = (p: Player) => pace.did['crowd ' + p.id] ?? 0
    const next = players.filter(able).sort((a, b) => off(a) - off(b) || hot(a) - hot(b) || had(a) - had(b))[0]
    if (!next) {
      // Indoors, up on a tower, in the air or away in a car: it waits for them,
      // and goes back to the build-up when they come down.
      if (s.tick % 30 === 0 && (pace.phase === 'build' || pace.phase === 'quiet')) pace.until = Math.max(pace.until, s.tick + 8 * second)
      return now && now.hp > 0 ? (pace.phase === 'peak' || pace.phase === 'fade' ? now : undefined) : undefined
    }
    if (pace.on !== next.id) {
      pace.on = next.id
      this.way = this.coming = this.ghost = undefined
      this.trail = []
      this.spots = []
      this.cried = false
    }
    return next
  }
  private speed(p: Player) {
    const v = p.vehicle || p.seat ? this.s.vehicles.find((a) => a.id === (p.vehicle || p.seat)) : undefined
    return v ? (v.air || v.wing || v.bag ? 99 : v.speed) : 0
  }
  private low(p: Player) {
    if (!p.roof) return !p.rig || p.rig.phase === 'spent'
    return p.y - this.sim.ground(p.x, p.z) < 7
  }
  private looks = 0
  private look(p: Player) {
    if (!this.looks++) return
    const old = this.way,
      { phase, until } = this.pace,
      // In the quiet it is only for the rare ones, and for when the quiet is over.
      // Never while a crowd still goes by it: they would turn off to where the player was.
      calm = !this.mob.length && ((phase === 'quiet' && until - this.s.tick > 6 * second) || (phase === 'fade' && !this.wind))
    if (!this.coming && (!old || dist(old.to, p) > (calm && !this.quest && !this.leaving.length ? 30 : 9))) this.coming = new Way(this.ground, { x: p.x, y: p.roof ? undefined : p.y, z: p.z }, this.round(p))
    // Little at first: a page just opened has the rest of the game to get going.
    if (this.coming?.spread(Math.min(this.lean ? 12 : 24, 3 + this.looks / 12))) {
      // Among cars parked so close that no way leads out between them: over them.
      const shut = this.coming.cells < 400 && !this.over
      this.over = shut
      if (!shut) this.way = this.coming
      this.coming = shut ? new Way(this.ground, this.coming.to) : undefined
    }
  }
  private over = false
  // Round parked cars, but for the ones right beside the place.
  private round(to: Flat, off?: (x: number, z: number) => boolean) {
    const parked = this.sim.parked(to, 135)
    return (x: number, z: number) => !!off?.(x, z) || (Math.hypot(x - to.x, z - to.z) > 4.5 && parked(x, z))
  }
  private hush(to: number) {
    if (this.eased() && to < 1) this.pace.lull = this.dulled(to)
    else delete this.pace.lull
  }
  /** Less far still for whoever does well and shoots a lot: it is not their own noise that is to bring the next of them. */
  private dulled(to: number) {
    return to * (1 - table.dulled * this.keen())
  }
  private go(phase: Phase, seconds: number) {
    const pace = this.pace
    if (phase !== 'fade') this.second = 0
    this.wish = this.plot = this.walls = undefined
    this.waited = 0
    this.cried = false
    pace.phase = phase
    pace.since = this.s.tick
    pace.until = this.s.tick + Math.round(seconds * second)
  }

  /** Whether any player could see a body there. */
  private seen(at: Pos, players: Player[], most = 320) {
    for (const p of players) {
      if (p.hp <= 0 && !p.down) continue
      const d = dist(at, p)
      if (d <= most && (d < 6 || this.clear(p, at))) return true
    }
    return false
  }
  // Whether nothing stands between them. Looked at here and there first and then
  // in between, so a house in the way is found at once; what is too thin for steps
  // that long hides nobody.
  private clear(p: Pos, at: Pos) {
    return this.line({ x: p.x, y: p.y + eyes, z: p.z }, at.x, at.y + 1.4, at.z)
  }
  private line(from: Pos, x: number, y: number, z: number, roof?: string) {
    const dx = x - from.x,
      dy = y - from.y,
      dz = z - from.z,
      d = Math.hypot(dx, dz),
      n = Math.ceil(d / (d < 45 ? 1.5 : d < 120 ? 3 : 4.5))
    for (const first of [4, 8, 2, 6, 1, 3, 5, 7])
      for (let i = first; i < n; i += 8) if (this.sim.solid(from.x + (dx * i) / n, from.y + (dy * i) / n, from.z + (dz * i) / n, from, roof)) return false
    return true
  }
  /**
   * Whether nobody at all can see one of them there: from no player's eyes, wherever
   * they look and through whatever sight, as far off as it is drawn on any screen,
   * nor from where those eyes will be in a moment, as a friend's own page is ahead
   * of this one. Its head, either shoulder and its shins are looked for, and what is
   * in doubt counts as seen. Only where this holds is one taken away or put down.
   */
  private hid(at: Pos, kind: Kind = 'shambler') {
    const h = tall[kind] ?? 1.85,
      { sim } = this
    for (const p of Object.values(this.s.players)) {
      const from = sim.eyes(p),
        d = dist(from, at)
      if (d > drawn) continue
      if (d < 6) return false
      const u = (at.z - from.z) / d,
        v = (from.x - at.x) / d,
        on = this.going.get(p.id),
        ahead = on && Math.hypot(on.u, on.v) > 1 ? { x: from.x + on.u * sooner, y: from.y, z: from.z + on.v * sooner } : undefined
      for (const [up, side] of parts) {
        const x = at.x + u * side,
          y = at.y + h * up,
          z = at.z + v * side
        // Behind a wall, in the dark of a room: from nowhere.
        if (sim.solid(x, y, z, from, p.roof)) continue
        if (this.line(from, x, y, z, p.roof) || (ahead && this.line(ahead, x, y, z, p.roof))) return false
      }
    }
    return true
  }
  /** Whether this one can be taken away with nobody to miss it. */
  private mayGo(m: Zombie, near = keep) {
    return Object.values(this.s.players).every((p) => dist(p, m) > near) && this.hid(m, m.kind)
  }
  /** This one if it can go, or another of those gathered who can. */
  private taken(m: Zombie | undefined, runners: number) {
    for (let k = 0; k < 4; k++) {
      if (m && m.hp > 0 && !m.alert && this.mayGo(m)) return m
      m = this.draw(1, runners)[0]
    }
  }

  // ---- Making up a crowd ----
  private size() {
    return Math.min(this.lean ? table.mob.lean : table.mob.most, Math.round(this.usual() * this.between([0.8, 1.25])))
  }
  private usual() {
    const pace = this.pace,
      k = table.mob,
      s = this.s,
      crew = Object.values(s.players).filter((p) => p.hp > 0).length
    const h = s.hours % 24
    // For someone who does well it is not more of them that come, but more who run.
    return (k.size[this.horde] ?? k.size.heavy) * (1 + k.grow * Math.min(9, pace.peaks)) * Math.min(k.full + k.fuller * this.keen(), pace.power) * (1 + k.crew * (crew - 1)) * (h >= 20 || h < 5.5 ? k.night : 1)
  }
  private runners() {
    const { runners, swift } = table.mob
    return runners * Math.min(1, this.pace.power + 0.15) + (swift - runners) * this.keen()
  }
  // Those standing about somewhere out of sight, the near ones first more often
  // than not: the streets round about go quiet before anything comes.
  private gather(players: Player[]) {
    const s = this.s,
      p = s.players[this.pace.on ?? ''] ?? players[0]
    const want = this.lean ? 46 : 72
    if (!this.pool) {
      if (p && s.tick >= this.again && this.band.length <= want / 2) this.pool = { at: 0, shells: Array.from({ length: 105 }, () => []) }
      return
    }
    // Everyone in the city is gone through over a quarter of a second or so, and
    // put with those about as far off.
    const { shells } = this.pool
    if (this.pool.at < s.zombies.length) {
      const end = Math.min(s.zombies.length, this.pool.at + 250)
      while (this.pool.at < end) {
        const m = s.zombies[this.pool.at++]
        if (!this.idle(m)) continue
        const d = p ? dist(m, p) : 0
        if (d > 62 && d < 1500) shells[Math.floor((d * (0.6 + 0.8 * this.random())) / 20)].push(m)
      }
      return
    }
    // One a tick: looking down a long street for each is the dear part.
    const m = shells.find((l) => l.length)?.pop()
    if (!m || this.band.length >= want) {
      this.pool = undefined
      this.again = s.tick + 12 * second
      return
    }
    // Runners are few, so room is kept for them.
    if (m.kind !== 'runner' && this.band.reduce((n, o) => n + (o.kind === 'runner' ? 0 : 1), 0) >= want * (0.62 - 0.27 * this.keen())) return
    if (this.idle(m) && !this.band.includes(m) && !players.some((q) => dist(q, m) < 62) && !this.seen(m, players, drawn)) this.band.push(m)
  }
  private idle(m: Zombie) {
    return m.hp > 0 && !m.inside && !m.roof && !m.alert && !m.trek && !m.pile && !m.burn && walkers.has(m.kind) && !this.mob.includes(m) && !this.herdlings.includes(m)
  }
  /** Takes that many of those gathered, with so many runners among them: 1 for nobody else. */
  private draw(n: number, runners: number) {
    this.band = this.band.filter((m) => this.idle(m))
    const fast = Math.min(Math.round(n * runners), this.band.filter((m) => m.kind === 'runner').length),
      out: Zombie[] = [],
      rest: Zombie[] = []
    let quick = 0,
      heavy = 0
    for (const m of this.band) {
      // Places are kept for the runners, who stand at the end of the band.
      const ok = m.kind === 'runner' ? quick < fast : runners < 1 && out.length - quick < n - fast && (m.kind !== 'heavy' || heavy < 1 + n / 14)
      if (!ok) rest.push(m)
      else {
        out.push(m)
        if (m.kind === 'runner') quick++
        if (m.kind === 'heavy') heavy++
      }
    }
    // Short of walkers: whoever is left. A pack is runners or nobody.
    while (runners < 1 && out.length < n && rest.length) out.push(rest.pop()!)
    this.band = rest
    return out
  }

  // ---- Where it comes from ----
  // Out of sight, with a way on foot that a body has actually walked.
  private scout(p: Player, players: Player[], want: number, [near, far]: number[], behind = false, ahead?: Cut) {
    const way = this.way
    if (!way || this.spots.length >= want) return
    if (this.ghost) return this.walk(way, p)
    let best: Spot | undefined,
      score = -Infinity
    // On the move they are met, not followed; standing, they are come up on from behind.
    const from = this.trail[0] ?? p,
      going = dist(from, p) > 6 && !behind ? bearing(from, p) : undefined
    for (let i = 0; i < (ahead ? 20 : 5); i++) {
      const c = way.pick(this.random())
      if (c.walk < near || c.walk > far || dist(c, p) < near * 0.75) continue
      if (this.spots.some((o) => dist(o, c) < 30 || Math.cos(bearing(p, o) - bearing(p, c)) > 0.6)) continue
      if (this.bad.some((o) => dist(o, c) < 14) || players.some((q) => q.hp > 0 && dist(q, c) < near * 0.7)) continue
      const back = going === undefined ? -Math.cos(bearing(p, c) - p.yaw) : 2 * Math.cos(bearing(p, c) - going)
      if (behind ? back < 0.2 : ahead && (going === undefined || back < 2 * ahead.from[0] || back > 2 * ahead.from[1] || this.seen(c, players))) continue
      const n = back + this.random() - Math.abs(c.walk - (near + far) / 2) / 90
      if (n > score) {
        score = n
        best = c
      }
    }
    if (!best || !this.hid(best)) return
    this.ghost = { spot: best, steps: 0, best: best.walk, body: this.spirit(best), ahead: ahead && { going: going!, sight: ahead.sight } }
  }
  private spirit({ x, y, z }: Pos): Zombie {
    return { id: 'ghost', x, y, z, yaw: 0, hp: 1, inside: '', roof: '', speed: 0, kind: 'shambler', hit: 0, dead: 0, phase: 0, climb: 0, alert: 1, tx: 0, tz: 0, attack: 0 }
  }
  private walk(way: Way, p: Player) {
    const g = this.ghost!,
      m = g.body
    for (let i = 0; i < 6; i++) {
      const to = way.next(m)
      if (!to || g.steps > (g.spot.walk + 30) * 4) return this.drop(g.spot)
      const d = Math.max(0.01, dist(m, to))
      this.sim.arena.walk(m, ((to.x - m.x) / d) * 0.4, ((to.z - m.z) / d) * 0.4)
      g.steps++
      // One who is to come from ahead has to come into sight there, and not from behind.
      if (g.ahead && g.steps % 5 === 0 && this.seen(m, [p])) {
        const front = Math.cos(bearing(p, m) - g.ahead.going)
        if (dist(m, p) < 16 || front < g.ahead.sight[0] || front > g.ahead.sight[1]) return this.drop(g.spot)
        this.spots.push(g.spot)
        this.ghost = undefined
        return
      }
      const left = way.from(m)
      if (left < g.best - 2) g.best = left
      // Not a metre nearer in sixteen steps' worth: something is in the way.
      else if (g.steps % 60 === 0 && left > g.best + 1) return this.drop(g.spot)
      if (left < 12 || dist(m, p) < 10) {
        this.spots.push(g.spot)
        this.ghost = undefined
        return
      }
    }
  }
  private drop(spot: Flat) {
    this.bad.push(spot)
    if (this.bad.length > 30) this.bad.shift()
    this.ghost = undefined
  }
  /** Room for that many round a place, on the way and out of sight. */
  private stand(at: Pos, i: number): Pos {
    const r = 1.15 * Math.sqrt(i + 0.6),
      a = i * 2.399963,
      q = this.sim.free(at.x + Math.cos(a) * r, at.z + Math.sin(a) * r, 0.45),
      walk = this.way?.from(at) ?? 0
    // Not over a wall or down a bank, where it is a long way round.
    if (i > 1 && walk < Infinity && Math.abs(this.way!.from(q) - walk) > r + 6) return this.stand(at, i >> 1)
    q.y = this.sim.ground(q.x, q.z, at.y + 0.5)
    return q
  }
  // One a tick at most, each looked at once more as it goes.
  private move() {
    const job = this.queue.shift()
    if (!job) return
    let { i } = job,
      to = this.stand(job.at, i)
    const m = job.m.hp > 0 && !job.m.alert && dist(job.m, to) < 1 ? job.m : this.taken(job.m, 0.3)
    if (!m) return
    // Closer in where the outermost would be seen.
    while (i && !this.hid(to, m.kind)) to = this.stand(job.at, (i >>= 1))
    if (!this.hid(to, m.kind)) {
      // They have come round the corner: the rest find another way in.
      this.band.push(m)
      if (job.after) this.late++
      return
    }
    this.sim.relocate(m, to)
    dress(m, [...this.mob, ...this.herdlings])
    job.after?.(m)
  }
  private send(list: Zombie[], at: readonly Spot[], p: Player) {
    this.leash = Math.max(85, ...at.map((a) => dist(a, p) + 25))
    list.forEach((m, i) => {
      this.queue.push({ m, at: at[i % at.length], i: Math.floor(i / at.length), after: (o) => this.join(o, p) })
    })
  }
  // `sent`: it knows already what it is coming for, and doesn't stop as it comes
  // into sight as one does that has only just noticed somebody.
  // Those who come because they heard something. They are not called off.
  private heard = new WeakSet<Zombie>()
  private join(m: Zombie, p: Player, sent = true, heard = false) {
    if (heard) this.heard.add(m)
    else this.heard.delete(m)
    this.sim.arena.rouse(m, p, 20)
    if (sent) m.roused = true
    this.mob.push(m)
    this.pace.mob.push(m.id)
  }

  // ---- The runners ----
  // One after another each of them is easily shot. So with someone who does well
  // they wait, each at the last corner out of sight, until there are enough of them
  // and the walkers have that player busy. Behind their back they come nearer
  // meanwhile. One calls, and a moment later they set out, the furthest first, to
  // be there all at once.
  private lurking = new Set<Zombie>()
  /** Who has been let go, and the tick each sets out. */
  private freed = new Map<Zombie, number>()
  // The tick they were last called, and since when enough of them are waiting.
  private last = 0
  private full = 0
  /** The tick one of them last called: each call is one arrival, so there is time between two of them. */
  private sounded = -Infinity
  private shout(at: Pos) {
    this.sounded = this.s.tick
    this.sim.arena.cue('pack-call', { x: at.x, y: at.y + 1.4, z: at.z, id: 'pack' })
  }
  private get packs() {
    return this.pace.phase === 'peak' && this.ripe(table.pack.power)
  }
  private pack(p: Player) {
    const k = table.pack,
      { tick } = this.s
    if (!this.packs || tick % 6) return
    const left = this.mob.filter((m) => m.hp > 0 && m.kind === 'runner' && !this.freed.has(m) && (this.lurking.has(m) || this.hidden.get(m) !== false)),
      far = new Map(left.filter((m) => this.lurking.has(m)).map((m) => [m, Math.min(99, this.way?.from(m) ?? 99)])),
      there = [...far.keys()].sort((a, b) => far.get(a)! - far.get(b)!)
    if (!there.length) return void (this.lurking.clear(), (this.full = 0))
    const n = Math.round(k.size[0] + (k.size[1] - k.size[0]) * this.keen()),
      since = tick - (this.last || this.pace.since)
    this.full = there.length >= Math.min(left.length, n) * 0.7 ? this.full || tick : 0
    const upon = this.mob.filter((m) => m.hp > 0 && m.kind !== 'runner' && dist(m, p) < 18).length,
      busy = upon >= k.busy || (upon > 2 && (p.reload > 0 || !p.gear[p.slot]?.ammo)),
      // Whoever has been come upon or shot at has no more reason to wait, nor have the others.
      found = [...this.lurking].some((m) => m.hp <= 0 || m.hit) || there.some((m) => dist(m, p) < 18 && !this.hidden.get(m))
    if (!found && (tick - this.sounded < table.pack.apart * second || (since < k.most * second && !(this.full && since > k.rest * second && (busy || tick - this.full > k.patience * second))))) return
    this.last = tick
    // And whoever has been come upon, however many are nearer on foot.
    const list = there.filter((m, i) => i < n || dist(m, p) < 18),
      most = far.get(list[list.length - 1])!
    for (const m of list) {
      this.freed.set(m, tick + (k.call + (most - far.get(m)!) / (4.7 + k.rush * this.keen())) * second)
      this.lurking.delete(m)
    }
    for (const m of this.lurking) if (m.hp <= 0) this.lurking.delete(m)
    this.shout(there[0])
  }
  /** Whether somebody has their eyes on that place, if it can be seen at all. */
  private eyed(at: Flat, players: Player[]) {
    return players.some((q) => q.hp > 0 && Math.cos(bearing(q, at) - q.yaw) > 0.4)
  }
  /** How much faster than its own pace one of them goes that has been let go: never as fast as whoever it is after can sprint. */
  private rush(m: Zombie, p: Player) {
    const { rush, time } = table.pack,
      own = 4.7 * (0.92 + 0.17 * Math.sin(m.phase)) * this.sim.arena.temper
    return this.s.tick - this.freed.get(m)! < time * second ? Math.max(0, Math.min(rush * this.keen(), this.sim.sprint(p) * 0.95 - own)) : 0
  }

  // ---- On the way ----
  // Out of sight they go along the streets, and in sight straight for whoever
  // they came for. They keep together, so that they arrive as a crowd.
  private march(players: Player[]) {
    const way = this.way,
      pace = this.pace,
      p = this.s.players[pace.on ?? ''],
      tick = this.s.tick
    if (!p) return
    // Whoever is after them on its own account is led round a corner as well.
    if (tick % 20 === 0) {
      const led = way && this.hunters > this.mob.length && dist(way.to, p) < 9
      this.loose = led ? this.sim.active.filter((m) => m.hp > 0 && (walkers.has(m.kind) || m.mother) && (m.alert ? dist(m, p) < (m.mother ? 90 : 30) : m.act !== 'heed' && this.minds(m, p, 26)) && !this.mob.includes(m)) : []
    }
    if (!this.mob.length && !this.loose.length) return
    let gone = false
    // How far on foot the ones out of sight still have to go, taken together.
    if (tick % 20 === 0 && way) {
      let sum = 0,
        n = 0
      for (const m of this.mob) {
        // Whoever a noise brings from further off is not waited for.
        if (m.hp <= 0 || !m.roused || !this.hidden.get(m)) continue
        sum += Math.min(90, way.from(m))
        n++
      }
      this.rank = pace.phase === 'peak' && tick - pace.since < (16 + 16 * this.keen()) * second && n > 5 ? sum / n : 0
      // And how far off the walkers are, half of them nearer: a runner stays among them.
      const walkers = this.mob.filter((m) => m.hp > 0 && m.roused && m.kind !== 'runner').map((m) => dist(m, p))
      this.body = pace.phase === 'peak' && tick - pace.since < 30 * second && walkers.length > 3 ? walkers.sort((a, b) => a - b)[walkers.length >> 1] : 0
    }
    this.room = true
    for (let i = 0; i < this.mob.length + this.loose.length; i++) {
      const own = i < this.mob.length,
        m = own ? this.mob[i] : this.loose[i - this.mob.length]
      if (m.hp <= 0) {
        gone ||= own
        continue
      }
      const turn = (tick + i * 7) % 20 === 0
      if (!turn || m.inside || m.climb || m.pile || m.roof || m.topple) continue
      const d = dist(m, p)
      // A bang, a call or a flare has this one's mind: that comes first.
      if (distracted({ x: m.x, z: m.z, inside: '' }, d, this.s.lures)) {
        this.stood.delete(m)
        this.sim.haste.delete(m)
      } else {
        const seen = this.seen(m, players, 130)
        this.hidden.set(m, !seen)
        const was = this.stood.get(m)
        const stuck = d > 2.5 && !!was && dist(was, m) < 1.2 && tick - was.tick > 45
        // From cell to cell first. If that brings it no further, along what is in
        // the way for a moment, and then the other way along it.
        if (stuck && (this.held.get(m) ?? 0) <= tick && (this.slip.get(m)?.till ?? 0) <= tick) {
          const n = (this.slip.get(m)?.n ?? 0) + 1
          if (!seen || n % 2) {
            this.slip.set(m, { n, till: 0, side: 0 })
            this.held.set(m, tick + 3 * second)
          } else if (this.room) {
            this.room = false
            const side = this.ends(m, p) || (lane(m) < 0 === n % 4 < 2 ? -1 : 1)
            this.slip.set(m, { n, till: tick + (m.kind === 'runner' ? 2.5 : 5) * second, side: n % 6 ? side : -side })
          }
        }
        const snag = seen && (stuck || (this.slip.get(m)?.till ?? 0) > tick)
        if (!was || dist(was, m) > 1.2) this.stood.set(m, { x: m.x, z: m.z, tick })
        else if (own && !seen && d > 16 && way && tick - was.tick > 150) {
          // Held up where nobody can see: a little further along.
          const next = way.next(m, 3),
            to = next && this.stand(next, 0)
          if (to && this.mayGo(m, 16) && this.hid(to, m.kind)) this.sim.relocate(m, to)
          this.stood.set(m, { x: m.x, z: m.z, tick })
        }
        const walk = way?.from(m) ?? Infinity
        // Left behind, or come down where no way leads on, under a bridge for one:
        // they give up, and in a peak are met with again further on.
        if (seen || walk < Infinity) this.lost.delete(m)
        else if (!this.lost.has(m)) this.lost.set(m, tick)
        if (!own && (seen ? walk > d * 4 + 12 : walk === Infinity)) continue
        if (own && (d > (seen || pace.phase !== 'peak' ? 160 : this.leash) || tick - (this.lost.get(m) ?? tick) > 5 * second)) {
          m.alert = 0
          this.sim.haste.delete(m)
          this.mob.splice(i--, 1)
          gone = true
          if (!seen && pace.phase === 'peak' && walkers.has(m.kind)) {
            this.band.push(m)
            this.late++
          }
          continue
        }
        if (own) m.alert = Math.max(m.alert, 8)
        // In sight it comes straight on, if that is a way at all: a low wall, a
        // rail or a bank can be looked over and not walked through.
        const straight = seen && walk < d * 1.25 + (d > 12 ? 5 : 8),
          slow = (this.held.get(m) ?? 0) > tick
        let to = way && walk < Infinity && (straight ? slow && d > 3.2 : d > 12 || seen) ? way.next(m, slow || seen ? 2 : 4) : undefined
        if (to && slow && this.room) {
          this.room = false
          to = way!.round(m, 3, (q) => this.sim.walks(m, q)) ?? to
        }
        // A runner that waits does so right before it would come into sight, or close by,
        // and comes on behind their back. Seen it stays there and looks, till they come near.
        const free = tick >= (this.freed.get(m) ?? Infinity),
          waits = own && this.packs && m.kind === 'runner' && !free,
          on = waits && !seen && walk < Infinity ? way!.next(m, 3) : undefined
        // Come upon, it stays until `pack` has seen that too, or it would come without a call.
        if (seen ? waits && this.lurking.has(m) : on && d > table.pack.near && (walk < table.pack.walk || this.seen(on, players, 130))) this.lurking.add(m)
        else this.lurking.delete(m)
        const creeps = this.lurking.has(m) && d > 21 && !this.eyed(m, players)
        if ((this.lurking.has(m) && !creeps) || (own && to && !seen && !free && !slow && d > 14 && walk < this.rank - 4)) {
          // Ahead of the others: it stands and waits for them, unseen.
          m.drawn = 1
          m.tx = m.x
          m.tz = m.z
          if (seen) gaze(m, 0.4)
          this.stood.delete(m)
        } else if (snag && !(slow && to) && this.wall(m, p)) {
          // Up against a car or a post: round it, some one way and some the other, on
          // their own feet and facing that way. Behind others they only wait their turn.
          const l = Math.max(0.3, d),
            side = 2 * (this.slip.get(m)?.side || (lane(m) < 0 ? -1 : 1))
          m.drawn = d < 13 ? 2 : 1
          m.tx = m.x + ((p.x - m.x) * 0.5 - (p.z - m.z) * side) / l
          m.tz = m.z + ((p.z - m.z) * 0.5 + (p.x - m.x) * side) / l
        } else if (to) {
          // Close to them as well it goes round what is in the way, and not at it.
          m.drawn = d < 13 ? 2 : 1
          if (slow) {
            m.tx = to.x
            m.tz = to.z
          } else this.abreast(m, to, seen ? 2 : 4)
        } else if (own && way && d > 14) {
          m.drawn = 1
          this.abreast(m, p, Math.min(9, (d - 9) * 0.6))
        } else {
          delete m.drawn
          m.tx = p.x
          m.tz = p.z
        }
        // At a trot, all together, until they are nearly there: then each for itself.
        // The runners jog along with the others and break out of the crowd at the end.
        if (own && d > (seen ? 11 : 16) && m.kind !== 'runner' && m.kind !== 'crawler' && dist(m, { x: m.tx, z: m.tz }) > 0.4) this.sim.haste.set(m, seen ? 1.3 + 0.9 * this.keen() : 2.1 + 2 * this.keen())
        else if (own && free) this.sim.haste.set(m, this.rush(m, p))
        else if (creeps) this.sim.haste.set(m, -1.6)
        else if (own && m.kind === 'runner' && !(waits && !seen) && this.body > 15 && d > 12 && d < this.body + 2) this.sim.haste.set(m, -2.3)
        else this.sim.haste.delete(m)
      }
    }
    if (gone) {
      this.mob = this.mob.filter((m) => m.hp > 0)
      pace.mob = this.mob.map((m) => m.id)
    }
  }

  // Until when one that was held up goes from cell to cell, and whether there is
  // still time this tick to try which way it gets out.
  private held = new WeakMap<Zombie, number>()
  private slip = new WeakMap<Zombie, { n: number; till: number; side: number }>()
  private lost = new WeakMap<Zombie, number>()
  private room = true
  private loose: Zombie[] = []
  /** Whether what keeps it from them is a car, a post or a house, and not the others in front of it. */
  private wall(m: Zombie, p: Player) {
    const l = Math.max(0.3, dist(m, p)),
      x = (p.x - m.x) / l,
      z = (p.z - m.z) / l
    return [0.5, 0.9, 1.4].some((d) => this.shut(m.x + x * d, m.y, m.z + z * d)) || this.sim.byVehicle({ x: m.x + x, y: m.y, z: m.z + z }, 1.2)
  }
  private shut(x: number, y: number, z: number) {
    return this.sim.blocked(x, z, 0.3) || this.sim.snag(x, z, 0.3, y) > 0
  }
  /** To which hand it ends sooner, felt along for eight metres: a row of barriers is longer than a car. */
  private ends(m: Zombie, p: Player) {
    const l = Math.max(0.3, dist(m, p)),
      x = (p.x - m.x) / l,
      z = (p.z - m.z) / l,
      shut = (a: number, b: number) => this.shut(a, m.y, b) || this.sim.byVehicle({ x: a, y: m.y, z: b }, 0.4),
      hands = [-1, 1].map((side) => ({ side, x: m.x, z: m.z }))
    if (lane(m) < 0) hands.reverse()
    for (let k = 0; k < 11; k++)
      for (const q of hands) {
        q.x -= z * q.side * 0.75
        q.z += x * q.side * 0.75
        for (let back = 0; back < 3 && shut(q.x, q.z); back++) {
          q.x -= x * 0.5
          q.z -= z * 0.5
        }
        if (![0, 0.5, 1, 1.5, 2, 2.5].some((d) => shut(q.x + x * d, q.z + z * d))) return q.side
      }
    return 0
  }
  // Each keeps to its own side of the way, or they would come round a corner in
  // single file, all of them hidden behind the first.
  private abreast(m: Zombie, to: Flat, wide: number) {
    const l = Math.max(1, dist(m, to)),
      off = lane(m) * wide,
      x = to.x - ((to.z - m.z) / l) * off,
      z = to.z + ((to.x - m.x) / l) * off,
      open = Math.abs(this.way!.from({ x, z }) - this.way!.from(to)) < Math.abs(off) * 1.5 + 5
    m.tx = open ? x : to.x
    m.tz = open ? z : to.z
  }

  // ---- The build-up ----
  private build(p: Player, players: Player[], left: number) {
    const pace = this.pace,
      s = this.s
    this.gather(players)
    pace.plan ??= this.choose()
    if (this.door) return this.pound(p, players)
    if (pace.herd && !this.by) return
    if (left > 12 * second && s.tick % 60 === 0 && !this.guesting()) this.event(p, players)
    // A few strays, never on top of a fight, nor in the quiet start of a first run.
    if (!this.stray) this.stray = Math.max(s.tick + this.between(table.strays.every) * second, s.truce ? s.truce + wary : 0)
    if (s.tick >= this.stray && left > 8 * second && this.hunters < table.strays.near && this.way?.ready) {
      this.scout(p, players, 1, table.strays.reach)
      if (this.spots.length && this.band.length > 3) {
        this.send(this.draw(Math.round(this.between(table.strays.size) * Math.min(1.3, Math.max(0.6, pace.power))), 0.35), this.spots, p)
        this.spots = []
        this.stray = 0
      }
      return
    }
    if (left > 9 * second) return
    // Where it will come from, and who.
    const sides = Math.min(3, (pace.peaks % 3 === 2 ? 3 : pace.peaks % 2 ? 2 : 1) + (this.keen() > 0.3 ? 1 : 0))
    // On open ground nowhere close is out of sight, so it looks further and further off.
    const [near, far] = table.mob.reach
    if (pace.plan !== 'rare') this.scout(p, players, sides, [near, Math.min(140, far + Math.max(0, 5 - left / second) * 8)])
    if (left > 0) return
    // Enough on them already: that is the peak.
    if (this.hottest() > 0.95 || this.around > table.mob.crowded) return this.peak(0)
    if (pace.plan === 'rare') return this.guesting() ? this.wake(p) : void (pace.plan = 'mob')
    // For someone who does well it can wait a little for them to come into a street,
    // out of the crossing or off the lawn. The clock stands still meanwhile, and the
    // places it has found are looked at again.
    if (!this.cried && this.waited < table.narrow.wait * second && this.ripe(table.narrow.power) && this.open360(p) > table.narrow.open) {
      if (this.waited++ % 30 === 0) this.spots = this.spots.filter((at) => dist(at, p) > near * 0.7 && !this.seen(at, players))
      pace.until++
      return
    }
    if (!this.spots.length) {
      if (left > -5 * second) return
      // Nowhere at all to come from unseen, on a lawn or in the middle of a bridge:
      // those standing about in plain view turn round instead, all of them at once,
      // and where they are few those further off as well.
      const n = this.size() - this.hunters,
        near = this.muster(p, n, 82),
        about = near.length > 5 ? near : this.muster(p, n, table.mob.open)
      if (about.length > 5) {
        const [m] = about
        this.sim.arena.cue('crowd-cry', { x: m.x, y: m.y + 1.5, z: m.z, id: 'crowd' })
        this.leash = 175
        for (const m of about) this.join(m, p, false)
        pace.plan = 'mob'
        return this.peak(about.length)
      }
      // Nobody can get here. It builds up again, and they will have moved on.
      this.bad = []
      this.missed.set(p.id, { x: p.x, z: p.z })
      this.go('build', this.between([20, 35]))
      return
    }
    // Someone who does well has them from two sides if there are any.
    if (!this.cried && this.keen() > 0.3 && this.spots.length < 2 && left > -7 * second) return
    if (!this.cried) {
      // Heard before it is seen, from where it comes.
      this.cried = true
      const at = this.spots[0]
      this.sim.arena.cue('crowd-cry', { x: at.x, y: at.y + 1.5, z: at.z, id: 'crowd' })
      if (pace.plan === 'breach') this.announce(at, p)
      return
    }
    if (pace.plan === 'breach') this.space()
    if (left > -3.5 * second) return
    const due = pace.plan === 'breach' && pace.due !== undefined,
      rooms = due ? this.rooms.filter((at) => this.hid(at)) : []
    // They have come to where all of it can be seen: from somewhere else, then.
    if (due && !rooms.length) return void ((this.rooms = []), (this.spots = []), (this.cried = false), (pace.until = s.tick + 5 * second))
    this.cried = false
    let n = Math.max(0, this.size() - Math.round(Math.max(this.hunters, this.called.length) * 0.7))
    if (due) {
      delete pace.due
      this.rooms = []
      for (const m of this.sim.breach(this.spots, (i) => rooms[i % rooms.length])) this.join(m, p)
      n = Math.max(0, n - this.mob.length)
    }
    // Now and then it is a pack, all of them running: fewer, and no time to think.
    const pack = pace.plan === 'mob' && pace.peaks > 2 && pace.power > 0.7 && this.random() < table.mob.pack ? this.draw(Math.ceil(n * 0.45), 1) : []
    const sent = pack.length > 4 ? pack : [...pack, ...this.draw(n - pack.length, this.runners())]
    this.send(sent, this.spots, p)
    this.peak(sent.length + this.mob.length)
  }
  // How long this crowd has waited for that.
  private waited = 0
  /** How much of what lies round somebody can be walked to straight: all of it on a lawn or a crossing, two thirds in a street between houses. */
  private open360(p: Player) {
    let n = 0
    for (let k = 0; k < 24; k++) if ((this.way?.from({ x: p.x + Math.sin((k * Math.PI) / 12) * 24, z: p.z - Math.cos((k * Math.PI) / 12) * 24 }) ?? 0) < 35) n++
    return n / 24
  }
  // Room for the new ones, out of sight. It is found while the first of them are
  // heard, a few a tick, and each place looked at again until they come.
  private rooms: Pos[] = []
  private space() {
    const { rooms, spots } = this,
      i = rooms.length < 80 ? rooms.length : this.s.tick % rooms.length,
      spot = spots[i % spots.length],
      ring = Math.floor(i / spots.length),
      at = rooms[i] ?? this.stand(spot, ring)
    // Spread out as a wave is, some would stand in plain view: those go closer in.
    rooms[i] = ring > 1 && !this.hid(at) ? this.stand(spot, Math.floor(ring * this.random() * 0.4)) : at
  }
  private muster(p: Player, n: number, far: number) {
    const from = new Map<Zombie, number>()
    for (const m of this.sim.active) if (dist(m, p) < far && this.idle(m) && this.way) from.set(m, this.way.from(m))
    return [...from.keys()].filter((m) => from.get(m)! < 130).sort((a, b) => from.get(a)! - from.get(b)!).slice(0, Math.max(0, n))
  }
  private choose(): Peak {
    const pace = this.pace
    if (this.guesting() && !pace.guest!.out) return 'rare'
    if (pace.due !== undefined) return 'breach'
    return 'mob'
  }
  private peak(size: number) {
    const pace = this.pace
    if (size || pace.plan === 'rare') pace.peaks++
    if (size && pace.on) {
      pace.did['crowd ' + pace.on] = this.s.tick
      this.missed.delete(pace.on)
    }
    this.fresh = false
    pace.cost = 0
    pace.size = size
    pace.last = pace.plan
    delete pace.plan
    this.hush(pace.last === 'noise' ? 1 : table.hush[1])
    this.spots = []
    this.rooms = []
    this.ghost = undefined
    this.stray = this.late = 0
    this.more = false
    this.cried = false
    this.last = this.full = this.flight = 0
    this.freed.clear()
    this.lurking.clear()
    this.go('peak', table.peak)
  }

  // ---- The peak and after ----
  private high(p: Player, players: Player[], left: number) {
    const pace = this.pace,
      up = this.s.tick - pace.since
    if (this.door) this.pound(p, players)
    const guest = this.guesting()
    this.pack(p)
    // What a noise brings goes on coming until it has hurt them, however worn they were before.
    if (left <= 0 || (this.hottest() >= 1.3 && (pace.last !== 'noise' || pace.cost > 30))) return this.ebb()
    // Too easy: there are more of them, from another side.
    if (this.late < 3 && !this.more && !guest && pace.last !== 'noise' && this.called.length < 6 && up > 6 * second && up < 32 * second && !this.queue.length && this.mob.length < pace.size * 0.35 && this.hottest() < 0.7 && p.hp > 60 && pace.power > 0.7) {
      this.more = true
      this.late = Math.round(pace.size * 0.75)
      this.ghost = undefined
    }
    if (this.late < 3 && !this.door) this.intercept(p, players)
    if (this.late > 2 && up < 44 * second && !this.queue.length) {
      this.scout(p, players, 1, table.mob.reach)
      if (!this.spots.length) return
      this.send(this.draw(this.late, 0.3 + (table.mob.swift - 0.3) * this.keen()), this.spots, p)
      this.spots = []
      this.late = 0
    }
    if (up < 12 * second || this.queue.length || this.door) return
    if (guest && (this.led || (guest.alert > 0 && dist(guest, p) < 70))) return
    if (this.mob.length <= pace.size * 0.2 && this.hunters < 5) this.ebb()
  }
  // Nobody who keeps running is ever caught. So for someone who does well some may
  // come from where they are running to, heard before they are round the corner:
  // runners from ahead, runners out of a side street, or walkers who bar the way.
  // Never the same twice in a row.
  private flight = 0
  private cut?: keyof typeof cuts
  private intercept(p: Player, players: Player[]) {
    const k = table.cut,
      { tick } = this.s,
      bold = this.bold()
    if (this.keen() < k.keen) return
    this.gather(players)
    if (tick - this.sounded < table.pack.apart * second) return
    if (p.speed < 5.5 || p.hp < k.least || this.mob.filter((m) => m.hp > 0 && dist(m, p) < 45).length < 5) return void (this.flight = 0)
    // Nowhere for one of them to come from: another, then.
    if (!this.flight || tick - this.flight > (k.after + 3) * second) {
      const others = (Object.keys(cuts) as (keyof typeof cuts)[]).filter((id) => id !== this.cut)
      this.flight = tick
      this.next = others[Math.floor(this.random() * others.length)]
      this.spots = []
      this.ghost = undefined
    }
    if (tick - this.flight < k.after * second) return
    const how = cuts[this.next!]
    this.scout(p, players, 1, k.reach, false, how)
    const [at] = this.spots
    if (!at) return
    this.spots = []
    if (this.band.length < 3) return
    const list = this.draw(Math.max(k.size, Math.round(this.usual() * (k.share + table.bold.share * bold))), how.runners)
    if (list.length < 3) return
    this.cut = this.next
    this.flight = 0
    if (how.runners) this.shout(at)
    else {
      this.sounded = tick
      this.sim.arena.cue('crowd-cry', { x: at.x, y: at.y + 1.5, z: at.z, id: 'crowd' })
    }
    this.send(list, [at], p)
    for (const m of list) if (m.kind === 'runner') this.freed.set(m, tick + table.pack.call * second)
  }
  private next?: keyof typeof cuts
  private ebb() {
    if (this.ripe(table.second.power) && this.pace.cost < 30 && this.random() < table.second.chance + table.bold.chance * this.bold()) this.second = this.s.tick + this.between(table.second.after) * second
    // Those still out of sight lose the scent, but for whom a noise brings.
    this.mob = this.mob.filter((m) => {
      if (m.hp <= 0) return false
      const p = this.s.players[this.pace.on ?? '']
      if (p && dist(m, p) < (this.hidden.get(m) ? 12 : 40)) return true
      if (!this.heard.has(m)) m.alert = Math.min(m.alert, 1)
      delete m.drawn
      this.sim.haste.delete(m)
      return false
    })
    this.pace.mob = this.mob.map((m) => m.id)
    this.queue = []
    // A shot or a howl doesn't carry as far for a while, or there would be no rest after it.
    this.pace.lull = this.dulled(table.lull)
    this.go('fade', table.fade)
  }
  private fade(p: Player, players: Player[], left: number) {
    const pace = this.pace,
      s = this.s
    // Second wind: a few come round behind while the last of it dies down.
    const row = rows.get('behind')!
    if (s.tick - pace.since === 2 * second && this.may(row) && pace.power > 0.6 && p.hp > 55 && this.hottest() < 1.1 && this.random() < (row.chance ?? 1)) this.wind = s.tick
    if (this.wind) {
      this.gather(players)
      this.scout(p, players, 1, row.reach, true)
      const at = this.spots[0]
      if (at && this.band.length && s.tick - this.wind > row.tell * second) {
        this.shout(at)
        this.send(this.draw(Math.round(3 + 3 * pace.power * this.random()), 1), [at], p)
        this.did(row)
        this.wind = 0
        this.spots = []
        this.sent = s.tick
        pace.until = Math.max(pace.until, s.tick + 14 * second)
        return
      }
      if (left > 0) return
      this.wind = 0
    }
    if (this.second) this.push(p, players)
    if (this.queue.length) return
    // Nor before those on their way have had time to get there.
    if (left > 0 && (this.second || (this.sent > pace.since && this.mob.some((m) => m.hp > 0)) || this.hunters || s.tick - pace.since < 4 * second)) return
    // The fight goes on: it is no rest until that is over, or has gone on too long.
    if (this.hunters > 7 && s.tick - pace.since < 4 * minute) return
    // How it went decides how big the next one is.
    const crew = Math.max(1, players.length),
      cost = pace.cost / crew,
      k = table.power
    // One that nobody was sent for says nothing about how easy they have it.
    this.mark(cost, cost < k.easy && !!pace.size)
    pace.power = Math.min(pace.top!, Math.max(k.low, pace.power * (cost > k.hard ? k.down : cost < k.easy && pace.size ? k.up[cost < 6 ? 1 : 0] : 1)))
    for (const m of this.mob) this.sim.haste.delete(m)
    this.mob = []
    pace.mob = []
    this.spots = []
    this.ghost = undefined
    this.bad = []
    const hurt = cost > k.hard || p.hp < 50
    pace.lull = this.dulled(table.lull - (hurt ? 0.1 : 0))
    this.go('quiet', this.between(table.quiet) + (hurt ? 18 : 0))
  }

  /** Just when it seems over they come again, from another side. Only for someone it has cost next to nothing. */
  private second = 0
  private sent = 0
  private push(p: Player, players: Player[]) {
    const k = table.second,
      { tick } = this.s,
      drop = this.wind || p.hp < 60 || tick > this.second + 16 * second
    if (drop) this.second = 0
    if (drop || (this.gather(players), tick < this.second)) return
    this.scout(p, players, 1, table.mob.reach)
    const [at] = this.spots
    if (!at || !this.band.length) return
    this.sim.arena.cue('crowd-cry', { x: at.x, y: at.y + 1.5, z: at.z, id: 'crowd' })
    this.send(this.draw(Math.max(4, Math.round(this.usual() * (k.share + table.bold.share * this.bold()))), k.runners), this.spots, p)
    this.spots = []
    this.second = 0
    this.sent = tick
    this.pace.until = Math.max(this.pace.until, tick + 32 * second)
  }
  /** Whoever has been badly hurt isn't pressed as hard again soon: the most there may be of it falls, and grows back with every crowd that was easy. */
  private mark(cost: number, easy: boolean) {
    const { pace } = this,
      { at, to, low, heals } = table.scar
    pace.top ??= table.power.high
    if (cost > at) pace.top = Math.max(low, Math.min(pace.top, pace.power) * to)
    else if (easy) pace.top = Math.min(table.power.high, pace.top * heals)
  }

  // ---- What else can happen ----
  private may(row: Row) {
    const pace = this.pace,
      at = pace.did[row.id]
    return this.s.tick >= row.minute * minute && (at === undefined || this.s.tick - at > row.rest * minute) && pace.last !== row.id
  }
  private did(row: Row) {
    this.pace.did[row.id] = this.s.tick
    this.pace.last = row.id
  }
  private event(p: Player, players: Player[]) {
    // One a build-up.
    if (this.plot || this.wish || this.walls || table.events.some(({ id }) => (this.pace.did[id] ?? -1) >= this.pace.since)) return
    if (this.random() > 0.15) return
    const due = table.events.filter((row) => row.phase === 'build' && this.may(row)),
      row = due[Math.floor(this.random() * due.length)]
    if (!row) return
    if (row.id === 'doors' || row.id === 'false') {
      if (this.hottest() >= 0.8) return
      const door = this.doorway(p, row, 20)
      if (door) this.knock(door, row)
      else this.walls = { row }
    } else if ((row.id === 'alarm' && this.alarm(p, players, row.reach)) || (row.id === 'bells' && this.bells(p, row.reach))) this.did(row)
    else if (row.id === 'herd' && this.band.length >= 18) this.wish = { row, tries: 90 }
  }
  private knock(door: Door, row: Row) {
    this.door = { ...door, since: this.s.tick, give: row.id === 'doors', first: [] }
    this.did(row)
  }

  // A shop or a lobby with a crowd in it, and a way from its door to the player.
  private doorway(p: Player, row: Row, far = row.reach[1]) {
    if (!this.way) return
    let rooms: Map<string, number> | undefined
    for (const a of this.sim.access) {
      const d = dist(a.door, p)
      if (d < row.reach[0] || d > far || a.name === 'garage' || this.way.from(a.door) > 75) continue
      if (!rooms) {
        rooms = new Map()
        for (const m of this.s.zombies) if (m.inside && m.hp > 0 && walkers.has(m.kind)) rooms.set(m.inside, (rooms.get(m.inside) ?? 0) + 1)
      }
      if ((rooms.get(a.id) ?? 0) >= 6 && this.doorOf(a) && !this.s.zombies.some((m) => m.inside === a.id && m.kind === 'brood')) return { id: a.id, at: a.door }
    }
  }
  // Any other front on the street, in plain view: the buildings with a lobby to
  // walk into are few. Only where a window is drawn, one the first of them can hang
  // through. The best places first, and one of them a tick is looked at to see if
  // it will do.
  private walls?: { row: Row; list?: { front: Front; at: Flat; score: number }[] }
  private fronts = fronts
  private front(p: Player) {
    const walls = this.walls!,
      { row } = walls
    if (this.pace.until - this.s.tick < 9 * second) return void (this.walls = undefined)
    if (!walls.list) {
      const h = this.s.hours % 24,
        late = h > 17.2 || h < 6.5
      walls.list = []
      for (const front of this.fronts) {
        const { x, z, to, light } = front
        if (Math.abs(x - p.x) > row.reach[1] + 2 || Math.abs(z - p.z) > row.reach[1] + 2) continue
        const at = { x: x + to.x * 1.4, z: z + to.z * 1.4 },
          d = dist(at, p),
          // How squarely it looks at them: along a wall there is nothing to see of it.
          face = (to.x * (p.x - at.x) + to.z * (p.z - at.z)) / d
        // Before their eyes and near enough to see it for what it is, and in the
        // evening where a lamp or the shop's own light falls on it.
        if (d > row.reach[0] && d < row.reach[1] && face > 0.3)
          walls.list.push({ front, at, score: 2 * Math.cos(bearing(p, at) - p.yaw) + 1.5 * face - Math.max(0, d - 13) / 5 + (late ? (light & 2 ? 1.4 : 0) + (light & 1 ? 0.7 : 0) : 0) + 0.3 * Math.min(2, front.left + front.right) + this.random() })
      }
      walls.list.sort((a, b) => a.score - b.score)
      return
    }
    const q = walls.list.pop()
    if (!q) {
      // None: the door of a lobby further off, if there is one.
      this.walls = undefined
      const door = this.doorway(p, row)
      return void (door && this.knock(door, row))
    }
    if (!((this.way?.from(q.at) ?? Infinity) < dist(q.at, p) + 12) || this.sim.blocked(q.at.x, q.at.z, 0.6)) return
    const at = { ...q.at, y: this.sim.ground(q.at.x, q.at.z) }
    if (!this.sim.visible({ x: p.x, y: p.y + eyes, z: p.z }, { ...at, y: at.y + 1.2 })) return
    // Some are built out before the house: there would be nothing to hide them behind the glass.
    const mouth = mouthOf(at, q.front.to, 1.4, q.front.sill)
    if (!gapsOf(q.front).every((side) => this.dark(mouth, side))) return
    this.walls = undefined
    this.knock({ id: q.front.id, at, to: q.front.to, front: q.front }, row)
  }
  // Blows on the inside of a door, harder and closer together, then it gives.
  // One time in three or so it doesn't.
  private pound(p: Player, players: Player[]) {
    const door = this.door!,
      row = rows.get(door.give ? 'doors' : 'false')!,
      t = (this.s.tick - door.since) / second,
      at = { x: door.at.x, y: door.at.y + 1.2, z: door.at.z, id: door.id },
      gaps = gapsOf(door.front)
    // The last blow waits a little for somebody to look round at the noise.
    if (t < row.tell || (door.give && t < row.tell + 4 && !door.out && !players.some((q) => q.hp > 0 && Math.cos(bearing(q, door.at) - q.yaw) > 0.6))) {
      const gap = t < row.tell * 0.45 ? 78 : t < row.tell * 0.75 ? 48 : 27
      // The first glass goes while there is still time to do something about it.
      const cracks = door.give ? [0.5, 0.72, 0.88].map((k) => Math.round(k * row.tell * second)) : [],
        crack = cracks.indexOf(this.s.tick - door.since)
      if (crack >= 0) {
        // Each pane for one of them.
        const side = gaps[crack] ?? 0
        this.sim.arena.cue('door-crack', door.to ? { ...at, x: at.x - door.to.z * side, z: at.z + door.to.x * side } : at)
        // The first of them is through it to the waist before the rest can follow.
        const m = door.to && crack < gaps.length && this.taken(undefined, 0)
        if (m) {
          // It may have hung in another one before.
          this.hung.delete(m)
          door.first.push(m)
        }
      }
      this.hang(door)
      if (crack < 0 && (this.s.tick - door.since) % gap === 0) this.sim.arena.cue('door-pound', at)
      return
    }
    if (door.out) {
      // Out they come, one on the heels of another, each through the same gap.
      if ((this.s.tick - door.since) % 13) return
      if (!door.out.length) return void (this.door = undefined)
      const m = this.taken(door.out.shift(), table.mob.runners),
        mouth = mouthOf(door.at, door.to!, 1.4, door.front?.sill),
        gap = gaps[Math.floor(this.random() * gaps.length)],
        side = gap + (this.random() - 0.5) * 0.6
      if (!m) return
      this.sim.relocate(m, indoors(mouth, this.dark(mouth, side) ? side : gap))
      dress(m, this.mob)
      this.comeOut(m, mouth)
      return this.join(m, p)
    }
    if (!door.give) return void (this.door = undefined)
    this.sim.arena.cue('door-give', at)
    const n = Math.max(5, Math.min(38, this.size()) - this.hunters)
    this.climbOut(door, p)
    if (!this.sim.access.some((a) => a.id === door.id)) {
      door.out = this.draw(n - this.mob.length, table.mob.runners)
      this.pace.plan = 'doors'
      return this.peak(door.out.length + this.mob.length)
    }
    this.door = undefined
    const inside = this.s.zombies.filter((m) => m.inside === door.id && m.hp > 0 && !m.alert).slice(0, n)
    // The nearest to the door first: they come out in a stream.
    for (const m of inside) this.join(m, p)
    this.pace.plan = 'doors'
    this.peak(inside.length)
  }
  // Those hanging through the glass: out of the dark behind it, and there they
  // stick, reaching, one beside the other.
  private hang(door: NonNullable<Pacing['door']>) {
    const { at, to, first } = door,
      gaps = gapsOf(door.front),
      // Through it to the waist: with a low sill they stand on the floor behind it,
      // and only a high one has to be got over.
      sill = door.front?.sill ?? 0.6,
      over = Math.min(0.55, Math.max(0.05, sill - 0.75))
    first.forEach((m, i) => {
      if (m.hp <= 0 || !to) return
      const last = this.hung.get(m) ?? this.s.tick,
        back = 1.6 + 0.2 * over + 0.9 * Math.max(0, 1 - (this.s.tick - last) / 26),
        side = gaps[i % gaps.length],
        x = at.x - to.x * back - to.z * side,
        z = at.z - to.z * back + to.x * side
      if (last === this.s.tick) {
        this.sim.relocate(m, { x, y: at.y, z })
        dress(m, first)
        this.hung.set(m, last)
      }
      Object.assign(m, { x, z, yaw: Math.atan2(to.x, -to.z) + 0.2 * Math.sin(this.s.tick / 23 + i * 2), climb: lifted(over + 0.04 * Math.sin(this.s.tick / 11 + i * 1.7)) })
    })
  }
  /** Out over the sill, on to the pavement. */
  private climbOut({ at, to, first, front }: NonNullable<Pacing['door']>, p?: Player) {
    for (const m of first.splice(0)) {
      if (m.hp <= 0 || !to) continue
      this.comeOut(m, mouthOf(at, to, 1.4, front?.sill))
      if (p) this.join(m, p)
    }
  }

  // ---- Out of a house ----
  /** From where it is, behind a window or a door, it walks out on its own feet. */
  private comeOut(m: Zombie, mouth: Mouth) {
    this.through.push({ m, ...mouth, ...placed(m, mouth), up: 0.68 * Math.sin(Math.min(1, m.climb / 1.4) * Math.PI) })
    m.climb = Math.max(m.climb, lifted(0.02))
  }
  // At their own pace, with a leg over the sill, until there is nothing over them.
  private emerge(players: Player[]) {
    this.through = this.through.filter((o) => {
      const { m, at, to, wall, sill } = o
      if (m.hp <= 0 || m.inside) return false
      const hunted = m.alert > 0 && players.length > 0,
        own = (m.kind === 'runner' ? 4.7 : m.kind === 'heavy' ? 1.62 : m.kind === 'crawler' ? 1.04 : 1.18) * (0.92 + 0.17 * Math.sin(m.phase)) * this.sim.arena.temper,
        speed = own + (hunted && m.kind !== 'runner' && m.kind !== 'crawler' ? 1.3 + 0.9 * this.keen() : 0),
        // Slower for a moment where there is a sill to get over.
        out = wall - o.back,
        high = Math.min(0.6, Math.max(0.03, sill - 0.1)),
        over = Math.max(0, 1 - ((out - 0.1) / 0.6) ** 2)
      o.back -= (speed * (1 - 0.5 * high * over)) / second
      o.up += Math.max(-0.045, Math.min(0.045, high * over - o.up))
      // Clear of whatever stands beside the way out, if it is that long.
      if (out > outside) o.side -= Math.sign(o.side) * Math.min(Math.abs(o.side), speed / second)
      const x = at.x - to.x * o.back - to.z * o.side,
        z = at.z - to.z * o.back + to.x * o.side,
        free = out > outside && !this.sim.blocked(x, z, 0.35)
      Object.assign(m, { x, z, y: out > 0 ? this.sim.ground(x, z, at.y + 0.5) : m.y, yaw: Math.atan2(to.x, -to.z), climb: free ? 0 : lifted(Math.max(0.02, o.up)), speed })
      return !free && o.back > -0.1
    })
  }
  /** Whether it is all dark there, behind the wall: solid, for whoever looks from outside. */
  private dark(mouth: Mouth, side: number) {
    const { x, y, z } = indoors(mouth, side)
    return [0.4, 1.1, 1.8].every((up) => this.sim.solid(x, y + up, z))
  }
  /** The door of a house one can walk into, as those in it come out by it: the first wall behind the place before it that is as high as they are. */
  private doorOf(a: Access): Mouth | undefined {
    const known = this.doors.get(a.id)
    if (known !== undefined) return known || undefined
    const { door, front } = a,
      ways = [...(front ? [Math.atan2(front.x - door.x, front.z - door.z)] : []), ...Array.from({ length: 16 }, (_, k) => (k * Math.PI) / 8)]
    let best: Mouth | undefined
    for (const [i, w] of ways.entries()) {
      if (i === 1 && front && best) break
      const to = { x: -Math.sin(w), z: -Math.cos(w) },
        full = (r: number) => [0.4, 1.1, 1.8].every((up) => this.sim.solid(door.x - to.x * r, door.y + up, door.z - to.z * r))
      let wall = 0.6
      while (wall < 3.4 && !full(wall)) wall += 0.1
      if (wall < (best?.wall ?? 3.4) && full(wall + 0.3)) best = mouthOf(door, to, wall, 0)
    }
    this.doors.set(a.id, best ?? false)
    return best
  }
  private doors = new Map<string, Mouth | false>()
  // The doors with no dark behind them: since when nobody has got out, when somebody last
  // stood there, how many places near by have been looked at, which of them was out of
  // sight, and when the next may go there or out of the door.
  private vain = new Map<string, { since: number; last: number; looked: number; good?: number; next: number }>()
  /**
   * One of those in a house has come to its door. Whether it is out: from the dark
   * behind the door, or if that is no hiding place, as a wall can be thin and a door
   * stand far from its house, from round a corner near it. Failing that it waits inside.
   * A door that never gives would be worse than one of them seen in it, though: where
   * nobody has got out for ten seconds they step out of it as they are, one at a time.
   */
  leaves(m: Zombie, a: Access) {
    const { tick } = this.s,
      // So that they don't stand in each other.
      gap = 0.7 * second,
      // All but the first of this is a look down the street from everybody's eyes, and a
      // whole lobby may stand there waiting: each of them takes its turn at it.
      turn = !((tick + Math.floor(m.phase * 97)) % 15),
      mouth = this.doorOf(a),
      side = lane(m) * 0.35,
      at = mouth && indoors(mouth, side)
    if (mouth && at && (this.dark(mouth, side) || (turn && this.hid(at, m.kind)))) {
      Object.assign(m, at, { inside: '' })
      this.comeOut(m, mouth)
      this.vain.delete(a.id)
      return true
    }
    if (!turn) return false
    let wait = this.vain.get(a.id)
    // Whoever stood there last has long gone: it begins anew.
    if (!wait || tick - wait.last > 3 * second) this.vain.set(a.id, (wait = { since: tick, last: tick, looked: 0, next: 0 }))
    wait.last = tick
    for (const k of [tick < wait.next ? undefined : wait.good, wait.looked++]) {
      if (k === undefined) continue
      if (k === wait.good) delete wait.good
      const r = 5 + 2 * (k % 12),
        q = this.sim.free(a.door.x + r * Math.cos(k * 2.399963), a.door.z + r * Math.sin(k * 2.399963), 0.45),
        by = this.way ? Math.abs(this.way.from(q) - this.way.from(a.door)) : 0
      if (dist(q, a.door) > 32 || Math.abs(q.y - a.door.y) > 3 || by > r + 12 || !this.hid(q, m.kind)) continue
      this.sim.relocate(m, q)
      m.inside = ''
      Object.assign(wait, { since: tick, good: k, next: tick + gap })
      return true
    }
    if (tick - wait.since < 10 * second || tick < wait.next) return false
    wait.next = tick + gap
    const yaw = Math.atan2(m.tx - a.door.x, a.door.z - m.tz)
    this.sim.relocate(m, a.door)
    Object.assign(m, { inside: '', yaw })
    return true
  }
  // A parked car goes off with nobody near it, in plain view if there is one.
  private alarm(p: Player, players: Player[], [near, far]: number[]) {
    const cars = this.s.vehicles.filter((v: Vehicle) => this.sim.alarmable(v) && Math.abs(v.y - p.y) < 8 && dist(v, p) > near && dist(v, p) < far)
    const car = cars.slice(0, 4).find((v) => this.seen({ ...v, y: v.y + 0.2 }, players)) ?? cars[0]
    if (car) this.sim.arena.alarm(car)
    return !!car
  }
  private bells(p: Player, [near, far]: number[]) {
    const s = this.s,
      site = this.sim.lureSites.find((a) => a.kind === 'bells' && dist(a.at, p) > near && dist(a.at, p) < far && !((s.rung?.[a.id] ?? 0) > s.hours) && !s.lures?.some((l) => l.id === a.id))
    if (!site) return false
    // Nobody is ringing it. Half as loud as on the rope, or half the city would go.
    ;(s.lures ??= []).push({ id: site.id, kind: 'bells', x: site.at.x, y: site.at.y, z: site.at.z, left: table.bells.time, radius: table.bells.radius, source: site.source })
    ;(s.rung ??= {})[site.id] = this.sim.after(0.5)
    return true
  }

  // ---- A herd going by ----
  // Dozens, calm, five abreast along a street the player can see and close by them.
  // Whoever stands still is not looked at twice. Any shot brings the lot.
  private wish?: { row: Row; tries: number }
  private plot?: { to: Flat; way: Way; row: Row; tries: number; left: number; lines: Line[]; ghost?: { body: Zombie; steps: number }; line?: Line & { steps: Flat[]; ring: Flat[]; plain: number; near: number; lead: number; off: number; x: number; z: number } }
  // The tick it sets off, and each one's place in the column.
  private setOff = 0
  private place = new WeakMap<Zombie, { file: number; wait: number }>()
  // How near the middle of it has come to them, and whether it has gone by.
  private nearest = Infinity
  private by = false
  // Where it is bound: one place a tick is tried.
  private herd(p: Player, players: Player[]) {
    const { row } = this.wish!
    if (!this.way || this.hunters || !this.wish!.tries--) return void (this.wish = undefined)
    const to = this.some(this.way, (a) => a.walk > 36 && a.walk < 74 && dist(a, p) > 32)
    // Round a corner, or well down the street.
    if (!to || (dist(to, p) < 68 && this.seen({ ...to, y: this.sim.ground(to.x, to.z) }, players))) return
    const from = { x: p.x, z: p.z },
      off = row.reach[0],
      { tries } = this.wish!
    this.wish = undefined
    this.plot = { to, row, left: tries - 14, tries: 0, lines: [], way: new Way(this.ground, to, this.round(to, (x, z) => Math.hypot(x - from.x, z - from.z) < off)) }
  }
  // The first that will do of a few dozen places on a way.
  private some(way: Way, will: (at: Pos & { walk: number }) => boolean) {
    for (let k = 0; k < 60; k++) {
      const at = way.pick(this.random())
      if (at.walk < Infinity && will(at)) return at
    }
  }
  private lay(p: Player, players: Player[]) {
    const plot = this.plot!,
      { way, to, row } = plot
    if (this.pace.phase !== 'build' || this.pace.until - this.s.tick < 8 * second || this.hunters > 3) return void (this.plot = undefined)
    if (!way.spread(this.lean ? 10 : 20)) return
    // The far end: out of sight, with room there for all of them, and a stretch in
    // plain view in between. It is looked along three places a tick.
    const line = plot.line
    if (line) {
      for (let k = 0; k < 3 && line.steps.length; ) {
        const a = line.steps.pop()!,
          d = dist(a, p)
        if (d > 75) continue
        k++
        if (!this.clear(p, { ...a, y: this.sim.ground(a.x, a.z) })) continue
        if (d > 36) line.off++
        if (d > 48) continue
        line.lead = line.steps.length
        line.plain++
        line.x += a.x
        line.z += a.z
      }
      if (line.steps.length) return
      // Three places in view are twenty metres of street.
      if (line.plain < 3) return void (plot.line = undefined)
      const q = line.ring.pop()
      if (q) {
        if (!this.sim.blocked(q.x, q.z, 0.4) && this.seen({ ...q, y: this.sim.ground(q.x, q.z) }, players)) plot.line = undefined
        return
      }
      plot.line = undefined
      // Best of all ahead of them, and against the evening sky.
      const to = bearing(p, { x: line.x / line.plain, z: line.z / line.plain }),
        h = this.s.hours % 24,
        // Near enough to see their faces, not half a minute before they come round
        // the corner, and not in sight for long before they are there.
        score = Math.min(8, line.plain) - line.near / 2.5 - Math.abs(line.lead - 3) / 2 - line.off / 2 + 3.5 * Math.cos(to - p.yaw) + (h > 16 && h < 19.6 ? 1.5 * Math.cos(to - sunset) : 0)
      plot.lines.push({ at: line.at, by: line.by, score })
      plot.lines.sort((a, b) => b.score! - a.score!)
      return
    }
    // Close enough to count their faces, and soon there.
    if (plot.tries++ < 50 && plot.lines.length < 5) {
      // From where the way leads by them, or very nearly.
      const past = this.way!.from(to),
        c = this.some(way, (a) => a.walk > 60 && a.walk < 145 && dist(a, p) > 32 && this.way!.from(a) + past - a.walk < 24)
      if (!c) return
      const steps: Flat[] = []
      let a: Flat = c,
        by: Flat = c
      for (let k = 0; k < 90 && dist(a, to) > 4; k++) {
        const b = way.next(a, 1)
        if (!b || (b.x === a.x && b.z === a.z)) break
        a = b
        if (dist(a, p) < dist(by, p)) by = a
        if (k % 3 === 0) steps.push(a)
      }
      const at = { ...c, y: this.sim.ground(c.x, c.z) },
        near = dist(by, p)
      if (near <= row.reach[1] && !this.seen(at, players))
        plot.line = { at, steps, plain: 0, lead: 0, off: 0, near, by, x: 0, z: 0, ring: Array.from({ length: 6 }, (_, k) => ({ x: at.x + 7 * Math.cos(k * 1.05), z: at.z + 7 * Math.sin(k * 1.05) })) }
      return
    }
    const [best] = plot.lines
    if (!best) {
      // Somewhere else, then.
      this.plot = undefined
      if (plot.left > 0) this.wish = { row, tries: plot.left }
      return
    }
    // One of them goes ahead, whom nobody sees: where it is held up they would all be.
    const ghost = (plot.ghost ??= { steps: 0, body: this.spirit(best.at) })
    for (let k = 0; k < 8 && dist(ghost.body, to) > 6; k++) {
      const { body } = ghost,
        on = way.next(body)
      if (!on || ++ghost.steps > best.at.walk * 3.4) {
        plot.lines.shift()
        plot.ghost = undefined
        return
      }
      const d = Math.max(0.01, dist(body, on))
      this.sim.arena.walk(body, ((on.x - body.x) / d) * 0.4, ((on.z - body.z) / d) * 0.4)
    }
    // Nobody is told to hold their fire with one of them already coming at them.
    if (dist(ghost.body, to) > 6 || this.hunters || this.seen(best.at, players)) return
    this.plot = undefined
    // They are there before anyone is told, so the notice is never empty: heard
    // first, then told of, then seen. Till a little after the notice they hear
    // nothing themselves, which is time to lower the gun.
    this.pace.until = Math.max(this.pace.until, this.s.tick + 16 * second)
    const n = Math.min(this.band.length, this.lean ? table.herd.lean : table.herd[this.horde])
    const list = this.draw(n, 0.1),
      street = this.street(best.by)
    this.herdWay = way
    this.setOff = this.s.tick + 1.5 * second
    this.pace.herd = { ids: [], to, until: this.s.tick + 120 * second, from: this.s.tick + 40 * second, say: 'A crowd is coming ' + (street ? 'along ' + street : 'this way') + '. ' + still }
    this.nearest = Infinity
    this.by = false
    this.herdlings = []
    list.forEach((m, i) =>
      this.queue.push({
        m,
        at: best.at,
        i,
        after: (o) => {
          this.herdlings.push(o)
          this.pace.herd?.ids.push(o.id)
        },
      })
    )
    this.did(row)
  }
  private pass(players: Player[]) {
    const pace = this.pace,
      p = this.s.players[pace.on ?? '']
    if (this.wish && p) this.herd(p, players)
    if (this.plot && p) this.lay(p, players)
    if (this.walls && p) this.front(p)
    const herd = pace.herd,
      row = rows.get('herd')!,
      tick = this.s.tick
    if (!herd) return
    this.herdWay ??= new Way(this.ground, herd.to, this.round(herd.to))
    if (!this.herdWay.spread(20) || tick < this.setOff) return
    // The first of them set off first, five abreast and never quite in step.
    if (this.herdlings.length && !this.place.has(this.herdlings[0]) && !this.queue.length) {
      const from = new Map(this.herdlings.map((m) => [m, this.herdWay!.from(m)])),
        pace = 1.05 + table.herd.pace
      this.herdlings.sort((a, b) => from.get(a)! - from.get(b)!).forEach((m, i) => this.place.set(m, { file: (i % 5) - 2, wait: Math.max(0, Math.floor(i / 5) * 1.25 - (from.get(m)! - from.get(this.herdlings[0])!) / pace) * second }))
      this.setOff = tick
    }
    if (herd.say && (tick - this.setOff > row.tell * second || (tick % 6 === 0 && this.herdlings.some((m, i) => i % 5 === (tick / 6) % 5 && this.seen(m, players))))) {
      if (p) this.tell(this.hunters ? herd.say.replace(still, 'Get out of its way.') : herd.say, p)
      delete herd.say
      herd.from = tick + deaf * second
    }
    let roused = 0,
      going = 0,
      x = 0,
      z = 0
    // Their feet from the front of it and from the back in turn.
    const caller = this.herdlings[(Math.floor(tick / 24) * 17) % (this.herdlings.length || 1)]
    if (tick % 24 === 0 && caller?.hp > 0) this.sim.arena.cue(tick % 168 === 0 && dist(caller, p ?? caller) > 20 ? 'herd-far' : 'herd-pass', { x: caller.x, y: caller.y + 0.8, z: caller.z, id: caller.id })
    this.herdlings.forEach((m, i) => {
      if (m.hp <= 0) return
      if (m.alert) {
        this.sim.haste.delete(m)
        return void roused++
      }
      x += m.x / this.herdlings.length
      z += m.z / this.herdlings.length
      if (dist(m, herd.to) < 9) return void this.sim.haste.delete(m)
      going++
      const { file, wait } = this.place.get(m) ?? { file: (i % 5) - 2, wait: 0 }
      if (tick < this.setOff + wait || (tick + i) % 2) return
      let to = (tick + i * 5) % 16 < 2 ? this.herdWay!.next(m, 2) : undefined
      if (to) {
        // Held up at a car or a kerb: from cell to cell till it is past that.
        const was = this.stood.get(m)
        if (!was || dist(was, m) > 1) this.stood.set(m, { x: m.x, z: m.z, tick })
        else if (tick - was.tick > 100) {
          this.held.set(m, tick + 2.5 * second)
          to = this.herdWay!.round(m, 3, (q) => this.sim.walks(m, q)) ?? to
        }
        if ((this.held.get(m) ?? 0) > tick) {
          m.tx = to.x
          m.tz = to.z
          to = undefined
        }
      }
      if (to) {
        // Abreast, not in single file, but for a corner of a house in the way.
        const l = Math.max(0.5, dist(m, to)),
          off = (file + lane(m) * 0.4) * 1.15,
          x = to.x - ((to.z - m.z) / l) * off,
          z = to.z + ((to.x - m.x) / l) * off,
          room = !this.sim.blocked(x, z, 0.45)
        m.tx = room ? x : to.x
        m.tz = room ? z : to.z
        this.part(m, players)
      }
      // Their own feet do the rest, with this much more than a wanderer's pace.
      if (!this.sim.haste.has(m)) this.sim.haste.set(m, table.herd.pace * (1 + 0.12 * lane(m)))
    })
    // Found out: the whole herd is the peak.
    if (roused > 6 && p) {
      for (const m of this.herdlings) if (m.hp > 0) this.join(m, p, false)
      this.pace.plan = 'mob'
      this.endHerd()
      return this.peak(this.mob.length)
    }
    // Once it has gone by, what was coming comes, while its last ones go round the corner.
    const gone = !!p && !this.queue.length && dist({ x, z }, p) > 190,
      over = gone || (going <= this.herdlings.length * 0.2 && !this.queue.length) || tick > herd.until
    if (p && !this.by && !this.queue.length) {
      const d = dist({ x, z }, p)
      this.nearest = Math.min(this.nearest, d)
      if (over || d > Math.max(40, this.nearest + 12)) {
        this.by = true
        if (pace.phase === 'build') pace.until = Math.max(pace.until, tick + 14 * second)
      }
    }
    if (over) this.endHerd()
  }
  // Somebody in their way who stands still they go round, a little more than an arm's length off.
  private part(m: Zombie, players: Player[]) {
    const l = dist(m, { x: m.tx, z: m.tz }) || 1,
      x = (m.tx - m.x) / l,
      z = (m.tz - m.z) / l,
      q = players.find((q) => q.hp > 0 && !q.inside && dist(m, q) < 8 && x * (q.x - m.x) + z * (q.z - m.z) > 0)
    if (!q) return
    const off = (q.z - m.z) * x - (q.x - m.x) * z
    if (Math.abs(off) > 2.6) return
    const side = Math.abs(off) < 0.3 ? Math.sign(lane(m)) : Math.sign(off),
      way = [side, -side].map((k) => ({ x: q.x + z * k * 2.9, z: q.z - x * k * 2.9 })).find((a) => !this.sim.blocked(a.x, a.z, 0.4))
    if (way) Object.assign(m, { tx: way.x, tz: way.z })
  }
  private endHerd() {
    for (const m of this.herdlings) this.sim.haste.delete(m)
    delete this.pace.herd
    this.herdlings = []
    this.herdWay = undefined
  }

  // ---- The rare ones ----
  private guesting() {
    const g = this.pace.guest
    if (g && this.visitor?.id !== g.id) this.visitor = this.s.zombies.find((m) => m.id === g.id)
    return g && this.visitor && this.visitor.hp > 0 ? this.visitor : undefined
  }
  private creatures(p: Player) {
    const pace = this.pace,
      s = this.s
    // Met on their own account: that counts, and the next one waits its turn.
    for (const m of this.sim.active) {
      if (m.hp <= 0 || !rares.has(m.kind) || m.inside !== p.inside || dist(m, p) > 55) continue
      if (pace.guest?.id !== m.id && pace.met[m.kind] !== undefined && s.tick - pace.met[m.kind] < 20 * second) continue
      if (m.alert > 0 || this.clear(p, m)) {
        // One of a kind they know, met by chance, holds up the next for less: or
        // the last of the new ones would never have its turn.
        const known = pace.met[m.kind] !== undefined && pace.guest?.id !== m.id
        pace.met[m.kind] = s.tick
        pace.rare = Math.max(pace.rare, s.tick + (known ? 1 : table.apart) * minute)
        // After them already: this peak is its own, and no crowd is sent on top.
        if (m.alert > 0 && pace.phase === 'build' && !pace.guest && !this.door) {
          pace.guest = { id: m.id, kind: m.kind, since: s.tick, out: true }
          pace.plan = 'rare'
          this.peak(0)
        }
      }
    }
    const g = pace.guest
    if (g) {
      const m = this.guesting()
      if (!m || dist(m, p) > 260 || s.tick - g.since > 5 * minute) {
        delete pace.guest
        pace.rare = Math.max(pace.rare, s.tick + (m ? 1 : table.apart) * minute)
        if (pace.plan === 'rare') pace.plan = 'mob'
      }
      return
    }
    if (this.quest || !this.lull()) return
    // The first Brood doesn't wait for its turn but for a lobby: there is none near most of the time.
    const nest = table.meet.find((r) => r.kind === 'brood')!
    if (pace.met.brood === undefined && s.tick >= (nest.minute + (s.truce ? late : 0)) * minute && s.tick > this.nests && this.nest(p, nest.reach)) {
      this.nests = s.tick + 15 * second
      this.quest = { ...begin([nest]), nest: true }
      return
    }
    if (s.tick < pace.rare) return
    const rows = this.whose()
    if (rows.length) this.quest = begin(rows)
  }
  private nests = 0
  // One that is still empty, and a Brood somewhere to put there.
  private nest(p: Player, reach: number[]) {
    const rooms = this.sim.access.filter((a) => lobby(a, p, reach) && this.doorOf(a))
    if (!rooms.length) return false
    const broods = this.s.zombies.filter((m) => m.kind === 'brood' && m.hp > 0)
    return broods.some((m) => !m.alert && dist(m, p) > 110) && rooms.some((a) => !broods.some((m) => m.inside === a.id))
  }
  // In the quiet, or early on in a build-up in which nothing has begun.
  private lull() {
    const pace = this.pace
    if (pace.phase !== 'quiet' && !this.early()) return false
    return !this.hunters && this.hottest() <= 0.8 && !!this.way?.ready
  }
  private early() {
    const pace = this.pace
    return pace.phase === 'build' && pace.until - this.s.tick > 12 * second && !this.door && !this.wish && !this.plot && !pace.herd && !this.queue.length
  }
  // Which of them may come, and one place a tick to put it.
  private quest?: ReturnType<typeof begin>
  private fetch(p: Player, players: Player[]) {
    const pace = this.pace,
      s = this.s,
      quest = this.quest!
    if (!this.lull()) return void (this.quest = undefined)
    const [row] = quest.rows
    if (!row) {
      // A little before it looks again, if none will do.
      this.quest = undefined
      // Looking for a lobby in vain holds up none of the others.
      if (!quest.nest) pace.rare = Math.max(pace.rare, s.tick + 20 * second)
    } else if (this.bring(row, p, players)) {
      this.quest = undefined
      if (pace.phase !== 'build') return
      // The peak is its own, once there has been time to hear it.
      pace.plan = 'rare'
      pace.until = Math.max(pace.until, s.tick + 22 * second)
    } else if (quest.at >= s.zombies.length && (!quest.m || !quest.tries--)) this.quest = { ...begin(quest.rows.slice(1)), nest: quest.nest }
  }
  private whose() {
    const pace = this.pace,
      tick = this.s.tick
    // One of each first, in this order and never early; then any but the last
    // one, also while the last of the new ones finds nowhere to be.
    const fresh = table.meet.filter((r) => r.kind !== 'brood' && pace.met[r.kind] === undefined),
      due = fresh.filter((r) => tick >= r.minute * minute)
    if (due.length < fresh.length || !Object.keys(pace.met).length) return due
    const [last, at] = Object.entries(pace.met).sort((a, b) => b[1] - a[1])[0]
    if (tick - at < this.between(table.again) * minute) return due
    const others = table.meet.filter((r) => r.kind !== last && !due.includes(r) && pace.met[r.kind] !== undefined)
    others.push(...others.splice(0, Math.floor(this.random() * others.length)))
    return [...due, ...others]
  }
  private bring(row: Meet, p: Player, players: Player[]): boolean {
    const kind = row.kind as Kind,
      s = this.s,
      [near, far] = row.reach
    // The nearest nobody has woken, and nobody can see.
    const quest = (this.quest ??= begin([row])),
      { m } = quest
    if (!m) {
      // All of them in turn, a part each tick, and then a look at the four nearest.
      const end = quest.at + 800
      for (const o of s.zombies.slice(quest.at, end)) if (o.kind === kind && o.hp > 0 && !o.alert && dist(o, p) > 110) quest.found.push(o)
      quest.at = end
      if (end < s.zombies.length) return false
      quest.m = quest.found
        .sort((a, b) => dist(a, p) - dist(b, p))
        .slice(0, 4)
        .find((o) => this.mayGo(o))
      return false
    }
    if (m.hp <= 0 || m.alert) return false
    const settle = (at: Pos) => {
      delete m.beast
      delete m.wall
      this.sim.relocate(m, at)
      this.pace.guest = { id: m.id, kind, since: s.tick }
    }
    if (kind === 'brood') {
      const room = this.sim.access
        .filter((a) => lobby(a, p, row.reach) && this.doorOf(a) && !players.some((q) => q.inside === a.id) && !s.zombies.some((o) => o.inside === a.id && o.kind === 'brood'))
        .sort((a, b) => dist(a.door, p) - dist(b.door, p))[0]
      if (!room) return (quest.m = undefined), false
      if (!this.mayGo(m)) return false
      const { x, z } = heart(room)
      settle({ x, y: this.sim.arena.floor(room, z), z })
      Object.assign(m, { inside: room.id, yaw: Math.PI, birth: 6 })
      return true
    }
    // A Gorger comes for the dead, so there have to be some.
    let centre: Flat = p
    if (kind === 'gorger') {
      const dead = this.sim.arena.corpses.filter((c) => !c.inside && !c.roof && dist(c, p) < 45)
      if (dead.length < 5) return (quest.m = undefined), false
      centre = dead[Math.floor(this.random() * dead.length)]
    }
    const c = this.way!.pick(this.random())
    // Not where it would have to go all the way round a block first.
    if (c.walk > dist(c, p) * 1.7 + 12 || dist(c, centre) < near || dist(c, centre) > far || players.some((q) => dist(q, c) < near)) return false
    const at = this.sim.free(c.x, c.z, 0.9)
    if (!this.hid(at, m.kind) || !this.mayGo(m)) return false
    settle(at)
    // A Howler is never without its crowd.
    if (kind === 'howler') this.draw(Math.round(this.size() * 0.7), 0.15).forEach((o, k) => this.queue.push({ m: o, at, i: k + 2 }))
    return true
  }
  // The peak belongs to it: nothing else is sent, so it can be seen for what it is.
  private wake(p: Player) {
    const g = this.pace.guest!,
      m = this.guesting()!
    g.out = true
    if (m.kind === 'spire' && m.beast) this.down(m)
    // What a Brood has borne comes out of the door.
    if (m.kind === 'brood') for (const o of this.s.zombies) if (o.inside === m.inside && o !== m && o.hp > 0) this.join(o, p)
    if (m.kind !== 'brood') m.alert = Math.max(m.alert, 14)
    this.pace.last = 'rare'
    this.peak(0)
    this.pace.until += 20 * second
    // The first of its kind has the street to itself, to be seen for what it is. The next may bring the others.
    const { did } = this.pace,
      known = did['woke ' + m.kind] !== undefined || this.keen() > table.company.keen
    did['woke ' + m.kind] = this.s.tick
    if (!known || m.kind === 'howler' || !this.ripe(table.company.power)) return
    this.late = Math.round(this.size() * table.company.share)
    this.more = true
  }

  // Left to themselves they would come straight at a house and stand there. Till
  // they are where their own ways begin they go along the streets like the rest.
  private led?: Zombie
  /** When the rare one was last in anybody's sight. */
  private glimpse = 0
  /** Whether this one is on its way there, and not thinking for itself yet. */
  leads(m: Zombie) {
    return this.led === m
  }
  // Heard from where it is before it sets out, and a Brood for as long as it is near.
  private stir(players: Player[]) {
    const m = this.guesting(),
      by = m && leads[m.kind],
      since = this.s.tick - this.pace.guest!.since
    if (!m || !by || (this.pace.guest!.out && !m.inside) || since % (m.inside ? by.every : 9 * second) !== 3 * second) return
    if (players.some((p) => p.hp > 0 && p.inside !== m.inside && dist(m, p) < 130)) this.sim.arena.cue(by.cue, { x: m.x, y: m.y + 1, z: m.z, id: m.id })
  }
  private lead(players: Player[]) {
    const g = this.pace.guest!,
      m = this.guesting(),
      p = this.s.players[this.pace.on ?? ''],
      by = m && leads[m.kind]
    if (!m || !by || !p || !this.way || p.inside || m.inside || (m.roof && this.way.from(m) === Infinity)) return
    const tick = this.s.tick,
      d = dist(m, p),
      was = this.stood.get(m),
      mind = minds[m.kind]!
    let b = (m.beast ??= makeBeast(m.id))
    if (g.here) {
      if (this.pace.phase !== 'peak' || tick % 60) return
      // It lost them on the way, or has stood behind a house since: on along the
      // streets, once it is through with what it does.
      if (m.hit || d < 16 || this.seen({ x: m.x, y: m.y + 1, z: m.z }, players)) return void (this.glimpse = tick)
      if ((m.alert && tick - this.glimpse < 8 * second) || mind.moves[b.move]?.time) return
      delete g.here
    }
    if (tick % 5 === 0) this.hidden.set(m, !this.seen({ x: m.x, y: m.y + 1, z: m.z }, players))
    // Hurt, close by, or near enough to be seen for what it is, a step clear of the
    // corner it came round.
    const h = this.s.hours % 24,
      near = (h > 19 || h < 6.5 ? by.dark : undefined) ?? by.near,
      aside = (k: number) => ({ x: m.x + ((p.z - m.z) / d) * k, y: m.y + 0.2, z: m.z - ((p.x - m.x) / d) * k })
    if (m.hit || d < 14 || (d < near && this.hidden.get(m) === false && (!by.dark || (this.clear(p, aside(1.3)) && this.clear(p, aside(-1.3)))))) {
      this.glimpse = tick
      g.here = true
      this.rally(m, p)
      return
    }
    // Held up at a post or a car: from cell to cell till it is past that.
    const turned = this.detour && this.detour.till > tick ? this.detour.to : undefined,
      to = turned && dist(turned, m) > 0.5 ? turned : this.way.next(m, 2)
    if (!to) return
    // On a wall in somebody's view: down from there it comes by itself, its own way.
    if (m.kind === 'spire' && b.phase !== hold.flat) {
      if (!this.down(m)) {
        g.here = true
        return this.rally(m, p)
      }
      // And on at once, or it would be back up there.
      b = m.beast = makeBeast(m.id)
    }
    this.led = m
    if (mind.moves[b.move]?.name !== by.move) strike(b, mind.moves, by.move, p.id)
    b.t += 1 / second
    m.alert = Math.max(m.alert, 14)
    const turn = Math.atan2(to.x - m.x, m.z - to.z) - m.yaw,
      swing = Math.atan2(Math.sin(turn), Math.cos(turn))
    m.yaw += Math.max(-0.08, Math.min(0.08, swing))
    m.speed = by.speed * Math.max(0.2, Math.cos(swing)) * this.sim.arena.temper
    this.sim.arena.walk(m, (Math.sin(m.yaw) * m.speed) / second, (-Math.cos(m.yaw) * m.speed) / second)
    // It is heard coming, by what it is.
    if (tick % by.every === 0) this.sim.arena.cue(by.cue, { x: m.x, y: m.y + 1, z: m.z, id: m.id })
    if (!was || dist(was, m) > 1.2) this.stood.set(m, { x: m.x, z: m.z, tick })
    else if (tick - was.tick > 40) {
      const round = this.way.round(m, 6, (q) => this.sim.walks(m, q)),
        on = this.way.next(m, 1)
      if (round && this.detour?.to.x !== round.x) this.detour = { to: round, till: tick + 1.5 * second }
      // Too big for the gap. Nobody sees it squeeze through.
      else if (on && this.hid(m, m.kind) && this.hid(on, m.kind)) Object.assign(m, { x: on.x, y: on.y, z: on.z })
      // In plain view and going nowhere, it had better think for itself.
      else {
        g.here = true
        return this.rally(m, p)
      }
      this.stood.set(m, { x: m.x, z: m.z, tick })
    }
  }
  // Off the wall it was waiting on, if nobody sees it.
  private down(m: Zombie) {
    const foot = this.sim.free(m.x, m.z, 0.6)
    if (!this.hid(m, m.kind) || !this.hid(foot, m.kind)) return false
    delete m.beast
    Object.assign(m, foot)
    return true
  }
  private detour?: { to: Pos; till: number }
  // It knows where they are, from the moment it is there.
  private rally(m: Zombie, p: Player) {
    const n = (m.beast ??= makeBeast(m.id)).mind,
      { tick } = this.s
    m.alert = Math.max(m.alert, 14)
    Object.assign(n, { lx: p.x, ly: p.y, lz: p.z }, m.kind === 'howler' ? { saw: 25, last: tick - 200 } : m.kind === 'spire' ? { seen: tick } : {})
  }

  // ---- Telling them ----
  private tell(text: string, p: Player) {
    this.sim.tell(p, text)
  }
  private announce(at: Pos, p: Player) {
    const street = this.street(at)
    this.tell('More of them are coming in from the ' + compass(p, at) + (street ? ', down ' + street : '') + '.', p)
  }
  private readonly streets: { r: World['roads'][number]; x0: number; x1: number; z0: number; z1: number }[]
  private street(at: Flat) {
    let best: string | undefined,
      near = 28
    for (const { r, x0, x1, z0, z1 } of this.streets) {
      if (at.x < x0 - near || at.x > x1 + near || at.z < z0 - near || at.z > z1 + near) continue
      for (let i = 1; i < r.p.length; i++) {
        const d = toSegment(at, r.p[i - 1], r.p[i])
        if (d < near) {
          near = d
          best = r.name
        }
      }
    }
    return best && spell(best)
  }
}

const lobby = (a: { name: string; door: Pos }, p: Pos, [near, far]: number[]) => a.name === 'Lobby' && dist(a.door, p) > near && dist(a.door, p) < far
/** The side somebody keeps to in a crowd: all the way left is -1, right 1. */
const lane = (m: Zombie) => ((Number(m.id.slice(1)) * 0.618034) % 1) * 2 - 1 || 0
// Where the sun goes down in this part of the year, west by south.
const sunset = -2.05
/** `to`: which way is out of the wall. `front`: the window it is, if it is one. */
type Door = { id: string; at: Pos; to?: Flat; front?: Front }
/**
 * A ground floor window as it is drawn: the middle of a pane at the glass, how wide
 * that is and how high its sill, and how many more like it stand on either side.
 * `light`: 1 for a street lamp beside it, 2 for a shop's own.
 */
type Front = { id: string; x: number; z: number; to: Flat; wide: number; sill: number; left: number; right: number; light: number }
const fronts: Front[] = Object.entries(windows as Record<string, number[][]>).flatMap(([id, list]) =>
  list.map(([x, z, yaw, wide, sill, left, right, light]) => {
    const a = (yaw * Math.PI) / 180
    return { id, x: x / 10, z: z / 10, to: { x: Math.sin(a), z: -Math.cos(a) }, wide: wide / 10, sill: sill / 10, left, right, light }
  })
)
/** A way out of a house: the place before it, which way is out, how far behind that place the wall is and how high its sill. */
type Mouth = { at: Pos; to: Flat; wall: number; sill: number }
/** One on its way through it: how far behind the place before it, how far to the side, and how high its step has taken it. */
type Through = Mouth & { m: Zombie; back: number; side: number; up: number }
const mouthOf = ({ x, y, z }: Pos, to: Flat, wall: number, sill = 0.6): Mouth => ({ at: { x, y, z }, to, wall, sill })
const placed = (m: Flat, { at, to }: Mouth) => ({ back: (at.x - m.x) * to.x + (at.z - m.z) * to.z, side: (at.x - m.x) * to.z - (at.z - m.z) * to.x })
/** Behind the wall, that far to the side. */
const indoors = ({ at, to, wall }: Mouth, side: number): Pos => ({ x: at.x - to.x * (wall + deep) - to.z * side, y: at.y, z: at.z - to.z * (wall + deep) + to.x * side })
/** The place on the pavement before a window. */
const before = ({ x, z, to }: Front, sim: Simulation): Pos => ({ x: x + to.x * 1.4, y: sim.ground(x + to.x * 1.4, z + to.z * 1.4), z: z + to.z * 1.4 })
/** Where in a front there is glass for one of them each, in metres to the right of its middle: one to a pane, two to a wide one. */
function gapsOf(front?: Front) {
  if (!front) return [0]
  const { wide, left, right } = front,
    own = wide >= 2.1 ? [-wide / 4, wide / 4] : [0]
  return [...own, ...(right ? [wide] : []), ...(left ? [-wide] : [])].slice(0, 3)
}
/** How long a climb is left to one who is drawn that many metres off the floor (`pose` in horde.ts). */
const lifted = (up: number) => (1.4 / Math.PI) * Math.asin(up / 0.68)
type Line = { at: Spot; by: Flat; score?: number }
const bearing = (a: Flat, b: Flat) => Math.atan2(b.x - a.x, a.z - b.z)
const begin = (rows: Meet[]) => ({ rows, nest: false, tries: 90, m: undefined as Zombie | undefined, at: 0, found: [] as Zombie[] })
function toSegment(p: Flat, [ax, az]: readonly number[], [bx, bz]: readonly number[]) {
  const dx = bx - ax,
    dz = bz - az,
    t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz || 1)))
  return Math.hypot(ax + dx * t - p.x, az + dz * t - p.z)
}
const long: { [k: string]: string } = { ST: 'Street', AVE: 'Avenue', BLVD: 'Boulevard', DR: 'Drive', RD: 'Road', LN: 'Lane', N: 'North', S: 'South', E: 'East', W: 'West' }
/** A street as people say it: 'E 6TH ST' is East 6th Street. */
export const spell = (name: string) =>
  name
    .split(' ')
    .map((w) => long[w.toUpperCase()] ?? (/^\d/.test(w) ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1).toLowerCase()))
    .join(' ')
