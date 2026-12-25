import { type CreekStreet, beside, creekStreetBarrier } from './creekStreets'
import type { Point } from './world'

// The way round for the infected where a street crosses a creek. A straight
// line can end at an abutment, a rail or the side of the fill, or under the
// deck somebody stands on. Round each bridge lies a small field of steps, up
// on the street and down beside it, tried once against the same walls and
// ground that stop a walker. It is searched from the hunted outward.
type Place = { x: number; y: number; z: number }
type Ground = (x: number, z: number, level?: number) => number

const pitch = 1.5,
  margin = 9,
  body = 0.32,
  // Planned a little clear of the walls, so that a walker's own steps fit.
  berth = 0.42,
  stride = 0.2,
  // Well inside what a walker climbs, whose own steps fall elsewhere.
  climb = 0.85,
  // Heights asked for in one go while a field is laid out.
  slice = 800
const turns = [
  [1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1],
]

class Field {
  private readonly columns: number
  private readonly rows: number
  private readonly x: number[] = []
  private readonly z: number[] = []
  private readonly y: number[] = []
  // The first node of each cell, which has one height or two.
  private first!: Int32Array
  // Eight steps from every node, -1 where there is none.
  private steps!: Int32Array
  private back!: number[][]
  private readonly costs = new Map<string, Float32Array>()
  private readonly work: Generator<void>
  private done = false
  constructor(readonly street: CreekStreet, private readonly ground: Ground) {
    const c = street
    this.columns = Math.ceil((c.to - c.from + 2 * margin) / pitch) + 1
    this.rows = Math.ceil((c.right - c.left + 2 * margin) / pitch) + 1
    this.work = this.build()
  }
  /** Whether it is laid out. A little more is at each asking: all at once would hold up a frame. */
  ready() {
    return this.done || (this.done = !!this.work.next().done)
  }
  private *build() {
    const c = this.street,
      ground = this.ground
    // The ground is asked for once every half metre, on the street and under it.
    const wide = (this.columns - 1) * 3 + 1,
      deep = (this.rows - 1) * 3 + 1,
      tops = new Float32Array(wide * deep),
      lows = new Float32Array(wide * deep)
    for (let j = 0; j < deep; j++)
      for (let i = 0; i < wide; i++) {
        const [x, z] = c.at(c.from - margin + (i * pitch) / 3, c.left - margin + (j * pitch) / 3),
          top = ground(x, z, 999)
        tops[j * wide + i] = top
        lows[j * wide + i] = c.passable ? ground(x, z, top - 1.4) : top
        if ((j * wide + i) % slice === slice - 1) yield
      }
    // As the game has it: up onto what is in reach, or else under it.
    const height = (i: number, j: number, y: number) => {
      const k = Math.max(0, Math.min(deep - 1, j)) * wide + Math.max(0, Math.min(wide - 1, i))
      return y < tops[k] - 1.1 ? lows[k] : tops[k]
    }
    this.first = new Int32Array(this.columns * this.rows + 1)
    for (let j = 0; j < this.rows; j++)
      for (let i = 0; i < this.columns; i++) {
        this.first[j * this.columns + i] = this.x.length
        const [x, z] = c.at(c.from - margin + i * pitch, c.left - margin + j * pitch),
          k = j * 3 * wide + i * 3
        for (const y of tops[k] - lows[k] > 1.2 ? [tops[k], lows[k]] : [tops[k]]) {
          this.x.push(x)
          this.z.push(z)
          this.y.push(y)
        }
      }
    this.first[this.columns * this.rows] = this.x.length
    this.steps = new Int32Array(this.x.length * 8).fill(-1)
    this.back = this.x.map(() => [])
    // How far it is down over each edge, every half metre.
    const drops = [c.left, c.right].map((edge, side) =>
      Float32Array.from({ length: wide }, (_, i) => {
        const s = c.from - margin + (i * pitch) / 3,
          k = side ? 0.1 : -0.1
        return Math.abs(ground(...c.at(s, edge - k), 999) - ground(...c.at(s, edge + k), 0))
      }),
    )
    const brink = (i: number, d: number, y: number) =>
      [c.left, c.right].some((edge, side) => {
        const I = Math.max(0, Math.min(wide - 1, Math.round(i))),
          s = c.from - margin + (i * pitch) / 3
        // Clear of a rail's end as well.
        if (c.rails[side] && Math.abs(d - edge) < berth && s > c.start(d) - berth && s < c.stop(d) + berth && y > c.height(s, d) - 1.2) return true
        return Math.abs(d - edge) < berth && drops[side][I] > climb && y > c.height(s, d) - 1.2
      })
    // From one node to the next, or nothing where a wall or an edge is in the way.
    const step = (i: number, j: number, a: number, b: number, from: number) => {
      let y = from
      const start = j * 3 * wide + i * 3
      let under = tops[start] - lows[start] > 0.3 && y < tops[start] - 1.1
      for (let k = 1; k <= 3; k++) {
        const I = i * 3 + a * k,
          J = j * 3 + b * k,
          next = height(I, J, y),
          covered = tops[J * wide + I] - lows[J * wide + I] > 0.3
        // The bank rises to the deck: nobody comes up through it.
        if (covered && (under ? next > tops[J * wide + I] - 1.2 : next < tops[J * wide + I] && next > tops[J * wide + I] - 1.2)) return
        under = covered && next < tops[J * wide + I] - 1.1
        if (Math.abs(next - y) > climb) return
        for (let q = 1; q <= 3; q++) {
          const t = q / 3 - 1,
            [x, z] = c.at(c.from - margin + ((I + a * t) * pitch) / 3, c.left - margin + ((J + b * t) * pitch) / 3)
          if (creekStreetBarrier(x, z, next + (next - y) * t, berth) || brink(I + a * t, c.left - margin + ((J + b * t) * pitch) / 3, next)) return
        }
        y = next
      }
      return y
    }
    for (let j = 0; j < this.rows; j++)
      for (let i = 0; i < this.columns; i++) {
        if ((j * this.columns + i) % (slice / 4) === 0) yield
        for (let n = this.first[j * this.columns + i]; n < this.first[j * this.columns + i + 1]; n++)
          for (let t = 0; t < 8; t++) {
            const [a, b] = turns[t]
            if (i + a < 0 || i + a >= this.columns || j + b < 0 || j + b >= this.rows) continue
            const cell = (j + b) * this.columns + i + a,
              y = step(i, j, a, b, this.y[n])
            if (y === undefined) continue
            for (let m = this.first[cell]; m < this.first[cell + 1]; m++)
              if (Math.abs(this.y[m] - y) < 0.4) {
                this.steps[n * 8 + t] = m
                this.back[m].push(n)
              }
          }
      }
  }
  private walk(m: Place, X: number, Z: number, r = berth) {
    return walk(this.ground, m, X, Z, r, true)
  }
  has(p: { x: number; z: number }) {
    return this.cell(p.x, p.z) >= 0
  }
  private outward(x: number, z: number, target: Place) {
    const l = Math.hypot(target.x - x, target.z - z) || 1,
      X = x + ((target.x - x) / l) * pitch,
      Z = z + ((target.z - z) / l) * pitch
    return this.cell(X, Z) < 0
  }
  private cell(x: number, z: number, i = 0, j = 0) {
    const a = Math.round((this.street.along(x, z) - this.street.from + margin) / pitch) + i,
      b = Math.round((this.street.across(x, z) - this.street.left + margin) / pitch) + j
    return a < 0 || b < 0 || a >= this.columns || b >= this.rows ? -1 : b * this.columns + a
  }
  /** How far it is from every node to the hunted, by way of the edge if they are further off. */
  private cost(target: Place) {
    const inside = this.has(target)
    const key = Math.round(target.x / 2) + ',' + Math.round(target.z / 2) + ',' + Math.round(target.y / 2)
    let f = this.costs.get(key)
    if (f) return f
    f = new Float32Array(this.x.length).fill(Infinity)
    const line: number[] = []
    for (let n = 0; n < this.x.length; n++) {
      const far = Math.hypot(this.x[n] - target.x, this.z[n] - target.z)
      const cell = inside ? -1 : this.cell(this.x[n], this.z[n])
      // Left by the rim only where the way on leads out, never back across.
      const rim = !inside && this.outward(this.x[n], this.z[n], target) && (cell % this.columns === 0 || cell % this.columns === this.columns - 1 || cell < this.columns || cell >= this.columns * (this.rows - 1))
      if (inside ? far < pitch * 1.5 && Math.abs(this.y[n] - target.y) < 0.9 && this.walk({ x: this.x[n], y: this.y[n], z: this.z[n] }, target.x, target.z) !== undefined : rim) {
        f[n] = far
        line.push(n)
      }
    }
    // Relaxed until nothing gets shorter. The field is small.
    for (let i = 0; i < line.length; i++) {
      const n = line[i]
      for (const m of this.back[n]) {
        const d = f[n] + Math.hypot(this.x[m] - this.x[n], this.z[m] - this.z[n])
        if (d < f[m] - 0.01) {
          f[m] = d
          line.push(m)
        }
      }
    }
    if (this.costs.size > 7) this.costs.delete(this.costs.keys().next().value!)
    this.costs.set(key, f)
    return f
  }
  at(n: number): Point {
    return [this.x[n], this.z[n]]
  }
  /** The node to walk to next: on from the one just come to, or else the best in reach. */
  way(m: Place, target: Place, reached = -1): number {
    const f = this.cost(target)
    let from = reached,
      best = Infinity
    // With room to spare if there is any.
    for (const r of [berth, 0.36, body]) {
      if (from >= 0) break
      for (let j = -2; j <= 2; j++)
        for (let i = -2; i <= 2; i++) {
          const cell = this.cell(m.x, m.z, i, j)
          if (cell < 0) continue
          for (let n = this.first[cell]; n < this.first[cell + 1]; n++) {
            const d = f[n] + Math.hypot(this.x[n] - m.x, this.z[n] - m.z)
            if (d >= best || Math.abs(this.y[n] - m.y) > 2) continue
            const y = this.walk(m, this.x[n], this.z[n], r)
            if (y === undefined || Math.abs(y - this.y[n]) > 0.5) continue
            best = d
            from = n
          }
        }
    }
    if (from < 0 || f[from] === Infinity) return -1
    let next = from
    for (let k = 0, n = from; k < 4; k++) {
      const on = this.onward(n, f)
      if (on < 0) break
      // The next step was tried from the node itself. Further ones only where a
      // straight walk still comes to them.
      if (k || reached < 0) {
        const y = this.walk(m, this.x[on], this.z[on])
        if (y === undefined || Math.abs(y - this.y[on]) > 0.3) break
      }
      next = n = on
    }
    return next
  }
  private onward(n: number, f: Float32Array) {
    let on = -1,
      least = Infinity
    for (let t = 0; t < 8; t++) {
      const q = this.steps[n * 8 + t]
      if (q < 0 || f[q] >= f[n]) continue
      const d = f[q] + Math.hypot(this.x[q] - this.x[n], this.z[q] - this.z[n])
      if (d < least) {
        least = d
        on = q
      }
    }
    return on
  }
}

const away = (c: CreekStreet, { x, z }: Place) => {
  const s = c.along(x, z),
    d = c.across(x, z)
  return s < c.from - margin || s > c.to + margin || d < c.left - margin || d > c.right + margin
}
const aloft = (c: CreekStreet, { x, y, z }: Place) => {
  const s = c.along(x, z),
    d = c.across(x, z)
  return d > c.left && d < c.right && s > c.from && s < c.to && y > c.height(s, d) - 1.1
}
export function creekWays(ground: Ground) {
  const fields = new Map<CreekStreet, Field>()
  // Where each is making for, kept until it gets there or the hunted moves on.
  const bound = new WeakMap<Place, { field: Field; node: number; asked: number; x: number; y: number; z: number }>()
  /** The next place to walk to, or nothing when the straight line serves. */
  return (m: Place, target: Place): Point | undefined => {
    const near = beside(m.x, m.z)
    // Of two bridges side by side, the one the hunted is at answers first.
    const order = near.length > 1 ? [...near].sort((a, b) => +away(a, target) - +away(b, target)) : near
    for (const c of order) {
      if (!c.bridged || !c.near(m.x, m.z)) continue
      const s = c.along(m.x, m.z),
        d = c.across(m.x, m.z),
        rim = margin + pitch
      if (s < c.from - rim || s > c.to + rim || d < c.left - rim || d > c.right + rim) continue
      const far = Math.hypot(target.x - m.x, target.z - m.z)
      if (far > 200) continue
      // Only the stretch by this bridge counts of a longer line.
      const part = Math.min(1, 45 / far)
      let f = fields.get(c)
      if (!f) fields.set(c, (f = new Field(c, ground)))
      const ready = f.ready()
      // A viaduct is so long that the way up lies far from the line between them.
      const apart = !!c.row.piers && ready && f.has(m) && f.has(target) && aloft(c, m) !== aloft(c, target)
      const x = m.x + (target.x - m.x) * part,
        z = m.z + (target.z - m.z) * part,
        y = apart ? undefined : walk(ground, m, x, z)
      if (y !== undefined && (part < 1 || Math.abs(y - target.y) < 0.9)) continue
      if (!ready || !f.has(m)) continue
      const last = bound.get(m)
      let reached = -1
      if (last && last.field === f && Math.hypot(last.x - target.x, last.z - target.z) < 3 && Math.abs(last.y - target.y) < 1) {
        const [a, b] = f.at(last.node),
          l = Math.hypot(a - m.x, b - m.z)
        if (l < 0.25) reached = last.node
        // Given up if something else holds it there.
        else if (l < 7 && ++last.asked < 60) return [a, b]
      }
      const node = f.way(m, target, reached)
      // From its rim the straight line leads on.
      if (node < 0 || node === reached) continue
      bound.set(m, { field: f, node, asked: 0, x: target.x, y: target.y, z: target.z })
      return f.at(node)
    }
  }
}
/** The height come to by walking straight there, or nothing if a wall stops it. */
function walk(ground: Ground, m: Place, X: number, Z: number, r = berth, wide = false) {
  const n = Math.max(1, Math.ceil(Math.hypot(X - m.x, Z - m.z) / (r === body ? stride / 2 : stride)))
  const l = Math.hypot(X - m.x, Z - m.z) || 1,
    side = [((Z - m.z) / l) * 0.2, ((m.x - X) / l) * 0.2]
  let y = m.y
  for (let k = 1; k <= n; k++) {
    const x = m.x + ((X - m.x) * k) / n,
      z = m.z + ((Z - m.z) * k) / n
    if (creekStreetBarrier(x, z, y, r)) return
    const next = ground(x, z, y)
    if (Math.abs(next - y) > climb) return
    // No edge right beside the way either.
    if (wide && (creekStreetBarrier(x + side[0], z + side[1], next, body) || creekStreetBarrier(x - side[0], z - side[1], next, body))) return
    if (wide && (Math.abs(ground(x + side[0], z + side[1], next) - next) > climb || Math.abs(ground(x - side[0], z - side[1], next) - next) > climb)) return
    y = next
  }
  return y
}
