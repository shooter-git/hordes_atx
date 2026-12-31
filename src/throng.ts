// What the infected round a player are heard to do: the steps and the breath of
// the ones closing in, the growl of the one that matters, the call when one of
// them has seen you and the others who answer it, moans from blocks away, and
// the stirring behind the doors of a shop they are shut in. All of it comes from
// bodies that are really there, worked out on each player's own machine from
// positions it has anyway, so nothing here is sent to friends and nothing in the
// simulation depends on it. src/audio.ts asks ten times a second and plays what
// comes back; only recordings already in public/sfx are used.
import { aside } from './bearings'
import { dist } from './city'
import { gaitOf, gaits, running } from './gaits'
import { away, distracted, hunting, reachOf } from './hunting'
import { build, type Access, type Player, type Pos, type Simulation, type Zombie } from './sim'

/** A part of a recording: which take, from where and for how long (seconds of it), and how far its pitch slides. */
export type How = { take?: number; from?: number; length?: number; bend?: number }
export type Layer = readonly [key: string, gain: number, rate: number, after?: number, how?: How]
export type Call = {
  what: 'step' | 'breath' | 'growl' | 'notice' | 'answer' | 'moan' | 'shop' | 'pound' | 'door'
  /** Whose it is, followed as it moves, or a doorway. */
  at: Pos
  id: string
  layers: readonly Layer[]
  after: number
  /** Its low-pass, and how near it has to be for its full level (metres). */
  hz: number
  ref: number
  /** Heard mostly by what the streets give back. */
  far?: boolean
  /** Goes through when the voices have run out. */
  sure?: boolean
  /** The song gives way for a moment. */
  dip?: boolean
}
/** A fight is on; how much of a song is playing; how wet the ground is; they sit over a running motor. */
export type Around = { fight: boolean; song: number; wet: number; motor?: boolean }

const common = new Set(['shambler', 'runner', 'crawler', 'heavy'])
export function lot(id: string) {
  let h = 27
  for (let i = 0; i < id.length; i++) h = (Math.imul(h, 31) + id.charCodeAt(i)) | 0
  return h >>> 0
}
/** Metres to one step of theirs, and whether each foot is dragged: the walk the crowd is drawn with (src/gaits.ts). */
export function tread(m: Pick<Zombie, 'id' | 'kind' | 'act'>): { step: number; drags: readonly [boolean, boolean] } {
  const rush = m.kind === 'runner' || m.act === 'burst',
    walk = rush ? running : gaits[gaitOf(m, lot(m.id) % 3)],
    drag = (i: 0 | 1) => m.kind === 'crawler' || walk.scrape[i] > 0 || walk.lift[i] < 0.08
  return { step: (walk.pace * build(m).scale) / 2, drags: [drag(0), drag(1)] }
}

// ---- Voices ----------------------------------------------------------------
// Each of them keeps to a few recordings and a pitch of its own for life, so a
// crowd is a number of people rather than one man.
const pitches: Record<string, number> = { shambler: 0.95, runner: 1.1, crawler: 1.05, heavy: 0.78 }
const own = (m: Zombie) => (pitches[m.kind] ?? 0.95) * (m.mother ? 1.4 : 1) * (0.94 + (lot(m.id) % 13) / 100)
// The twelve growls were recorded at levels up to 6 dB apart.
const even = [1.06, 0.85, 1.23, 0.61, 1.11, 1.16, 0.83, 1.23, 1.07, 0.89, 0.9, 1.27]
// Growls with a voice in them, not only breath, and what to slow each by for a moan.
const moans: readonly Layer[] = [
  ['zombie-growl', 0.61, 0.66, 0, { take: 3 }],
  ['zombie-growl', 1.11, 0.82, 0, { take: 4 }],
  ['zombie-growl', 1.16, 0.72, 0, { take: 5 }],
  ['zombie-growl', 0.89, 0.76, 0, { take: 9 }],
  ['zombie-growl', 1.23, 0.8, 0, { take: 2 }],
  ['zombie-growl', 0.85, 0.7, 0, { take: 1 }],
  ['zombie-death', 0.85, 0.58, 0, { take: 3 }],
  ['zombie-growl', 1.23, 0.88, 0, { take: 7 }],
]
function moan(m: Zombie, gain: number, bend: number, faster = 1): Layer {
  const h = lot(m.id),
    [key, level, rate, , how] = moans[h % moans.length]
  return [key, level * gain, rate * faster * (0.95 + ((h >>> 5) % 11) / 100), 0, { ...how, bend }]
}
/** `said`: the last few anyone made, none of which is heard again so soon, whoever it is. */
function growl(m: Zombie, turn: number, gain: number, said: readonly number[]): Layer[] {
  let take = (lot(m.id) + turn * 5) % even.length
  while (said.includes(take)) take = (take + 5) % even.length
  return [['zombie-growl', gain * even[take], own(m), 0, { take }]]
}
// A sharp breath in, then a bark that rises.
export function start(m: Zombie, gain: number): Layer[] {
  const o = own(m),
    h = lot(m.id),
    bark = [3, 4, 9, 7][h % 4]
  if (m.kind === 'heavy')
    return [['zombie-heave', gain, 0.72], ['zombie-growl', gain * 0.9 * even[3 + (h % 2)], 0.66, 0.3, { take: 3 + (h % 2), bend: 1.3 }]]
  if (m.kind === 'runner')
    return [
      ['beast-breath', gain * 0.6, 1.6, 0, { take: h }],
      ['zombie-attack', gain * 0.8, 1.02 * o, 0.27, { take: h % 2 ? 0 : 2, bend: 1.3 }],
      ['zombie-snarl', gain * 0.7, 1.08 * o, 0.36, { take: 3 }],
    ]
  return [
    ['beast-breath', gain * 0.6, 1.3, 0, { take: h }],
    ['zombie-growl', gain * even[bark], 0.92 * o, 0.36, { take: bark, length: 1.15, bend: 1.28 }],
    ['zombie-snarl', gain * 0.35, 0.9 * o, 0.5, { take: 3 }],
  ]
}
// In through a wet throat and out again.
const breath = (m: Zombie): Layer[] => [
  ['beast-breath', 0.24, 1.02 * own(m), 0, { take: lot(m.id) }],
  ['beast-breath', 0.3, 0.74 * own(m), 0.6, { take: lot(m.id) + 1, bend: 0.9 }],
  ['zombie-growl', 0.085, 0.7, 0.75, { take: 8 }],
]
// Three knocks of the same weight, for a runner's heels, and what makes them equally loud.
const heels = [[3, 1], [4, 0.78], [5, 0.75]] as const
/** `made`: how many feet have been hauled and how many heels put down, by anybody, so that no recording comes back at the next. */
function footfall(m: Zombie, drag: boolean, gain: number, wet: number, luck: () => number, made: { hauls: number; heels: number }): Layer[] {
  const h = lot(m.id),
    out: Layer[] = []
  // A shoe hauled along the pavement: a sole dragged through grit, one of six,
  // or a stretch of scattering grit, out of its first half and then its second.
  const scrape = (level: number, rate: number, length: number): Layer => {
    const slide = rate * (0.93 + 0.14 * luck()),
      n = made.hauls++
    return n % 2
      ? ['step-gravel', 0.85 * level * gain, slide, 0, { take: n >> 1 }]
      : ['debris', level * gain, slide, 0, { take: 3, from: 0.05 + 0.24 * ((n >> 1) % 2) + 0.16 * luck(), length }]
  }
  if (m.kind === 'heavy') out.push(['body-fall', 0.3 * gain, 0.6 + 0.05 * luck(), 0, { from: 0.13, length: 0.17 }], ['step', 0.42 * gain, 0.62])
  else if (m.kind === 'crawler') out.push(['step', 0.3 * gain, 1.2], scrape(0.7, 0.95, 0.38), ['swing', 0.1 * gain, 0.6, 0.1])
  else if (m.kind === 'runner') {
    const [take, even] = heels[made.heels++ % heels.length]
    out.push(['step', 0.75 * gain, 0.98 + (h % 9) / 100], ['hit-blunt', 0.1 * gain * even, 0.75, 0, { take }])
  } else if (drag) out.push(scrape(0.95, 0.72 + (h % 13) / 100, 0.42), ['step', 0.28 * gain, 0.7, 0.32])
  else out.push(['step', 0.62 * gain, 0.78 + (h % 13) / 100])
  if (wet > 0.3) out.push(['step-water', 0.22 * wet * gain, 0.9])
  return out
}
// What is heard through the front of a shop with people of theirs in it.
const stirrings: readonly (readonly Layer[])[] = [
  // Wood or leather taking weight.
  [['beast-stretch', 0.8, 0.34]],
  // Two dull knocks, and the pane answering.
  [['breach', 0.6, 0.6], ['breach', 0.75, 0.55, 0.62], ['glass', 0.06, 0.6, 0.64]],
  // Something goes over.
  [['crash-scrap', 0.34, 0.7], ['step', 0.4, 0.62, 0.7]],
  // Nails down the inside of a door, three times.
  [['debris', 0.8, 0.8, 0, { take: 3, from: 0.1, length: 0.5 }], ['debris', 0.9, 0.74, 0.75, { take: 3, from: 0.25, length: 0.55 }], ['debris', 0.7, 0.7, 1.7, { take: 3, from: 0.05, length: 0.5 }]],
  // Metal shelving leant on.
  [['skid', 0.26, 0.3, 0, { from: 0.2, length: 0.5, bend: 0.8 }]],
]

// ---- Who, and when ---------------------------------------------------------
type Known = {
  x: number
  z: number
  seen: number
  since: number
  hunts: boolean
  /** It hunts, and nothing louder has its mind. */
  saw: boolean
  /** When it last saw them, and when it last made any noise of its own. */
  hunted: number
  spoke: number
  turn: number
  /** Metres since its last step, how fast it is getting on, and which foot is next. */
  gone: number
  pace: number
  foot: 0 | 1
  /** How long it has been close by and out of sight. */
  behind: number
}
type Near = { m: Zombie; k: Known; d: number; off: number }
/** When a front is next heard stirring and next beaten on, when it broke, and when the player was last near. */
type Front = { door?: Pos; stir: number; pound: number; burst: number; last: number }
/** Where a door is from inside. */
const within = (a: Access): Pos => ({ x: a.x, y: a.y, z: a.z + a.d / 2 - 0.68 })
const front = (): Front => ({ stir: 0, pound: 0, burst: -99, last: -99 })
type Shop = { door: Pos; inner: Pos; count: number; awake: number; d: number }
/** How far each of these is heard, in metres; `door`: how far from the door you came in by they are still at it. */
export const reaches = { step: 16, runner: 24, growl: 30, wall: 13.5, notice: 60, far: [40, 130], shop: 35, pound: 120, door: 14 }

export class Throng {
  private known = new Map<string, Known>()
  private rooms?: { of: readonly Access[]; by: Map<string, Access> }
  private shops = new Map<string, Front>()
  private followed: string[] = []
  private pass = 0
  private last = -1
  private fighting = false
  private run?: Simulation
  private roused?: number
  private next = { growl: 0, breath: 0, far: 0, chorus: 0, start: 0, shop: 0, door: 0 }
  /** The recordings of the last five growls, whoever made them. */
  private said: number[] = []
  private made = { hauls: 0, heels: 0 }
  constructor(private readonly luck: () => number = Math.random) {}

  /** A howl has gone up: the streets answer it. */
  rouse(t: number) {
    this.roused = t + 1.1
  }
  /** The front of a shop has given way: true for the first through it, whose door it is. */
  burst(id: string, at: Pos, t: number) {
    const key = this.inside.get(id) ?? [...this.shops].find(([, f]) => f.door && dist(f.door, at) < 4)?.[0] ?? Math.round(at.x) + '|' + Math.round(at.z),
      s = this.shops.get(key) ?? front(),
      first = t - s.burst > 9
    s.burst = t
    this.shops.set(key, s)
    return first
  }
  /** The shop each of them was last seen shut in. */
  private inside = new Map<string, string>()

  look(sim: Simulation, p: Player, t: number, { fight, song, wet, motor }: Around): Call[] {
    const calls: Call[] = [],
      gap = Math.min(0.3, t - this.last),
      s = sim.state
    // Another run, whose bodies may go by the same names.
    if (this.run !== sim) {
      this.run = sim
      this.known.clear()
      this.shops.clear()
      this.inside.clear()
      this.next = { growl: 0, breath: 0, far: t + 14, chorus: 0, start: 0, shop: 0, door: 0 }
    }
    // Nobody listened for a while: where they were then says nothing about now.
    if (t - this.last > 1) this.known.clear()
    this.last = t
    if (p.hp <= 0 || gap <= 0) return calls
    const pass = ++this.pass,
      reach = reachOf(p, s),
      near: Near[] = [],
      far: { m: Zombie; d: number }[] = [],
      turned: Near[] = [],
      shops = new Map<string, Shop>(),
      room = p.inside ? this.room(sim, p.inside) : undefined,
      outside: Zombie[] = []
    let close = 0
    for (const m of sim.active ?? s.zombies) {
      if (m.hp <= 0) continue
      if (m.inside !== p.inside) {
        if (m.inside) this.count(sim, p, m, shops)
        else if (room && m.alert > 0 && common.has(m.kind) && dist(m, room.door) < reaches.door && Math.abs(m.y - room.door.y) < 3) outside.push(m)
        continue
      }
      const d = away(m, p)
      if (d > reaches.far[1] || !common.has(m.kind)) continue
      if (d > reaches.far[0]) far.push({ m, d })
      if (d > reaches.notice + 5) continue
      const hunts = hunting(m, p, reach, s),
        saw = hunts && !distracted(m, d, s.lures)
      let k = this.known.get(m.id)
      if (!k) {
        k = { x: m.x, z: m.z, seen: pass, since: t, hunts, saw, hunted: saw ? t : -99, spoke: -99, turn: 0, gone: ((lot(m.id) % 97) / 97) * 0.5, pace: 0, foot: 0, behind: 0 }
        this.known.set(m.id, k)
      }
      const moved = Math.hypot(m.x - k.x, m.z - k.z),
        off = aside(p, m)
      k.pace += (Math.min(9, moved / gap) - k.pace) * 0.5
      k.x = m.x
      k.z = m.z
      k.seen = pass
      const one = { m, k, d, off }
      near.push(one)
      if (hunts && d < 25) close++
      // It has only just seen them: not one that merely came into earshot, nor
      // one that lost them for a second, or was called away by a bang.
      if (saw && !k.saw && t - k.since > 0.4 && t - k.hunted > 5 && d < reaches.notice) turned.push(one)
      if (saw || (hunts && t - k.hunted < 5)) k.hunted = t
      k.hunts = hunts
      k.saw = saw
      k.behind = hunts && d < 4.5 && off > 75 && !m.attack ? k.behind + gap : 0
    }
    for (const [id, k] of this.known) if (k.seen !== pass) this.known.delete(id)
    // A fight that has just ended leaves the street to the wind for a while,
    // then one voice a long way off.
    if (this.fighting && !fight) this.next.far = t + 11 + 4 * this.luck()
    this.fighting = fight
    // Over a motor of their own a player hears no more than growls.
    if (motor) this.followed.length = 0
    else {
      this.steps(near, calls, gap, fight, wet)
      if (!p.vehicle && !p.seat) this.breaths(near, calls, t)
      this.notices(near, far, turned, calls, t, fight)
    }
    if (this.roused !== undefined && t >= this.roused) {
      this.roused = undefined
      this.answers([...near.filter((a) => a.d > 18), ...far], undefined, calls, 4 + Math.floor(3 * this.luck()), 0, 3)
    }
    // Nobody talks over the first cry.
    if (t >= this.next.chorus - 9.5 || fight) this.growls(sim, p, near, calls, t, fight)
    if (fight || close || motor) this.next.far = Math.max(this.next.far, t + 4)
    else if (t >= this.next.far) {
      this.distant(p, far, calls)
      this.next.far = t + (9 + 16 * this.luck()) * (song > 0.5 ? 1.8 : 1)
    }
    this.fronts(shops, calls, t, fight || close > 3)
    if (room && outside.length) this.door(room, outside, calls, t)
    for (const c of calls) for (const [key, , , , how] of c.layers) if (key === 'zombie-growl' && how?.take !== undefined) this.said.push(how.take)
    this.said.splice(0, this.said.length - 5)
    return calls
  }
  private room(sim: Simulation, id: string) {
    if (this.rooms?.of !== sim.access) this.rooms = { of: sim.access, by: new Map(sim.access.map((a) => [a.id, a])) }
    const room = this.rooms.by.get(id)
    return room?.door && room
  }

  // ---- The ones closing in ----
  private threat({ m, k, d, off }: Near) {
    return ((off > 70 ? 2 : 1) * (m.kind === 'runner' ? 1.5 : 1)) / (1 + d / 4) + (this.followed.includes(m.id) ? 0.12 : 0) - (k.pace < 0.25 ? 9 : 0)
  }
  /** Four at most are heard walking, two in a fight, and then only from where the player is not looking. One running takes the room of two. */
  private steps(near: Near[], calls: Call[], gap: number, fight: boolean, wet: number) {
    let room = fight ? 2 : 4
    const some = near
      .filter((a) => a.k.hunts && !a.m.climb && !a.m.attack && a.d > 1 && a.d < (a.m.kind === 'runner' ? reaches.runner : reaches.step) && (!fight || a.off > 60))
      .map((a) => ({ a, score: this.threat(a) }))
      .filter((x) => x.score > 0)
      .sort((x, y) => y.score - x.score)
      .filter(({ a }) => (room -= a.m.kind === 'runner' ? 2 : 1) >= 0)
    this.followed = some.map((x) => x.a.m.id)
    for (const { a } of some) {
      const { m, k, off } = a,
        { step, drags } = tread(m)
      k.gone += k.pace * gap
      if (k.gone < step) continue
      k.gone = Math.min(k.gone - step, step * 0.5)
      const drag = drags[k.foot]
      k.foot = k.foot ? 0 : 1
      // Where in the last look the foot came down, a tenth of a second late.
      const after = 0.1 - Math.min(0.1, k.gone / Math.max(0.3, k.pace))
      calls.push({ what: 'step', at: m, id: m.id, layers: footfall(m, drag, off > 70 ? 0.95 : 0.63, wet, this.luck, this.made), after, hz: m.kind === 'runner' ? 5200 : 3400, ref: 5 })
    }
  }
  /** One breath for whoever has stood at your back a moment, and never two together. */
  private breaths(near: Near[], calls: Call[], t: number) {
    if (t < this.next.breath) return
    let best: Near | undefined
    for (const a of near) if (a.k.behind >= 0.4 && (!best || a.d < best.d)) best = a
    if (!best) return
    this.next.breath = t + 3
    best.k.spoke = t
    calls.push({ what: 'breath', at: best.m, id: best.m.id, layers: breath(best.m), after: 0, hz: 9000, ref: 5, sure: true, dip: true })
  }
  /** The one that matters speaks: near, behind you, quick, and not the one who just did. */
  private growls(sim: Simulation, p: Player, near: Near[], calls: Call[], t: number, fight: boolean) {
    if (t < this.next.growl) return
    const some = near
      .filter((a) => a.k.hunts && a.d < reaches.growl && !a.m.attack && t - a.k.spoke > 3.2 + (lot(a.m.id) % 20) / 10)
      .map((a) => ({ a, score: (1 - a.d / 36) ** 1.5 * (a.off > 70 ? 2 : 1) * (a.m.kind === 'runner' ? 1.2 : 1) }))
      .sort((x, y) => y.score - x.score)
    for (const { a } of some.slice(0, 5)) {
      const { m, k, d } = a
      if (d > reaches.wall && !sim.visible({ x: p.x, y: p.y + 1.58, z: p.z }, { x: m.x, y: m.y + 1.25, z: m.z }, p.roof)) continue
      k.spoke = t
      this.next.growl = t + 0.5 + 0.4 * this.luck()
      calls.push({ what: 'growl', at: m, id: m.id, layers: growl(m, k.turn++, fight ? 0.56 : 0.46, this.said), after: 0, hz: 19000 - d * 95, ref: 5, sure: d < 10 })
      return
    }
  }

  // ---- Being seen ----
  /** The first of them to see you cries out, and others take it up from farther off. */
  private notices(near: Near[], far: { m: Zombie; d: number }[], turned: Near[], calls: Call[], t: number, fight: boolean) {
    if (!turned.length || fight) return
    turned.sort((a, b) => a.d - b.d)
    const { m, k, d } = turned[0],
      call = (gain: number, dip: boolean) => {
        k.spoke = t
        calls.push({ what: 'notice', at: m, id: m.id, layers: start(m, gain), after: 0.04, hz: Math.max(2600, 15000 - d * 260), ref: 9, sure: true, dip })
      }
    if (t < this.next.chorus) {
      // Another, soon after the first: a short call of its own.
      if (t < this.next.start) return
      this.next.start = t + 3
      call(0.5, false)
      return
    }
    this.next.chorus = t + 12
    this.next.start = t + 3
    this.next.far = Math.max(this.next.far, t + 8)
    call(0.85, true)
    const others = [...turned.slice(1), ...near.filter((a) => a.d > 10 && !turned.includes(a)), ...far.filter((a) => a.d < 90 && !near.some((b) => b.m === a.m))]
    this.answers(others, m, calls, 1 + Math.floor(3 * this.luck()), 0.75, 2)
  }
  private answers(from: { m: Zombie; d: number }[], first: Zombie | undefined, calls: Call[], n: number, soonest: number, over: number) {
    const said: Zombie[] = first ? [first] : []
    // The first few in line took part themselves; after them anyone in earshot.
    const pool = from.filter((a) => a.d > 8)
    for (let i = 0; i < n && pool.length; i++) {
      const k = Math.floor(this.luck() ** 1.6 * pool.length),
        [{ m, d }] = pool.splice(k, 1)
      if (said.some((o) => dist(o, m) < 5)) continue
      said.push(m)
      const after = soonest + (over * (i + 0.2 + 0.6 * this.luck())) / n,
        own = this.known.get(m.id)
      if (own) own.spoke = this.last + after
      calls.push({ what: 'answer', at: m, id: m.id, layers: [moan(m, 0.45, 1.16, 1.28)], after, hz: Math.max(950, 5200 * Math.exp(-d / 45)), ref: 16, far: d > 32 })
    }
  }

  // ---- The city ----
  /** One of them somewhere out there, and now and then another who heard. */
  private distant(p: Player, far: { m: Zombie; d: number }[], calls: Call[]) {
    const pool = far.map((a) => ({ ...a, w: (aside(p, a.m) > 80 ? 2.5 : 1) / (1 + a.d / 80) }))
    const pick = () => {
      let at = this.luck() * pool.reduce((sum, a) => sum + a.w, 0)
      return pool.find((a) => (at -= a.w) <= 0)
    }
    const one = pick()
    if (!one) return
    const say = ({ m, d }: { m: Zombie; d: number }, after: number, gain: number) =>
      calls.push({ what: 'moan', at: m, id: m.id, layers: [moan(m, gain, 0.8)], after, hz: 1500 - 5 * d, ref: 30, far: true })
    say(one, 0, 0.36)
    if (this.luck() > 0.6) return
    for (const a of pool) if (dist(a.m, one.m) < 30) a.w = 0
    const other = pick()
    if (other && other.w) say(other, 2.2 + 2.6 * this.luck(), 0.3)
  }

  // ---- Shops ----
  private count(sim: Simulation, p: Player, m: Zombie, shops: Map<string, Shop>) {
    if (!common.has(m.kind)) return
    const room = this.room(sim, m.inside)
    if (!room) return
    let shop = shops.get(m.inside)
    if (!shop) {
      const d = dist(room.door, p)
      if (d > reaches.pound) return
      shops.set(m.inside, (shop = { door: room.door, inner: within(room), count: 0, awake: Infinity, d }))
      if (this.inside.size > 400) this.inside.clear()
    }
    this.inside.set(m.id, m.inside)
    shop.count++
    // How far the first of them still is from the way out.
    if (m.alert > 0) shop.awake = Math.min(shop.awake, dist(m, shop.inner))
  }
  /** The other way about: you got in, and they are still out there after you. A growl, a foot hauled along the wall, a hand on the wood. */
  private door(room: Access, outside: Zombie[], calls: Call[], t: number) {
    if (t < this.next.door) return
    this.next.door = t + (1.1 + 2.2 * this.luck()) * (outside.length > 3 ? 0.8 : 1.3)
    const m = outside[Math.floor(this.luck() * outside.length)],
      which = this.luck(),
      say = (layers: Layer[]) => calls.push({ what: 'door', at: within(room), id: m.id, layers, after: 0, hz: 600, ref: 9 })
    if (which < 0.5) say(growl(m, Math.floor(t), 0.75, this.said))
    else if (which < 0.78) say([['debris', 0.9, 0.7, 0, { take: 3, from: 0.05 + 0.4 * this.luck(), length: 0.45 }], ['step', 0.4, 0.66, 0.36]])
    else say([['breach', 0.42, 0.6 + 0.12 * this.luck()], ['hit-blunt', 0.2, 0.5, 0.03]])
  }
  private fronts(shops: Map<string, Shop>, calls: Call[], t: number, busy: boolean) {
    for (const [id, shop] of [...shops].sort((a, b) => a[1].d - b[1].d).slice(0, 3)) {
      let s = this.shops.get(id)
      if (!s) this.shops.set(id, (s = front()))
      // Just come within earshot of it: it is heard from soon.
      if (t - s.last > 20) s.stir = t + 0.6 + 2 * this.luck()
      s.last = t
      s.door = shop.door
      if (shop.awake < Infinity) {
        // Woken: hands on the inside of the door, quicker and harder until it gives.
        if (t < s.pound || t - s.burst < 9) continue
        const push = Math.max(0, Math.min(1, 1 - shop.awake / 9)),
          g = 0.32 + 0.38 * push
        s.pound = t + 0.5 - 0.26 * push + 0.12 * this.luck()
        s.stir = t + 15
        calls.push({ what: 'pound', at: shop.door, id, layers: [['breach', g, 0.6 + 0.14 * this.luck()], ['hit-blunt', 0.5 * g, 0.5, 0.03], ['glass', 0.12 * g, 0.62, 0.05]], after: 0, hz: 1300, ref: 12 })
      } else if (!busy && shop.count > 1 && shop.d < reaches.shop && t >= s.stir && t >= this.next.shop) {
        s.stir = t + 12 + 20 * this.luck()
        this.next.shop = t + 6
        calls.push({ what: 'shop', at: shop.door, id, layers: stirrings[Math.floor(this.luck() * stirrings.length)], after: 0, hz: 950, ref: 12 })
      }
    }
  }
}
