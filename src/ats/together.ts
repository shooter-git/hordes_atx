// Playing Hordes ATX together, inside All the Spaces or through the relay for
// the public page (src/friends).
//
// One person owns the run: their browser steps the real simulation, with
// every player in it. Everyone else keeps a puppet copy built from the same
// setup (the city and the opening crowd come out the same) that moves only its
// own player. They send the owner their commands, one per tick, which the owner
// replays through the same code, so driving, doors, pickups and every shot
// happen once, in the owner's run. The owner sends each of them, about twelve
// times a second, what is near them: the infected, vehicles, pickups, fires,
// other players and sounds, and their own player as the owner has it with the
// number of the last command it used, so their prediction can be corrected
// without a jump. If the owner leaves, the next player in the run carries it
// on from their copy; an owner who was only away for a while comes back to it
// like anyone else.
import { dist } from '../city'
import { hands } from '../openCraft'
import { known, type Command, type Player, type Role, type Setup, type Sfx, type Simulation, type Vehicle, type Zombie } from '../sim'
import {
  extraKeys,
  extraOf,
  held,
  packCommand,
  packZombies,
  takeBeast,
  type Extra,
  type Packed,
  type Record,
  unpackCommand,
  unpackZombies,
} from './wire'

type Json = string | number | boolean | null | Json[] | { [key: string]: Json }
/** What this needs of the app's portal, or of the relay's link (src/friends/link.ts). */
export type Company = {
  me: { id: string }
  session: {
    readonly players: readonly { id: string }[]
    get<T extends Json>(key: string): T | null
    set(key: string, value: Json): Promise<void>
    onChange<T extends Json>(key: string, listener: (value: T, by: string | null) => void): unknown
    on<T extends Json>(kind: string, listener: (body: T, from: string) => void): unknown
    onPlayers(listener: (players: { id: string }[]) => void): unknown
    send(kind: string, body?: Json, to?: string): void
  }
}
export type Run = { id: string; owner: string; setup: Setup; ended?: boolean }
type Pose = { x: number; y: number; z: number; yaw: number }
type Input = { s: number; c: Packed[] }
type Snapshot = {
  a: number
  hd: { h: number; sp: number; st: number; w: boolean; r: number; wv: number; nw: number; inf: boolean; sec: [number, number][] }
  c: [number, number, number]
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
  e: [Sfx['type'], string, string, number, number, number][]
}

// How far around each player the owner sends the world (metres), at most how
// many of the infected, and how large a message may grow (the app's cap is
// 16 KB). About 100 KB a second to each of the others at most.
const reach = 220
const crowd = 220
const largest = 12_000
// Snapshots to each player ten times a second; commands sent twenty.
const snapEvery = 1 / 10
const sendEvery = 0.05
// A correction larger than this (metres) is made at once, not eased in.
const jump = 2
const tick = 1 / 60

export class Together {
  run: Run | null
  private sim?: Simulation
  private readonly me: string
  // The owner: commands waiting from each player, the one last used and its number.
  private queues = new Map<string, { list: { seq: number; c: Command }[]; last: Command; seq: number }>()
  private sent = new Map<string, number>()
  private events: Sfx[] = []
  private dropped = 0
  private brokenCount = 0
  private snapClock = 0
  // Everyone else: commands not yet sent, and where they left the player.
  private outbox: Packed[] = []
  private seq = 0
  private firstUnsent = 1
  private history = new Map<number, { p: Pose; v?: Pose; seat: string }>()
  private sendClock = 0
  private latest?: Snapshot
  private targets = new Map<string, Record>()
  private others = new Map<string, Player>()
  // Vehicles others drive: where the owner last had each, and its way since the time before.
  private cars = new Map<string, Course>()
  private clock = 0
  private gear = { text: '', since: 0 }
  private kit = { text: '', since: 0 }
  private waiting = 0
  private idleAt = 0
  private idleDebt = 0
  // Whether this player was in the session's list when it was last sent.
  private here = true
  // The owner: players who dropped out of the session, as they were, in case they come back.
  private kept = new Map<string, Player>()

  constructor(
    private readonly portal: Company,
    private readonly role: () => Role,
  ) {
    const s = portal.session
    this.me = portal.me.id
    this.run = s.get<Run>('run')
    s.onChange<Run>('run', (run) => {
      const was = this.run?.owner
      this.run = run
      if (this.sim && run?.owner === this.me && was !== this.me) {
        this.sim.puppet = false
        this.reset()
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
      if (!this.owns() || !this.sim) return
      const p = this.sim.join(from, body?.role ?? 'runner', this.me)
      const kept = body?.back ? this.kept.get(from) : undefined
      this.kept.delete(from)
      if (kept) Object.assign(p, { role: kept.role, hp: kept.hp, gear: kept.gear, slot: kept.slot, kills: kept.kills, perk: kept.perk, carry: kept.carry })
      this.queues.delete(from)
      this.sent.set(from, this.dropped + this.events.length)
    })
    s.on<null>('leave', (_, from) => {
      if (this.owns()) this.drop(from)
      this.kept.delete(from)
    })
    s.on<Snapshot>('snap', (snap, from) => {
      if (this.run?.owner === from && !this.owns()) this.latest = snap
    })
    s.onChange<string[]>('broken', (list) => this.broken(list))
    s.onPlayers((players) => {
      const ids = players.map((p) => p.id)
      const back = !this.here && ids.includes(this.me)
      this.here = ids.includes(this.me)
      this.arrivals(ids)
      if (back) this.back()
    })
  }

  /** In a run: the simulation keeps going under the menus while others are in it. */
  get shared() {
    return !!this.sim && !!this.run && !this.run.ended && Object.keys(this.sim.state.players).length > 1
  }

  /** Waiting for the owner to bring you back after a death. */
  get rejoining() {
    return this.waiting > performance.now()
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
    this.run = {
      id: Math.random().toString(36).slice(2, 10),
      owner: this.me,
      setup: sim.state.setup ?? { start: 'plaza', horde: 'heavy' },
    }
    this.brokenCount = 0
    this.kept.clear()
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
    this.waiting = performance.now() + 20_000
    this.portal.session.send('join', { role: this.role() }, this.run.owner)
    return true
  }

  /** Back in the session after dropping out of it: into the run again, as they were. */
  private back() {
    if (!this.sim || !this.run || this.run.ended || this.owns()) return
    this.reset()
    this.waiting = performance.now() + 20_000
    this.portal.session.send('join', { role: this.role(), back: true }, this.run.owner)
  }

  /** Out of the run, to the main menu: the owner hands it on. */
  leave() {
    const sim = this.sim
    this.sim = undefined
    if (!sim || !this.run || this.run.ended) return
    if (this.owns()) {
      const next = Object.keys(sim.state.players).find((id) => id !== this.me && this.present(id))
      this.run = next ? { ...this.run, owner: next } : { ...this.run, ended: true }
      void this.portal.session.set('run', this.run).catch(() => {})
    } else this.portal.session.send('leave', null, this.run.owner)
  }

  /** The commands for one tick of the simulation. */
  commands(sim: Simulation, local: string, command: Command): { [id: string]: Command } {
    if (sim !== this.sim || !this.run || this.run.ended) return { [local]: command }
    if (this.owns()) {
      const all: { [id: string]: Command } = { [local]: command }
      for (const [id, q] of this.queues) {
        if (!sim.state.players[id]) continue
        const next = q.list.shift()
        if (next) {
          q.last = next.c
          q.seq = next.seq
        }
        all[id] = next ? next.c : held(q.last)
      }
      return all
    }
    // Where this player was after the last command, by its number.
    const p = sim.state.players[local]
    if (p) {
      const v = p.vehicle ? sim.state.vehicles.find((a) => a.id === p.vehicle && a.driver === local) : undefined
      this.history.set(this.seq, { p: pose(p), v: v && pose(v), seat: seat(p) })
      if (this.history.size > 300) this.history.delete(this.history.keys().next().value!)
    }
    this.seq++
    this.outbox.push(packCommand(command))
    return { [local]: command }
  }

  /** Once a frame, after its ticks: sends, receives and corrects. */
  frame(sim: Simulation, local: string, events: Sfx[], dt: number) {
    if (sim !== this.sim || !this.run || this.run.ended) return
    document.documentElement.classList.toggle('atx-guest', !this.owns())
    if (this.owns()) {
      this.events.push(...events)
      if (this.events.length > 3000) {
        this.dropped += 1000
        this.events.splice(0, 1000)
      }
      this.snapClock += dt
      if (this.snapClock >= snapEvery) {
        this.snapClock %= snapEvery
        this.snapshots(sim, local)
      }
      this.share(sim)
      if (sim.state.won) {
        this.run = { ...this.run, ended: true }
        void this.portal.session.set('run', this.run).catch(() => {})
      }
      return
    }
    this.sendClock += dt
    if (this.sendClock >= sendEvery && this.outbox.length) {
      this.sendClock = 0
      this.portal.session.send('in', { s: this.firstUnsent, c: this.outbox }, this.run.owner)
      this.firstUnsent += this.outbox.length
      this.outbox = []
    }
    // The puppet's step made this player's own sounds; the world's come from the owner.
    const mine = new Set([local, sim.state.players[local]?.vehicle || local])
    for (let i = events.length - 1; i >= 0; i--) if (!mine.has(events[i].id)) events.splice(i, 1)
    const snap = this.latest
    this.latest = undefined
    if (snap) this.apply(sim, local, snap, events)
    this.smooth(sim, dt)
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
    this.frame(sim, local, events, dt)
  }

  /** Back in play: the idle clock starts again next time. */
  resume() {
    this.idleAt = 0
    this.idleDebt = 0
  }

  // ---- The owner -------------------------------------------------------------

  private receive(from: string, body: Input) {
    if (!this.owns() || !this.sim?.state.players[from] || !Array.isArray(body?.c)) return
    let q = this.queues.get(from)
    if (!q) this.queues.set(from, (q = { list: [], last: {}, seq: body.s - 1 }))
    body.c.forEach((c, i) => q.list.push({ seq: body.s + i, c: unpackCommand(c) }))
    // Behind by more than a few ticks (a slow frame here): catch up, folding
    // the presses of the ticks skipped into the next, and let their
    // correction take up the difference in movement.
    if (q.list.length > 8) {
      const skipped = q.list.splice(0, q.list.length - 3)
      q.list[0] = { seq: q.list[0].seq, c: fold([...skipped.map((a) => a.c), q.list[0].c]) }
      q.seq = skipped[skipped.length - 1].seq
      q.last = skipped[skipped.length - 1].c
    }
  }

  private snapshots(sim: Simulation, local: string) {
    for (const id of Object.keys(sim.state.players)) {
      if (id === local) continue
      if (!this.present(id)) {
        this.keep(id)
        this.drop(id)
        continue
      }
      const since = this.sent.get(id) ?? this.dropped + this.events.length
      const body = this.snapshot(sim, id, this.queues.get(id)?.seq ?? 0, since)
      this.sent.set(id, this.dropped + this.events.length)
      this.portal.session.send('snap', body as unknown as Json, id)
    }
  }

  private snapshot(sim: Simulation, id: string, ack: number, since: number): Snapshot {
    const s = sim.state
    const p = s.players[id]
    const center = (p.vehicle && s.vehicles.find((v) => v.id === p.vehicle)) || p
    const within = <T extends { x: number; z: number }>(list: readonly T[]) =>
      list.filter((a) => Math.abs(a.x - center.x) < reach && Math.abs(a.z - center.z) < reach && dist(a, center) < reach)
    const nearest = within(sim.active ?? s.zombies)
      .map((m) => [dist(m, center), m] as const)
      .sort((a, b) => a[0] - b[0])
    const own = new Set([id, p.vehicle || id])
    const events = this.events
      .slice(Math.max(0, since - this.dropped))
      .filter((e) => !own.has(e.id) && Math.abs(e.x - center.x) < 220 && Math.abs(e.z - center.z) < 220)
      .slice(-60)
      .map((e) => [e.type, e.id, e.name, round(e.x), round(e.y), round(e.z)] as Snapshot['e'][number])
    const common = {
      a: ack,
      hd: {
        h: s.hours,
        sp: s.secondsPerHour,
        st: s.streak,
        w: s.won,
        r: s.remaining,
        wv: s.waves,
        nw: s.nextWave,
        inf: s.infiltration,
        sec: s.sectors.map((a) => [a.count, a.clear ? 1 : 0] as [number, number]),
      },
      p: Object.values(s.players),
      v: s.vehicles.filter((v) => v.driver || dist(v, center) < reach),
      k: within(s.pickups),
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
      // Within this radius, an infected the owner didn't send is gone.
      const radius = n < nearest.length ? (nearest[n - 1]?.[0] ?? 0) : reach
      return { ...common, c: [center.x, center.z, radius], z: packZombies(listed), zx }
    }
    let count = Math.min(crowd, nearest.length)
    let body = build(count)
    for (let size = JSON.stringify(body).length; size > largest && count > 0; size = JSON.stringify(body).length) {
      count = Math.floor((count * largest * 0.95) / size)
      body = build(count)
    }
    return body
  }

  // Broken street fixtures, as one list for everyone (newcomers too).
  private share(sim: Simulation) {
    const broken = sim.state.broken
    if (broken.length === this.brokenCount || sim.state.tick % 60) return
    this.brokenCount = broken.length
    void this.portal.session.set('broken', broken.slice(-2000)).catch(() => {})
  }

  private keep(id: string) {
    const p = this.sim?.state.players[id]
    if (p && p.hp > 0) this.kept.set(id, structuredClone(p))
  }

  private drop(id: string) {
    this.sim?.leave(id)
    this.queues.delete(id)
    this.sent.delete(id)
  }

  private present(id: string) {
    return this.portal.session.players.some((p) => p.id === id)
  }

  // The owner left the session: the first of the others still in the run
  // carries it on, from their copy.
  private arrivals(ids: string[]) {
    const run = this.run
    const sim = this.sim
    if (!run || run.ended || !sim || run.owner === this.me || ids.includes(run.owner) || !ids.includes(this.me)) return
    const next = Object.keys(sim.state.players)
      .filter((id) => ids.includes(id))
      .sort()[0]
    if (next !== this.me) return
    sim.puppet = false
    this.reset()
    for (const id of Object.keys(sim.state.players))
      if (!ids.includes(id)) {
        this.keep(id)
        sim.leave(id)
      }
    this.run = { ...run, owner: this.me }
    void this.portal.session.set('run', this.run).catch(() => {})
  }

  // ---- Everyone else -----------------------------------------------------------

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
    })
    hd.sec.forEach(([count, clear], i) => {
      if (s.sectors[i]) Object.assign(s.sectors[i], { count, clear: !!clear })
    })
    const [cx, cz, radius] = snap.c
    const center = { x: cx, z: cz }
    // Vehicles first: the one you drive is yours, corrected below.
    const driving = s.players[local]?.vehicle,
      riding = s.players[local]?.seat
    // The run's own seconds since the last snapshot, and how long the owner
    // takes to act on a command: the ones sent but not yet used.
    const gap = (hd.h - this.clock) * hd.sp,
      lag = Math.min(0.35, Math.max(0, this.seq - snap.a) * tick)
    this.clock = hd.h
    for (const v of snap.v.map(known)) {
      const mine = s.vehicles.find((a) => a.id === v.id)
      if (!mine) s.vehicles.push(v)
      else if (v.id !== driving || v.driver !== local) {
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
        this.correct(sim, local, q, snap.a, snap.v)
        continue
      }
      this.others.set(q.id, q)
      const mine = s.players[q.id]
      if (!mine) s.players[q.id] = q
      else Object.assign(mine, { ...q, x: mine.x, y: mine.y, z: mine.z, yaw: mine.yaw })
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
      if (!m) {
        m = { ...r, inside: '', roof: '', tx: r.x, tz: r.z } as Zombie
        s.zombies.push(m)
        byId.set(r.id, m)
      }
      Object.assign(m, { hp: r.hp, kind: r.kind, dead: r.dead, speed: r.speed, attack: r.attack, climb: r.climb, alert: r.alert, hit: r.hit })
      const extra = snap.zx[r.id]
      const fields = m as unknown as { [key: string]: unknown }
      for (const k of extraKeys) {
        if (extra?.[k] !== undefined) fields[k] = extra[k]
        else if (k === 'inside' || k === 'roof') fields[k] = ''
        else delete fields[k]
      }
      takeBeast(m, r, extra?.beast)
      this.targets.set(r.id, r)
    }
    let kept = 0
    for (const m of s.zombies) if (seen.has(m.id) || dist(m, center) > radius) s.zombies[kept++] = m
    s.zombies.length = kept
    for (const id of this.targets.keys()) if (!seen.has(id)) this.targets.delete(id)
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
    for (const [type, id, name, x, y, z] of snap.e) events.push({ type, id, name, x, y, z })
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
    if (q.hp > 0) this.waiting = 0
    // Seats, doors, deaths and arrivals are the owner's to decide: where the
    // owner disagrees with what this copy did with the same command, take
    // the owner's player whole and start predicting afresh.
    if (!p || p.hp <= 0 || q.hp <= 0 || (was && seat(q) !== was.seat)) {
      s.players[local] = structuredClone(q)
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
    // A passenger is wherever their seat is.
    const moved = p.seat ? { x: 0, y: 0, z: 0 } : ease(p, q, was.p)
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
    // theirs has differed from yours for a second.
    const text = JSON.stringify([q.gear, q.slot])
    const now = performance.now()
    if (text === JSON.stringify([p.gear, p.slot])) this.gear = { text, since: 0 }
    else if (this.gear.text !== text) this.gear = { text, since: now }
    else if (this.gear.since && now - this.gear.since > 1000) {
      p.gear = structuredClone(q.gear)
      p.slot = q.slot
      this.gear.since = 0
    }
  }

  // The infected and the other players, eased toward the owner's.
  private smooth(sim: Simulation, dt: number) {
    const k = 1 - Math.exp(-dt * 12)
    const byId = new Map(sim.state.zombies.map((m) => [m.id, m]))
    for (const [id, r] of this.targets) {
      const m = byId.get(id)
      if (m) follow(m, r, k)
    }
    for (const [id, q] of this.others) {
      const p = sim.state.players[id]
      if (p) follow(p, q, k)
    }
    for (const v of sim.state.vehicles) {
      const course = this.cars.get(v.id)
      if (course) keepTo(v, course, dt, k)
    }
    if (this.sim) sim.settle(this.me)
  }

  private broken(list: string[] | null) {
    const sim = this.sim
    if (!list || !sim || this.owns()) return
    const have = new Set(sim.state.broken)
    for (const id of list) if (!have.has(id)) sim.state.broken.push(id)
  }

  private reset() {
    this.queues.clear()
    this.sent.clear()
    this.events = []
    this.dropped = 0
    this.outbox = []
    this.history.clear()
    this.targets.clear()
    this.others.clear()
    this.cars.clear()
    this.latest = undefined
    this.firstUnsent = this.seq + 1
  }
}

const round = (v: number) => Math.round(v * 10) / 10
// The last command, with every press made in the ones before it.
function fold(list: Command[]): Command {
  const last = { ...list[list.length - 1] }
  for (const c of list) {
    for (const k of ['use', 'jump', 'reload', 'fire'] as const) if (c[k]) last[k] = true
    last.cycle ??= c.cycle
    last.slot ??= c.slot
    last.arm ??= c.arm
  }
  return last
}
const turnOf = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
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
type Course = Pose & { vx: number; vy: number; vz: number; spin: number; age: number; lead: number; still: boolean }
function plot(last: Course | undefined, v: Pose, gap: number): Course {
  const at = { x: v.x, y: v.y, z: v.z, yaw: v.yaw, age: 0, lead: 0 }
  if (!last || gap < tick / 2 || gap > 1 || Math.hypot(v.x - last.x, v.z - last.z) > 60 * gap) return { ...at, vx: 0, vy: 0, vz: 0, spin: 0, still: true }
  const vx = (v.x - last.x) / gap,
    vy = (v.y - last.y) / gap,
    vz = (v.z - last.z) / gap,
    spin = turnOf(v.yaw - last.yaw) / gap
  return { ...at, vx, vy, vz, spin, still: !vx && !vy && !vz && !spin }
}
// Carries a vehicle on along its course, bent as it was turning, and eases out
// what the last snapshot said it was off by. Ten positions a second are drawn
// as one smooth drive.
function keepTo(v: Pose, c: Course, dt: number, k: number) {
  if (c.still && Math.hypot(v.x - c.x, v.y - c.y, v.z - c.z) < 0.01 && Math.abs(turnOf(v.yaw - c.yaw)) < 0.002) {
    Object.assign(v, { x: c.x, y: c.y, z: c.z, yaw: c.yaw })
    return
  }
  // When snapshots stop coming it goes no further than a quarter of a second.
  const on = Math.min(0.25, c.age + dt) - Math.min(0.25, c.age)
  c.age += dt
  const t = Math.min(0.25, c.age) + c.lead
  // How far round it has turned since halfway between the two snapshots.
  const along = (since: number) => {
    const a = c.spin * since,
      s = Math.sin(a),
      n = Math.cos(a)
    return { x: c.vx * n - c.vz * s, z: c.vx * s + c.vz * n }
  }
  const whole = along((t + snapEvery) / 2),
    now = along(t + snapEvery / 2)
  v.x += now.x * on
  v.y += c.vy * on
  v.z += now.z * on
  v.yaw += c.spin * on
  follow(v, { x: c.x + whole.x * t, y: c.y + c.vy * t, z: c.z + whole.z * t, yaw: c.yaw + c.spin * t }, k)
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
