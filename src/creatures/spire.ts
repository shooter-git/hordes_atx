// The Spire as drawn. src/creatures/spireMind.ts decides; this turns its
// surface, its heading and its move into a body. See docs/spire.md.
import * as T from 'three'
import type { Zombie } from '../sim'
import { bearing, Carcass, ease } from './carcass'
import { blank, sample } from './limbs'
import type { CreatureView, Scene, Species } from './menagerie'
import type { Model } from './model'
import { scars } from './scars'
import { half, on, spireMoves } from './spireMind'
import { spireBuild, spireClips, spireGait, spireStride, spireTrunk, type SpireClip } from './spireMoves'
import { spireTiming } from './spireTiming'

const up = new T.Vector3(0, 1, 0),
  m4 = new T.Matrix4()
const design = {
  builds: spireBuild,
  trunk: spireTrunk,
  hanging: [{ bones: ['rope', 'rope2', 'rope3'], tail: [0.055, 0.8, 0.13] as const }],
  tears: { 0: 'foreL' },
}
/** Moves in which the head goes on looking at whoever it wants. */
const looks: { [move: string]: number } = { roost: 1, idle: 1, creep: 0.9, run: 0.7, feel: 0.5, listen: 0.35, peer: 0.7, coil: 0.8, land: 0.4, ride: 0.3 }
const melt: { [move: string]: number } = { leap: 0.12, land: 0.09, stagger: 0.08, roost: 0.7, peer: 0.35, coil: 0.25, dieFolding: 0.1, dieUnwinding: 0.12 }

class Spire implements CreatureView {
  readonly object = new T.Group()
  private readonly body: Carcass
  private readonly target = blank()
  private readonly was = new T.Vector3()
  /** Which way it is going along its surface. */
  private readonly heading = new T.Vector3(0, -1, 0)
  private readonly normal = new T.Vector3()
  private readonly turn = new T.Quaternion()
  private readonly at = new T.Vector3()
  private readonly velocity = new T.Vector3()
  private started = false
  private surface = -1
  private phase = Math.random()
  private pace = 0
  private yaw = 0
  private pitch = 0
  private marked = 0
  private fell = false
  /** How it held the wall when it was killed. */
  private gripped?: T.Quaternion
  private beat = 0
  constructor(model: Model) {
    this.body = new Carcass(model, 'body', design)
    this.object.add(this.body.object)
  }
  update(m: Zombie, s: Scene) {
    const b = m.beast,
      dt = s.dt,
      dead = m.hp <= 0
    const move = spireMoves[b?.move ?? 1]?.name ?? 'idle',
      where = b?.phase ?? on.flat
    const here = this.at.set(m.x, m.y, m.z)
    if (!this.started) this.was.copy(here)
    const went = this.velocity.subVectors(here, this.was)
    const moved = went.length() < 2 ? went.length() : 0
    this.was.copy(here)
    if (dt > 0 && moved) went.divideScalar(dt)
    else went.set(0, 0, 0)

    this.settle(m, move, where, dead, s)
    this.gait(m, move, moved, dt, s, where)
    this.pick(m, move, dead, dt)
    this.look(m, move, dead, s)
    this.body.draw(dt)
    this.body.wear(m, s, this.velocity)
    this.body.detail(this.body.object.position.distanceTo(s.eye), s.quality)
    this.started = true
  }
  /** Where it is and which way is up for it. */
  private settle(m: Zombie, move: string, where: number, dead: boolean, s: Scene) {
    const { normal, heading, at, velocity: went, body } = this,
      b = m.beast
    const ahead = new T.Vector3(Math.sin(m.yaw), 0, -Math.cos(m.yaw))
    let leap = this.started && where !== this.surface
    if (dead && b?.to) {
      this.fall(m, s)
      return
    }
    if (where === on.wall) {
      normal.copy(ahead).negate()
      if (this.surface !== where) heading.set(0, move === 'peer' || (b?.to && b.to.y > m.y) ? 1 : -1, 0)
      const v = went.clone().addScaledVector(normal, -went.dot(normal))
      if (v.length() > 0.4) turnTo(heading, v.normalize(), normal, s.dt * 5)
      else if (move === 'peer') turnTo(heading, up, normal, s.dt * 6)
      else if (move === 'roost' || move === 'feel') turnTo(heading, new T.Vector3(0, b?.to && b.to.y > m.y + 2 ? 1 : -1, 0), normal, s.dt * 0.8)
      else if (move === 'coil' && b?.to) {
        const to = new T.Vector3(b.to.x - m.x, b.to.y - m.y - half, b.to.z - m.z)
        turnTo(heading, to.addScaledVector(normal, -to.dot(normal)).normalize(), normal, s.dt * 7)
      }
      at.set(m.x + ahead.x * 0.33, m.y + half, m.z + ahead.z * 0.33)
      // Peering, it hangs from the edge by its hands.
      if (move === 'peer') at.y -= 0.86
    } else if (where === on.air) {
      const v = went.clone()
      heading.copy(v.lengthSq() > 1 ? v.normalize() : ahead)
      if (Math.abs(heading.y) > 0.85) heading.lerp(ahead, 0.5).normalize()
      normal.copy(up).addScaledVector(heading, -up.dot(heading)).normalize()
      at.y += 0.25
      leap = leap && this.surface === on.wall
    } else {
      heading.copy(ahead)
      normal.copy(up)
      if (where === on.flat && !m.roof) {
        const y = s.floor({ x: m.x, y: m.y, z: m.z })
        if (Math.abs(y - m.y) < 1) at.y = y
        const f = s.floor({ x: m.x + ahead.x, y: m.y, z: m.z + ahead.z }) - s.floor({ x: m.x - ahead.x, y: m.y, z: m.z - ahead.z })
        if (Math.abs(f) < 1) heading.setY(f / 2).normalize()
        normal.addScaledVector(heading, -up.dot(heading)).normalize()
      }
    }
    m4.makeBasis(new T.Vector3().crossVectors(heading, normal), normal, heading.clone().negate())
    body.stand(at, this.turn.setFromRotationMatrix(m4), s.dt, leap)
    // Its own marks round the place it sleeps, there before you were.
    if (where === on.wall && !this.started) for (let i = 0; i < 16; i++) this.scratch(m, s, true)
    this.surface = where
  }
  /** Shot off a wall: it folds as it drops, turning over, and lands as a bundle. */
  private fall(m: Zombie, s: Scene) {
    const from = m.beast!.to!,
      { body, at } = this
    const h = Math.max(0.05, from.y - m.y),
      time = Math.sqrt((2 * h) / 9.81),
      k = Math.min(1, m.dead / time)
    at.set(from.x + (m.x - from.x) * Math.min(1, k * 1.6), from.y + (half * (1 - k)) - h * k * k, from.z + (m.z - from.z) * Math.min(1, k * 1.6))
    const flat = new T.Quaternion().setFromAxisAngle(up, -m.yaw)
    this.gripped ??= this.started ? body.object.quaternion.clone() : flat.clone()
    const over = new T.Quaternion().setFromAxisAngle(new T.Vector3(Math.cos(m.yaw), 0, Math.sin(m.yaw)), Math.PI * 2 * Math.round(time * 0.55) * k)
    body.object.position.copy(at)
    body.object.quaternion.copy(this.gripped).slerp(flat, Math.min(1, k * 1.3)).premultiply(over)
    if (k >= 1 && !this.fell) {
      this.fell = true
      if (m.dead < time + 0.3) s.cue('spire-land', at.clone(), m.id)
    }
    this.surface = on.flat
  }
  private gait(m: Zombie, move: string, moved: number, dt: number, s: Scene, where: number) {
    const speed = dt > 0 ? moved / dt : 0,
      going = move === 'creep' || move === 'run'
    this.pace = ease(this.pace, move === 'run' ? Math.min(1, Math.max(0.35, (speed - 1.8) / 3.6)) : 0, 5, dt)
    if (!going) return
    this.phase += moved / (spireStride.creep + (spireStride.run - spireStride.creep) * this.pace)
    const beat = Math.floor(this.phase * 4)
    if (beat === this.beat) return
    this.beat = beat
    const p = this.body.joint(['handL', 'footR', 'handR', 'footL'][((beat % 4) + 4) % 4], new T.Vector3())
    s.cue(where === on.wall ? 'spire-scrape' : 'spire-step', p, m.id)
    // On a wall some of its holds leave a mark.
    if (where === on.wall && ++this.marked % 5 === 0) this.scratch(m, s, false)
  }
  private pick(m: Zombie, move: string, dead: boolean, dt: number) {
    const t = dead ? m.dead : m.beast?.t ?? 0
    if (move === 'creep' || move === 'run') {
      const lame = m.beast && m.beast.gone & 1 ? 1 : 0
      spireGait(this.phase, this.pace, lame, this.target)
    } else sample(spireClips[(move in spireClips ? move : 'idle') as SpireClip], move === 'ride' ? t % spireTiming.ride : t, this.target)
    this.body.play(move === 'creep' || move === 'run' ? 'gait' : move, this.target, dt, melt[move] ?? 0.2)
  }
  /** The face stays on you, whatever the rest of it is doing. */
  private look(m: Zombie, move: string, dead: boolean, s: Scene) {
    const { body } = this,
      p = s.sim.state.players[m.beast?.aim ?? ''] ?? s.player
    let yaw = 0,
      pitch = 0
    const weight = dead ? 0 : (looks[move] ?? 0)
    if (weight && p.hp > 0) {
      const head = body.joint('head', new T.Vector3())
      const r = bearing(body.object, head, new T.Vector3(p.x, p.y + 1.55, p.z))
      if (r.far < 70) {
        yaw = T.MathUtils.clamp(r.yaw, -1.7, 1.7) * weight
        pitch = T.MathUtils.clamp(r.pitch, -0.9, 1.1) * weight
      }
    }
    const rate = move === 'roost' ? 0.9 : 7
    this.yaw = ease(this.yaw, yaw, rate, s.dt)
    this.pitch = ease(this.pitch, pitch, rate, s.dt)
    body.pose[10] += this.yaw * 0.55
    body.pose[13] += this.yaw * 0.45
    body.pose[9] += this.pitch * 0.4
    body.pose[12] += this.pitch * 0.4
  }
  private scratch(m: Zombie, s: Scene, about: boolean) {
    const ahead = new T.Vector3(Math.sin(m.yaw), 0, -Math.cos(m.yaw)),
      side = new T.Vector3().crossVectors(ahead, up)
    const wide = about ? 4.2 : 0.7,
      tall = about ? 5 : 1
    const p = new T.Vector3(m.x, m.y + half, m.z).addScaledVector(side, (Math.random() - 0.5) * 2 * wide)
    p.y += (Math.random() - 0.5) * 2 * tall
    // Only where there is wall to mark: a whole hand's breadth of it.
    const solid = (d: number, x = 0) => s.sim.solid(p.x + ahead.x * d + side.x * x, p.y, p.z + ahead.z * d + side.z * x)
    let d = 0
    while (d < 0.9 && !solid(d)) d += 0.04
    if (d >= 0.9 || !d || !solid(d + 0.05, 0.3) || !solid(d + 0.05, -0.3)) return
    p.addScaledVector(ahead, d - 0.02)
    const along = about ? new T.Vector3(side.x * 0.5 * (Math.random() - 0.5), 1, side.z * 0.5 * (Math.random() - 0.5)) : this.heading.clone()
    scars(s.world).cut(p, ahead.clone().negate(), along.normalize(), 0.34 + Math.random() * 0.2)
  }
  dispose() {
    this.object.removeFromParent()
    this.body.dispose()
  }
}
/** Swings a heading toward another within the plane across `normal`. */
function turnTo(v: T.Vector3, to: T.Vector3, normal: T.Vector3, by: number) {
  v.addScaledVector(normal, -v.dot(normal))
  if (v.lengthSq() < 1e-4) return void v.copy(to)
  v.normalize()
  const a = Math.atan2(new T.Vector3().crossVectors(v, to).dot(normal), v.dot(to))
  v.applyAxisAngle(normal, Math.sign(a) * Math.min(Math.abs(a), by)).normalize()
}

export const spire: Species = { file: 'spire', make: (model) => new Spire(model) }
