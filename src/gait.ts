import { clamp, lerp, smoothstep } from 'three/src/math/MathUtils.js'

// How the living walk. Each foot is set down at a place in the street and stays
// there until it is picked up again, so it can't slide, whatever the speed, the
// direction or the stops and starts of a position that arrives in steps. Only
// where the body has got to and which way it faces are known: the rest is worked
// out from those. src/survivors.ts bends the legs to reach the feet.

const tau = Math.PI * 2
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const ease = (t: number) => t * t * (3 - 2 * t)
// Speed (m/s), one full stride of both feet (m), the way the body covers over a
// foot that is down (m), hip height (m): of someone whose hips stand at 0.972 m.
// Walking the leg is all but straight as it takes the weight; running it gives.
const paces = [
  [0, 0.75, 0.45, 0.958],
  [1, 1.2, 0.68, 0.952],
  [1.5, 1.5, 0.82, 0.946],
  [2.3, 1.86, 0.92, 0.93],
  [2.85, 2.12, 0.88, 0.912],
  [4.6, 2.92, 0.84, 0.9],
  [7.2, 3.95, 0.92, 0.888],
  [9.1, 4.5, 0.98, 0.882],
]
function paceAt(v: number, k: number) {
  let i = 1
  while (i < paces.length - 1 && paces[i][0] < v) i++
  const a = paces[i - 1],
    b = paces[i],
    t = clamp((v - a[0]) / (b[0] - a[0]), 0, 1)
  return { stride: lerp(a[1], b[1], t) * k, hold: lerp(a[2], b[2], t) * k, hip: lerp(a[3], b[3], t) * k }
}
/** Whose legs they are, in metres. */
export type Build = {
  /** Hip to ankle, stretched. */
  leg: number
  /** The ankle over a flat sole, and from there to the ball of the foot and back to the heel's edge. */
  ankle: number
  ball: number
  heel: number
  /** Half the width between the hips. */
  half: number
}
export const standard: Build = { leg: 0.88, ankle: 0.092, ball: 0.128, heel: 0.058, half: 0.105 }

export type Foot = {
  // The flat sole's place under the ankle, and which way it points.
  x: number
  y: number
  z: number
  yaw: number
  // Down at 1; on its way from the last place at less.
  t: number
  from: [number, number, number, number]
  start: number
  // How far the heel is off the ground (up), or the toe (below zero).
  tilt: number
  // Where the ankle is.
  at: [number, number, number]
}
const foot = (): Foot => ({ x: 0, y: 0, z: 0, yaw: 0, t: 1, from: [0, 0, 0, 0], start: 0, tilt: 0, at: [0, 0, 0] })
export type Step = { x: number; y: number; z: number; yaw: number; dt: number; floor: (x: number, z: number) => number; flying?: boolean; bladed?: number; vy?: number }

export class Gait {
  /** Their size against the paces above, and how far a leg reaches. */
  private readonly k: number
  private readonly reach: number
  constructor(readonly build: Build = standard) {
    this.k = (build.leg + build.ankle) / 0.972
    this.reach = build.leg * 0.985
    this.hip = this.height = 0.958 * this.k
  }
  feet = [foot(), foot()]
  /** Metres a second, and that split along and across the way the body faces. */
  speed = 0
  ahead = 0
  aside = 0
  phase = 0
  /** Where the hips are over the ground, and which way they point. */
  hip = 0.958
  hipYaw = 0
  ground = 0
  /** 0 standing, 1 at a full run. */
  run = 0
  /** 0 to 1 while off the ground. */
  air = 0
  going = false
  /** Where to draw the body: its place, with the jerks of its journey over the network smoothed out. */
  x = 0
  z = 0
  /** How hard they are speeding up along and across the way they face (m/s2): the body leans into it. */
  surge = 0
  sway = 0
  private vx = 0
  private vz = 0
  private was?: { x: number; y: number; z: number; yaw: number }
  private back = false
  private dip = 0
  private dipping = 0
  private fell = 0
  private low = 0
  // How fast the body is turning (radians a second), since when it isn't, and
  // the foot that last took a step round.
  private spin = 0
  private faced = 0
  private settled = 1
  private pause = 0
  private last = -1

  /** Which leg is forward: 1 the left, -1 the right. */
  get swing() {
    return Math.cos(this.phase * tau) * clamp(this.speed / 1.6, 0, 1) * (1 - this.air)
  }
  reset(s: Step) {
    this.was = { x: s.x, y: s.y, z: s.z, yaw: s.yaw }
    this.x = s.x
    this.z = s.z
    this.surge = this.sway = this.speed = this.vx = this.vz = this.ahead = this.aside = this.run = this.air = this.dip = this.dipping = 0
    this.hipYaw = this.faced = s.yaw
    this.spin = 0
    this.settled = 1
    this.last = -1
    this.ground = s.y
    this.going = false
    for (let i = 0; i < 2; i++) {
      const f = this.feet[i]
      this.rest(s, i, f)
      f.y = s.floor(f.x, f.z)
      f.t = 1
      f.tilt = 0
    }
  }
  // Where a foot stands when nobody is going anywhere: the left a little ahead
  // and the right turned out, more so behind a weapon.
  private rest(s: Step, i: number, out: { x: number; z: number; yaw: number }, yaw = s.yaw) {
    const side = i ? 1 : -1,
      b = s.bladed ?? 0
    this.put(s, yaw, side * (0.112 + 0.03 * b) * this.k, ((i ? -0.05 : 0.045) + side * -0.1 * b) * this.k, out)
    out.yaw = yaw + side * 0.16 + (i ? 0.36 : 0.02) * b
  }
  private put(s: Step, yaw: number, right: number, forward: number, out: { x: number; z: number }) {
    out.x = s.x + Math.cos(yaw) * right + Math.sin(yaw) * forward
    out.z = s.z + Math.sin(yaw) * right - Math.cos(yaw) * forward
  }
  private lift(f: Foot, start: number) {
    f.from = [f.x, f.y, f.z, f.yaw]
    f.start = Math.min(start, 0.9)
    f.t = 0
  }

  update(s: Step) {
    const { dt } = s
    if (!this.was || Math.hypot(s.x - this.was.x, s.z - this.was.z) > 1.6 || Math.abs(s.y - this.was.y) > 2.5) this.reset(s)
    if (dt <= 0) return
    // Positions arrive in steps. Carry on at the speed so far and lean toward
    // where the body really is: no lag on a steady run, no lurches either.
    const real = this.was!
    real.x = s.x
    real.y = s.y
    real.z = s.z
    const k = 1 - Math.exp(-dt * 15),
      push = (k * k) / (2 - k) / dt
    const ex = s.x - this.x - this.vx * dt,
      ez = s.z - this.z - this.vz * dt
    this.x += this.vx * dt + ex * k
    this.z += this.vz * dt + ez * k
    this.vx += ex * push
    this.vz += ez * push
    const px = (ex * push) / dt,
      pz = (ez * push) / dt
    s = { ...s, x: this.x, z: this.z }
    const v = (this.speed = Math.hypot(this.vx, this.vz))
    const cos = Math.cos(s.yaw),
      sin = Math.sin(s.yaw)
    this.ahead = this.vx * sin - this.vz * cos
    this.aside = this.vx * cos + this.vz * sin
    this.run = smoothstep(v, 2.4, 6.4)
    const slow = 1 - Math.exp(-dt * 6)
    this.surge += (clamp(px * sin - pz * cos, -14, 14) - this.surge) * slow
    this.sway += (clamp(px * cos + pz * sin, -14, 14) - this.sway) * slow
    this.ground += (s.y - this.ground) * (1 - Math.exp(-dt * (s.flying ? 60 : 14)))
    this.spin += (turn(s.yaw - this.faced) / dt - this.spin) * (1 - Math.exp(-dt * 12))
    this.faced = s.yaw
    this.settled = Math.abs(this.spin) > 0.25 ? 0 : this.settled + dt
    this.pause = Math.max(0, this.pause - dt)
    const still = !this.going
    this.going = v > (this.going ? 0.3 : 0.55)
    const dx = v > 0.05 ? this.vx / v : 0,
      dz = v > 0.05 ? this.vz / v : 0

    // The hips lead the way they are going as far as the body can twist; past
    // square on, the legs go backwards instead.
    const way = Math.atan2(this.aside, this.ahead),
      wide = Math.abs(way)
    if (this.going) this.back = wide > (this.back ? 1.62 : 1.95)
    const lead = this.back ? turn(way + Math.PI) : way
    const twist = this.going ? clamp(lead * 0.72, -0.8, 0.95) : clamp(turn((this.feet[0].yaw + this.feet[1].yaw) / 2 - s.yaw) + (turn(this.feet[1].yaw - this.feet[0].yaw) < -2 ? Math.PI : 0), -0.55, 0.55)
    const want = s.yaw + (Math.abs(twist) > 1 ? 0 : twist)
    this.hipYaw += turn(want - this.hipYaw) * (1 - Math.exp(-dt * 11))
    const off = turn(this.hipYaw - s.yaw)
    if (Math.abs(off) > 0.95) this.hipYaw = s.yaw + Math.sign(off) * 0.95

    // Shorter steps going backwards or sideways.
    const pace = paceAt(v, this.k),
      short = 1 - 0.24 * smoothstep(wide, 0.7, 2.2)
    const stride = pace.stride * short,
      hold = Math.min(pace.hold * short, stride * 0.62),
      down = hold / stride,
      // Running, a foot comes down nearer the body, or it would brake it.
      reach = lerp(0.43, 0.36, this.run)
    const forward = Math.cos(way - (this.back ? Math.PI : 0)) * (this.back ? -1 : 1)
    if (this.going) this.phase = (this.phase + (v * dt) / stride) % 1
    if (this.going && still) {
      // Off on whichever foot is further behind.
      const [l, q] = this.feet.map((f) => f.x * dx + f.z * dz)
      this.phase = (down + 0.02 + (l < q ? 0 : 0.5)) % 1
    }
    // Setting off, or turning about, the body gets ahead of its feet: hurry.
    if (this.going)
      for (let i = 0; i < 2; i++) {
        const f = this.feet[i],
          p = (this.phase + i * 0.5) % 1
        if (f.t < 1 || p >= down) continue
        const late = (s.x - f.x) * dx + (s.z - f.z) * dz - (p * stride - hold * reach)
        if (late > 0.04) this.phase = (this.phase + Math.min(late / stride, down - p + 0.01, dt * 3)) % 1
      }

    // ---- In the air ----
    const falling = !!s.flying
    if (falling) this.fell = Math.min(this.fell, s.vy ?? 0)
    else if (this.air > 0.5 && this.fell) {
      // Down again: the feet stay where they land and the knees give.
      for (const f of this.feet) {
        f.x = f.at[0]
        f.z = f.at[2]
        f.y = s.floor(f.x, f.z)
        f.t = 1
      }
      this.dipping -= clamp(-this.fell * 0.22, 0, 1.9)
      this.fell = 0
      this.ground = s.y
    }
    this.air = clamp(this.air + (falling ? dt * 9 : -dt * 14), 0, 1)
    // A knee's spring.
    this.dipping += (-this.dip * 190 - this.dipping * 21) * dt
    this.dip = clamp(this.dip + this.dipping * dt, -0.24, 0.05)

    // ---- Each foot ----
    for (let i = 0; i < 2; i++) {
      const f = this.feet[i],
        other = this.feet[1 - i],
        side = i ? 1 : -1
      const p = (this.phase + i * 0.5) % 1,
        airing = p >= down,
        u = airing ? (p - down) / (1 - down) : 0
      const goal = { x: 0, z: 0, yaw: 0 }
      const far = Math.hypot(f.x - s.x, f.z - s.z),
        landing = f.t < 1
      if (this.going) {
        if (f.t >= 1 && !falling && ((airing && u < 0.55) || far > 0.62 || (far > 0.44 && (f.x - s.x) * dx + (f.z - s.z) * dz < 0))) this.lift(f, airing ? u : 0)
        if (f.t < 1) f.t = airing ? Math.max(f.t, (u - f.start) / (1 - f.start)) : Math.min(1, f.t + dt / 0.09)
        // Where the body will be when this foot comes down, and a step beyond.
        const left = (1 - Math.min(1, f.t)) * (1 - f.start) * (stride - hold) + hold * reach
        const apart = lerp(0.088, 0.052, this.run) + 0.03 * Math.abs(Math.sin(lead))
        this.put(s, this.hipYaw, side * apart, 0, goal)
        goal.x += dx * left
        goal.z += dz * left
        goal.yaw = this.hipYaw + side * 0.09
      } else {
        // Turning on the spot, a foot is set down ahead of the turn, where the
        // body is about to face, and left there until the body has come well
        // round past it: a few whole steps, not a shuffle after every degree.
        const takes = clamp(0.35 - 0.05 * Math.abs(this.spin), 0.15, 0.35)
        const beyond = f.t < 1 ? clamp(this.spin * ((1 - f.t) * takes + 0.24), -0.75, 0.75) : 0
        this.rest(s, i, goal, s.yaw + beyond)
        if (f.t < 1) {
          f.t = Math.min(1, f.t + dt / takes)
          if (f.t >= 1) this.pause = 0.03
        } else if (other.t >= 1 && !falling && !this.pause) {
          // Once the turn is over, a last step squares up what is left of it.
          const over = this.settled > 0.22,
            apart = over ? 0.085 : 0.17,
            twist = over ? 0.36 : 0.52
          const err = (g: { x: number; z: number; yaw: number }, q: Foot) => Math.max(Math.hypot(q.x - g.x, q.z - g.z) / apart, Math.abs(turn(q.yaw - g.yaw)) / twist)
          const theirs = { x: 0, z: 0, yaw: 0 }
          this.rest(s, 1 - i, theirs)
          const mine = err(goal, f),
            yours = err(theirs, other),
            opens = this.spin > 0 === !!i
          // The foot on the side of the turn opens it, for they would cross the
          // other way about, and then they take turns. Neither goes twice
          // unless it is left far behind.
          if (over) this.last = -1
          const first = over ? mine >= yours : this.last < 0 ? opens : this.last !== i
          if (mine > 1 && (first || mine > 2)) {
            this.lift(f, 0)
            this.last = i
          }
        }
      }
      if (landing && f.t >= 1) f.y = s.floor(f.x, f.z)
      // ---- Heel and toe ----
      const walk = 1 - this.run
      let tilt = 0
      if (f.t >= 1) {
        const q = this.going && !airing ? p / down : 0
        if (this.going && !airing) {
          const push = smoothstep(q, 0.5, 1) * lerp(0.62, 0.86, this.run),
            strike = (1 - smoothstep(q, 0, 0.2)) * 0.26 * walk
          tilt = forward > 0 ? forward * (push - strike) : -forward * (0.42 * (1 - smoothstep(q, 0, 0.3)) - 0.2 * smoothstep(q, 0.7, 1))
        }
        f.tilt += (tilt - f.tilt) * (1 - Math.exp(-dt * 30))
      } else {
        const t = f.t,
          e = ease(t)
        const floor = s.floor(goal.x, goal.z)
        f.x = lerp(f.from[0], goal.x, e)
        f.z = lerp(f.from[2], goal.z, e)
        f.yaw = f.from[3] + turn(goal.yaw - f.from[3]) * e
        // Up behind first when running, then through; clear of any step.
        const high = this.going ? lerp(0.075, 0.3, this.run) * lerp(1, 0.6, clamp(-forward, 0, 1)) : 0.055
        const rise = Math.max(0, floor - f.from[1])
        f.y = lerp(f.from[1], floor, smoothstep(t, 0, rise > 0.05 ? 0.55 : 0.95)) + (high * (1 - 0.55 * Math.min(1, rise / 0.3)) + rise * 0.2) * Math.sin(Math.PI * t ** lerp(0.85, 0.66, this.run))
        const kick = lerp(0.45, 1.15, this.run) * Math.max(0, forward),
          toe = 0.24 * walk * Math.max(0, forward)
        tilt = this.going ? kick * (1 - smoothstep(t, 0.25, 0.8)) - toe * smoothstep(t, 0.6, 1) + 0.42 * Math.max(0, -forward) * smoothstep(t, 0.6, 1) : 0.3 * Math.sin(Math.PI * t)
        f.tilt += (tilt - f.tilt) * (1 - Math.exp(-dt * 26))
      }
    }

    // ---- The hips ----
    // Walking they are highest over the foot that is down; running, lowest.
    const beat = Math.cos((this.phase - down / 2) * tau * 2),
      amount = clamp(v / 1.4, 0, 1) * (1 - this.air)
    const bob = beat * lerp(0.018, -0.034, smoothstep(v, 2.3, 4.2)) * amount
    this.hip += (pace.hip - 0.005 * (s.bladed ?? 0) - this.hip) * (1 - Math.exp(-dt * 10))
    let most = Infinity
    for (let i = 0; i < 2; i++) {
      const f = this.feet[i],
        side = i ? 1 : -1
      this.stand(f)
      // Off the ground nothing holds the body down.
      if (falling || this.air > 0.99) continue
      const hx = s.x + Math.cos(this.hipYaw) * side * this.build.half,
        hz = s.z + Math.sin(this.hipYaw) * side * this.build.half
      const want = this.ground + this.hip + bob
      if (f.t < 1) {
        // A foot in the air comes along with the leg, not the other way round.
        const dx = f.at[0] - hx, dy = f.at[1] - want, dz = f.at[2] - hz
        const pull = Math.min(1, (this.reach - 0.012) / Math.hypot(dx, dy, dz))
        f.at[0] = hx + dx * pull
        f.at[1] = want + dy * pull
        f.at[2] = hz + dz * pull
        continue
      }
      // A leg at full stretch brings the heel up before it brings the hips down.
      let gap = Math.hypot(f.at[0] - hx, f.at[2] - hz)
      // One in front of the body goes back on its heel instead.
      const before = (f.at[0] - hx) * Math.sin(f.yaw) - (f.at[2] - hz) * Math.cos(f.yaw) > 0
      for (let n = 0; n < 6 && this.going && (before ? f.tilt > -0.45 && f.tilt < 0.02 : f.tilt > -0.02 && f.tilt < 0.95) && f.at[1] + Math.sqrt(Math.max(0.01, this.reach ** 2 - gap ** 2)) < want; n++) {
        f.tilt += before ? -0.07 : 0.09
        this.stand(f)
        gap = Math.hypot(f.at[0] - hx, f.at[2] - hz)
      }
      most = Math.min(most, f.at[1] + Math.sqrt(Math.max(0.09, this.reach ** 2 - gap ** 2)) - this.ground)
    }
    if (this.air > 0) {
      // Off the ground: one knee up in front, the other leg trailing.
      const c = Math.cos(s.yaw),
        n = Math.sin(s.yaw),
        reachDown = clamp(-(s.vy ?? 0) / 6, 0, 1)
      for (let i = 0; i < 2; i++) {
        const f = this.feet[i],
          side = i ? 1 : -1,
          ahead = (i ? -0.2 : 0.2) * (1 - 0.6 * reachDown),
          up = (i ? 0.25 : 0.3) * (1 - 0.7 * reachDown)
        f.at[0] = lerp(f.at[0], s.x + c * side * 0.11 + n * ahead, this.air)
        f.at[1] = lerp(f.at[1], this.ground + this.build.ankle + up, this.air)
        f.at[2] = lerp(f.at[2], s.z + n * side * 0.11 - c * ahead, this.air)
        f.tilt = lerp(f.tilt, 0.5 * (1 - reachDown), this.air)
        f.yaw += turn(s.yaw - f.yaw) * this.air
      }
    }
    const free = this.hip + bob + this.dip
    const over = Math.max(0, free - most)
    this.low = Math.max(over, this.low * Math.exp(-dt * 15))
    this.height = free - this.low
  }
  height = 0.95
  /** How far the knees have given, landing: below zero is down. */
  get dipped() {
    return this.dip
  }
  // The ankle over a foot rolled up on its ball or back on its heel.
  private stand(f: Foot) {
    const up = f.tilt > 0,
      { ball, heel, ankle } = this.build,
      arm = up ? ball : -heel,
      c = Math.cos(f.tilt),
      n = Math.sin(f.tilt)
    const forward = arm - arm * c + ankle * n,
      high = arm * n + ankle * c
    f.at[0] = f.x + Math.sin(f.yaw) * forward
    f.at[1] = f.y + high
    f.at[2] = f.z - Math.cos(f.yaw) * forward
  }
}
