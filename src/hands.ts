import * as T from 'three'
import { arsenalReady, type Pivot } from './arsenal'
import { armoury, cheek } from './arsenalShade'
import { loads, palmX, type Carry } from './carry'
import { Coated } from './coatings'
import { contactShade, movingShade, ownShade } from './contactShade'
import { rake, supportFits, supportOffset, type Fit, type SupportFit } from './fit'
import { MuzzleFlash } from './flash'
import { twin } from './shaders'
import { flexible } from './flex'
import { armor, model } from './gear'
import { glove } from './gloves'
import { Handling, type Cue } from './handling'
import { bazooka, launcher } from './launchers'
import { ImagerScreen } from './imagerScreen'
import { kinds, still, type Move } from './reloads'
import { sightOf } from './sights'
import { styles } from './strikes'
import { thrown, weapons, type Player, type Sfx } from './sim'

// The item in hand, both gloves and what they do to it. src/handling.ts says
// how everything moves; this puts it on the models.

// Which mesh does a job, by the name a model gives it, best first.
const stands: Record<string, string[]> = {
  mag: ['mag', 'load'], action: ['motion'], bolt: ['bolt', 'motion'], pump: ['pump', 'motion'],
}
// How far each part goes at full travel.
const slide: Record<string, number> = { Pistol: 0.034, Rifle: 0.05, 'Nail gun': 0.012 }
const pumpTravel = 0.078, boltTravel = 0.075
// Handguns with the left hand laid over the right: always, or once aimed.
const cupped: Record<string, 'held' | 'aimed'> = { Pistol: 'held', Revolver: 'held', 'Flare gun': 'aimed', 'Thermal imager': 'aimed' }
const away = new T.Vector3(-0.16, -0.36, 0.06), laid = new T.Vector3(-0.002, 0, 0)
const hammers = new Set(['Revolver', 'Flare gun', 'Lever-action', 'Double-barrel'])
const X = new T.Vector3(1, 0, 0), Z = new T.Vector3(0, 0, 1)
// Where the forearm leaves each fist, in the glove's own space.
const forearm = [new T.Vector3(0.36, -0.54, 0.76), new T.Vector3(-0.36, -0.54, 0.76)]
const Y = new T.Vector3(0, 1, 0)
// The middle of a closed fist, in the glove's own space.
const fistAt = new T.Vector3(0, -0.07, 0)
const elbow = [new T.Vector3(0.42, -0.62, 0.02), new T.Vector3(-0.4, -0.62, 0.02)]

export class Hands extends T.Group {
  readonly handling: Handling
  cues: Cue[] = []
  protected held = new T.Group()
  private primaryFit?: T.BufferGeometry
  protected main: T.Mesh
  protected support: T.Mesh
  private fist: T.BufferGeometry
  private cup?: T.BufferGeometry
  private grip: T.BufferGeometry
  private shaded = new Map<string, T.MeshStandardMaterial>()
  private gloves: Map<string, [T.BufferGeometry, T.BufferGeometry]>
  private nameHeld = ''
  private ready = false
  protected flash = new MuzzleFlash()
  // Falls off gently, or the hands nearest it would burn out to white.
  // Public: src/steadyLights.ts stands in for it. Never add another or hide it,
  // a changed number of lights makes every shader again.
  light = new T.PointLight(0xffbd73, 0, 1.6, 1)
  protected parts = new Map<string, T.Object3D>()
  private pivots: Record<string, Pivot> = {}
  protected rounds = new Map<string, T.Mesh>()
  private bends: ReturnType<typeof flexible> = { travel: 0 }
  private screen?: ImagerScreen
  private spin = 0
  private turned = [0, 0]
  private cocked = 1
  private v = new T.Vector3()
  private u = new T.Vector3()
  private q = new T.Quaternion()
  private r = new T.Quaternion()
  private e = new T.Euler()
  private w = new T.Vector3()
  private x = new T.Vector3()
  private p = new T.Vector3()
  private swung = new T.Vector3()
  // afar: somebody else's, seen from outside (src/survivors.ts). They bring no
  // light of their own and leave alone what belongs to the player's own eye.
  constructor(private afar = false) {
    super()
    this.handling = new Handling(afar)
    this.main = this.sew(1)
    this.support = this.sew(-1)
    this.fist = this.grip = this.support.geometry
    this.gloves = new Map([['standard', [this.main.geometry, this.support.geometry]]])
    this.add(this.main, this.support, this.flash)
    if (!afar) this.add(this.light)
  }
  protected sew(side: number, pose?: Carry, fit?: Fit): T.Mesh {
    return glove(side, pose, fit)
  }
  // Where the shot leaves, for smoke and tracers, in the group's space.
  get muzzle() {
    return this.handling.muzzle
  }
  protected hold(name: string) {
    const pose = loads.get(name), fit = supportFits.get(name) ?? (name === 'Chainsaw' || name === 'Thermal imager' ? 'palm' : undefined)
    this.ready = arsenalReady()
    const key = fit ?? (pose ? name : 'standard')
    const standard = this.gloves.get('standard')!
    let pair = this.gloves.get(key)
    if (!pair && fit) {
      this.primaryFit ??= this.sew(1, undefined, 'palm').geometry
      pair = [this.primaryFit, fit === 'palm' ? standard[1] : this.sew(-1, undefined, fit).geometry]
      this.gloves.set(key, pair)
    }
    if (!pair && pose) {
      pair = [this.sew(1, pose).geometry, pose.paired ? this.sew(-1, pose).geometry : standard[1]]
      this.gloves.set(name, pair)
    }
    pair ??= standard
    this.main.geometry = pair[0]
    this.support.geometry = this.grip = pair[1]
    // Sculpted once somebody holds a thing that needs them.
    if (kinds[name] && this.fist === standard[1]) this.fist = this.sew(-1, undefined, 'mag').geometry
    if (cupped[name]) {
      // Drawn in close, its thumb along the frame.
      this.cup ??= this.sew(-1, undefined, 'cup').geometry.applyMatrix4(new T.Matrix4().makeRotationY(-0.2).scale(new T.Vector3(0.74, 1, 0.94)))
      this.grip = this.cup
    }
    this.remove(this.held)
    this.held = model(name, this.afar ? 'low' : 'full')
    if ((pose || fit) && !this.afar) {
      // The code-built and the modelled items each have a finish of their own.
      for (const [plain, tag] of [[armor, ''], [armoury, '*']] as const) {
        const parts = this.held.children.filter((m): m is T.Mesh => m instanceof T.Mesh && m.material === plain)
        if (!parts.length) continue
        let shade = this.shaded.get(key + tag)
        if (!shade) {
          shade = pose ? contactShade(plain, pose, pose.paired ? pair : [pair[0]]) : movingShade(plain, this.main, fit === 'palm' ? undefined : this.support)
          this.shaded.set(key + tag, shade)
        }
        for (const m of parts) m.material = shade
      }
    } else if (!this.afar) {
      const own = this.shaded.get('own') ?? ownShade(armoury)
      this.shaded.set('own', own)
      for (const m of this.held.children) if (m instanceof T.Mesh && m.material === armoury) m.material = own
    }
    this.add(this.held)
    this.nameHeld = name
    this.measure(name)
  }
  // One of each finish and grip these weapons have, to make their shaders with.
  sample(names = Object.keys(weapons)) {
    const out = new T.Group(), seen = new Set<string>()
    for (const name of names) {
      const finishes: string[] = []
      model(name).traverse((m) => {
        if (m instanceof T.Mesh) finishes.push((m.material as T.Material).uuid)
      })
      const way = (loads.has(name) ? 'pose' : supportFits.has(name) ? 'fit' : 'plain') + [...new Set(finishes)].sort()
      if (seen.has(way)) continue
      seen.add(way)
      this.hold(name)
      out.add(this.held.clone())
    }
    this.nameHeld = ''
    out.add(twin(this.flash))
    return out
  }
  // Learn the model: which parts it has and where its working points are.
  private measure(name: string) {
    const h = this.handling
    this.parts.clear()
    for (const m of this.held.children) if (m.name) this.parts.set(m.name, m)
    this.pivots = (this.held.userData.pivots ?? {}) as Record<string, Pivot>
    h.has = (part) => this.parts.has(part)
    this.bends = flexible(name, this.parts, this.pivots)
    const glass = this.parts.get('screen')
    if (glass instanceof T.Mesh) (this.screen ??= new ImagerScreen(this.afar)).fit(glass)
    const string = this.bends.nock
    h.nock = name === 'Compound bow' ? { x: string?.[0] ?? 0, y: string?.[1] ?? 0.03, z: string?.[2] ?? 0.13 } : undefined
    h.travel = this.bends.travel || 0.2
    const at = (k: string) => this.pivots[k]?.at
    const box = (k: string) => {
      const m = this.part(k)
      if (!(m instanceof T.Mesh)) return
      m.geometry.computeBoundingBox()
      return m.geometry.boundingBox as T.Box3
    }
    const melee = !!styles[name]
    const short = supportFits.get(name) === 'palm' || name === 'Nail gun'
    const muzzle = at('muzzle')
    if (muzzle) h.muzzle.set(...muzzle)
    else {
      const b = melee ? undefined : box('shell')
      h.muzzle.set(0, 0.025, b ? b.min.z : -0.25)
    }
    h.port.set(...(at('eject') ?? [0.028, 0.032, short ? -0.03 : -0.07]))
    const grip = at('handle') ?? at('bolt')
    h.handle = grip ? { x: grip[0], y: grip[1], z: grip[2] } : { x: 0.045, y: 0.028, z: -0.02 }
    const mag = box('mag'), out = this.pivots.mag?.axis
    if (launcher(name)) {
      // The open back.
      const [x, y, z] = at('breech') ?? [0, 0.075, 0.69]
      h.well = { x, y, z, slant: 0 }
    } else if (name === 'Shotgun' || name === 'Lever-action') {
      const c = at('chamber') ?? [0, -0.01, -0.12]
      h.well = { x: 0, y: Math.min(-0.005, c[1] - 0.02), z: c[2] - 0.02, slant: 0 }
    } else if (mag) {
      // The fist closes on what shows below the gun, or pushes from beneath.
      const long = mag.max.y - mag.min.y > 0.1 && !short
      h.well = { x: 0, y: mag.min.y + (long ? 0.11 : 0.025), z: (mag.min.z + mag.max.z) / 2 + (long ? 0 : 0.01), slant: long ? (out ? Math.atan2(out[2], -out[1]) : -0.18) : name === 'Scoped rifle' ? 0 : 0.235 }
      if (name === 'Nail gun') h.well.slant = 0
    } else h.well = { x: 0, y: -0.05, z: -0.15, slant: 0 }
    const sight = this.pivots.sight
    h.line = sight ? { x: sight.at[0], y: sight.at[1], z: sight.at[2], pitch: -Math.atan2(sight.axis?.[1] ?? 0, -(sight.axis?.[2] ?? -1)) } : undefined
    this.flash.position.copy(h.muzzle)
    this.light.position.copy(h.muzzle)
  }
  private part(role: string) {
    for (const n of stands[role] ?? [role]) {
      const m = this.parts.get(n)
      if (m) return m
    }
  }
  // Turn a part about a point on it, then move it.
  private place(part: T.Object3D | undefined, m: Move & { hide?: boolean }, pivot?: Pivot['at'], q?: T.Quaternion) {
    if (!part) return
    part.visible = !m.hide
    part.quaternion.copy(q ?? this.q.setFromEuler(new T.Euler(m.rx, m.ry, m.rz, 'YXZ')))
    part.position.set(m.x, m.y, m.z)
    if (pivot) {
      this.v.set(...pivot)
      part.position.add(this.v).sub(this.v.applyQuaternion(part.quaternion))
    }
  }
  private turn(key: string, fallback: Pivot, angle: number) {
    const p = this.pivots[key] ?? fallback
    return { at: p.at, q: this.r.setFromAxisAngle(this.u.set(...(p.axis ?? fallback.axis!)), angle) }
  }
  // A loose round in the fingers.
  private round(name: string, m?: Move) {
    const kind = name === 'Shotgun' || name === 'Double-barrel' ? 'shell' : name === 'Revolver' ? 'loader' : name === 'Flare gun' ? 'star' : name === bazooka ? 'rocket' : 'round'
    for (const [k, mesh] of this.rounds) mesh.visible = !!m && k === kind
    const spare = this.parts.get('loader')
    if (spare) spare.visible = false
    if (!m) return
    const own = kind === 'loader' || kind === 'rocket' ? spare : undefined
    if (own instanceof T.Mesh) {
      // The model brings its own.
      own.geometry.computeBoundingBox()
      const c = own.geometry.boundingBox!.getCenter(this.v)
      this.place(own, { ...m, x: m.x - c.x, y: m.y - c.y, z: m.z - c.z }, [c.x, c.y, c.z])
      return
    }
    let mesh = this.rounds.get(kind)
    if (!mesh) {
      const b = new Coated(), brass = 0xbb9554, a = Math.PI / 2
      if (kind === 'loader') {
        for (let i = 0; i < 6; i++) b.cyl(brass, Math.cos(i * 1.047) * 0.0125, Math.sin(i * 1.047) * 0.0125, 0, 0.0048, 0.034, a, 0, 10)
        b.cyl(0x191d22, 0, 0, 0.02, 0.019, 0.012, a, 0, 18)
        b.cyl(0x343336, 0, 0, 0.032, 0.008, 0.014, a, 0, 12)
      } else if (kind === 'rocket') {
        b.cyl(0x4d5637, 0, 0, -0.13, 0.029, 0.2, a, 0, 16)
        b.cyl(0x343336, 0, 0, 0.09, 0.0166, 0.3, a, 0, 12)
        b.cyl(0x88909a, 0, 0, 0.215, 0.029, 0.07, a, 0, 16)
      } else if (kind === 'round') {
        b.cyl(brass, 0, 0, 0.008, 0.0054, 0.036, a, 0, 12)
        b.cyl(0xba753d, 0, 0, -0.016, 0.0038, 0.014, a, 0, 12)
      } else {
        b.cyl(kind === 'star' ? 0xbd5121 : 0x9e382c, 0, 0, -0.008, kind === 'star' ? 0.0125 : 0.0098, 0.05, a, 0, 16)
        b.cyl(brass, 0, 0, 0.022, kind === 'star' ? 0.0135 : 0.0105, 0.014, a, 0, 16)
      }
      mesh = b.mesh(armor)
      mesh.castShadow = mesh.receiveShadow = false
      mesh.name = 'round'
      this.rounds.set(kind, mesh)
      this.add(mesh)
    }
    mesh.position.set(m.x, m.y, m.z)
    mesh.rotation.set(m.rx, m.ry, m.rz, 'YXZ')
  }
  // Close a hand round an axis at a point in the group, and turn it about
  // that axis until its forearm runs back to its own elbow. lean: how far the
  // fist's hollow leans back in the glove, for what lies in it lengthwise.
  private wrap(side: 0 | 1, at: T.Vector3 | Move, m: Move, out = this.q, lean = 0) {
    out.setFromEuler(this.e.set(m.rx, m.ry, m.rz, 'YXZ'))
    const g = this.u.set(0, 1, -lean).normalize().applyQuaternion(out)
    const d = this.v.copy(elbow[side]).sub(this.position).applyQuaternion(this.r.copy(this.quaternion).invert())
    d.set(d.x - at.x, d.y - at.y, d.z - at.z)
    const f = this.w.copy(forearm[side]).applyQuaternion(out)
    d.addScaledVector(g, -d.dot(g))
    f.addScaledVector(g, -f.dot(g))
    const angle = Math.atan2(this.x.crossVectors(f, d).dot(g), f.dot(d))
    out.premultiply(this.r.setFromAxisAngle(g, angle))
    // The turn is about the middle of the fist, not the glove's origin.
    this.swung.copy(fistAt).applyQuaternion(out).sub(fistAt)
    return out
  }
  // How far the gun is put by, 0 to 1. Behind a wheel or a stick: wholly.
  stowed = 0
  /** How much of the flash at the muzzle is seen. */
  dim = 1
  update(p: Player, dt: number, events: Sfx[]) {
    const name = p.gear[p.slot].name, w = weapons[name]
    this.visible = (!p.vehicle || this.stowed < 0.98) && p.hp > 0
    this.cues = []
    if (!this.visible) return
    if (name !== this.nameHeld || this.ready !== arsenalReady()) this.hold(name)
    const h = this.handling
    h.update(p, dt, events)
    this.cues = h.cues
    this.position.copy(h.position)
    // Let hang on its sling while the hands are on the brakes.
    if (p.vehicle && this.stowed) {
      const down = this.stowed * this.stowed * (3 - 2 * this.stowed)
      this.position.y -= 0.42 * down
      this.position.z += 0.1 * down
    }
    this.quaternion.copy(h.quaternion)
    // Out of the holster muzzle down, and turned up as it comes.
    if (p.vehicle && this.stowed) this.quaternion.multiply(this.r.setFromEuler(this.e.set(-0.75 * this.stowed, 0.12 * this.stowed, 0.3 * this.stowed, 'YXZ')))
    this.held.visible = h.held
    if (h.loose) {
      this.held.position.copy(h.loose.position)
      this.held.quaternion.copy(h.loose.quaternion)
    } else {
      this.held.position.set(0, 0, 0)
      this.held.quaternion.identity()
    }
    if (h.flash) {
      this.flash.light(name)
      this.light.intensity = cupped[name] ? 0.3 : 0.8
      this.light.color.setHex(name === 'Flare gun' ? 0xff6a5a : 0xffbd73)
    }
    // Looking along the barrel, the flash hides less of what is being aimed at.
    this.flash.update(h.flash ? 0 : dt, (1 - 0.55 * h.aim) * this.dim)
    this.light.intensity *= h.flash ? 1 : Math.exp(-dt * 43)
    // The stock slides past the cheek as the eye comes down to the sights.
    const stop = sightOf(name).cheek, near = T.MathUtils.smoothstep(h.aim, 0.1, 0.95)
    if (this.afar) {
      // Not this player's cheek.
    } else if (stop) cheek.value.set(T.MathUtils.lerp(0.42, stop, near), 0.07 * (1 - near) + 1e-4)
    else cheek.value.set(9, 0.01)
    this.pose(name)
    if (!styles[name] && !thrown(w)) this.work(name, dt)
    if (this.parts.has('screen')) {
      this.screen!.update(dt, { yaw: p.yaw, pitch: p.pitch ?? 0 }, p.gear[p.slot].ammo ?? 100, h.aim, !!p.lens?.black)
      const { axis } = this.pivots.button
      this.parts.get('button')?.position.set(...axis!).multiplyScalar(-0.0022 * h.press)
    }
    this.bends.chain?.move(h.chain)
    if (this.bends.string) {
      const { travel, string, cams } = this.bends
      string.move(h.draw * travel, h.aside)
      cams?.move(h.draw * -1.9)
      const load = this.parts.get('load')
      if (load) {
        load.visible &&= h.nocked
        if (name === 'Compound bow') load.position.z += h.draw * travel
      }
    }
  }
  // Where the hands hold on when nothing is being worked.
  private pose(name: string) {
    const pose = loads.get(name), fit = supportFits.get(name), style = styles[name]
    this.main.position.set(0, 0, 0)
    this.main.rotation.set(0, 0, 0, 'YXZ')
    this.support.rotation.set(0, 0, 0, 'YXZ')
    this.support.geometry = this.grip
    if (pose) {
      const width = palmX(pose)
      this.main.position.set(width, pose.y, pose.z)
      this.support.position.set(-width, pose.y, pose.z)
      this.support.visible = !!pose.paired
      return
    }
    if (style) {
      const two = style.hands === 2
      this.support.visible = two
      const guitar = name === 'Guitar'
      if (guitar) {
        this.main.position.set(-0.004, 0, 0.019)
        this.support.position.set(-0.004, -0.1, 0.019)
      } else {
        this.main.position.y = two ? 0.066 : 0
        this.support.position.set(0, -0.034, 0)
      }
      // Roll each fist round the handle so its forearm runs back to its own
      // shoulder, whichever way the swing has carried the handle.
      for (const [i, hand] of [this.main, this.support].entries()) {
        this.v.copy(elbow[i]).sub(this.position).applyQuaternion(this.q.copy(this.quaternion).invert())
        const want = Math.atan2(this.v.x, this.v.z) - Math.atan2(i ? -0.173 : 0.173, 0.311)
        const gap = Math.atan2(Math.sin(want - this.turned[i]), Math.cos(want - this.turned[i]))
        const swinging = this.handling.swing?.active
        // At rest the hands keep the hold they were sculpted for.
        this.turned[i] += (swinging ? gap : -this.turned[i]) * (swinging ? 0.45 : 0.16)
        hand.rotation.set(guitar ? -0.08 : 0.41, this.turned[i], 0, 'YXZ')
      }
      return
    }
    if (name === 'Chainsaw') {
      // Left hand over the front handle, right on the trigger.
      this.support.visible = true
      this.support.position.set(0.04, 0.137, -0.217)
      this.support.rotation.set(1.46, 0, -1.571, 'XYZ')
      return
    }
    this.support.visible = fit !== 'palm'
    if (fit && fit !== 'palm') this.support.position.set(...supportOffset(fit as SupportFit, 0, 0))
  }
  private work(name: string, dt: number) {
    const h = this.handling, work = h.work, parts = work.parts
    const mag = parts.get('mag')
    const load = this.parts.get('load')
    if (load) this.place(load, parts.get('load') ?? still())
    if (this.part('mag')) this.place(this.part('mag'), mag ?? parts.get('load') ?? still())
    // The slide or bolt: thrown back by the shot in three hundredths of a
    // second, home in twice that, held back on an empty magazine.
    const t = h.since
    const cycled = t < 0.032 ? (t + 0.016) / 0.048 : Math.max(0, 1 - (t - 0.032) / 0.055)
    const rack = parts.get('action')?.z ?? 0
    const action = this.parts.get('motion')
    const auto = name in slide
    this.cocked = t < 0.09 ? 0 : Math.min(1, this.cocked + dt * 6)
    // A hammer falls with the shot and is drawn back before the next.
    if (action && hammers.has(name) && this.pivots.hammer) {
      const a = this.turn('hammer', this.pivots.hammer, 0.5 * this.cocked)
      this.place(action, still(), a.at, a.q)
    } else if (action && !hammers.has(name)) {
      const open = Math.max(auto ? cycled : 0, rack, h.locked && !rack ? 1 : 0)
      this.place(action, { ...still(), z: open * (slide[name] ?? 0) })
    }
    if (auto && name !== 'Pistol' && this.parts.has('bolt')) this.place(this.parts.get('bolt'), { ...still(), z: Math.max(cycled, rack) * slide[name] })
    const trigger = this.parts.get('trigger')
    if (trigger) {
      const a = this.turn('trigger', { at: [0, 0, -0.04], axis: [1, 0, 0] }, 0.3 * Math.max(0, 1 - t * 7))
      this.place(trigger, still(), a.at, a.q)
    }
    // A charging handle stays forward while the bolt runs.
    this.place(name === 'Rifle' ? this.parts.get('handle') : undefined, { ...still(), z: rack * 0.05 })
    const hammer = this.parts.get('hammer')
    if (hammer) {
      const a = this.turn('hammer', { at: [0, 0.02, 0.03], axis: [1, 0, 0] }, 0.55 * this.cocked)
      this.place(hammer, still(), a.at, a.q)
    }
    const pump = parts.get('pump')
    if (name === 'Shotgun') {
      const back = pump?.z ?? 0
      this.place(this.part('pump'), { ...still(), z: back * pumpTravel })
      if (this.parts.has('pump')) for (const b of ['bolt', 'motion']) this.place(this.parts.get(b), { ...still(), z: back * 0.06 })
    }
    if (name === 'Scoped rifle') {
      const b = parts.get('bolt')
      const a = this.turn('bolt', { at: [0, 0.028, 0], axis: [0, 0, 1] }, 1.05 * (b?.rz ?? 0))
      this.place(this.part('bolt'), { ...still(), z: (b?.z ?? 0) * boltTravel }, this.parts.has('bolt') ? a.at : undefined, this.parts.has('bolt') ? a.q : undefined)
    }
    const open = parts.get('lever')?.rx ?? 0
    const lever = this.turn('lever', { at: [0, -0.012, -0.055], axis: [1, 0, 0] }, 0.85 * open)
    if (this.parts.has('lever')) {
      this.place(this.parts.get('lever'), still(), lever.at, lever.q)
      this.place(this.parts.get('bolt'), { ...still(), z: open * 0.05 })
    }
    // The right hand: on the grip, working the lever, or at the bolt.
    this.main.position.set(0, 0, 0)
    this.main.quaternion.identity()
    if (work.rightFree > 0) {
      this.main.quaternion.slerp(this.wrap(0, work.right, work.right), work.rightFree)
      this.main.position.lerp(this.p.set(work.right.x, work.right.y, work.right.z).sub(this.swung), work.rightFree)
    }
    if (open) this.place(this.main, still(), lever.at, lever.q)
    // A break-action drops its barrels, and what is in them goes too.
    const hinge = parts.get('barrels')?.rx ?? 0
    let carried = false
    if (this.parts.has('barrels')) {
      const a = this.turn('hinge', { at: [0, -0.01, -0.1], axis: [1, 0, 0] }, 0.52 * hinge)
      this.place(this.parts.get('barrels'), still(), a.at, a.q)
      if (load) this.place(load, { ...still(), hide: parts.get('load')?.hide }, a.at, a.q)
      carried = hinge !== 0
      const latch = this.pivots.latch
      if (latch) this.place(this.parts.get('latch'), still(), latch.at, this.q.setFromAxisAngle(Y, -0.5 * Math.min(1, Math.abs(hinge) * 4)))
      this.v.set(...a.at)
    }
    // A revolver turns a sixth with each shot and swings out to be emptied.
    const drum = this.parts.get('cylinder') ?? this.parts.get('drum')
    if (drum) {
      const goal = Math.ceil(this.spin - 1e-6)
      if (h.flash) this.spin = goal + 0.001
      else if (goal > this.spin) this.spin = Math.min(goal, this.spin + dt * 9)
      const crane = this.pivots.crane ?? { at: [-0.012, -0.004, -0.06], axis: [0, 0, 1] }
      const axis = this.pivots.cylinder?.at ?? [0, 0.02, -0.06]
      const out = 1.35 * (parts.get('cylinder')?.rz ?? 0)
      // About its own pin first, then out on the crane.
      const roll = new T.Matrix4().makeTranslation(axis[0], axis[1], axis[2]).multiply(new T.Matrix4().makeRotationAxis(Z, (this.spin * Math.PI) / 3)).multiply(new T.Matrix4().makeTranslation(-axis[0], -axis[1], -axis[2]))
      const away = new T.Matrix4().makeTranslation(...crane.at).multiply(new T.Matrix4().makeRotationAxis(this.u.set(...(crane.axis ?? [0, 0, 1])).normalize(), out)).multiply(new T.Matrix4().makeTranslation(-crane.at[0], -crane.at[1], -crane.at[2]))
      const m = away.multiply(roll)
      for (const o of load ? [drum, load] : [drum]) m.decompose(o.position, o.quaternion, o.scale)
      if (load) load.visible = !parts.get('load')?.hide
    }
    // The left hand: at its rest, or off about its own business.
    const fit = supportFits.get(name), free = work.leftFree, l = work.left
    if (fit && fit !== 'palm') {
      const pumped = name === 'Shotgun' ? (pump?.z ?? 0) * pumpTravel : 0
      const [x, y, z] = supportOffset(fit as SupportFit, 0, 0)
      this.support.position.set(x, y, z + pumped)
      if (carried) {
        // It rides the barrels down.
        this.q.setFromAxisAngle(X, 0.52 * hinge)
        this.support.position.sub(this.v).applyQuaternion(this.q).add(this.v)
        this.support.quaternion.copy(this.q)
      }
    } else if (name !== 'Chainsaw') {
      const on = cupped[name] === 'held' ? 1 : cupped[name] ? h.aim * h.aim * (3 - 2 * h.aim) : 0
      this.support.position.lerpVectors(away, laid, on)
      this.support.visible = on > 0.02
    }
    if (free > 0) {
      const closed = work.fist !== 'support'
      // The two sculpts are centred differently on what they hold.
      this.v.set(l.x, l.y - (closed ? 0 : 0.06), l.z - (closed ? 0 : 0.06))
      this.p.copy(this.v)
      this.support.quaternion.slerp(this.wrap(1, l, l, this.q, work.fist === 'rod' ? rake : 0), free)
      if (closed) this.p.sub(this.swung)
      this.support.position.lerp(this.p, free)
      this.support.geometry = closed ? this.fist : this.grip
      this.support.visible = true
    }
    this.round(name, work.round)
  }
}
