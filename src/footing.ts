import type { City } from './city'
import { onBoards } from './creekSpans'
import { strips } from './confluencePlan'
import { pierLevel } from './landingPlan'
import { onRock } from './siteYard'
import { onTies } from './unionPlan'
import { waterAt, type Shore } from './waterside'

// What is underfoot, and what a step, a fall or a spent case sounds like there.
// The picture of the ground exists only in the browser and the run is shared,
// so this is asked where a sound is played, of the place it comes from. The
// player, friends and the infected all go the same way.

/** Kinds of ground in public/data/ground.bin, written by pipeline/footing.ts. 0 is not known. */
export const kinds = { hard: 1, grass: 2, brush: 3, gravel: 4 } as const

/** The ground as it is drawn, a metre to a square, in runs along each row. */
export class Footing {
  private readonly west: number
  private readonly north: number
  private readonly cols: number
  /** Where each row starts among the runs. */
  private readonly rows: Uint32Array
  private readonly runs: Uint8Array
  constructor(file: ArrayBuffer) {
    const v = new DataView(file)
    if (v.getUint32(0) !== 0x41474e44) throw Error('Not a map of the ground')
    this.west = v.getInt16(4, true)
    this.north = v.getInt16(6, true)
    this.cols = v.getUint16(8, true)
    this.rows = new Uint32Array(v.getUint16(10, true))
    this.runs = new Uint8Array(file, 12)
    for (let r = 0, i = 0; r < this.rows.length; r++) {
      this.rows[r] = i
      for (let c = 0; c < this.cols; ) {
        let n = 0,
          k = 0
        do n |= (this.runs[i] & 127) << (7 * k++)
        while (this.runs[i++] > 127)
        c += n >> 3
      }
    }
  }
  at(x: number, z: number) {
    const c = Math.floor(x - this.west),
      r = Math.floor(z - this.north)
    if (c < 0 || r < 0 || c >= this.cols || r >= this.rows.length) return 0
    for (let i = this.rows[r], to = 0; ; ) {
      let n = 0,
        k = 0
      do n |= (this.runs[i] & 127) << (7 * k++)
      while (this.runs[i++] > 127)
      to += n >> 3
      if (c < to) return n & 7
    }
  }
}
let laid: Footing | undefined
/** Unpacks the map of the ground. Until it is here every floor is hard. */
export async function layGround(file: ArrayBuffer) {
  const stream = new Blob([file]).stream().pipeThrough(new DecompressionStream('gzip'))
  laid = new Footing(await new Response(stream).arrayBuffer())
}
/** The kind of ground drawn at a place, or 0 while that is not known. */
export const drawn = (x: number, z: number) => laid?.at(x, z) ?? 0

export type Sole = 'step' | 'step-grass' | 'step-brush' | 'step-gravel' | 'step-wood' | 'step-wet' | 'step-water' | 'paddle'
type Place = { x: number; y: number; z: number; inside?: string }
type Streets = Shore & Pick<City, 'dock'>

const pond = strips.filter((s) => s.id === 'pond')
/** Landings on the lake, the two timber bridges over the creeks, and the ties of the railway's. */
function wooden(c: Streets, { x, y, z }: Place) {
  const dock = c.dock(x, z)
  if (dock) return Math.abs(y - pierLevel(dock.id, x, z)) < 0.6
  if (!c.world.creeks?.length) return false
  return (
    onBoards(x, z, y) ||
    onTies(x, z, y) ||
    pond.some((s) =>
      s.legs.some((q) => {
        const t = (x - q.a) * q.u + (z - q.b) * q.v
        return t > -0.5 && t < q.l + 0.5 && Math.abs((x - q.a) * q.v - (z - q.b) * q.u) < s.w && Math.abs(y - q.y - q.rise * t) < 0.6
      })
    )
  )
}

/** The recording for a foot set down at a place; `paddle` where it is out of their depth. */
export function underfoot(c: Streets, p: Place): Sole {
  // The floor of a room is hard, whatever is drawn around the building.
  if (!c.world || p.inside) return 'step'
  const w = waterAt(c, p.x, p.z)
  if (w && p.y < w.y - 0.03) {
    const deep = w.y - w.bed
    return deep > 1.2 ? 'paddle' : deep > 0.3 ? 'step-water' : 'step-wet'
  }
  if (wooden(c, p)) return 'step-wood'
  if (onRock(p.x, p.z, p.y)) return 'step-gravel'
  const deck = c.bridge(p.x, p.z, p.y)
  if (deck !== undefined && Math.abs(deck - p.y) < 0.8) return 'step'
  // Roofs, garages, and whatever else is a metre clear of the ground or under it.
  if (Math.abs(p.y - c.ground(p.x, p.z, p.y)) > 1) return 'step'
  const kind = drawn(p.x, p.z)
  return kind === kinds.grass ? 'step-grass' : kind === kinds.brush ? 'step-brush' : kind === kinds.gravel ? 'step-gravel' : 'step'
}
export const soft = (s: Sole) => s === 'step-grass' || s === 'step-brush' || s === 'step-gravel'
export const wet = (s: Sole) => s === 'step-wet' || s === 'step-water' || s === 'paddle'

/** Somebody's last footfall. `edge` says the ground had just changed under it. */
export type Footfall = { t: number; sole: Sole; edge?: boolean }
/**
 * As underfoot(), for one walker's next step. Along the edge of a path the feet
 * would sound of both sides by turns, so a new kind of ground is believed at
 * the second step, or at once where nothing of the old is within reach.
 */
export function tread(c: Streets, p: Place, last?: Footfall): Pick<Footfall, 'sole' | 'edge'> {
  const sole = underfoot(c, p),
    was = last?.sole
  if (!was || sole === was || last.edge || wet(sole) || wet(was)) return { sole }
  const beside = [[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]].some(([x, z]) => underfoot(c, { ...p, x: p.x + x, z: p.z + z }) === was)
  return beside ? { sole: was, edge: true } : { sole }
}

type Layer = readonly [key: string, gain: number, rate: number]
/** A recording made on pavement, as it is to be heard where it falls. */
export function grounded(c: Streets, key: string, p: Place): Layer {
  if (key !== 'step' && key !== 'body-fall' && key !== 'casing') return [key, 1, 1]
  const s = underfoot(c, p)
  if (key === 'step') return s === 'paddle' ? ['step-water', 1, 0.8] : [s, 1, 1]
  // Weight falls into water with a splash, and into grass without a slap.
  if (key === 'body-fall') return wet(s) ? ['step-water', 1.3, 0.75] : soft(s) ? [key, 0.8, 0.88] : [key, 1, 1]
  // Brass is lost in grass and water. It rings on everything else.
  return wet(s) ? [key, 0, 1] : [key, s === 'step-gravel' ? 0.6 : soft(s) ? 0.15 : 1, soft(s) ? 0.8 : 1]
}
