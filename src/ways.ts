// Which way a crowd walks to someone. The infected make straight for whoever
// they are after and slide along the walls, so round a corner most of them
// never arrive. This spreads out from a point over the open ground, a few
// cells a tick, and then knows from every cell how far it is on foot and which
// way to go. The director (src/pace.ts) starts its crowds only where there is a
// way, and leads them along it until they can see who they came for.
type Flat = { x: number; z: number }
type Pos = Flat & { y: number }
/** What of the city it goes by (src/sim.ts). */
type Land = {
  blocked(x: number, z: number, r: number): boolean
  /** Water with nothing over it, and with or without. */
  wet(x: number, z: number): boolean
  water(x: number, z: number): boolean
  /** The topmost ground, or what can be stepped on from a level. */
  ground(x: number, z: number, level?: number): number
  barred(from: Pos, x: number, z: number): boolean
}
/** Metres a cell. */
export const cell = 2.5
// Cells a side, so 130 m each way, and the longest walk it follows (metres).
const usual = 104
const furthest = 150
const shut = 65535
// Half metres a step: along, and across the diagonal.
const straight = 5,
  slant = 7
const steps = [
  [1, 0, straight], [-1, 0, straight], [0, 1, straight], [0, -1, straight],
  [1, 1, slant], [-1, 1, slant], [1, -1, slant], [-1, -1, slant],
] as const
// Two cells further apart in height than this have a wall between them.
const ledge = 1.3

/** The ground a body can stand on, looked up once for each cell and kept. */
export class Ground {
  private tiles = new Map<number, Float32Array>()
  private links = new Map<number, Uint8Array>()
  // The last of each, which the next one asked for is in more often than not.
  private tile: Float32Array = new Float32Array(0)
  private link: Uint8Array = new Uint8Array(0)
  private here = -1
  private there = -1
  /** Cells looked up so far: the slow part, so the work is counted in these. */
  looked = 0
  constructor(private readonly a: Land) {}
  /** Height of the ground in a cell, or NaN where nobody can stand. */
  at(i: number, j: number) {
    const key = ((i >> 4) + 4096) * 8192 + (j >> 4) + 4096
    if (key !== this.here) {
      if (this.tiles.size >= 200) this.tiles.clear()
      this.tile = this.tiles.get(key) ?? new Float32Array(256).fill(Infinity)
      this.tiles.set((this.here = key), this.tile)
    }
    const { tile } = this,
      k = (i & 15) * 16 + (j & 15)
    if (tile[k] === Infinity) {
      this.looked++
      const x = (i + 0.5) * cell,
        z = (j + 0.5) * cell
      tile[k] = this.a.blocked(x, z, 0.55) || this.a.wet(x, z) ? NaN : this.a.ground(x, z)
    }
    return tile[k]
  }
  /** Whether a body gets from there to a place close by without going round anything. */
  straight(from: Pos, x: number, z: number) {
    const n = Math.ceil(Math.hypot(x - from.x, z - from.z) / 0.5)
    let at = from
    for (let k = 1; k <= n; k++) {
      const u = from.x + ((x - from.x) * k) / n,
        v = from.z + ((z - from.z) * k) / n
      if (this.a.blocked(u, v, 0.3) || this.a.barred(at, u, v)) return false
      at = { x: u, y: this.a.ground(u, v, at.y + 0.4), z: v }
    }
    return true
  }
  /** The same for someone who comes from a level: under a bridge and not on it. */
  under(i: number, j: number, level: number) {
    this.looked += 0.5
    const x = (i + 0.5) * cell,
      z = (j + 0.5) * cell
    if (this.a.blocked(x, z, 0.55)) return NaN
    const y = this.a.ground(x, z, level + 0.4)
    return y < 0.4 && this.a.water(x, z) ? NaN : y
  }
  /**
   * Whether a body gets from the middle of a cell to that of the next one along
   * or down. A wall or a rail between them is thinner than a cell is wide.
   */
  open(i: number, j: number, down: boolean, y: number, top: boolean) {
    const key = ((i >> 4) + 4096) * 8192 + (j >> 4) + 4096
    if (key !== this.there) {
      if (this.links.size >= 200) this.links.clear()
      this.link = this.links.get(key) ?? new Uint8Array(256)
      this.links.set((this.there = key), this.link)
    }
    const tile = this.link,
      k = (i & 15) * 16 + (j & 15),
      known = down ? 4 : 1
    if (top && tile[k] & known) return !(tile[k] & (known * 2))
    this.looked += 0.6
    const x = (i + 0.5) * cell,
      z = (j + 0.5) * cell,
      u = down ? 0 : cell / 4,
      v = down ? cell / 4 : 0
    let shut = this.a.blocked(x + u * 2, z + v * 2, 0.5),
      at = { x, y, z }
    for (let n = 1; n < 5 && !shut; n++) {
      shut = this.a.barred(at, x + u * n, z + v * n)
      at = { x: x + u * n, y: this.a.ground(x + u * n, z + v * n, at.y + 0.4), z: z + v * n }
    }
    if (top) tile[k] |= known * (shut ? 3 : 1)
    return !shut
  }
}

export class Way {
  ready = false
  private readonly i0: number
  private readonly j0: number
  private readonly d: Uint16Array
  // The level each was reached on: on a bridge, or on what goes under it.
  private readonly h: Float32Array
  // Which of the steps led there.
  private readonly by: Uint8Array
  private rings: number[][] = Array.from({ length: slant + 1 }, () => [])
  private at = 0
  /** How many cells it leads through. */
  cells = 0
  /** `keep`: ground to stay off, however open it is. `side` and `most`: how many cells a side and how long a walk, where that is not enough. */
  constructor(
    private readonly ground: Ground,
    readonly to: Flat & { y?: number },
    private readonly keep?: (x: number, z: number) => boolean,
    private readonly side = usual,
    private readonly most = furthest
  ) {
    this.d = new Uint16Array(side * side).fill(shut)
    this.h = new Float32Array(side * side)
    this.by = new Uint8Array(side * side)
    this.i0 = Math.floor(to.x / cell) - side / 2
    this.j0 = Math.floor(to.z / cell) - side / 2
    // Someone on a low roof or against a wall is reached from the open ground round them.
    const c = side / 2
    for (let k = 0; k < 10 && !this.rings[0].length; k++) {
      const r = k % 5
      for (let i = c - r; i <= c + r; i++)
        for (let j = c - r; j <= c + r; j++) {
          if (Math.max(Math.abs(i - c), Math.abs(j - c)) !== r) continue
          // On the level they are on and with nothing in between, if there is such a place.
          const from = k < 5 && to.y !== undefined ? { ...to, y: to.y } : undefined,
            y = from ? this.level(i, j, from.y) : this.top(i, j)
          if (Number.isNaN(y) || (from && !(Math.abs(y - from.y) < 2 && this.ground.straight(from, (this.i0 + i + 0.5) * cell, (this.j0 + j + 0.5) * cell)))) continue
          this.d[i * side + j] = 0
          this.h[i * side + j] = y
          this.rings[0].push(i * side + j)
        }
    }
  }
  private top(i: number, j: number) {
    return this.ground.at(this.i0 + i, this.j0 + j)
  }
  // The ground there for someone coming from that level.
  private level(i: number, j: number, y: number) {
    const top = this.top(i, j)
    return Math.abs(top - y) < ledge ? top : this.ground.under(this.i0 + i, this.j0 + j, y)
  }
  private open(i: number, j: number, u: number, v: number, y: number) {
    const a = Math.min(i, u),
      b = Math.min(j, v)
    return this.ground.open(this.i0 + a, this.j0 + b, v !== j, y, Math.abs(this.top(i, j) - y) < 0.01)
  }
  private off(i: number, j: number) {
    return !!this.keep?.((this.i0 + i + 0.5) * cell, (this.j0 + j + 0.5) * cell)
  }
  /** Goes on with it until this many cells have been looked up or walked, and says whether it is done. */
  spread(look: number, walk = look * 16) {
    const until = this.ground.looked + look,
      { side } = this
    while (!this.ready && this.ground.looked < until && walk > 0) {
      const ring = this.rings[this.at % this.rings.length]
      const c = ring.pop()
      if (c === undefined) {
        // An empty ring all the way round: everywhere it can get to is done.
        if (++this.at > this.most * 2 || this.rings.every((r) => !r.length)) {
          this.ready = true
          this.rings = []
        }
        continue
      }
      if (this.d[c] !== this.at) continue
      walk--
      const i = (c / side) | 0,
        j = c % side,
        y = this.h[c]
      for (let k = 0; k < steps.length; k++) {
        const [di, dj, cost] = steps[k],
          u = i + di,
          v = j + dj
        if (u < 0 || v < 0 || u >= side || v >= side) continue
        const n = u * side + v
        if (this.d[n] <= this.at + cost) continue
        const h = this.level(u, v, y)
        if (!(Math.abs(h - y) < ledge)) continue
        // Never across the corner of a building.
        if (cost === slant) {
          const a = this.level(i, v, y),
            b = this.level(u, j, y)
          if (!(Math.abs(a - y) < ledge && Math.abs(b - y) < ledge)) continue
          if (this.off(i, v) || this.off(u, j) || !this.open(i, j, i, v, y) || !this.open(i, j, u, j, y) || !this.open(i, v, u, v, a) || !this.open(u, j, u, v, b)) continue
        } else if (!this.open(i, j, u, v, y)) continue
        if (this.off(u, v)) continue
        if (this.d[n] === shut) this.cells++
        this.d[n] = this.at + cost
        this.h[n] = h
        this.by[n] = k
        this.rings[(this.at + cost) % this.rings.length].push(n)
      }
    }
    return this.ready
  }
  private index(p: Flat) {
    const { side } = this,
      i = Math.floor(p.x / cell) - this.i0,
      j = Math.floor(p.z / cell) - this.j0
    return i < 1 || j < 1 || i >= side - 1 || j >= side - 1 ? -1 : i * side + j
  }
  /** Metres to walk from there, or Infinity where there is no way: on another level than the way is, for one. */
  from(p: Flat & { y?: number }) {
    const c = this.index(p)
    if (c < 0) return Infinity
    if (p.y !== undefined && this.d[c] !== shut && Math.abs(p.y - this.h[c]) > 1.6) return Infinity
    let d = this.d[c]
    if (d === shut)
      for (const [i, j] of steps) {
        const n = c + i * this.side + j
        if (p.y === undefined || Math.abs(p.y - this.h[n]) < 2) d = Math.min(d, this.d[n])
      }
    return d === shut ? Infinity : d / 2
  }
  /** Where to head for from there: this many cells further along the way. */
  next(p: Flat, ahead = 2): Pos | undefined {
    let c = this.index(p)
    if (c < 0) return
    for (let k = 0; k < ahead && this.d[c]; k++) {
      if (this.d[c] === shut) c = this.beside(c)[0] ?? c
      else {
        const [i, j] = steps[this.by[c]]
        c -= i * this.side + j
      }
    }
    if (this.d[c] === shut) return
    return this.spot(c)
  }
  // The cell and those round it that are on the way, the nearest to the end of it first.
  private beside(c: number) {
    const { side } = this,
      i = (c / side) | 0,
      j = c % side
    if (i < 1 || j < 1 || i >= side - 1 || j >= side - 1) return []
    return [c, ...steps.map(([u, v]) => c + u * side + v)].filter((n) => this.d[n] !== shut).sort((a, b) => this.d[a] - this.d[b])
  }
  /**
   * The same for one that is held up: a wall may run through the very cell it is
   * in, with the way on the other side. The best place beside it that it can get to.
   */
  round(p: Flat, tries: number, clear: (to: Pos) => boolean): Pos | undefined {
    const c = this.index(p)
    if (c < 0) return
    for (const n of this.beside(c)) {
      const to = this.spot(n)
      if (Math.hypot(to.x - p.x, to.z - p.z) < 0.7) return this.next(to, 1)
      if (clear(to)) return to
      if (!--tries) return
    }
  }
  /** The other way: this many cells further off, along whatever leads there. */
  away(p: Flat, ahead: number): Pos | undefined {
    const { side } = this
    let c = this.index(p)
    if (c < 0) return
    if (this.d[c] === shut) c = this.beside(c).pop() ?? c
    for (let k = 0; k < ahead && this.d[c] !== shut; k++) {
      const i = (c / side) | 0,
        j = c % side
      let best = c
      if (i < 1 || j < 1 || i >= side - 1 || j >= side - 1) break
      for (const [di, dj] of steps) {
        const n = c + di * side + dj
        if (this.d[n] === shut || this.d[n] <= this.d[best]) continue
        // The very step the way was found by, or one with nothing in between.
        const [u, v] = steps[this.by[n]]
        if (n - u * side - v === c || ((!di || !dj) && this.open(i, j, i + di, j + dj, this.h[c]))) best = n
      }
      if (best === c) break
      c = best
    }
    return this.d[c] === shut ? undefined : this.spot(c)
  }
  private spot(c: number): Pos {
    return { x: (this.i0 + ((c / this.side) | 0) + 0.5) * cell, y: this.h[c], z: (this.j0 + (c % this.side) + 0.5) * cell }
  }
  /** One of its cells, by a number from 0 to 1. */
  pick(r: number): Pos & { walk: number } {
    const all = this.d.length,
      c = Math.min(all - 1, Math.floor(r * all))
    return { ...this.spot(c), walk: this.d[c] === shut ? Infinity : this.d[c] / 2 }
  }
}
