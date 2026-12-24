import type * as T from 'three'
import { arms, hulls, type Player, type Pos, type Sfx, type Vehicle } from './sim'
import { mostHoles } from './fleetShade'
import { cabinWear, panesOf, vehicleWear, type Pane } from './fleetModel'
import { berthOf, cabined, spot, stature } from './seating'

// Windows people shoot from. A passenger winds the one beside them down.
// Whatever glass is still in the way of a shot goes with it: side and rear
// windows burst at once and whole, a windscreen is laminated, so the first
// round cracks it and the second takes all of it out. A round from outside
// goes through the glass the same way and leaves its hole in the bodywork; a
// blast blows the windows out. Repaired in full, or brought back from a wreck,
// a vehicle has all its glass again. Nothing here is part of the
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
type Glass = { panes: Float32Array; blow: number[]; hits: number; holes: number; at: Float32Array; to: Float32Array; /** How sound the vehicle was when last seen. */ hp?: number }
/** Each one's last shot: from where and which way, to know a round's line when it lands. */
type Aim = { id: string; name: string; eye: Point; way: Point; left: number }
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
export function through({ face, lo, hi }: Pane, from: Point, way: Point, over = 0.25): { t: number; at: Point } | undefined {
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
  if (at[1] < lo[1] - 0.05 || at[1] > hi[1] + over || at[along] < lo[along] - 0.03 || at[along] > hi[along] + 0.03) return
  at[1] = Math.min(hi[1] - 0.06, Math.max(lo[1] + 0.06, at[1]))
  at[axis] = sill + (at[1] - lo[1]) * slope
  return { t, at }
}

const heading = (yaw: number, pitch: number): Point => [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)]
const outward = ({ face, lo }: Pane): Point => (face === 'side' ? [Math.sign(lo[0]), 0, 0] : [0, 0, face === 'front' ? -1 : 1])
const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
/** From the world to a vehicle's own axes: to its right, up and to its tail. */
const inward = (v: Vehicle, [x, y, z]: Point): Point => {
  const c = Math.cos(v.yaw), s = Math.sin(v.yaw)
  return [x * c + z * s, y, z * c - x * s]
}
/** How far a point lies outside a vehicle's hull. */
function clear(v: Vehicle, p: Pos & { y: number }) {
  const [wide, front, rear, tall] = hulls[v.name] ?? [1, 1, 1, 1.5],
    [x, y, z] = inward(v, [p.x - v.x, p.y - v.y, p.z - v.z])
  return Math.hypot(Math.max(0, Math.abs(x) - wide), Math.max(0, -y, y - tall), Math.max(0, -z - front, z - rear))
}
// Fire and signal rockets have no blast to speak of.
const soft = new Set(['Molotov', 'Flare gun'])

const cabinPane = ({ face, lo }: Pane) => (face === 'front' ? 0 : face === 'back' ? 1 : lo[0] < 0 ? 2 : 3)

export class Windows {
  private known = new Map<string, Glass>()
  private age = 0
  private tick = 0
  private aims: Aim[] = []
  /** For tests. */
  of(id: string) {
    return this.known.get(id)
  }
  private glass(id: string) {
    let g = this.known.get(id)
    if (!g) this.known.set(id, (g = { panes: new Float32Array(most), blow: [0, 0, 0, 0], hits: 0, holes: 0, at: new Float32Array(mostHoles * 4), to: new Float32Array(mostHoles * 3) }))
    return g
  }

  update({ vehicles, players, tick }: { vehicles: readonly Vehicle[]; players: Record<string, Player>; tick: number }, events: readonly Sfx[], dt: number, shatter?: Shatter) {
    // The clock went back: another run, in which these cars are whole again.
    if (tick < this.tick - 60) {
      for (const g of this.known.values()) g.panes.fill(0)
      this.known.clear()
      this.aims = []
    }
    this.tick = tick
    for (const [id, g] of this.known) {
      const v = vehicles.find((a) => a.id === id)
      if (!v) continue
      // Put right again, or a wreck brought back: new glass and no holes. What
      // someone has wound down stays down.
      if (g.hp !== undefined && v.hp > g.hp && (v.hp >= 100 || g.hp <= 0)) {
        g.panes.forEach((n, i) => n >= gone && (g.panes[i] = 0))
        g.blow = [0, 0, 0, 0]
        g.hits = g.holes = 0
      }
      g.hp = v.hp
    }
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
    this.aims = this.aims.filter((a) => (a.left -= dt) > 0)
    for (const e of events) {
      if (e.type === 'impact' && e.name === 'vehicle') this.struck(e, vehicles, shatter)
      else if (e.type === 'blast') this.blast(e, players, vehicles, shatter)
      if (e.type !== 'shot') continue
      const q = players[e.id],
        v = q?.seat ? vehicles.find((a) => a.id === q.seat) : undefined
      if (!q) continue
      if (!q.inside) this.aims = [...this.aims.filter((a) => a.id !== q.id), { id: q.id, name: e.name, eye: [q.x, q.y + stature, q.z], way: heading(q.yaw, q.pitch ?? 0), left: 1.5 }]
      if (v && cabined(v, q)) this.shot(v, q, shatter)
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
    this.smash(v, panes, hit, spotted, shatter)
  }
  /** One pane is hit: it cracks or it goes. */
  private smash(v: Vehicle, panes: readonly Pane[], hit: number, spotted: Point, shatter?: Shatter) {
    const g = this.glass(v.id),
      c = Math.cos(v.yaw),
      s = Math.sin(v.yaw)
    if (g.panes[hit] >= open) return
    const { face } = panes[hit]
    const whole = face !== 'front' || ++g.hits >= rounds
    if (whole) g.panes[hit] = gone
    else g.blow = [...spotted, 0.8]
    const out = outward(panes[hit])
    shatter?.({ ...spot(v, -spotted[2], spotted[0]), y: v.y + spotted[1] }, { x: out[0] * c - out[2] * s, y: 0.1, z: out[0] * s + out[2] * c }, whole)
  }

  /** A round from outside lands on a vehicle: through a window, or a hole in the skin. */
  private struck(e: Sfx, vehicles: readonly Vehicle[], shatter?: Shatter) {
    let v: Vehicle | undefined,
      near = 0.3
    for (const a of vehicles) {
      if (Math.abs(a.x - e.x) > 9 || Math.abs(a.z - e.z) > 9) continue
      const d = clear(a, e)
      if (d < near) {
        near = d
        v = a
      }
    }
    if (!v) return
    // Whoever's last shot points here fired it.
    let by: Aim | undefined,
      best = 0.9,
      way: Point = [0, 0, 0]
    for (const a of this.aims) {
      const to: Point = [e.x - a.eye[0], e.y - a.eye[1], e.z - a.eye[2]],
        far = Math.hypot(...to)
      if (far < 0.05) continue
      const line = to.map((n) => n / far) as Point,
        close = dot(line, a.way)
      if (close <= best) continue
      best = close
      by = a
      way = line
    }
    if (!by) return
    const at = inward(v, [e.x - v.x, e.y - v.y, e.z - v.z]),
      to = inward(v, way),
      far = Math.hypot(e.x - by.eye[0], e.y - by.eye[1], e.z - by.eye[2]),
      gun = arms(by.name),
      g = this.glass(v.id),
      pellets = gun?.kind === 'spread' ? 6 : 1,
      loose = pellets > 1 ? Math.min(0.5, 0.05 + 0.024 * far) : 0
    for (let i = 0; i < pellets; i++) {
      const k = g.holes++ % mostHoles,
        a = Math.random() * 2 * Math.PI,
        r = loose * Math.sqrt(Math.random())
      // Drawn near twice life size, or nobody would notice them.
      // Across the line of flight, which is never straight down on a car.
      const flat = Math.hypot(to[0], to[2]) || 1,
        aside = Math.cos(a) * r,
        up = Math.sin(a) * r
      g.at.set([at[0] + (aside * to[2]) / flat, at[1] + up, at[2] - (aside * to[0]) / flat, pellets > 1 ? 1.25 : (gun?.damage ?? 0) > 60 ? 2.3 : 1.8], k * 4)
      g.to.set(to, k * 3)
    }
    const panes = panesOf(v.name)
    if (!panes?.length) return
    // From a stride before the hull, as the glass may stand in its very face.
    const from = at.map((n, k) => n - to[k] * 0.5) as Point
    let hit = -1,
      first = 4,
      spotted: Point | undefined
    panes.forEach((pane, i) => {
      if (dot(outward(pane), to) >= 0) return
      const w = through(pane, from, to, 0.02)
      if (!w || w.t >= first) return
      first = w.t
      hit = i
      spotted = w.at
    })
    if (spotted) this.smash(v, panes, hit, spotted, shatter)
  }

  /** A blast takes every window of a vehicle beside it, and further off those that face it. */
  private blast(e: Sfx, players: Record<string, Player>, vehicles: readonly Vehicle[], shatter?: Shatter) {
    if (players[e.id]?.inside || soft.has(e.name)) return
    const reach = arms(e.name)?.radius ?? 9
    let shards = 12
    for (const v of vehicles) {
      const d = Math.hypot(v.y - e.y, v.x - e.x, v.z - e.z)
      if (d > reach) continue
      const panes = panesOf(v.name)
      if (!panes?.length) continue
      const to = inward(v, [e.x - v.x, 0, e.z - v.z]),
        g = this.glass(v.id)
      panes.forEach((pane, i) => {
        if (g.panes[i] >= open || (d > reach * 0.6 && dot(outward(pane), to) <= 0)) return
        // A laminated windscreen goes too: nothing holds against that.
        g.hits = rounds
        const { lo, hi } = pane,
          middle = lo.map((n, k) => (n + hi[k]) / 2) as Point
        this.smash(v, panes, i, middle, shards-- > 0 ? shatter : undefined)
      })
    }
  }

  /** Hands a drawn vehicle its windows and its holes. */
  dress(o: T.Object3D, v: Vehicle) {
    const g = this.known.get(v.id),
      wear = vehicleWear(o)
    if (!wear) return
    if (g) wear.panes.value = g.panes
    if (g || wear.blow.value.w) wear.blow.value.fromArray(g?.blow ?? [0, 0, 0, 0])
    if (g) {
      wear.holeAt.value = g.at
      wear.holeTo.value = g.to
    }
    wear.holed.value = Math.min(mostHoles, g?.holes ?? 0)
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
