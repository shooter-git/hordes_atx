// The Gorger as drawn: which of its three bodies it wears, how it stands on
// the street, what its wounds show and the noises its weight makes. What it
// decides is in gorgerMind.ts; its moves are in gorgerClips.ts.
import * as T from 'three'
import { sculpted, infectedReady } from '../infected'
import type { Player, Zombie } from '../sim'
import { Body, type Anatomy } from './body'
import { compileGorger } from './gorgerClips'
import { gorger, gorgerMove, mass, regions, tall } from './gorgerMind'
import type { CreatureView, Scene, Species } from './menagerie'
import type { Form, Model } from './model'
import type { LimbSpec } from './rig'

const formOf = (n: number) => (n < gorger.grown ? 'small' : n < gorger.huge ? 'grown' : 'huge')
// Moves whose clip has an arm: the rest leave both on the ground.
export const arms: Record<string, string> = {
  pat: 'r', feed: 'lr', gulp: 'lr', drag: 'r', 'charge-tell': 'lr', crash: 'lr', sweep: 'r', slam: 'lr', grab: 'r', shake: 'r', toss: 'r',
  'torn-loose': 'lr', throw: 'r', devour: 'r', choke: 'lr', tear: 'lr', swat: 'r', stagger: 'lr', rage: 'lr', flee: 'l',
  'death-burst': 'lr', 'death-topple': 'lr', 'death-slump': 'lr',
}
// Moves that keep their eyes where the clip puts them.
const blind = new Set(['listen', 'feed', 'gulp', 'crash', 'choke', 'stagger', 'rage', 'death-burst', 'death-topple', 'death-slump', 'devour', 'slam', 'torn-loose'])
const quick = new Set(['sweep', 'slam', 'grab', 'stagger', 'crash', 'choke', 'swat', 'torn-loose', 'toss'])
const rests: readonly (readonly [bone: string, r: number])[] = [
  ['hips', 0.3], ['chest', 0.42], ['hump', 0.4], ['head', 0.12], ['crop3', 0.2], ['shin_l', 0.14], ['shin_r', 0.14], ['foot_l', 0.1], ['foot_r', 0.1], ['arm_l', 0.16], ['arm_r', 0.16], ['hand_l', 0.1], ['hand_r', 0.1],
]

const anatomies = new Map<Form, Anatomy>()
export function anatomy(form: Form): Anatomy {
  let a = anatomies.get(form)
  if (a) return a
  const at = new Map<string, T.Vector3>()
  for (const b of form.bones) at.set(b.name, new T.Vector3(...b.at).add((b.parent >= 0 && at.get(form.bones[b.parent].name)) || new T.Vector3()))
  const size = form.name === 'small' ? 0.62 : form.name === 'grown' ? 1 : 1.42
  const limbs: LimbSpec[] = []
  for (const [i, s] of (['l', 'r'] as const).entries()) {
    const foot = at.get('foot_' + s)!
    limbs.push({ name: 'leg_' + s, bones: ['leg_' + s, 'shin_' + s, 'foot_' + s], sole: [0, -foot.y, -0.1 * size], bend: [0, 0, -1], beat: i * 0.5 })
    // It walks on the knuckles of other people's hands. The small one stands
    // up straight, and only reaches with his.
    const tip = at.get('b2_' + s)!,
      hand = at.get('hand_' + s)!
    limbs.push({ name: 'arm_' + s, bones: ['arm_' + s, 'fore_' + s, 'hand_' + s], sole: [tip.x - hand.x, -hand.y, tip.z - hand.z], bend: [i ? 0.35 : -0.35, 0, 1], beat: i * 0.5 + 0.28 })
  }
  a = {
    limbs,
    gait: { stride: [1.9 * size, 3.5 * size], speed: [1.3 * size, 5 * size], swing: [0.36, 0.66], lift: [0.13 * size, 0.3 * size] },
    sways: [
      { bone: 'crop1', tip: [0, -0.38 * size, 0], spring: 95, damp: 5, clear: 0.5 * size },
      { bone: 'crop2', tip: [0, -0.36 * size, 0], spring: 70, damp: 4.2, clear: 0.3 * size },
      { bone: 'crop3', tip: [0, -0.3 * size, 0], spring: 60, damp: 4, clear: 0.14 * size },
      { bone: 'hump', tip: [0, 0.45 * size, 0], spring: 190, damp: 9 },
      { bone: 'belly', tip: [0, -0.3 * size, -0.1], spring: 120, damp: 6 },
    ],
    clips: compileGorger(form.bones.map((b) => b.name), size),
    tears: { 0: 'fore_r', 1: 'fore_l', 2: 'crop2' },
  }
  anatomies.set(form, a)
  return a
}

/** Blows that end with a hand flat on the street: where, from its usual place, while it is there. */
export function lands(move: string, t: number, side: 'l' | 'r', size: number): [number, number] | undefined {
  const out = side === 'r' ? 1 : -1
  if (move === 'slam' && t > 0.93 && t < 1.75) return [-0.16 * out * size, -0.85 * size]
  if (move === 'crash' && t > 0.42 && t < 2) return [0.22 * out * size, -0.45 * size + (side === 'r' ? 0.2 : 0) * size]
  if (move === 'choke' && t > 2.4) return [0, 0]
  return undefined
}
const v = new T.Vector3(),
  w = new T.Vector3()
class GorgerView implements CreatureView {
  readonly object = new T.Group()
  private body!: Body
  private form = ''
  private reachOf = 1
  private move = ''
  private clock = 0
  private readonly was = new T.Vector3()
  private readonly velocity = new T.Vector3()
  private spin = 0
  private yaw = 0
  private age = 0
  private seen = false
  private lift = 0
  private hits = 0
  private readonly wounds = new Float32Array(8)
  private carried?: T.Object3D
  constructor(
    private readonly model: Model,
    m: Zombie
  ) {
    this.wear(m)
  }
  private wear(m: Zombie) {
    const form = formOf(mass(m))
    if (form === this.form) return
    this.form = form
    this.reachOf = form === 'grown' ? 1 : 1.42
    this.body?.dispose()
    const f = this.model.forms.get(form)!
    this.body = new Body(this.model, form, anatomy(f))
    this.body.without(m.beast?.gone ?? 0)
    this.object.add(this.body.object)
    this.move = ''
  }
  update(m: Zombie, s: Scene) {
    this.wear(m)
    const { dt } = s,
      b = m.beast,
      body = this.body,
      rig = body.rig
    this.age += dt
    const h = tall(m),
      size = h / body.form.height
    const move = m.hp <= 0 ? (b && gorgerMove(b).startsWith('death') ? gorgerMove(b) : 'death-slump') : b ? gorgerMove(b) : 'idle'
    const t = m.hp <= 0 ? m.dead : (b?.t ?? 0)
    // The run's clock comes a few times a second to a copy: keep our own between.
    if (move !== this.move) {
      this.clock = t
      if (rig.playing === move) rig.replay()
      rig.play(move, !this.seen ? 0.01 : quick.has(move) ? 0.12 : m.hp <= 0 ? 0.16 : 0.32)
      this.move = move
    } else if (t + 0.4 < this.clock && t < 0.4) {
      this.clock = t
      rig.replay()
    } else {
      this.clock += dt
      this.clock += Math.abs(t - this.clock) > 0.35 ? t - this.clock : (t - this.clock) * 0.15
    }
    rig.time = this.clock - dt

    // ---- Where it is ----
    const o = body.object
    v.set(m.x, m.y, m.z)
    if (!this.seen || v.distanceTo(this.was) > 6) {
      this.was.copy(v)
      this.yaw = m.yaw
    }
    const k = Math.min(1, dt * 9)
    if (dt > 0) {
      w.subVectors(v, this.was).divideScalar(dt).setY(0)
      this.velocity.lerp(w, k)
      this.spin += (Math.atan2(Math.sin(m.yaw - this.yaw), Math.cos(m.yaw - this.yaw)) / dt - this.spin) * k
    }
    this.was.copy(v)
    this.yaw = m.yaw
    // Its height comes from the street as drawn, eased over kerbs.
    const floor = s.floor(m)
    this.lift = this.seen ? this.lift + (floor - this.lift) * Math.min(1, dt * 6) : floor
    o.position.set(m.x, this.lift, m.z)
    o.rotation.y = -m.yaw
    o.scale.setScalar(size)
    this.seen = true
    const far = Math.hypot(m.x - s.eye.x, m.z - s.eye.z)
    if (s.view) {
      const ball = new T.Sphere(new T.Vector3(m.x, m.y + h * 0.5, m.z), h * 0.9)
      o.visible = s.view.intersectsSphere(ball)
    }
    // Phones and the lower settings never load the finest.
    const near = h * (s.quality >= 3 ? 9 : 6)
    body.detail(far < near && s.quality >= 2 ? 0 : far < h * (s.quality >= 2 ? 22 : 13) ? 1 : 2)
    const still = far > 90 || !o.visible

    // ---- What moves ----
    const free = arms[move] ?? ''
    const dead = m.hp <= 0
    const gone = b?.gone ?? 0
    for (const [side, bit] of [['l', 2], ['r', 1]] as const) {
      rig.plant('leg_' + side, dead && this.clock > (move === 'death-topple' ? 0.2 : 0.85) ? 0 : 1)
      if (this.form === 'small') {
        rig.plant('arm_' + side, 0)
        continue
      }
      const down = gone & bit ? undefined : lands(move, this.clock, side, this.reachOf)
      if (down) rig.stamp('arm_' + side, down[0], down[1])
      else rig.plant('arm_' + side, dead || free.includes(side) || gone & bit ? 0 : 1)
    }
    if (m.hit > 0.2 && this.hits <= 0) {
      // Where a round goes in, that part of it gives.
      const r = m.reaction ?? 'chest'
      const bone = r === 'head' ? 'head' : r === 'crop' ? 'crop1' : r.startsWith('arm') ? 'arm_' + (r.endsWith('L') ? 'l' : 'r') : r.startsWith('leg') ? 'hips' : 'chest'
      rig.jolt(bone, 2.2 + Math.random(), (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3)
      this.hits = 0.09
    }
    this.hits -= dt
    // Somebody in there is still trying to get out.
    const struggle = Math.max(0, Math.sin(this.age * 0.7 + m.phase) - 0.55) * 2.2 * (dead ? Math.max(0, 1 - this.clock / 6) : 1)
    for (const [i, name] of (['rider1', 'rider2', 'rider3', 'rider4'] as const).entries())
      rig.tilt(name, Math.sin(this.age * (5 + i) + i * 2) * 4 * struggle, Math.sin(this.age * (4.1 + i * 0.7)) * 4 * struggle, 0)
    o.updateMatrixWorld(true)
    rig.update(o, dt, dead ? v.set(0, 0, 0) : this.velocity, dead ? 0 : this.spin, (p) => {
      p.y = s.floor({ x: p.x, y: m.y, z: p.z })
      if (Math.abs(p.y - this.lift) > 0.9 * size) p.y = this.lift
    }, still)
    if (dead) this.lie(rig)
    if (!still) {
      const who = this.watching(m, s)
      const target = who && !blind.has(move) ? w.set(who.x, who.y + 1.55, who.z) : undefined
      rig.face([['chest', 0.12], ['neck', 0.38], ['head', 0.5]], target, dt, move === 'idle' ? [48, 26] : [62, 34], 170, move === 'charge' ? 0.5 : 0.92)
      this.grasp(rig, m, move, s, h)
      rig.settle()
    }
    this.swell(move, m)

    // ---- What it leaves on the street ----
    if (!still)
      for (const f of rig.falls) {
        const foot = f.limb.startsWith('leg')
        s.cue(foot && this.form !== 'small' ? 'gorger-step' : 'gorger-knuckle', f.at, m.id)
      }
    if (b && far < 60) {
      const open = b.wounds[regions.crop]
      if (open > 0.35 && Math.random() < dt * 9 * open) s.mess.spray(rig.world('crop2', v, o, 0, -0.1, -0.25), 1, 0x4a0906, 0.5)
      if (move === 'vomit' && this.clock > 1.4 && this.clock < 2.6) {
        rig.world('jaw', v, o, 0, 0, -0.3)
        w.set(Math.sin(m.yaw), 0.12, -Math.cos(m.yaw))
        s.mess.spray(v, Math.ceil(dt * 240), Math.random() < 0.2 ? 0x4a0906 : 0x4a3d1a, 4.6 + h * 0.5, w, 0.026)
        if (Math.random() < dt * 34) s.mess.mist(v, 0x6b5c33, w.multiplyScalar(4 + h * 0.5), 0.14 * h)
      }
    }
    this.carry(m, move, o)

    // ---- Its skin ----
    const u = body.skin
    for (let i = 0; i < 8; i++) {
      this.wounds[i] += ((b?.wounds[i] ?? 0) - this.wounds[i]) * Math.min(1, dt * 5)
      u.wound.value[i] = this.wounds[i]
    }
    const phase = b?.phase ?? 0
    u.wet.value += ((phase >= 2 ? 0.45 : 0.12) - u.wet.value) * Math.min(1, dt)
    u.distant.value = 1
    u.drained.value = dead ? Math.min(1, this.clock / 25) : 0
    const beat = this.age * (phase >= 2 ? 2.1 : 1.05)
    const thump = Math.pow(Math.max(0, Math.sin(beat * Math.PI * 2)), 6) + 0.6 * Math.pow(Math.max(0, Math.sin(beat * Math.PI * 2 - 1.1)), 8)
    u.pulse.value = dead ? 0 : Math.min(1, thump * 0.7 + (move === 'devour' || move === 'choke' ? 0.35 : 0))
    body.tear(gone, s.world, this.velocity)
    body.settle(dt, (p) => s.floor(p))
  }
  /** Its hand goes to what it holds: you, one of the infected, or the dead. */
  private grasp(rig: Body['rig'], m: Zombie, move: string, s: Scene, h: number) {
    const id = m.beast?.aim,
      t = this.clock
    if (!id || m.hp <= 0) return
    const ease = (a: number, b: number) => T.MathUtils.smoothstep(t, a, b)
    let weight = 0
    if (move === 'shake') weight = 1 - ease(3.8, 4)
    else if (move === 'grab') weight = 0.7 * ease(0.6, 0.76) * (1 - ease(0.9, 1.1))
    else if (move === 'devour') weight = ease(0.35, 0.55) * (1 - ease(2.3, 2.5))
    else if (move === 'drag') weight = ease(0, 0.4)
    if (weight <= 0) return
    const o = s.sim.state.players[id] ?? s.sim.state.zombies.find((z) => z.id === id)
    if (!o) return
    // Below the palm: the fingers close round it.
    rig.reach('arm_r', w.set(o.x, o.y + (move === 'drag' ? 0.3 : 1.15) + h * (move === 'drag' ? 0.1 : 0.09), o.z), weight)
  }
  private watching(m: Zombie, s: Scene): Player | undefined {
    const aim = m.beast?.aim
    const p = aim ? s.sim.state.players[aim] : undefined
    if (p) return p
    if (m.alert > 0 || (m.beast?.phase ?? 0) > 0) return Object.values(s.sim.state.players).find((q) => q.hp > 0 && Math.hypot(q.x - m.x, q.z - m.z) < 60)
    return undefined
  }
  /** Whatever part of it is lowest rests on the road, never under it. */
  private lie(rig: Body['rig']) {
    const size = this.form === 'small' ? 0.5 : this.form === 'grown' ? 1 : 1.42
    let low = Infinity
    for (const [bone, r] of rests) low = Math.min(low, rig.pos[rig.index(bone)].y - r * size)
    rig.root.position.y = -low * Math.min(1, this.clock / 0.7)
  }
  /** The bag fills, empties and passes things down it; the rest breathes. */
  private swell(move: string, m: Zombie) {
    const rig = this.body.rig,
      t = this.clock
    const set = (bone: string, x: number) => rig.bones[rig.index(bone)].scale.setScalar(x)
    const bump = (at: number, wide: number) => Math.exp(-(((t - at) / wide) ** 2))
    let a = 1,
      b = 1,
      c = 1
    if (move === 'gulp') {
      a += 0.24 * bump(0.85, 0.16)
      b += 0.2 * bump(1.15, 0.18)
      c += 0.18 * bump(1.5, 0.22)
    } else if (move === 'devour') {
      a += 0.3 * bump(2.5, 0.16)
      b += 0.22 * bump(2.75, 0.18)
    } else if (move === 'choke') a += 0.16 * Math.max(0, Math.sin(t * 7)) * Math.max(0, 1 - t / 2.4)
    else if (move === 'vomit') {
      c += 0.2 * bump(0.35, 0.2) + 0.22 * bump(0.9, 0.18)
      b += 0.22 * bump(1.2, 0.16) - 0.12 * bump(2.4, 0.6)
      a += 0.26 * bump(1.4, 0.18)
    }
    // Children take on a parent's size: undo it so each part has its own.
    set('crop1', a)
    set('crop2', b / a)
    set('crop3', c / b)
    const lung = m.hp > 0 ? 1 + 0.012 * Math.sin(this.age * (m.beast?.phase ? 4.2 : 1.9)) : 1
    const [from, to] = this.form === 'small' ? [0, gorger.grown] : this.form === 'grown' ? [gorger.grown, gorger.huge] : [gorger.huge, gorger.maxMass]
    const full = Math.min(1, Math.max(0, (mass(m) - from) / (to - from)))
    set('hump', lung * (0.96 + 0.1 * full))
    set('belly', lung * (0.96 + 0.1 * full))
  }
  /** The body it is about to throw, in its hand. */
  private carry(m: Zombie, move: string, o: T.Object3D) {
    const has = move === 'throw' && this.clock > 0.72 && this.clock < 1.36
    if (has && !this.carried && infectedReady()) {
      this.carried = sculpted(Number(m.id.replace(/\D/g, '')) % 24)
      const b = (this.carried as T.SkinnedMesh | undefined)?.skeleton?.bones
      if (b) for (const [i, x, z] of [[3, 2.6, -0.5], [7, 2.4, 0.7], [5, 0.6, -0.3], [9, -0.4, 0.4], [2, -0.7, 0.4]] as const) b[i].rotation.set(x, 0, z)
      if (this.carried) this.object.add(this.carried)
    }
    if (!has && this.carried) {
      this.object.remove(this.carried)
      this.carried = undefined
    }
    if (!this.carried) return
    const rig = this.body.rig
    rig.world('b1_r', v, o)
    this.carried.position.copy(v)
    this.carried.quaternion.copy(rig.rot[rig.index('fore_r')]).premultiply(o.quaternion)
    this.carried.position.add(w.set(0, -1.15, 0).applyQuaternion(this.carried.quaternion))
  }
  dispose() {
    this.object.removeFromParent()
    this.body.dispose()
  }
}

export const gorgerSpecies: Species = { file: 'gorger', make: (model, m) => new GorgerView(model, m) }
