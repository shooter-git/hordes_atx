import type * as T from 'three'
import type { Player, Sfx, Vehicle } from './sim'
import { cabinWear, panesOf, vehicleWear, type Pane } from './fleetModel'
import { berthOf, cabined, spot, stature } from './seating'

// Windows people shoot from. A passenger winds the one beside them down.
// Whatever glass is still in the way of a shot goes with it: side and rear
// windows burst at once and whole, a windscreen is laminated, so the first
// round cracks it and the second takes all of it out. Nothing here is part of the
// shared run: everyone sees the same riders and the same shots, and works it
// out for themselves.

/** What src/fleetShade.ts reads for a pane: metres wound down so far, or one of these. */
export const open = 7
export const gone = 9
/** Panes a vehicle may have (the bus has fifteen). */
export const most = 16
const winding = 1.3
const rounds = 2
/** These have no window that opens. */
const sealed = new Set(['City bus', 'Zoox'])

type Point = [x: number, y: number, z: number]
type Glass = { panes: Float32Array; blow: number[]; hits: number }
export type Shatter = (at: { x: number; y: number; z: number }, out: { x: number; y: number; z: number }, whole: boolean) => void

/** The window beside a seat: the pane on that side of the vehicle level with the eye. */
export function windowOf(panes: readonly Pane[], ahead: number, aside: number) {
  let best = -1,
    near = Infinity
  panes.forEach(({ face, lo, hi }, i) => {
    if (face !== 'side' || Math.sign(lo[0]) !== Math.sign(aside)) return
    const d = Math.max(lo[2] + ahead, -ahead - hi[2], 0)
    if (d < near) {
      near = d
      best = i
    }
  })
  return best
}

/** Where a line leaves through a pane, taken as flat from its sill to its top edge. */
export function through({ face, lo, hi }: Pane, from: Point, way: Point): { t: number; at: Point } | undefined {
  const axis = face === 'side' ? 0 : 2,
    // Every pane leans in toward the roof.
    outer = face === 'side' ? Math.sign(lo[0]) > 0 : face === 'back',
    sill = outer ? hi[axis] : lo[axis],
    top = outer ? lo[axis] : hi[axis],
    slope = (top - sill) / Math.max(0.01, hi[1] - lo[1]),
    rate = way[axis] - way[1] * slope
  if (Math.abs(rate) < 1e-5) return
  const t = (sill + (from[1] - lo[1]) * slope - from[axis]) / rate
  if (t < 0) return
  const at = from.map((n, k) => n + way[k] * t) as Point,
    along = axis ? 0 : 2
  // Passengers' eyes are up to a hand higher than the low cars' glass.
  if (at[1] < lo[1] - 0.05 || at[1] > hi[1] + 0.25 || at[along] < lo[along] - 0.03 || at[along] > hi[along] + 0.03) return
  at[1] = Math.min(hi[1] - 0.06, Math.max(lo[1] + 0.06, at[1]))
  at[axis] = sill + (at[1] - lo[1]) * slope
  return { t, at }
}

const cabinPane = ({ face, lo }: Pane) => (face === 'front' ? 0 : face === 'back' ? 1 : lo[0] < 0 ? 2 : 3)

export class Windows {
  private known = new Map<string, Glass>()
  private age = 0
  private tick = 0
  /** For tests. */
  of(id: string) {
    return this.known.get(id)
  }
  private glass(id: string) {
    let g = this.known.get(id)
    if (!g) this.known.set(id, (g = { panes: new Float32Array(most), blow: [0, 0, 0, 0], hits: 0 }))
    return g
  }

  update({ vehicles, players, tick }: { vehicles: readonly Vehicle[]; players: Record<string, Player>; tick: number }, events: readonly Sfx[], dt: number, shatter?: Shatter) {
    // The clock went back: another run, in which these cars are whole again.
    if (tick < this.tick - 60) {
      for (const g of this.known.values()) g.panes.fill(0)
      this.known.clear()
    }
    this.tick = tick
    for (const v of vehicles) {
      if (!v.riders?.length || !(v.hp > 0)) continue
      const panes = panesOf(v.name)
      if (!panes?.length || sealed.has(v.name)) continue
      for (const id of v.riders) {
        const q = players[id]
        if (!q || !cabined(v, q)) continue
        const { at, lean } = berthOf(v, q)!,
          i = lean ? windowOf(panes, at[0], at[2]) : -1
        if (i < 0) continue
        const g = this.glass(v.id),
          tall = panes[i].hi[1] - panes[i].lo[1]
        if (g.panes[i] >= open) continue
        g.panes[i] += (tall * dt) / winding
        if (g.panes[i] >= tall) g.panes[i] = open
      }
    }
    for (const e of events) {
      const q = e.type === 'shot' ? players[e.id] : undefined,
        v = q?.seat ? vehicles.find((a) => a.id === q.seat) : undefined
      if (q && v && cabined(v, q)) this.shot(v, q, shatter)
    }
    // A long run goes through a good many cars.
    if ((this.age += dt) > 20) {
      this.age = 0
      for (const id of this.known.keys()) if (!vehicles.some((v) => v.id === id)) this.known.delete(id)
    }
  }

  private shot(v: Vehicle, q: Player, shatter?: Shatter) {
    const panes = panesOf(v.name)
    if (!panes?.length) return
    const { at, lean } = berthOf(v, q)!,
      c = Math.cos(v.yaw),
      s = Math.sin(v.yaw),
      dx = q.x - v.x,
      dz = q.z - v.z,
      from: Point = [dx * c + dz * s, q.y + stature - v.y, dz * c - dx * s],
      round = q.yaw - v.yaw,
      flat = Math.cos(q.pitch),
      way: Point = [Math.sin(round) * flat, Math.sin(q.pitch), -Math.cos(round) * flat]
    let hit = -1,
      spotted: Point | undefined
    if (lean && Math.sin(round) * Math.sign(at[2]) > 0.35) {
      // Out of their own window, which they lean from.
      hit = windowOf(panes, at[0], at[2])
      if (hit >= 0) {
        const { lo, hi } = panes[hit]
        spotted = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, Math.min(hi[2] - 0.1, Math.max(lo[2] + 0.1, -at[0]))]
      }
    } else {
      let near = Infinity
      panes.forEach((pane, i) => {
        const w = through(pane, from, way)
        if (!w || w.t >= near) return
        near = w.t
        hit = i
        spotted = w.at
      })
    }
    if (hit < 0 || !spotted) return
    const g = this.glass(v.id)
    if (g.panes[hit] >= open) return
    const { face, lo } = panes[hit]
    const whole = face !== 'front' || ++g.hits >= rounds
    if (whole) g.panes[hit] = gone
    else g.blow = [...spotted, 0.8]
    const out: Point = face === 'side' ? [Math.sign(lo[0]), 0, 0] : [0, 0, face === 'front' ? -1 : 1]
    shatter?.({ ...spot(v, -spotted[2], spotted[0]), y: v.y + spotted[1] }, { x: out[0] * c - out[2] * s, y: 0.1, z: out[0] * s + out[2] * c }, whole)
  }

  /** Hands a drawn vehicle its windows. */
  dress(o: T.Object3D, v: Vehicle) {
    const g = this.known.get(v.id),
      wear = vehicleWear(o)
    if (!wear) return
    if (g) wear.panes.value = g.panes
    if (g || wear.blow.value.w) wear.blow.value.fromArray(g?.blow ?? [0, 0, 0, 0])
  }
  /** The same for the view from inside, laid out round the driver's eye. */
  line(o: T.Object3D, v: Vehicle, eye: readonly (number | undefined)[]) {
    const g = this.known.get(v.id),
      wear = g && cabinWear(o)
    if (!g || !wear) return
    panesOf(v.name)?.forEach((pane, i) => {
      if (g.panes[i]) wear.panes.value[cabinPane(pane)] = Math.max(g.panes[i], wear.panes.value[cabinPane(pane)])
    })
    const [x, y, z, w] = g.blow
    wear.blow.value.set(x - (eye[2] ?? 0), y - (eye[1] ?? 0), z + (eye[0] ?? 0), w)
  }
}
