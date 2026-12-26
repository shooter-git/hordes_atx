import * as T from 'three'
import { within } from './city'
import { stream } from './creekBeds'
import { handheld } from './device'
import { parkCover, parkFrame } from './lighting'
import { Batch, hash, type V } from './mesh'
import { parkMark, sheet } from './parkSheet'
import { rtin } from './rtin'
import { grove } from './trees'
import type { Crown, Deck, Zilker } from './zilker'
import { SpringsArt, paintSprings } from './springs'
import { frame as springs } from './springsPlan'
import { landmarks, moonlight, tower } from './zilkerSites'

// Draws Zilker Park. Two sheets of ground from the same heights, one within a
// few hundred metres of the camera and a coarse one past it; one picture of
// what covers them, painted from the survey's outlines the first time anyone
// comes near; the woods; and the few things the park is known by. Streets are
// part of the picture, as they are in the survey: only their kerbs and lines
// are built. docs/zilker.md.

export interface ParkMaterials {
  earth: T.Material
  asphalt: T.Material
  stone: T.Material
  paint: T.Material
  lamps: T.Material
  distant: T.Material
  /** The creeks' water, for the pool. */
  water?: T.Material
  /** Glass that one sees through. */
  film?: T.Material
}
type Heights = (x: number, z: number) => number

/** Squares of the near sheet, in posts of the survey's grid. */
const side = 64
/** The coarse sheet reads every fourth post, so it has the squares' corners. */
const stride = 4
const fold = 160
/** Blocks of trees past this are near enough to downtown to be kept apart. */
const eastern = -1920
const limits = { near: 0.045, far: 0.65 }

/** The ground as it is drawn: a hand's breadth under the first map's at the seam. */
class Surface {
  constructor(private park: Zilker) {}
  /** Whether a post lies on the seam with the first map. */
  private seam(x: number, z: number) {
    if (x < -2501) return false
    const { park } = this
    return !(park.has(x - 1, z - 1) && park.has(x + 1, z - 1) && park.has(x - 1, z + 1) && park.has(x + 1, z + 1))
  }
  /** The rock has a finer sheet, and the ground sinks out of its way. */
  private sunk(x: number, z: number, margin: number) {
    const f = this.park.ledge
    return (
      x > f.x + margin && z > f.z + margin && x < f.x + (f.cols - 1) * f.step - margin && z < f.z + (f.rows - 1) * f.step - margin
    )
  }
  height(c: number, r: number, every = 1) {
    const { x, z, step } = this.park.grid,
      X = x + c * step,
      Z = z + r * step
    // Barton Springs Pool has a sheet of its own (src/springsSheet.ts).
    if (X > springs.x && X < springs.X && Z > springs.z && Z < springs.Z) return -6
    let y = this.park.post(c, r)
    if (this.sunk(X, Z, every * step + 0.1)) y -= 2.4
    if (c % stride === 0 && r % stride === 0) {
      if (this.seam(X, Z)) y -= 0.085
    } else if ((c % stride === 0 || r % stride === 0) && this.seam(X, Z)) y -= 0.085
    return y
  }
  /** Whether a square touches the rim of that sheet, along which every post is used. */
  brim(c0: number, r0: number, c1: number, r1: number) {
    const { x, z, step } = this.park.grid,
      [a, b, A, B] = [x + c0 * step, z + r0 * step, x + c1 * step, z + r1 * step]
    return a <= springs.X && A >= springs.x && b <= springs.Z && B >= springs.z && !(a > springs.x && A < springs.X && b > springs.z && B < springs.Z)
  }
  slope(c: number, r: number, every = 1): V {
    const { park } = this,
      l = 2 * every * park.grid.step
    const u = (park.post(c - every, r) - park.post(c + every, r)) / l,
      w = (park.post(c, r - every) - park.post(c, r + every)) / l,
      k = Math.hypot(u, 1, w)
    return [u / k, 1 / k, w / k]
  }
}

type Tile = { x: number; z: number; c: number; r: number; group?: T.Group }
type Part = { at: T.BufferGeometry; whole: ArrayLike<number>; spans: { tile: number; from: number; to: number }[] }
type Coarse = { mesh: T.Mesh; whole: Uint16Array | Uint32Array; spans: { tile: number; from: number; to: number }[]; shown: string }
type Woods = { x: number; z: number; r: number; key?: number; rows: Crown[]; made?: T.Group }

export class ZilkerArt extends T.Group {
  private surface: Surface
  private tiles: Tile[] = []
  private coarse: Coarse[] = []
  private woods: Woods[] = []
  private apart = false
  private felled: T.Group[] = []
  private cells?: Set<number>
  private kerbs = new Map<number, [number, number][][]>()
  private sites = new T.Group()
  private springs?: SpringsArt
  private painted = false
  private laid = false
  private lights?: T.Object3D
  private night: { value: number }
  /** Whether the park is drawn at all from where the camera last was. */
  shown = false
  constructor(
    private park: Zilker,
    private material: ParkMaterials,
    night: { value: number }
  ) {
    super()
    this.name = 'Zilker'
    this.night = night
    this.surface = new Surface(park)
    const { x, z, step, cols, rows } = park.grid
    this.wide = (cols - 1) / stride
    this.squares = Uint8Array.from({ length: (this.wide * (rows - 1)) / stride }, (_, i) =>
      Number(park.has(x + ((i % this.wide) + 0.5) * stride * step, z + (Math.floor(i / this.wide) + 0.5) * stride * step))
    )
    for (let r = 0; r < rows - 1; r += side)
      for (let c = 0; c < cols - 1; c += side) {
        const X = x + c * step,
          Z = z + r * step
        const [i, j, n] = [c / stride, r / stride, side / stride]
        if (this.mixed(i, j, i + n, j + n) !== 'none') this.tiles.push({ x: X + fold / 2, z: Z + fold / 2, c, r })
      }
    this.add(this.sites)
    this.visible = false
  }
  get here() {
    return this.tiles.flatMap((t) => (t.group ? [t.group] : []))
  }
  // Ten metre squares that are this sheet's, as posts of the coarse one.
  private squares!: Uint8Array
  private wide = 0
  /** Whether all, some or none of a block of squares are this sheet's. */
  private mixed(c0: number, r0: number, c1: number, r1: number): 'all' | 'none' | 'some' {
    const { wide, squares } = this,
      high = squares.length / wide
    const first = c0 < wide && r0 < high ? squares[r0 * wide + c0] : 0
    for (let r = r0; r < r1; r++)
      for (let c = c0; c < c1; c++) if ((c < wide && r < high ? squares[r * wide + c] : 0) !== first) return 'some'
    return first ? 'all' : 'none'
  }
  private owns(x: number, z: number) {
    const { x: X, z: Z, step } = this.park.grid,
      c = Math.floor((x - X) / (stride * step)),
      r = Math.floor((z - Z) / (stride * step))
    return c >= 0 && r >= 0 && c < this.wide && this.squares[r * this.wide + c] === 1
  }
  /** Leaves out what the first map draws, what lies outside, and the lake's bed. */
  private kept(at: ArrayLike<number>, index: number[], place: (c: number, r: number) => V) {
    const out: number[] = []
    for (let i = 0; i < index.length; i += 3) {
      const p = [0, 1, 2].map((k) => place(at[index[i + k] * 2], at[index[i + k] * 2 + 1]))
      if (Math.max(p[0][1], p[1][1], p[2][1]) < -0.25) continue
      if (this.owns((p[0][0] + p[1][0] + p[2][0]) / 3, (p[0][2] + p[1][2] + p[2][2]) / 3)) out.push(index[i], index[i + 1], index[i + 2])
    }
    return out
  }
  private *lay() {
    const { x, z, step, cols, rows } = this.park.grid,
      wide = side * stride
    const parts: Part[] = []
    for (let r = 0; r < rows - 1; r += wide)
      for (let c = 0; c < cols - 1; c += wide) {
        yield
        const place = (i: number, j: number): V => [
          x + (c + i * stride) * step,
          this.surface.height(c + i * stride, r + j * stride, stride),
          z + (r + j * stride) * step,
        ]
        const net = rtin(
          side,
          (i, j) => this.surface.height(c + i * stride, r + j * stride, stride),
          limits.far,
          // No triangle crosses from one near piece to the next, or the seam.
          (c0, r0, c1, r1) => {
            if (c1 - c0 > side / stride || r1 - r0 > side / stride) return true
            const [i, j] = [c / stride, r / stride]
            return this.mixed(i + c0, j + r0, i + c1, j + r1) === 'some'
          }
        )
        const index = this.kept(net.at, net.index, place)
        if (!index.length) continue
        const g = sheet(net.at, index, place, (i, j) => this.surface.slope(c + i * stride, r + j * stride, stride), 1.6)
        // In the order of the near pieces they give way to.
        const all = g.index!.array,
          pos = g.attributes.position.array,
          bins = new Map<number, number[]>()
        for (let i = 0; i < all.length; i += 3) {
          const X = (pos[all[i] * 3] + pos[all[i + 1] * 3] + pos[all[i + 2] * 3]) / 3,
            Z = (pos[all[i] * 3 + 2] + pos[all[i + 1] * 3 + 2] + pos[all[i + 2] * 3 + 2]) / 3
          const k = this.tileAt(X, Z)
          let bin = bins.get(k)
          if (!bin) bins.set(k, (bin = []))
          bin.push(all[i], all[i + 1], all[i + 2])
        }
        const whole = all.slice() as Uint16Array | Uint32Array,
          spans: Coarse['spans'] = []
        let used = 0
        for (const [tile, bin] of bins) {
          whole.set(bin, used)
          spans.push({ tile, from: used, to: (used += bin.length) })
        }
        parts.push({ at: g, whole, spans })
      }
    this.join(parts)
    this.add(this.apron())
    this.laid = true
  }
  /** One mesh: it is few triangles, and seen whole from most places. */
  private join(parts: Part[]) {
    const g = new T.BufferGeometry(),
      spans: Coarse['spans'] = []
    for (const name of ['position', 'normal', 'uv']) {
      const list = parts.map((p) => p.at.attributes[name] as T.BufferAttribute),
        first = list[0]
      const all = new (first.array.constructor as Float32ArrayConstructor)(list.reduce((n, a) => n + a.array.length, 0))
      let at = 0
      for (const a of list) {
        all.set(a.array, at)
        at += a.array.length
      }
      g.setAttribute(name, new T.BufferAttribute(all, first.itemSize, first.normalized))
    }
    const count = parts.reduce((n, p) => n + p.whole.length, 0),
      whole = g.attributes.position.count > 65535 ? new Uint32Array(count) : new Uint16Array(count)
    let used = 0,
      base = 0
    for (const p of parts) {
      for (let i = 0; i < p.whole.length; i++) whole[used + i] = p.whole[i] + base
      for (const s of p.spans) spans.push({ tile: s.tile, from: s.from + used, to: s.to + used })
      used += p.whole.length
      base += p.at.attributes.position.count
    }
    g.setIndex(new T.BufferAttribute(whole.slice(), 1).setUsage(T.DynamicDrawUsage))
    g.computeBoundingSphere()
    const mesh = new T.Mesh(g, this.material.earth)
    mesh.receiveShadow = true
    this.coarse.push({ mesh, whole, spans, shown: '' })
    this.add(mesh)
  }
  private tileAt(x: number, z: number) {
    const { grid } = this.park,
      c = Math.floor((x - grid.x) / fold) * side,
      r = Math.floor((z - grid.z) / fold) * side
    return this.tiles.findIndex((t) => t.c === c && t.r === r)
  }
  /** The first map's ground at its western edge. */
  private first(z: number) {
    const t = this.park.first?.terrain
    return t && t.heights[Math.max(0, Math.min(t.rows - 1, Math.round((z - t.z) / t.step))) * t.cols] - 0.05
  }
  /** Land past the survey, for the eye to rest on until the haze takes over. */
  private apron() {
    const { x, z, step, cols, rows } = this.park.grid,
      at: number[] = [],
      y: number[] = [],
      index: number[] = []
    const reach = 2600,
      Z1 = z + (rows - 1) * step
    const put = (px: number, py: number, pz: number) => {
      at.push(px, pz)
      return y.push(py) - 1
    }
    const strip = (posts: [number, number][], du: number, dv: number) => {
      let before: number[] | undefined
      for (const [c, r] of posts) {
        const h = Math.max(0.2, this.park.post(c, r)),
          px = x + c * step,
          pz = z + r * step
        const row = [0, 0.12, 0.45, 1].map((t) => {
          const X = px + du * t * reach,
            Z = pz + dv * t * reach
          const edge = dv > 0 && px === -2500 ? this.first(Z) : undefined
          return put(X, edge ?? (t ? h * (1 - 0.3 * t) + 9 * t : h - 0.05), Z)
        })
        if (before)
          for (let k = 1; k < row.length; k++) index.push(before[k - 1], before[k], row[k - 1], row[k - 1], before[k], row[k])
        before = row
      }
    }
    const west: [number, number][] = [],
      south: [number, number][] = [],
      north: [number, number][] = []
    for (let r = 0; r < rows; r += 20) west.push([0, r])
    for (let c = 0; c < cols; c += 20) {
      if (x + c * step <= -2500) south.push([c, rows - 1])
      if (x + c * step <= -2500) north.push([c, 0])
    }
    // From here east the first map's ground goes on, and this meets its edge.
    south.push([(-2500 - x) / step, rows - 1])
    strip(west, -1, 0)
    strip(south, 0, 1)
    strip(north, 0, -1)
    // The two corners.
    for (const [sx, sz, c, r] of [
      [x, z, 0, 0],
      [x, Z1, 0, rows - 1],
    ]) {
      const h = Math.max(0.2, this.park.post(c, r)),
        v = r ? 1 : -1
      const a = put(sx, h - 0.05, sz),
        b = put(sx - reach, h * 0.7 + 9, sz),
        d = put(sx - reach, h * 0.7 + 9, sz + v * reach),
        e = put(sx, h * 0.7 + 9, sz + v * reach)
      index.push(a, b, d, a, d, e)
    }
    // Every triangle faces up.
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = [index[i] * 2, index[i + 1] * 2, index[i + 2] * 2]
      if ((at[b + 1] - at[a + 1]) * (at[c] - at[a]) < (at[b] - at[a]) * (at[c + 1] - at[a + 1]))
        [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]]
    }
    const g = new T.BufferGeometry(),
      n = y.length,
      pos = new Float32Array(n * 3),
      normal = new Float32Array(n * 3),
      uv = new Float32Array(n * 2)
    for (let i = 0; i < n; i++) {
      pos.set([at[i * 2], y[i], at[i * 2 + 1]], i * 3)
      normal[i * 3 + 1] = 1
      uv.set([at[i * 2] / 8, at[i * 2 + 1] / 8 + parkMark], i * 2)
    }
    g.setAttribute('position', new T.BufferAttribute(pos, 3))
    g.setAttribute('normal', new T.BufferAttribute(normal, 3))
    g.setAttribute('uv', new T.BufferAttribute(uv, 2))
    g.setIndex(index)
    g.computeBoundingSphere()
    return new T.Mesh(g, this.material.earth)
  }
  private near(tile: Tile) {
    const { x, z, step } = this.park.grid,
      { c, r } = tile,
      [a, b0] = [c / stride, r / stride],
      part = this.mixed(a, b0, a + side / stride, b0 + side / stride) === 'some'
    const place = (i: number, j: number): V => [x + (c + i) * step, this.surface.height(c + i, r + j), z + (r + j) * step]
    const net = rtin(
      side,
      (i, j) => this.surface.height(c + i, r + j),
      limits.near,
      part || this.surface.brim(c, r, c + side, r + side)
        ? (c0, r0, c1, r1) =>
            (part && this.mixed(a + (c0 >> 2), b0 + (r0 >> 2), a + Math.ceil(c1 / stride), b0 + Math.ceil(r1 / stride)) === 'some') ||
            this.surface.brim(c + c0, r + r0, c + c1, r + r1)
        : undefined
    )
    const g = new T.Group(),
      index = this.kept(net.at, net.index, place)
    if (index.length) {
      const m = new T.Mesh(
        sheet(net.at, index, place, (i, j) => this.surface.slope(c + i, r + j), 0.7),
        this.material.earth
      )
      m.receiveShadow = true
      g.add(m)
    }
    const b = this.trim(tile)
    if (b.pos.length) {
      const m = b.mesh(this.material.paint)
      m.castShadow = false
      g.add(m)
    }
    const posts = new Batch(),
      heads = new Batch()
    for (const [x, z, u, v] of this.lamps) {
      if (Math.abs(x - tile.x) > fold / 2 || Math.abs(z - tile.z) > fold / 2) continue
      const y = this.park.bare(x, z),
        turn = Math.atan2(-v, u)
      posts.cyl(0x40494b, x, y + 4.2, z, 0.105, 8.4, 0, 0, 7)
      posts.box(0x525e60, x + u * 1.15, y + 8.36, z + v * 1.15, 2.55, 0.14, 0.13, turn)
      heads.box(0xffe0ac, x + u * 1.93, y + 8.25, z + v * 1.93, 1, 0.14, 0.43, turn)
    }
    if (posts.pos.length) g.add(posts.mesh(this.material.paint), heads.mesh(this.material.lamps))
    return g
  }
  private lit?: [number, number, number, number][]
  /**
   * Street lamps, and which way each leans: along the streets of shops and
   * the road through the park, whose lanes run apart. The survey has no
   * lamps, so these are spaced as the city spaces its own.
   */
  private get lamps() {
    if (this.lit) return this.lit
    const { park } = this,
      paved = park.outlines('paved')
    const open = (x: number, z: number) => {
      let inside = false
      for (const p of paved)
        for (let i = 0, j = p.length - 1; i < p.length; j = i++)
          if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) inside = !inside
      return !inside && park.has(x, z) && !park.nearDeck(x, z) && !park.buildings.some((b) => within(x, z, b.p))
    }
    const out: [number, number, number, number][] = []
    for (const road of park.roads) {
      if (road.foot || road.w < 9 || !/^(BARTON SPRINGS|STERZING|TOOMEY|JESSIE|JOSEPHINE|KINNEY)/.test(road.name ?? '')) continue
      let along = 0,
        next = 16,
        side = 1
      for (let i = 1; i < road.p.length; i++) {
        const [ax, az] = road.p[i - 1],
          [bx, bz] = road.p[i],
          l = Math.hypot(bx - ax, bz - az)
        for (; next < along + l; next += road.w > 12 ? 24 : 42) {
          const t = (next - along) / l,
            u = ((az - bz) / l) * side,
            v = ((bx - ax) / l) * side
          // A little further back where the paving is wider than the street.
          for (let d = road.w / 2 + 0.7; d < road.w / 2 + 4; d += 0.6) {
            const x = ax + (bx - ax) * t + u * d,
              z = az + (bz - az) * t + v * d
            if (!open(x, z)) continue
            if (out.every(([a, b]) => Math.hypot(a - x, b - z) > 14)) out.push([x, z, -u, -v])
            break
          }
          if (road.w > 12) side = -side
        }
        along += l
      }
    }
    return (this.lit = out)
  }
  /** Kerbs and the lines down the middle of the streets. */
  private trim(tile: Tile) {
    const b = new Batch(),
      ground: Heights = (x, z) => this.park.bare(x, z)
    const keep = (k: number, run: [number, number][]) => {
      const runs = this.kerbs.get(k)
      if (runs) runs.push(run)
      else this.kerbs.set(k, [run])
    }
    if (!this.kerbs.size)
      for (const line of this.park.outlines('kerbs')) {
        let run: [number, number][] = [],
          last = -2
        for (const p of divided(line, 6)) {
          const k = this.tileAt(...p)
          if (k !== last && run.length) {
            run.push(p)
            keep(last, run)
            run = []
          }
          last = k
          run.push(p)
        }
        if (run.length > 1) keep(last, run)
      }
    const id = this.tiles.indexOf(tile)
    for (const line of this.kerbs.get(id) ?? []) kerb(b, line, ground)
    for (const road of this.park.roads) {
      // Lamar is laid by the first map.
      if (road.foot || road.w < 7 || road.name === 'S LAMAR BLVD') continue
      const wide = road.w > 11
      let along = 0
      const p = divided(road.p, 3)
      for (let i = 1; i < p.length; i++) {
        const [ax, az] = p[i - 1],
          [bx, bz] = p[i],
          l = Math.hypot(bx - ax, bz - az)
        along += l
        if (Math.abs((ax + bx) / 2 - tile.x) > fold / 2 || Math.abs((az + bz) / 2 - tile.z) > fold / 2) continue
        if (this.park.deck((ax + bx) / 2, (az + bz) / 2) !== undefined || !this.park.has(ax, az) || !this.park.has(bx, bz)) continue
        const u = (bx - ax) / l,
          v = (bz - az) / l
        const line = (off: number, w: number, tone: number) => {
          const at = (x: number, z: number, d: number): V => [x - v * d, ground(x - v * d, z + u * d) + 0.055, z + u * d]
          b.quad(at(ax, az, off - w), at(bx, bz, off - w), at(bx, bz, off + w), at(ax, az, off + w), tone)
        }
        line(-0.16, 0.055, 0xb08a35)
        line(0.16, 0.055, 0xb08a35)
        if (wide && Math.floor(along / 3) % 4 === 0) {
          line(-road.w / 4, 0.055, 0xb9b8b0)
          line(road.w / 4, 0.055, 0xb9b8b0)
        }
      }
    }
    return b
  }
  /** One picture for the whole park, painted from the outlines. */
  private paint() {
    this.painted = true
    const f = this.park.picture,
      scale = handheld ? 0.5 : 1
    const canvas = document.createElement('canvas')
    canvas.width = f.cols * scale
    canvas.height = f.rows * scale
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const k = scale / f.step
    ctx.setTransform(k, 0, 0, k, -f.x * k, -f.z * k)
    ctx.fillStyle = 'rgb(0,0,110)'
    ctx.fillRect(f.x, f.z, f.cols * f.step, f.rows * f.step)
    const fill = (kind: 'paved' | 'light' | 'lawn', tone: string) => {
      ctx.fillStyle = tone
      ctx.beginPath()
      for (const line of this.park.outlines(kind)) {
        line.forEach(([x, z], i) => (i ? ctx.lineTo(x, z) : ctx.moveTo(x, z)))
        ctx.closePath()
      }
      ctx.fill('evenodd')
    }
    fill('lawn', 'rgb(0,0,255)')
    paintSprings(ctx, 'lawn')
    // Shade and litter spread a little past the leaves above them.
    for (const [spread, tone] of [
      [1.45, 'rgba(0,0,0,.2)'],
      [1.05, 'rgba(0,0,0,.42)'],
    ] as const) {
      ctx.fillStyle = tone
      for (const [x, z, , r] of this.crowns) {
        if (x < f.x - 20 || z < f.z - 20 || z > f.z + f.rows * f.step + 20) continue
        ctx.beginPath()
        ctx.arc(x, z, r * spread, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    paintSprings(ctx, 'bare')
    ctx.globalCompositeOperation = 'lighter'
    fill('light', 'rgb(0,255,0)')
    fill('paved', 'rgb(255,0,0)')
    paintSprings(ctx, 'walk')
    const t = new T.CanvasTexture(canvas)
    t.flipY = false
    t.anisotropy = handheld ? 1 : 4
    // A phone lets its own copy go once the graphics card has one.
    if (handheld)
      t.onUpdate = () => {
        t.onUpdate = null
        canvas.width = canvas.height = 1
      }
    parkCover.value = t
    parkFrame.value.set(f.x, f.z, 1 / (f.cols * f.step), 1 / (f.rows * f.step))
  }
  private seen?: Crown[]
  private get crowns() {
    // None of them in the water of West Bouldin Creek.
    return (this.seen ??= this.park.crowns().filter((t) => stream(t[0], t[1], 0.35) === undefined))
  }
  /**
   * The woods in blocks: in play by the city's own, so that they give way to
   * its near trees. From across the seam only the first of them can, and a few
   * wide ones will do for the rest.
   */
  private wood(apart: boolean) {
    // The old ones stand until the new ones do.
    for (const w of this.woods) if (w.made) this.felled.push(w.made)
    this.apart = apart
    const bins = new Map<string, Woods>()
    for (const t of this.crowns) {
      const mine = within(t[0], t[1], this.park.boundary) && (!apart || t[0] >= eastern),
        size = mine ? 240 : apart ? 1200 : 480,
        a = Math.floor(t[0] / size),
        b = Math.floor(t[1] / size),
        k = (mine ? 'in' : 'out') + a + ',' + b
      let bin = bins.get(k)
      if (!bin) bins.set(k, (bin = { x: (a + 0.5) * size, z: (b + 0.5) * size, r: size * 0.5, key: mine ? a * 1000 + b : undefined, rows: [] }))
      bin.rows.push(t)
    }
    this.woods = [...bins.values()]
  }
  /** Brings the park in and out round the camera. */
  *stream(
    x: number,
    z: number,
    eye: number,
    quality: number,
    immediate: boolean,
    near: (cell: number) => boolean,
    settled?: (g: T.Group) => void
  ): Generator<void, boolean> {
    // From the water's edge in the east, where the sheet begins.
    const off = Math.max(0, x + 1590)
    this.shown = off < (eye > 30 ? 4600 : [1350, 1500, 3000, 3900][quality])
    let changed = this.visible !== this.shown
    this.visible = this.shown
    if (!this.shown) return changed
    if (!this.laid) {
      yield* this.lay()
      this.add(yield* landmarks(this.park, this.material))
      this.add((this.springs = yield* SpringsArt.build(this.park, this.material)))
      changed = true
    }
    changed = (this.springs?.stream(x, z, quality) ?? false) || changed
    const close = off < 900
    if (close && !this.painted) {
      this.paint()
      changed = true
      yield
    }
    const range = [150, 230, 340, 460][quality]
    let made = 0
    for (const [, t] of this.tiles.entries()) {
      const d = Math.hypot(Math.max(0, Math.abs(t.x - x) - fold / 2), Math.max(0, Math.abs(t.z - z) - fold / 2))
      if (!t.group && d < range && (immediate || made < 2)) {
        t.group = this.near(t)
        yield
        settled?.(t.group)
        this.add(t.group)
        made++
        changed = true
      } else if (t.group && d > range + 60) {
        t.group.traverse((o) => {
          if (o instanceof T.Mesh) o.geometry.dispose()
        })
        t.group.removeFromParent()
        t.group = undefined
        changed = true
      }
    }
    for (const part of this.coarse) {
      const shown = part.spans.map((s) => (this.tiles[s.tile]?.group ? 0 : 1)).join('')
      if (shown === part.shown) continue
      part.shown = shown
      const index = part.mesh.geometry.index!
      let used = 0
      part.spans.forEach((s, i) => {
        if (shown[i] === '0') return
        index.array.set(part.whole.subarray(s.from, s.to), used)
        used += s.to - s.from
      })
      part.mesh.geometry.setDrawRange(0, used)
      index.clearUpdateRanges()
      index.addUpdateRange(0, used)
      index.needsUpdate = true
      part.mesh.visible = used > 0
    }
    // The gap keeps someone who paces at the line from changing them each time.
    this.cells ??= new Set(this.crowns.flatMap(([a, b]) =>
      a < eastern && within(a, b, this.park.boundary) ? [Math.floor(a / 240) * 1000 + Math.floor(b / 240)] : []))
    const apart = off > (this.apart ? 60 : 130) && ![...this.cells].some(near)
    if (!this.woods.length || apart !== this.apart) this.wood(apart)
    const reach = eye > 30 ? [1500, 2200, 3600, 4400][quality] : [850, 1300, 2400, 3200][quality]
    let left = immediate ? Infinity : 2,
      wanting = false
    for (const w of this.woods) {
      const away = Math.hypot(w.x - x, w.z - z) - w.r,
        show = away < reach && !(w.key !== undefined && near(w.key))
      if (show && !w.made && left > 0) {
        w.made = grove(
          w.rows.map(([a, b, h, r]): [number, number, number, number, number] => [a, b, h, r, 0]),
          (a, b) => this.park.bare(a, b),
          true
        )
        for (const m of w.made.children) m.receiveShadow = false
        settled?.(w.made)
        this.add(w.made)
        left--
        changed = true
        yield
      }
      wanting ||= show && !w.made
      // Trunks are most of a far tree's triangles, and the crowns hide them.
      const trunks = w.made?.children[0]
      if (trunks) trunks.visible = away < (trunks.visible ? 700 : 640)
      if (w.made && w.made.visible !== show) {
        w.made.visible = show
        changed = true
      }
    }
    if (!wanting)
      for (const old of this.felled.splice(0)) {
        for (const m of old.children) (m as T.Mesh).geometry.dispose()
        old.removeFromParent()
        changed = true
      }
    return changed
  }
  /** The holiday tree is switched on at dusk, and is fewer, broader lamps from afar. */
  glow(x: number, z: number) {
    this.lights ??= this.getObjectByName(moonlight)
    if (!this.lights) return
    this.lights.visible = this.night.value > 0.12
    const near = Math.hypot(x - tower.x, z - tower.z) < 300
    for (const m of this.lights.children) m.visible = (m.name === 'near') === near
  }
}

/** A line with a point at least every step. */
function divided(p: [number, number][], step: number) {
  const out: [number, number][] = [p[0]]
  for (let i = 1; i < p.length; i++) {
    const [ax, az] = p[i - 1],
      [bx, bz] = p[i],
      n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step))
    for (let k = 1; k <= n; k++) out.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n])
  }
  return out
}
function kerb(b: Batch, p: [number, number][], ground: Heights) {
  for (let i = 1; i < p.length; i++) {
    const [ax, az] = p[i - 1],
      [bx, bz] = p[i],
      l = Math.hypot(bx - ax, bz - az)
    if (l < 0.05) continue
    const u = (bx - ax) / l,
      v = (bz - az) / l,
      w = 0.09,
      h = 0.13
    const at = (x: number, z: number, d: number, up: number): V => [x - v * d, ground(x, z) + up, z + u * d]
    const tone = hash(i + ',' + Math.round(ax)) % 3 ? 0xa39f95 : 0x999488
    b.quad(at(ax, az, -w, h), at(bx, bz, -w, h), at(bx, bz, w, h), at(ax, az, w, h), tone)
    b.quad(at(ax, az, -w, -0.1), at(bx, bz, -w, -0.1), at(bx, bz, -w, h), at(ax, az, -w, h), tone, 1, 1, 0.8)
    b.quad(at(ax, az, w, h), at(bx, bz, w, h), at(bx, bz, w, -0.1), at(ax, az, w, -0.1), tone, 1, 1, 0.8)
  }
}
export type { Deck }
