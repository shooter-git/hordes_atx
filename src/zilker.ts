import type { Building, Point, Road, World } from './world'
import type { Meet } from './seamStreets'
import { byLedges, gone, inside, withCreek, withPool } from './springsPlan'
import { landAt, mendLawns, shapeAt, springsGround } from './springsGround'

// Zilker Park and the south shore from Lamar to MoPac: a sheet of its own,
// beside the first map's ten metre terrain, with a height every two and a
// half metres from the 2017 lidar. It arrives as one packed file next to
// world.json (pipeline/zilker.py) and joins the world before the simulation
// is made. A world without it plays exactly as before. docs/zilker.md.

type Frame = { x: number; z: number; step: number; cols: number; rows: number }
export type Deck = { name: string; w: number; p: [number, number, number][] }
export interface ParkBuilding extends Building {
  /** How far a pitched roof rises above its eaves. */
  pitch: number
}
interface Header {
  version: number
  grid: Frame & { unit: number }
  squares: Frame
  picture: Frame
  boundary: Point[]
  water: Point[]
  buildings: ParkBuilding[]
  roads: Road[]
  joins: Meet[]
  decks: Deck[]
  rock: Frame
  arrays: Record<string, number>
  counts: { trees: number; far: number }
}
/** x, z, height and crown radius. */
export type Crown = [number, number, number, number]
/** A house beyond the edge of play: centre, sides, turn, height and a shade. */
export type House = { x: number; z: number; w: number; d: number; turn: number; h: number; tone: number }

/** Two planes of bytes, low then high, back to whole numbers. */
function whole(bytes: Uint8Array, count = bytes.length / 2) {
  const out = new Uint16Array(count)
  for (let i = 0; i < count; i++) out[i] = bytes[i] | (bytes[i + count] << 8)
  return out
}
const signed = (v: number) => (v & 1 ? -(v + 1) / 2 : v / 2)
/** Each height was told from its three neighbours before it. */
function heights(bytes: Uint8Array, cols: number, rows: number) {
  const count = cols * rows,
    out = new Int16Array(count)
  for (let j = 0, i = 0; j < rows; j++)
    for (let k = 0; k < cols; k++, i++) {
      const guess = j && k ? out[i - 1] + out[i - cols] - out[i - cols - 1] : k ? out[i - 1] : j ? out[i - cols] : 0
      out[i] = guess + signed(bytes[i] | (bytes[i + count] << 8))
    }
  return out
}
function* lines(points: Uint8Array, runs: Uint8Array, { x, z }: Frame): Generator<Point[]> {
  const n = points.length / 4,
    at = [whole(points.subarray(0, n * 2)), whole(points.subarray(n * 2))]
  let i = 0
  for (const count of whole(runs)) {
    let a = 0,
      b = 0
    const p: Point[] = []
    for (let k = 0; k < count; k++, i++) p.push([x + (a += signed(at[0][i])) / 10, z + (b += signed(at[1][i])) / 10])
    yield p
  }
}

export class Zilker {
  readonly boundary: Point[]
  readonly water: Point[]
  readonly buildings: ParkBuilding[]
  readonly roads: Road[]
  /** The first map's streets that run on into the park, as they are laid across the seam. */
  readonly joins: Meet[]
  readonly decks: Deck[]
  readonly grid: Header['grid']
  readonly picture: Frame
  /** The world before the park joined: its edge of play, and all that is laid out from its own lists. */
  first?: World
  private heights: Int16Array
  private rock: Frame & { heights: Int16Array }
  private squares: Frame & { bits: Uint8Array }
  private part: (name: string) => Uint8Array
  constructor(blob: ArrayBuffer) {
    const size = new DataView(blob).getUint32(0, true)
    const head: Header = JSON.parse(new TextDecoder().decode(new Uint8Array(blob, 4, size)))
    if (head.version !== 1) throw Error('Unknown park data')
    const parts = new Map<string, Uint8Array>()
    let at = 4 + size
    for (const [name, bytes] of Object.entries(head.arrays)) {
      parts.set(name, new Uint8Array(blob, at, bytes))
      at += bytes
    }
    const { grid, rock, squares } = head
    this.heights = heights(parts.get('heights')!, grid.cols, grid.rows)
    this.rock = { ...rock, heights: heights(parts.get('rock')!, rock.cols, rock.rows) }
    this.squares = { ...squares, bits: parts.get('squares')!.slice() }
    // Barton Springs Pool is joined in here, so that the file stays as it is.
    mendLawns(this.heights)
    landAt((x, z) => this.bare(x, z))
    // Only what is still to be read stays, apart from the big buffer.
    for (const name of ['heights', 'rock', 'squares']) parts.delete(name)
    for (const [name, bytes] of parts) parts.set(name, bytes.slice())
    this.part = (name) => parts.get(name)!
    this.boundary = withPool(head.boundary)
    this.water = withCreek(head.water)
    this.buildings = head.buildings.filter((b) => !gone.has(b.id))
    this.roads = head.roads
    this.joins = head.joins
    this.decks = head.decks
    this.grid = grid
    this.picture = head.picture
  }
  /** Whether this sheet is the ground here, rather than the first map's. */
  has(x: number, z: number) {
    if (x < -2500) return true
    const s = this.squares,
      c = Math.floor((x - s.x) / s.step),
      r = Math.floor((z - s.z) / s.step)
    if (c < 0 || r < 0 || c >= s.cols || r >= s.rows) return false
    const i = r * s.cols + c
    return (s.bits[i >> 3] & (128 >> (i & 7))) !== 0
  }
  private read(f: Frame, a: Int16Array, x: number, z: number) {
    const u = Math.max(0, Math.min(f.cols - 1.00001, (x - f.x) / f.step)),
      v = Math.max(0, Math.min(f.rows - 1.00001, (z - f.z) / f.step))
    const c = Math.floor(u),
      s = u - c,
      t = v - Math.floor(v),
      i = Math.floor(v) * f.cols + c
    // The same two triangles that are drawn.
    const nw = a[i],
      ne = a[i + 1],
      sw = a[i + f.cols],
      se = a[i + f.cols + 1]
    const h = s + t < 1 ? nw + (ne - nw) * s + (sw - nw) * t : se + (sw - se) * (1 - s) + (ne - se) * (1 - t)
    return h * this.grid.unit
  }
  onRock(x: number, z: number) {
    const f = this.rock
    return x > f.x && z > f.z && x < f.x + (f.cols - 1) * f.step && z < f.z + (f.rows - 1) * f.step
  }
  get ledge(): Frame {
    return this.rock
  }
  /** The bare ground, whoever's it is: bridges and the first map left out. */
  bare(x: number, z: number) {
    return springsGround(x, z) ?? this.lawn(x, z)
  }
  /** The same without the floors and the bed of Barton Springs Pool. */
  lawn(x: number, z: number) {
    return this.onRock(x, z) ? this.read(this.rock, this.rock.heights, x, z) : this.read(this.grid, this.heights, x, z)
  }
  /** A height as surveyed, by its place in the grid. */
  post(c: number, r: number) {
    const { cols, rows, unit } = this.grid
    return this.heights[Math.max(0, Math.min(rows - 1, r)) * cols + Math.max(0, Math.min(cols - 1, c))] * unit
  }
  /** By the bridges over Barton Creek, where a level can lie above another. */
  nearDeck(x: number, z: number) {
    return x > -2490 && x < -2300 && z > 990 && z < 1115
  }
  /** The bridge at a place, the highest that whoever asks can stand on. */
  deck(x: number, z: number, level?: number) {
    if (!this.nearDeck(x, z)) return
    let best: number | undefined
    for (const d of this.decks)
      for (let i = 1; i < d.p.length; i++) {
        const [ax, az, ay] = d.p[i - 1],
          [bx, bz, by] = d.p[i],
          u = bx - ax,
          v = bz - az,
          l = Math.hypot(u, v)
        const s = ((x - ax) * u + (z - az) * v) / l
        if (s < -0.01 || s > l + 0.01 || Math.abs((x - ax) * v - (z - az) * u) / l > d.w / 2) continue
        const y = ay + ((by - ay) * s) / l
        if ((level === undefined || y <= level + 0.6) && (best === undefined || y > best)) best = y
      }
    return best
  }
  /** What one stands on, or nothing where the first map goes on. */
  level(x: number, z: number, level?: number) {
    if (!this.has(x, z)) return
    const ground = this.bare(x, z),
      deck = this.deck(x, z, level)
    return deck !== undefined && deck > ground - 0.35 ? deck : ground
  }
  crowns(): Crown[] {
    const bytes = this.part('trees'),
      n = bytes.length / 8,
      [x, z, h, r] = [0, 1, 2, 3].map((k) => whole(bytes.subarray(k * n * 2, (k + 1) * n * 2)))
    const out: Crown[] = []
    let a = 0,
      b = 0
    for (let i = 0; i < n; i++) {
      const t: Crown = [this.grid.x + (a += signed(x[i])) / 4, this.grid.z + (b += signed(z[i])) / 4, signed(h[i]) / 5, signed(r[i]) / 10]
      const ledge = byLedges.find(([u, v]) => u === t[0] && v === t[1])
      if (ledge) [, , t[0], t[1]] = ledge
      if (!this.bridged(t) && !shapeAt(t[0], t[1]) && !(t[0] < -2674 && t[0] > -2826 && t[1] > 1150 && inside(t[0], t[1], this.water))) out.push(t)
    }
    return out
  }
  /** A crown that would stand up through a road bridge. The survey's branches there hang over its edge. */
  private bridged([x, z, h, r]: Crown) {
    return this.decks.some(
      (d) =>
        d.w > 10 &&
        d.p.some(([bx, bz, by], i) => {
          if (!i) return false
          const [ax, az, ay] = d.p[i - 1],
            u = bx - ax,
            v = bz - az,
            l = Math.hypot(u, v),
            s = ((x - ax) * u + (z - az) * v) / l,
            off = Math.abs((x - ax) * v - (z - az) * u) / l - d.w / 2
          return s > -0.01 && s < l + 0.01 && off < r * 0.6 && this.bare(x, z) + h > ay + ((by - ay) * s) / l - 1
        })
    )
  }
  houses(): House[] {
    const bytes = this.part('far'),
      n = bytes.length / 14,
      v = Array.from({ length: 7 }, (_, k) => whole(bytes.subarray(k * n * 2, (k + 1) * n * 2)))
    return Array.from({ length: n }, (_, i) => ({
      x: this.grid.x + v[0][i] / 2,
      z: this.grid.z + v[1][i] / 2,
      w: v[2][i] / 4,
      d: v[3][i] / 4,
      turn: (v[4][i] / 255) * Math.PI,
      h: v[5][i] / 10,
      tone: v[6][i],
    }))
  }
  /** Kerbs, dark pavement, light walks and trails, or mown fields. */
  outlines(kind: 'kerbs' | 'paved' | 'light' | 'lawn') {
    return lines(this.part(kind), this.part(kind + 'Runs'), this.grid)
  }
}

export async function unpackZilker(file: ArrayBuffer) {
  const stream = new Blob([file]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Zilker(await new Response(stream).arrayBuffer())
}

/** The part of a line that lies outside the sheet, lapping a step under it. */
export function beside(park: Zilker, r: Road): Road[] {
  if (!r.p.some(([x]) => x < -1590)) return [r]
  const runs: Point[][] = []
  let run: Point[] = [],
    cut = false
  const close = () => {
    if (run.length > 1) runs.push(run)
    run = []
  }
  for (let i = 0; i < r.p.length; i++) {
    const [x, z] = r.p[i]
    if (i) {
      const [a, b] = r.p[i - 1],
        n = Math.max(1, Math.ceil(Math.hypot(x - a, z - b) / 1.5))
      let was = park.has(a, b)
      for (let k = 1; k <= n; k++) {
        const p: Point = [a + ((x - a) * k) / n, b + ((z - b) * k) / n],
          is = park.has(...p)
        if (is !== was) {
          cut = true
          if (is) {
            run.push(p)
            close()
          } else run = [[a + ((x - a) * (k - 1)) / n, b + ((z - b) * (k - 1)) / n], p]
        }
        was = is
      }
      if (!was) {
        const last = run[run.length - 1]
        if (!last || Math.hypot(last[0] - x, last[1] - z) > 0.01) run.push([x, z])
      }
    } else if (park.has(x, z)) cut = true
    else run.push([x, z])
  }
  close()
  return cut ? runs.map((p) => ({ ...r, p })) : [r]
}

/** The first map's streets, walks and trees, as far as the park leaves them. */
export function besideZilker<M extends Pick<World, 'roads' | 'sidewalks' | 'trees'>>(world: M, park: Zilker) {
  return {
    roads: world.roads.flatMap((r) => beside(park, r)),
    sidewalks: world.sidewalks?.flatMap((r) => beside(park, r)),
    trees: world.trees?.filter(([x, z]) => !park.has(x, z)),
  }
}

/** The world as it is drawn, with what the park took of the first map put back. */
export function withoutZilker(world: World): World {
  const park = world.zilker,
    first = park?.first
  if (!park || !first) return world
  const taken = (list: Road[] = []) => list.filter((r) => beside(park, r)[0] !== r)
  return {
    ...world,
    water: first.water,
    boundary: first.boundary,
    buildings: world.buildings.filter((b) => !(park.buildings as Building[]).includes(b)),
    roads: [...world.roads, ...taken(first.roads)],
    sidewalks: world.sidewalks && [...world.sidewalks, ...taken(first.sidewalks)],
    trees: world.trees && [...world.trees, ...(first.trees ?? []).filter(([x, z]) => park.has(x, z))],
    zilker: undefined,
  }
}

/** The world with the park in it. The first map's own lists keep their order. */
export function joinZilker(world: World, park: Zilker): World {
  park.first = world
  return {
    ...world,
    buildings: [...world.buildings, ...park.buildings],
    creeks: world.creeks?.flatMap((p) => beside(park, { p, w: 4 }).map((r) => r.p)),
    boundary: park.boundary,
    water: [park.water, ...world.water.slice(1)],
    ...besideZilker(world, park),
    zilker: park,
  }
}
