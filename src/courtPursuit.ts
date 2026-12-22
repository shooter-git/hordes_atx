import { countyPoint, inCounty } from './civicGrade'

// The infected walk straight at whoever they are after and slide along what
// they meet. That is enough on open ground, but the terrace over Woodmansee
// Plaza is walled along the walk, so a body below it would push at the wall
// for ever. Here the way round is read from a small map of the open floor.
type Spot = { x: number; z: number }
const cell = 0.5,
  west = -18,
  north = -34,
  cols = 112,
  rows = 170,
  // A body is 0.35 m round; the spare keeps its slide off the corners.
  body = 0.42
const steps: [number, number, number][] = [
  [1, 0, 2],
  [0, 1, 2],
  [-1, 0, 2],
  [0, -1, 2],
  [1, 1, 3],
  [-1, 1, 3],
  [-1, -1, 3],
  [1, -1, 3],
]
export class CourtPursuit {
  private open?: Uint8Array
  private beside = new Map<number, number>()
  private fields = new Map<number, Uint16Array>()
  constructor(private blocked: (x: number, z: number, r: number) => boolean) {}
  private index(x: number, z: number) {
    const [u, v] = inCounty(x, z)
    const i = Math.floor((u - west) / cell),
      j = Math.floor((v - north) / cell)
    return i < 0 || j < 0 || i >= cols || j >= rows ? -1 : j * cols + i
  }
  private centre(k: number) {
    const [x, z] = countyPoint(
      west + ((k % cols) + 0.5) * cell,
      north + (Math.floor(k / cols) + 0.5) * cell
    )
    return { x, z }
  }
  private map() {
    if (this.open) return this.open
    const open = new Uint8Array(cols * rows)
    for (let k = 0; k < open.length; k++) {
      const { x, z } = this.centre(k)
      open[k] = this.blocked(x, z, body) ? 0 : 1
    }
    return (this.open = open)
  }
  /** The open cell a body stands in, or the nearest one to it. */
  private near(at: Spot) {
    // Someone out on the street is reached by way of the edge of the map.
    const [u, v] = inCounty(at.x, at.z)
    const hold = (x: number, n: number) => Math.max(0, Math.min(n - 1, Math.floor(x / cell)))
    const I = hold(u - west, cols),
      J = hold(v - north, rows),
      k = J * cols + I
    const open = this.map()
    if (open[k]) return k
    const known = this.beside.get(k)
    if (known !== undefined) return known
    let best = -1,
      least = Infinity
    for (let j = Math.max(0, J - 14); j < Math.min(rows, J + 15); j++)
      for (let i = Math.max(0, I - 14); i < Math.min(cols, I + 15); i++) {
        const d = (i - I) ** 2 + (j - J) ** 2
        if (d >= least || !open[j * cols + i]) continue
        least = d
        best = j * cols + i
      }
    this.beside.set(k, best)
    return best
  }
  /** Whether a straight walk keeps its shoulders off the walls. */
  private clear(a: Spot, b: Spot) {
    const open = this.map(),
      n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (cell * 0.6))
    for (let s = 1; s < n; s++) {
      const [u, v] = inCounty(a.x + ((b.x - a.x) * s) / n, a.z + ((b.z - a.z) * s) / n)
      // The four cells whose centres surround the point.
      const i = Math.floor((u - west) / cell - 0.5),
        j = Math.floor((v - north) / cell - 0.5)
      if (i < 0 || j < 0 || i + 1 >= cols || j + 1 >= rows) continue
      const k = j * cols + i
      if (!open[k] || !open[k + 1] || !open[k + cols] || !open[k + cols + 1]) return false
    }
    return true
  }
  /** Distances to a goal. The last few are kept: one for each player here. */
  private flood(goal: number) {
    const known = this.fields.get(goal)
    if (known) return known
    const oldest = this.fields.size < 8 ? undefined : this.fields.keys().next().value
    const open = this.map(),
      field = (oldest !== undefined && this.fields.get(oldest)) || new Uint16Array(open.length)
    if (oldest !== undefined) this.fields.delete(oldest)
    this.fields.set(goal, field)
    field.fill(65535)
    field[goal] = 0
    // Straight steps cost two and diagonals three, so three rings suffice.
    const rings: number[][] = [[goal], [], [], []]
    for (let d = 0, left = 1; left > 0; d++) {
      const ring = rings[d % 4]
      rings[d % 4] = []
      left -= ring.length
      for (const k of ring) {
        if (field[k] !== d) continue
        const i = k % cols,
          j = Math.floor(k / cols)
        for (const [di, dj, cost] of steps) {
          const I = i + di,
            J = j + dj,
            m = J * cols + I
          if (I < 0 || J < 0 || I >= cols || J >= rows || !open[m] || field[m] <= d + cost) continue
          if (di && dj && (!open[j * cols + I] || !open[J * cols + i])) continue
          field[m] = d + cost
          rings[(d + cost) % 4].push(m)
          left++
        }
      }
    }
    return field
  }
  /** Where to head next, or nothing when straight on is right. */
  next(from: Spot, to: Spot): Spot | undefined {
    if (this.index(from.x, from.z) < 0) return
    const start = this.near(from),
      goal = this.near(to)
    if (start < 0 || goal < 0 || start === goal || this.clear(from, to)) return
    const field = this.flood(goal)
    if (field[start] === 65535) return
    let k = start,
      aim = start,
      first = start
    for (let n = 0; n < 14 && field[k]; n++) {
      const i = k % cols,
        j = Math.floor(k / cols)
      let best = k
      for (const [di, dj] of steps) {
        const I = i + di,
          J = j + dj,
          m = J * cols + I
        if (I < 0 || J < 0 || I >= cols || J >= rows || field[m] >= field[best]) continue
        if (di && dj && (field[j * cols + I] === 65535 || field[J * cols + i] === 65535)) continue
        best = m
      }
      if (best === k) break
      k = best
      if (!n) first = k
      if (!this.clear(from, this.centre(k))) break
      aim = k
    }
    // Close to a wall, get to the middle of the open cell before turning.
    if (aim === start) {
      const c = this.centre(start)
      if (Math.hypot(c.x - from.x, c.z - from.z) < 0.2) aim = first
    }
    return this.centre(aim)
  }
  /** Open cells that cannot reach a goal, for the tests. */
  pockets(to: Spot) {
    const open = this.map(),
      field = this.flood(this.near(to)),
      out: [number, number][] = []
    for (let k = 0; k < open.length; k++)
      if (open[k] && field[k] === 65535)
        out.push([west + ((k % cols) + 0.5) * cell, north + (Math.floor(k / cols) + 0.5) * cell])
    return out
  }
}
