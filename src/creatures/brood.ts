// The Brood as drawn: the mass with its faces, its gate of arms and what they
// hold, four long limbs, the sacs, and the room it has grown through
// (src/creatures/lair.ts). It has no clips. Everything on it is alive on its
// own account and only its attacks pull it together, so each frame is worked
// out from the move it is in (src/creatures/broodMind.ts). See docs/brood.md.
import * as T from 'three'
import type { ActorLight } from '../actorLight'
import { lobbyY, type Access, type Simulation, type Zombie } from '../sim'
import { Body } from './body'
import { broodMoves, limbFor, limbRoots, nest, sacAt, type Sac } from './broodMind'
import { hearth } from './flesh'
import { doorGrowth, lobbyGrowth, tissue } from './lair'
import type { CreatureView, Scene } from './menagerie'
import type { Model } from './model'

const smooth = T.MathUtils.smoothstep,
  clamp = T.MathUtils.clamp
// Turns as the sculpt has them (pipeline/creatures/brood/sculpt.py): about x, then y, then z.
const turned = ([x, y, z]: readonly [number, number, number]) => new T.Quaternion().setFromEuler(new T.Euler((x * Math.PI) / 180, (y * Math.PI) / 180, (z * Math.PI) / 180, 'ZYX'))
const facing = ([[-8, 16, 14], [-6, -18, -24], [-16, 4, 168], [4, 34, 62], [10, -30, -70]] as const).map((r) => new T.Vector3(0, 0, -1).applyQuaternion(turned(r)))
const hung = ([[70, 0, -18], [84, 0, 16], [74, 0, -30], [96, 0, 24], [62, 0, -44], [66, 0, 46], [58, 0, -10], [52, 0, 14]] as const).map(turned)
const down = new T.Vector3(0, -1, 0),
  up = new T.Vector3(0, 1, 0),
  out = new T.Vector3(0, 0, -1)
const segments = 9
const v = new T.Vector3(),
  w = new T.Vector3(),
  aim = new T.Vector3(),
  q = new T.Quaternion(),
  q2 = new T.Quaternion(),
  e = new T.Euler()

/** One long limb: the curve it lies on now, and the bones strung along it. */
class Limb {
  readonly root: T.Vector3
  readonly a = new T.Vector3()
  readonly b = new T.Vector3()
  readonly tip = new T.Vector3()
  private readonly wantA = new T.Vector3()
  private readonly wantB = new T.Vector3()
  private readonly wantTip = new T.Vector3()
  private rate = 3
  private readonly at: number[] = []
  private readonly line = Array.from({ length: 33 }, () => new T.Vector3())
  private readonly turn = new T.Quaternion()
  private readonly place = Array.from({ length: segments }, () => new T.Vector3())
  constructor(readonly index: number, private readonly bones: T.Bone[], rest: readonly T.Vector3[]) {
    this.root = new T.Vector3(...limbRoots[index])
    let long = 0
    const share = [0]
    for (let i = 1; i < segments; i++) share.push((long += rest[i].length()))
    // The hands take the last of it.
    for (const s of share) this.at.push(s / (long + 0.35))
  }
  want(a: T.Vector3Like, b: T.Vector3Like, tip: T.Vector3Like, rate: number) {
    this.wantA.copy(a)
    this.wantB.copy(b)
    this.wantTip.copy(tip)
    this.rate = rate
  }
  update(dt: number, first: boolean, quiver: number, beat: number) {
    const k = first ? 1 : 1 - Math.exp(-this.rate * dt)
    // The tip leads and the middle follows, as a rope does.
    this.tip.lerp(this.wantTip, first ? 1 : 1 - Math.exp(-this.rate * 1.35 * dt))
    this.b.lerp(this.wantB, k)
    this.a.lerp(this.wantA, first ? 1 : 1 - Math.exp(-this.rate * 0.8 * dt))
    const { line } = this
    let long = 0
    for (let i = 0; i < line.length; i++) {
      const t = i / (line.length - 1),
        s = 1 - t
      line[i]
        .copy(this.root)
        .multiplyScalar(s * s * s)
        .addScaledVector(this.a, 3 * s * s * t)
        .addScaledVector(this.b, 3 * s * t * t)
        .addScaledVector(this.tip, t * t * t)
      if (quiver) {
        line[i].x += quiver * t * Math.sin(beat * 31 + t * 9 + this.index)
        line[i].y += quiver * t * Math.sin(beat * 27 + t * 11)
      }
      if (i) long += line[i].distanceTo(line[i - 1])
    }
    let i = 1,
      gone = 0
    for (let j = 0; j < segments; j++) {
      const goal = this.at[j] * long
      while (i < line.length - 1 && gone + line[i].distanceTo(line[i - 1]) < goal) gone += line[i].distanceTo(line[i++ - 1])
      const step = line[i].distanceTo(line[i - 1]) || 1
      this.place[j].lerpVectors(line[i - 1], line[i], clamp((goal - gone) / step, 0, 1))
    }
    // Turned from bone to bone by the least that will do it, so it never wrings.
    const before = w.copy(out)
    this.turn.setFromUnitVectors(down, out)
    for (let j = 0; j < segments; j++) {
      const bone = this.bones[j]
      const way = v.copy(j < segments - 1 ? this.place[j + 1] : line[line.length - 1]).sub(j < segments - 1 ? this.place[j] : line[line.length - 3])
      if (way.lengthSq() < 1e-8) way.copy(before)
      way.normalize()
      q.copy(this.turn)
      this.turn.premultiply(q2.setFromUnitVectors(before, way))
      before.copy(way)
      if (!j) {
        bone.position.copy(this.place[0])
        bone.quaternion.copy(this.turn)
      } else {
        const back = q.invert()
        bone.position.copy(this.place[j]).sub(this.place[j - 1]).applyQuaternion(back)
        bone.quaternion.copy(back).multiply(this.turn)
      }
    }
  }
}

let actors: ActorLight | undefined
/** The lamps its tissue is lit by; the menagerie hands them over as it loads. */
export const lightLair = (light: ActorLight) => (actors = light)

export class BroodView implements CreatureView {
  readonly object = new T.Group()
  private readonly body: Body
  private readonly limbs: Limb[]
  private readonly bone: { [name: string]: T.Bone } = {}
  private readonly rest: { [name: string]: T.Vector3 } = {}
  private readonly heads = facing.map(() => new T.Quaternion())
  private readonly mouths = facing.map(() => 0)
  private readonly gate: number[] = Array(10).fill(0)
  private readonly reaching = hung.map((a) => a.clone())
  private readonly inverse = new T.Matrix4()
  private readonly skinOf: ReturnType<typeof tissue>
  private growth?: T.Mesh
  private room?: Access
  private sacs: Sac[] = []
  private swollen = Array(nest.sacs).fill(1)
  private beat: number
  private light = 0.6
  private heave = 0
  private lamp = 0
  private threat = 0
  private readonly firstOf: number[]
  private first = true
  constructor(model: Model, m: Zombie) {
    this.body = new Body(model, 'whole', { clips: new Map() })
    this.object.add(this.body.object)
    const { rig } = this.body
    for (const [i, n] of rig.names.entries()) {
      this.bone[n] = rig.bones[i]
      this.rest[n] = rig.bones[i].position.clone()
    }
    this.limbs = limbRoots.map((_, i) => {
      const names = Array.from({ length: segments }, (_, k) => `limb${i}${k}`)
      return new Limb(i, names.map((n) => this.bone[n]), names.map((n) => this.rest[n]))
    })
    this.firstOf = limbRoots.map((_, i) => rig.names.indexOf(`limb${i}0`))
    this.beat = ((m.beast?.seed ?? 0) % 1000) / 50
    this.skinOf = tissue(actors!)
    this.body.without(0)
    // Made ahead with the body (src/ats/warm.ts), so the first street door grown over doesn't stop the picture.
    if (m.id === 'sample') {
      const patch = new T.Mesh(doorGrowth(1), this.skinOf.material)
      patch.receiveShadow = true
      this.object.add(patch)
    }
  }
  private grow(m: Zombie, s: Scene) {
    const room = s.sim.access.find((a) => a.id === m.inside)
    this.room = room
    if (!room) return
    this.sacs = Array.from({ length: nest.sacs }, (_, i) => sacAt(i, room, m.id, lobbyY))
    this.growth = new T.Mesh(lobbyGrowth(room, this.sacs, m.beast?.seed ?? 1), this.skinOf.material)
    this.growth.position.set(room.x, room.y, room.z)
    this.growth.receiveShadow = true
    this.growth.frustumCulled = false
    this.object.add(this.growth)
  }
  update(m: Zombie, s: Scene) {
    const b = m.beast,
      dt = s.dt,
      o = this.body.object,
      { skin } = this.body,
      phase = b?.phase ?? 0,
      dead = m.hp <= 0,
      after = dead ? m.dead : 0
    const move = b ? broodMoves[b.move].name : 'rest',
      t = b?.t ?? 0
    if (this.first) this.grow(m, s)
    o.position.set(m.x, m.y, m.z)
    o.rotation.set(0, -m.yaw, 0)
    // It goes slack from the middle out, over the whole length of the room.
    const slack = dead ? smooth(after, move === 'die-burst' ? 0.1 : 1.2, move === 'die-burst' ? 2.6 : 6) : 0
    o.scale.set(1 + 0.05 * slack, 1 - 0.16 * slack, 1 + 0.05 * slack)
    o.updateMatrixWorld(true)
    this.inverse.copy(o.matrixWorld).invert()
    this.beat += dt * (dead ? Math.max(0, 1 - slack) : 1 + 0.35 * phase)
    const beat = this.beat
    const far = o.position.distanceTo(s.eye)
    this.body.detail(!s.quality ? 1 : far > (s.quality > 1 ? 15 : 8) ? 1 : 0)

    // How hard it is working, and before every blow its lamp comes up: shows in the breath, the net and the lights.
    const strain = dead ? 0 : move === 'birth' ? bump(t, 0.2, 1.2, 1.4, 2.2) : move === 'cry' ? bump(t, 0.3, 0.7, 2, 2.4) : move === 'open' ? bump(t, 0, 0.3, 1.6, 2.2) : move === 'slam' ? 0.8 * bump(t, 0.05, 0.45, 0.85, 1.3) : move === 'sweep' ? 0.8 * bump(t, 0.05, 0.6, 1, 1.5) : move === 'snatch' ? 0.8 * bump(t, 0.1, 0.8, 1.25, 1.7) : 0
    this.heave += (strain - this.heave) * Math.min(1, dt * 7)
    const unit = 1 / this.body.form.scale
    skin.breath.value.set((0.05 + 0.09 * this.heave) * unit * (1 - slack), beat * 1.35 + (move === 'birth' ? t * 3 : 0))

    this.faces(m, s, move, t, dead, after)
    this.arms(m, s, move, t, dead, slack)
    this.core(move, t, phase, dead, after)
    for (const l of this.limbs) this.pose(l, m, s, move, t, dead, after)
    this.swell(m, move, t, dt, dead, after)
    this.warn(m, move, t, dt, dead)

    if (b) for (let i = 0; i < 8; i++) skin.wound.value[i] = b.wounds[i]
    skin.wet.value = 0.5 - 0.3 * slack
    skin.drained.value = dead ? smooth(after, 2, 14) : 0
    skin.pulse.value = dead ? 0 : 0.35 + 0.3 * Math.sin(beat * 1.35)
    // The lamp, and the phones: up with each stage, and at the end down slowly,
    // with one last long swell on the way.
    const going = 1 - smooth(after, 0.4, 7)
    const lit = dead ? going * (0.7 + 0.5 * Math.exp(-((after - 2.6) ** 2) * 1.6)) : [0.62, 0.95, 1.5][phase] * (1 + 0.16 * Math.sin(beat * 1.35)) + 0.7 * this.heave
    this.light += (lit - this.light) * Math.min(1, dt * 4)
    skin.lit.value.setRGB(1, 0.72, 0.42).multiplyScalar(this.light * 1.9)
    const u = this.skinOf.uniforms
    u.beat.value = beat
    u.glow.value = this.light * 1.3
    u.heave.value = this.heave
    u.wilt.value = dead ? smooth(after, 1, 11) : 0
    s.gloom.glow = this.light
    // What the core throws on everything round it, more as its arms come open.
    if (s.player.inside === m.inside) hearth.value.set(...v.set(0, 1.22, -1.05).applyMatrix4(o.matrixWorld).toArray(), this.light * [2.7, 3.4, 4][phase])
    if (!dead && move === 'birth' && t > 1.1 && t < 1.5 && Math.random() < dt * 40) s.mess.spray(v.set(0, 0.5, -1.6).applyMatrix4(o.matrixWorld), 3, 0x5e1712, 2)
    this.first = false
  }

  /**
   * What is about to hit you, and where. A limb drawn back is over your head or
   * lost against the mass, so its lamp shows it: light runs down the limb into
   * its hands, and the cords in the floor come up wherever the blow will land.
   */
  private warn(m: Zombie, move: string, t: number, dt: number, dead: boolean) {
    const to = m.beast?.to,
      { lamp } = this.body.skin,
      { mark, threat } = this.skinOf.uniforms
    const goes = !dead && to && (move === 'slam' || move === 'sweep' || move === 'snatch' || move === 'haul')
    const lit = !goes ? 0 : move === 'slam' ? bump(t, 0.05, 0.5, 1.05, 1.4) : move === 'sweep' ? bump(t, 0.1, 0.7, 1.45, 1.8) : move === 'snatch' ? bump(t, 0.1, 0.8, 1.05, 1.35) : 0.35 + 0.2 * Math.sin(t * 7.85)
    this.lamp += (lit - this.lamp) * Math.min(1, dt * 14)
    if (goes) {
      const i = limbFor(m, to, move === 'snatch' || move === 'haul')
      lamp.value.set(this.firstOf[i], segments, 0, move === 'slam' ? smooth(t, 0.05, 0.6) : move === 'haul' ? 1 : smooth(t, 0.1, 0.85))
    }
    lamp.value.z = this.lamp < 0.01 ? 0 : this.lamp
    const falls = dead || !to || !this.room ? 0 : move === 'slam' ? bump(t, 0.05, 0.4, 0.95, 1.3) : move === 'snatch' ? bump(t, 0.1, 0.6, 1.3, 1.6) : move === 'sweep' ? 0.6 * bump(t, 0.1, 0.6, 1.45, 1.8) : move === 'swell' ? bump(t, 0.05, 0.6, 1.35, 1.6) : 0
    this.threat += (falls - this.threat) * Math.min(1, dt * 14)
    if (falls && to && this.room) {
      const x = m.x - this.room.x,
        z = m.z - this.room.z
      if (move === 'slam' || move === 'snatch') {
        const k = nest[move],
          long = Math.hypot(to.x - m.x, to.z - m.z) || 1
        mark.value.set(x, z, ((to.x - m.x) / long) * k.far, ((to.z - m.z) / long) * k.far)
        threat.value.set(k.wide, 0, move === 'slam' ? smooth(t, 0.05, 0.55) : smooth(t, 0.1, 0.9))
      } else {
        if (move === 'sweep') mark.value.set(x, z, 0, 0)
        else mark.value.set(to.x - this.room.x, to.z - this.room.z, 0, 0)
        threat.value.set(move === 'sweep' ? nest.sweep.far : nest.swell.r, 0, smooth(t, 0.05, 0.6))
      }
    }
    threat.value.y = this.threat < 0.01 ? 0 : this.threat
  }

  // Every face has its own dream until there is somebody there. Then they are one.
  private faces(m: Zombie, s: Scene, move: string, t: number, dead: boolean, after: number) {
    const p = s.sim.state.players[m.beast?.aim ?? ''] ?? s.player,
      watched = !dead && p.inside === m.inside && p.hp > 0 && move !== 'listen'
    if (watched) aim.copy(p.id === s.player.id ? s.eye : v.set(p.x, p.y + 1.5, p.z)).applyMatrix4(this.inverse)
    else if (move === 'listen') aim.set(0, 1.2, -9)
    for (const [i, rest] of facing.entries()) {
      const name = 'head' + i,
        bone = this.bone[name],
        beat = this.beat * (0.5 + 0.13 * i) + i * 2.1
      const way = v.copy(rest)
      if (watched || (move === 'listen' && t > 0.8 + 0.12 * i)) {
        way.copy(aim).sub(this.rest[name]).normalize()
        const off = way.angleTo(rest),
          most = 1.05
        if (off > most) way.lerpVectors(rest, way, most / off).normalize()
      } else if (!dead) {
        way.x += 0.34 * Math.sin(beat * 1.1)
        way.y += 0.25 * Math.sin(beat * 0.83 + 1)
      } else way.y -= 0.7 * smooth(after, 0.8 + i * 0.7, 2 + i * 0.7)
      way.normalize()
      // Together, and all at the same speed: that is the wrong part of it.
      q.setFromUnitVectors(rest, way)
      const h = this.heads[i]
      h.slerp(q, this.first ? 1 : 1 - Math.exp(-s.dt * (move === 'notice' ? 2.6 : watched ? 4.5 : 1.3)))
      bone.quaternion.copy(h)
      const calling = dead ? 1 - smooth(after, 0.5 + i * 0.8, 1.6 + i * 0.8) : move === 'cry' || move === 'open' ? 1 : move === 'notice' ? smooth(t, 0.7, 1) * 0.8 : move === 'listen' ? 0 : Math.max(0, Math.sin(beat * 1.7)) ** 3 * 0.55
      this.mouths[i] += (calling - this.mouths[i]) * Math.min(1, s.dt * 7)
      // Sculpted open: shut is the turn upward.
      this.bone['jaw' + i].quaternion.setFromEuler(e.set((0.36 - 0.62 * this.mouths[i]) * 1, 0, 0))
    }
  }

  private arms(m: Zombie, s: Scene, move: string, t: number, dead: boolean, slack: number) {
    const p = s.player,
      near = !dead && p.inside === m.inside ? Math.hypot(p.x - m.x, p.z - m.z) : 99
    const wants = 1 - smooth(near, 3.4, 6.5)
    for (const [i, rest] of hung.entries()) {
      const a = this.bone[`arm${i}A`],
        b = this.bone[`arm${i}B`],
        c = this.bone[`arm${i}C`],
        beat = this.beat * (0.9 + 0.17 * i) + i * 1.7
      // Stock still while it listens. Then every hand toward the door.
      const still = move === 'listen' ? 1 - 0.95 * bump(t, 0.1, 0.5, 1.3, 1.6) : 1
      const g = still * (1 - slack)
      q.copy(rest).multiply(q2.setFromEuler(e.set(0.32 * Math.sin(beat) * g, 0.2 * Math.sin(beat * 0.7) * g, 0.26 * Math.sin(beat * 1.3 + 1) * g)))
      const pull = move === 'listen' ? smooth(t, 1.5, 2) * (1 - smooth(t, 3, 3.4)) : wants
      if (pull > 0.01) {
        if (move === 'listen') v.set(0, 1.4, -9)
        else v.copy(s.eye).applyMatrix4(this.inverse).setY(1.25)
        v.sub(this.rest[`arm${i}A`]).normalize()
        q.slerp(q2.setFromUnitVectors(down, v), pull * 0.85)
      }
      if (slack) q.slerp(q2.setFromUnitVectors(down, v.set((i % 2 ? 1 : -1) * 0.25, -1, -0.35).normalize()), slack)
      this.reaching[i].slerp(q, this.first ? 1 : 1 - Math.exp(-s.dt * (pull > 0.3 ? 8 : 4)))
      a.quaternion.copy(this.reaching[i])
      const bend = 0.5 + 0.42 * Math.sin(beat * 1.1 + 2) * g
      b.quaternion.setFromEuler(e.set(bend * (1 - 0.8 * pull) * (1 - 0.6 * slack), 0, 0))
      c.quaternion.setFromEuler(e.set((-0.3 + 0.5 * Math.sin(beat * 2.3)) * g - 0.35 * pull, 0, 0.2 * Math.sin(beat * 1.9) * g))
    }
  }

  // The gate: ten arms folded over the light. They part a little at every
  // stage, and by the last there is nothing between you and it.
  private core(move: string, t: number, phase: number, dead: boolean, after: number) {
    const opening = move === 'open' ? 1 - smooth(t, 0.5, 1.5) : 0
    for (let i = 0; i < 5; i++)
      for (const side of [1, -1]) {
        const k = i * 2 + (side > 0 ? 0 : 1)
        const loose = (k * 7) % 5 / 5
        let want = 0.04 + 0.05 * Math.sin(this.beat * 1.35 + k)
        if (phase === 1) want += loose < 0.5 ? 0.85 + 0.35 * loose : 0.22
        if (phase > 1) want += 1.75 + 0.5 * loose
        if (dead) want = move === 'die-burst' ? 2.5 : Math.max(want, 1.3 + 0.8 * loose) * smooth(after, 0.6, 3)
        // Torn open rather than opened: they hold on, and then they can't.
        want = want * (1 - opening) + opening * (0.12 + 0.12 * Math.sin(t * 44 + k * 2))
        this.gate[k] += (want - this.gate[k]) * (move === 'open' ? 0.22 : 0.05)
        const g = this.gate[k]
        this.bone[`gate${side > 0 ? 'R' : 'L'}${i}`].quaternion.setFromEuler(e.set(-0.12 * g, -side * g, -side * 0.32 * g * (i < 2 ? 1 : -0.6)))
      }
    const thump = dead ? 1 - 0.35 * smooth(after, 1, 6) : 1 + 0.045 * Math.sin(this.beat * 2.7) + 0.05 * Math.max(0, Math.sin(this.beat * 2.7 + 0.8)) ** 6 + 0.09 * this.heave + 0.05 * phase
    this.bone.core.scale.setScalar(move === 'die-burst' && dead ? Math.max(0.2, 1.3 - after * 2) : thump)
  }

  private pose(l: Limb, m: Zombie, s: Scene, move: string, t: number, dead: boolean, after: number) {
    const i = l.index,
      side = i < 2 ? -1 : 1,
      upper = i === 1 || i === 2,
      beat = this.beat * 0.8 + i * 2.3,
      { root } = l,
      to = m.beast?.to
    const ground = (x: number, z: number) => {
      const p = v.set(x, 0, z).applyMatrix4(this.body.object.matrixWorld)
      return s.floor({ x: p.x, y: m.y + 0.5, z: p.z }) - m.y
    }
    let quiver = 0
    const idle = (rate = 1.8) => {
      if (upper) {
        // Looped over the crown and hanging in front, fingers testing the air.
        const x = side * (1.25 + 0.35 * Math.sin(beat * 0.7)),
          z = -2.35 - 0.4 * Math.sin(beat * 0.5)
        l.want({ x: root.x + side * 0.7, y: 3.9, z: -0.6 }, { x, y: 3.6, z: z - 0.5 }, { x: x + 0.25 * Math.sin(beat * 1.3), y: 1.35 + 0.35 * Math.sin(beat * 0.9), z }, rate)
      } else {
        // Along the floor, its hands walking a little way and coming back.
        const x = side * (3.4 + 0.5 * Math.sin(beat * 0.6)),
          z = -1.9 - 0.8 * Math.sin(beat * 0.43)
        l.want({ x: side * 2.6, y: 2.1, z: -0.7 }, { x: side * 3.4, y: 0.4 + Math.max(0, ground(side * 3.4, -1.2)), z: -0.8 }, { x, y: ground(x, z) + 0.16 + 0.1 * Math.abs(Math.sin(beat * 2.1)), z }, rate)
      }
    }
    if (dead) {
      // Each lets go in its own time and lies where it falls.
      const go = move === 'die-burst' ? 0.1 + 0.15 * i : 0.7 + 0.9 * i
      if (after < go) {
        quiver = 0.07
        l.want({ x: root.x * 1.3, y: 3.4, z: -0.9 }, { x: root.x * 1.8, y: 3.8, z: -2 }, { x: root.x * 2.1, y: 3.2, z: -3 }, 4)
      } else {
        const x = side * (upper ? 1.5 : 3.6),
          z = upper ? -4.2 : -2.6
        l.want({ x: side * 1.6, y: 1.5, z: -1.5 }, { x: x * 0.95, y: ground(x * 0.9, z * 0.8) + 0.12, z: z * 0.8 }, { x, y: ground(x, z) + 0.08, z }, 1.2 + (after - go) * 3)
      }
    } else if (to && (move === 'slam' || move === 'sweep' || move === 'snatch' || move === 'haul') && limbFor(m, to, move === 'snatch' || move === 'haul') === i) {
      const goal = w.set(to.x, to.y, to.z).applyMatrix4(this.inverse)
      const long = Math.hypot(goal.x, goal.z) || 1,
        ux = goal.x / long,
        uz = goal.z / long
      if (move === 'slam') {
        const r = nest.slam.far - 0.4
        if (t < 0.78) {
          // Up over its own back, as high as the web, and there it waits.
          quiver = 0.035 * smooth(t, 0.45, 0.7)
          l.want({ x: root.x + side * 0.3, y: 3.6, z: 0.1 }, { x: root.x - ux * 0.6, y: 5.1, z: -uz * 0.7 }, { x: root.x + ux * 1.2, y: 4.9, z: uz * 1.2 }, 7)
        } else if (t < 1.35) {
          const x = ux * r,
            z = uz * r
          // Over from its shoulder and onto the line it hits along, the whole way out.
          l.want({ x: root.x * 0.1 + ux * r * 0.3, y: t < 0.9 ? 3.4 : 0.9, z: root.z * 0.1 + uz * r * 0.3 }, { x: ux * r * 0.62, y: ground(ux * r * 0.62, uz * r * 0.62) + 0.22, z: uz * r * 0.62 }, { x, y: ground(x, z) + 0.14, z }, 34)
        } else idle(3.2)
      } else if (move === 'sweep') {
        const s0 = limbFor(m, to, false) > 1 ? 1 : -1,
          k = nest.sweep,
          u = clamp((t - 1) / 0.5, 0, 1),
          angle = t < 1 ? s0 * (k.wide + 0.3 * smooth(t, 0.3, 0.8)) : s0 * k.wide * (1 - 2 * u)
        if (t < 1.62) {
          const r = t < 1 ? 4.4 : k.far - 0.2,
            x = Math.sin(angle) * r,
            z = -Math.cos(angle) * r,
            lag = angle + (t >= 1 ? s0 * 0.42 : 0),
            mx = Math.sin(lag) * r * 0.55,
            mz = -Math.cos(lag) * r * 0.55
          quiver = t < 1 ? 0.03 * smooth(t, 0.5, 0.9) : 0
          l.want({ x: root.x + side * 0.5, y: 1.2, z: -0.7 }, { x: mx, y: ground(mx, mz) + 0.34, z: mz }, { x, y: ground(x, z) + (t < 1 ? 0.75 : 0.28), z }, t < 1 ? 5 : 40)
        } else idle(3)
      } else if (move === 'snatch') {
        const r = Math.min(nest.snatch.far, long + 0.3)
        if (t < 1.05) {
          // Drawn back in folds against the mass.
          quiver = 0.03 * smooth(t, 0.6, 0.95)
          l.want({ x: root.x - ux * 1.3, y: 3.8, z: 0.4 }, { x: root.x + side * 1.5, y: 2.5, z: -0.6 }, { x: root.x + ux * 0.9, y: 2.3, z: -1.1 }, 6)
        } else if (t < 1.5) l.want({ x: root.x + ux * r * 0.3, y: 2.6, z: root.z + uz * r * 0.3 }, { x: ux * r * 0.68, y: goal.y + 1.7, z: uz * r * 0.68 }, { x: ux * r, y: goal.y + 1.1, z: uz * r }, 26)
        else idle(2.6)
      } else {
        const pull = 0.12 * Math.sin(this.beat * 13)
        l.want({ x: root.x + ux * long * 0.3 + pull, y: 2.2, z: root.z + uz * long * 0.3 }, { x: ux * long * 0.68, y: goal.y + 1.35 + pull, z: uz * long * 0.68 }, { x: goal.x - ux * 0.25, y: goal.y + 1.12, z: goal.z - uz * 0.25 }, 24)
      }
    } else if (move === 'cry' || move === 'open') {
      quiver = 0.05
      const f = move === 'open' ? Math.sin(t * 7 + i * 1.6) : Math.sin(t * 3 + i)
      l.want({ x: root.x * 1.5, y: 3.7, z: -0.4 }, { x: side * (upper ? 1.6 : 3.4), y: 4.6 + 0.3 * f, z: -1.6 }, { x: side * (upper ? 1.9 : 4.3) + 0.8 * f, y: upper ? 4.7 : 3.7, z: -3 - 0.6 * f }, 6)
    } else if (move === 'notice') l.want({ x: root.x * 1.3, y: 3.5, z: -0.2 }, { x: side * (upper ? 1.3 : 3), y: 3.6, z: -1 }, { x: side * (upper ? 1.0 : 3.3), y: upper ? 3.4 : 2.2, z: -2.2 }, 1.6 + 3 * smooth(t, 0.6, 1.1))
    else if (move === 'listen' && t > 0.3 && t < 3) l.want({ x: root.x * 1.2, y: 3, z: -0.8 }, { x: root.x * 1.3, y: 2.3, z: -3 }, { x: root.x * 1.1, y: 1.7, z: t > 1.4 ? -5 : -3 }, t > 1.4 ? 3 : 0.6)
    else idle()
    l.update(s.dt, this.first, quiver, this.beat)
  }

  private swell(m: Zombie, move: string, t: number, dt: number, dead: boolean, after: number) {
    const to = m.beast?.to,
      gone = m.beast?.gone ?? 0
    for (const [i, sac] of this.sacs.entries()) {
      const bone = this.bone['sac' + i]
      const chosen = move === 'swell' && to && Math.hypot(sac.x - to.x, sac.z - to.z) < 0.3 && Math.abs(sac.y - to.y) < 0.5
      const want = gone & (1 << i) ? 0 : dead ? 0.7 - 0.25 * smooth(after, 1 + i * 0.5, 4 + i * 0.5) : chosen ? 1 + 0.55 * smooth(t, 0, 1.3) : 1 + 0.04 * Math.sin(this.beat * 1.35 + i)
      this.swollen[i] += (want - this.swollen[i]) * Math.min(1, dt * (want ? 9 : 26))
      const k = this.swollen[i] * sac.r
      bone.position.set(sac.x, sac.y, sac.z).applyMatrix4(this.inverse)
      bone.scale.setScalar(Math.max(1e-3, k))
      // Whoever is in there turns over, now and then, all at once.
      const roll = this.beat * 0.16 + i * 1.3 + 0.5 * smooth(Math.sin(this.beat * 0.41 + i * 2), 0.72, 1)
      bone.quaternion.setFromAxisAngle(up, chosen ? roll + 0.12 * Math.sin(t * 24) : roll)
    }
  }
  dispose() {
    this.object.removeFromParent()
    this.growth?.geometry.dispose()
    this.skinOf.material.dispose()
    this.body.dispose()
  }
}
const bump = (t: number, a: number, b: number, c: number, d: number) => smooth(t, a, b) * (1 - smooth(t, c, d))
export const broodSpecies = { file: 'brood', make: (model: Model, m: Zombie) => new BroodView(model, m) }

/** The street doors of the lobbies it has, as anybody outside sees them. */
export class Doors extends T.Group {
  private readonly grown = new Map<string, { mesh: T.Mesh; skin: ReturnType<typeof tissue>; m: Zombie; beat: number }>()
  private sim?: Simulation
  private look = 0
  private list: Zombie[] = []
  constructor(private readonly light: ActorLight) {
    super()
  }
  update(sim: Simulation, inside: boolean, eye: T.Vector3, day: number, dt: number) {
    if (sim !== this.sim) {
      this.sim = sim
      this.look = 0
      for (const id of [...this.grown.keys()]) this.drop(id)
    }
    this.visible = !inside
    if (inside) return
    this.look -= dt
    if (this.look <= 0) {
      this.look = 1.5
      this.list = sim.state.zombies.filter((m) => m.kind === 'brood' && m.inside)
    }
    const seen = new Set<string>()
    for (const m of this.list) {
      const room = sim.access.find((a) => a.id === m.inside)
      if (!room || Math.hypot(room.door.x - eye.x, room.door.z - eye.z) > 230) continue
      seen.add(m.id)
      let d = this.grown.get(m.id)
      if (!d) {
        const skin = tissue(this.light)
        d = { mesh: new T.Mesh(doorGrowth(m.beast?.seed ?? room.x), skin.material), skin, m, beat: 0 }
        d.mesh.position.set(room.door.x, room.door.y, room.door.z)
        d.mesh.rotation.y = Math.atan2(room.door.x - room.x, room.door.z - room.z)
        d.mesh.receiveShadow = true
        this.grown.set(m.id, d)
        this.add(d.mesh)
      }
      d.beat += dt
      const u = d.skin.uniforms
      u.beat.value = d.beat
      const dead = m.hp <= 0
      u.glow.value = dead ? Math.max(0, 1 - m.dead / 7) : 0.55 + 1.9 * (1 - day)
      u.wilt.value = dead ? smooth(m.dead, 1, 11) : 0
    }
    for (const id of [...this.grown.keys()]) if (!seen.has(id)) this.drop(id)
  }
  private drop(id: string) {
    const d = this.grown.get(id)!
    d.mesh.removeFromParent()
    d.mesh.geometry.dispose()
    d.skin.material.dispose()
    this.grown.delete(id)
  }
}
