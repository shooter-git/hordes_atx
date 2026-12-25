// Crumpling bodywork. Each struck vehicle gets a cage of masses joined by
// springs that yield: pushed past their limit they stay bent. What struck it is
// driven in as far as a real crash of that force goes, the nose and tail fold,
// the cabin holds, and the whole body rocks on its springs. The shader bends
// the drawn panels with the cage (src/fleetShade.ts).
//
// Nothing here is saved or sent: the simulation keeps only where a vehicle was
// hit and how hard (src/dents.ts), and every page works the same bend out of it.
import type { Dent } from './dents'
import { impact, share } from './toughness'

const rate = 480
// Crushed flat, a run of sheet and struts still takes up this much of its length.
const packed = 0.3
type Punch = {
  // Where it first touches, which way it goes in, and how far.
  x: number
  y: number
  z: number
  dx: number
  dz: number
  depth: number
  shape: Dent[4]
  wide: number
  // Seconds so far, and to go all the way in.
  t: number
  time: number
}

/** How far a dent goes in, in metres.
 *
 * Crash investigators read speed from crush with a straight line: a few mph
 * leave no mark, and from there every further mph is about as deep as the
 * last (Campbell, SAE 740565, 1974). How deep is our own estimate: 0.04 m per
 * m/s puts a saloon that meets a wall at 35 mph a little over half a metre
 * shorter. Energy goes as speed squared, and so does harm, so depth goes as
 * its root. */
export function crush(name: string, [, , , tenths, shape]: Dent, front: number, wide: number) {
  const harm = tenths / 10
  if (shape === 'body') return Math.min(0.2, wide * 0.24, 0.045 * Math.sqrt(harm))
  if (shape === 'blast') return Math.min(0.34, wide * 0.36, 0.045 * Math.sqrt(harm))
  const speed = Math.sqrt(harm / (impact.crash * share(name, 'crash')))
  return Math.min(front * 0.36, 0.8, Math.max(0.02, 0.04 * (speed - 2)))
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

export class SoftBody {
  readonly nx: number
  readonly ny: number
  readonly nz: number
  /** The corner the cage starts from, and its size, in the vehicle's own axes. */
  readonly lo: [number, number, number]
  readonly size: [number, number, number]
  /** For each node: how far it is from where it was built, and how crushed. */
  readonly offset: Float32Array
  private readonly home: Float32Array
  private readonly at: Float32Array
  private readonly was: Float32Array
  private readonly speed: Float32Array
  private readonly free: Uint8Array
  // Springs: two ends, length as built, length now, and how it yields.
  private readonly ends: Uint16Array
  private readonly built: Float32Array
  private readonly rest: Float32Array
  private readonly slack: Float32Array
  private readonly limit: Float32Array
  /** Goes up whenever the shape changes. */
  version = 0
  private punches: Punch[] = []
  // Blows nobody here saw land, still to be worked out.
  private due: Punch[] = []
  private known: { key: string; harm: number }[] = []
  // The rocking after a blow: which way, how much, since when.
  private rock = { x: 0, z: 0, t: 9 }
  private left = 0
  private over = 0

  constructor(
    readonly name: string,
    private hull: readonly [wide: number, front: number, rear: number, tall: number]
  ) {
    const [wide, front, rear, tall] = hull,
      small = wide < 0.7
    this.nx = small ? 3 : 6
    this.ny = small ? 4 : 5
    this.nz = small ? 9 : 15
    this.lo = [-wide - 0.03, 0, -front - 0.03]
    this.size = [2 * wide + 0.06, tall + 0.04, front + rear + 0.06]
    const n = this.nx * this.ny * this.nz
    this.home = new Float32Array(n * 3)
    this.free = new Uint8Array(n)
    this.offset = new Float32Array(n * 4)
    this.speed = new Float32Array(n * 3)
    this.was = new Float32Array(n * 3)
    // Behind the front axle and ahead of the back one people sit: a cage of
    // hard steel that is built not to give.
    // Its doors are thin all the same.
    const cabin = (z: number) => smooth(-front * 0.62, -front * 0.4, z) * (1 - smooth(rear * 0.45, rear * 0.72, z))
    const id = (i: number, j: number, k: number) => i + this.nx * (j + this.ny * k)
    for (let k = 0; k < this.nz; k++)
      for (let j = 0; j < this.ny; j++)
        for (let i = 0; i < this.nx; i++) {
          const a = id(i, j, k),
            z = this.lo[2] + (k / (this.nz - 1)) * this.size[2]
          this.home.set([this.lo[0] + (i / (this.nx - 1)) * this.size[0], (j / (this.ny - 1)) * this.size[1], z], a * 3)
          // The floor between the axles is the part the simulation moves.
          this.free[a] = j === 0 && cabin(z) > 0.6 ? 0 : 1
        }
    this.at = this.home.slice()
    const ends: number[] = [],
      built: number[] = [],
      slack: number[] = [],
      limit: number[] = []
    for (let k = 0; k < this.nz; k++)
      for (let j = 0; j < this.ny; j++)
        for (let i = 0; i < this.nx; i++)
          for (const [di, dj, dk] of [
            [1, 0, 0], [0, 1, 0], [0, 0, 1],
            [1, 1, 0], [1, -1, 0], [1, 0, 1], [1, 0, -1], [0, 1, 1], [0, 1, -1],
            [1, 1, 1], [1, -1, 1], [1, 1, -1], [1, -1, -1],
          ]) {
            const u = i + di, v = j + dj, w = k + dk
            if (u >= this.nx || v < 0 || v >= this.ny || w < 0 || w >= this.nz) continue
            const a = id(i, j, k), b = id(u, v, w)
            const skin = (i === 0 || i === this.nx - 1 || u === 0 || u === this.nx - 1) && Math.min(j, v) < this.ny - 2 && !small
            const hard = ((cabin(this.home[a * 3 + 2]) + cabin(this.home[b * 3 + 2])) / 2) * (skin ? 0.3 : 1)
            const diagonal = Math.abs(di) + Math.abs(dj) + Math.abs(dk) > 1
            ends.push(a, b)
            built.push(Math.hypot(this.home[a * 3] - this.home[b * 3], this.home[a * 3 + 1] - this.home[b * 3 + 1], this.home[a * 3 + 2] - this.home[b * 3 + 2]))
            slack.push((diagonal ? 3 : 1) * (0.9 - 0.75 * hard))
            limit.push(0.012 + 0.045 * hard)
          }
    this.ends = new Uint16Array(ends)
    this.built = new Float32Array(built)
    this.rest = this.built.slice()
    this.slack = new Float32Array(slack)
    this.limit = new Float32Array(limit)
  }

  /** Still moving. */
  get awake() {
    return this.left > 0
  }
  /** Some of its shape is still to be worked out by `catchUp`. */
  get behind() {
    return this.due.length > 0
  }

  /** Takes in where the vehicle has been hit. New blows are played out from
   * here by `run`; `past` ones, on a vehicle that comes into view already bent,
   * only leave their mark. */
  take(dents: readonly Dent[] = [], past = false) {
    const [wide, front, rear] = this.hull,
      total = (list: { harm: number }[]) => list.reduce((n, d) => n + d.harm, 0)
    const next = dents.map((d) => ({ key: d[4] + d[5], x: d[0], z: d[1], harm: d[3] }))
    const before = total(this.known),
      after = total(next)
    // Mended: beaten out by as much.
    if (after < before) this.beat(before ? Math.sqrt(after / before) : 0)
    else if (after > before)
      dents.forEach((d, i) => {
        const old = this.known[i]
        if (old && old.harm >= d[3] - 1) return
        const [x, z, y, , shape, way] = d,
          yaw = (way * Math.PI) / 18,
          dx = Math.sin(yaw),
          dz = -Math.cos(yaw),
          // From the side there is only half a car to go through, and people in it.
          reach = Math.min(dz > 0 ? front : rear, (1.5 * wide) / Math.max(0.01, Math.abs(dx)))
        const depth = crush(this.name, d, reach, wide),
          from = old ? crush(this.name, [x, z, y, old.harm, shape, way], reach, wide) : 0
        const time = shape === 'body' ? 0.05 : shape === 'blast' ? 0.03 : Math.max(0.05, Math.min(0.11, depth * 0.17))
        const punch = { x: x / 10, y: y / 10, z: z / 10, dx, dz, depth, shape, wide, t: 0, time }
        if (past) {
          this.due.push(punch)
          return
        }
        this.punches.push(punch)
        const kick = Math.min(1, (depth - from * 0.8) * (shape === 'body' ? 1.2 : 2.4))
        if (kick > this.still()) this.rock = { x: dx * kick, z: dz * kick, t: 0 }
        this.left = Math.max(this.left, 1.3)
      })
    this.known = next
  }
  /** Works out the oldest of the blows still due, in at most this many steps,
   * and says how many it took. */
  catchUp(steps = Infinity) {
    let spent = 0
    while (this.due.length && spent < steps) {
      const [p] = this.due,
        all = Math.ceil((p.time * 2 + 0.05) * rate),
        gone = Math.round(p.t * rate),
        some = Math.min(steps - spent, all - gone),
        played = this.punches
      this.punches = [p]
      this.advance(some)
      this.punches = played
      // Once it is off the metal it only counts the time to let that settle.
      p.t = (gone + some) / rate
      spent += some
      if (gone + some >= all) {
        this.due.shift()
        this.speed.fill(0)
      }
    }
    if (spent) this.write()
    return spent
  }
  private still() {
    return Math.hypot(this.rock.x, this.rock.z) * Math.exp(-4.5 * this.rock.t)
  }
  private beat(k: number) {
    const { at, home, rest, built } = this
    for (let i = 0; i < at.length; i++) at[i] = home[i] + (at[i] - home[i]) * k
    for (let i = 0; i < rest.length; i++) rest[i] = built[i] + (rest[i] - built[i]) * k
    this.speed.fill(0)
    this.write()
  }

  /** On by this many seconds. True when the shape has changed. */
  run(dt: number) {
    if (this.left <= 0) return false
    this.left -= dt
    this.rock.t += dt
    this.over += Math.min(dt, 0.05) * rate
    const steps = Math.floor(this.over)
    this.over -= steps
    // Once whatever struck it has gone and the springs are quiet, only the
    // rocking is left.
    if (this.punches.length || this.left > 0.9) this.advance(steps)
    if (this.left <= 0) {
      this.speed.fill(0)
      this.rock.t = 9
    }
    this.write()
    return true
  }

  private advance(steps: number) {
    const { at, was, speed, free, ends, built, rest, slack, limit } = this,
      h = 1 / rate,
      damp = Math.exp(-14 * h)
    for (let s = 0; s < steps; s++) {
      was.set(at)
      for (let i = 0; i < at.length; i++) at[i] += (speed[i] *= damp) * h
      for (let e = 0, i = 0; e < built.length; e++, i += 2) {
        const a = ends[i], b = ends[i + 1], fa = free[a], fb = free[b]
        if (!fa && !fb) continue
        const p = a * 3, q = b * 3
        const x = at[q] - at[p], y = at[q + 1] - at[p + 1], z = at[q + 2] - at[p + 2]
        const long = Math.sqrt(x * x + y * y + z * z) || 1e-6
        // Metal: springs back from a little, stays as it is bent by more, and
        // gets harder the more it has been folded.
        const folded = Math.abs(1 - rest[e] / built[e]),
          most = limit[e] + folded * 0.05
        if (long < rest[e] * (1 - most)) rest[e] = Math.max(built[e] * 0.3, long / (1 - most))
        else if (long > rest[e] * (1 + most)) rest[e] = Math.min(built[e] * 1.22, long / (1 + most))
        const k = (long - rest[e]) / long / (fa + fb + slack[e])
        if (fa) { at[p] += x * k; at[p + 1] += y * k; at[p + 2] += z * k }
        if (fb) { at[q] -= x * k; at[q + 1] -= y * k; at[q + 2] -= z * k }
      }
      for (const p of this.punches) {
        p.t += h
        // In fast and slowing, then away again as the vehicle comes off it.
        const u = p.t / p.time
        if (u < 2) this.press(p, u < 1 ? p.depth * Math.sin((u * Math.PI) / 2) : p.depth * (2 - u))
      }
      this.punches = this.punches.filter((p) => p.t < p.time * 2)
      for (let i = 0; i < at.length; i++) speed[i] = Math.max(-20, Math.min(20, (at[i] - was[i]) * rate))
    }
  }
  private press({ x, y, z, dx, dz, shape, wide }: Punch, deep: number) {
    const { at, home, free } = this
    for (let n = 0, i = 0; n < free.length; n++, i += 3) {
      if (!free[n]) continue
      const ox = at[i] - x, oz = at[i + 2] - z,
        into = ox * dx + oz * dz,
        // Across from the middle of it.
        off = Math.abs(ox * dz - oz * dx),
        up = home[i + 1] - y
      let lies = deep
      // A wall is flat. A post is narrow, and the metal wraps round it. A body
      // or a fist takes one spot, a blast a whole side.
      if (shape === 'post') lies -= off * 0.75
      else if (shape === 'body') lies -= (off * off + up * up * 0.7) * (0.55 / wide)
      else if (shape === 'blast') lies -= off * off * 0.06 + Math.max(0, up) * 0.05
      // The bumper and what is behind it go first, the roof hardly.
      else lies -= Math.max(0, up - 0.35) * 0.42
      if (lies <= 0) continue
      // Metal has a thickness: what lay behind is stacked up behind.
      lies += ((home[i] - x) * dx + (home[i + 2] - z) * dz) * packed
      if (into >= lies || into < -0.6) continue
      at[i] += dx * (lies - into)
      at[i + 2] += dz * (lies - into)
    }
  }

  private write() {
    this.version++
    const { at, home, offset, ends, rest, built, size, ny, nx } = this
    for (let n = 0, i = 0; n < offset.length; n += 4, i += 3) {
      offset[n] = at[i] - home[i]
      offset[n + 1] = at[i + 1] - home[i + 1]
      offset[n + 2] = at[i + 2] - home[i + 2]
      offset[n + 3] = 0
    }
    for (let e = 0; e < rest.length; e++) {
      const folded = Math.min(1, Math.abs(1 - rest[e] / built[e]) * 2)
      for (const n of [ends[e * 2], ends[e * 2 + 1]]) if (folded > offset[n * 4 + 3]) offset[n * 4 + 3] = folded
    }
    // A bonnet or a boot lid is held at both ends: shortened, it folds up in
    // the middle, as a card does pushed from its edge.
    const [, front, rear] = this.hull,
      { nz } = this
    if (this.nx > 3)
      for (const [from, by, long] of [[0, 1, front * 0.55], [nz - 1, -1, rear * 0.5]])
        for (let j = 2; j < ny; j++)
          for (let i = 0; i < nx; i++) {
            const short = offset[(i + nx * (j + ny * from)) * 4 + 2] * by
            if (short < 0.04) continue
            for (let k = from + by, u; (u = Math.abs(home[(i + nx * (j + ny * k)) * 3 + 2] - home[from * nx * ny * 3 + 2]) / long) < 1; k += by) {
              const n = (i + nx * (j + ny * k)) * 4,
                fold = Math.sin(Math.PI * Math.pow(u, 0.8))
              offset[n + 1] += Math.min(0.26, short * 0.42) * fold * (j === 2 ? 0.8 : 1)
              offset[n + 3] = Math.min(1, offset[n + 3] + short * fold * 0.6)
            }
          }
    // Thrown on its springs, above the wheels: it squats toward the blow and
    // comes back, about twice a second as cars do.
    const sway = this.rock.t < 2 ? Math.exp(-4.5 * this.rock.t) * Math.sin(this.rock.t * 15) : 0
    if (Math.abs(sway) < 0.004) return
    const { x, z } = this.rock,
      half = size[2] / 2
    for (let n = 0; n < offset.length / 4; n++) {
      const j = Math.floor(n / nx) % ny
      if (!j) continue
      const lift = j / (ny - 1)
      offset[n * 4] += sway * x * 0.1 * lift
      offset[n * 4 + 1] -= sway * 0.07 * ((home[n * 3 + 2] / half) * z + (home[n * 3] / size[0]) * 2 * x) * -1
      offset[n * 4 + 2] += sway * z * 0.06 * lift
    }
  }

  /** How far the metal at a point has moved, for what is fixed to it. */
  moved(x: number, y: number, z: number): [number, number, number] {
    const { nx, ny, nz, lo, size, offset } = this,
      cell = [x, y, z].map((v, k) => {
        const n = [nx, ny, nz][k] - 1,
          u = Math.max(0, Math.min(0.99999, (v - lo[k]) / size[k])) * n
        return [Math.floor(u), u - Math.floor(u)]
      })
    const out: [number, number, number] = [0, 0, 0]
    for (let c = 0; c < 8; c++) {
      const [i, j, k] = cell.map(([n], a) => n + ((c >> a) & 1)),
        w = cell.reduce((m, [, f], a) => m * ((c >> a) & 1 ? f : 1 - f), 1)
      for (let a = 0; a < 3; a++) out[a] += w * offset[(i + nx * (j + ny * k)) * 4 + a]
    }
    return out
  }
}
