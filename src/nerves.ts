import type { Object3D } from 'three'
import { blowAt, period } from './attacks'
import { mindOf } from './creatures/minds'
import { launcher } from './launchers'
import type { Player, Sfx, Simulation, Vehicle, Zombie } from './sim'
import { afloat } from './springsGround'

// What it is like to be in the survivor's body: how a blow throws the head,
// what fear and running do to the breath and the heart, the blood that dries on
// the gloves, the seat of a car, and the last three seconds. Every page works it
// out for its own player from what it is shown. It reads the run and changes
// nothing in it, so it is never saved or sent.

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const smooth = (v: number) => ((v = clamp(v)), v * v * (3 - 2 * v))
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const toward = (from: number, to: number, up: number, down: number) => from + clamp(to - from, -down, up)

/** A shake of the ground after so long: gone altogether once it moves less than a third of a dot, for the reason below. */
export const dyingAway = (shake: number, dt: number) => (shake < 0.005 ? 0 : shake * Math.exp(-dt * 7))

/** A damped spring that is pushed and comes home. */
export class Give {
  x = 0
  v = 0
  constructor(private rate: number, private damp: number) {}
  /** The push that carries it this far out at its furthest. */
  push(far: number) {
    const { damp: z } = this
    this.v += far * this.rate * Math.exp((z / Math.sqrt(1 - z * z)) * Math.acos(z))
  }
  step(dt: number, home = 0) {
    const n = Math.max(1, Math.ceil(dt * 120)),
      h = dt / n
    for (let i = 0; i < n; i++) {
      this.v += ((home - this.x) * this.rate * this.rate - 2 * this.damp * this.rate * this.v) * h
      this.x += this.v * h
    }
    // Home, and not for ever a hair off it: on Low and Medium the street is only
    // drawn anew while the view moves (src/background.ts). The rest of the way is
    // under half a dot of a 1080-line picture.
    if (Math.abs(this.x - home) < 4e-4 && Math.abs(this.v) < 6e-3) {
      this.x = home
      this.v = 0
    }
    return this.x
  }
  rest() {
    this.x = this.v = 0
  }
}

// How hard each of them knocks the head, against an ordinary walker's blow.
const force: Record<string, number> = { shambler: 1, runner: 0.9, crawler: 0.7, heavy: 2, gorger: 2.4, howler: 1.4, spire: 1.5, brood: 1.6, drowned: 1.4 }
const ordinary = new Set(['shambler', 'runner', 'crawler', 'heavy'])
const special = new Set(['gorger', 'howler', 'spire', 'drowned'])
// The view of a walker's blow, in radians and metres, and the most that a
// mauling and a single great blow may add up to.
const throwOf = { roll: 0.06, yaw: 0.034, pitch: 0.03, shift: 0.05 }
const most = { small: 0.08, great: 0.13 }
/** Seconds from the last blow to the black, and to the panel that follows it. */
export const dying = { fall: 0.55, lunge: 2.05, black: 2.55, over: 3.1, skip: 1 }

/** One set of claw marks on the screen: how far round from straight ahead (radians, right is positive). */
export type Mark = { bearing: number; power: number }
export type Ending = {
  t: number
  /** What did it: a kind of infected, a cause such as Fire, or '' if nobody saw. */
  name: string
  /** Whether one of them had hold of the player just before, and how many different ones struck at the end. */
  held: boolean
  many: number
  /** The one that comes on, if one is near, and its kind. */
  by: string
  kind: string
  /** Which way it stood and how far off, and which side the body falls to: 1 right, -1 left. */
  bearing: number
  far: number
  side: number
  /** Where the face of one of the great ones is above its feet, and the ground it stands on. */
  tall: number
  foot: number
  /** The ground it falls to, and the eye above that, falling. */
  level: number
  height: number
  vy: number
  lying: boolean
  seated: boolean
}

export class Nerves {
  /** How much of the camera's own movement the player has asked for: 1, or less. */
  motion = 1
  /** The street is kept while the view is still, on Low and Medium: there breath is heard and seen in the hands, and doesn't lift the eye by what is under a pixel. */
  kept = false
  /** How dark it is round the player, 0 to 1: at night, with the lamps out, the ends of the picture are black already. */
  dim = 0
  /** Added to the view, never to the aim: radians, and metres to the right, up and ahead. */
  readonly view = { pitch: 0, yaw: 0, roll: 0, right: 0, up: 0, ahead: 0, wide: 0 }
  /** What this frame's blow does to what is held. */
  blow?: { side: number; ahead: number; power: number }
  /** Claw marks to draw, taken by the interface. */
  marks: Mark[] = []
  /** Shake to add to the street's own, which the setting turns down as a whole. */
  jolt = 0
  /** 0 to 1: legs and lungs, dread, and how near death is. */
  effort = 0
  fear = 0
  weak = 0
  /** How hard the breath and the heart are heard and seen to go, and how much of the breath is only from running. */
  wind = 0
  lungs = 0
  pound = 0
  /** The chest, -1 empty to 1 full, and the heart: 1 at the beat, dying away. */
  chest = 0
  pulse = 0
  /** 1 while a danger is new, dying away as one gets used to one's own heart in it: for the sound alone. */
  alarm = 0
  private roused = -99
  private known = [false, false, false, false]
  /** Counted up as each breath in, breath out and heartbeat begins, for the sound. */
  breaths = { in: 0, out: 0, relief: 0 }
  beats = 0
  /** Ears ringing after a crash, 0 to 1. */
  ring = 0
  /** Blood on the gloves and sleeves, how wet it still is, and on each thing held. */
  soak = 0
  wet = 0
  readonly stains = new Map<string, number>()
  ending?: Ending
  /** The last one seen to land a blow, for the panel. */
  private last = { x: 0, z: 0, id: '', at: -9 }
  private cause = { name: '', at: -9 }
  // The last blast, or shoulder tube fired: `own` by this player.
  private bang = { x: 0, z: 0, own: false, at: -9 }
  // When one of the ordinary ones last had hold of them, and who has struck lately.
  private gripped = -9
  private bites = new Map<string, number>()
  private rode = { id: '', at: -9 }
  private up = false
  // The clock when this life began, and when last looked at.
  private born = 0
  private clock = 0
  private time = 0
  private struckAt = -9
  private great = 0
  private roll = new Give(23, 0.5)
  private yaw = new Give(22, 0.55)
  private pitch = new Give(22, 0.55)
  private right = new Give(18, 0.6)
  private ahead = new Give(18, 0.6)
  // The seat: slower, a body's weight on springs.
  private dive = new Give(9, 0.42)
  private lean = new Give(8, 0.5)
  private heave = new Give(19, 0.32)
  private was?: { id: string; speed: number; yaw: number }
  private pull = 0
  private swerve = 0
  // How much wider the view is at speed, before the setting.
  private rush = 0
  private bumpAt = -9
  private over: { t: number; side: number; k: number }[] = []
  private road = 0
  // The crowd one has got used to: it takes more of them to frighten again.
  private used = 0
  private stride = 0
  private startle = 0
  private airway = 0
  private inhaling = true
  private exhaled = false
  private heart = 0
  private dread = 0
  private run?: object
  private you = ''

  /** Another run, or somebody else's eyes. */
  reset() {
    for (const s of [this.roll, this.yaw, this.pitch, this.right, this.ahead, this.dive, this.lean, this.heave]) s.rest()
    Object.assign(this, { blow: undefined, marks: [], jolt: 0, effort: 0, fear: 0, weak: 0, wind: 0, lungs: 0, alarm: 0, roused: -99, known: [false, false, false, false], pound: 0, chest: 0, pulse: 0, ring: 0, soak: 0, wet: 0, ending: undefined, cause: { name: '', at: -9 }, rode: { id: '', at: -9 }, up: false, struckAt: -9, great: 0, was: undefined, pull: 0, swerve: 0, rush: 0, over: [], used: 0, stride: 0, startle: 0, dread: 0, since: 0, landed: false, bitten: false })
    this.last.at = this.gripped = this.bang.at = -9
    this.bites.clear()
    this.stains.clear()
  }

  /** Once a frame, before the camera is placed. `soaking`: rain falling on the player. */
  update(sim: Simulation, p: Player, events: Sfx[], dt: number, ride?: Vehicle, open = false, soaking = 0) {
    if (this.run !== sim.state || this.you !== p.id) {
      this.run = sim.state
      this.you = p.id
      this.reset()
      // A friend's run may have been going for hours before this player came.
      this.born = sim.puppet ? sim.state.tick : 0
      this.clock = sim.state.tick
    }
    this.time += dt
    // Set to the clock of whoever runs the game: that time was not lived here.
    if (Math.abs(sim.state.tick - this.clock) > 90) this.born += sim.state.tick - this.clock
    this.clock = sim.state.tick
    this.blow = undefined
    this.jolt = 0
    // Helped up, or let out of the last run's black: it was not the end.
    if (p.hp > 0 && this.ending) {
      this.reset()
      this.born = this.clock
    }
    if (p.vehicle || p.seat) this.rode = { id: p.vehicle || p.seat || '', at: this.time }
    for (const e of events) {
      if (e.type === 'blow' && e.name === 'hit' && Math.hypot(e.x - p.x, e.z - p.z) < 4) {
        this.last = { x: e.x, z: e.z, id: e.id, at: this.time }
        this.bites.set(e.id, this.time)
      } else if (e.type === 'blast' || (e.type === 'shot' && launcher(e.name))) {
        // What comes out of the back of a shoulder tube hurts as a blast does. Whoever fired it feels it at their back.
        this.bang = { x: e.x, z: e.z, own: e.type === 'shot' && e.id === p.id, at: this.time }
      } else if (e.type === 'hurt' && e.id === p.id) {
        this.struck(sim, p, e, events)
        this.roused = this.time
      }
    }
    if (p.held && !p.held.ledge && ordinary.has(sim.state.zombies.find((m) => m.id === p.held!.by)?.kind ?? '')) this.gripped = this.time
    if (p.hp > 0) this.up = true
    else if (this.up) {
      this.up = false
      // Nothing says a driver was hurt by the end of what they drove. Otherwise
      // what hurt last did it, unless that was long ago.
      const wreck = this.time - this.rode.at < 0.3 && sim.state.vehicles.find((v) => v.id === this.rode.id)?.hp === 0
      if (wreck || this.time - this.cause.at > 1.5) this.cause = { name: wreck ? 'Wreck' : '', at: this.time }
    }
    this.seat(events, dt, open ? undefined : ride)
    if (this.ending) this.fall(dt)
    else if (sim.lost(p.id)) this.die(sim, p)
    this.body(sim, p, dt)
    this.dirt(sim, p, events, dt, soaking)
    this.great = Math.max(0, this.great - dt * 1.6)
    this.ring = Math.max(0, this.ring - dt / 1.6)
    const k = this.motion,
      cap = most.small + (most.great - most.small) * clamp(this.great)
    // Many small blows together stagger the view; they never throw it about.
    const held = (v: number, far = cap) => far * Math.tanh(v / far)
    const v = this.view
    v.wide = k * this.rush
    const rough = this.road * 0.0055
    v.roll = k * (held(this.roll.step(dt)) + this.lean.x)
    v.yaw = k * held(this.yaw.step(dt), cap * 0.75)
    v.pitch = k * (held(this.pitch.step(dt), cap * 0.75) + clamp(this.dive.x, -0.1, 0.05))
    v.right = k * clamp(this.right.step(dt), -0.09, 0.09)
    v.ahead = k * clamp(this.ahead.step(dt), -0.09, 0.14)
    v.up = k * (this.heave.x + rough * (Math.sin(this.time * 41) * 0.6 + Math.sin(this.time * 67 + 1) * 0.4) + (this.kept ? 0 : 0.007 * this.chest * smooth(this.wind)))
  }

  /** Seconds this life has lasted. */
  get lived() {
    return Math.max(0, this.clock - this.born) / 60
  }

  // ---- A blow --------------------------------------------------------------------

  private struck(sim: Simulation, p: Player, e: Sfx, events: Sfx[]) {
    // A friend's page is not told what it was, only that it hurt.
    const near = (kind?: string) => {
      let best = kind ? 14 : 3.4,
        one: Zombie | undefined
      for (const m of sim.active ?? sim.state.zombies) {
        if (m.hp <= 0 || m.inside !== p.inside || Math.abs(m.y - p.y) > 6 || (kind && m.kind !== kind)) continue
        const d = Math.hypot(m.x - p.x, m.z - p.z)
        if (d >= best) continue
        best = d
        one = m
      }
      return one
    }
    // There the blow itself comes in the same batch, but after the pain.
    if (!e.name) {
      const mine = (b: Sfx) => {
        const d = Math.hypot(b.x - p.x, b.z - p.z)
        return b.type === 'blow' && b.name === 'hit' && d < 2.6 && !Object.values(sim.state.players).some((q) => q.id !== p.id && Math.hypot(b.x - q.x, b.z - q.z) < d)
      }
      const blows = events.filter(mine).slice(-3)
      if (blows.length) {
        for (const b of blows) this.clawed(sim, p, b)
        return
      }
    }
    const fresh = this.time - this.last.at < 0.3
    const by = ordinary.has(e.name) || (!e.name && fresh) ? this.last : e.name in force ? near(e.name) : e.name ? undefined : near()
    const m = by && 'kind' in by ? by : by ? sim.state.zombies.find((z) => z.id === by.id) : undefined
    const kind = m?.kind ?? e.name
    this.cause = { name: e.name || kind || '', at: this.time }
    if (m) this.last = { x: m.x, z: m.z, id: m.id, at: this.time }
    this.startle = 1
    // A friend's page hears that its own shot hurt a moment after it.
    const blast = e.name === 'Blast' && this.time - this.bang.at < 1 ? this.bang : undefined
    const from = by ?? blast
    if (!from) {
      // The ground, or a wall: the head goes down, and nobody did it.
      if (['Landing', 'Wall', 'Fall'].includes(e.name)) this.pitch.push(-0.06)
      return
    }
    const bearing = blast?.own ? Math.PI : wrap(Math.atan2(from.x - p.x, p.z - from.z) - p.yaw)
    // The creatures' great moves shake the street themselves.
    const power = blast ? 1.6 : (force[kind] ?? 1) * (ordinary.has(kind) ? 1 : 0.8)
    if (by) this.marks.push({ bearing, power })
    this.shove(bearing, power, p.aim)
  }

  // One of the blows a friend's page is told of.
  private clawed(sim: Simulation, p: Player, b: Sfx) {
    const kind = sim.state.zombies.find((z) => z.id === b.id)?.kind ?? '',
      bearing = wrap(Math.atan2(b.x - p.x, p.z - b.z) - p.yaw),
      power = force[kind] ?? 1
    this.last = { x: b.x, z: b.z, id: b.id, at: this.time }
    this.cause = { name: kind, at: this.time }
    this.startle = 1
    this.marks.push({ bearing, power })
    this.shove(bearing, power, p.aim)
  }

  /** Throws the head away from something that far round. */
  shove(bearing: number, power = 1, aiming = false) {
    const quick = this.time - this.struckAt < 0.25
    this.struckAt = this.time
    if (power >= 1.5) this.great = Math.max(this.great, clamp(power - 1))
    const k = power * (quick ? 0.35 : 1),
      steady = aiming ? 0.4 : 1
    const side = Math.sin(bearing),
      ahead = Math.cos(bearing)
    // Struck square on, it still goes over a little to one side.
    const tilt = side || 0.01
    this.roll.push(throwOf.roll * k * (tilt + 0.25 * Math.sign(tilt) * Math.abs(ahead)))
    this.yaw.push(throwOf.yaw * k * side * steady)
    this.pitch.push(throwOf.pitch * k * ahead * steady)
    this.right.push(-throwOf.shift * k * side)
    this.ahead.push(-throwOf.shift * k * ahead)
    this.blow = { side: -side, ahead: -ahead, power: k }
  }

  // ---- The seat of a vehicle -------------------------------------------------------

  private seat(events: Sfx[], dt: number, ride?: Vehicle) {
    if (!ride) {
      this.was = undefined
      this.over.length = 0
      this.pull = this.swerve = this.road = 0
      this.rush = Math.max(0, this.rush - dt * 20)
      this.dive.step(dt)
      this.lean.step(dt)
      this.heave.step(dt)
      return
    }
    const was = this.was?.id === ride.id ? this.was : { id: ride.id, speed: ride.speed, yaw: ride.yaw }
    // Aircraft tip and shake by themselves, and boats go with the water.
    const wheels = !ride.air,
      // One leans a bicycle into a turn; in a car one is thrown out of it.
      into = ride.name === 'Bike' || ride.name === 'E-scooter' ? -1 : 1,
      speed = Math.abs(ride.speed),
      top = 26
    if (dt > 0) {
      const lost = was.speed - ride.speed,
        soft = 1 - Math.exp(-dt / 0.07)
      this.pull += (clamp(-lost / dt, -30, 14) - this.pull) * soft
      this.swerve += (clamp((wrap(ride.yaw - was.yaw) / dt) * ride.speed, -16, 16) - this.swerve) * soft
      let crash = 0
      for (const e of events) {
        const d = Math.hypot(e.x - ride.x, e.z - ride.z)
        if (e.type === 'crash' && e.id === ride.id && e.name !== 'Shove') crash = Math.max(crash, e.gain ?? 0.7)
        // Somebody at the doors: the body rocks on its springs under their fists.
        else if (e.type === 'blow' && e.name === 'car' && d < 5) this.rock(e, ride)
        else if (e.type === 'hit' && e.name === 'ram' && d < 6 && wheels) this.bump(e, ride, speed)
      }
      // Someone else at the wheel, whose crash was theirs to tell.
      if (!crash && Math.abs(lost) > 4.5 && was.speed * ride.speed <= 0.3 * was.speed * was.speed) crash = clamp(Math.abs(lost) / 24)
      if (crash) this.crash(crash, Math.sign(was.speed) || 1)
    }
    this.was = { id: ride.id, speed: ride.speed, yaw: ride.yaw }
    // The wheels go over a moment after the nose has met it.
    for (const b of this.over)
      if ((b.t -= dt) <= 0) {
        this.heave.push(0.034 * b.k)
        this.lean.v += b.side * 0.13 * b.k
        this.jolt = Math.max(this.jolt, 0.1 * b.k)
      }
    this.over = this.over.filter((b) => b.t > 0)
    this.road = wheels ? clamp(speed / top) ** 2 : 0
    this.rush += ((wheels ? 6 * clamp(speed / top) ** 2 : 0) - this.rush) * (1 - Math.exp(-dt * 2.5))
    // Braking throws it forward, and a turn to the outside.
    this.dive.step(dt, wheels ? clamp(this.pull * 0.0022, -0.044, 0.026) : 0)
    this.lean.step(dt, wheels ? into * clamp(this.swerve * 0.0045, -0.052, 0.052) : 0)
    this.heave.step(dt)
  }
  private crash(gain: number, way: number) {
    this.dive.v -= way * 1.55 * gain
    this.lean.v += (Math.sin(this.time * 91) > 0 ? 1 : -1) * 0.62 * gain
    this.ahead.push(way * 0.13 * gain)
    this.heave.push(0.03 * gain)
    this.jolt = Math.max(this.jolt, 0.35 + 0.65 * gain)
    if (gain > 0.45) this.ring = Math.max(this.ring, gain)
  }
  // In a crowd they come several a second: each is small, and no two run together.
  private bump(at: Sfx, ride: Vehicle, speed: number) {
    if (this.time - this.bumpAt < 0.13) return
    this.bumpAt = this.time
    const side = clamp((at.x - ride.x) * Math.cos(ride.yaw) + (at.z - ride.z) * Math.sin(ride.yaw), -1, 1),
      k = clamp(0.45 + speed / 30, 0, 1.1)
    this.jolt = Math.max(this.jolt, 0.1 + 0.012 * speed)
    this.dive.v -= 0.26 * k
    if (this.over.length < 3 && speed > 2.5) this.over.push({ t: Math.min(0.3, 1.9 / speed), side, k })
  }
  private rock(at: Sfx, ride: Vehicle) {
    if (this.time - this.bumpAt < 0.1) return
    this.bumpAt = this.time
    const side = Math.sign((at.x - ride.x) * Math.cos(ride.yaw) + (at.z - ride.z) * Math.sin(ride.yaw)) || 1
    this.lean.v += side * 0.12
    this.heave.push(0.006)
    this.jolt = Math.max(this.jolt, 0.07)
  }

  // ---- Breath and heart ------------------------------------------------------------

  private body(sim: Simulation, p: Player, dt: number) {
    // Lungs: about nine seconds flat out before they are heard, and a little longer to settle.
    const running = !p.vehicle && !p.seat && !p.vy && Math.abs(p.speed) > 5.6 && p.hp > 0
    this.effort = clamp(this.effort + (running ? dt / 9 : -dt / 11))
    // A steady run finds its rhythm, and is hardly heard after half a minute.
    this.stride += (this.effort - this.stride) * (1 - Math.exp(-dt / 16))
    let close = 0,
      hunted = 0
    if (p.hp > 0)
      for (const m of sim.active ?? sim.state.zombies) {
        if (m.hp <= 0 || !m.alert || m.inside !== p.inside) continue
        const x = m.x - p.x,
          z = m.z - p.z
        if (Math.abs(x) > 40 || Math.abs(z) > 40 || Math.abs(m.y - p.y) > 14) continue
        const d = Math.hypot(x, z)
        if (d < 9) close += 1 - d / 12
        if (special.has(m.kind) && d < 40) hunted = Math.max(hunted, smooth((40 - d) / 26))
      }
    const crowd = clamp(close / 5)
    // What stays round one for half a minute stops being news.
    this.used += (crowd - this.used) * (1 - Math.exp(-dt / (crowd > this.used ? 24 : 9)))
    this.startle = Math.max(0, this.startle - dt / 4)
    const held = p.held && p.hp > 0 ? 1 : 0
    this.weak = toward(this.weak, p.hp > 0 ? smooth((48 - p.hp) / 36) : p.down ? 0.7 : 1, dt * 3, dt * 0.45)
    const news = clamp(crowd - 0.8 * this.used) * 0.8
    const now = Math.max(this.weak, held, hunted * 0.75, news, this.startle * 0.3)
    const was = this.fear
    this.fear = toward(this.fear, now, dt * 2.2, dt / 7)
    this.dread = Math.max(this.fear, this.dread - dt / 14)
    // Safe again: one long breath let go.
    if (this.dread > 0.6 && this.fear < 0.22 && was >= 0.22 && p.hp > 0) {
      this.breaths.relief++
      this.dread = 0
      this.airway = 0
      this.inhaling = true
    }
    // A blow, little health, a grip, lying there or a great fright is heard at
    // once. Then the street comes through again, and is what matters.
    const dangers = [this.weak > 0.3, held > 0, p.hp <= 0 && !!p.down, this.fear > (this.known[3] ? 0.25 : 0.5)]
    if (dangers.some((on, i) => on && !this.known[i])) this.roused = this.time
    this.known = dangers
    this.alarm = Math.exp(-Math.max(0, this.time - this.roused - 4) / 4)
    const end = this.ending
    this.lungs = end ? 0 : clamp(this.effort * 1.05 - 0.2 - 0.75 * this.stride)
    this.wind = end ? (end.t < dying.black ? 0.85 : 0) : clamp(Math.max(this.lungs, this.fear * 0.95 - 0.12, held))
    // The heart is kept for what may end it: little health, a grip, or one of the great ones.
    this.pound = end ? (end.t < dying.black ? 1 : 0) : clamp(Math.max(smooth((this.weak - 0.18) / 0.6), held * 0.9, smooth((hunted - 0.35) / 0.65) * 0.7))
    // Fifteen breaths a minute at rest, fifty when it is bad; the last few drag.
    const pace = end ? 0.62 : 0.25 + 0.62 * this.wind
    this.airway += dt * pace
    if (this.airway >= 1) {
      this.airway -= 1
      this.inhaling = true
    }
    const full = 0.4,
      out = this.airway > full
    if (this.inhaling && !out) this.breaths.in++
    this.inhaling = false
    if (out && !this.exhaled) this.breaths.out++
    this.exhaled = out
    this.chest = out ? Math.cos(((this.airway - full) / (1 - full)) * Math.PI) : -Math.cos((this.airway / full) * Math.PI)
    // Seventy to a hundred and thirty-five beats a minute, and slowing as it stops.
    const rate = (end ? Math.max(38, 120 - 34 * end.t) : 70 + 65 * Math.max(this.weak, this.fear * 0.8, held)) / 60
    this.heart += dt * rate
    this.pulse *= Math.exp(-dt * 5.5)
    if (this.heart >= 1) {
      this.heart %= 1
      this.pulse = 1
      if (this.pound > 0.05) this.beats++
    }
  }

  // ---- Blood -----------------------------------------------------------------------

  private dirt(sim: Simulation, p: Player, events: Sfx[], dt: number, soaking: number) {
    const name = p.gear?.[p.slot]?.name ?? ''
    const afoot = !p.vehicle && !p.seat && p.hp > 0
    const add = (k: number, held: number) => {
      this.soak = Math.min(1, this.soak + k)
      this.wet = 1
      this.stains.set(name, Math.min(1, (this.stains.get(name) ?? 0) + held))
    }
    if (afoot) {
      const swung = events.some((e) => e.type === 'hit' && e.name !== 'blast' && e.name !== 'ram' && e.name !== 'snap' && Math.hypot(e.x - p.x, e.z - p.z) < 2.6)
      for (const e of events) {
        const d = Math.hypot(e.x - p.x, e.z - p.z)
        // At arm's length it gets everywhere; past that, on the gun and not the hands.
        if (e.type === 'death' && d < 3.2) add(d < 2.4 ? 0.05 : 0.02, d < 2.4 ? 0.09 : 0.04)
        else if (e.type === 'hurt' && e.id === p.id && (e.name in force || !e.name)) add(0.04, 0.02)
      }
      if (swung) add(0.01, 0.05)
    }
    // It dries dark in under a minute and wears off in about five; water takes it in seconds.
    const under = afoot && !p.roof && !p.inside && ((p.y < -0.4 && !!sim.water(p.x, p.z)) || (p.y < 1.2 && afloat(p.x, p.z)))
    const off = under ? dt / 5 : dt / 300 + (dt / 60) * clamp(soaking)
    this.wet = under ? Math.min(this.wet, 0.6) : Math.max(0, this.wet - dt / 45)
    this.soak = Math.max(0, this.soak - off)
    for (const [k, v] of this.stains) {
      const left = v - (k === name ? off : 0)
      if (left > 0) this.stains.set(k, left)
      else this.stains.delete(k)
    }
  }

  /** Blood on the thing in hand. */
  stain(p: Player) {
    return this.stains.get(p.gear?.[p.slot]?.name ?? '') ?? 0
  }

  // ---- The end ---------------------------------------------------------------------

  private die(sim: Simulation, p: Player) {
    // Already on the ground, waiting for a friend who never came.
    const lying = p.down !== undefined,
      seated = !!(p.vehicle || p.seat)
    const near = (z: Zombie) => Math.abs(z.y - p.y) < 2.5 && Math.hypot(z.x - p.x, z.z - p.z) < 7
    let by: Zombie | undefined = this.time - this.last.at < 1.5 ? sim.state.zombies.find((z) => z.id === this.last.id && z.hp > 0 && near(z)) : undefined
    if (!by) {
      let best = 4.5
      for (const m of sim.active ?? sim.state.zombies) {
        const d = Math.hypot(m.x - p.x, m.z - p.z)
        if (m.hp <= 0 || m.inside !== p.inside || d >= best || !near(m)) continue
        best = d
        by = m
      }
    }
    const bearing = by ? wrap(Math.atan2(by.x - p.x, p.z - by.z) - p.yaw) : 0
    // Over, away from whatever it was.
    const side = by && Math.abs(Math.sin(bearing)) > 0.12 ? -Math.sign(Math.sin(bearing)) : 1
    // Shot out of the sky, or off a kerb: down to whatever is under it.
    const level = p.inside || p.roof ? p.y : Math.min(p.y, sim.support(p.x, p.z, p.y + 0.3).y)
    this.ending = { t: lying ? dying.fall : 0, name: this.cause.name || by?.kind || '', held: this.time - this.gripped < 3, many: [...this.bites.values()].filter((at) => this.time - at < 3).length, by: by?.id ?? '', kind: by?.kind ?? '', bearing, far: by ? Math.max(0.6, Math.hypot(by.x - p.x, by.z - p.z)) : 0, side, tall: by && !ordinary.has(by.kind) ? 0.86 * (mindOf(by)?.hull?.(by).height ?? 1.9) : 0, foot: by?.y ?? 0, level, height: (lying ? 0.54 : 1.62) + p.y - level, vy: 0, lying, seated }
    if (!lying) this.shove(by ? bearing : 0, 2)
    this.roused = this.time
  }
  private fall(dt: number) {
    const e = this.ending!
    if (e.by && !e.seated && e.t < dying.lunge + 0.25 && e.t + dt >= dying.lunge + 0.25) {
      this.bitten = true
      this.jolt = 0.7
    }
    e.t += dt
    if (!e.seated) {
      e.vy -= 10.5 * dt
      e.height += e.vy * dt
    }
    if (!e.seated && e.height < 0.3) {
      if (e.vy < -2) {
        this.jolt = 0.55
        this.landed = true
      }
      e.height = 0.3
      e.vy = e.vy < -1 ? -e.vy * 0.2 : 0
    }
  }
  /** The body has just met the ground, and the one over it has got there: each taken once, for its sound. */
  landed = false
  bitten = false
  /** Moves the eye by all of the above, `stoop` further down, and lays it on the ground at the end. */
  move(cam: Object3D, stoop: number, p: Player, paving: { height(x: number, z: number, ground: number): number }) {
    const v = this.view,
      yaw = -cam.rotation.y,
      e = this.ending
    if (e?.seated) {
      // At the wheel: the head goes down and over.
      const over = smooth(e.t / 0.9)
      cam.position.y -= 0.16 * over
      cam.rotation.x -= 0.3 * over
      cam.rotation.z -= 0.42 * e.side * over * (0.3 + 0.7 * this.motion)
    } else if (e) {
      const turn = smooth((e.t - 0.2) / 0.9),
        over = smooth(e.t / 0.6),
        kerb = p.inside || p.roof ? 0 : paving.height(p.x, p.z, e.level) - e.level
      cam.position.y = e.level + e.height + kerb * over
      // The face turns to what did it. With nothing there, it lies where it fell.
      // The last of it is up into its face as it comes down.
      const up = !e.by ? 0.16 : e.kind === 'crawler' ? 0.08 : e.tall ? Math.min(1.1, Math.atan2(e.foot + e.tall - e.level - e.height, comes(e))) : (e.kind === 'heavy' ? 0.74 : 0.6) + 0.24 * smooth((e.t - bends) / 0.8)
      cam.rotation.x += (up - cam.rotation.x) * turn
      cam.rotation.y -= e.bearing * turn
      cam.rotation.z += -e.side * (e.by ? 0.5 : 1) * over * (e.lying ? 0.4 : 1) * (0.3 + 0.7 * this.motion)
    }
    cam.position.x += Math.cos(yaw) * v.right + Math.sin(yaw) * v.ahead
    cam.position.z += Math.sin(yaw) * v.right - Math.cos(yaw) * v.ahead
    cam.position.y += v.up
    cam.rotation.x += v.pitch + stoop
    cam.rotation.y += v.yaw
    cam.rotation.z += v.roll
  }
  /** What was in the hands goes with the fall. */
  drop(hands: Object3D & { stowed: number }, dt: number) {
    const e = this.ending!
    hands.visible = !e.lying && hands.stowed < 0.5 && e.t < 0.45
    if (!hands.visible) return
    hands.position.y -= dt * 7 * e.t
    hands.position.x += dt * 0.35 * e.side
    hands.rotateX(-dt * 2.2)
    hands.rotateZ(-dt * 3 * e.side)
  }
  /** 0 to 1: how much of the picture has gone, and of the sound. */
  get dark() {
    const e = this.ending
    // It narrows as the light goes, then is cut off in the middle of it.
    return !e ? 0 : e.t >= dying.black ? 1 : 0.3 * smooth((e.t - 1) / 1.6) * (1 - this.dim)
  }
  get hush() {
    const e = this.ending
    return !e ? 0 : e.t >= dying.black ? 1 : 0.75 * smooth(e.t / 1.1)
  }
  // When it ended, by the clock on the wall: a slow machine is not kept waiting.
  private since = 0
  private holding = true
  /**
   * Asked once a frame when the run is over, with whether a button is down and
   * when the screen was last touched. True once the moment has passed, or has
   * been cut short by a new press after it could be seen.
   */
  passed(now: number, pressing: boolean, touched = 0) {
    if (!this.since) {
      this.since = now
      this.holding = true
    }
    // Longer than that already, if friends were being waited for meanwhile.
    const t = Math.max((now - this.since) / 1000, this.ending && this.ending.t > dying.over + 1 ? this.ending.t : 0),
      pressed = pressing && !this.holding
    this.holding = pressing
    if (t < dying.over && !(t > dying.skip && (pressed || touched > this.since + dying.skip * 1000))) return false
    this.since = 0
    return true
  }

  /**
   * Stands the one that did it over the player, and keeps every other body out
   * of the eye, for as long as it takes to draw them. Call what it returns
   * afterwards: the run itself never moved.
   */
  stage(sim: Simulation, p: Player) {
    const e = this.ending
    if (!e || e.seated) return
    const back: [Zombie, Partial<Zombie>][] = []
    const eyeX = p.x,
      eyeZ = p.z
    for (const m of sim.active ?? sim.state.zombies) {
      const killer = m.id === e.by,
        gone = m.inside !== p.inside
      // With nobody left alive in a room, those a shot has roused make for its
      // door. The one that did it stays for whoever looks up at it.
      if (gone && !killer) continue
      const x = m.x - eyeX,
        z = m.z - eyeZ,
        d = Math.hypot(x, z)
      const great = !ordinary.has(m.kind)
      // Everybody draws back, over the first moments of the fall.
      const far = m.hp <= 0 ? 0.95 : great ? close(m.kind) : 1.35,
        room = killer ? comes(e) : 0.8 + (far - 0.8) * smooth(e.t / 0.4)
      if (d >= room && !killer) continue
      const { x: wasX, z: wasZ, y, yaw, attack, meal, speed, inside, climb } = m
      back.push([m, { x: wasX, z: wasZ, y, yaw, attack, meal, speed, inside, climb, ...(m.pile && killer ? { pile: m.pile } : {}) }])
      let way = d > 0.05 ? Math.atan2(x, -z) : p.yaw + e.bearing
      if (killer) {
        // It comes round to the face from wherever it was, off a pile too.
        delete m.pile
        if (gone) Object.assign(m, { inside: p.inside, y: p.y, climb: 0 })
        way = p.yaw + e.bearing
        m.yaw = way + Math.PI
        m.x = eyeX + Math.sin(way) * room
        m.z = eyeZ - Math.cos(way) * room
        // The great ones move by their own rules, and only come nearer. One that
        // a friend has just shot falls where it has got to.
        // With nobody left to drag down, the Drowned would sink out of sight.
        if (m.kind === 'drowned' && m.hp > 0) m.y = e.foot
        if (great || m.hp <= 0) continue
        m.speed = e.t < 1.3 ? 0.9 : 0
        if (e.t > 0.4) m.attack = 0
        if (m.kind === 'crawler') {
          // Flat on the ground as well: an arm back, then hand and teeth together.
          const lands = blowAt(m),
            t = e.t - dying.lunge - 0.2 + lands
          if (t > 0) m.attack = period(m.kind) - Math.min(lands, t)
        } else if (e.t > bends) {
          // Bent over the body at its feet, then down on it.
          m.meal = 'you'
          m.attack = period(m.kind) - Math.min(down, e.t - bends)
        }
        continue
      } else if (m.hp > 0) {
        // Not between the face and the one that did it.
        const near = wrap(way - (p.yaw + e.bearing))
        if (Math.abs(near) < 0.8) way += (near < 0 ? -1 : 1) * (0.8 - Math.abs(near))
        m.attack = 0
      }
      m.x = eyeX + Math.sin(way) * room
      m.z = eyeZ - Math.cos(way) * room
    }
    return () => {
      for (const [m, was] of back) {
        Object.assign(m, was)
        if (was.meal === undefined) delete m.meal
      }
    }
  }
}
// It bends down over them, and stays there.
const bends = 1.5,
  down = 0.56
// As near as each comes: any nearer and there is only a chest to see.
const close = (kind: string) => (kind === 'gorger' ? 2.1 : kind === 'brood' ? 3 : 1.7)
/** How far off the one that did it is by now: from where it stood, a step back if that was in the face, then in. */
function comes(e: Ending) {
  const least = e.tall ? close(e.kind) : 1.2,
    from = e.far + Math.max(0, least - e.far) * smooth(e.t / 0.35)
  if (e.kind === 'brood') return from
  const to = e.tall ? least : e.kind === 'crawler' ? 1.35 : 1.5 - 0.42 * smooth((e.t - 0.4) / 1) - 0.2 * smooth((e.t - dying.lunge) / 0.35)
  return from + (to - from) * smooth((e.t - 0.3) / (e.tall ? 1.7 : 1.2))
}

/** This page's player. */
export const nerves = new Nerves()
