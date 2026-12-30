// What makes one run unlike the last. A new game is dealt a number, and from it
// come where the finds lie, how the crowds are spread, where the rare ones
// sleep and what is going on in the street as you arrive. The number travels in
// the start's own word ("congress-1x9f2k"), so friends who join build the same
// city. Without one every run is laid out as it always was, which is what the
// tests and the benches go by.
import type { Simulation, State } from './sim'

const word = /^(\w+)-([0-9a-z]{1,7})$/
/** A start's word taken apart: which start, and the deal if it carries one. */
export function splitStart(text: string): { start: string; deal?: number } {
  const m = word.exec(text)
  return m ? { start: m[1], deal: parseInt(m[2], 36) >>> 0 } : { start: text }
}
/** And put together, for the friends who will build the same city. */
export const joinStart = (start: string, deal?: number) => (deal === undefined ? start : start + '-' + (deal >>> 0).toString(36))
/** The setup another player's page needs to come out with this city. */
export const setupOf = (s: State) => ({ start: joinStart(s.setup?.start ?? 'congress', s.deal), horde: s.setup?.horde ?? 'heavy' })

/** The hour a new run begins, 17:40: the sun is going down and the windows are lit. */
export const usualHour = 17 + 2 / 3
/** Seconds of play to a game hour unless another clock is picked: dark in a little over three minutes, light again within the hour. */
export const usualClock = 240
/** What it was until new games began at dusk. */
export const slowClock = 1800
/** Begins a run at that hour. The first breach is as far off as it is from any other. */
export function beginAt(s: State, hour: number) {
  s.hours = hour
  s.nextWave = hour + 1.25
}

/**
 * Someone's very first run: twenty seconds to find the controls before anyone
 * turns round, and room to try them in. What is going on in the street is
 * further off, unless it is going by.
 */
export function easeIn(sim: Simulation) {
  const s = sim.state
  s.truce = s.tick + 1200
  const [p] = Object.values(s.players)
  if (s.deal === undefined || s.pace?.herd || !p || p.roof || p.inside) return
  const eye = { x: p.x, y: p.y + 1.6, z: p.z }
  for (let back = 19; back > 4; back -= 2) {
    const x = p.x - Math.sin(p.yaw) * back,
      z = p.z + Math.cos(p.yaw) * back,
      at = sim.free(x, z, 0.5)
    if (Math.hypot(at.x - x, at.z - z) > 0.5 || !sim.visible(eye, { ...at, y: at.y + 1.6 })) continue
    return void Object.assign(p, { x: at.x, y: at.y, z: at.z })
  }
}

type Row = (string | number)[]
/**
 * Someone in the opening crowd: metres ahead of the players and to their right.
 * `to`: where one looks that stands quite still, until somebody comes right up
 * to it or a noise breaks the spell. `held`: for how many seconds at most.
 * `herd`: one of those going by. officer: dead as well, and came in the police car.
 */
type Place = { ahead: number; right: number; as?: 'dead' | 'feeding' | 'officer'; to?: [ahead: number, right: number]; held?: number; herd?: true }
/**
 * What is going on in the street as they arrive. backs: a whole avenue of them,
 * quite still, all looking the same way. passing: a herd crossing ahead.
 * feeding: a police car across the lanes, its lights still going, and what is
 * left of those who came with it. fire: a burning wreck, and a ring about it.
 * alone: one with its back turned and nobody else near. alarm: a car sounding,
 * and those about it who have ears for nothing else until it stops.
 */
export type Scene = 'line' | 'sides' | 'backs' | 'passing' | 'feeding' | 'fire' | 'alone' | 'alarm'
/** A vehicle out of its place as they arrive. */
export type Prop = { ahead: number; right: number; turn: number; as: 'police' | 'fire' | 'alarm' }

// How the car whose alarm sounds stands to the avenue.
const alarmTurn = 0.9

/** How near the opening crowd is: right there, but for the starts whose point is the room they give. */
export const roomAt = (start: string) => (start === 'congress' ? 19 : 60)
/** What a start's word opens with, if it carries a deal. */
export function sceneOf(word: string) {
  const { start, deal } = splitStart(word)
  return deal === undefined ? '' : new Deal(deal, roomAt(start)).scene
}

export class Deal {
  private s: number
  readonly scene: Scene
  /** Moves the rare ones round the districts and the lobbies. */
  readonly shift: number
  /** How far to the right the scene lies. */
  private readonly at: number
  private shares: number[] = []
  constructor(
    readonly deal: number,
    near: number
  ) {
    this.s = (deal ^ 0x9e3779b9) >>> 0
    // The other starts are there for room before the first contact, so nothing waits close by.
    const scenes: Scene[] = near > 30 ? ['line', 'sides', 'fire', 'alarm'] : ['backs', 'passing', 'feeding', 'fire', 'alone', 'alarm']
    this.scene = scenes[Math.floor(this.random() * scenes.length)]
    this.shift = Math.floor(this.random() * 60)
    this.at = (this.random() - 0.5) * 8
  }
  random() {
    this.s = (this.s + 0x6d2b79f5) >>> 0
    let t = this.s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  private shuffle<A>(list: A[]) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1))
      ;[list[i], list[j]] = [list[j], list[i]]
    }
    return list
  }
  /** The districts with their finds changed round. The one they start in keeps its own, which the menu tells of. */
  finds(rows: Row[], at: { x: number; z: number }): Row[] {
    const far = (r: Row) => Math.hypot(+r[1] - at.x, +r[2] - at.z)
    const home = rows.reduce((a, b) => (far(b) < far(a) ? b : a)),
      others = rows.filter((r) => r !== home)
    // Street finds with street finds, so that the heavy goods don't all end up in lobbies.
    const cols = [4, 5, 6].map((k) => this.shuffle(others.map((r) => r[k])))
    let i = 0
    return rows.map((r) => (r === home ? r : [...r.slice(0, 4), cols[0][i], cols[1][i], cols[2][i++]]))
  }
  /** How crowded a district is beside the others: from half to nearly twice, the same number in all. */
  crowd(i: number, of: number) {
    if (this.shares.length !== of) {
      const raw = Array.from({ length: of }, () => 0.5 + 1.3 * this.random()),
        sum = raw.reduce((a, b) => a + b)
      this.shares = raw.map((v) => (v * of) / sum)
    }
    return this.shares[i]
  }
  /** Some lobbies are packed and some hold only a few. */
  lobby() {
    return 0.35 + 1.3 * this.random()
  }
  /** Where the opening crowd stands: `n` of them, none nearer than `near` but for the scene's own. */
  greet(n: number, near: number): Place[] {
    const out: Place[] = [],
      side = () => (this.random() - 0.5) * 14
    const line = (count: number, from: number, gap: number) => {
      for (let i = 0; i < count; i++) out.push({ ahead: from + i * gap, right: side() })
    }
    // Round about, behind as well, in whatever yards and side streets are there.
    const round = (count: number, from: number, to: number) => {
      for (let i = 0; i < count; i++) {
        const a = this.random() * Math.PI * 2,
          r = from + (to - from) * Math.sqrt(this.random())
        out.push({ ahead: Math.cos(a) * r, right: Math.sin(a) * r })
      }
    }
    // About something, rank behind rank, all of them looking at it. Where the
    // players stand there is a gap, so that they see what it is.
    const ring = (count: number, from: number, to: number) => {
      const ahead = this.middle(near),
        eye = near > 30 ? { ahead: 0, right: 0 } : this.stand(),
        d = Math.hypot(eye.ahead - ahead, eye.right - this.at),
        x = (eye.ahead - ahead) / d,
        y = (eye.right - this.at) / d
      for (let i = 0; i < count; i++) {
        const a = i * 2.4 + this.random() * 0.5,
          r = Math.sqrt(from ** 2 + ((to ** 2 - from ** 2) * (i + 0.5)) / count),
          near = Math.cos(a) * x + Math.sin(a) * y,
          side = Math.sin(a) * x - Math.cos(a) * y
        const aside = near > 0 && Math.abs(side) * r < 1.25 ? (side < 0 ? -1 : 1) * Math.min(1, (1.25 + 0.5 * Math.abs(side)) / r) : side,
          along = Math.sign(near) * Math.sqrt(1 - aside * aside)
        out.push({ ahead: ahead + (x * along - y * aside) * r, right: this.at + (y * along + x * aside) * r, to: [ahead, this.at], held: 76 + 60 * this.random() })
      }
    }
    switch (this.scene) {
      case 'sides':
        line(Math.round(n * 0.58), near, 3.2)
        round(n - out.length, near + 18, near + 80)
        break
      case 'backs':
        // Loosely, as people stand to watch something, and thinner towards the front.
        for (let i = 0; i < n * 0.55; i++) {
          const ahead = 16 + 60 * (i / (n * 0.55)) ** 1.6
          out.push({ ahead: ahead + this.random() * 1.6, right: (((i * 0.618) % 1) - 0.5) * 21 + (this.random() - 0.5) * 2, to: [ahead + 300, (this.random() - 0.5) * 60], held: 150 + 210 * this.random() })
        }
        round(n - out.length, near + 58, near + 115)
        break
      case 'passing': {
        // Along the side street past the corner they stand on, five abreast.
        const way = this.at < 0 ? 1 : -1
        for (let i = 0; i < Math.round(n * 0.42); i++) out.push({ ahead: 33.5 + (i % 5) * 1.25 + this.random() * 0.6, right: way * (3 - Math.floor(i / 5) * 3.1 + this.random()), herd: true })
        round(n - out.length, near + 48, near + 110)
        break
      }
      case 'feeding': {
        // Over what is left of two people, by the car they came in.
        const x = this.at * 0.4
        for (let i = 0; i < 2; i++) out.push({ ahead: 10 + i * 1.8, right: x + i * 2.8, as: i ? 'dead' : 'officer' })
        for (let i = 0; i < 9; i++) {
          const c = [10 + (i % 2) * 1.8, x + (i % 2) * 2.8] as const
          out.push({ ahead: c[0] + Math.cos(i * 1.4) * 1.1, right: c[1] + Math.sin(i * 1.4) * 1.1, as: 'feeding', to: [...c], held: 60 + 60 * this.random() })
        }
        line(Math.round(n * 0.45), near + 36, 2)
        round(n - out.length, near + 40, near + 100)
        break
      }
      case 'fire':
        ring(Math.round(n * 0.24), 4.2, near > 30 ? 9 : 7)
        line(Math.round(n * 0.34), near + 36, 2)
        round(n - out.length, near + 40, near + 100)
        break
      case 'alone':
        // Nobody else as far as one can see, and it has its back turned. A little
        // to their left, where neither the sight nor the gun covers it.
        out.push({ ahead: -6.7, right: 1.1, to: [-300, 0], held: 600 })
        line(Math.round(n * 0.56), near + 60, 1.8)
        round(n - out.length, near + 58, near + 115)
        break
      case 'alarm':
        // Four who beat on the car, two to a side, and the others close about it.
        for (const [along, side] of [[1.2, 1.6], [-1, 1.6], [0.3, -1.6], [-1.7, -1.6]]) {
          const c = Math.cos(alarmTurn),
            s = Math.sin(alarmTurn),
            ahead = this.middle(near)
          out.push({ ahead: ahead + along * c - side * s, right: this.at + along * s + side * c, to: [ahead + along * 0.8 * c, this.at + along * 0.8 * s], held: 76 + 20 * this.random() })
        }
        ring(Math.round(n * 0.31) - 4, 3.7, near > 30 ? 8 : 6.4)
        line(Math.round(n * 0.3), near + 30, 2)
        round(n - out.length, near + 34, near + 95)
        break
      default:
        line(n, near, 2.5)
    }
    return out
  }
  /** How far ahead the thing is that they stand about. */
  private middle(near: number) {
    return near > 30 ? near + 10 : this.scene === 'alarm' ? 25 : 17
  }
  /** A car out of its place: slewed across the lanes with its lights going, burning, or its alarm sounding. */
  car(near: number): Prop | undefined {
    if (this.scene === 'feeding') return { ahead: 15.5, right: this.at * 0.4 + 1, turn: 1.15, as: 'police' }
    if (this.scene === 'fire') return { ahead: this.middle(near), right: this.at, turn: 1.9, as: 'fire' }
    if (this.scene === 'alarm') return { ahead: this.middle(near), right: this.at, turn: alarmTurn, as: 'alarm' }
  }
  /** Where they stand themselves as it begins, and how far they are turned from the avenue. */
  stand(): { ahead: number; right: number; turn: number } {
    if (this.scene === 'backs') return { ahead: 7, right: 2, turn: 0 }
    if (this.scene === 'fire') return { ahead: 3, right: 8.5, turn: -0.4 }
    // In the road with it, and looking along it.
    if (this.scene === 'alarm') return { ahead: 11, right: this.at * 0.6, turn: 0 }
    if (this.scene === 'passing') return { ahead: 22, right: 9.5, turn: -0.42 }
    if (this.scene === 'alone') return { ahead: 0, right: 0, turn: Math.PI }
    return { ahead: 0, right: 0, turn: 0 }
  }
}
