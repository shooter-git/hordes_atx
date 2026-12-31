import { cues } from './creatures/cues'
import * as T from 'three'
import { arms, gunAim, hullGap, mountedGun, weapons, type Fire, type Player, type Simulation, type Sfx, type Zombie } from './sim'
import { rocket } from './balloonKits'
import { dist } from './city'
import { barGlow } from './fleetModel'
import type { Downtown } from './downtown'
import type { Hands } from './hands'
import { headOf } from './headZone'
import { flareGun, fromHand, type Leaves } from './flight'
import { caseCaps, chip, chipCaps, Litter, spent } from './litter'
import { bleed, stain } from './bleed'
import { backBlast, launcher } from './launchers'
import { lampOn } from './darkness'
import { fire, glow, look, noise, Puffs, turn, type Puff } from './puffs'
import { mark, pools, Scars } from './scars'
import { Openings, type Pane } from './panes'
import { SpentTubes, tubes } from './spentTubes'
import { twin } from './shaders'
import { groundSurface, namedSurface, struck, wallSurface, type Surface } from './surfaces'
import { waterAt } from './waterside'
import { dyingAway } from './nerves'

// What fighting does to the air, the street and the light. Everything here is
// drawn from three pools with hard caps (see puffs.ts, scars.ts, litter.ts):
// at most five draw calls, whatever is going on.

// A tracer reads as a streak of light about this long, the distance a round
// covers in the eye's persistence. It is never drawn thinner than about
// three pixels, or it vanishes against the sky a few metres out.
// Seen from the seat a round flies nearly along the line of sight, so its
// streak shortens to a few pixels; the burning head then carries the eye.
const streakLength = 36,
  minWidth = 0.0045
const ahead = new T.Vector3()
const flames = [0xffffff, 0xffe2c0, 0xfff0dc]
const magnesium = 0xff5040
// Spent cases: metres across and long, and whether they are a hull.
const cases: Record<string, [number, number, boolean?]> = {
  Pistol: [0.0098, 0.019], Revolver: [0.0098, 0.033], Rifle: [0.0097, 0.045], 'Scoped rifle': [0.012, 0.063],
  'Lever-action': [0.0118, 0.052], Shotgun: [0.0205, 0.07, true], 'Double-barrel': [0.0205, 0.07, true], 'Flare gun': [0.027, 0.07, true],
}
// Smoke and light thrown by one shot.
const reports: Record<string, [number, number]> = {
  Pistol: [2, 9], Revolver: [4, 14], Rifle: [2, 11], Shotgun: [6, 20], 'Double-barrel': [8, 24], 'Scoped rifle': [5, 18], 'Lever-action': [5, 14],
}
const blunt = new Set(['Baseball bat', 'Crowbar', 'Skateboard', 'Guitar', 'Sledgehammer', 'Shovel', 'Road sign', 'Cinder block'])
// The two colours of a shell's stars.
const sets = [[0xff3a2c, 0xffb347], [0x4a9bff, 0xe8f2ff], [0x54e070, 0xfff0a0], [0xc060ff, 0xff8ad0], [0xffc040, 0xfff0c8]]
// How far beyond the muzzle its light stands, with nobody there.
const stride = 1.4
const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
const wobble = (k: number) => (Math.random() - 0.5) * k

export class Effects extends T.Group {
  readonly puffs = new Puffs()
  readonly scars = new Scars()
  // Windows of buildings that are out.
  readonly openings = new Openings()
  readonly chips = new Litter(chip(), new T.MeshLambertMaterial(), chipCaps)
  readonly brass = new Litter(spent(false), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), caseCaps, true, (b) => this.rang(b.p, 'casing'))
  readonly hulls = new Litter(spent(true), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), caseCaps, true, (b) => this.rang(b.p, 'hull'))
  burst = new T.PointLight(0xff811e, 0, 25)
  // How hard everything shakes, 0 to about 1, and what that does to the view.
  shake = 0
  readonly jar = { x: 0, y: 0, z: 0 }
  private activeRoom = ''
  private time = 0
  private fade = 13
  private rounds = 0
  private belt = new Set<string>()
  private from = new Map<string, T.Vector3>()
  private later: { t: number; run: () => void }[] = []
  private heard: { name: string; at: T.Vector3; gain: number }[] = []
  private burning = new Map<string, { age: number; owed: number; soot: number }>()
  // Bodies that have a pool under them, and when to look for more.
  private pooled = new Set<string>()
  private looked = 0
  /**
   * The fire that lights the street here: which, where, its colour and how bright
   * it is on the whole. It burns on in the kept picture of the street.
   */
  hearth?: { key: string; at: T.Vector3; hue: number; power: number }
  private leaves?: Leaves
  private lastShot = { t: -9, name: '' }
  private spent = new SpentTubes((at, hard) => this.heard.push({ name: 'tube', at: at.clone(), gain: Math.min(1, hard / 4) }))
  // Rockets on their way: where each was last seen, which way it was going and
  // how far it has gone since its last smoke. Kept a moment after it has struck.
  private rockets = new Map<string, { at: T.Vector3; way: T.Vector3; owed: number; seen: number }>()
  private heat = 0
  private wisp = 0
  private night = 0
  private quality = 2
  private height = 1080
  private walls = 0
  private tick = 0
  private stand: { sim: Simulation; p: Player; city: Downtown; camera: T.Camera } | undefined
  private told = new Set<string>()
  ray = new T.Raycaster()
  // The bench asks for one surface after another here.
  kindOf?: Surface
  constructor() {
    super()
    this.add(this.burst, this.openings, this.scars, this.chips, this.brass, this.hulls, this.puffs, this.spent)
    this.ray.firstHitOnly = true
  }
  // One of each thing a shot or a blast throws about: the first of a run would
  // hold up its frame for their shaders.
  sample() {
    return [this.puffs, this.scars, this.chips, this.brass, this.hulls, this.openings].map((o) => twin(o as unknown as T.Mesh))
  }
  // The light and haze everything drawn here should sit in. `haze`: per metre, at the eye.
  // `gain`: how far goggles turn the light up. A fire turned up as far is a flat
  // white patch to the edge of each picture it is made of, so most of that is taken back.
  light(hemi: T.HemisphereLight, sun: T.DirectionalLight, night: number, fog: T.FogExp2 | T.Fog | null, haze: number, quality: number, height: number, gain = 0) {
    this.night = night
    for (const m of [this.puffs.material, this.scars.material]) m.uniforms.burns.value = gain ? Math.min(1, 4 / gain) : 1
    this.height = height
    if (quality !== this.quality) {
      this.quality = quality
      for (const pool of [this.puffs, this.scars, this.chips, this.brass, this.hulls, this.openings]) this.apart(() => pool.setQuality(quality))
    }
    this.openings.material.uniforms.dusk.value = night
    for (const m of [this.puffs.material, this.scars.material, this.openings.material]) {
      const u = m.uniforms
      ;(u.ambient.value as T.Color).copy(hemi.color).multiplyScalar(hemi.intensity * 0.27)
      const k = sun.intensity * 0.2
      u.ambient.value.r += sun.color.r * k
      u.ambient.value.g += sun.color.g * k
      u.ambient.value.b += sun.color.b * k
      if (fog) (u.haze.value as T.Color).copy(fog.color)
      u.fog.value = haze
    }
  }
  // How many draws and specks are in use, for tests and the bench.
  get load() {
    return { puffs: this.puffs.live, scars: this.scars.live, openings: this.openings.live, chips: this.chips.live, cases: this.brass.live + this.hulls.live }
  }
  /** A window going, or one round through a windscreen. */
  shatter(at: { x: number; y: number; z: number }, out: { x: number; y: number; z: number }, whole: boolean) {
    if (this.stand) this.apart(() => this.burstOut(at, out, whole))
  }
  private burstOut(at: { x: number; y: number; z: number }, out: { x: number; y: number; z: number }, whole: boolean) {
    const p = V(at.x, at.y, at.z), n = V(out.x, out.y, out.z)
    // Crumbs the size of a pea, from all over the pane, some of them inward.
    if (!whole) this.scraps(p, 6, 2, 0xb9d6de, 0.01, n)
    else
      for (let i = 0; i < 9; i++) {
        const a = wobble(0.6), from = V(p.x - n.z * a, p.y + wobble(0.3), p.z + n.x * a)
        this.scraps(from, 5, 1.7, i % 2 ? 0xb9d6de : 0x9dc2cc, 0.015, i % 3 ? n : V(-n.x, 0, -n.z))
      }
    if (this.heard.length < 5) this.heard.push({ name: 'strike-glass', at: p, gain: whole ? 1.7 : 0.7 })
  }
  // A building's window, bigger than a car's: out over the pavement, and down.
  private cascade({ at, along, up, out, wide, tall }: Pane, bursts: number) {
    for (let i = 0; i < bursts; i++) {
      const from = at.clone().addScaledVector(along, wobble(wide)).addScaledVector(up, wobble(tall)).addScaledVector(out, 0.05)
      this.scraps(from, 5, 1.6, i % 2 ? 0xb9d6de : 0x9dc2cc, 0.026, i % 4 ? out : out.clone().negate())
    }
    if (this.heard.length < 5) this.heard.push({ name: 'strike-glass', at: at.clone(), gain: 1.9 })
  }
  private rang(at: T.Vector3, name: string) {
    if (this.heard.length < 4) this.heard.push({ name, at: at.clone(), gain: 0.3 })
  }
  private after(t: number, run: () => void) {
    if (this.later.length < 60) this.later.push({ t, run })
  }
  private flare(at: T.Vector3, color: number, power: number, fade = 13) {
    if (power < this.burst.intensity) return
    this.burst.position.copy(at)
    this.burst.color.setHex(color)
    this.burst.intensity = power
    this.fade = fade
  }
  // The surface under a point, on the pavement if there is any.
  private floor(x: number, y: number, z: number) {
    const s = this.stand!
    if (s.p.inside) return s.p.y
    const g = s.sim.support(x, z, y + 0.4).y
    return s.city.paving.height(x, z, g)
  }
  private slope(x: number, y: number, z: number, d = 0.6) {
    const s = this.stand!
    if (s.p.inside) return V(0, 1, 0)
    const g = (a: number, b: number) => s.sim.ground(a, b, y)
    return V((g(x - d, z) - g(x + d, z)) / (2 * d), 1, (g(x, z - d) - g(x, z + d)) / (2 * d)).normalize()
  }
  private onGround(color: number, o: { x: number; y: number; z: number } & Parameters<Scars['stamp']>[1], d = 0.6) {
    const y = this.floor(o.x, o.y, o.z)
    // Nothing to lie on: a ledge, or a body thrown off a roof.
    if (Math.abs(y - o.y) > 2.5) return
    return this.scars.stamp(color, { ...o, y: y + 0.012, n: this.slope(o.x, y, o.z, d) })
  }
  // A handful of the same thing, each a little different.
  private spray(n: number, color: number | number[], make: (i: number) => Partial<Puff>) {
    for (let i = this.puffs.many(n); i > 0; i--) this.puffs.emit(Array.isArray(color) ? color[i % color.length] : color, make(i))
  }

  /**
   * The picture, what the player reads and the frame's sounds all come after the
   * effects. What goes wrong with one of them costs that one alone. It is still
   * told, once for each place it happens in, as any fault of the page is.
   */
  private apart(run: () => void) {
    try {
      run()
    } catch (e) {
      const { stack, message } = e as Error,
        // Without the words, which may name another corner of a wall every time.
        place = stack?.replace(message, '') ?? String(e)
      if (this.told.has(place)) return
      this.told.add(place)
      setTimeout(() => {
        throw e
      })
    }
  }

  // The renderer's own clock, by which the lenses of light bars flash.
  clock = 0
  update(sim: Simulation, p: Player, camera: T.PerspectiveCamera, city: Downtown, dt: number, events: Sfx[], room?: T.Mesh, hands?: Hands, leaves?: Leaves) {
    this.leaves = leaves
    this.stand = { sim, p, city, camera }
    if (this.activeRoom !== p.inside) {
      for (const pool of [this.puffs, this.scars, this.chips, this.brass, this.hulls]) this.apart(() => pool.empty())
      this.later.length = 0
      this.burning.clear()
      this.pooled.clear()
      this.rockets.clear()
      this.apart(() => this.spent.empty())
      this.activeRoom = p.inside
      this.burst.intensity = 0
    }
    // The clock went back: another run, in a city still whole.
    if (sim.state.tick < this.tick - 60) this.apart(() => this.openings.empty())
    this.tick = sim.state.tick
    this.time += dt
    this.walls = 0
    this.shake = dyingAway(this.shake, dt)
    this.burst.intensity *= Math.exp(-dt * this.fade)
    this.heat *= Math.exp(-dt * 0.7)
    for (const l of this.later) l.t -= dt
    if (this.later.some((l) => l.t <= 0)) {
      const due = this.later.filter((l) => l.t <= 0)
      this.later = this.later.filter((l) => l.t > 0)
      for (const l of due) this.apart(l.run)
    }
    for (const e of events) if (e.type === 'shot' && e.id === p.id) this.lastShot = { t: this.time, name: e.name }
    for (const e of events) this.apart(() => this.react(e, sim, p, camera, city, room, hands))
    this.scars.eye = p
    for (const step of [
      () => hands && this.cast(hands, p),
      () => hands?.visible && this.handle(p, hands, dt, sim.state.vehicles.find((v) => v.id === (p.vehicle || p.seat))?.yaw),
      () => this.fly(sim, p, camera, dt),
      () => this.trace(sim, p, camera),
      () => this.blaze(sim, p, camera, dt),
      () => this.signal(sim, p, camera),
      () => this.meals(sim, p, dt),
      () => this.kits(sim, p, camera, dt),
      () => this.puffs.update(dt, camera, this.height),
      () => this.scars.update(dt),
      () => this.openings.update(camera.position, !!p.inside),
      () => this.chips.update(dt),
      () => this.brass.update(dt),
      () => this.hulls.update(dt),
      () => this.spent.update(dt),
    ])
      this.apart(step)
    // A jolt is a few quick swings of the head, not noise on every frame.
    const s = Math.min(1, this.shake), t = this.time
    this.jar.x = s * 0.05 * (noise(t * 13, 1, 5) - 0.5) * 2
    this.jar.y = s * 0.04 * (noise(t * 12, 9, 5) - 0.5) * 2
    this.jar.z = s * 0.045 * (noise(t * 10, 17, 5) - 0.5) * 2
    for (const h of this.heard) events.push({ type: 'foley', id: '', name: h.name, x: h.at.x, y: h.at.y, z: h.at.z, gain: h.gain })
    this.heard.length = 0
  }

  // A spent tube goes on from the hand that let it go.
  private cast(hands: Hands, p: Player) {
    const { tossed } = hands.handling
    if (!tossed) return
    hands.updateWorldMatrix(true, false)
    const at = hands.localToWorld(tossed.at.clone()), turned = hands.getWorldQuaternion(new T.Quaternion())
    this.spent.toss(tossed.name, at, turned.clone().multiply(tossed.turned), tossed.out.clone().applyQuaternion(turned), this.floor(at.x, p.y, at.z))
  }

  private react(e: Sfx, sim: Simulation, p: Player, camera: T.PerspectiveCamera, city: Downtown, room?: T.Mesh, hands?: Hands) {
    if (e.type === 'blast') this.explode(e, sim, p, city, room)
    else if (e.type === 'hit') this.wound(e, sim, p, city)
    else if (e.type === 'death') this.fall(e, sim)
    else if (e.type === 'shot') this.report(e, sim, p, camera, city, room, hands)
    else if (e.type === 'impact') this.strike(e, sim, p, camera, city, room)
    else if (e.type === 'brood') {
      // A crawler slides out of its caul in a spray of fluid.
      this.spray(12, [0x5c0d08, 0x8a6a48], () => ({ x: e.x, y: e.y + 0.7, z: e.z, vx: wobble(3), vy: 0.6 + Math.random() * 2, vz: wobble(3), size: 0.14, grow: 2.4, life: 0.6, look: look.drop, fall: 8, roll: turn(), floor: e.y }))
      this.onGround(0x3f1009, { x: e.x, y: e.y, z: e.z, size: 1.3, from: 0.4, spread: 1.2, life: 40, look: mark.pool, alpha: 0.85, turn: turn() })
    } else if (e.type === 'beast') {
      // A creature's weight in the ground, harder the closer it is.
      const k = cues[e.name]?.shake ?? 0
      if (k) this.shake = Math.max(this.shake, k / Math.max(1, dist(e, p) / 6))
      // A shopfront gives way from inside: a pane first, and then what glass there
      // is goes out over the pavement.
      if ((e.name === 'door-give' || e.name === 'door-crack') && !p.inside) this.openings.blast(V(e.x, e.y, e.z), 4.5, city, e.name === 'door-crack' ? 1 : undefined).slice(0, 5).forEach((pane, i) => this.after(0.05 + i * 0.09, () => this.cascade(pane, 6)))
    } else if (e.type === 'step' && e.name === 'gorger') {
      // The ground shakes under a Gorger's tread, harder the closer it is.
      this.shake = Math.max(this.shake, 0.6 / Math.max(1, dist(e, p) / 6))
      this.spray(4, 0x9a9184, () => ({ x: e.x + wobble(0.8), y: e.y + 0.1, z: e.z + wobble(0.8), vx: wobble(1.6), vy: 0.3, vz: wobble(1.6), size: 0.4, grow: 2.6, life: 0.9, look: look.smoke + 1, alpha: 0.3, drag: 3, roll: turn(), wind: 1 }))
    } else if (e.type === 'ignite') {
      const at = V(e.x, e.y + 0.3, e.z)
      if (e.name === 'thermite') {
        // Thermite catches with a white flash and a shower of sparks.
        this.flare(at, 0xffe9c8, 220, 6)
        this.puffs.emit(0xffffff, { ...at, size: 2.6, life: 0.22, look: look.star, mode: glow, roll: turn() })
        this.sparks(at, 26, 7, [0xfff2c8, 0xffb347], 0.9)
      } else this.spray(3, flames, () => ({ x: at.x + wobble(0.5), y: at.y, z: at.z + wobble(0.5), vy: 1.6, size: 0.7, grow: 1.4, life: 0.4, look: look.flame + 1, mode: fire }))
    } else if (e.type === 'flame') this.jet(e, sim)
    else if (e.type === 'dust')
      // The spray boom trails a fine amber mist that falls to the street.
      this.spray(6, 0xb58a3c, () => ({ x: e.x + wobble(2.4), y: e.y + 0.3, z: e.z + wobble(2.4), vx: wobble(0.6), vy: -1.5 - Math.random(), vz: wobble(0.6), size: 0.35, grow: 3, life: 2.2, look: look.smoke, alpha: 0.4, roll: turn(), wind: 1, floor: e.y - 60 }))
    else if (e.type === 'water' || e.type === 'foam') this.hose(e, sim)
    else if (e.type === 'break') {
      // Splinters, panels and glass in the fixture's own finish.
      const tone = { bench: 0xa56c42, bin: 0x3e5653, rack: 0x9eadaf, stop: 0x1f526b, shelter: 0x929fa7 }[e.name] ?? 0x8a8a84
      const at = V(e.x, e.y + 0.8, e.z)
      this.scraps(at, 16, 5.5, tone, 0.16, V(0, 1, 0))
      if (e.name === 'shelter') this.scraps(at, 22, 6, 0xc8e4ec, 0.07, V(0, 1, 0))
      this.spray(8, 0xb7a998, () => ({ ...at, vx: wobble(2.6), vy: Math.random(), vz: wobble(2.6), size: 0.4, grow: 3, life: 0.9, look: look.smoke + 2, alpha: 0.4, drag: 2.5, roll: turn(), wind: 1 }))
    }
  }

  // ---- Shared handfuls ----
  private sparks(at: T.Vector3, n: number, speed: number, color: number | number[], life: number, along?: T.Vector3) {
    this.spray(n, color, () => {
      const v = V(wobble(2), wobble(2), wobble(2)).normalize().multiplyScalar(speed * (0.25 + 0.75 * Math.random()))
      if (along) v.multiplyScalar(0.55).addScaledVector(along, speed * 0.7 * Math.random())
      else v.y = Math.abs(v.y)
      return { ...at, vx: v.x, vy: v.y, vz: v.z, size: 0.012, streak: 0.028, life: life * (0.4 + 0.6 * Math.random()), look: look.spark, mode: glow, alpha: 1, r: 3, g: 3, b: 3, drag: 1.2, fall: 9.8, floor: at.y - 1.6, bounce: 0.35 }
    })
  }
  private scraps(at: T.Vector3, n: number, speed: number, color: number, size: number, along: T.Vector3) {
    const y = this.floor(at.x, at.y, at.z), v = V(0, 0, 0)
    for (let i = this.puffs.many(n); i > 0; i--) {
      v.set(wobble(1.6), wobble(1.6), wobble(1.6)).addScaledVector(along, 0.5 + Math.random()).multiplyScalar(speed * (0.3 + 0.5 * Math.random()))
      const s = size * (0.35 + 0.8 * Math.random() ** 2)
      this.chips.toss(at, v, color, V(s, s * (0.3 + 0.4 * Math.random()), s * (0.7 + Math.random())), y, 2 + Math.random() * 4)
    }
  }

  // ---- Shots ----
  private report(e: Sfx, sim: Simulation, p: Player, camera: T.PerspectiveCamera, city: Downtown, room?: T.Mesh, hands?: Hands) {
    const w = arms(e.name)
    if (!w || !(['shot', 'scope', 'spread'].includes(w.kind) || (w.kind === 'blast' && w.reload))) return
    const mine = e.id === p.id, q = mine ? p : sim.state.players[e.id]
    const ride = e.name === mountedGun && q ? sim.state.vehicles.find((v) => v.id === q.vehicle) : undefined
    if (ride) {
      // The fixed nose gun fires along the airframe from the muzzle.
      const aim = gunAim(ride), c = Math.cos(aim.pitch)
      const dir = V(Math.sin(aim.yaw) * c, Math.sin(aim.pitch), -Math.cos(aim.yaw) * c), at = V(e.x, e.y, e.z)
      this.flare(at, 0xffa04a, 9, 9)
      this.puffs.emit(0xffb054, { ...at, size: 0.7, life: 0.05, look: look.star, mode: glow, roll: turn(), r: 2, g: 2, b: 2 })
      // The muzzle sits under the nose fairing, out of the pilot's sight;
      // the flame front reaches past it, where the pilot sees it.
      this.puffs.emit(0xffc46a, { ...at.clone().addScaledVector(dir, 1.4), size: 0.5, life: 0.045, look: look.glow, mode: glow })
      if (mine) this.shake = Math.max(this.shake, 0.05)
      // Links and brass drop from the receiver, behind the barrel.
      const port = at.clone().addScaledVector(dir, -0.8)
      port.y -= 0.08
      this.brass.toss(port, V(wobble(1) + ride.speed * Math.sin(ride.yaw), -0.5, wobble(1) - ride.speed * Math.cos(ride.yaw)), 0xffffff, V(0.0118, 0.0118, 0.045), this.floor(port.x, port.y, port.z), 6)
      return
    }
    if (e.name === rocket) {
      // The lift charge: a gush of sparks and a roll of white smoke.
      const at = V(e.x, e.y, e.z)
      this.flare(at, 0xffc080, 26, 8)
      this.puffs.emit(0xffd9a0, { ...at, size: 0.9, life: 0.09, look: look.star, mode: glow, roll: turn(), r: 2, g: 2, b: 2 })
      this.sparks(at, 9, 5, [0xffd890, 0xffa040], 0.6)
      this.spray(2, 0xcfcac2, (i) => ({ ...at, vx: wobble(1.6), vy: -0.6 - 0.6 * Math.random(), vz: wobble(1.6), size: 0.25, grow: 4, life: 0.8, look: look.smoke + (i % 3), alpha: 0.2, drag: 2, roll: turn(), wind: 1, rise: 0.1 }))
      return
    }
    if (!q || q.inside !== p.inside) return
    const flare = e.name === flareGun, tube = tubes[e.name], [smoke, bright] = flare ? [5, 12] : (reports[e.name] ?? [0, 0])
    if (!smoke && !tube) return
    const yaw = q.yaw, c = Math.cos(q.pitch ?? 0), dir = V(Math.sin(yaw) * c, Math.sin(q.pitch ?? 0), -Math.cos(yaw) * c)
    let at: T.Vector3
    if (mine && hands?.visible) {
      hands.updateWorldMatrix(true, false)
      at = hands.localToWorld(hands.muzzle.clone())
    } else if (mine) at = camera.localToWorld(V(0, -0.09, -0.9))
    else {
      // The end of the barrel they are seen to hold, or about there.
      const off = this.leaves?.(q.id, V(0, 0, 0)), eye = sim.eyes(q)
      at = off ? off.add(ahead.set(eye.x, eye.y, eye.z)) : V(e.x, e.y + 1.35, e.z).addScaledVector(dir, 0.75)
    }
    if (tube) return this.launched(e.name, q, mine, at, dir, city, room)
    // Held down, a rifle lights the street with a steady glow, not a strobe.
    const quick = Math.min(1, this.heat)
    // Lit from a stride ahead: at the muzzle it would bleach the hands, which
    // have a small light of their own.
    // Someone at arm's length would be bleached by it, so it stops short of them,
    // and rises over the barrel the closer to the hands that leaves it.
    const light = at.clone()
    let glare = bright * (1 - 0.5 * quick)
    if (mine) {
      let near = Infinity
      for (const m of sim.active) {
        if (m.hp <= 0 || m.inside !== p.inside || Math.abs(m.x - at.x) > 4 || Math.abs(m.z - at.z) > 4) continue
        const x = m.x - at.x, z = m.z - at.z, along = x * dir.x + z * dir.z
        if (along > 0) near = Math.min(near, Math.hypot(x, z))
      }
      const ahead = Math.min(stride, Math.max(0, near - 1.5)), lift = 0.35 * (1 - ahead / stride)
      light.addScaledVector(dir, ahead).add(V(0, lift, 0).applyQuaternion(camera.quaternion))
      if (w.kind !== 'spread' && !flare) {
        // The round's own light, off the barrel toward what it is aimed at. What
        // the shooter sees of its path is nearly all in the first few metres.
        const way = camera.position.clone().addScaledVector(dir, 15).sub(at).normalize()
        const long = Math.min(3.2, near - 0.4) - 0.25
        if (long > 0.3) this.puffs.emit(0xffd08a, { ...at.clone().addScaledVector(way, 0.25 + long / 2), vx: way.x, vy: way.y, vz: way.z, size: 0.03, streak: long, life: 0.05, look: look.glow, mode: glow, alpha: 0.6 + 0.35 * this.night, r: 2, g: 2, b: 2 })
      }
      const gap = Math.max(0.3, near - at.distanceTo(light) - 0.25)
      // Nor does it get any brighter on the hands, a little behind the muzzle,
      // than it is with nobody near.
      const reach = Math.hypot(ahead + 0.25, lift) / (stride + 0.25)
      glare = Math.min(glare * reach ** 2, 4.5 * gap * gap)
    }
    this.flare(light, flare ? 0xff6a5a : 0xffb066, glare, 15 - 8 * quick)
    if (!mine) this.puffs.emit(0xffb866, { ...at, size: 0.3 + 0.02 * bright, life: 0.05, look: look.star, mode: glow, roll: turn(), r: 2, g: 2, b: 2 })
    else this.heat = Math.min(2, this.heat + 0.14 + 0.03 * smoke)
    const clear = mine && p.aim ? 0.55 : 1
    // The player's own smoke starts on the line and is gone up and to the
    // right before it can hide what the shot did.
    if (mine) this.spray(smoke, flare ? 0xd9c0ba : 0xcfcbc2, (i) => {
      const line = i < 2, k = line ? 2.4 + i : 0.8 + 0.4 * i, side = line ? 0 : 1.3 + 0.5 * Math.random()
      return {
        ...at, vx: dir.x * k - dir.z * side + wobble(0.4), vy: dir.y * k + (line ? 0.25 : 1.5) + wobble(0.3), vz: dir.z * k + dir.x * side + wobble(0.4),
        size: 0.06 + 0.01 * smoke, grow: 3.6 + Math.random() * 1.4, life: (line ? 0.22 : 0.3) + Math.random() * 0.15, look: look.smoke + (i % 3), alpha: (line ? 0.1 : 0.17 - 0.09 * (1 - this.night)) * clear, drag: 3, roll: turn(), spin: wobble(1), wind: 1, rise: 0.1,
      }
    })
    else this.spray(smoke, flare ? 0xd9c0ba : 0xcfcbc2, (i) => ({
      ...at, vx: dir.x * (1.6 + i * 1.1) + wobble(0.5), vy: dir.y * (1.6 + i * 1.1) + wobble(0.4) + 0.15, vz: dir.z * (1.6 + i * 1.1) + wobble(0.5),
      size: 0.07 + 0.014 * smoke, grow: 7 + Math.random() * 5, life: 0.5 + Math.random() * 0.8, look: look.smoke + (i % 3), alpha: 0.17 * clear, drag: 3.6, fall: -0.12, roll: turn(), spin: wobble(1), wind: 1, rise: 0.08,
    }))
    if (w.kind === 'spread' || flare) this.sparks(at.clone().addScaledVector(dir, 0.1), flare ? 6 : 4, 9, flare ? 0xff8a70 : 0xffc070, 0.16, dir)
  }
  // A rocket leaves a shoulder tube. What drives it goes out of the back: a long
  // flame, then smoke and the dust it lifts, as far as it is open there. A wall
  // throws it aside and back. There is little at the mouth, and it is gone from the
  // shooter's own view before the rocket has struck.
  private launched(name: string, q: Player, mine: boolean, at: T.Vector3, dir: T.Vector3, city: Downtown, room?: T.Mesh) {
    const s = this.stand!, indoors = !!s.p.inside, wind = indoors ? 0 : 1, back = dir.clone().negate(), end = at.clone().addScaledVector(back, tubes[name])
    // The eye is about above the grip, a little ahead of the open end.
    const rear = s.sim.rear(q), clear = Math.max(0.3, rear.clear - 0.4), free = clear / 6.6, side = V(-dir.z, 0, dir.x).normalize(), over = side.clone().cross(dir)
    const ground = this.floor(end.x, end.y, end.z), low = end.y - ground < 3
    // It lights the street from behind whoever fired, and never bleaches their hands.
    const lamp = Math.min(2.8, clear * 0.7)
    this.flare(end.clone().addScaledVector(back, lamp).add(V(0, 0.2, 0)), 0xffb070, mine ? 70 : 90, 10)
    this.shake = Math.max(this.shake, mine ? 0.6 : 0.6 / Math.max(1, dist(q, s.p) / 4))
    // A few uneven tongues of it, from white to orange.
    this.spray(mine ? 4 : 6, flames, (i) => {
      const k = mine ? 4 + 11 * Math.random() : 1 + 6 * Math.random(), v = dir.clone().multiplyScalar(k).addScaledVector(side, wobble(3)).addScaledVector(over, wobble(3))
      return { ...at.clone().addScaledVector(dir, mine ? 0.1 + 0.09 * i : 0.05 * i), vx: v.x, vy: v.y, vz: v.z, size: (mine ? 0.12 : 0.17) * (0.7 + 0.8 * Math.random()), grow: 4, life: 0.035 + 0.04 * Math.random(), look: look.smoke + (i % 3), mode: fire, drag: 6, roll: turn(), spin: wobble(4) }
    })
    // Ahead of the mouth and no wider than that, or it would lie over the shooter's hands.
    this.puffs.emit(0xffb878, { ...at.clone().addScaledVector(dir, mine ? 0.7 : 0.3), size: mine ? 0.9 : 2, life: 0.07, look: look.glow, mode: glow, alpha: mine ? 0.3 : 0.5 })
    // A ring of smoke round the mouth, thrown wide of the line.
    this.spray(11, 0xd6d1c7, (i) => {
      const a = i * 0.571 + wobble(0.3), out = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(over, Math.sin(a)), k = 3 + 1.6 * Math.random(), on = 4 * Math.random()
      return { ...at.clone().addScaledVector(out, 0.07), vx: out.x * k + dir.x * on, vy: out.y * k + dir.y * on, vz: out.z * k + dir.z * on, size: 0.13, grow: mine ? 4 : 6, life: (mine ? 0.26 : 0.8) * (0.8 + 0.5 * Math.random()), look: look.smoke + (i % 3), alpha: mine ? 0.2 : 0.34, drag: 4, roll: turn(), spin: wobble(1.5), wind }
    })
    // The flame, longer than the tube and gone in a tenth of a second.
    const reach = Math.min(clear, 4)
    // Not for whoever fires: it would lie over their own hands from behind the eye.
    if (!mine) {
      this.puffs.emit(0xffe0b0, { ...end.clone().addScaledVector(back, reach * 0.45), vx: back.x, vy: back.y, vz: back.z, size: 0.6, streak: reach, life: 0.07, look: look.glow, mode: glow, r: 1.6, g: 1.6, b: 1.6 })
      this.puffs.emit(0xffc478, { ...end.clone().addScaledVector(back, 0.3), size: 1.3, life: 0.08, look: look.glow, mode: glow, r: 2.4, g: 2.4, b: 2.4 })
      this.puffs.emit(0xff9a48, { ...end.clone().addScaledVector(back, 0.8), size: 4, life: 0.14, look: look.glow, mode: glow, alpha: 0.55 })
      // The slow ones stay at the open end, so that the flame hangs on to it.
      this.spray(20, flames, (i) => {
        const k = (1 + 40 * Math.random()) * Math.min(1, free * 1.3), v = back.clone().multiplyScalar(k).add(V(wobble(0.2) * k, wobble(0.2) * k, wobble(0.2) * k))
        return { ...end.clone().addScaledVector(back, 0.1 + 0.03 * i), vx: v.x, vy: v.y, vz: v.z, size: 0.24 + 0.014 * k, grow: 2.6, life: 0.12 + 0.16 * Math.random(), look: look.smoke + (i % 3), mode: fire, drag: 7, roll: turn(), spin: wobble(3) }
      })
      this.sparks(end, 14, 24 * Math.min(1, free + 0.2), [0xffd890, 0xff9a40], 0.4, back)
    }
    // The cone of smoke: fast near the middle, and wider the farther it has got.
    this.spray(24, [0xddd8cd, 0xc6c0b4, 0xb1aa9d], (i) => {
      const wide = 0.4 + 0.6 * Math.random(), k = (3 + 21 * Math.random()) * free, v = back.clone().multiplyScalar(k).addScaledVector(side, wobble(0.95) * k * wide).addScaledVector(over, wobble(0.8) * k * wide)
      return { ...end.clone().addScaledVector(back, 0.2), vx: v.x, vy: v.y, vz: v.z, size: 0.4 + 0.02 * k, grow: 4.6, life: 1.7 + 2.4 * Math.random(), look: look.smoke + (i % 3), alpha: 0.5, drag: 3.3, fall: -0.12, roll: turn(), spin: wobble(0.8), wind, rise: 0.03, floor: ground + 0.55, bounce: 0.1 }
    })
    if (low) {
      // Dust off the ground under it, and out from round the shooter's feet.
      const under = struck[this.under(end.x, end.y, end.z, city)], flat = V(back.x, 0, back.z)
      this.spray(18, under.dust, (i) => {
        const feet = i % 3 === 0, d = feet ? 0.4 : 0.5 + (clear - 0.5) * Math.random(), a = turn(), k = feet ? 5 + 2 * Math.random() : 1.5 + 2.5 * Math.random(), x = end.x + flat.x * d, z = end.z + flat.z * d
        return { x, y: ground + 0.35, z, vx: Math.cos(a) * k + (feet ? 0 : flat.x * 6 * free), vy: feet ? 0.3 : 0.9 + 1.3 * Math.random(), vz: Math.sin(a) * k + (feet ? 0 : flat.z * 6 * free), size: feet ? 0.28 : 0.45, grow: feet ? 3 : 4.2, life: (feet ? 0.5 : 1.5) + (feet ? 0.5 : 1.2) * Math.random(), look: look.smoke + (i % 3), alpha: feet ? 0.28 : 0.42, drag: 2.8, roll: turn(), spin: wobble(1), wind, rise: 0.06, floor: ground }
      })
      this.scraps(V(end.x + flat.x, ground + 0.1, end.z + flat.z), 7, 5 * free + 1, under.chip, 0.03, flat.setY(0.5))
    }
    // In a room, or with a wall at their back, whoever fires has it come past them
    // on both sides, and the ceiling lets go of its dust.
    if (mine && (indoors || rear.wall < backBlast.wall)) {
      const eye = s.camera.position
      for (const wait of [0.05, 0.16, 0.3]) this.after(wait, () => this.spray(8, [0xcfc9bd, 0xb7afa1, 0xa0988b], (i) => {
        const aside = side.clone().multiplyScalar((i % 2 ? 1 : -1) * (0.75 + 0.7 * Math.random())), k = 5 + 5 * Math.random()
        return { ...eye.clone().addScaledVector(back, 0.3).add(aside).add(V(0, 0.2 + wobble(0.8), 0)), vx: dir.x * k + aside.x, vy: dir.y * k + wobble(0.5), vz: dir.z * k + aside.z, size: 0.5, grow: 3.4, life: 0.8 + 0.7 * Math.random(), look: look.smoke + (i % 3), alpha: 0.34, drag: 2.6, roll: turn(), spin: wobble(1), wind, rise: 0.05 }
      }))
      if (room) {
        this.ray.set(eye, V(0, 1, 0))
        this.ray.far = 7
        const top = this.ray.intersectObject(room, false)[0]?.point.y
        if (top) this.after(0.08, () => {
          const over = () => ({ x: eye.x + dir.x * 2.4 + wobble(2.6), y: top - 0.06, z: eye.z + dir.z * 2.4 + wobble(2.6) })
          this.spray(12, struck.plaster.dust, (i) => ({ ...over(), vx: wobble(0.3), vy: -0.7 - Math.random(), vz: wobble(0.3), size: 0.26, grow: 3.2, life: 1.3 + Math.random(), look: i % 3 ? look.smoke + (i % 3) : look.grit, alpha: 0.4, drag: 0.8, fall: 1.6, roll: turn(), spin: wobble(0.8) }))
          for (let i = 0; i < 3; i++) this.scraps(V(over().x, top - 0.08, over().z), 3, 0.7, struck.plaster.chip, 0.022, V(0, -1, 0))
        })
      }
    }
    // Somebody else's spent tube, from about where they let go of it.
    if (!mine && weapons[name].single)
      this.after(0.95, () => {
        const along = V(Math.sin(q.yaw), 0, -Math.cos(q.yaw)), left = V(along.z, 0, -along.x)
        this.spent.toss(name, V(q.x, q.y + 0.75, q.z).addScaledVector(left, 0.6).addScaledVector(along, 0.35), new T.Quaternion().setFromEuler(new T.Euler(-0.5, 0.9 - q.yaw, 0.6, 'YXZ')), left.multiplyScalar(1.5).setY(-2.5), this.floor(q.x, q.y, q.z))
      })
    if (clear > 6.4) return
    // Against a wall: it spreads over it and comes back, and leaves it black.
    this.ray.set(end, back)
    this.ray.far = clear + 1.5
    const wall = room ? this.ray.intersectObject(room, false)[0] : this.ray.intersectObjects(city.collision, false)[0]
    if (!wall?.face) return
    const n = wall.face.normal.clone().transformDirection(wall.object.matrixWorld)
    if (n.dot(back) > 0) n.negate()
    if (n.y > 0.7) return
    const spot = wall.point.clone().addScaledVector(n, 0.01), face = struck[room ? 'plaster' : wallSurface(wall)], close = 1 - wall.distance / 7
    this.spray(20 * close + 6, [...face.dust, 0xcfc9bd], (i) => {
      const v = V(wobble(2), wobble(2), wobble(2)).projectOnPlane(n).normalize().multiplyScalar((3 + 5 * Math.random()) * (0.4 + close)).addScaledVector(n, 1 + 3.4 * close * Math.random())
      return { ...spot.clone().addScaledVector(n, 0.15), vx: v.x, vy: v.y + 0.3, vz: v.z, size: 0.5, grow: 4.2, life: 1.4 + 1.8 * Math.random(), look: look.smoke + (i % 3), alpha: 0.5, drag: 2.7, roll: turn(), spin: wobble(1), wind, rise: 0.05, floor: ground + 0.1, bounce: 0.1 }
    })
    this.scraps(spot, 12 * close, 4, face.chip, 0.03, n)
    this.scars.stamp(0xffffff, { ...spot, n, size: 1.1 + 0.3 * wall.distance, life: 90, look: mark.scorch, alpha: 0.9 * close, turn: turn() })
    if (!indoors) this.openings.blast(spot.clone().addScaledVector(n, 0.5), 2.6, city, 2).forEach((pane, i) => this.after(0.02 + i * 0.04, () => this.cascade(pane, 5)))
  }
  // What the ground is made of at a place.
  private under(x: number, y: number, z: number, city: Downtown): Surface {
    if (this.stand!.p.inside) return 'concrete'
    const bare = this.stand!.sim.ground(x, z, y)
    return groundSurface(x, z, city.paving.height(x, z, bare) > bare + 0.04)
  }
  // The brass the hands throw out, a hot barrel's smoke, a chainsaw's breath.
  private handle(p: Player, hands: Hands, dt: number, heading?: number) {
    const wants = hands.cues.length || this.heat > 0.55
    if (!wants) return
    hands.updateWorldMatrix(true, false)
    const turned = hands.getWorldQuaternion(new T.Quaternion())
    for (const c of hands.cues) {
      if (c.type === 'foley') continue
      const at = hands.localToWorld(c.at.clone())
      if (c.type === 'puff') {
        this.puffs.emit(0x9aa0a6, { ...at, vx: wobble(0.4), vy: 0.35, vz: wobble(0.4), size: 0.05, grow: 6, life: 0.9, look: look.smoke, alpha: 0.13, drag: 2, roll: turn(), wind: 1, rise: 0.1 })
        continue
      }
      const kind = cases[c.name]
      if (!kind) continue
      const [wide, long, hull] = kind, pool = hull ? this.hulls : this.brass
      for (let i = 0; i < c.count; i++) {
        const v = c.out.clone()
        if (c.count > 1) v.add(V(wobble(0.7), wobble(0.4), wobble(0.4)))
        v.applyQuaternion(turned)
        // It leaves with the pace of whoever fired.
        const run = p.speed ?? 0, way = heading ?? p.yaw
        v.x += Math.sin(way) * run * 0.7
        v.z -= Math.cos(way) * run * 0.7
        const spot = at.clone().addScaledVector(v, 0.004 * i)
        const b = pool.toss(spot, v, 0xffffff, V(wide, wide, long), this.floor(spot.x, p.y, spot.z), 12 + Math.random() * 5, 0.38)
        // It starts lined up with the breech and tumbles from there.
        b.q.copy(turned)
        b.w.set(wobble(30), wobble(46), wobble(12))
      }
    }
    // Smoke curls off a barrel for a while after a long string.
    this.wisp -= dt
    if (this.heat > 0.55 && this.wisp <= 0 && this.time - this.lastShot.t > 0.25 && this.time - this.lastShot.t < 3) {
      this.wisp = 0.11
      const at = hands.localToWorld(hands.muzzle.clone())
      this.puffs.emit(0xc9c6c0, { ...at, vx: wobble(0.05), vy: 0.28, vz: wobble(0.05), size: 0.05, grow: 5, life: 1.3, look: look.wisp, alpha: 0.2 * Math.min(1, this.heat), drag: 0.6, roll: wobble(0.5), spin: wobble(0.7), wind: 0.35, rise: 0.2 })
    }
  }
  // Rounds and fuses on their way.
  private fly(sim: Simulation, p: Player, camera: T.Camera, dt: number) {
    const now = new Map<string, T.Vector3>()
    for (const b of sim.state.shots) {
      if (b.inside !== p.inside || b.name === mountedGun) continue
      const w = arms(b.name), at = V(b.x, b.y, b.z)
      if (!w) continue
      const near = fromHand(b, p, camera, at, this.leaves)
      const was = this.from.get(b.id)
      now.set(b.id, at)
      if (b.name === flareGun) {
        // Its glare grows with the distance, or it would fill the view as it leaves the barrel.
        const glare = Math.min(1.1, 0.16 * camera.position.distanceTo(at))
        this.puffs.now(0xff4a34, { ...at, size: glare, look: look.glow, mode: glow, r: 2, g: 2, b: 2 })
        this.puffs.now(0xffd9c4, { ...at, size: glare * 0.3, look: look.glow, mode: glow, r: 2, g: 2, b: 2 })
        this.flare(at, 0xff5a44, 14, 8)
        this.sparks(at, 2, 2, 0xff7a5c, 0.5)
        this.puffs.emit(0xc9aaa4, { ...at, vx: wobble(0.4), vy: 0.2, vz: wobble(0.4), size: 0.1, grow: 6, life: 1.8, look: look.smoke, alpha: 0.35, roll: turn(), wind: 1 })
      } else if (launcher(b.name)) this.trail(b, at, camera)
      else if (b.name === 'Molotov') {
        if (Math.random() < dt * 45) this.puffs.emit(0xffffff, { ...at, vy: 0.5, vx: wobble(0.3), vz: wobble(0.3), size: 0.24 - 0.14 * near, life: 0.3, look: look.flame + 1, mode: fire })
        this.flare(at, 0xff9040, 5, 8)
      } else if (b.name === rocket) {
        // A gold tail that hangs behind it a moment.
        const back = V(b.vx, b.vy, b.vz).normalize()
        this.puffs.now(0xffb050, { ...at, size: Math.max(0.3, 0.012 * camera.position.distanceTo(at)), look: look.glow, mode: glow, r: 2, g: 2, b: 2 })
        if (was) this.puffs.line(0xffb050, at.clone().addScaledVector(back, -3.2), at, 0.09, 0.8)
        this.sparks(at.clone().addScaledVector(back, -0.4), 2, 1.6, [0xffd08a, 0xff9a40], 0.7)
        if (b.age > 0.25 && Math.random() < dt * 34) this.puffs.emit(0xb9b2a8, { ...at, vx: wobble(0.4), vy: 0.2, vz: wobble(0.4), size: 0.22, grow: 5, life: 1.3, look: look.smoke, alpha: 0.2, roll: turn(), wind: 1 })
      } else if (b.name === 'Pipe bomb' && b.fuse !== undefined) this.beep(at, b.fuse)
      else if (b.name === 'Pipe bomb' || b.name === 'Fireworks') this.sparks(at, 1.6, 1.6, 0xffd08a, 0.35)
      else if (w.speed > 250 && b.owner === p.id && w.kind !== 'spread') {
        // The shooter looks along its path, where a streak shrinks to a dot: a
        // bright point going away, after the streak off the barrel (report).
        const far = camera.position.distanceTo(at), bright = 0.5 + 0.4 * this.night
        this.puffs.now(0xffdca0, { ...at, size: Math.max(0.03, 0.009 * far), look: look.glow, mode: glow, alpha: bright, r: 2, g: 2, b: 2 })
      } else if (w.speed > 250 && was && b.age > 0) {
        // The eye catches a round as a short pale streak, brighter after dark.
        const back = at.clone().sub(was), d = back.length()
        if (d > 0.5) this.puffs.line(0xffdca0, at.clone().addScaledVector(back, -Math.min(5, d) / d), at, 0.014, 0.16 + 0.4 * this.night)
      }
    }
    this.from = now
    for (const [id, r] of this.rockets) if (this.time - r.seen > 0.5) this.rockets.delete(id)
  }
  // A rocket: a motor too bright to look at, and smoke that hangs where it has
  // been. It is laid by the metre and not by the frame, and thinner the farther off,
  // or one shot would have the whole of a phone's smoke.
  private trail(b: { id: string; vx: number; vy: number; vz: number }, at: T.Vector3, camera: T.Camera) {
    const way = V(b.vx, b.vy, b.vz).normalize(), tail = at.clone().addScaledVector(way, -0.24), far = camera.position.distanceTo(at)
    const glare = Math.min(0.3 + 0.012 * far, 0.12 * far)
    this.puffs.now(0xff9c48, { ...tail, size: glare * 2.4, look: look.glow, mode: glow, alpha: 0.8 })
    this.puffs.now(0xfff0d8, { ...tail, size: glare, look: look.glow, mode: glow, r: 2.5, g: 2.5, b: 2.5 })
    // No longer than its way so far, or it would lie over the tube it has just left.
    const long = Math.min(1.7, far - 1.3)
    if (long > 0) this.puffs.line(0xffb866, tail.clone().addScaledVector(way, -long), tail, 0.17, 0.9)
    this.sparks(tail, 1.4, 4, [0xffd890, 0xff9a40], 0.4)
    this.flare(tail, 0xffa860, 36, 10)
    let r = this.rockets.get(b.id)
    if (!r) this.rockets.set(b.id, (r = { at: tail.clone(), way, owed: 0, seen: 0 }))
    const gone = r.at.distanceTo(tail), gap = (0.5 + 0.03 * far) / this.puffs.rich
    let d = gap - r.owed
    for (; d < gone; d += gap) {
      const spot = r.at.clone().lerp(tail, d / gone), line = spot.clone().sub(camera.position), away = line.length()
      // Close to the eye it goes at once, so that the shot can be followed. Seen from
      // the side it is one long rope and not a row of balls.
      // Whoever looks along it has it over what they aimed at: there it is thin, goes
      // aside and up, and does not hang where the rocket struck.
      const stays = Math.min(1, Math.max(0, (away - 3) / 20)), rope = Math.abs(line.dot(way)) < 0.85 * away, thin = rope ? 1 : 0.4
      this.puffs.emit(0xdad6cd, {
        ...spot, ...(rope ? { vx: -0.6 * way.x, vy: wobble(0.1) - 0.6 * way.y, vz: -0.6 * way.z, streak: 4.6 * gap } : { vx: wobble(2.6) - 2 * way.x, vy: 0.9 + wobble(1.2) - 2 * way.y, vz: wobble(2.6) - 2 * way.z, drag: 1.6 }),
        size: 0.24 + 0.006 * away, grow: 4 + 2 * stays, life: 0.45 + 2.6 * thin * stays * (0.7 + 0.5 * Math.random()), look: look.smoke + Math.floor(Math.random() * 3), alpha: thin * (0.2 + 0.26 * stays), roll: turn(), spin: wobble(0.8), wind: this.stand!.p.inside ? 0 : 1, rise: 0.04,
      })
    }
    r.owed = gone - (d - gap)
    r.at.copy(tail)
    r.way.copy(way)
    r.seen = this.time
  }

  // A bomb lying where it landed, its fuse spitting: a red eye that blinks
  // faster and faster.
  private beep(at: T.Vector3, left: number) {
    this.sparks(V(at.x, at.y + 0.12, at.z), 1.2, 1.8, 0xffd08a, 0.35)
    if ((left * (left > 1.4 ? 3 : 8)) % 1 < 0.55) return
    const far = this.stand!.p ? dist(at, this.stand!.p) : 9
    this.puffs.now(0xff2814, { x: at.x, y: at.y + 0.14, z: at.z, size: Math.max(0.5, 0.05 * far), look: look.glow, mode: glow, r: 2, g: 2, b: 2 })
    this.flare(V(at.x, at.y + 0.5, at.z), 0xff3418, 9, 16)
  }

  // ---- What a round does where it stops ----
  private muzzle(e: Sfx, sim: Simulation, camera: T.Camera) {
    const was = this.from.get(e.id)
    if (was && dist(e, was) > 0.3) return was
    let best = 0.995,
      from = camera.position
    for (const q of Object.values(sim.state.players)) {
      const eye = V(q.x, q.y + 1.62, q.z), to = V(e.x, e.y, e.z).sub(eye).normalize()
      const close = to.dot(V(Math.sin(q.yaw) * Math.cos(q.pitch), Math.sin(q.pitch), -Math.cos(q.yaw) * Math.cos(q.pitch)))
      if (close > best) {
        best = close
        from = eye
      }
    }
    return from
  }
  private strike(e: Sfx, sim: Simulation, p: Player, camera: T.PerspectiveCamera, city: Downtown, room?: T.Mesh) {
    // The simulation reports where a round actually came down after its
    // drop. Find the struck face from the camera for the mark's normal.
    const point = V(e.x, e.y, e.z), dir = point.clone().sub(camera.position)
    // Distance as it looks through the current zoom.
    const far = dir.length() / this.zoom(camera)
    // The nose gun strikes from the air, often a hundred metres out:
    // its puffs keep their size on screen and kick up off the surface.
    // A round seen in flight last frame is the gun's, whatever it struck.
    // Sized against distance, a strike reads about 20 px across and
    // climbs clear of the gun ring at any range.
    const gun = e.name === mountedGun || this.belt.has(e.id), k = gun ? Math.min(30, Math.max(1, far / 10)) : 1
    dir.normalize()
    // The run knows the lake. A creek or a pond is found here, over the bed that was struck.
    const pool = room || !arms(e.name) ? undefined : waterAt(sim, point.x, point.z)
    if (pool && point.y < pool.y + 0.05) point.y = pool.y
    if (e.name === 'water' || pool && point.y === pool.y) {
      const s = struck.water
      this.spray(gun ? 7 : 5, s.dust, (i) => ({ ...point, vx: wobble(0.7) * k, vy: (1.6 + i * 0.5) * Math.sqrt(k), vz: wobble(0.7) * k, size: 0.16 * k, grow: 2.6, life: 0.55, look: look.spray, alpha: 0.75, fall: 8, roll: turn() }))
      this.scars.stamp(s.stain, { x: point.x, y: point.y + 0.03, z: point.z, size: 1.5 * Math.min(4, k), from: 0.12, spread: 1.1, life: 1.3, look: mark.ripple, alpha: 0.45 })
      if (!gun && dist(e, p) < 45 && this.heard.length < 3) this.heard.push({ name: 'strike-water', at: point, gain: 0.5 })
      return
    }
    this.ray.set(camera.position, dir)
    this.ray.far = far * this.zoom(camera) + 1
    const found = room ? this.ray.intersectObject(room, false)[0] : this.ray.intersectObjects(city.collision, false)[0]
    const hit = found && found.point.distanceTo(point) < 1 ? found : undefined
    const world = !!arms(e.name), named = world ? undefined : namedSurface(e.name)
    const normal = hit?.face?.normal.clone().transformDirection(hit.object.matrixWorld) ?? (named ? dir.clone().negate() : V(0, 1, 0))
    if (normal.dot(dir) > 0) normal.negate()
    // The way the round itself came, which may have been a friend's.
    const pane = world && !room ? this.openings.strike(this.muzzle(e, sim, camera), point, hit, city) : undefined
    let kind: Surface
    if (named) kind = named
    else if (room) kind = normal.y > 0.7 ? 'concrete' : 'plaster'
    else if (pane) kind = 'glass'
    else if (hit) kind = wallSurface(hit)
    else kind = groundSurface(point.x, point.z, city.paving.height(point.x, point.z, point.y - 0.2) > point.y - 0.16)
    kind = this.kindOf ?? kind
    if (pane) {
      // The whole window goes. The next round has nothing left to hit.
      if (pane.whole) this.cascade(pane.pane, 7)
      return
    }
    const s = struck[kind], pellets = arms(e.name)?.kind === 'spread' || this.pelted()
    // Off the face and back towards the gun, as grit really comes.
    const off = normal.clone().addScaledVector(dir.clone().reflect(normal), 0.35).normalize()
    const lift = gun ? 1.4 * k : 0
    this.spray((gun ? 8 : s.puffs) + (pellets ? 3 : 0), s.dust, (i) => {
      const v = off.clone().multiplyScalar((0.5 + 1.9 * Math.random()) * (gun ? k * 0.6 : 1)).add(V(wobble(0.9) * k, wobble(0.9) * k + lift, wobble(0.9) * k))
      const jet = !gun && i % 3 === 0
      return { ...point, vx: v.x * (jet ? 2 : 1), vy: v.y * (jet ? 2 : 1), vz: v.z * (jet ? 2 : 1), size: (jet ? 0.13 : 0.2) * k, grow: jet ? 3 : 5, life: (gun ? 0.8 : 0.55) + Math.random() * 0.5, look: jet ? look.grit : look.smoke + (i % 3), alpha: jet ? 0.85 : 0.5, drag: 4, fall: jet ? 5 : 0.4, roll: turn(), wind: 0.8 }
    })
    if (s.sparks) this.sparks(point, s.sparks * (pellets ? 2 : 1), 7, [0xffd27a, 0xffb050], 0.35, off)
    if (kind === 'metal' || gun) this.puffs.emit(0xffe0a8, { ...point, size: (gun ? 0.45 : 0.22) * k, life: 0.06, look: look.star, mode: glow, roll: turn(), r: 1.6, g: 1.6, b: 1.6 })
    if (!gun) {
      this.scraps(point.clone().addScaledVector(normal, 0.03), s.chips * (pellets ? 1.6 : 1), kind === 'glass' ? 2.6 : 3.4, s.chip, kind === 'glass' ? 0.028 : 0.024, normal)
      if (dist(e, p) < 45 && this.heard.length < 3) this.heard.push({ name: 'strike-' + kind, at: point, gain: 0.5 })
    }
    // Bodies and fixtures move or break; only walls and ground keep a mark.
    if (!world) return
    const at = (hit?.point ?? point).clone().addScaledVector(normal, 0.006)
    if (!hit && !room) at.y = this.floor(at.x, at.y, at.z) + 0.01
    const pick = { concrete: mark.hole, plaster: mark.hole, asphalt: mark.hole, brick: mark.brick, glass: mark.glass, metal: mark.metal, wood: mark.wood, grass: mark.dirt, water: mark.ripple }[kind]
    const two = kind === 'concrete' || kind === 'asphalt' || kind === 'plaster' || kind === 'glass'
    const stamp = (where: T.Vector3, size: number) =>
      this.scars.stamp(s.stain, { x: where.x, y: where.y, z: where.z, n: normal, size: size * (0.8 + 0.45 * Math.random()), life: gun ? 24 : 45, look: pick + (two && Math.random() < 0.5 ? 1 : 0), turn: kind === 'wood' ? 0 : normal.y > 0.7 ? turn() : wobble(0.7) })
    if (!pellets) stamp(at, s.size * (gun ? 2.2 : 1.3))
    else {
      // The pattern opens with distance: a fist across the room, a door down
      // the street.
      const spread = Math.min(0.55, 0.05 + 0.024 * dist(e, p)), a = V(0, 0, 0), b = V(0, 0, 0)
      a.crossVectors(normal, Math.abs(normal.y) > 0.7 ? V(1, 0, 0) : V(0, 1, 0)).normalize()
      b.crossVectors(normal, a)
      // Three holes say it as well as nine, and leave room for the rest.
      for (let i = Math.max(3, this.puffs.many(4)); i > 0; i--) {
        const turnTo = turn(), r = spread * Math.sqrt(Math.random())
        stamp(at.clone().addScaledVector(a, Math.cos(turnTo) * r).addScaledVector(b, Math.sin(turnTo) * r), s.size * 0.85)
      }
    }
  }
  private pelted() {
    return this.time - this.lastShot.t < 0.3 && weapons[this.lastShot.name]?.kind === 'spread'
  }

  // ---- Bodies ----
  private body(e: Sfx, sim: Simulation): Zombie | undefined {
    return (sim.active ?? sim.state.zombies).find((m) => m.id === e.id)
  }
  // How dark it is at a place for blood, which is held up where no lamp shows it.
  private unlit(at: T.Vector3) {
    return this.night * (1 - 0.75 * lampOn(at, this.stand!.camera))
  }
  private wound(e: Sfx, sim: Simulation, p: Player, city: Downtown) {
    if (dist(e, p) > 90) return
    const m = this.body(e, sim), low = m?.kind === 'crawler', big = m?.kind === 'gorger' ? 1.7 : m?.kind === 'heavy' ? 1.12 : 1
    const recent = this.time - this.lastShot.t < 0.5, name = recent ? this.lastShot.name : '', w = weapons[name]
    // The blow comes from whoever struck it, or whoever stands nearest.
    let by = p
    const shooter = e.by ? sim.state.players[e.by] : undefined
    if (shooter) by = shooter
    else if (!recent) for (const q of Object.values(sim.state.players)) if (dist(q, e) < dist(by, e)) by = q
    const dir = V(e.x - by.x, 0, e.z - by.z)
    if (dir.lengthSq() < 1e-4) dir.set(Math.sin(by.yaw), 0, -Math.cos(by.yaw))
    dir.normalize()
    // A head is wherever its walk, or a meal, has it.
    const head = e.name === 'head', skull = head && m ? headOf(m, sim.aloft(m)) : undefined
    const y = skull ? e.y + (skull.y0 + skull.y1) / 2 - m!.y : e.y + (low ? 0.35 : head ? 1.57 : e.name === 'leg' ? 0.42 : 1.12) * big
    // Where it struck, if the run says. Hits are worked out on a cylinder wider
    // than the body, and wider still with aim assist: no farther out than what
    // is drawn, and on the near side of it.
    const at = V(e.x + (skull ? skull.x - m!.x : 0), y, e.z + (skull ? skull.z - m!.z : 0))
    let near = -0.16, aside = 0
    if (e.spot) {
      const x = e.spot[0] - at.x, z = e.spot[2] - at.z, out = skull ? skull.r : head ? 0.3 : 0.18 * big
      near = Math.max(-out, Math.min(0, x * dir.x + z * dir.z))
      aside = Math.max(-out, Math.min(out, z * dir.x - x * dir.z))
      at.y = Math.min(y + 0.5, Math.max(e.y + 0.15, e.spot[1]))
    }
    at.x += dir.x * near - dir.z * aside
    at.z += dir.z * near + dir.x * aside
    const club = blunt.has(name), blade = w?.kind === 'melee' && !club, saw = name === 'Chainsaw', spread = w?.kind === 'spread'
    // A blast says where it struck only for the one a rocket went into.
    const much = e.name === 'blast' ? (e.spot ? 2 : 1.1) : e.name === 'snap' ? 0.25 : club ? 0.5 : spread ? 1.5 : 1
    // A swung blade carries its spray sideways.
    const swept = blade && !saw ? V(-dir.z, 0.1, dir.x).multiplyScalar(Math.random() < 0.5 ? -1.6 : 1.6) : V(0, 0, 0)
    const night = this.unlit(at)
    bleed(this.puffs, { at, dir, floor: e.y, much, head, shell: spread, kill: !!e.kill, swept, night })
    if (saw && Math.random() > 0.25) return
    // It lands behind them, drawn out along the way it flew.
    const reach = 0.5 + Math.random() * (spread || head ? 1.5 : 0.9)
    const sx = e.x + dir.x * reach + swept.x * 0.4 + wobble(0.3), sz = e.z + dir.z * reach + swept.z * 0.4 + wobble(0.3)
    if (Math.random() < 0.75)
      this.after(0.28 + reach * 0.1, () => this.onGround(stain(night), { x: sx, y: e.y, z: sz, size: (0.45 + 0.4 * Math.random()) * much ** 0.5, life: 60, dry: 40, look: club ? mark.drops : mark.smear, alpha: 0.88, lie: dir, turn: wobble(0.5), long: club ? 1 : 1.3 }))
    // Close to a wall, it hits the wall.
    if (this.walls++ > 1 || p.inside || (!head && !spread && Math.random() < 0.5)) return
    this.ray.set(at, dir)
    this.ray.far = 3
    const wall = this.ray.intersectObjects(city.collision, false)[0]
    if (!wall?.face) return
    const n = wall.face.normal.clone().transformDirection(wall.object.matrixWorld)
    if (n.dot(dir) > 0) n.negate()
    const spot = wall.point.clone().addScaledVector(n, 0.008)
    this.after(0.05 + wall.distance * 0.06, () => this.scars.stamp(stain(night), { x: spot.x, y: spot.y, z: spot.z, n, size: (0.5 + wall.distance * 0.16) * much ** 0.5, life: 90, dry: 50, look: mark.splat, alpha: 0.9, turn: turn() }))
  }
  private fall(e: Sfx, sim: Simulation) {
    const s = this.stand!
    if (dist(e, s.p) > 70) return
    this.pooled.add(e.id)
    const m = this.body(e, sim), size = m?.kind === 'gorger' ? 3.2 : m?.kind === 'heavy' ? 1.9 : m?.kind === 'crawler' ? 1.1 : 1.5
    // Where it comes to rest: one thrown high is longer on its way (src/falls.ts).
    this.after(Math.max(1, 0.7 + 0.2 * (m?.fell?.up ?? 0)), () => this.onGround(stain(this.unlit(V(m?.x ?? e.x, m?.y ?? e.y, m?.z ?? e.z))), { x: (m?.x ?? e.x) + wobble(0.3), y: m?.y ?? e.y, z: (m?.z ?? e.z) + wobble(0.3), size: size * (0.85 + 0.4 * Math.random()), from: 0.18, spread: 7, life: pools.life, keep: true, dry: pools.dry, look: mark.pool, alpha: 0.95, turn: turn(), long: 0.8 + 0.3 * Math.random() }))
  }

  // ---- Explosions ----
  private explode(e: Sfx, sim: Simulation, p: Player, city: Downtown, room?: T.Mesh) {
    if (launcher(e.name)) return this.pierce(e, sim, p, city, room)
    const k = (arms(e.name)?.radius ?? 9) / 9, far = Math.max(1, dist(e, p)), at = V(e.x, e.y + 0.8, e.z)
    const ground = this.floor(e.x, e.y, e.z)
    if (e.name === flareGun) return this.star(at, k)
    if (e.name === 'Molotov') return this.splash(at, ground)
    if (e.name === rocket) return this.bloom(at, ground, far)
    this.shake = Math.max(this.shake, Math.min(1, (e.name === 'Fireworks' ? 2 : 5) * k / far))
    if (!p.inside && !sim.state.players[e.id]?.inside) {
      // Windows at the reach of the bang, the farther ones a moment later.
      const out = this.openings.blast(at, 13 * k, city)
      out.slice(0, 10).forEach((pane, i) => this.after(0.02 + pane.at.distanceTo(at) / 340, () => this.cascade(pane, i < 4 ? 6 : 3)))
    }
    if (e.name === 'Fireworks') return this.show(at)
    this.flare(at, 0xffa050, 1800 * k * k, 9)
    // The flash, and the front that runs out ahead of the sound.
    this.puffs.emit(0xfff0d0, { ...at, size: 7 * k, life: 0.09, look: look.star, mode: glow, roll: turn(), r: 2.5, g: 2.5, b: 2.5 })
    this.puffs.emit(0xffb060, { ...at, size: 10 * k, life: 0.2, look: look.glow, mode: glow, alpha: 0.8 })
    // After dark it would stand out like a bubble.
    this.puffs.emit(0xfff2dc, { ...at, size: 1.5 * k, grow: 11, life: 0.22, look: look.ring, mode: glow, alpha: 0.09 * (1 - 0.85 * this.night) })
    this.scars.stamp(0xffe8c8, { x: e.x, y: ground + 0.05, z: e.z, n: this.slope(e.x, ground, e.z, 1.5), size: 15 * k, from: 0.1, spread: 0.3, life: 0.36, look: mark.ripple, add: 1, alpha: 0.2 })
    // Fire that rolls out, slows against the air and goes to smoke.
    this.spray(16, flames, (i) => {
      const v = V(wobble(2), Math.random() * 1.3 - 0.15, wobble(2)).normalize().multiplyScalar((5 + 8 * Math.random()) * k)
      return { ...at, vx: v.x, vy: v.y, vz: v.z, size: (1 + 0.9 * Math.random()) * k, grow: 2.6, life: 0.42 + 0.45 * Math.random(), look: look.smoke + (i % 3), mode: fire, drag: 4.4, fall: -2.4, roll: turn(), spin: wobble(2.4) }
    })
    this.spray(19, [0x1b1715, 0x292421, 0x383330], (i) => {
      const a = turn(), out = (1 + 4 * Math.random()) * k
      return { x: at.x + wobble(k), y: at.y + Math.random() * k, z: at.z + wobble(k), vx: Math.cos(a) * out, vy: (1.4 + 4.6 * Math.random()) * k, vz: Math.sin(a) * out, size: 2 * k, grow: 3.1, life: 4 + 3.5 * Math.random(), look: look.smoke + (i % 3), alpha: 0.78, drag: 1.7, fall: -0.4, roll: turn(), spin: wobble(0.6), wind: 0.9, rise: 0.07 }
    })
    // Dust driven along the street.
    this.spray(16, 0xa89f90, (i) => {
      const a = turn(), out = (6 + 6 * Math.random()) * k
      return { x: at.x, y: ground + 0.25, z: at.z, vx: Math.cos(a) * out, vy: 0.35, vz: Math.sin(a) * out, size: 0.8 * k, grow: 3.6, life: 1.2 + 0.9 * Math.random(), look: look.smoke + (i % 3), alpha: 0.4, drag: 2.7, roll: turn(), spin: wobble(1), wind: 1, rise: 0.05 }
    })
    this.spray(34, [0xffb050, 0xff7a28, 0xffd890], () => {
      const v = V(wobble(2), Math.random() * 1.4, wobble(2)).normalize().multiplyScalar((5 + 15 * Math.random()) * k ** 0.5)
      return { ...at, vx: v.x, vy: v.y, vz: v.z, size: 0.035, streak: 0.03, life: 0.7 + 1.5 * Math.random(), look: look.spark, mode: glow, drag: 0.9, fall: 9.8, floor: ground, bounce: 0.3, r: 3, g: 3, b: 3 }
    })
    this.scraps(at, 22, 15 * k ** 0.5, 0x4a4238, 0.15, V(0, 1, 0))
    this.onGround(0xffffff, { x: e.x, y: ground, z: e.z, size: 5.2 * k, life: 110, look: mark.scorch, alpha: 0.95, turn: turn() }, 1.4)
  }
  // A rocket goes in. Faster and harder than a bomb left to burn down: a white flash,
  // fingers of whatever it struck thrown back the way it came, and black smoke after
  // it. The run says what it struck and how far that was off the ground; the way it
  // was coming gives the height, and a ray the wall.
  private pierce(e: Sfx, sim: Simulation, p: Player, city: Downtown, room?: T.Mesh) {
    const k = (arms(e.name)?.radius ?? 5) / 5.5, far = Math.max(1, dist(e, p)), wind = p.inside ? 0 : 1
    const way = V(0, 0, 0), point = V(e.x, e.y + 0.8, e.z)
    let best = 3
    for (const r of this.rockets.values()) {
      const x = e.x - r.at.x, z = e.z - r.at.z, flat = Math.hypot(r.way.x, r.way.z), on = flat > 0.05 ? (x * r.way.x + z * r.way.z) / flat ** 2 : 0
      const off = Math.hypot(x - r.way.x * on, z - r.way.z * on)
      if (off >= best || on < -1) continue
      best = off
      way.copy(r.way)
      point.y = Math.max(e.y, flat > 0.05 ? r.at.y + r.way.y * on : e.y)
    }
    if (!way.lengthSq()) {
      // Not seen on its way: from whoever fired it.
      const q = sim.state.players[e.id] ?? p
      way.set(e.x - q.x, e.y - q.y, e.z - q.z).normalize()
      if (!way.lengthSq()) way.set(0, -1, 0)
    }
    this.shake = Math.max(this.shake, Math.min(1, (6 * k) / far))
    const pool = p.inside ? undefined : waterAt(sim, e.x, e.z)
    if (pool && point.y < pool.y + 0.4) return this.plume(point.setY(pool.y), k)
    this.ray.set(point.clone().addScaledVector(way, -1.2), way)
    this.ray.far = 2.4
    const hit = room ? this.ray.intersectObject(room, false)[0] : this.ray.intersectObjects(city.collision, false)[0]
    const ground = this.floor(e.x - way.x * 0.8, point.y, e.z - way.z * 0.8), low = point.y - ground < 1.6
    const car = p.inside ? undefined : sim.state.vehicles.find((v) => Math.abs(v.x - e.x) < 9 && Math.abs(v.z - e.z) < 9 && hullGap(v, e.x, e.z) < 0.3 && point.y < v.y + 5)
    const n = V(0, 1, 0)
    if (hit?.face && !car) {
      n.copy(hit.face.normal).transformDirection(hit.object.matrixWorld)
      if (n.dot(way) > 0) n.negate()
    } else if (car || !low) n.copy(way).negate().add(V(0, 0.35, 0)).normalize()
    const wall = !!hit && n.y < 0.7 && !car, made: Surface = car ? 'metal' : room ? (wall ? 'plaster' : 'concrete') : wall ? wallSurface(hit) : this.under(e.x, point.y, e.z, city)
    const stuff = struck[made], at = point.clone().addScaledVector(n, 0.4)
    if (!p.inside) {
      const out = this.openings.blast(at, 15 * k, city)
      out.slice(0, 10).forEach((pane, i) => this.after(0.02 + pane.at.distanceTo(at) / 340, () => this.cascade(pane, i < 4 ? 6 : 3)))
    }
    this.flare(at.clone().addScaledVector(n, 0.8), 0xffc890, 1200 * k * k, 15)
    this.puffs.emit(0xfffaf0, { ...at, size: 8.5 * k, life: 0.07, look: look.star, mode: glow, roll: turn(), r: 3, g: 3, b: 3 })
    this.puffs.emit(0xffc078, { ...at, size: 12 * k, life: 0.15, look: look.glow, mode: glow, alpha: 0.9 })
    this.puffs.emit(0xfff2dc, { ...at, size: 1.2 * k, grow: 14, life: 0.15, look: look.ring, mode: glow, alpha: 0.07 * (1 - 0.85 * this.night) })
    if (low) this.scars.stamp(0xffe8c8, { x: e.x, y: ground + 0.05, z: e.z, n: this.slope(e.x, ground, e.z, 1.5), size: 17 * k, from: 0.08, spread: 0.24, life: 0.3, look: mark.ripple, add: 1, alpha: 0.2 })
    // Anywhere on the side it came from.
    const away = (up: number) => {
      const v = V(wobble(2), wobble(2), wobble(2)).normalize()
      if (v.dot(n) < 0) v.reflect(n)
      return v.addScaledVector(n, up).normalize()
    }
    this.spray(15, flames, (i) => {
      const v = away(0.5).multiplyScalar((7 + 15 * Math.random()) * k)
      return { ...at, vx: v.x, vy: v.y, vz: v.z, size: (0.8 + 0.8 * Math.random()) * k, grow: 2.7, life: 0.2 + 0.34 * Math.random(), look: look.smoke + (i % 3), mode: fire, drag: 6, fall: -2, roll: turn(), spin: wobble(3) }
    })
    // Seven fingers of dirt or stone, each drawn out along its own way.
    const fingers = Math.max(4, this.puffs.many(7))
    for (let i = 0; i < fingers; i++) {
      const v = away(0.55), speed = (15 + 14 * Math.random()) * k ** 0.5
      for (let j = 0; j < 4; j++) {
        const fast = speed * (1 - 0.2 * j)
        this.puffs.emit(stuff.dust[(i + j) % 2], { ...at.clone().addScaledVector(v, 0.3), vx: v.x * fast, vy: v.y * fast, vz: v.z * fast, size: (0.3 + 0.2 * j) * k, grow: 3, life: 0.9 + 0.7 * Math.random() + 0.2 * j, look: j ? look.smoke + (j % 3) : look.grit, alpha: 0.75 - 0.1 * j, drag: 3.1, fall: 4.5 - j, roll: turn(), spin: wobble(1.2), wind: 0.5 * wind })
      }
    }
    this.spray(17, [0x0e0c0b, 0x1c1816, 0x2b2623], (i) => {
      const v = away(0.3).multiplyScalar((2 + 7 * Math.random()) * k)
      return { ...at, vx: v.x, vy: v.y + 1.6 * Math.random(), vz: v.z, size: 1.3 * k, grow: 3.4, life: 3.4 + 3 * Math.random(), look: look.smoke + (i % 3), alpha: 0.84, drag: 2.4, fall: -0.5, roll: turn(), spin: wobble(0.7), wind: 0.9 * wind, rise: 0.04, floor: ground + 0.2, bounce: 0.1 }
    })
    if (low)
      this.spray(16, [...stuff.dust, 0xa89f90], (i) => {
        const a = turn(), out = (9 + 9 * Math.random()) * k
        return { x: at.x, y: ground + 0.3, z: at.z, vx: Math.cos(a) * out, vy: 1.6, vz: Math.sin(a) * out, size: 0.7 * k, grow: 3.4, life: 1.1 + 0.9 * Math.random(), look: look.smoke + (i % 3), alpha: 0.42, drag: 3, fall: -0.4, roll: turn(), spin: wobble(1), wind, rise: 0.04, floor: ground }
      })
    // What comes down a wall afterwards.
    else if (wall) this.spray(8, stuff.dust, (i) => ({ x: point.x + wobble(1.4), y: point.y - 0.3 * Math.random(), z: point.z + wobble(1.4), vx: n.x * 1.4 + wobble(0.8), vy: -1 * Math.random(), vz: n.z * 1.4 + wobble(0.8), size: 0.5, grow: 3.4, life: 1.6 + Math.random(), look: look.smoke + (i % 3), alpha: 0.5, drag: 1, fall: 2.4, roll: turn(), wind, rise: 0.12, floor: ground + 0.2, bounce: 0.1 }))
    this.spray(car ? 60 : 44, [0xfff0c0, 0xffb050, 0xff7a28], () => {
      const v = away(0.35).multiplyScalar((9 + 26 * Math.random()) * k ** 0.5)
      return { ...at, vx: v.x, vy: v.y, vz: v.z, size: 0.03, streak: 0.026, life: 0.4 + 1.1 * Math.random(), look: look.spark, mode: glow, drag: 1, fall: 9.8, floor: ground, bounce: 0.32, r: 3, g: 3, b: 3 }
    })
    // What comes up out of a road is darker than its dust.
    this.scraps(at, 20, 17 * k ** 0.5, made === 'concrete' && !wall && !room ? struck.asphalt.chip : stuff.chip, 0.13, n)
    this.scraps(at, 8, 20 * k ** 0.5, 0x26241f, 0.08, n)
    // It stays hot for a moment, and smokes for a good while.
    const spot = point.clone().addScaledVector(n, 0.012)
    if (hit && !car) {
      const lie = { ...hit.point.clone().addScaledVector(n, 0.012), n }
      this.scars.stamp(0xffffff, { ...lie, size: 4.4 * k, life: 110, look: mark.scorch, alpha: 0.95, turn: turn() })
      if (wall) this.scars.stamp(stuff.stain, { ...lie, size: 1.3 * k, life: 110, look: made === 'brick' ? mark.brick : mark.hole, turn: turn() })
      this.scars.stamp(0xff6a20, { ...lie, size: 1.5 * k, life: 1.8, look: mark.ember, add: 1, turn: turn() })
    } else this.onGround(0xffffff, { x: e.x, y: ground, z: e.z, size: (car ? 5.4 : 4.6) * k, life: 110, look: mark.scorch, alpha: low ? 0.95 : 0.5, turn: turn() }, 1.4)
    for (let i = 0; i < 7; i++)
      this.after(0.5 + i * 0.45, () => this.puffs.emit(0x2b2622, { x: spot.x + wobble(0.4), y: spot.y + 0.1, z: spot.z + wobble(0.4), vx: n.x * 0.5 + wobble(0.3), vy: 1.1, vz: n.z * 0.5 + wobble(0.3), size: 0.45, grow: 4.4, life: 2.8, look: look.smoke + (i % 3), alpha: 0.46 - 0.05 * i, drag: 0.5, roll: turn(), spin: wobble(0.6), wind: 1.1 * wind, rise: 0.18 }))
  }
  // Into water: no fire to speak of, but a white column that falls back.
  private plume(at: T.Vector3, k: number) {
    const { dust, stain } = struck.water
    this.flare(at.clone().setY(at.y + 0.6), 0xffe0b8, 500 * k, 16)
    this.puffs.emit(0xfff0d8, { x: at.x, y: at.y + 0.4, z: at.z, size: 4 * k, life: 0.08, look: look.star, mode: glow, roll: turn() })
    this.spray(34, dust, (i) => {
      const tall = i % 3 > 0, a = turn(), out = (tall ? 0.5 + Math.random() : 3 + 4 * Math.random()) * k
      return { ...at, vx: Math.cos(a) * out, vy: (tall ? 8 + 11 * Math.random() : 3 + 3 * Math.random()) * k, vz: Math.sin(a) * out, size: 0.6 * k, grow: 3.6, life: 1.3 + 0.8 * Math.random(), look: i % 2 ? look.spray : look.smoke + (i % 3), alpha: 0.7, drag: 0.5, fall: 9.8, roll: turn(), spin: wobble(1), wind: 0.3, floor: at.y, bounce: 0.05 }
    })
    for (const [size, wait] of [[7, 0], [11, 0.25], [15, 0.6]]) this.after(wait, () => this.scars.stamp(stain, { x: at.x, y: at.y + 0.03, z: at.z, size: size * k, from: 0.1, spread: 1.6, life: 2.2, look: mark.ripple, alpha: 0.5 }))
  }
  // A bottle of petrol: glass, a low sheet of flame, little smoke and no bang.
  private splash(at: T.Vector3, ground: number) {
    this.flare(at, 0xff8a38, 260, 5)
    this.shake = Math.max(this.shake, 0.25 / Math.max(1, dist(at, this.stand!.p) / 4))
    this.scraps(at, 9, 5, 0x7d9a78, 0.045, V(0, 1, 0))
    this.puffs.emit(0xff9a48, { ...at, size: 5, life: 0.25, look: look.glow, mode: glow, alpha: 0.7 })
    this.spray(22, flames, (i) => {
      const a = turn(), out = 2 + 6 * Math.random()
      return { x: at.x, y: ground + 0.35, z: at.z, vx: Math.cos(a) * out, vy: 0.9 + 1.6 * Math.random(), vz: Math.sin(a) * out, size: 0.75 + 0.6 * Math.random(), grow: 1.9, life: 0.45 + 0.45 * Math.random(), look: i % 2 ? look.flame + (i % 3) : look.smoke + (i % 3), mode: fire, drag: 3.2, fall: -1.4, roll: i % 2 ? wobble(0.6) : turn() }
    })
    this.spray(5, 0x26211d, (i) => ({ x: at.x + wobble(2), y: at.y + 0.6, z: at.z + wobble(2), vx: wobble(1), vy: 1.9, vz: wobble(1), size: 0.9, grow: 3.4, life: 2.4 + Math.random(), look: look.smoke + (i % 3), alpha: 0.5, drag: 0.6, roll: turn(), spin: wobble(0.6), wind: 1.2, rise: 0.25 }))
    this.sparks(at, 14, 6, 0xffb050, 0.9)
  }
  // A signal flare goes to pieces in magnesium red and burns itself out.
  private star(at: T.Vector3, k: number) {
    this.flare(at, 0xff5040, 420 * k * k, 3.2)
    this.shake = Math.max(this.shake, 1.2 * k / Math.max(1, dist(at, this.stand!.p)))
    this.puffs.emit(0xff6a58, { ...at, size: 6 * k, life: 0.16, look: look.star, mode: glow, roll: turn(), r: 2, g: 2, b: 2 })
    this.puffs.emit(magnesium, { ...at, size: 5 * k, life: 1.3, look: look.glow, mode: glow, alpha: 0.9 })
    this.spray(9, 0xff8a7c, (i) => ({ ...at, vx: wobble(5), vy: 1 + 2 * Math.random(), vz: wobble(5), size: 0.9 * k, grow: 2.2, life: 0.55, look: look.smoke + (i % 3), mode: fire, drag: 4, roll: turn() }))
    this.sparks(at, 34, 10, [0xff4634, 0xff8a70, 0xffd0c4], 1.5)
    this.spray(8, 0xb9a09a, (i) => ({ ...at, vx: wobble(3), vy: 1.2 * Math.random() + 0.6, vz: wobble(3), size: 1.1 * k, grow: 3.2, life: 3, look: look.smoke + (i % 3), alpha: 0.42, drag: 1.4, roll: turn(), spin: wobble(0.6), wind: 1.2, rise: 0.12 }))
    this.onGround(0xffffff, { x: at.x, y: at.y - 0.8, z: at.z, size: 2.4 * k, life: 70, look: mark.scorch, alpha: 0.8, turn: turn() })
  }
  // A box of fireworks: it goes up on the ground, and the shells go up after it.
  private show(at: T.Vector3) {
    this.flare(at, 0xffc080, 700, 6)
    this.puffs.emit(0xffe6c0, { ...at, size: 6, life: 0.13, look: look.star, mode: glow, roll: turn(), r: 2, g: 2, b: 2 })
    this.spray(8, flames, (i) => ({ ...at, vx: wobble(9), vy: 1.5 + 3 * Math.random(), vz: wobble(9), size: 1.1, grow: 2.2, life: 0.45, look: look.smoke + (i % 3), mode: fire, drag: 4, roll: turn() }))
    this.spray(9, 0xb5b0aa, (i) => ({ ...at, vx: wobble(5), vy: 1 + 1.6 * Math.random(), vz: wobble(5), size: 1.3, grow: 3, life: 3.2, look: look.smoke + (i % 3), alpha: 0.45, drag: 1.5, roll: turn(), spin: wobble(0.6), wind: 1.2, rise: 0.12 }))
    const first = sets[Math.floor(Math.random() * sets.length)]
    this.shell(at, first, 46, 13)
    this.onGround(0xffffff, { x: at.x, y: at.y - 0.8, z: at.z, size: 3.4, life: 70, look: mark.scorch, alpha: 0.85, turn: turn() })
    if (this.stand!.p.inside) return
    for (let i = 0; i < 5; i++) {
      const wait = 0.12 + i * 0.3 + 0.1 * Math.random(), a = turn(), lean = 1.5 + 3.5 * Math.random(), rise = 17 + 9 * Math.random(), climb = 0.72
      this.after(wait, () => this.puffs.emit(0xffd9a0, { ...at, vx: Math.cos(a) * lean, vy: rise, vz: Math.sin(a) * lean, size: 0.09, streak: 0.09, life: climb, look: look.spark, mode: glow, fall: 6, r: 3, g: 3, b: 3 }))
      this.after(wait + climb, () => this.shell(V(at.x + Math.cos(a) * lean * climb, at.y + rise * climb - 3 * climb * climb, at.z + Math.sin(a) * lean * climb), sets[(i + sets.indexOf(first) + 1) % sets.length], 40, 9 + 3 * Math.random()))
    }
  }
  // One rocket of a salvo opens over where it struck: a ball of stars in two
  // colours, a slower heart to it, and gold that weeps down after them.
  private bloom(at: T.Vector3, ground: number, far: number) {
    const tones = sets[Math.floor(Math.abs(at.x * 7.3 + at.z * 3.1)) % sets.length]
    this.shake = Math.max(this.shake, Math.min(0.5, 1.6 / far))
    const low = at.y - ground < 3,
      high = low ? at.clone().setY(ground + 7) : at
    // Its stars are as broad as the eye can still make out from the basket.
    const broad = Math.max(0.09, 0.0034 * far)
    if (low) {
      this.puffs.emit(0xffe6c0, { ...at, size: 4.5, life: 0.1, look: look.star, mode: glow, roll: turn(), r: 2, g: 2, b: 2 })
      this.spray(6, flames, (i) => ({ ...at, vx: wobble(8), vy: 1 + 2 * Math.random(), vz: wobble(8), size: 0.9, grow: 2.2, life: 0.4, look: look.smoke + (i % 3), mode: fire, drag: 4, roll: turn() }))
      this.onGround(0xffffff, { x: at.x, y: at.y - 0.8, z: at.z, size: 2.6, life: 60, look: mark.scorch, alpha: 0.8, turn: turn() })
    }
    this.shell(high, tones, 66, 20, broad)
    this.shell(high, [tones[1]], 18, 9, broad)
    this.puffs.emit(tones[0], { ...high, size: 24, life: 0.8, look: look.glow, mode: glow, alpha: 0.42 })
    this.spray(16, [0xffd27a, 0xffb347], () => {
      const v = V(wobble(2), wobble(2), wobble(2)).normalize().multiplyScalar(5 + 2.5 * Math.random())
      return { ...high, vx: v.x, vy: v.y + 2, vz: v.z, size: broad * 0.7, streak: 0.14, life: 2 + Math.random(), look: look.spark, mode: glow, drag: 1.1, fall: 2.6, floor: ground, r: 2.2, g: 2.2, b: 2.2 }
    })
    this.spray(5, 0xa8a29a, (i) => ({ ...high, vx: wobble(4), vy: wobble(3), vz: wobble(4), size: 1.6, grow: 2.6, life: 2.8, look: look.smoke + (i % 3), alpha: 0.16, drag: 1.5, roll: turn(), spin: wobble(0.5), wind: 1.2 }))
  }
  private shell(at: T.Vector3, tones: number[], n: number, speed: number, broad = 0) {
    this.flare(at, tones[0], 160, 5)
    this.puffs.emit(tones[1], { ...at, size: 2.4, life: 0.16, look: look.star, mode: glow, roll: turn() })
    this.spray(n, tones, () => {
      // Stars leave a shell at one speed: it opens as a ball.
      const v = V(wobble(2), wobble(2), wobble(2)).normalize().multiplyScalar(speed * (0.86 + 0.2 * Math.random()))
      return { ...at, vx: v.x, vy: v.y + 1, vz: v.z, size: broad || 0.07, streak: broad ? 0.13 : 0.075, life: (broad ? 1.5 : 1.1) + 0.6 * Math.random(), look: look.spark, mode: glow, drag: 1.5, fall: 3.2, r: 2.6, g: 2.6, b: 2.6 }
    })
    this.heard.push({ name: 'crackle', at: at.clone(), gain: 0.5 })
  }

  // ---- Jets ----
  private jet(e: Sfx, sim: Simulation) {
    // A rolling stream out of the nozzle along the gun's line.
    const ride = sim.state.vehicles.find((v) => v.driver === e.id)
    if (!ride) return
    const aim = gunAim(ride), c = Math.cos(aim.pitch), dir = V(Math.sin(aim.yaw) * c, Math.sin(aim.pitch), -Math.cos(aim.yaw) * c), from = V(e.x, e.y, e.z)
    // A thin jet that blooms as it goes: small at the nozzle, broad at the end.
    this.spray(7, flames, (i) => {
      const speed = 10 + Math.random() * 2, at = from.clone().addScaledVector(dir, 0.4 + i * 0.25)
      return { ...at, vx: dir.x * speed + wobble(1.6), vy: dir.y * speed + wobble(1.6) + 0.3, vz: dir.z * speed + wobble(1.6), size: 0.16 + i * 0.05, grow: 5, life: 0.62 + Math.random() * 0.15, look: look.smoke + (i % 3), mode: fire, roll: turn(), spin: wobble(5) }
    })
    if (Math.random() < 0.5) {
      const at = from.clone().addScaledVector(dir, 6)
      this.puffs.emit(0x2a2522, { ...at, vx: wobble(1), vy: 0.9, vz: wobble(1), size: 1.2, grow: 3, life: 2.2, look: look.smoke, alpha: 0.5, roll: turn(), wind: 1, rise: 0.15 })
    }
    this.flare(from.clone().addScaledVector(dir, 2), 0xff8a30, 40, 9)
  }
  private hose(e: Sfx, sim: Simulation) {
    // The monitor's stream: a rope of water arcing out along the driver's
    // view and breaking into spray; foam is whiter and falls shorter.
    const q = sim.state.players[e.id]
    if (!q) return
    const c = Math.cos(q.pitch), dir = V(Math.sin(q.yaw) * c, Math.sin(q.pitch), -Math.cos(q.yaw) * c), foam = e.type === 'foam'
    const floor = sim.support(e.x + dir.x * 12, e.z + dir.z * 12, e.y).y + 0.05
    this.spray(11, foam ? 0xf4f6f2 : [0xd4e6ef, 0xa4c2d2], (i) => {
      const speed = (foam ? 11 : 17) + Math.random() * 2
      return { x: e.x + dir.x * (0.3 + i * 0.12), y: e.y + dir.y * (0.3 + i * 0.12), z: e.z + dir.z * (0.3 + i * 0.12), vx: dir.x * speed + wobble(0.8), vy: dir.y * speed + wobble(0.8), vz: dir.z * speed + wobble(0.8), size: foam ? 0.4 : 0.26, grow: foam ? 3 : 4, life: 1.4, look: foam ? look.smoke + (i % 3) : look.spray, alpha: foam ? 0.85 : 0.6, fall: 9.8, roll: turn(), floor, bounce: 0.12 }
    })
  }

  // ---- Things that burn, blink and lie about ----
  private blaze(sim: Simulation, p: Player, camera: T.PerspectiveCamera, dt: number) {
    const eye = camera.position, near = (a: { x: number; z: number }) => Math.hypot(a.x - eye.x, a.z - eye.z)
    const fires = p.inside ? [] : (sim.state.fires ?? []).filter((f) => near(f) < 260)
    fires.sort((a, b) => near(a) - near(b))
    const shown = new Set<string>()
    let first = true
    this.hearth = undefined
    // Burning ground, nearest first and capped for phones.
    for (const f of fires.slice(0, 10) as Fire[]) {
      shown.add(f.id)
      let b = this.burning.get(f.id)
      if (!b) {
        this.burning.set(f.id, (b = { age: 0, owed: 0, soot: 0 }))
        this.onGround(0xffffff, { x: f.x, y: f.y, z: f.z, size: f.r * 2.5, from: 0.3, spread: 2.5, life: f.left + 70, look: mark.scorch, alpha: 0.9, turn: turn() }, 1)
      }
      b.age += dt
      const hot = f.kind === 'thermite', d = near(f), fade = Math.min(1, f.left / 2.5)
      // It runs out from where it landed, and draws in as it dies.
      const r = f.r * Math.min(1, 0.3 + b.age * 1.2) * (0.45 + 0.55 * fade)
      const flick = 0.7 + 0.3 * noise(this.time * 6, f.x, 3) + 0.25 * noise(this.time * 13, f.z, 4)
      const y = f.y + 0.03
      this.scars.now(hot ? 0xffb060 : 0xff6418, { x: f.x, y, z: f.z, n: this.slope(f.x, f.y, f.z), size: r * 2.9, look: mark.ember, add: 1, alpha: 0.55 * flick * fade, turn: f.x })
      this.puffs.now(hot ? 0xffd9a0 : 0xff7a2c, { x: f.x, y: f.y + 0.5, z: f.z, size: r * 3.4, look: look.glow, mode: glow, alpha: (hot ? 0.3 : 0.13) * flick * fade })
      if (hot) this.puffs.now(0xfff4dc, { x: f.x, y: f.y + 0.2, z: f.z, size: r * 0.9, look: look.star, mode: glow, alpha: 0.9 * flick, roll: this.time * 1.7, r: 2, g: 2, b: 2 })
      if (first) {
        first = false
        const most = (hot ? 46 : 22) * f.r * fade,
          power = most * flick,
          at = V(f.x, f.y + 0.9, f.z),
          hue = hot ? 0xffd0a0 : 0xff8030
        // As it dies the picture is made again, a few times and no more.
        if (d < 120) this.hearth = { key: f.id + Math.ceil(fade * 4), at, hue, power: most * 0.97 }
        if (this.burst.intensity < power * 1.3) {
          this.burst.position.copy(at)
          this.burst.color.setHex(hue)
          this.burst.intensity = power
        }
      }
      // Fewer, larger tongues far off.
      // Tongues gather round a few hearts, tallest in the middle of each, so
      // the pool burns as one fire and not as a row of candles.
      const hearts = Math.min(7, 2 + Math.round(f.r * 1.3)), reach = 1 + d / 45, spot = (k: number) => {
        const i = Math.floor(Math.random() * hearts), a = i * 2.4 + f.x, q = Math.sqrt((i + 0.25) / hearts) * r * 0.85
        const u = turn(), v = (Math.random() + Math.random()) * 0.24 * r * k
        return { x: f.x + Math.cos(a) * q + Math.cos(u) * v, y, z: f.z + Math.sin(a) * q + Math.sin(u) * v, q: (v / (0.48 * r)) * (0.7 + 0.3 * noise(this.time * 1.7, i, 9)) }
      }
      b.owed += (dt * Math.min(64, 20 * f.r + 10) * this.puffs.rich * fade) / reach
      while (b.owed > 1) {
        b.owed--
        const s = spot(0.95), tall = (0.75 + 0.7 * Math.random()) * (1.35 - 0.8 * s.q) * Math.sqrt(reach) * (hot ? 1.1 : 1.35)
        const n = Math.floor(Math.random() * 3)
        // Low rolling fire at the feet joins the tongues up.
        if (Math.random() < 0.4) this.puffs.emit(flames[n], { x: s.x, y: s.y + 0.16, z: s.z, vx: wobble(0.5), vy: 0.35, vz: wobble(0.5), size: 0.55 * Math.sqrt(reach), grow: 1.5, life: 0.4 + 0.25 * Math.random(), look: look.smoke + n, mode: fire, alpha: 0.6, roll: turn(), spin: wobble(1.2), rise: 0.25, wind: 0.6 })
        this.puffs.emit(hot ? 0xfff2e0 : flames[n], {
          x: s.x, y: s.y + tall * 0.36, z: s.z, vx: wobble(0.3), vy: 0.5 + 0.7 * Math.random(), vz: wobble(0.3), size: tall, grow: 1.2, life: 0.42 + 0.35 * Math.random(),
          look: look.flame + n, mode: fire, roll: wobble(0.35), spin: wobble(0.7), wind: 0.8, rise: 0.12, fall: -1.2,
        })
        if (Math.random() < 0.16) this.puffs.emit(0xffa040, { ...s, y: s.y + 0.4, vx: wobble(0.9), vy: 1.6 + 2 * Math.random(), vz: wobble(0.9), size: 0.018, streak: 0.03, life: 0.9 + Math.random(), look: look.spark, mode: glow, wind: 1.6, fall: -0.4, r: 3, g: 3, b: 3 })
      }
      b.soot += (dt * (hot ? 6 : 4.5) * this.puffs.rich * fade) / reach
      while (b.soot > 1) {
        b.soot--
        const s = spot(0.7)
        this.puffs.emit(hot ? 0xd6d2cc : 0x221d1a, { x: s.x, y: s.y + 1.2, z: s.z, vx: wobble(0.4), vy: 1.7, vz: wobble(0.4), size: 0.6 * f.r ** 0.5 * reach ** 0.5, grow: 4, life: 2.8 + Math.random(), look: look.smoke + Math.floor(Math.random() * 3), alpha: hot ? 0.4 : 0.42, drag: 0.25, roll: turn(), spin: wobble(0.6), wind: 1.5, rise: 0.25 })
      }
    }
    for (const id of this.burning.keys()) if (!shown.has(id)) this.burning.delete(id)
    // Burning infected carry their flames with them.
    let n = 0
    for (const m of sim.active ?? sim.state.zombies) {
      if (!m.burn || m.hp <= 0 || m.inside !== p.inside || near(m) > 120) continue
      if (Math.random() < dt * 16) this.puffs.emit(flames[n % 3], { x: m.x + wobble(0.35), y: m.y + (m.kind === 'crawler' ? 0.3 : 0.5 + Math.random()), z: m.z + wobble(0.35), vy: 1.4, size: 0.45, grow: 1.3, life: 0.45, look: look.flame + (n % 3), mode: fire, roll: wobble(0.4), wind: 0.8 })
      if (++n >= 30) break
    }
  }
  // Alarm strobes and hazard lights, timed to the simulation clock.
  // A fire alarm's strobes flash white once a second with a red beacon
  // turning above them; a car alarm blinks its four amber hazards.
  private signal(sim: Simulation, p: Player, camera: T.Camera) {
    if (p.inside) return
    const eye = camera.position, t = sim.state.tick / 60
    const lamp = (color: number, x: number, y: number, z: number, size: number, alpha = 1) => this.puffs.now(color, { x, y, z, size, look: look.glow, mode: glow, alpha })
    for (const l of sim.state.lures ?? []) {
      if (l.kind === 'crackers') this.crackle(l)
      if (l.kind === 'bells' || l.kind === 'speaker' || l.kind === 'show' || l.kind === 'launch' || l.kind === 'bomb' || l.kind === 'crackers' || Math.hypot(l.x - eye.x, l.z - eye.z) > 320) continue
      if (l.kind === 'alarm') {
        if (t % 1 < 0.08) {
          for (const s of [-1.2, 1.2]) lamp(0xffffff, l.x + s, l.y + 2.7, l.z, 2.6)
          this.flare(V(l.x, l.y + 2.7, l.z), 0xffffff, 30)
        }
        // The beacon sweeps: bright when its reflector faces the viewer.
        lamp(0xff2a1c, l.x, l.y + 3.4, l.z, 1.4, 0.25 + 0.75 * Math.max(0, Math.sin(t * Math.PI * 2 * 1.5)) ** 4)
      } else if (l.kind === 'flare') {
        // A road flare sputters red on the ground.
        lamp(0xff3020, l.x, l.y + 0.25, l.z, 2.2, 0.65 + 0.35 * noise(this.time * 11, l.x, 2))
        lamp(0xff8a60, l.x, l.y + 0.12, l.z, 0.9)
        if (Math.random() < 0.25) this.puffs.emit(0xb9a9a2, { x: l.x, y: l.y + 0.4, z: l.z, vx: wobble(0.3), vy: 0.7, vz: wobble(0.3), size: 0.25, grow: 5, life: 2, look: look.smoke, alpha: 0.4, roll: turn(), wind: 1, rise: 0.1 })
      } else {
        const car = sim.state.vehicles.find((v) => 'car:' + v.id === l.id)
        if (!car || t % 0.66 >= 0.36) continue
        const s = Math.sin(car.yaw), c = Math.cos(car.yaw), at = (side: number, ahead: number) => ({ x: car.x + side * c + ahead * s, z: car.z + side * s - ahead * c })
        for (const [side, ahead] of [[-0.82, 2.2], [0.82, 2.2], [-0.82, -2.25], [0.82, -2.25]]) {
          const { x, z } = at(side, ahead)
          lamp(0xffa21a, x, car.y + 0.78, z, 0.7)
          // Its headlamps go with them, and all of it falls on the road.
          if (ahead > 0) lamp(0xfff1d0, x, car.y + 0.7, z, 1.1, 0.8)
        }
        for (const ahead of [3.4, -3.3]) {
          const { x, z } = at(0, ahead)
          this.scars.now(ahead > 0 ? 0xffc070 : 0xff9a20, { x, y: car.y + 0.03, z, n: this.slope(x, car.y, z), size: 4.2, look: mark.ember, add: 1, alpha: 0.4, turn: ahead })
        }
      }
    }
  }
  // Where some of them kneel over a body nobody here saw fall, the street has been
  // bled on all the same: a pool, what was dragged out of it, and drops.
  private meals(sim: Simulation, p: Player, dt: number) {
    if ((this.looked -= dt) > 0 || p.inside) return
    this.looked = 0.5
    for (const m of sim.active ?? sim.state.zombies) {
      if (!m.meal || m.meal === 'you' || m.hp <= 0 || this.pooled.has(m.meal)) continue
      const b = sim.state.zombies.find((o) => o.id === m.meal)
      if (!b || b.hp > 0 || b.inside || dist(b, p) > 70) continue
      this.pooled.add(b.id)
      const red = stain(this.unlit(V(b.x, b.y, b.z))),
        // Not all of it spilled this minute.
        old = { life: pools.life, dry: pools.dry, from: 1, spread: 0 }
      this.onGround(red, { x: b.x, y: b.y, z: b.z, ...old, size: 2.6, keep: true, look: mark.pool, alpha: 0.95, turn: turn(), long: 0.85 })
      const way = turn()
      for (let i = 0; i < 3; i++) {
        const a = way + (i ? (i - 1.5) * 1.5 : 0) + Math.PI * Number(i > 0),
          dir = V(Math.sin(a), 0, -Math.cos(a)),
          far = i ? 1.3 : 1.7
        this.onGround(red, { x: b.x + dir.x * far, y: b.y, z: b.z + dir.z * far, ...old, size: i ? 1 : 1.5, look: mark.smear, alpha: 0.88, lie: dir, long: i ? 1.4 : 1.9 })
        this.onGround(red, { x: b.x + dir.x * (far + 1.2), y: b.y, z: b.z + dir.z * (far + 1.2), ...old, size: 0.8, look: mark.drops, alpha: 0.85, turn: turn() })
      }
    }
  }
  // The rest of a box of fireworks: a fountain, and a bang every so often.
  private crackle(l: { x: number; y: number; z: number }) {
    const at = V(l.x, l.y + 0.25, l.z)
    this.spray(1.6, [0xffd27a, 0xffb347, 0xfff0c8], () => ({ ...at, vx: wobble(2.6), vy: 4 + 4 * Math.random(), vz: wobble(2.6), size: 0.035, streak: 0.05, life: 0.6 + 0.5 * Math.random(), look: look.spark, mode: glow, fall: 8, floor: l.y, bounce: 0.3, r: 2.6, g: 2.6, b: 2.6 }))
    if (Math.random() < 0.05) {
      const tones = sets[Math.floor(Math.random() * sets.length)]
      this.shell(V(at.x + wobble(2.4), at.y + 0.4 + 1.2 * Math.random(), at.z + wobble(2.4)), tones, 11, 6)
    }
    if (Math.random() < 0.1) this.puffs.emit(0xb5b0aa, { ...at, vx: wobble(0.8), vy: 1.2, vz: wobble(0.8), size: 0.5, grow: 4, life: 1.8, look: look.smoke, alpha: 0.24, drag: 1, roll: turn(), wind: 1, rise: 0.15 })
  }
  // Foam on the street, burning flare lines, flashing light bars and grill smoke.
  private kits(sim: Simulation, p: Player, camera: T.Camera, dt: number) {
    if (p.inside) return
    const eye = camera.position, close = (a: { x: number; z: number }, d: number) => Math.hypot(a.x - eye.x, a.z - eye.z) < d
    // Foam lies white; spilled fuel a dark, oily sheen.
    for (const [list, color, alpha, most] of [[sim.state.foam, 0xf2f3ee, 0.88, 40], [sim.state.fuel, 0x1d160d, 0.62, 80]] as const)
      for (const f of (list ?? []).filter((f) => close(f, 200)).slice(-most))
        this.scars.now(color, { x: f.x, y: f.y + 0.03, z: f.z, size: f.r * 2.3, look: mark.patch, alpha: alpha * Math.min(1, f.left / 8), turn: f.x * 3 })
    for (const l of sim.state.lines ?? []) {
      if (!close({ x: l.ax, z: l.az }, 260)) continue
      for (let i = 0; i < 6; i++) {
        const u = (i + 0.5) / 6
        this.puffs.now(0xff2a18, { x: l.ax + (l.bx - l.ax) * u, y: l.y + 0.2, z: l.az + (l.bz - l.az) * u, size: 1.6, look: look.glow, mode: glow, alpha: (0.6 + 0.4 * noise(this.time * 11, i, l.ax)) * Math.min(1, l.left / 3) })
      }
      if (Math.random() < dt * 7) this.puffs.emit(0xb9a9a2, { x: (l.ax + l.bx) / 2, y: l.y + 0.5, z: (l.az + l.bz) / 2, vy: 0.6, size: 0.5, grow: 4, life: 2.5, look: look.smoke, alpha: 0.4, roll: turn(), wind: 1, rise: 0.1 })
    }
    for (const v of sim.state.vehicles) {
      if (v.hp <= 0 || !(v.lights || v.grill) || !close(v, 320)) continue
      const s = Math.sin(v.yaw), c = Math.cos(v.yaw)
      if (v.lights) {
        // The city car's lenses and their glow ask one clock (fleetModel.ts).
        if (v.name === 'Police cruiser') for (const g of barGlow(v, eye, this.clock, this.night)) this.puffs.now(g.color, { ...g.at, size: g.size, look: look.glow, mode: glow, alpha: g.alpha })
        else {
          // Red and blue alternate on the light bar about twice a second.
          const red = Math.floor(this.clock * 4) % 2 === 0, side = red ? -0.32 : 0.32
          this.puffs.now(red ? 0xff2020 : 0x2a5cff, { x: v.x + side * c + 0.15 * s, y: v.y + 1.75, z: v.z + side * s - 0.15 * c, size: 1.5, look: look.glow, mode: glow })
        }
      }
      if (v.grill && Math.random() < dt * 10) this.puffs.emit(0x8a8580, { x: v.x - 0.6 * c - 2.1 * s, y: v.y + 1.3, z: v.z - 0.6 * s + 2.1 * c, vx: wobble(0.3), vy: 1.6, vz: wobble(0.3), size: 0.6, grow: 4, life: 4, look: look.smoke + 1, alpha: 0.4, roll: turn(), wind: 1, rise: 0.12 })
    }
  }
  // Magnification against the ordinary 70 degree view.
  private zoom(camera: T.Camera) {
    const fov = (camera as T.PerspectiveCamera).fov
    return fov ? Math.tan((35 * Math.PI) / 180) / Math.tan((fov * Math.PI) / 360) : 1
  }
  private lined = new Map<string, T.Vector3>()
  // Belts are linked four ball to one tracer. Each tracer rides its round in
  // the simulation, so it ends exactly where the round strikes.
  private trace(sim: Simulation, p: Player, camera: T.Camera) {
    const now = new Set<string>(), zoom = this.zoom(camera), eye = camera.getWorldPosition(V(0, 0, 0))
    for (const b of sim.state.shots) {
      if (b.name !== mountedGun || b.inside !== p.inside) continue
      now.add(b.id)
      const head = V(b.x, b.y, b.z)
      let from = this.lined.get(b.id)
      if (!from && !this.belt.has(b.id) && this.rounds++ % 4 === 0) this.lined.set(b.id, (from = head.clone()))
      if (!from) continue
      const back = V(b.vx, b.vy, b.vz).normalize(), length = Math.max(0.1, Math.min(streakLength, head.distanceTo(from)))
      const tail = head.clone().addScaledVector(back, -length), middle = head.distanceTo(eye) / zoom
      const width = Math.max(0.03, middle * minWidth)
      this.puffs.line(0xff4d1c, tail, head, width * 5, 0.5)
      this.puffs.line(0xffd8a0, tail, head, width * 2, 1)
      this.puffs.now(0xff6a2e, { ...head, size: Math.max(0.35, middle * 0.011), look: look.glow, mode: glow, r: 2, g: 2, b: 2 })
    }
    for (const id of this.lined.keys()) if (!now.has(id)) this.lined.delete(id)
    this.belt = now
  }
}
