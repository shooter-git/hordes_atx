// Playing Hordes ATX together, inside All the Spaces or through the relay for
// the public page (src/friends).
//
// One person owns the run: their browser steps the real simulation, with
// every player in it. Everyone else keeps a puppet copy built from the same
// setup (the city and the opening crowd come out the same) that moves only its
// own player. They send the owner their commands, one per tick, which the owner
// replays through the same code, so driving, doors, pickups and every shot
// happen once, in the owner's run. The owner sends each of them, ten times a
// second or as often as their line carries it (./line.ts), what is near them:
// the infected, vehicles, pickups, fires,
// other players and sounds, and their own player as the owner has it with the
// number of the last command it used, so their prediction can be corrected
// without a jump. If the owner leaves, the next player in the run carries it
// on from their copy; an owner who was only away for a while comes back to it
// like anyone else.
import { dist } from '../city'
import { wary } from '../instinct'
import { apostrophe } from '../glyphs'
import { audible, launcher } from '../launchers'
import { hands } from '../openCraft'
import { setupOf } from '../opening'
import { newPace, type Pace } from '../pace'
import { home } from '../saves'
import { Line, usual } from './line'
import { arms, known, rescue, species, type Command, type Guest, type Kind, type Player, type Role, type Setup, type Sfx, type Simulation, type Vehicle, type Zombie } from '../sim'
import { gear as kits } from '../upgrades'
import {
  extraKeys,
  extraOf,
  held,
  packCommand,
  packFar,
  packZombies,
  takeBeast,
  type Extra,
  type Far,
  type Packed,
  type Record,
  serial,
  unpackCommand,
  unpackFar,
  unpackZombies,
} from './wire'

type Json = string | number | boolean | null | Json[] | { [key: string]: Json }
/** `name`: what the others see. `who`: what tells this person from others another day, their id if absent. */
export type Mate = { id: string; away?: boolean; name?: string; who?: string }
/** What this needs of the app's portal, or of the relay's link (src/friends/link.ts). */
export type Company = {
  me: { id: string }
  session: {
    /** `away`: still in the list, but not looking at the game. */
    readonly players: readonly Mate[]
    /** Whether commands may say what has come (`k`). Not said: they may. A relay from before that throws such commands away. */
    readonly answers?: boolean
    get<T extends Json>(key: string): T | null
    set(key: string, value: Json): Promise<void>
    onChange<T extends Json>(key: string, listener: (value: T, by: string | null) => void): unknown
    on<T extends Json>(kind: string, listener: (body: T, from: string) => void): unknown
    onPlayers(listener: (players: Mate[]) => void): unknown
    send(kind: string, body?: Json, to?: string): void
  }
}
export type Run = { id: string; owner: string; setup: Setup; ended?: boolean }
type Pose = { x: number; y: number; z: number; yaw: number }
// `k`: the tick of the newest snapshot that has come.
type Input = { s: number; c: Packed[]; k?: number }
// A piece of the whole run, sent a little at a time (see `parcel`): which
// copy it belongs to, its place in it, how many there are, and the text.
type Part = [copy: number, at: number, of: number, text: string]
type Snapshot = {
  a: number
  hd: { t: number; h: number; sp: number; st: number; w: boolean; r: number; wv: number; nw: number; inf: boolean; sk?: number; out?: number; tr?: number; pc?: Pick<Pace, 'lull' | 'spared' | 'herd'>; id?: string; kp?: number; at?: number; fp?: number; fr?: string; sec: [number, number][]; si: NonNullable<Simulation['state']['sightings']>; b?: Part }
  // Round where it is, and how far off it has all of the living and all of the bodies.
  c: number[]
  p: Player[]
  z: string
  zx: { [id: string]: Extra }
  v: Vehicle[]
  k: Simulation['state']['pickups']
  q: [string, number][]
  f: NonNullable<Simulation['state']['fires']>
  l: NonNullable<Simulation['state']['lures']>
  s: Simulation['state']['shots']
  g?: NonNullable<Simulation['state']['slicks']>
  h?: NonNullable<Simulation['state']['hurled']>
  // A hit goes on to say whose it was, whether it killed and where it struck.
  e: [Sfx['type'], string, string, number, number, number, ...(string | number)[]][]
}

// How far around each player the owner sends the world (metres), at most how
// many of the infected, and how large a message may grow (the app's cap is
// 16 KB). About 100 KB a second to each of the others at most.
const reach = 220
const crowd = 220
// There is seldom room for more than the nearest hundred or so. Where the others
// are, out to this far, is told of so many with each snapshot, in turn: left
// standing where they were last seen, they would be much nearer all at once.
// Of those that fell, for so long (seconds).
const distant = 320
const turns = 36
const fallen = 10
// What is known of one of them holds for so long, and what it can take till the rest is told.
const holds = 10
// Nobody that far off is drawn going faster than this (metres a second).
const quick = 8
// One that drops out at the edge of the full list may be drawn so much nearer
// (metres) than it is. It stays there till its turn among those far off comes,
// within so many snapshots.
const edge = 8
const soon = 12
// Bodies that have lain this long (seconds) come after the living, and are gone after so long (src/sim.ts).
const lain = 3
const life = 240
const largest = 12_000
const spare = (turns / 3) * 40 + 8
// The whole run goes to each of the others in pieces of this many characters,
// one with every snapshot, and in the largest that fit when it changes hands.
// To someone who gets few snapshots it goes in larger ones, or a copy would take
// more than three times as long.
const piece = 2000
const slab = 3600
const few = 0.25
const crate = 13_000
// Commands waiting from a player: past `ahead` they are used two and three a
// tick, and past `most` the oldest are given up. With none left, the player
// waits this many ticks for them.
const ahead = 6
const most = 60
const patience = 30
// The infected are shown at most this far ahead of the last snapshot (seconds).
const foresight = 0.3
const sendEvery = 0.05
// For so long after the last word of it a course is carried on (seconds): on a
// thin line, past the time to the next.
const carried = 0.25
const farther = 0.6
// A step at more than this (metres a second) is no way of getting there: they
// were put there. No infected on foot comes near the lower one. The Spire leaps
// faster, and it and the Drowned ride on whatever they have caught.
const fastest = 60
const afoot = 16
const riders = new Set(['spire', 'drowned'])
// These are nothing without what only a full record tells.
const common = new Set(['shambler', 'runner', 'crawler', 'heavy'])
// What each of them can take, as src/sim.ts deals it out (`spawn`): nothing tells of it far off.
const full = (kind: Kind) => (kind === 'heavy' ? 265 : kind === 'crawler' ? 58 : common.has(kind) ? 90 : species[kind as 'howler'].hp)
// Once the line falls silent, whoever runs at somebody is looked at for whether
// they see them: only those this near, as nobody further off gets there in time,
// and so many in one picture, or that picture would be a long one.
const nearby = 45
const looks = 8
// Under this many pictures a second a page can't keep up; a world this far
// old (seconds) comes over a slow line.
const labours = 12
const slow = 0.3
// Two computers' clocks run apart by up to so much of the time: over an evening
// that would look like a slow line, so the quickest there was is forgotten as fast.
const astray = 1e-4
// What a shot does here it does for the owner with the same command, give or take so many ticks.
const doubt = 8
// But a bolt flies by the owner's ticks. Commands that had to wait there are used
// two and three a tick, and are past the hit before it lands. So with a bow the
// ticks count, from the one that used the shot. None is under way for longer than
// so many.
const flight = 180
// If it missed there they get up, and are where the owner has them after so long (seconds).
const rise = 0.5
// A correction larger than this (metres) is made at once, not eased in.
const jump = 2
const tick = 1 / 60
// Friends whose things a run remembers.
const guests = 12

export class Together {
  run: Run | null
  private sim?: Simulation
  private readonly me: string
  // The owner: commands waiting from each player, the one last used and its number.
  private queues = new Map<string, { list: { seq: number; c: Command }[]; last: Command; seq: number; dry: number }>()
  private sent = new Map<string, number>()
  private events: Sfx[] = []
  private dropped = 0
  private brokenCount = 0
  private lines = new Map<string, Line>()
  // Of those far off, the last one each player was told of.
  private turn = new Map<string, number>()
  private beat = 0
  // Everyone else: commands not yet sent, and where they left the player.
  private outbox: Packed[] = []
  private seq = 0
  private firstUnsent = 1
  private history = new Map<number, { p: Pose; v?: Pose; seat: string; gear: string; head: string }>()
  private sendClock = 0
  private latest?: Snapshot
  // The ticks of the newest that came, and of the first not shown yet.
  private newest?: number
  private unshown = 0
  // Whether the owner's page has a use for the first of these. One from before
  // it says no time of its own, and refuses commands that tell of it.
  private heeds = false
  private targets = new Map<string, Course>()
  private others = new Map<string, Player>()
  // Those far off: where the owner has them, the seconds left to get there, and when that was heard.
  // `more`: nothing was yet, and one of so many snapshots has to say it is still there.
  private distant = new Map<string, Far & { left: number; at: number; more?: number }>()
  // The last shot of this player, if it was a bolt, and those the owner has not used yet.
  private loosed?: Bolt
  private bolts = new Set<Bolt>()
  // Whom this player has killed here, with the command it was done by.
  private felled = new Map<string, { at: number; bolt?: Bolt }>()
  // Vehicles others drive: where the owner last had each, and its way since the time before.
  private cars = new Map<string, Course>()
  // How many more of the infected may be looked at with this picture (`runOn`).
  private looks = 0
  // Where whatever has hold of this player has them.
  private grip?: Pose
  private clock = 0
  private lag = 0
  // Seconds of pictures here, when the last snapshot was shown and the seconds between them.
  private now = 0
  private shown = 0
  private apart = 0
  // How long they were under way: longer than the quickest of them, going by
  // the owner's clock, which took half of the shortest time from a command here
  // to its effect. The first command that counts for that.
  private quickest = Infinity
  private heardAt = 0
  private delay = 0
  private shortest = Infinity
  private begun = 0
  // Pictures a second: here, in play, and the owner's.
  private pictures = { n: 0, since: 0, rate: 0 }
  private hosts?: number
  private gear = { text: '', since: 0 }
  private head = { text: '', since: 0 }
  private kit = { text: '', since: 0 }
  private waiting = 0
  private idleAt = 0
  private idleDebt = 0
  private idling = false
  // Whether this player was in the session's list when it was last sent.
  private here = true
  // Everyone seen in the session, by id: a place can go to someone else later.
  private mates = new Map<string, Mate>()
  // Just into the run: the owner's word on this player is taken whole.
  private fresh = false
  // The owner: the copy of the run being sent, and how far each player has it.
  private whole = { copy: 0, text: '' }
  private given = new Map<string, { copy: number; text: string; at: number; from: number }>()
  // Everyone else: the last copy of it that arrived complete, and the one arriving.
  private stored = ''
  private storedAt = -1
  private arriving: { copy: number; parts: string[]; count: number } = { copy: 0, parts: [], count: 0 }
  // The owner's tick when the run was last put away, and the last such one this
  // player has a copy from. None yet: they have only just come in.
  private kept?: number
  private had?: number
  // What the last snapshot covered.
  private covered?: { x: number; z: number; radius: number; bodies: number; vehicles: Set<string> }
  // The owner stepped aside while out of sight; or left for good, as the next one hears it.
  private aside = false
  private gone = ''
  // How long the run has been won (seconds).
  private over = 0

  constructor(
    private readonly portal: Company,
    private readonly role: () => Role,
  ) {
    const s = portal.session
    this.me = portal.me.id
    this.meet(s.players)
    this.run = s.get<Run>('run')
    s.onChange<Run>('run', (run) => {
      const was = this.run?.owner
      this.run = run
      // The next one knows nothing of what the last one sent.
      if (run?.owner !== was) this.unknown()
      if (this.sim && run?.owner === this.me && was !== this.me) {
        this.takeOver(this.sim)
        if (this.gone === was) {
          this.keep(was)
          this.drop(was)
        }
        this.gone = ''
      }
      // Carried on by someone else while this player was away.
      if (this.sim && run && !run.ended && was === this.me && run.owner !== this.me) {
        this.sim.puppet = true
        this.reset()
        if (this.here) this.back()
      }
    })
    s.on<Input>('in', (body, from) => this.receive(from, body))
    s.on<{ role: Role; back?: boolean }>('join', (body, from) => {
      const sim = this.sim
      if (!this.owns() || !sim) return
      this.queues.delete(from)
      this.lines.delete(from)
      // The rest of a copy is nothing to a page that has forgotten its beginning.
      this.given.delete(from)
      this.sent.set(from, this.dropped + this.events.length)
      // Back before anyone missed them: they are still where they were.
      const p = sim.state.players[from]
      if (p && (p.hp > 0 || p.down)) return
      sim.join(from, body?.role ?? 'runner', this.me)
      // From here on it goes by one name wherever it is kept (src/saves.ts).
      home(sim.state, true)
      // Whoever died starts over. Whoever left has what they left with.
      const was = p ? undefined : this.unpack(sim, from)
      if (was) sim.restore(from, was)
    })
    s.on<null>('leave', (_, from) => {
      if (this.owns()) {
        this.keep(from)
        this.drop(from)
      } else if (from === this.run?.owner) this.gone = from
    })
    s.on<Snapshot>('snap', (snap, from) => {
      if (this.run?.owner !== from || this.owns()) return
      if (snap.hd?.b) this.collect(snap.hd.b)
      // The rest of a run being handed over comes without a picture of the moment.
      if (snap.z === undefined) return
      const { t } = snap.hd,
        first = this.newest === undefined
      // Two in one picture: what happened in the first happened all the same.
      if (this.latest && t - this.unshown <= 30) snap.e = [...this.latest.e, ...snap.e]
      else this.unshown = t
      this.latest = snap
      this.newest = t
      this.heeds = snap.hd.at !== undefined
      if (snap.hd.at !== undefined) {
        const at = performance.now() / 1000,
          took = at - snap.hd.at / 1000
        this.quickest = Math.min(this.quickest + (at - this.heardAt) * astray, took)
        this.heardAt = at
        this.delay += (took - this.quickest - this.delay) * 0.2
      }
      // At once, for a page still getting ready gives no commands.
      if (first && this.sim) this.answer([])
    })
    s.onChange<string[]>('broken', (list) => this.broken(list))
    s.onPlayers((players) => {
      const ids = players.map((p) => p.id)
      const back = !this.here && ids.includes(this.me)
      this.here = ids.includes(this.me)
      // Someone else in the place of a friend who left: that friend's things first.
      if (this.owns() && this.sim)
        for (const p of players)
          if (this.sim.state.players[p.id] && this.who(p.id) !== (p.who ?? p.id)) {
            this.keep(p.id)
            this.drop(p.id)
          }
      this.arrivals(players)
      this.meet(players)
      if (back) this.back()
    })
  }

  /** In a run: the simulation keeps going under the menus while others are in it. */
  get shared() {
    return !!this.sim && !!this.run && !this.run.ended && Object.keys(this.sim.state.players).length > 1
  }

  /** Nobody else is in the room, or the session. */
  get alone() {
    return this.portal.session.players.length < 2
  }

  /** Waiting for the owner to bring you back after a death. */
  get rejoining() {
    return this.waiting > performance.now()
  }

  /** Word of the run being followed has come in, and the next frame will show it as it is. */
  get heard() {
    return !!this.latest
  }

  /** How it goes between them, for the pause menu; nothing alone, or while nobody can tell. */
  get connection() {
    if (!this.shared) return ''
    const at = (s: number) => (Math.max(1, Math.round(s * 10)) / 10).toFixed(1) + ' s'
    if (this.pictures.rate && this.pictures.rate < labours)
      return 'This device is struggling' + (this.owns() ? `, so your friends${apostrophe} picture is jerky too` : ' to keep up')
    if (this.owns()) {
      // Whoever has put their page away sees nothing, late or not.
      const known = [...this.lines]
        .map(([id, l]) => [id, l.behind(seconds())] as const)
        .filter(([id, behind]) => behind && this.present(id) && !this.mates.get(id)?.away)
        .sort((a, b) => b[1] - a[1])[0]
      if (!known) return ''
      const [id, behind] = known
      return behind < slow ? 'Connection: good' : `Connection: slow, ${this.name(id) || 'a friend'} sees the run ${at(behind)} late`
    }
    const { late } = this
    if (this.hosts && this.hosts < labours) {
      // Not "the host": in the room that is whoever opened it.
      const name = this.name(this.run!.owner)
      return (name ? `${name}${apostrophe}s device` : 'The device that runs the game') + ' is struggling' + (late < slow ? '' : ` and the picture is ${at(late)} behind`)
    }
    if (!late) return ''
    return late < slow ? 'Connection: good' : `Connection: slow, the picture is ${at(late)} behind`
  }
  /** The same in figures, for the note of how a run went (src/trace.ts). */
  get figures(): { line?: string } {
    if (!this.shared) return { line: undefined }
    const f = (n: number, d = 1) => n.toFixed(d),
      here = `${f(this.pictures.rate, 0)} pictures/s here`
    if (!this.owns()) return { line: `friend, ${f(this.late, 2)} s behind, ${this.apart ? f(1 / this.apart) : '-'} snapshots/s, host ${this.hosts ?? '-'} pictures/s, ${here}` }
    return { line: `host, ${here}` + [...this.lines.values()].map((l) => `, friend ${l.tells ? f(l.behind(seconds()), 2) : '-'} s behind, ${f(1 / l.every)} snapshots/s`).join('') }
  }
  // How old what stands on this screen is, on the whole; 0 while nothing tells.
  private get late() {
    if (this.shortest === Infinity || this.quickest === Infinity) return 0
    const silent = this.now - this.shown
    return this.shortest / 2 + this.delay + (silent > farther ? silent : this.apart / 2)
  }

  /** What to call a player, to show the others. */
  name(id: string) {
    return this.mates.get(id)?.name ?? ''
  }
  /** Who can save this run, for everyone but them. */
  get owner() {
    return this.shared && !this.owns() ? this.name(this.run!.owner) || 'Whoever is running the game' : ''
  }
  private who(id: string) {
    return this.mates.get(id)?.who ?? id
  }
  private meet(players: readonly Mate[]) {
    for (const p of players) this.mates.set(p.id, p)
  }

  owns() {
    return !!this.run && !this.run.ended && this.run.owner === this.me
  }

  /** A run someone else owns, still going, to join from the menu. */
  open() {
    const run = this.run
    if (!run || run.ended || run.owner === this.me) return null
    return this.present(run.owner) ? run : null
  }

  /** Follows another's run with this puppet copy of it. */
  follow(sim: Simulation, run: Run) {
    this.sim = sim
    sim.puppet = true
    this.reset()
    this.fresh = true
    this.broken(this.portal.session.get<string[]>('broken'))
    this.waiting = performance.now() + 20_000
    this.portal.session.send('join', { role: this.role() }, run.owner)
  }

  /** The others are gone for good: the run goes on here, alone. */
  part() {
    const sim = this.sim
    this.sim = undefined
    document.documentElement.classList.remove('atx-guest')
    if (!sim) return
    sim.puppet = false
    for (const id of Object.keys(sim.state.players)) if (id !== this.me) sim.leave(id)
  }

  /** Owns this run: a new one, or a saved one carried on. */
  own(sim: Simulation) {
    this.sim = sim
    sim.puppet = false
    this.reset()
    // From a save: whoever else was in it comes back to their own things, and
    // the city gets used to them again from the start.
    delete sim.state.crew
    for (const id of Object.keys(sim.state.players))
      if (id !== this.me) {
        this.keep(id)
        sim.leave(id)
      }
    this.run = {
      id: Math.random().toString(36).slice(2, 10),
      owner: this.me,
      setup: sim.state.setup ? setupOf(sim.state) : { start: 'plaza', horde: 'heavy' },
    }
    this.brokenCount = 0
    this.over = 0
    void this.portal.session.set('run', this.run).catch(() => {})
    void this.portal.session.set('broken', sim.state.broken.slice(-2000)).catch(() => {})
  }

  /** Back from a death: placed beside someone again, if the run goes on. */
  rejoin(local: string) {
    const sim = this.sim
    if (!sim || !this.run || this.run.ended || sim.state.won) return false
    if (this.owns()) {
      if (!Object.keys(sim.state.players).some((id) => id !== local && this.present(id))) return false
      sim.join(local, this.role())
      return true
    }
    if (!this.open()) return false
    this.reset()
    this.fresh = true
    this.waiting = performance.now() + 20_000
    this.portal.session.send('join', { role: this.role() }, this.run.owner)
    return true
  }

  /** Back in the session after dropping out of it: into the run again, as they were. */
  private back() {
    if (!this.sim || !this.run || this.run.ended || this.owns()) return
    this.reset()
    this.fresh = true
    this.waiting = performance.now() + 20_000
    this.portal.session.send('join', { role: this.role(), back: true }, this.run.owner)
  }

  /** The run as text, with what the others in it have, so they can come back to it. */
  save(sim: Simulation, local: string) {
    const s = sim.state,
      { guests, saver } = s,
      others = Object.keys(s.players).filter((id) => id !== local)
    if (sim !== this.sim || (!others.length && !guests)) return sim.save()
    try {
      s.guests = [...(guests ?? [])]
      // Someone down as it is saved has been helped up when it is loaded.
      for (const id of others) if (s.players[id].hp > 0 || s.players[id].down) s.guests.push(this.guest(s.players[id]))
      s.saver = local
      return sim.save()
    } finally {
      s.guests = guests
      s.saver = saver
      if (!guests) delete s.guests
      if (!saver) delete s.saver
    }
  }

  /** Out of the run, to the main menu: the owner hands it on. */
  leave() {
    const sim = this.sim
    this.sim = undefined
    if (!sim || !this.run || this.run.ended) return
    if (this.owns()) {
      const next = sim.state.won ? undefined : this.next(sim)
      const told = next ? this.pass(sim, next) : this.end()
      if (next) void told.then(() => this.portal.session.send('leave', null, next))
    } else this.portal.session.send('leave', null, this.run.owner)
  }

  /**
   * The page went out of sight, or came back. A hidden page stops, and the run
   * with it, so its owner hands it to someone who is looking, at once.
   */
  hidden(on: boolean) {
    const sim = this.sim
    if (!on) {
      if (this.aside) this.back()
      this.aside = false
      return
    }
    if (!sim || !this.owns()) return
    if (sim.state.won) return void this.end()
    const next = this.next(sim)
    if (!next) return
    void this.pass(sim, next)
    this.aside = true
    sim.puppet = true
    this.reset()
  }

  // Who carries the run on: of the others in it, one who is looking and alive if there is one.
  private next(sim: Simulation, players = this.portal.session.players) {
    const rank = (p: Mate) => (p.away ? 3 : 0) + (sim.state.players[p.id].hp > 0 ? 0 : sim.state.players[p.id].down ? 1 : 2)
    return players
      .filter((p) => p.id !== this.run?.owner && sim.state.players[p.id])
      .sort((a, b) => rank(a) - rank(b) || (a.id < b.id ? -1 : 1))[0]?.id
  }
  // Hands the run over with everything in it.
  private pass(sim: Simulation, next: string) {
    this.snapshots(sim, this.me)
    const text = this.parcel(sim),
      copy = sim.state.tick
    const count = Math.ceil(text.length / crate)
    for (let i = 0; i < count; i++) {
      const b: Part = [copy, i, count, text.slice(i * crate, (i + 1) * crate)]
      this.portal.session.send('snap', { p: [], hd: { b } }, next)
    }
    this.run = { ...this.run!, owner: next }
    return this.portal.session.set('run', this.run).catch(() => {})
  }
  private end() {
    this.run = { ...this.run!, ended: true }
    return this.portal.session.set('run', this.run).catch(() => {})
  }

  /** The commands for one tick of the simulation. */
  commands(sim: Simulation, local: string, command: Command): { [id: string]: Command | Command[] } {
    if (sim !== this.sim || !this.run || this.run.ended) return { [local]: command }
    if (this.owns()) {
      const all: { [id: string]: Command | Command[] } = { [local]: command }
      for (const [id, q] of this.queues) {
        const p = sim.state.players[id]
        if (!p) continue
        // Every command is used, in order, so a player ends up where their own
        // copy has them. After a stall they stand for a moment and catch up.
        const n = q.list.length
        const now = q.list.splice(0, n > ahead * 2.5 ? 3 : n > ahead ? 2 : 1)
        if (now.length) {
          const { c, seq } = now[now.length - 1]
          Object.assign(q, { last: c, seq, dry: 0 })
          all[id] = now.map((a) => a.c)
        } else if (++q.dry <= patience) all[id] = []
        else all[id] = p.vehicle ? held(q.last) : {}
      }
      return all
    }
    // Where this player was after the last command, by its number.
    const p = sim.state.players[local]
    if (p) {
      const v = p.vehicle ? sim.state.vehicles.find((a) => a.id === p.vehicle && a.driver === local) : undefined
      this.history.set(this.seq, { p: pose(p), v: v && pose(v), seat: seat(p), gear: armed(p), head: worn(p) })
      if (this.history.size > 300) this.history.delete(this.history.keys().next().value!)
    }
    this.seq++
    this.outbox.push(packCommand(command))
    return { [local]: command }
  }

  /**
   * Once a frame, after its ticks: sends, receives and corrects. `passed`: how
   * long it really took, where `dt` is held down for the sake of what is drawn.
   */
  frame(sim: Simulation, local: string, events: Sfx[], dt: number, passed = dt) {
    if (sim !== this.sim || !this.run || this.run.ended) return
    document.documentElement.classList.toggle('atx-guest', !this.owns())
    this.now += dt
    if (!this.idling) this.count()
    if (this.owns()) {
      this.events.push(...events)
      if (this.events.length > 3000) {
        this.dropped += 1000
        this.events.splice(0, 1000)
      }
      this.snapshots(sim, local, passed)
      this.beat = (this.beat + passed) % usual
      this.share(sim)
      // The others hear of the victory from the snapshots: a few more of them first.
      if (sim.state.won && (!this.shared || (this.over += dt) > 1)) void this.end()
      return
    }
    this.sendClock += dt
    if (this.sendClock >= sendEvery && this.outbox.length) {
      this.sendClock = 0
      this.answer(this.outbox)
      this.firstUnsent += this.outbox.length
      this.outbox = []
    }
    for (const e of events)
      if (e.type === 'shot' && e.id === local) {
        this.loosed = arms(e.name)?.kind === 'bolt' ? { at: this.seq, behind: -Infinity } : undefined
        if (this.loosed) this.bolts.add(this.loosed)
      } else if (e.type === 'hit' && e.kill && e.by === local) {
        const { loosed } = this
        this.felled.set(e.id, { at: this.seq, bolt: loosed && this.seq - loosed.at < flight ? loosed : undefined })
        const course = this.targets.get(e.id)
        if (course) course.lies = true
      }
    // The puppet's step made this player's own sounds; the world's come from the owner.
    const mine = new Set([local, sim.state.players[local]?.vehicle || local])
    for (let i = events.length - 1; i >= 0; i--) if (!mine.has(events[i].id)) events.splice(i, 1)
    const snap = this.latest
    this.latest = undefined
    if (snap) this.apply(sim, local, snap, events)
    this.smooth(sim, dt)
  }

  // Commands, and which snapshot was the newest here.
  private answer(c: Packed[]) {
    const { newest } = this,
      { session } = this.portal
    session.send('in', { s: this.firstUnsent, c, ...(newest === undefined || !this.heeds || session.answers === false ? {} : { k: newest }) }, this.run!.owner)
  }

  // Pictures a second, taken over two seconds.
  private count() {
    const p = this.pictures,
      now = performance.now()
    p.since ||= now
    if (now - p.since > 2000) Object.assign(p, { rate: (p.n * 1000) / (now - p.since), n: 0, since: now })
    p.n++
  }

  /** Behind a menu in a shared run: the run goes on (and nothing is held down). */
  idle(sim: Simulation, local: string, now: number) {
    const dt = this.idleAt ? Math.min(0.5, (now - this.idleAt) / 1000) : 0
    this.idleAt = now
    if (!this.shared || sim !== this.sim) return
    this.idleDebt += dt
    const events: Sfx[] = []
    while (this.idleDebt >= tick) {
      events.push(...sim.step(this.commands(sim, local, {})))
      this.idleDebt -= tick
    }
    this.idling = true
    this.frame(sim, local, events, dt)
    this.idling = false
  }

  /** Back in play: the idle clock starts again next time. */
  resume() {
    Object.assign(this.pictures, { n: 0, since: 0 })
    this.idleAt = 0
    this.idleDebt = 0
  }

  // ---- The owner -------------------------------------------------------------

  private receive(from: string, body: Input) {
    if (!this.owns() || !this.sim?.state.players[from] || !Array.isArray(body?.c)) return
    if (typeof body.k === 'number') this.line(from).came(body.k, seconds())
    let q = this.queues.get(from)
    if (!q) this.queues.set(from, (q = { list: [], last: {}, seq: body.s - 1, dry: 0 }))
    body.c.forEach((c, i) => q.list.push({ seq: body.s + i, c: unpackCommand(c) }))
    // Too far behind to catch up on: fold the presses of the ticks skipped
    // into the next, and let their correction take up the difference in movement.
    if (q.list.length > most) {
      const skipped = q.list.splice(0, q.list.length - ahead)
      q.list[0] = { seq: q.list[0].seq, c: fold([...skipped.map((a) => a.c), q.list[0].c]) }
      q.seq = skipped[skipped.length - 1].seq
      q.last = skipped[skipped.length - 1].c
    }
  }

  private line(id: string) {
    let line = this.lines.get(id)
    if (!line) this.lines.set(id, (line = new Line(this.beat)))
    return line
  }

  // To each of them if it is time, and to all of them, whatever their line is like, without `passed`.
  private snapshots(sim: Simulation, local: string, passed?: number) {
    for (const id of Object.keys(sim.state.players)) {
      if (id === local) continue
      if (!this.present(id)) {
        this.keep(id)
        this.drop(id)
        continue
      }
      // Before anything is counted as sent: what isn't goes with the next.
      const line = this.line(id)
      if (passed !== undefined && !line.due(seconds(), passed)) continue
      const since = this.sent.get(id) ?? this.dropped + this.events.length
      const body = this.snapshot(sim, id, this.queues.get(id)?.seq ?? 0, since)
      body.hd.b = this.portion(sim, id, line.every > few ? slab : piece)
      this.sent.set(id, this.dropped + this.events.length)
      line.left(sim.state.tick, seconds())
      this.portal.session.send('snap', body as unknown as Json, id)
    }
  }

  private snapshot(sim: Simulation, id: string, ack: number, since: number): Snapshot {
    const s = sim.state
    const p = s.players[id]
    const center = (p.vehicle && s.vehicles.find((v) => v.id === p.vehicle)) || p
    const within = <T extends { x: number; z: number }>(list: readonly T[], far = reach) =>
      list.filter((a) => Math.abs(a.x - center.x) < far && Math.abs(a.z - center.z) < far && dist(a, center) < far)
    // The Grackle's thermal camera shows its pilot the infected farther off than anybody else sees them.
    const sight = 'air' in center && center.air?.thermal ? Math.max(reach, kits.thermal.range) : reach
    // Those who are up or falling first. After a fight the dead lie nearest, and
    // would leave no room for whoever comes next.
    const nearest = within(sim.active ?? s.zombies, sight)
      .map((m) => [dist(m, center), m, +(m.hp <= 0 && m.dead > lain)] as const)
      .sort((a, b) => a[2] - b[2] || a[0] - b[0])
    const up = nearest.filter((a) => !a[2]).length
    const own = new Set([id, p.vehicle || id])
    // Word of a crowd setting off goes to everyone, and of a breach: one of those coming in will do.
    let told = false
    // That a blast hurt this player is theirs to hear too: nothing else would say what did it.
    const word = (e: Sfx) => e.id === 'herd' || (e.type === 'hurt' && e.name === 'Blast' && e.id === id) || (e.type === 'spawn' && !told && (told = true))
    const events = this.events
      .slice(Math.max(0, since - this.dropped))
      .filter((e) => {
        // A rocket is heard blocks away.
        const far = (e.type === 'shot' || e.type === 'blast') && launcher(e.name) ? audible : 220
        return word(e) || (!own.has(e.id) && Math.abs(e.x - center.x) < far && Math.abs(e.z - center.z) < far)
      })
      .slice(-60)
      .map((e) => [e.type, e.id, e.name, round(e.x), round(e.y), round(e.z), ...(e.by ? [e.by, e.kill ? 1 : 0, ...(e.spot ?? []).map(round)] : [])] as Snapshot['e'][number])
    const common = {
      a: ack,
      hd: {
        t: s.tick,
        h: s.hours,
        sp: s.secondsPerHour,
        st: s.streak,
        w: s.won,
        r: s.remaining,
        wv: s.waves,
        nw: s.nextWave,
        inf: s.infiltration,
        sk: s.skies,
        ...(s.outage === undefined ? {} : { out: s.outage }),
        // Which run it is among those kept (src/saves.ts), whoever has it next.
        ...(s.saved ? { id: s.saved } : {}),
        ...(this.kept === undefined ? {} : { kp: this.kept }),
        // This page's clock, and how many pictures a second it makes while it plays.
        at: Math.round(performance.now()),
        ...(this.pictures.rate && !this.idling ? { fp: Math.round(this.pictures.rate) } : {}),
        // A quiet start, for as long as it keeps anyone calm.
        ...(s.truce && s.tick < s.truce + wary ? { tr: s.truce } : {}),
        // Who is after nobody for now, so that no page plays them as if they were.
        ...(s.pace && { pc: { lull: s.pace.lull, herd: s.pace.herd, ...((s.pace.spared ?? 0) > s.tick && { spared: s.pace.spared }) } }),
        si: s.sightings ?? {},
        sec: s.sectors.map((a) => [a.count, a.clear ? 1 : 0] as [number, number]),
      },
      p: Object.values(s.players),
      v: s.vehicles.filter((v) => v.driver || dist(v, center) < reach),
      // Loose rounds only as near as they are drawn, and not too many: what
      // they take up comes off the number of infected that fit.
      k: [
        ...within(s.pickups.filter((k) => !k.until)),
        ...within(s.pickups.filter((k) => k.until && dist(k, center) < 45)).sort((a, b) => dist(a, center) - dist(b, center)).slice(0, 14),
      ],
      q: within(s.caches).map((c) => [c.id, c.ready] as [string, number]),
      f: within(s.fires ?? []),
      l: s.lures ?? [],
      s: within(s.shots)
        .filter((b) => b.owner !== id)
        .slice(0, 16),
      ...(s.slicks?.length ? { g: within(s.slicks) } : {}),
      ...(s.hurled?.length ? { h: within(s.hurled) } : {}),
      e: events,
    }
    const build = (n: number): Snapshot => {
      const listed = nearest.slice(0, n).map(([, m]) => m)
      const zx: Snapshot['zx'] = {}
      for (const m of listed) {
        const extra = extraOf(m)
        if (extra) zx[m.id] = extra
      }
      // Within these radii, one of the living or a body the owner didn't send is gone.
      // A body may lie a hand's breadth nearer on the other page.
      const last = nearest[n - 1]?.[0] ?? 0,
        bodies = n > up ? last - 0.5 : 0
      return { ...common, c: [center.x, center.z, n < up ? last : sight, n < nearest.length ? bodies : sight], z: packZombies(listed), zx }
    }
    let count = Math.min(crowd, nearest.length)
    let body = build(count)
    const most = largest - spare
    for (let size = JSON.stringify(body).length; size > most && count > 0; size = JSON.stringify(body).length) {
      count = Math.floor((count * most * 0.95) / size)
      body = build(count)
    }
    const near = new Set(nearest.slice(0, count).map(([, m]) => m)),
      rest = within(sim.active ?? s.zombies, distant)
        .filter((m) => !near.has(m) && !m.inside && !m.roof && (m.hp > 0 || m.dead < fallen))
        .sort((a, b) => serial(a.id) - serial(b.id))
    if (rest.length) {
      const last = this.turn.get(id) ?? -1,
        from = Math.max(0, rest.findIndex((m) => serial(m.id) > last)),
        some = [...rest.slice(from), ...rest.slice(0, from)].slice(0, turns)
      this.turn.set(id, serial(some[some.length - 1].id))
      body.hd = { ...body.hd, fr: packFar(some, center) }
    }
    return body
  }

  // A snapshot holds what is near its player. Whoever carries the run on needs
  // the rest too, so all of it goes to everyone as one text, a piece with each
  // snapshot: some eighteen seconds for a copy, and then the next one.
  private portion(sim: Simulation, id: string, size: number): Part {
    let g = this.given.get(id)
    if (!g || g.from >= g.text.length) {
      // One copy does for all of them. Whoever gets fewer snapshots than the
      // rest still has the whole of theirs before the next.
      if (!this.whole.text || g?.copy === this.whole.copy) this.whole = { copy: sim.state.tick, text: this.parcel(sim) }
      this.given.set(id, (g = { ...this.whole, at: 0, from: 0 }))
    }
    // As many as there will be if the rest goes in pieces like this one.
    const at = g.at++,
      { from, text } = g
    g.from += size
    return [g.copy, at, at + Math.ceil((text.length - from) / size), text.slice(from, g.from)]
  }
  private parcel(sim: Simulation) {
    const { zombies, players: _, ...rest } = sim.state
    const zx = Object.fromEntries(zombies.map((m) => [m.id, extraOf(m)]).filter((a) => a[1]))
    const all = { ...rest, shots: [], broken: [], zombies: packZombies(zombies), zx }
    // A message may hold no escapes (src/friends/protocol.ts), which quotes inside a text would need.
    return JSON.stringify(all, (_, v) => (typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v)).replaceAll('"', '~')
  }

  // Broken street fixtures, as one list for everyone (newcomers too).
  private share(sim: Simulation) {
    const broken = sim.state.broken
    if (broken.length === this.brokenCount || sim.state.tick % 60) return
    this.brokenCount = broken.length
    void this.portal.session.set('broken', broken.slice(-2000)).catch(() => {})
  }

  // What a friend who is out of the run comes back to. It is part of the run,
  // so it goes wherever the run does. Leaving while down is dying.
  private keep(id: string) {
    const s = this.sim?.state,
      p = s?.players[id]
    if (!s || !p || p.hp <= 0) return
    const mine = this.guest(p)
    // Two friends may have the same name: they are told apart by their places.
    s.guests = [...(s.guests ?? []).filter((g) => g.who !== mine.who || g.id !== id), mine].slice(-guests)
  }
  private guest(p: Player): Guest {
    const { id, role, hp, gear, slot, kills, perk, carry, unlit, goggles } = p
    const name = this.name(id)
    return structuredClone({ who: this.who(id), ...(name && { name }), id, role, hp: hp > 0 ? hp : rescue.hp, gear, slot, kills, perk, carry, ...(unlit && { unlit }), ...(goggles && { goggles }) })
  }
  // Before the relay told browsers apart, friends were kept by their names alone.
  private theirs(g: Guest, id: string) {
    return g.who === this.who(id) || (g.who === this.name(id) && (g.name ?? g.who) === g.who)
  }
  // And back out again, once: their own place first, then any of theirs.
  private unpack(sim: Simulation, id: string) {
    const list = sim.state.guests?.filter((g) => this.theirs(g, id)) ?? [],
      was = list.find((g) => g.id === id) ?? list[0]
    if (was) sim.state.guests = sim.state.guests!.filter((g) => g !== was)
    if (!sim.state.guests?.length) delete sim.state.guests
    return was
  }

  private drop(id: string) {
    this.sim?.leave(id)
    this.queues.delete(id)
    this.sent.delete(id)
    this.lines.delete(id)
    this.turn.delete(id)
    this.given.delete(id)
  }

  private present(id: string) {
    return this.portal.session.players.some((p) => p.id === id)
  }

  // The owner left the session: the first of the others still in the run
  // carries it on, from their copy.
  private arrivals(players: Mate[]) {
    const run = this.run
    const sim = this.sim
    const ids = players.map((p) => p.id)
    if (!run || run.ended || !sim || run.owner === this.me || ids.includes(run.owner) || !ids.includes(this.me)) return
    if (this.next(sim, players) !== this.me) return
    this.takeOver(sim)
    for (const id of Object.keys(sim.state.players))
      if (!ids.includes(id)) {
        this.keep(id)
        sim.leave(id)
      }
    this.run = { ...run, owner: this.me }
    void this.portal.session.set('run', this.run).catch(() => {})
  }

  // From here on this copy is the run. Near this player it is up to date;
  // beyond, it still has the city as it was when they joined, so that comes
  // from the last whole copy the owner sent.
  private takeOver(sim: Simulation) {
    if (this.latest) this.apply(sim, this.me, this.latest, [])
    const s = Object.assign(sim.state, this.joined(sim.state))
    for (const v of s.vehicles) if (v.driver && !s.players[v.driver]) v.driver = ''
    // Whoever ran it before a break still has a pacing with its lists from then, and
    // would put people back where they were. Another object, and it begins with this.
    if (s.pace) s.pace = { ...s.pace }
    sim.puppet = false
    this.reset()
  }
  // What this copy shows near the player and the last whole copy of the rest,
  // as one state. The one given stays as it is.
  private joined(now: Simulation['state']) {
    const s = { ...now },
      near = this.covered
    if (near && this.stored) {
      const { zombies, zx, vehicles, pickups, caches, ...rest } = JSON.parse(this.stored.replaceAll('~', '"')) as Omit<typeof s, 'zombies'> & {
        zombies: string
        zx: Snapshot['zx']
      }
      const beyond = (a: { x: number; z: number }) => dist(a, near) > reach
      const told = (m: { x: number; z: number; hp: number }) => dist(m, near) <= (m.hp > 0 ? near.radius : near.bodies)
      // Whoever was seen to fall here stays down, though the copy is from before that.
      const fallen = new Map(s.zombies.filter((m) => m.hp <= 0 && !told(m)).map((m) => [m.id, m]))
      s.zombies = s.zombies.filter((m) => this.targets.has(m.id) || (fallen.has(m.id) && dist(m, near) <= near.radius))
      const ids = new Set(s.zombies.map((m) => m.id))
      for (const old of unpackZombies(zombies)) {
        // The copy is older than the last word of where those far off are.
        const at = zx[old.id]?.inside || zx[old.id]?.roof ? undefined : this.distant.get(old.id),
          r = at ? { ...old, x: at.x, y: at.y, z: at.z } : old
        if (!ids.has(r.id) && (at || !told(r))) s.zombies.push(fallen.get(r.id) ?? body(r, zx[r.id]))
      }
      // Whoever has come since is known from far off only.
      for (const m of now.zombies) if (this.distant.has(m.id) && serial(m.id) >= rest.serial) s.zombies.push(m)
      const mine = new Map(s.vehicles.map((v) => [v.id, v]))
      s.vehicles = vehicles.map(known).map((v) => (near.vehicles.has(v.id) ? (mine.get(v.id) ?? v) : v))
      const listed = new Set(s.vehicles.map((v) => v.id))
      for (const [id, v] of mine) if (near.vehicles.has(id) && !listed.has(id)) s.vehicles.push(v)
      const held = new Set(s.pickups.filter((k) => !beyond(k)).map((k) => k.id))
      s.pickups = s.pickups.filter((k) => held.has(k.id)).concat(pickups.filter((k) => beyond(k) && !held.has(k.id)))
      s.caches = caches.map((c) => (beyond(c) ? c : (s.caches.find((a) => a.id === c.id) ?? c)))
      // The rest of what a snapshot has is newer there.
      const newer = new Set([
        'tick', 'sightings', 'hours', 'secondsPerHour', 'streak', 'won', 'remaining', 'waves', 'nextWave', 'infiltration', 'sectors',
        'fires', 'lures', 'shots', 'slicks', 'hurled', 'broken',
      ])
      for (const [k, v] of Object.entries(rest)) if (!newer.has(k)) (s as unknown as { [key: string]: unknown })[k] = v
      // The copy is a few seconds old: some of them may be back by now.
      const back = (g: Guest) => !!s.players[g.id] && this.theirs(g, g.id)
      if (s.guests) s.guests = s.guests.filter((g) => !back(g))
    }
    // Nothing made from now on may have the number of something made since.
    s.serial = [...s.zombies, ...s.vehicles, ...s.pickups].reduce((n, a) => (/^e\d+$/.test(a.id) ? Math.max(n, serial(a.id) + 1) : n), s.serial) + 1000
    return s
  }

  /** The whole run as this player has it, to put away; none until all of it has come. */
  entire(sim: Simulation) {
    if (!sim.puppet) return sim.state
    return this.stored && this.covered ? this.joined(sim.state) : undefined
  }
  /** It has just been put away here, by whoever is running it: the others may keep a copy. */
  put(sim: Simulation) {
    if (this.owns() && sim === this.sim) this.kept = sim.state.tick
  }
  /** Whether the run was put away and the whole of it has come since: once each time. */
  due(local: string) {
    const { kept, had, sim } = this
    if (!sim?.puppet || kept === undefined || had === undefined || kept === had || this.storedAt < kept) return false
    // Not from the ground: up again, or beside the others with new gear.
    if (!(sim.state.players[local]?.hp > 0)) return false
    this.had = kept
    return true
  }

  // ---- Everyone else -----------------------------------------------------------

  /** All of the infected, for the map: those near this player as they are here, and those beyond from the last whole copy. */
  everyone(sim: Simulation): Zombie[] {
    const near = this.covered
    if (this.owns() || !near) return sim.state.zombies
    const list = sim.state.zombies.filter((m) => this.targets.has(m.id))
    if (!this.stored) return list
    const { zombies, zx } = JSON.parse(this.stored.replaceAll('~', '"')) as { zombies: string; zx: Snapshot['zx'] }
    for (const r of unpackZombies(zombies)) if (!this.targets.has(r.id) && dist(r, near) > near.radius) list.push(body(r, zx[r.id]))
    return list
  }

  private collect([copy, at, of, text]: Part) {
    // A run handed over may be of the very tick of the copy that had just begun.
    if (this.arriving.copy !== copy || !at) this.arriving = { copy, parts: [], count: 0 }
    const { parts } = this.arriving
    if (!text || parts[at]) return
    parts[at] = text
    if (++this.arriving.count < of) return
    this.stored = parts.join('')
    this.storedAt = copy
  }

  private apply(sim: Simulation, local: string, snap: Snapshot, events: Sfx[]) {
    const s = sim.state
    const hd = snap.hd
    Object.assign(s, {
      hours: hd.h,
      secondsPerHour: hd.sp,
      streak: hd.st,
      won: hd.w,
      remaining: hd.r,
      waves: hd.wv,
      nextWave: hd.nw,
      infiltration: hd.inf,
      skies: hd.sk,
    })
    s.outage = hd.out
    s.truce = hd.tr
    if (hd.pc) Object.assign((s.pace ??= newPace(s.seed)), { lull: undefined, spared: undefined, herd: undefined }, hd.pc)
    if (hd.id) s.saved = hd.id
    else delete s.saved
    this.kept = hd.kp
    this.had ??= hd.kp ?? -1
    s.sightings = hd.si
    // Some of what the owner sends is counted in its ticks. A few either way don't matter.
    if (Math.abs(s.tick - hd.t) > 30) s.tick = hd.t
    hd.sec.forEach(([count, clear], i) => {
      if (s.sectors[i]) Object.assign(s.sectors[i], { count, clear: !!clear })
    })
    const [cx, cz, radius, bodies = radius] = snap.c
    const center = { x: cx, z: cz }
    // Vehicles first: the one you drive is yours, corrected below.
    const driving = s.players[local]?.vehicle,
      riding = s.players[local]?.seat
    // The run's own seconds since the last snapshot, and how long the owner
    // takes to act on a command: the ones sent but not yet used.
    const gap = (hd.h - this.clock) * hd.sp,
      lag = Math.min(0.35, Math.max(0, this.seq - snap.a) * tick)
    if (snap.a > this.begun) this.shortest = Math.min(this.shortest, Math.max(1, this.seq - snap.a) * tick)
    // An owner that has none of the commands yet, as after a change of owner, says nothing of the bolt.
    for (const bolt of snap.a ? this.bolts : []) {
      // It is used between two of these. After a stall the owner is behind the most just then.
      const behind = hd.t - snap.a
      bolt.behind = snap.a < bolt.at ? behind : Math.max(bolt.behind, behind)
      if (snap.a >= bolt.at) this.bolts.delete(bolt)
    }
    const apart = this.now - this.shown
    this.apart += (apart - this.apart) * (this.apart ? 0.2 : 1)
    this.shown = this.now
    this.hosts = hd.fp
    // Commands go in batches, so that goes up and down a little: evened out for the infected.
    this.lag += (lag - this.lag) * (Math.abs(lag - this.lag) > 0.15 ? 1 : 0.15)
    this.clock = hd.h
    this.covered = { ...center, radius, bodies, vehicles: new Set(snap.v.map((v) => v.id)) }
    for (const v of snap.v.map(known)) {
      const mine = s.vehicles.find((a) => a.id === v.id)
      if (!mine) {
        s.vehicles.push(v)
        continue
      }
      // The dents are the owner's to say: none it doesn't mention.
      if (!v.dents) delete mine.dents
      if (v.id !== driving || v.driver !== local) {
        const { x, y, z, yaw } = mine
        const course = plot(this.cars.get(v.id), v, gap)
        Object.assign(mine, v)
        if (course.still && Math.hypot(v.x - x, v.z - z) < 0.01) this.cars.delete(v.id)
        else if (Math.hypot(v.x - x, v.z - z) < 8) Object.assign(mine, { x, y, z, yaw })
        // The vehicle this player rides in is shown where it will be when
        // what they do now reaches the owner, so shots leave from where they see.
        course.lead = v.id === riding ? lag : 0
        this.cars.set(v.id, course)
      } else {
        this.cars.delete(v.id)
        const { x, y, z, yaw, speed, air, wing } = mine
        Object.assign(mine, { ...v, x, y, z, yaw, speed, air, wing, ...this.rigged(mine, v) })
      }
    }
    // Players: yourself corrected, the others eased toward the owner's.
    const present = new Set<string>()
    for (const q of snap.p) {
      present.add(q.id)
      if (q.id === local) {
        // Nobody else sends what happened to this player themselves, but for a blast.
        const p = s.players[local],
          told = snap.e.some(([type, id]) => type === 'hurt' && id === local)
        if (p && p.hp > 0 && q.hp < p.hp && q.hurt > p.hurt && !told) events.push({ type: 'hurt', id: local, name: '', x: p.x, y: p.y, z: p.z })
        this.correct(sim, local, q, snap.a, snap.v)
        continue
      }
      this.others.set(q.id, q)
      const mine = s.players[q.id]
      if (!mine) s.players[q.id] = q
      else {
        // What the owner no longer mentions is over: a seat, a grip, a fall.
        for (const k of Object.keys(mine) as (keyof Player)[]) if (!(k in q)) delete mine[k]
        Object.assign(mine, { ...q, x: mine.x, y: mine.y, z: mine.z, yaw: mine.yaw })
      }
    }
    for (const id of Object.keys(s.players))
      if (!present.has(id) && id !== local) {
        delete s.players[id]
        this.others.delete(id)
      }
    // The infected near you: the owner's, and none it didn't send.
    const byId = new Map(s.zombies.map((m) => [m.id, m]))
    const seen = new Set<string>()
    for (const r of unpackZombies(snap.z)) {
      seen.add(r.id)
      let m = byId.get(r.id)
      const shot = this.felled.get(r.id),
        last = this.targets.get(r.id),
        course = heading(plot(last, r, gap, riders.has(r.kind) ? fastest : afoot), last, gap)
      course.rose = last?.rose
      if (!m) {
        m = body(r, snap.zx[r.id])
        s.zombies.push(m)
        byId.set(r.id, m)
      } else if (shot !== undefined && m.hp <= 0) {
        // Whoever fell to a shot from here is up in what the owner sends until it
        // has used that shot too. They don't get up in between, nor fall twice.
        const { dead, fell } = m
        if (r.hp <= 0) {
          dress(m, r, snap.zx[r.id])
          Object.assign(m, { dead: Math.max(dead + gap, r.dead) }, fell && { fell })
          if (r.dead > lain) this.felled.delete(r.id)
        } else if (!this.used(r.id, snap)) {
          m.dead += gap
          // How they go on meanwhile is for when they get up.
          this.targets.set(r.id, { ...course, lies: true })
          continue
        } else {
          this.felled.delete(r.id)
          course.rose = this.now
          dress(m, r, snap.zx[r.id])
        }
      } else dress(m, r, snap.zx[r.id])
      // An attack is shown that much ahead too, so that whoever is out of reach
      // when the blow falls on their own screen is out of reach for the owner.
      if (m.attack) m.attack = Math.max(0, m.attack - Math.min(foresight, this.lag))
      // Shown where they will be when what this player does now reaches the
      // owner, or a shot at someone running would pass behind them.
      if (r.hp > 0) course.lead = Math.min(foresight, this.lag)
      else course.still = true
      this.targets.set(r.id, course)
    }
    for (const id of seen) this.distant.delete(id)
    // One that has just dropped out at the edge is drawn a little ahead of where
    // it is, inside it. It is not gone.
    for (const id of this.targets.keys())
      if (!seen.has(id)) {
        const m = byId.get(id),
          d = m ? dist(m, center) : 0
        if (m && m.hp > 0 && d > radius - edge) this.distant.set(id, { id, kind: m.kind, up: true, x: m.x, y: m.y, z: m.z, left: 0, at: this.now, ...(d <= radius && { more: soon }) })
        this.targets.delete(id)
      }
    if (hd.fr) this.afar(unpackFar(hd.fr, center).filter((r) => !seen.has(r.id)), s.zombies, byId, snap)
    let kept = 0
    for (const m of s.zombies) {
      const lies = m.hp <= 0 && !seen.has(m.id)
      // A body there was no room for lies on where it fell, for as long as one does.
      if (lies && (m.dead += gap) > life) continue
      const far = this.distant.get(m.id)
      if (far?.more !== undefined && !far.more--) {
        this.distant.delete(m.id)
        continue
      }
      if (seen.has(m.id) || dist(m, center) > (lies ? bodies : radius) || (!lies && far)) s.zombies[kept++] = m
    }
    s.zombies.length = kept
    s.pickups = s.pickups.filter((k) => dist(k, center) > reach).concat(snap.k)
    for (const [id, ready] of snap.q) {
      const c = s.caches.find((a) => a.id === id)
      if (c) c.ready = ready
    }
    s.fires = (s.fires ?? []).filter((f) => dist(f, center) > reach).concat(snap.f)
    s.lures = snap.l
    s.slicks = snap.g ?? []
    s.hurled = snap.h ?? []
    s.shots = s.shots.filter((b) => b.owner === local).concat(snap.s)
    for (const [type, id, name, x, y, z, by, kill, ...spot] of snap.e)
      events.push({ type, id, name, x, y, z, ...(by ? { by } : {}), ...(kill ? { kill: true } : {}), ...(spot.length === 3 ? { spot: spot as [number, number, number] } : {}) } as Sfx)
  }

  // Whether the shot by which this one fell here must have hit or missed for the owner too.
  private used(id: string, { a, hd }: Snapshot) {
    const shot = this.felled.get(id)
    return !shot || (a > 0 && (shot.bolt ? hd.t - shot.bolt.behind : a) >= shot.at + doubt)
  }

  // Those too far off to be told of in full: each goes on to where it is said to
  // be, in about the time until it is said again.
  private afar(list: Far[], all: Zombie[], byId: Map<string, Zombie>, snap: Snapshot) {
    for (const r of list) {
      const m = byId.get(r.id)
      if (!m) {
        // One this page has never heard of: the rest of it comes when it is nearer.
        if (!r.up || !common.has(r.kind)) continue
        all.push(body({ ...r, yaw: 0, hp: full(r.kind), dead: 0, speed: 0, attack: 0, climb: 0, alert: 0, hit: 0, phase: serial(r.id) % 6 }))
        this.distant.set(r.id, { ...r, left: 0, at: this.now })
        continue
      }
      const { x, y, z } = r,
        far = Math.hypot(x - m.x, z - m.z),
        since = this.now - (this.distant.get(r.id)?.at ?? this.now - 1),
        left = Math.max(since * 1.1, far / quick)
      if (!r.up) {
        if (m.hp > 0) Object.assign(m, { x, y, z, hp: 0, dead: tick })
        continue
      }
      if (m.hp <= 0) {
        // Hit here, and not where the owner had them.
        if (!this.used(r.id, snap)) continue
        Object.assign(m, { hp: full(m.kind), dead: 0 })
        delete m.fell
        this.felled.delete(r.id)
      }
      m.inside = m.roof = ''
      // Too far to have walked: they were put there, where nobody could see it.
      const put = far > quick * (1 + since)
      if (put) Object.assign(m, { x, y, z })
      m.speed = far > 0.3 && !put ? far / left : 0
      this.distant.set(r.id, { ...r, left, at: this.now })
    }
  }

  // The balloon you fly. The owner says what has hit it and what is in its
  // tanks. What Fire works and what is left of it are predicted: the owner's
  // are taken once they have stood apart from yours for a while.
  private rigged(mine: Vehicle, v: Vehicle): Partial<Vehicle> {
    if (!mine.bag || !v.bag) return { bag: v.bag }
    const bag = { ...mine.bag, leak: v.bag.leak, fuel: v.bag.fuel },
      { mode, trigger, drop, salvo, bombs, shells, gun } = mine,
      kept = { bag, mode, trigger, drop, salvo, bombs, shells, gun }
    const text = works(v),
      now = performance.now()
    if (text === works(mine)) this.kit = { text, since: 0 }
    else if (this.kit.text !== text) this.kit = { text, since: now }
    else if (this.kit.since && now - this.kit.since > 700) {
      this.kit.since = 0
      return { ...kept, bag: { ...bag, anchor: v.bag.anchor }, mode: v.mode, bombs: v.bombs, shells: v.shells, gun: v.gun }
    }
    return kept
  }

  // Your own player: the owner's is where you were after the last command it
  // used, so move by the difference (gently, unless it's large).
  private correct(sim: Simulation, local: string, q: Player, ack: number, vehicles: Vehicle[]) {
    const s = sim.state
    const p = s.players[local]
    const was = this.history.get(ack)
    if (q.hp > 0 || q.down) this.waiting = 0
    // Seats, doors, deaths and arrivals are the owner's to decide: where the
    // owner disagrees with what this copy did with the same command, take
    // the owner's player whole and start predicting afresh.
    if (!p || p.hp <= 0 || q.hp <= 0 || this.fresh || (was && seat(q) !== was.seat)) {
      if (q.hp > 0 || q.down) this.fresh = false
      s.players[local] = structuredClone(q)
      // Down, they still look about as they please.
      if (p && q.down) Object.assign(s.players[local], { yaw: p.yaw, pitch: p.pitch })
      this.history.clear()
      return
    }
    // A command from before the last fresh start: nothing to compare with.
    if (!was) {
      p.hp = q.hp
      return
    }
    // Commands the owner hasn't used yet left the player where they were,
    // plus whatever this correction moves them by.
    // A passenger is wherever their seat is, and someone held where they are held.
    this.grip = q.held && pose(q)
    const moved = p.seat || q.held ? { x: 0, y: 0, z: 0 } : ease(p, q, was.p)
    const theirs = q.vehicle ? vehicles.find((v) => v.id === q.vehicle && v.driver === local) : undefined
    const mine = theirs && s.vehicles.find((v) => v.id === theirs.id)
    const drove = theirs && mine && was.v ? ease(mine, theirs, was.v) : undefined
    for (const [seq, h] of this.history) {
      if (seq <= ack) this.history.delete(seq)
      else {
        shift(h.p, moved)
        if (h.v && drove) shift(h.v, drove)
      }
    }
    p.hp = q.hp
    p.kills = q.kills
    p.hurt = q.hurt
    p.held = q.held
    p.flung = q.flung
    p.carry = q.carry
    p.perk = q.perk
    // Ammunition and the weapon in hand are predicted: take the owner's once
    // theirs has differed for a second from what you had after the same command.
    // What you have by now they may not have heard of yet, on a slow line.
    const text = armed(q)
    const now = performance.now()
    if (text === was.gear) this.gear = { text: '', since: 0 }
    else if (this.gear.text !== text) this.gear = { text, since: now }
    else if (this.gear.since && now - this.gear.since > 1000) {
      p.gear = structuredClone(q.gear)
      p.slot = q.slot
      for (const h of this.history.values()) h.gear = text
      // How far into a step of its battery the thermal imager is goes with it.
      if (p.lens && q.lens) p.lens.spent = q.lens.spent
      this.gear.since = 0
    }
    // The same for the lamp and the goggles on their head.
    const head = worn(q)
    if (head === was.head) this.head = { text: '', since: 0 }
    else if (this.head.text !== head) this.head = { text: head, since: now }
    else if (this.head.since && now - this.head.since > 1000) {
      for (const k of ['unlit', 'goggles'] as const) if (q[k]) Object.assign(p, { [k]: q[k] })
        else delete p[k]
      for (const h of this.history.values()) h.head = head
      this.head.since = 0
    }
  }

  // The infected and the other players, eased toward the owner's.
  private smooth(sim: Simulation, dt: number) {
    const k = 1 - Math.exp(-dt * 12)
    const byId = new Map(sim.state.zombies.map((m) => [m.id, m]))
    const people = Object.values(sim.state.players).filter((p) => p.hp > 0)
    this.looks = looks
    for (const [id, course] of this.targets) {
      const m = byId.get(id)
      if (!m || course.lies) continue
      if (m.attack) m.attack = Math.max(0, m.attack - dt)
      // Whoever gets up again has some way to make up, and runs it.
      const since = (this.now - (course.rose ?? -Infinity)) / rise,
        on = since < 1 ? 1 - Math.exp(-dt * 12 * since) : k
      if (course.still) follow(m, course, on)
      else {
        this.runOn(sim, m, course, people, dt)
        keepTo(m, course, dt, on, false)
        // They stop at the people they run for, not beyond.
        for (const p of people) stopAt(m, p, course)
      }
    }
    for (const [id, g] of this.distant) {
      const m = byId.get(id)
      if (!m || m.hp <= 0 || this.now - g.at > holds) this.distant.delete(id)
      else if (g.left > 0) {
        const part = Math.min(1, dt / g.left),
          by = { x: (g.x - m.x) * part, y: (g.y - m.y) * part, z: (g.z - m.z) * part }
        if (m.speed) m.yaw = Math.atan2(by.x, -by.z)
        shift(m, by)
        if ((g.left -= dt) <= 0) m.speed = 0
      }
    }
    for (const [id, q] of this.others) {
      const p = sim.state.players[id]
      if (p) follow(p, q, k)
    }
    for (const v of sim.state.vehicles) {
      const course = this.cars.get(v.id)
      if (course) keepTo(v, course, dt, k)
    }
    const me = sim.state.players[this.me]
    if (me?.held && this.grip) {
      const { x, y, z } = this.grip
      shift(me, { x: (x - me.x) * k, y: (y - me.y) * k, z: (z - me.z) * k })
    }
    if (this.sim) sim.settle(this.me)
  }

  // Nothing has been heard for a while. Whoever was running at somebody goes on
  // doing that for a time: left standing, they would be upon them all at once
  // with the next word. Not nearer than arm's reach, nor through a wall.
  private runOn(sim: Simulation, m: Zombie, c: Course, people: Player[], dt: number) {
    const v = Math.hypot(c.vx, c.vz)
    if (c.age < c.lasts || c.age > c.lasts + onward || v < 1 || v > 12) return
    if (c.after === undefined) {
      const near = people.filter((p) => p.inside === m.inside && Math.abs(p.y - m.y) < 3 && dist(p, m) < nearby).sort((a, b) => dist(a, m) - dist(b, m))[0]
      const at = near && ((near.x - m.x) * c.vx + (near.z - m.z) * c.vz) / (v * (dist(near, m) || 1)) > 0.5
      if (at && this.looks-- <= 0) return
      c.after = at && sim.visible({ x: m.x, y: m.y + 1, z: m.z }, { x: near.x, y: near.y + 1, z: near.z }, near.roof) ? near.id : ''
    }
    const p = people.find((p) => p.id === c.after),
      d = p ? dist(p, m) : 0
    if (!p || d <= arm) return
    const on = Math.min(d - arm, v * dt) / d,
      by = { x: (p.x - m.x) * on, y: (p.y - m.y) * on, z: (p.z - m.z) * on }
    // Whoever they ran at has gone round a corner since.
    if (sim.solid(m.x + by.x, m.y + by.y + 1, m.z + by.z, m, p.roof)) return void (c.after = '')
    shift(m, by)
    shift(c.gone, by)
  }

  private broken(list: string[] | null) {
    const sim = this.sim
    if (!list || !sim || this.owns()) return
    const have = new Set(sim.state.broken)
    for (const id of list) if (!have.has(id)) sim.state.broken.push(id)
  }

  // Of another owner, or of the same one after a break, there is nothing to go by yet.
  private unknown() {
    this.newest = this.hosts = undefined
    this.quickest = this.shortest = Infinity
    this.delay = this.apart = 0
    this.begun = this.seq
    this.shown = this.now
  }

  private reset() {
    this.queues.clear()
    this.sent.clear()
    this.lines.clear()
    this.turn.clear()
    this.events = []
    this.dropped = 0
    this.outbox = []
    this.history.clear()
    this.targets.clear()
    this.distant.clear()
    this.felled.clear()
    this.bolts.clear()
    this.loosed = undefined
    this.others.clear()
    this.cars.clear()
    this.latest = undefined
    this.unknown()
    this.pictures = { n: 0, since: 0, rate: 0 }
    this.covered = this.grip = undefined
    this.stored = ''
    this.storedAt = -1
    this.kept = this.had = undefined
    this.arriving = { copy: 0, parts: [], count: 0 }
    this.whole = { copy: 0, text: '' }
    this.given.clear()
    this.firstUnsent = this.seq + 1
  }
}

const round = (v: number) => Math.round(v * 10) / 10
const seconds = () => performance.now() / 1000
// The last command, with every press made in the ones before it.
function fold(list: Command[]): Command {
  const last = { ...list[list.length - 1] }
  for (const c of list) {
    for (const k of ['use', 'jump', 'reload', 'fire', 'shove'] as const) if (c[k]) last[k] = true
    last.cycle ??= c.cycle
    last.slot ??= c.slot
    last.arm ??= c.arm
    // This one says how things should be, so the last word counts.
    last.head = c.head ?? last.head
  }
  return last
}
const turnOf = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const armed = (p: Player) => JSON.stringify([p.gear, p.slot])
const worn = (p: Player) => JSON.stringify([p.unlit, p.goggles])
const pose = (a: Pose): Pose => ({ x: a.x, y: a.y, z: a.z, yaw: a.yaw })
// Where a player is: which vehicle, room and roof.
const seat = (p: Player) => [p.vehicle, p.inside, p.roof, p.seat ?? '', p.seat ? (p.berth ?? '') : ''].join('|')

// What a balloon's kits have to work with, to compare two copies of it.
const works = (v: Vehicle) => JSON.stringify([v.mode ?? hands, v.bombs, v.shells, v.gun?.ammo, v.gun?.reserve, !!v.bag?.anchor && !v.bag.anchor.up])

// Moves a predicted body by how far the owner's differs from where it was;
// returns how far it moved it.
function ease(body: Pose, theirs: Pose, was: Pose) {
  const k = Math.hypot(theirs.x - was.x, theirs.z - was.z) > jump ? 1 : 0.35
  const moved = { x: (theirs.x - was.x) * k, y: (theirs.y - was.y) * k, z: (theirs.z - was.z) * k }
  shift(body, moved)
  return moved
}
function shift(body: { x: number; y: number; z: number }, by: { x: number; y: number; z: number }) {
  body.x += by.x
  body.y += by.y
  body.z += by.z
}

// A vehicle's way between two snapshots: metres and radians a second.
// `gap`: the seconds between them. `lasts`: how long it is carried on without
// another. `after`: whom it is run on after since, and `gone` how far. `lies`:
// it was shot here, and the owner hasn't said yet; `rose`: when it got up again.
type Course = Pose & {
  vx: number; vy: number; vz: number; spin: number; age: number; lead: number; still: boolean
  gap: number; lasts: number; after?: string; gone: { x: number; y: number; z: number }
  lies?: boolean; rose?: number
}
// With which command a bolt was loosed, and how many ticks the owner was behind with
// them when it used that one, or is by now.
type Bolt = { at: number; behind: number }
const onward = 2
function plot(last: Course | undefined, v: Pose, gap: number, most = fastest): Course {
  const lasts = Math.max(carried, Math.min(farther, gap * 1.3)),
    at = { x: v.x, y: v.y, z: v.z, yaw: v.yaw, age: 0, lead: 0, gap, lasts, gone: { x: 0, y: 0, z: 0 } }
  if (!last || gap < tick / 2 || gap > 1 || Math.hypot(v.x - last.x, v.z - last.z) > most * gap) return { ...at, vx: 0, vy: 0, vz: 0, spin: 0, still: true }
  const vx = (v.x - last.x) / gap,
    vy = (v.y - last.y) / gap,
    vz = (v.z - last.z) / gap,
    spin = turnOf(v.yaw - last.yaw) / gap
  return { ...at, vx, vy, vz, spin, still: !vx && !vy && !vz && !spin }
}
// The infected swing about, and don't always face the way they run: for them
// what counts is how fast their way itself is turning.
function heading(c: Course, last: Course | undefined, gap: number): Course {
  const running = last && Math.hypot(last.vx, last.vz) > 1 && Math.hypot(c.vx, c.vz) > 1
  c.spin = running ? Math.max(-4, Math.min(4, turnOf(Math.atan2(c.vz, c.vx) - Math.atan2(last.vz, last.vx)) / gap)) : 0
  return c
}
// Carries a vehicle on along its course, bent as it was turning, and eases out
// what the last snapshot said it was off by. Ten positions a second are drawn
// as one smooth drive.
function keepTo(v: Pose, c: Course, dt: number, k: number, turns = true) {
  if (c.still && Math.hypot(v.x - c.x, v.y - c.y, v.z - c.z) < 0.01 && Math.abs(turnOf(v.yaw - c.yaw)) < 0.002) {
    Object.assign(v, { x: c.x, y: c.y, z: c.z, yaw: c.yaw })
    return
  }
  const on = Math.min(c.lasts, c.age + dt) - Math.min(c.lasts, c.age)
  c.age += dt
  const t = Math.min(c.lasts, c.age) + c.lead
  // How far round it has turned since halfway between the two snapshots.
  const along = (since: number) => {
    const a = c.spin * since,
      s = Math.sin(a),
      n = Math.cos(a)
    return { x: c.vx * n - c.vz * s, z: c.vx * s + c.vz * n }
  }
  const whole = along((t + c.gap) / 2),
    now = along(t + c.gap / 2)
  v.x += now.x * on
  v.y += c.vy * on
  v.z += now.z * on
  const spin = turns ? c.spin : 0
  v.yaw += spin * on
  follow(v, { x: c.x + whole.x * t + c.gone.x, y: c.y + c.vy * t + c.gone.y, z: c.z + whole.z * t + c.gone.z, yaw: c.yaw + spin * t }, k)
}
// Someone running at a player, carried on past them: back to arm's length on the side they came from,
// or to where the owner has them if that is nearer.
const arm = 1.45
function stopAt(m: Pose, p: Pose, c: Course) {
  if (Math.abs(p.y - m.y) > 2) return
  const least = Math.min(arm, Math.hypot(c.x - p.x, c.z - p.z))
  const wx = m.x - c.x,
    wz = m.z - c.z,
    way = wx * wx + wz * wz
  if (way < 1e-4) return
  const t = Math.max(0, Math.min(1, ((p.x - c.x) * wx + (p.z - c.z) * wz) / way))
  const off = Math.hypot(c.x + wx * t - p.x, c.z + wz * t - p.z)
  if (off >= least) return
  const s = Math.max(0, t - Math.sqrt(least * least - off * off) / Math.sqrt(way))
  m.x = c.x + wx * s
  m.z = c.z + wz * s
}

// One of the infected as the owner sent it.
function body(r: Record, extra?: Extra) {
  const m = { ...r, inside: '', roof: '', tx: r.x, tz: r.z } as Zombie
  dress(m, r, extra)
  return m
}
function dress(m: Zombie, r: Record, extra?: Extra) {
  Object.assign(m, { hp: r.hp, kind: r.kind, dead: r.dead, speed: r.speed, attack: r.attack, climb: r.climb, alert: r.alert, hit: r.hit, phase: r.phase })
  if (r.look !== undefined) m.look = r.look
  for (const k of ['roused', 'knelt'] as const) if (r[k]) m[k] = true
    else delete m[k]
  const fields = m as unknown as { [key: string]: unknown }
  for (const k of extraKeys) {
    if (extra?.[k] !== undefined) fields[k] = extra[k]
    // Sent only as it falls (src/ats/wire.ts); it lies the way it fell.
    else if (k === 'fell' && r.dead) continue
    else if (k === 'inside' || k === 'roof') fields[k] = ''
    else delete fields[k]
  }
  takeBeast(m, r, extra?.beast)
}

// Eases a body toward a target, or puts it there if it's far.
function follow(body: Pose, target: Pose, k: number) {
  if (Math.abs(body.x - target.x) + Math.abs(body.z - target.z) > 8) {
    body.x = target.x
    body.y = target.y
    body.z = target.z
    body.yaw = target.yaw
    return
  }
  body.x += (target.x - body.x) * k
  body.y += (target.y - body.y) * k
  body.z += (target.z - body.z) * k
  body.yaw += turnOf(target.yaw - body.yaw) * k
}
