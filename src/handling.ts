import * as T from 'three'
import { launcher, stays } from './launchers'
import { feelOf } from './recoil'
import { along, beats, between, cast, hump, idle, kinds, racked, reload, still, stroke, strokes, type Work } from './reloads'
import { palm, thrust } from './shove'
import { browed, browTime, visor } from './brow'
import { Fall } from './fall'
import { sightOf } from './sights'
import { Swing, toss } from './strikes'
import { thrown, weapons, type Player, type Sfx } from './sim'
import { Give, type Nerves } from './nerves'

// The feel of holding things: everything between the simulation's facts (where
// the player looks, how fast they go, what fired, what is reloading) and the
// pose of the hands. It only reads the game and never changes it.

const clamp = T.MathUtils.clamp
const tau = Math.PI * 2
// A damped spring, stepped finely enough to stay calm through a slow frame.
export class Spring {
  x = 0
  v = 0
  constructor(public rate: number, public damp: number) {}
  step(target: number, dt: number) {
    const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n
    for (let i = 0; i < n; i++) {
      this.v += ((target - this.x) * this.rate * this.rate - 2 * this.damp * this.rate * this.v) * h
      this.x += this.v * h
    }
    return this.x
  }
  rest() {
    this.x = this.v = 0
  }
}

export const compacts = new Set(['Pistol', 'Revolver', 'Flare gun', 'Thermal imager'])
// How heavy a thing feels to turn and lift, 0 to 1.
const hefts: Record<string, number> = {
  Pistol: 0.12, Revolver: 0.22, 'Flare gun': 0.12, 'Nail gun': 0.45, Rifle: 0.45, Shotgun: 0.5, 'Scoped rifle': 0.7,
  'Lever-action': 0.45, 'Double-barrel': 0.5, Crossbow: 0.6, 'Compound bow': 0.3, Chainsaw: 1, 'Propane tank': 1,
  'Cinder block': 0.9, Molotov: 0.15, 'Pipe bomb': 0.15, Fireworks: 0.15, Sledgehammer: 1, 'Fire axe': 0.65,
  'Road sign': 0.6, Guitar: 0.45, 'Baseball bat': 0.35, Shovel: 0.5, 'Golf club': 0.25, Crowbar: 0.35, Machete: 0.15,
  'Rocket launcher': 0.75, Bazooka: 1,
  'Thermal imager': 0.42,
}
export const heftOf = (name: string) => hefts[name] ?? 0.4
export type Six = [number, number, number, number, number, number]
// At the hip: place, then pitch, yaw and roll.
export const hip = (name: string): Six => {
  if (name === 'Compound bow') return [0.145, -0.15, -0.6, 0.1, 0.3, 0.1]
  // Low on the right hip and rolled over, engine and top hand in the corner,
  // so the whole guide bar and what it cuts are in plain view.
  if (name === 'Chainsaw') return [0.28, -0.37, -0.28, 0.5, 0.66, -0.38]
  // Low, its lens to the ground and its screen turned up to whoever holds it.
  if (name === 'Thermal imager') return [0.15, -0.195, -0.42, -0.04, 0.16, -0.05]
  if (compacts.has(name)) return [0.1, -0.125, -0.4, 0.05, 0.1, 0.02]
  if (name === 'Nail gun') return [0.12, -0.13, -0.38, 0.05, 0.12, -0.02]
  if (name === 'Crossbow') return [0.13, -0.15, -0.36, 0.05, 0.09, -0.03]
  // On the right shoulder, beside the head, its mouth up in the corner.
  if (launcher(name)) return [0.24, -0.17, -0.22, 0.06, 0, 0.03]
  if (thrown(weapons[name])) return [0.207, -0.155, -0.433, -0.22, 0.192, -0.1]
  return [0.125, -0.145, -0.33, 0.045, 0.085, -0.035]
}
// Carried on the run: muzzle down and across for long guns, up for handguns.
export const run = (name: string): Six => {
  if (name === 'Compound bow') return [-0.02, -0.1, 0.06, -0.15, 0.25, 0.5]
  if (name === 'Thermal imager') return [-0.06, 0.02, 0.02, -0.12, 0.45, 0.15]
  if (compacts.has(name)) return [0.03, -0.045, 0.06, 0.42, 0.12, 0.05]
  if (thrown(weapons[name])) return [0, -0.05, 0.05, -0.1, 0.1, -0.1]
  // It stays on the shoulder, steadied by both hands.
  if (launcher(name)) return [0.015, -0.03, 0.03, 0.14, -0.05, 0.05]
  return [-0.025, -0.05, 0.07, -0.34, 0.68, 0.24]
}
export type Cue =
  | { type: 'foley'; name: string; volume: number; rate: number }
  | { type: 'case'; name: string; count: number; at: T.Vector3; out: T.Vector3 }
  | { type: 'puff'; at: T.Vector3 }

export class Handling {
  // The hands' group in the camera's space.
  readonly position = new T.Vector3()
  readonly quaternion = new T.Quaternion()
  // The same without its small moves, for whoever holds things another way (src/survivors.ts).
  readonly stay = { position: new T.Vector3(), quaternion: new T.Quaternion() }
  // Small moves of the head with the body: pitch, yaw, roll and a dip.
  readonly head = { pitch: 0, yaw: 0, roll: 0, dip: 0 }
  // Where the eye sits behind a scope, for the shadow at the picture's edge.
  readonly lens = { x: 0, y: 0 }
  // Somebody else's hands, seen from outside.
  constructor(readonly afar = false) {}
  work: Work = idle()
  name = ''
  // 0 at the hip, 1 with the eye on the sights.
  aim = 0
  // Seconds since the last shot, and how many it has fired in a row.
  since = 9
  shots = 0
  flash = 0
  // The item in the hand is there to be seen (a throw empties it).
  held = true
  rev = 0
  chain = 0
  locked = false
  // A bowstring: 0 at rest, 1 at full draw; a crossbow's runs 0 latched to
  // -1 let go. And whether there is anything on it.
  draw = 0
  nocked = true
  // The weapon let go and on its way to the ground: where, in the hands' own space.
  loose?: { position: T.Vector3; quaternion: T.Quaternion }
  // The same before the eye, with how fast it goes.
  private flung?: { name: string; at: T.Vector3; q: T.Quaternion; v: T.Vector3 }
  // For the one frame when something else has to go on with it from there.
  tossed?: { name: string; at: T.Vector3; turned: T.Quaternion; out: T.Vector3 }
  private casting = false
  // How far a reload has brought something before the eye that has to stay there
  // on a narrow screen too.
  centred = 0
  // The button of a thermal imager under the thumb, 0 to 1.
  press = 0
  private greys = false
  // How far the string is drawn past the cheek, clear of the eye.
  aside = 0
  private pull = new Spring(34, 0.16)
  cues: Cue[] = []
  swing?: Swing
  private time = 0
  private stride = 0
  private lastStep = 0
  // Jumped, or fallen farther than a curb is high, and not yet down.
  private aloft = false
  private pace = 0
  private running = false
  private raise = 0
  // 1 while it is carried as a sprinter does.
  sprint = 0
  private tube = 0
  private lying = 0
  private seen?: { x: number; z: number; yaw: number; pitch: number; vy: number }
  private reloading = 0
  private empty = false
  private rounds = 1
  private away = 0
  private turnX = new Spring(13, 0.62)
  private turnY = new Spring(13, 0.62)
  private side = new Spring(10, 0.7)
  private fore = new Spring(9, 0.75)
  private bump = new Spring(15, 0.42)
  private fall = new Fall()
  private back = new Spring(26, 0.52)
  private lift = new Spring(21, 0.46)
  private twist = new Spring(24, 0.4)
  private wag = new Spring(20, 0.5)
  private jerkX = new Spring(30, 0.3)
  // Seconds since a shove.
  private pushed = 9
  // The goggles as they were, seconds since they were turned, and how much of a hand is at them.
  private visored?: boolean
  private turned = 9
  private atBrow = 0
  private reach = new T.Vector3()
  private level = new T.Quaternion()
  // This player's own body, and a blow to it going through the arms.
  body?: Nerves
  private knocked = { x: new Give(15, 0.42), z: new Give(16, 0.5) }
  private euler = new T.Euler(0, 0, 0, 'YXZ')
  private q = new T.Quaternion()
  // A steady but uneven random, so a burst never repeats itself.
  private seed = 1
  private rnd() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
    return this.seed / 4294967296
  }
  private take(name: string) {
    this.name = name
    this.raise = 0
    this.since = this.turned = 9
    this.shots = 0
    this.aim = this.sprint = this.tube = this.lying = this.reloading = this.rev = 0
    this.away = 0
    this.held = true
    this.locked = false
    for (const s of [this.turnX, this.turnY, this.side, this.fore, this.back, this.lift, this.twist, this.wag, this.jerkX]) s.rest()
    const heft = heftOf(name)
    this.turnX.rate = this.turnY.rate = 15 - 6 * heft
    this.side.rate = 11 - 4 * heft
    const w = weapons[name]
    this.swing = w.kind === 'melee' && name !== 'Chainsaw' ? new Swing(name, w.delay, this.afar) : undefined
    this.foley('cloth', 0.35 + 0.25 * heft)
  }
  private foley(name: string, volume = 0.5, rate = 1) {
    this.cues.push({ type: 'foley', name, volume, rate })
  }
  // Drawn and ready; the draw runs this long.
  private get drawTime() {
    return 0.26 + 0.2 * heftOf(this.name)
  }
  update(p: Player, frame: number, events: Sfx[]) {
    const item = p.gear[p.slot], name = item.name, w = weapons[name]
    const dt = Math.min(0.06, Math.max(0, frame))
    this.cues = []
    this.tossed = undefined
    if (name !== this.name) this.take(name)
    this.time += dt
    const heft = heftOf(name), feel = feelOf(name), sight = sightOf(name)
    const gun = !this.swing && !thrown(w) && name !== 'Chainsaw'

    // ---- What the body is doing ----
    const x = p.x ?? 0, z = p.z ?? 0, vy = p.vy ?? 0
    const was = this.seen ?? { x, z, yaw: p.yaw, pitch: p.pitch ?? 0, vy }
    const inv = dt > 0 ? 1 / dt : 0
    const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
    const dyaw = clamp(wrap(p.yaw - was.yaw) * inv, -7, 7), dpitch = clamp(((p.pitch ?? 0) - was.pitch) * inv, -5, 5)
    const cy = Math.cos(p.yaw), sy = Math.sin(p.yaw)
    // Carried along by a craft: none of its way is the arms' own.
    const borne = !!p.vehicle || !!p.seat, own = borne ? 0 : 1
    const strafe = own * clamp(((x - was.x) * cy + (z - was.z) * sy) * inv, -9, 9)
    const ahead = own * clamp(((x - was.x) * sy - (z - was.z) * cy) * inv, -9, 9)
    const down = p.y === undefined || this.fall.land({ x, y: p.y, z }, dt, vy === 0)
    if (was.vy < -1.5 && vy === 0 && down) {
      // Landing: the knees give, then the arms.
      this.bump.v -= Math.min(1.5, -was.vy * 0.2) * (0.7 + 0.5 * heft)
      this.foley('land', Math.min(0.8, -was.vy * 0.12))
    } else if (was.vy <= 0 && vy > 2) this.bump.v -= 0.35
    this.seen = { x, z, yaw: p.yaw, pitch: p.pitch ?? 0, vy }

    // In the air there is no stride: a jumper's speed is the wind's, not legs'.
    const rig = p.rig?.phase, flying = rig === 'freefall' || rig === 'deploy' || rig === 'canopy'
    // Off a curb there is: the feet are down again before a stride is over.
    this.aloft = vy !== 0 && (this.aloft || vy > 0.5 || vy < -3)
    const pace = flying || this.aloft || borne ? 0 : Math.abs(p.speed)
    // Along a wall or over rough ground the speed jumps about from one step to
    // the next; the arms follow the run, not each step.
    this.pace += (pace - this.pace) * (1 - Math.exp(-dt * 14))
    const speed = pace && this.pace
    const stops = p.aim || p.reload > 0 || this.since < 0.4 || !!this.swing?.active
    this.running = speed > (this.running ? 4.9 : 5.6)
    const sprinting = this.running && !stops
    this.sprint += clamp((sprinting ? 1 : 0) - this.sprint, -dt * 6.5, dt * (4.2 - 1.6 * heft))
    this.stride += dt * speed * (sprinting ? 1.62 : 2.06)
    const step = Math.floor(this.stride / Math.PI)
    if (step !== this.lastStep) {
      this.lastStep = step
      if (speed > 5.6) this.foley('cloth', 0.12 + 0.1 * heft, 1.15)
    }

    // ---- Firing ----
    this.since += dt
    const fired = events.filter((e) => e.type === 'shot' && e.id === p.id && e.name === name).length > 0
    this.flash = 0
    if (this.since > 0.35) this.shots = 0
    if (fired) this.fire(p, name, item.ammo === 0)
    if (this.swing) {
      if (events.some((e) => e.type === 'hit' && e.name !== 'blast' && e.name !== 'ram' && Math.hypot(e.x - x, e.z - z) < w.range + 1.2) && this.swing.past > -0.06 && this.swing.past < 0.12) {
        this.swing.connect()
        this.bump.v += 0.12 + 0.25 * heft
        this.twist.v += (this.rnd() - 0.5) * 2
        this.jolt += 0.12 + 0.2 * heft
      }
    } else if (name === 'Chainsaw') this.saw(p, dt, events, w.range)
    this.jolt *= Math.exp(-dt * 11)
    // A tube with nothing more to fire leaves the hands before the next weapon
    // comes up. With nothing else to hold, it is taken up again.
    const spent = !!w.single && item.ammo === 0 && !item.reserve && this.since < w.delay + 0.4
    if (this.casting && !spent) this.raise = 0
    this.casting = spent

    // ---- Reloading and working the action ----
    const kind = gun ? kinds[name] : undefined
    const busy = p.reload > 0 && !!kind
    let work = idle()
    if (busy && kind) {
      const u = clamp(1 - p.reload / w.reload, 0, 1)
      if (!this.reloading || u < this.reloading - 0.5) {
        if (!this.reloading || !w.feed) {
          this.empty = item.ammo === 0
          this.rounds = Math.min(w.mag - (item.ammo || 0), item.reserve ?? w.mag) || 1
          this.foley('cloth', 0.4)
        }
        this.reloading = 1e-4
      }
      for (const [at, up, tilt, roll] of beats[kind]({ empty: this.empty && racked(name) }))
        if (at > this.reloading && at <= u) {
          this.bump.v += up
          this.lift.v += tilt
          this.twist.v += roll * 1.6
        }
      this.eject(kind, this.reloading, u, name)
      this.reloading = Math.max(u, 1e-4)
      work = reload(kind, {
        u, time: w.reload, empty: this.empty && racked(name), rounds: this.rounds, well: this.well, long: !compacts.has(name) && name !== 'Nail gun', has: this.has,
      })
      if (u > 0.82) this.locked = false
      else if (this.empty && name === 'Pistol') this.locked = true
    } else {
      if (this.reloading) this.locked = false
      this.reloading = 0
      const s = strokes[name]
      if (s && this.since > s.from && this.since < s.to) {
        const v = (this.since - s.from) / (s.to - s.from)
        work = stroke(s.kind, v, this.handle)
        const old = (this.since - dt - s.from) / (s.to - s.from)
        if (old < 0.45 && v >= 0.45) {
          this.cues.push({ type: 'case', name, count: 1, at: this.port.clone(), out: new T.Vector3(1.5 + this.rnd(), 1.6 + this.rnd() * 0.6, 0.5) })
          this.back.v += 0.25
          this.lift.v += 0.5
        }
        if (old < 0.9 && v >= 0.9) this.back.v -= 0.3
      }
      if (gun && item.ammo === 0 && name === 'Pistol') this.locked = true
      else if (item.ammo) this.locked = false
      if (spent) work = cast(this.since)
      else if (launcher(name) && item.ammo === 0) work.parts.set('load', { ...still(), hide: true })
    }
    // A tube topped up round by round stays at the loading gate between them.
    // It comes level again quicker, for a shot that cuts the loading short.
    // It rolls over as the eye leaves the sights, not in one jerk.
    this.lying = clamp(this.lying + (busy && w.feed ? dt / 0.27 : -dt / 0.2), 0, 1)
    this.tube = this.lying * this.lying * (3 - 2 * this.lying)
    if (w.feed) {
      const g = busy ? work.gun : (reload('gate', { u: 0, time: 1, empty: false, rounds: 1, well: this.well, long: true, has: this.has }).gun)
      if (busy || this.tube > 0.01) for (const k of ['x', 'y', 'z', 'rx', 'ry', 'rz'] as const) work.gun[k] = g[k] * this.tube
      work.rightFree *= Math.min(1, this.lying * 1.8)
    }
    this.work = work
    this.centred = busy && kind === 'rear' ? 0.7 * between(-work.gun.ry, 0.3, 1.1) : 0
    this.string(name, busy, item.ammo, dt)

    // The thumb turns its greys round, and the whole of it nods.
    this.press = Math.max(0, this.press - dt / 0.16)
    const black = !!p.lens?.black
    if (black !== this.greys && name === 'Thermal imager') {
      this.press = 1
      this.lift.v -= 0.35
      this.bump.v -= 0.12
    }
    this.greys = black

    // ---- Up to the eye ----
    const wants = p.aim && !busy && !(spent && this.since > stays) && (gun || name === 'Chainsaw')
    this.aim = clamp(this.aim + (wants ? dt : -dt * 1.15) / sight.time, 0, 1)
    const a = this.aim * this.aim * (3 - 2 * this.aim), free = 1 - a

    // ---- Layers, from the slowest to the quickest ----
    this.raise = Math.min(1, this.raise + dt / this.drawTime)
    const r = this.raise, up = 1 - (1 - r) ** 3
    const low = 1 - up, settle = Math.sin(Math.min(1, r * 1.12) * Math.PI) * 0.03 * r
    const h = hip(name), sprint = run(name), s = this.sprint * this.sprint * (3 - 2 * this.sprint)
    const eye = this.sighted(name)
    const pos = this.position, e = this.euler
    pos.set(h[0] * free + eye.x * a, h[1] * free + eye.y * a, h[2] * free + eye.z * a)
    // The path to the eye swings under it rather than straight across.
    const arc = Math.sin(this.aim * Math.PI)
    pos.y -= arc * 0.016
    e.set(h[3] * free + eye.rx * a + arc * 0.03, h[4] * free + eye.ry * a, h[5] * free - arc * (0.05 + 0.05 * heft))
    this.stay.position.set(pos.x + s * sprint[0], pos.y + s * sprint[1], pos.z + s * sprint[2])
    this.stay.quaternion.setFromEuler(this.euler.set(e.x + s * sprint[3], e.y + s * sprint[4], e.z + s * sprint[5]))
    e.set(h[3] * free + eye.rx * a + arc * 0.03, h[4] * free + eye.ry * a, h[5] * free - arc * (0.05 + 0.05 * heft))
    // Running: across the body, swinging with each stride.
    const leg = this.stride, beat = Math.sin(leg), two = Math.cos(leg * 2)
    pos.x += s * (sprint[0] + 0.03 * beat)
    pos.y += s * (sprint[1] + 0.016 * two)
    pos.z += s * (sprint[2] + 0.014 * beat)
    e.x += s * (sprint[3] + 0.05 * two)
    e.y += s * (sprint[4] + 0.09 * beat)
    e.z += s * (sprint[5] + 0.07 * beat)
    // Walking: a flat figure of eight, all but still on the sights.
    const gait = Math.min(1, speed / 4.6) * (1 - s) * (1 - 0.88 * a)
    pos.x += gait * 0.0085 * beat
    pos.y += gait * 0.0065 * -Math.abs(Math.cos(leg)) + gait * 0.003
    pos.z += gait * 0.004 * two
    e.x += gait * 0.007 * two
    e.y += gait * 0.008 * beat
    e.z += gait * 0.014 * Math.sin(leg - 0.6)
    // Breath and a hand that is never quite still; steadier the longer it aims.
    const t = this.time, tense = (0.35 + 0.65 * free) * sight.sway * (1 + gait)
    const breath = Math.sin(t * 1.35) + 0.35 * Math.sin(t * 0.61 + 1)
    pos.y += 0.0016 * breath * tense
    e.x += (0.0028 * breath + 0.0014 * Math.sin(t * 3.1 + 2)) * tense * (0.3 + 0.7 * free)
    e.y += (0.0024 * Math.sin(t * 0.83) + 0.0013 * Math.sin(t * 2.3)) * tense * (0.3 + 0.7 * free)
    e.z += 0.004 * Math.sin(t * 0.73 + 1) * tense
    if (rig === 'canopy') {
      // Hanging in the harness: a slow pendulum, leaning into the turns.
      pos.x += Math.sin(t * 0.9) * 0.006
      e.z += Math.sin(t * 0.6) * 0.01 + (p.rig!.bank ?? 0) * 0.06
    } else if (flying) {
      // Freefall: a light, quick buffet from the wind.
      pos.x += Math.sin(t * 17) * 0.0025 + Math.sin(t * 29) * 0.0015
      pos.y += Math.cos(t * 23) * 0.002
    }
    // Weight: the hands trail a turn and lean out of a sidestep.
    const lag = (0.55 + 0.75 * heft) * (1 - 0.72 * a)
    const ty = this.turnY.step(dyaw, dt), tx = this.turnX.step(dpitch, dt)
    pos.x -= ty * 0.0075 * lag
    pos.y -= tx * 0.0065 * lag
    e.y += ty * 0.021 * lag
    e.x -= tx * 0.019 * lag
    e.z += ty * 0.013 * lag
    const lean = this.side.step(strafe, dt), press = this.fore.step(ahead, dt)
    pos.x -= lean * 0.0021 * (1 - 0.8 * a)
    e.z -= lean * 0.0105 * (1 - 0.7 * a)
    pos.z += press * 0.0016 * (1 - 0.8 * a)
    const drop = this.bump.step(0, dt)
    pos.y += drop * 0.13 + clamp(vy, -9, 5) * -0.0021 * (1 - 0.6 * a)
    e.x += drop * 0.55 + clamp(vy, -9, 5) * 0.006 * (1 - 0.7 * a)
    // Recoil: back into the shoulder, up off the wrist, and a twist.
    const kz = this.back.step(0, dt), kx = this.lift.step(0, dt), kr = this.twist.step(0, dt), ky = this.wag.step(0, dt)
    pos.z += kz
    pos.y += kx * (compacts.has(name) ? 0.16 : 0.07) * (1 - 0.7 * a)
    e.x += kx
    e.y += ky
    e.z += kr
    if (this.body) this.shaken(this.body, dt, pos, e, a, heft)
    // Reload and action.
    const g = work.gun
    pos.x += g.x
    pos.y += g.y
    pos.z += g.z
    e.x += g.rx
    e.y += g.ry
    e.z += g.rz
    // Drawn up from the side, settling just past the rest.
    pos.x += 0.05 * low
    pos.y -= 0.26 * low - settle * 0.3
    pos.z += 0.07 * low
    e.x -= 0.75 * low - settle
    e.y -= 0.25 * low
    e.z -= 0.35 * low

    if (name === 'Chainsaw') {
      // The engine shakes the whole saw; it digs in when it bites.
      const amp = 0.0011 + 0.0017 * this.rev, hz = 9 + 17 * this.rev
      pos.x += Math.sin(t * hz * tau) * amp * 0.7
      pos.y += Math.sin(t * hz * tau * 1.37 + 1) * amp
      e.z += Math.sin(t * hz * tau * 0.71) * amp * 3
      pos.z -= 0.055 * this.rev
      pos.x -= 0.05 * this.rev
      e.x -= 0.06 * this.rev
      e.x += this.jerkX.step(0, dt)
    }
    this.quaternion.setFromEuler(e)
    this.held = true
    if (this.swing) {
      // The swing sets the pose; the layers above ride on it.
      const now = this.swing.update(dt), home = this.swing.rest
      const sway = this.q.copy(this.quaternion)
      e.set(h[3], h[4], h[5])
      sway.multiply(this.quaternion.setFromEuler(e).invert())
      pos.x += now.pos.x - h[0]
      pos.y += now.pos.y - h[1]
      pos.z += now.pos.z - h[2]
      this.quaternion.copy(sway).multiply(now.quat)
      // Aim holds a melee weapon up on guard.
      const guard = p.aim && !this.swing.active ? 1 : 0
      this.away += (guard - this.away) * Math.min(1, dt * 10)
      pos.x -= 0.05 * this.away
      pos.y += 0.05 * this.away
      void home
    } else if (thrown(w)) {
      const c = feel.contact || 0.18
      const o = toss(this.since, c, w.delay, name === 'Propane tank' || name === 'Cinder block', item.ammo > 0)
      if (this.since < w.delay + 0.1) {
        pos.x += o.x
        pos.y += o.y
        pos.z += o.z
        e.x += o.rx
        e.y += o.ry
        e.z += o.rz
        this.quaternion.setFromEuler(e)
        this.held = o.held
      }
      if (fired) this.foley('cloth', 0.5)
    }

    if (this.flung || work.gone !== undefined) this.fly(name, work.gone !== undefined, dt)

    // ---- A shove, over whatever the hands were doing ----
    this.pushed += dt
    const shoved = events.find((e) => e.type === 'shove' && e.id === p.id)
    if (shoved) {
      this.pushed = 0
      this.foley('cloth', 0.6)
      if (shoved.name !== 'miss') this.jolt += shoved.name === 'heavy' ? 0.28 : 0.16
    }
    const out = thrust(this.pushed, this.swing ? 'tool' : gun && !compacts.has(name) ? 'long' : 'small')
    if (out) {
      pos.x += out.x
      pos.y += out.y
      pos.z += out.z
      this.quaternion.premultiply(this.q.setFromEuler(this.euler.set(out.rx, out.ry, out.rz)))
      // With a handgun it is the free hand that goes out, from the eye's
      // left whichever way the gun is turned.
      if (out.free) {
        const w = this.work, back = this.q.copy(this.quaternion).invert()
        const at = this.reach.set(palm.x, palm.y, palm.z).sub(pos).applyQuaternion(back)
        const e = this.euler.setFromQuaternion(back.multiply(this.level.setFromEuler(this.euler.set(palm.rx, palm.ry, palm.rz))))
        w.left = { x: at.x, y: at.y, z: at.z, rx: e.x, ry: e.y, rz: e.z }
        w.fist = 'mag'
        w.leftFree = Math.max(w.leftFree, out.free)
      }
    }
    this.reachUp(p.goggles === 'down', dt, gun, busy || fired || !!out)

    // ---- The head ----
    const swing = this.swing?.active ? clamp(1 - Math.abs(this.swing.past) * 7, 0, 1) : 0
    this.lens.x = clamp(ty * 0.09 + ky * 9 + 0.05 * Math.sin(t * 0.83) * tense + gait * 0.35 * beat, -1, 1)
    this.lens.y = clamp(-tx * 0.09 - kx * 7 + 0.06 * breath * tense + gait * 0.25 * two + drop * 2, -1, 1)
    this.head.dip = drop * 0.16
    this.head.pitch = drop * 0.03 + kx * 0.02 - swing * 0.008 * (0.4 + heft)
    this.head.yaw = 0
    this.head.roll = -lean * 0.0011 + kr * 0.03 + ty * 0.0012 + s * 0.004 * beat
  }
  /** The free hand to the goggles as they are turned (src/brow.ts): one's own only, and never in the way of anything. */
  private reachUp(down: boolean, dt: number, gun: boolean, wanted: boolean) {
    const w = this.work
    this.turned += dt
    if (this.visored !== undefined && down !== this.visored && !this.afar && gun && !(this.body && this.body.motion < 1)) this.turned = 0
    this.visored = down
    if (wanted || w.leftFree) this.turned = 9
    const k = (this.atBrow = Math.max(browed(this.turned), this.atBrow - dt / browTime.drop))
    if (!k) return
    const back = this.q.copy(this.quaternion).invert(), at = this.reach.set(visor.x, visor.y, visor.z).sub(this.position).applyQuaternion(back)
    const e = this.euler.setFromQuaternion(back.multiply(this.level.setFromEuler(this.euler.set(visor.rx, visor.ry, visor.rz))))
    // Between here and wherever a reload already has it.
    const free = 1 - (1 - w.leftFree) * (1 - k), part = k / free
    const mid = (a: number, b: number) => a + (b - a) * part
    w.left = { x: mid(w.left.x, at.x), y: mid(w.left.y, at.y), z: mid(w.left.z, at.z), rx: mid(w.left.rx, e.x), ry: mid(w.left.ry, e.y), rz: mid(w.left.rz, e.z) }
    if (part > 0.5) w.fist = 'mag'
    w.leftFree = free
  }
  // Something let go turns over once on its way down, and is somebody else's to
  // draw when the hands have the next thing (or the same again) in them.
  private fly(name: string, going: boolean, dt: number) {
    const f = (this.flung ??= { name, at: this.position.clone(), q: this.quaternion.clone(), v: new T.Vector3(-1.75, 0.1, -0.9) })
    f.v.y -= 9.8 * dt
    f.at.addScaledVector(f.v, dt)
    f.q.premultiply(this.q.setFromAxisAngle(this.reach.set(0.35, 0.9, 0.25).normalize(), dt * 2.6))
    const back = this.quaternion.clone().invert(), position = f.at.clone().sub(this.position).applyQuaternion(back)
    const quaternion = back.clone().multiply(f.q)
    this.loose = going ? { position, quaternion } : undefined
    if (going) return
    this.tossed = { name: f.name, at: position, turned: quaternion, out: f.v.clone().applyQuaternion(back) }
    this.flung = undefined
  }
  // Knocked aside by a blow, heaving with hard breath, and never still when
  // close to death. On the sights it is all much less.
  private shaken(body: Nerves, dt: number, pos: T.Vector3, e: T.Euler, a: number, heft: number) {
    const { x, z } = this.knocked, { blow } = body, t = this.time
    if (blow) {
      const k = Math.min(2, blow.power) * (1 - 0.35 * heft) * (1 - 0.6 * a)
      x.push(0.05 * k * blow.side)
      z.push(-0.045 * k * blow.ahead)
    }
    const kx = x.step(dt), kz = z.step(dt)
    pos.x += kx
    pos.y -= Math.abs(kx) * 0.45
    pos.z += kz
    e.y -= kx * 3.4
    e.z -= kx * 4.2
    e.x += kz * 2.2
    const free = 1 - 0.75 * a, air = body.wind * free
    pos.y += 0.0075 * body.chest * air
    e.x += 0.013 * body.chest * air
    e.z -= 0.006 * body.chest * air
    const shiver = Math.max(body.weak, 0.7 * body.fear) * (1 - 0.8 * a) * 0.0036
    e.x += shiver * (Math.sin(t * 57) + 0.6 * Math.sin(t * 83 + 1))
    e.y += shiver * (Math.sin(t * 49 + 2) + 0.6 * Math.sin(t * 71))
  }
  // Extra shake asked for by a blow landing, 0 to about .4.
  jolt = 0
  // Set by the model in hand: where things are on it.
  nock?: { x: number; y: number; z: number }
  travel = 0.2
  well = { x: 0, y: -0.05, z: -0.15, slant: 0.18 }
  handle = { x: 0.045, y: 0.025, z: 0.01 }
  port = new T.Vector3(0.03, 0.03, -0.06)
  muzzle = new T.Vector3(0, 0.025, -0.25)
  has: (part: string) => boolean = () => false
  line?: { x: number; y: number; z: number; pitch: number }

  // The pose that puts the eye behind the sights, looking along them.
  private sighted(name: string) {
    const s = sightOf(name)
    if (name === 'Chainsaw') return { x: 0.23, y: -0.35, z: -0.34, rx: 0.52, ry: 0.6 }
    const m = this.line
    const [ry, rz, fy, fz] = s.line ?? [0.05, 0, 0.05, -0.3]
    const pitch = m ? m.pitch : -Math.atan2(fy - ry, rz - fz)
    const c = Math.cos(pitch), n = Math.sin(pitch)
    const y = m ? m.y + (m.z - s.eye) * -Math.tan(pitch) : ry + (rz - s.eye) * -Math.tan(pitch)
    if (s.across) {
      // Past the riser and the string to the pins.
      const [aside, ahead] = s.across, turn = Math.atan2(-aside, ahead + s.eye)
      return { x: -(aside * Math.cos(turn) + s.eye * Math.sin(turn)), y: -y, z: aside * Math.sin(turn) - s.eye * Math.cos(turn), rx: 0, ry: turn }
    }
    return { x: -(m?.x ?? s.x ?? 0), y: -(y * c - s.eye * n), z: -(y * n + s.eye * c), rx: pitch, ry: 0 }
  }
  private fire(p: Player, name: string, last: boolean) {
    const w = weapons[name], feel = feelOf(name), heft = heftOf(name)
    this.since = 0
    this.shots++
    if (this.swing) {
      this.swing.begin()
      return
    }
    if (thrown(w) || name === 'Chainsaw') return
    if (launcher(name)) {
      // Nothing comes back into the shoulder. The air strikes, and the tube
      // leaps forward and up as the weight leaves it.
      const loose = 1 - 0.4 * this.aim
      this.back.v -= 0.95 * loose
      this.lift.v += 1.05 * loose
      this.twist.v += (0.6 + 0.5 * this.rnd()) * loose
      this.bump.v += 0.55
      this.jolt += 1.2
      this.flash = 1
      return
    }
    // How hard it comes back, from what it does to the view.
    const punch = clamp(feel.climb / 0.045, 0.12, 1.6), hold = 1 - 0.45 * this.aim
    const slow = 1 - 0.25 * heft
    this.back.v += (0.75 + 1.25 * punch) * hold
    this.lift.v += (0.8 + 2.3 * punch) * hold * slow * (0.85 + 0.3 * this.rnd())
    this.twist.v += (this.rnd() * 2 - 0.8) * 1.9 * punch * hold
    this.wag.v += (this.rnd() * 2 - 1.15) * 0.75 * punch * hold
    if (['spread', 'shot', 'scope'].includes(w.kind) || name === 'Flare gun') this.flash = 1
    this.locked = last && name === 'Pistol'
    if (name === 'Pistol' || name === 'Rifle')
      this.cues.push({
        type: 'case', name, count: 1, at: this.port.clone(),
        out: new T.Vector3(1.7 + this.rnd() * 0.9, 1.5 + this.rnd() * 0.9, 0.35 + this.rnd() * 0.6),
      })
  }
  // Spent brass leaves a revolver and a break-action when they open.
  private eject(kind: string, from: number, to: number, name: string) {
    const at = kind === 'cylinder' ? 0.26 : kind === 'break' || kind === 'single' ? 0.16 : -1
    if (from < at && to >= at)
      this.cues.push({
        type: 'case', name, count: kind === 'cylinder' ? 6 : kind === 'break' ? 2 : 1, at: this.port.clone(),
        out: kind === 'cylinder' ? new T.Vector3(-0.3, -0.5, 0.35) : new T.Vector3(0.15, 1.1, 1.5),
      })
  }
  // Drawn as the bow comes up; let go, it hums. A crossbow's stays forward
  // until the reload hauls it back.
  private string(name: string, busy: boolean, ammo: number, dt: number) {
    this.nocked = busy || ammo > 0
    if (name === 'Crossbow') this.draw = busy ? (this.work.parts.get('string')?.z ?? 0) : ammo ? 0 : -1
    if (!this.nock) return
    const w = this.work
    const want = busy || !ammo ? 0 : 0.22 + 0.78 * this.aim
    if (this.since < 0.05) {
      this.pull.x = 0
      this.pull.v = -9
      this.draw = 0
    } else if (want) {
      this.draw += (want - this.draw) * Math.min(1, dt * 9)
      this.pull.rest()
    } else {
      this.draw *= Math.exp(-dt * 30)
      this.pull.step(0, dt)
    }
    this.draw += this.pull.x * 0.12
    if (busy) return
    // Two fingers under the nock, the arm back along the arrow. At full draw
    // the hand is anchored below the jaw, out of sight.
    const anchor = Math.max(0, this.aim - 0.35) / 0.65, low = anchor * anchor * (3 - 2 * anchor)
    this.aside = 0.03 * this.draw * this.aim
    w.left = { x: this.nock.x - 0.01 + this.aside + 0.05 * low, y: this.nock.y + 0.055 - 0.2 * low, z: this.nock.z + this.draw * this.travel + 0.012, rx: 0.15, ry: 0, rz: -0.12 }
    w.fist = 'mag'
    w.leftFree = 1
  }
  private saw(p: Player, dt: number, events: Sfx[], range: number) {
    const on = this.since < 0.14
    this.rev += clamp((on ? 1 : 0) - this.rev, -dt * 2.2, dt * 7)
    // A saw's chain stands still until the clutch takes up.
    this.chain = (this.chain + dt * 5.3 * Math.max(0, this.rev - 0.25)) % 60
    if (on && events.some((e) => e.type === 'hit' && Math.hypot(e.x - (p.x ?? 0), e.z - (p.z ?? 0)) < range + 1)) {
      this.jerkX.v += (this.rnd() - 0.65) * 3
      this.back.v -= 0.4 * this.rnd()
      this.twist.v += (this.rnd() - 0.5) * 3
      this.jolt = Math.max(this.jolt, 0.09)
    }
    if (this.rnd() < dt * (3 + 14 * this.rev)) this.cues.push({ type: 'puff', at: new T.Vector3(0.09, 0.03, -0.12) })
  }
}
// Kept with the other curves so tests and tools can sample a reload.
export { along, hump }
