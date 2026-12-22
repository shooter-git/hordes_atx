// The Howler as drawn: a singer, two lungs that fill where you can see them,
// and seven strings. src/creatures/howlerMind.ts decides. See docs/howler.md.
import * as T from 'three'
import type { Zombie } from '../sim'
import { bearing, Carcass, ease } from './carcass'
import { calls, howlerMoves } from './howlerMind'
import { howlerBuild, howlerClips, howlerGait, howlerStride, howlerTrunk, type HowlerClip } from './howlerMoves'
import { blank, sample } from './limbs'
import type { CreatureView, Scene, Species } from './menagerie'
import type { Model } from './model'

const up = new T.Vector3(0, 1, 0)
const design = {
  builds: howlerBuild,
  trunk: howlerTrunk,
  hanging: [
    { bones: ['cable', 'cable2', 'cable3'], tail: [0.86, 0.06, 0.16] as const },
    { bones: ['hair'], tail: [0, 1.72, 0.11] as const, stiff: 14, drag: 5 },
  ],
}
const looks: { [move: string]: number } = { idle: 1, walk: 0.8, run: 0.3, alert: 1, hunt: 0.8, shriek: 0.8, lash: 0.6, clutch: 0.6 }
const melt: { [move: string]: number } = { burst: 0.05, stagger: 0.08, dieBursting: 0.04, dieDeflating: 0.15, shriek: 0.1, swell: 0.18 }
const loud = new Set<string>([...calls, 'shriek'])

class Howler implements CreatureView {
  readonly object = new T.Group()
  private readonly body: Carcass
  private readonly target = blank()
  private readonly at = new T.Vector3()
  private readonly was = new T.Vector3()
  private readonly velocity = new T.Vector3()
  private readonly turn = new T.Quaternion()
  private phase = Math.random()
  private pace = 0
  private yaw = 0
  private pitch = 0
  private beat = 0
  private clock = Math.random() * 9
  private started = false
  /** How full each lung is drawn; it lags what the clip asks, and shakes. */
  private readonly fill = [0.2, 0.2]
  /** Where the strings hang when nothing plays them. */
  private readonly rest: number
  constructor(model: Model) {
    this.body = new Carcass(model, 'body', design)
    this.rest = this.body.bone('strings').position.x
    this.object.add(this.body.object)
  }
  update(m: Zombie, s: Scene) {
    const { body, at, velocity } = this,
      b = m.beast,
      dt = s.dt,
      dead = m.hp <= 0
    this.clock += dt
    const move = howlerMoves[b?.move ?? 0]?.name ?? 'idle'
    at.set(m.x, m.y, m.z)
    if (!this.started) this.was.copy(at)
    velocity.subVectors(at, this.was)
    const moved = velocity.length() < 2 ? velocity.length() : 0
    if (dt > 0 && moved) velocity.divideScalar(dt)
    else velocity.set(0, 0, 0)
    this.was.copy(at)
    if (!m.roof) {
      const y = s.floor(at)
      // Clear of the paint on the road, which is drawn over anything thinner.
      if (Math.abs(y - m.y) < 1) at.y = y + 0.025
    }
    body.stand(at, this.turn.setFromAxisAngle(up, -m.yaw), dt)

    const going = move === 'walk' || move === 'run',
      spent = b && b.wounds[2] >= 1 && b.wounds[3] >= 1 ? 1 : 0
    this.pace = ease(this.pace, move === 'run' ? 1 : 0, 5, dt)
    if (going) {
      // Backing away from you it steps backward.
      const back = velocity.x * Math.sin(m.yaw) - velocity.z * Math.cos(m.yaw) < 0 ? -1 : 1
      this.phase += (back * moved) / (howlerStride.walk + (howlerStride.run - howlerStride.walk) * this.pace)
      howlerGait(this.phase, this.pace, spent, this.target)
      const beat = Math.floor(this.phase * 2)
      if (beat !== this.beat) s.cue('howler-step', at, m.id)
      this.beat = beat
    } else sample(howlerClips[(move in howlerClips ? move : 'idle') as HowlerClip], dead ? m.dead : b?.t ?? 0, this.target)
    body.play(going ? 'gait' : move, this.target, dt, melt[move] ?? 0.22)
    this.look(m, dead ? 0 : looks[move] ?? 0, s)
    const ring = Math.min(1, body.pose[23]),
      singing = !dead && loud.has(move)
    // What it is putting out shakes the rest of it.
    if (ring > 0.5) {
      body.pose[12] += Math.sin(this.clock * 61) * 0.022 * ring
      body.pose[15] += Math.sin(this.clock * 47) * 0.05 * ring
    }
    body.draw(dt, () => this.open(body.pose[22]))
    this.breathe(m, dt, ring)
    body.wear(m, s, velocity)
    body.skin.pulse.value = ease(body.skin.pulse.value, singing ? 1 : Math.max(this.fill[0], this.fill[1]) ** 2, 8, dt)
    body.detail(body.object.position.distanceTo(s.eye), s.quality)
    this.started = true
  }
  /** The ribs part like shutters. */
  private open(k: number) {
    const { rig } = this.body
    rig.bend('flapL', 0, 0.62 * k - 0.08, 0)
    rig.bend('flapR', 0, 0.08 - 0.62 * k, 0)
  }
  private breathe(m: Zombie, dt: number, ring: number) {
    const { body, fill, clock } = this
    ;(['L', 'R'] as const).forEach((side, i) => {
      const burst = Math.max(0, ((m.beast?.wounds[2 + i] ?? 0) - 0.9) * 10)
      const want = Math.max(0, body.pose[20 + i]) * (1 - burst)
      // It goes down far faster than it fills when there is a hole in it.
      fill[i] = ease(fill[i], want, burst ? 16 : 11, dt)
      const k = fill[i],
        shake = ring * k * 0.02 * Math.sin(clock * 53 + i * 2)
      const sac = body.bone('sac' + side),
        lobe = body.bone('lobe' + side)
      // Slack, a lung hangs down its back; full, it stands above the shoulder.
      const slack = 1 - k,
        s = i ? 1 : -1
      sac.scale.setScalar(0.5 + 0.5 * k ** 0.6)
      sac.rotation.set(0.95 * slack ** 1.3 + 0.03 * Math.sin(clock * 1.9 + i), 0, s * 0.35 * slack)
      lobe.scale.set(0.5 + 0.5 * k + shake + 0.05 * k * k, 0.62 + 0.38 * k - shake, 0.42 + 0.58 * k + shake)
      if (burst > 0.5) {
        lobe.scale.set(0.42, 0.6, 0.22)
        sac.rotation.x = 1.25
      }
    })
    const strings = body.bone('strings')
    strings.scale.x = 1 + 0.16 * ring * Math.sin(clock * 113) + 0.25 * Math.max(0, body.pose[22])
    strings.position.x = this.rest + 0.004 * ring * Math.sin(clock * 97)
  }
  private look(m: Zombie, weight: number, s: Scene) {
    const { body } = this,
      p = s.sim.state.players[m.beast?.aim ?? ''] ?? s.player
    let yaw = 0,
      pitch = 0
    if (weight && p.hp > 0 && m.alert) {
      const r = bearing(body.object, body.joint('head', new T.Vector3()), new T.Vector3(p.x, p.y + 1.55, p.z))
      if (r.far < 50) {
        yaw = T.MathUtils.clamp(r.yaw, -1.3, 1.3) * weight
        pitch = T.MathUtils.clamp(r.pitch, -0.6, 0.7) * weight
      }
    }
    this.yaw = ease(this.yaw, yaw, 5, s.dt)
    this.pitch = ease(this.pitch, pitch, 5, s.dt)
    body.pose[10] += this.yaw * 0.4
    body.pose[13] += this.yaw * 0.6
    body.pose[12] += this.pitch * 0.7
  }
  dispose() {
    this.object.removeFromParent()
    this.body.dispose()
  }
}

export const howler: Species = { file: 'howler', make: (model) => new Howler(model) }
