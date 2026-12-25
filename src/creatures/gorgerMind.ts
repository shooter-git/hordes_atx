// How the Gorger thinks. It is not a chaser: it is a thing with a larder. It
// carries the dead home and stores them, follows you while your back is
// turned and stands still when you look, and comes at you with its whole
// weight only when it has a straight line. Everything it does is announced,
// can be got out of the way of, and leaves it open for a moment afterward.
// It aims at where you are going, not where you are: running on in a line is
// what it wants, and a change of direction once it is committed beats it.
//
// Its throat is the way to kill it: a bag of thin skin hung from the jaw. It
// opens further the more it is hurt, and what it swallows heals it, so a
// Gorger lifting one of the infected to its mouth is the moment to fire.
import { addCues } from './cues'
import type { Arena, Blow, Mind } from './arena'
import { begin, landing, passes, roll, type Beast, type Move } from './beast'
import { arc } from './fallout'
import type { Player, Pos, Vehicle, Zombie } from '../sim'
import { aloft } from '../openCraft'

/** Only ever add to the end: saves and messages carry the number. */
export const gorgerMoves: readonly Move[] = [
  { name: 'idle', time: 0 },
  { name: 'listen', time: 2.6 },
  { name: 'pat', time: 3.2 },
  { name: 'feed', time: 0 },
  { name: 'gulp', time: 2.4 },
  { name: 'drag', time: 0 },
  { name: 'alert', time: 1.8 },
  { name: 'stalk', time: 0 },
  { name: 'walk', time: 0 },
  { name: 'lope', time: 0 },
  { name: 'charge-tell', time: 1.05 },
  { name: 'charge', time: 3.2 },
  { name: 'crash', time: 2.4 },
  { name: 'skid', time: 0.9 },
  { name: 'sweep', time: 1.7, hit: [0.72, 1.0] },
  { name: 'slam', time: 2.2, hit: [1.0, 1.1] },
  { name: 'grab', time: 1.5, hit: [0.62, 0.86] },
  { name: 'shake', time: 4 },
  { name: 'toss', time: 1.1 },
  { name: 'torn-loose', time: 1.8 },
  { name: 'throw', time: 2 },
  { name: 'vomit', time: 3.4, hit: [1.4, 2.6] },
  { name: 'devour', time: 3 },
  { name: 'choke', time: 3.2 },
  { name: 'tear', time: 2.2 },
  { name: 'swat', time: 1.3, hit: [0.5, 0.75] },
  { name: 'stagger', time: 1.5 },
  { name: 'rage', time: 2.6 },
  { name: 'flee', time: 0 },
  { name: 'death-burst', time: 4 },
  { name: 'death-topple', time: 3.5 },
  { name: 'death-slump', time: 4 },
]
export const calm = 0,
  hunting = 1,
  enraged = 2,
  starving = 3
/** Regions of the body, as its wounds are numbered. */
export const regions = { head: 0, crop: 1, chest: 2, back: 3, armR: 4, armL: 5, legR: 6, legL: 7 } as const
type Region = keyof typeof regions
/** Bits of the parts that come off. */
export const torn = { armR: 1, armL: 2, crop: 4 } as const

/** Sizes, health and blows: everything to tune is here. */
export const gorger = {
  hp: 640,
  perBody: 165,
  maxMass: 26,
  /** Below this it is a starved man; past `huge` it goes on all fours. */
  grown: 6,
  huge: 16,
  sense: 34,
  running: 52,
  near: 14,
  reach: 80,
  eat: 0.2,
  stalk: 1.35,
  walk: 1.9,
  lope: 3.5,
  /** The stride it takes into a blow, metres a second. */
  lunge: 2.6,
  charge: 10.4,
  aside: 9, // metres a second a charge throws you out of its way
  /** Seconds it takes to notice that you have changed direction. */
  notice: 0.3,
  /** The heaviest still charges at this share of its pace. */
  rush: 0.95,
  carry: 1.35,
  /** Pace lost to each body eaten. */
  slow: 0.018,
  sweep: [26, 1.55],
  slam: [32, 1.6],
  ram: [29, 1.7],
  shake: [6, 0.2],
  toss: 8,
  bile: 12,
  /** Share of a blow each region takes: the bag more as it opens. */
  takes: { head: 1, crop: 1.5, chest: 0.65, back: 0.4, armR: 0.65, armL: 0.65, legR: 0.65, legL: 0.65 },
  open: 1.2,
  /** Share of a blow to the bag that thicker skin stops once it is grown. */
  hide: 0.17,
  /** Seconds it chokes for: the best opening there is. */
  choke: 2.1,
  /** Share of full health a region takes before it is ruined. */
  bears: { head: 0.8, crop: 0.62, chest: 1, back: 1, armR: 0.3, armL: 0.3, legR: 0.34, legL: 0.34 },
  larder: { search: 26, guard: 9, most: 45 },
} as const

export const mass = (m: Zombie) => m.mass ?? 0
export const tall = (m: Zombie) => 1.64 * (1.25 + 0.07 * mass(m))
const wide = (m: Zombie) => Math.min(1.75, 0.42 * (1.25 + 0.07 * mass(m)) * (1 + 0.025 * mass(m)))
/** How grown it is, 0 a starved man to 1 with twenty in it: it gets keener as it fattens. */
const keen = (m: Zombie) => Math.min(1, mass(m) / 20)
/** Its whole health: the most it has had, meals included. */
const full = (m: Zombie) => Math.max(m.beast?.mind.most ?? 0, m.hp, gorger.hp)
const heft = (m: Zombie) => Math.max(0.5, 1 - gorger.slow * mass(m))
const dist = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z)
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const toward = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.atan2(b.x - a.x, a.z - b.z)
/** A point ahead of it and up, in shares of its height. */
const ahead = (m: Zombie, f: number, up: number, side = 0): Pos => {
  const h = tall(m),
    s = Math.sin(m.yaw),
    c = -Math.cos(m.yaw)
  return { x: m.x + (s * f - c * side) * h, y: m.y + up * h, z: m.z + (c * f + s * side) * h }
}
/** Follows which way its prey is moving, a little behind the truth. */
function track(m: Zombie, b: Beast, p: Player, dt: number) {
  const k = b.mind,
    x = (p.x - (k.px ?? p.x)) / dt,
    z = (p.z - (k.pz ?? p.z)) / dt
  k.px = p.x
  k.pz = p.z
  // Someone else, or thrown, or stepped out of a door: it starts again.
  const lost = Math.hypot(x, z) > 25
  const w = Math.min(1, dt / gorger.notice)
  k.vx = lost ? 0 : (k.vx ?? 0) + (x - (k.vx ?? 0)) * w
  k.vz = lost ? 0 : (k.vz ?? 0) + (z - (k.vz ?? 0)) * w
  // And whether they are running rings round it, in radians a second.
  const d = Math.max(1, dist(p, m))
  const spin = lost ? 0 : ((p.x - m.x) * z - (p.z - m.z) * x) / (d * d)
  k.spin = (k.spin ?? 0) + (Math.max(-5, Math.min(5, spin)) - (k.spin ?? 0)) * w
}
/** Where somebody will be some seconds from now if they keep on as they are. */
const led = (b: Beast, p: Player, seconds: number): Pos => {
  const own = p.x === b.mind.px && p.z === b.mind.pz ? Math.max(0, seconds) : 0
  return { x: p.x + (b.mind.vx ?? 0) * own, y: p.y, z: p.z + (b.mind.vz ?? 0) * own }
}
/** Which way it must face for a blow some seconds off, for somebody close enough to circle it. */
const bearing = (m: Zombie, b: Beast, p: Player, seconds: number) => {
  if (p.x !== b.mind.px || p.z !== b.mind.pz) return toward(m, p)
  return toward(m, p) + Math.max(-2.8, Math.min(2.8, (b.mind.spin ?? 0) * Math.max(0, seconds)))
}
/** Where a charge at this pace would meet them. */
function meet(m: Zombie, b: Beast, p: Player, pace: number) {
  let at = led(b, p, 0)
  for (let i = 0; i < 4; i++) at = led(b, p, Math.min(2.2, dist(m, at) / pace))
  return at
}
const go = (b: Beast, name: string, aim?: string, to?: Pos) => {
  if (gorgerMoves[b.move]?.name !== name) begin(b, gorgerMoves, name, aim, to)
}
const start = (b: Beast, name: string, aim?: string, to?: Pos) => begin(b, gorgerMoves, name, aim, to)
export const gorgerMove = (b: Beast) => gorgerMoves[b.move]?.name ?? 'idle'

function turn(m: Zombie, yaw: number, rate: number, dt: number) {
  const d = wrap(yaw - m.yaw)
  m.yaw += Math.max(-rate * dt, Math.min(rate * dt, d))
  return Math.abs(d)
}

/** Walks toward a point, shouldering cars aside. True on arrival. */
function travel(a: Arena, m: Zombie, to: { x: number; z: number }, speed: number, stop = 0.8, rate = 2.6) {
  const b = m.beast!,
    d = dist(m, to)
  if (d <= stop) {
    m.speed = 0
    return true
  }
  // Held up by a wall, it feels along it to one side for a while.
  const off = (b.mind.around ?? 0) > 0 ? (b.mind.side ?? 1) * 1.15 : 0
  if (b.mind.around > 0) b.mind.around -= a.dt
  const face = turn(m, toward(m, to) + off, rate, a.dt)
  let v = speed * a.temper * heft(m) * (m.hit ? 0.7 : 1) * Math.max(0.25, 1 - face * 0.6)
  if (b.wounds[regions.legR] >= 1 || b.wounds[regions.legL] >= 1) v *= 0.62
  if (a.mired(m)) v *= 0.35
  m.speed = v
  const x = m.x,
    z = m.z,
    y = m.y
  const got = a.stride(m, Math.sin(m.yaw) * v * a.dt, -Math.cos(m.yaw) * v * a.dt, Math.min(1.3, wide(m) * 0.8))
  if (a.fenced(m, x, z)) {
    m.x = x
    m.z = z
    m.y = y
    m.speed = 0
  }
  b.mind.stuck = got < 0.4 ? (b.mind.stuck ?? 0) + a.dt : Math.max(0, (b.mind.stuck ?? 0) - a.dt * 2)
  if (b.mind.stuck > 0.7) {
    b.mind.stuck = 0
    b.mind.side = roll(b) < 0.5 ? -1 : 1
    b.mind.around = 1.2 + roll(b)
  }
  return false
}

/** Leans on whatever is parked in its way; the noise is half the warning. */
function plow(a: Arena, m: Zombie, force: number) {
  if (a.tick % 15) return
  const g = wide(m)
  for (const v of a.vehicles) {
    if (v.hp <= 0 || Math.abs(v.x - m.x) > g + 5 || Math.abs(v.z - m.z) > g + 5) continue
    if (aloft(v)) continue
    if (Math.abs(v.y - m.y) > 2.5 || a.gap(v, m.x, m.z) > g + 0.5) continue
    const d = dist(v, m) || 1
    a.wreck(v, 3 + mass(m) * 0.3)
    const push = 0.25 * force * (1.25 + 0.07 * mass(m))
    a.budge(v, ((v.x - m.x) / d) * push, ((v.z - m.z) / d) * push)
    a.alarm(v)
  }
}

/** Its footsteps set off car alarms once it is heavy enough. */
function quake(a: Arena, m: Zombie) {
  if (mass(m) < gorger.grown || m.speed < 0.6 || a.tick % 40) return
  const near = a.vehicles.filter((v) => !v.alarmed && v.hp > 0 && !v.driver && dist(v, m) < 6 + mass(m) * 0.5)
  if (near.length && roll(m.beast!) < 0.12) a.alarm(near[Math.floor(roll(m.beast!) * near.length)])
}

// ---- The larder -----------------------------------------------------------

/** Where it keeps them: the nearest corner with walls about it, chosen once. */
function den(a: Arena, m: Zombie): Pos {
  const b = m.beast!
  if (b.mind.denSet === undefined) {
    let best = -1
    b.mind.denX = m.x
    b.mind.denZ = m.z
    for (let i = 0; i < 14; i++) {
      const w = roll(b) * Math.PI * 2,
        r = 6 + roll(b) * (gorger.larder.search - 6)
      const x = m.x + Math.sin(w) * r,
        z = m.z + Math.cos(w) * r
      if (a.blocked(x, z, 1.4) || a.water(x, z) || Math.abs(a.ground(x, z, m.y) - m.y) > 2.5) continue
      let walls = 0
      for (let k = 0; k < 8; k++) if (a.blocked(x + Math.sin((k * Math.PI) / 4) * 4, z + Math.cos((k * Math.PI) / 4) * 4, 0.3)) walls++
      const score = walls === 8 ? 0 : walls + roll(b) * 0.5
      if (score > best) {
        best = score
        b.mind.denX = x
        b.mind.denZ = z
      }
    }
    b.mind.denSet = 1
  }
  return { x: b.mind.denX, y: a.ground(b.mind.denX, b.mind.denZ, m.y), z: b.mind.denZ }
}
/** Bodies already laid up there. */
const stored = (a: Arena, d: Pos) => a.corpses.filter((c) => !c.inside && Math.abs(c.y - d.y) < 2 && dist(c, d) < 3.2)

// ---- One tick -------------------------------------------------------------

type Prey = { p: Player; d: number; seen: boolean; ride?: Vehicle }
function prey(a: Arena, m: Zombie, players: Player[]): Prey | undefined {
  let best: Prey | undefined
  for (const p of players) {
    if (p.hp <= 0 || p.inside) continue
    const d = dist(p, m)
    if (d > 130 || (best && d >= best.d)) continue
    best = { p, d, seen: false, ride: p.vehicle || p.seat ? a.find(p.vehicle || p.seat).vehicle : undefined }
  }
  if (best && best.d < 90) best.seen = a.visible({ x: m.x, y: m.y + tall(m) * 0.7, z: m.z }, { x: best.p.x, y: best.p.y + 1.3, z: best.p.z })
  return best
}

/** How long it will stand being looked at, in seconds, when it can't charge from there. */
const patience = 5
/** Whether a player is looking its way. */
function watched(m: Zombie, players: Player[]) {
  return players.some((p) => p.hp > 0 && !p.inside && dist(p, m) < 70 && Math.abs(wrap(toward(p, m) - p.yaw)) < 0.6)
}

function think(a: Arena, m: Zombie, players: Player[]): boolean {
  if (m.inside || m.pile) return false
  const b = m.beast!,
    dt = a.dt
  b.t += dt
  b.mind.most = full(m)
  for (const k of ['cool', 'chargeIn', 'throwIn', 'vomitIn', 'devourIn', 'grabIn', 'fidget'] as const) if (b.mind[k] > 0) b.mind[k] -= dt
  if (m.roof) return upstairs(a, m, b, players)
  m.attack = Math.max(0, m.attack - dt)
  if (m.drawn) m.drawn = Math.max(0, m.drawn - dt)
  // Stunned, or made to dance.
  if (m.climb > 0) {
    m.climb = Math.max(0, m.climb - dt)
    m.speed = 0
    if (busy(b)) start(b, 'stagger')
    return true
  }
  const near = prey(a, m, players)
  if (near) track(m, b, near.p, dt)
  const move = gorgerMoves[b.move]
  // Into a garage it goes as every walker does: in at the gate, and up the ramps.
  // The same up the freeway's ramps, for somebody on another level whom it can't see, or is tired of watching.
  if (near && !busy(b) && m.alert && (a.decks(near.p.roof) || (!near.p.roof && Math.abs(near.p.y - m.y) > 0.7 && (!near.seen || (b.mind.stared ?? 0) > patience))) && a.route(m, near.p)) {
    if (corner(a, m, b, players)) return true
    go(b, 'walk', near.p.id)
    return false
  }
  if (move.time) {
    if (act(a, m, b, move, near, players)) return true
    // Over: whatever it does next starts from standing.
    if (busy(b)) start(b, 'idle')
  }
  if (!busy(b) && swat(a, m, b)) return true
  if (near && notice(a, m, b, near)) hunt(a, m, b, near, players)
  else live(a, m, b, near)
  plow(a, m, m.speed > 2.5 ? 2 : 1)
  quake(a, m)
  return true
}
const busy = (b: Beast) => gorgerMoves[b.move].time > 0

/** Up on a garage's decks the ordinary walker finds the way; the rest is still its own. */
function upstairs(a: Arena, m: Zombie, b: Beast, players: Player[]) {
  if (m.climb > 0) {
    if (busy(b)) start(b, 'stagger')
    return false
  }
  if (busy(b)) {
    if (act(a, m, b, gorgerMoves[b.move], undefined, players)) return true
    if (busy(b)) start(b, 'idle')
  }
  if (corner(a, m, b, players)) return true
  go(b, m.speed > 0.3 ? 'walk' : 'idle')
  return false
}
/**
 * Somebody in reach while the ordinary walker has it. That one's blows are for
 * smaller things: they come with no wind-up and hit as hard as a car. So it stands
 * and does its own, and the walker gets it back once there is nobody to hit.
 */
function corner(a: Arena, m: Zombie, b: Beast, players: Player[]) {
  const h = tall(m),
    g = wide(m),
    touch = 1.56 + g * 0.8 // as near as the walker comes before it strikes
  let n: { p: Player; d: number; ride?: Vehicle } | undefined
  for (const p of players) {
    if (p.hp <= 0 || p.inside || Math.abs(p.y - m.y) > storey) continue
    const ride = p.vehicle || p.seat ? a.find(p.vehicle || p.seat).vehicle : undefined
    const d = ride ? a.gap(ride, m.x, m.z) + touch - 0.9 - g * 0.8 : dist(p, m)
    if (d < Math.max(touch, g + 0.7 + h * 0.34) && (!n || d < n.d) && a.visible({ x: m.x, y: m.y + 1, z: m.z }, { x: p.x, y: p.y + 1, z: p.z })) n = { p, d, ride }
  }
  if (!n) return false
  track(m, b, n.p, a.dt)
  const aim = n.ride ? toward(m, n.ride) : bearing(m, b, n.p, 0.75)
  if (!(b.mind.cool > 0) && Math.abs(wrap(aim - m.yaw)) < 1) {
    const armed = (b.gone & (torn.armR | torn.armL)) !== (torn.armR | torn.armL)
    b.mind.cool = (0.35 + roll(b) * 0.5) * haste(m, b)
    b.mind.landed = 0
    if (n.ride) wind(a, m, b, 'tear', n.ride.id)
    else if (armed && (roll(b) < 0.5 || Math.abs(n.p.y - m.y) > 0.9)) wind(a, m, b, 'sweep', n.p.id)
    else wind(a, m, b, 'slam', n.p.id, ahead(m, 0.42, 0))
    return true
  }
  if (n.d >= touch) return false
  m.speed = 0
  go(b, 'walk', n.p.id)
  turn(m, aim, 2.4 / heft(m), a.dt)
  return true
}
/** Under this much apart in height, two are on the same deck of a garage. */
const storey = 2.3
/** How long it is between blows. A starved man has to get his breath; one with twenty in him doesn't. */
const haste = (m: Zombie, b: Beast) => (b.phase >= enraged ? 0.6 : 1) * (mass(m) < gorger.grown ? 4 : 1 - 0.7 * keen(m))
/** Draws back for a blow, and makes the noise that says which. */
function wind(a: Arena, m: Zombie, b: Beast, name: 'sweep' | 'slam' | 'grab' | 'throw' | 'tear' | 'swat', aim?: string, to?: Pos) {
  start(b, name, aim, to)
  a.cue('gorger-' + name + '-back', { ...ahead(m, 0.2, 0.7), id: m.id })
}

/** Whether it knows about them. */
function notice(a: Arena, m: Zombie, b: Beast, n: Prey) {
  if (m.drawn && n.d > gorger.near) return false
  const home = b.mind.denSet ? den(a, m) : undefined
  const robbed = !!home && dist(n.p, home) < gorger.larder.guard && n.d < gorger.larder.most && stored(a, home).length > 0
  const range = n.ride && n.p.speed > 4 ? 80 : n.p.speed > 5 ? gorger.running : gorger.sense
  const aware = robbed || m.alert > 0 || (n.d < range && (n.seen || n.d < gorger.near)) || b.phase >= enraged
  if (!aware || (n.d > 95 && !m.alert)) {
    if (b.phase === hunting) b.phase = calm
    return false
  }
  if (b.phase === calm) {
    b.phase = hunting
    b.mind.cool = 0.6
    b.mind.chargeIn = 3 + roll(b) * 3
    b.mind.throwIn = 5 + roll(b) * 5
    b.mind.vomitIn = 6 + roll(b) * 6
    if (robbed) {
      // It was not asleep. It was waiting to see what you would take.
      start(b, 'rage')
      a.cue('gorger-rage', { ...ahead(m, 0.2, 0.7), id: m.id })
    } else {
      start(b, 'alert', n.p.id)
      a.cue('gorger-alert', { ...ahead(m, 0.2, 0.7), id: m.id })
    }
    a.sighted(m)
  }
  return true
}

/** With nobody to hunt: eat, carry the dead home, stand about. */
function live(a: Arena, m: Zombie, b: Beast, n: Prey | undefined) {
  if (busy(b)) return
  const home = den(a, m)
  // Follow a noise or a lure first.
  if (m.alert > 0 || m.drawn) {
    go(b, 'walk')
    if (travel(a, m, { x: m.tx, z: m.tz }, gorger.walk, 1.5)) start(b, 'listen')
    return
  }
  let body = m.meal ? a.corpses.find((c) => c.id === m.meal) : undefined
  if (m.meal && !body) delete m.meal
  if (!body && a.tick % 30 === 0) {
    const hungry = mass(m) < gorger.maxMass
    let best: number = gorger.reach
    for (const c of a.corpses) {
      if (c.inside || Math.abs(c.y - m.y) > 2) continue
      const kept = dist(c, home) < 3.2
      if (kept && (!hungry || mass(m) >= 4)) continue
      const d = dist(c, m)
      if (d < best) {
        best = d
        body = c
      }
    }
    if (body) {
      m.meal = body.id
      // Fed enough, it takes the next one home.
      b.mind.carry = mass(m) >= 4 && dist(body, home) < gorger.larder.most && stored(a, home).length < 5 && roll(b) < 0.6 ? 1 : 0
    }
  }
  if (body && b.mind.carry === 2) {
    go(b, 'drag', body.id)
    const there = travel(a, m, home, gorger.carry, 1.2, 1.6)
    const hand = ahead(m, -0.28, 0, 0.12)
    body.x = hand.x
    body.z = hand.z
    body.y = a.ground(hand.x, hand.z, m.y)
    if (a.tick % 50 === 0) a.cue('gorger-drag', { x: body.x, y: body.y, z: body.z, id: m.id })
    if (there || b.t > 60) {
      delete m.meal
      b.mind.carry = 0
      a.loot('larder-' + m.id, roll(b) < 0.5 ? 'Shotgun' : 'Rifle', home)
      start(b, 'pat')
    }
    return
  }
  if (body) {
    const reach = 0.85 + wide(m) * 0.5
    if (dist(m, body) > reach) {
      go(b, 'walk')
      travel(a, m, body, 1.25, reach * 0.95)
      return
    }
    m.speed = 0
    turn(m, toward(m, body), 2, a.dt)
    if (b.mind.carry === 1) {
      b.mind.carry = 2
      return
    }
    go(b, 'feed', body.id)
    const bite = Math.min(body.flesh ?? 1, gorger.eat * a.dt)
    body.flesh = (body.flesh ?? 1) - bite
    grow(m, bite)
    if (!m.attack && roll(b) < a.dt * 0.7) {
      m.attack = 1.26
      a.cue('gorger-eat', { x: body.x, y: body.y + 0.4, z: body.z, id: m.id })
    }
    if ((body.flesh ?? 0) <= 0) {
      delete m.meal
      start(b, 'gulp')
      a.cue('gorger-gulp', { ...ahead(m, 0.25, 0.6), id: m.id })
    }
    return
  }
  // Nothing to do: it goes home, listens, and pats what is inside it.
  if (dist(m, home) > 6) {
    go(b, 'walk')
    travel(a, m, home, 0.9, 4)
    return
  }
  m.speed = 0
  go(b, 'idle')
  if (!(b.mind.fidget > 0)) {
    b.mind.fidget = 6 + roll(b) * 9
    start(b, roll(b) < 0.5 ? 'listen' : 'pat')
    if (!n || n.d < 90) a.cue('gorger-idle', { ...ahead(m, 0.2, 0.7), id: m.id })
  }
}
/** Anything hovering low enough to reach is a fly to it. */
function swat(a: Arena, m: Zombie, b: Beast) {
  if (b.mind.cool > 0 || a.tick % 6) return false
  const h = tall(m)
  const v = a.vehicles.find((v) => v.hp > 0 && aloft(v) && dist(v, m) < h * 0.55 + 2 && v.y < m.y + h + 1.2 && v.y > m.y - 1)
  if (!v) return false
  b.mind.cool = 1.4
  wind(a, m, b, 'swat', v.id)
  return true
}
function grow(m: Zombie, by: number) {
  if (mass(m) >= gorger.maxMass) return
  m.mass = mass(m) + by
  m.hp += gorger.perBody * by
  if (m.beast) m.beast.mind.most = (m.beast.mind.most ?? m.hp) + gorger.perBody * by
}

function retch(a: Arena, m: Zombie, b: Beast, p: Player, quick: number) {
  b.mind.vomitIn = (15 + roll(b) * 7) * (1 - 0.35 * keen(m))
  b.mind.cool = 1.4 * quick
  start(b, 'vomit', p.id, { x: p.x, y: p.y, z: p.z })
  a.cue('gorger-retch', { ...ahead(m, 0.3, 0.7), id: m.id })
}

/** Knows where you are. Chooses what to do about it. */
function hunt(a: Arena, m: Zombie, b: Beast, n: Prey, players: Player[]) {
  const p = n.p,
    h = tall(m)
  if (busy(b)) return
  delete m.meal
  b.mind.carry = 0
  m.tx = p.x
  m.tz = p.z
  if (a.tick % 220 === 0) {
    a.cue('gorger-growl', { ...ahead(m, 0.2, 0.7), id: m.id })
    a.sighted(m)
  }
  // Everything breaks at once when the bag goes, or half its life has.
  if (b.phase < enraged && (b.wounds[regions.crop] >= 0.6 || m.hp < full(m) * 0.45)) {
    b.phase = enraged
    b.mind.devourIn = 0
    start(b, 'rage')
    a.cue('gorger-rage', { ...ahead(m, 0.2, 0.7), id: m.id })
    return
  }
  // Hurt, it takes whatever is nearest to its mouth. This is the opening.
  if (m.hp < full(m) * (0.5 + 0.2 * keen(m)) && !(b.mind.devourIn > 0)) {
    const o = a.awake
      .filter((o) => o !== m && o.hp > 0 && !o.inside && !o.roof && o.kind !== 'gorger' && o.kind !== 'brood' && o.kind !== 'spire' && o.kind !== 'drowned' && Math.abs(o.y - m.y) < 1.5 && dist(o, m) < 14 + 6 * keen(m))
      .sort((u, v) => dist(u, m) - dist(v, m))[0]
    if (o) {
      b.phase = starving
      if (dist(o, m) < h * 0.5 + 0.7) {
        start(b, 'devour', o.id)
        b.mind.taken = 0
        a.cue('gorger-seize', { ...ahead(m, 0.3, 0.6), id: m.id })
      } else {
        go(b, 'lope')
        travel(a, m, o, gorger.lope, 0.5, 4)
      }
      return
    }
    b.mind.devourIn = 2
    if (b.phase === starving) b.phase = enraged
  }
  const arms = 2 - (b.gone & torn.armR ? 1 : 0) - (b.gone & torn.armL ? 1 : 0)
  const legs = b.wounds[regions.legR] < 1 && b.wounds[regions.legL] < 1
  // A blow lands most of a second after it starts, so it turns to where you will be.
  const aim = n.ride || n.d > 9 ? toward(m, p) : bearing(m, b, p, 0.75),
    off = Math.abs(wrap(aim - m.yaw)),
    level = Math.abs(p.y - m.y) < h * 0.8
  const reach = wide(m) + 0.7 + h * 0.34
  const quick = haste(m, b)
  const ready = !(b.mind.cool > 0)
  const flyer = !!n.ride && aloft(n.ride)
  if (n.ride && !flyer && ready && level && a.gap(n.ride, m.x, m.z) < wide(m) + 0.9 + h * 0.15) {
    // The roof first, then whoever is under it.
    b.mind.cool = 1.2 * quick
    wind(a, m, b, 'tear', n.ride.id)
    return
  } else if (!n.ride && ready && level && !p.roof && n.d < reach + 0.5 + 0.7 * keen(m) && off < (mass(m) >= gorger.huge ? 1.8 : 1)) {
    b.mind.cool = (0.35 + roll(b) * 0.5) * quick
    b.mind.landed = 0
    const r = roll(b)
    if (!(b.mind.vomitIn > 0) && mass(m) >= 2 && (mass(m) >= gorger.huge || p.speed < 3) && n.d > wide(m) + 0.8 && r > 0.6) {
      retch(a, m, b, p, quick)
      return
    }
    if (!(b.mind.grabIn > 0) && arms && r < 0.34 && !p.held && off < 0.5) {
      b.mind.grabIn = 9 - 3 * keen(m)
      wind(a, m, b, 'grab', p.id)
    } else if (r < 0.66 && arms) wind(a, m, b, 'sweep', p.id)
    else wind(a, m, b, 'slam', p.id, ahead(m, 0.42, 0))
    return
  }
  // From a distance: a body in the air, a mouthful of bile, or all of it at once.
  if (ready && n.seen && off < 0.5) {
    if (!(b.mind.vomitIn > 0) && !flyer && level && n.d > reach * 0.8 && n.d < h * 1.5 + 5 && mass(m) >= 2) {
      retch(a, m, b, p, quick)
      return
    }
    if (!(b.mind.chargeIn > 0) && legs && !p.roof && level && n.d > (p.speed > 5 ? 5 : 7.5) && n.d < 34 && !flyer) {
      b.mind.chargeIn = (7 + roll(b) * 5) * Math.min(1, quick)
      start(b, 'charge-tell', p.id)
      a.cue('gorger-roar', { ...ahead(m, 0.2, 0.7), id: m.id })
      a.sighted(m)
      return
    }
    if (!(b.mind.throwIn > 0) && arms && n.d > 8 && n.d < 46 && (mass(m) >= 1 || a.corpses.some((c) => dist(c, m) < 4))) {
      b.mind.throwIn = (7 + roll(b) * 5) * Math.min(1, quick)
      b.mind.cool = 0.8
      const c = a.corpses.filter((c) => !c.inside && dist(c, m) < 3.5 + wide(m)).sort((u, v) => dist(u, m) - dist(v, m))[0]
      wind(a, m, b, 'throw', p.id)
      // One off the ground if there is one; otherwise it pulls one out of itself.
      b.mind.look = c?.look ?? Math.floor(roll(b) * 24)
      if (c) a.consume(c)
      else m.mass = Math.max(0, mass(m) - 1)
      return
    }
  }
  // Badly hurt, it goes home once, to what it has put by.
  if (b.phase >= enraged && !b.mind.ran && m.hp < full(m) * 0.32 && b.mind.denSet && dist(m, den(a, m)) > 10 && dist(m, den(a, m)) < 60 && stored(a, den(a, m)).length) {
    b.mind.ran = 1
    b.mind.running = 9
  }
  if (b.mind.running > 0) {
    b.mind.running -= a.dt
    go(b, 'flee')
    if (travel(a, m, den(a, m), gorger.lope * 1.15, 1.6, 3.4)) {
      b.mind.running = 0
      const c = stored(a, den(a, m))[0]
      if (c) {
        m.hp = Math.min(full(m), m.hp + 170)
        a.consume(c)
        start(b, 'gulp')
        a.cue('gorger-gulp', { ...ahead(m, 0.2, 0.6), id: m.id })
      }
    }
    return
  }
  // It closes only when it is not being watched, until you hurt it or run.
  const sneaking = b.phase === hunting && m.hp > full(m) * 0.92 && n.d > 8 && p.speed < 5 && !n.ride && !((b.mind.stared ?? 0) > patience)
  if (sneaking) {
    go(b, 'stalk', p.id)
    if (watched(m, players)) {
      m.speed = 0
      b.mind.stared = (b.mind.stared ?? 0) + a.dt
      turn(m, aim, 0.5, a.dt)
      // Its patience runs out.
      if (b.mind.stared > 3.5) b.mind.chargeIn = Math.min(b.mind.chargeIn, 0)
    } else {
      // Round behind you, while you are looking at something else.
      const back = Math.min(5, n.d * 0.4)
      travel(a, m, { x: p.x - Math.sin(p.yaw) * back, z: p.z + Math.cos(p.yaw) * back }, gorger.stalk * 1.9, 0.8)
    }
    return
  }
  const far = n.d > 13 || b.phase >= enraged
  go(b, far && legs ? 'lope' : 'walk', p.id)
  const circled = Math.abs(b.mind.spin ?? 0) > 1.1 && n.d < reach * 2
  if ((n.d < reach * 0.65 || circled) && !n.ride) {
    // Someone running rings round it: it stops following, and turns to where
    // they will come round to.
    m.speed = 0
    turn(m, aim, circled ? (mass(m) < gorger.grown ? 2.7 : 4 - 0.09 * mass(m)) : 2.4 / heft(m), a.dt)
    if (circled && n.d > reach * 0.8 && !a.mired(m)) {
      const step = gorger.walk * (1 + 0.5 * keen(m)) * a.temper * a.dt
      const x = m.x,
        z = m.z,
        y = m.y
      a.stride(m, ((p.x - m.x) / n.d) * step, ((p.z - m.z) / n.d) * step, Math.min(1.3, wide(m) * 0.8))
      if (a.fenced(m, x, z)) Object.assign(m, { x, y, z })
      m.speed = gorger.walk
    }
  } else {
    // It cuts the corner rather than follow round behind.
    const pace = far && legs ? gorger.lope * (1 + 0.25 * keen(m)) : gorger.walk * (1 + 0.5 * keen(m))
    travel(a, m, n.ride ? p : led(b, p, Math.min(1.1, n.d / 7)), pace, 0.6, 3.4)
  }
}

/** In the middle of a move. True while it still has the body. */
function act(a: Arena, m: Zombie, b: Beast, move: Move, n: Prey | undefined, players: Player[]): boolean {
  const h = tall(m),
    dt = a.dt,
    big = mass(m)
  const done = b.t >= move.time
  const aimed = a.find(b.aim)
  const face = (rate: number) => {
    const o = aimed.player ?? aimed.vehicle ?? aimed.zombie
    if (o) turn(m, toward(m, o), rate, dt)
  }
  /** Turns toward where they will be when the blow lands. */
  const lead = (rate: number, lands: number) => {
    // The starved one is slower to it: it is the first a player meets.
    if (aimed.player) turn(m, bearing(m, b, aimed.player, lands - b.t), rate * (big < gorger.grown ? 0.62 : 1), dt)
    else face(rate)
  }
  /** A long stride into the blow, while the arm is still coming back. */
  const lunge = (from: number, to: number) => {
    const p = aimed.player
    if (!p || b.t < from || b.t > to || dist(p, m) < wide(m) + 0.5 + h * 0.2 || a.mired(m)) return
    const v = gorger.lunge * (mass(m) < gorger.grown ? 0.35 : 1 + 0.5 * keen(m))
    const x = m.x,
      z = m.z,
      y = m.y
    const d = dist(p, m),
      dx = ((p.x - m.x) / d) * v * dt,
      dz = ((p.z - m.z) / d) * v * dt
    if (m.roof) a.walk(m, dx, dz)
    else a.stride(m, dx, dz, Math.min(1.3, wide(m) * 0.8))
    if (a.fenced(m, x, z)) Object.assign(m, { x, y, z })
  }
  /** Breaks what stands on the street, not what is under the deck it is on. */
  const smash = (at: { x: number; z: number }, r: number, amount: number) => {
    if (!m.roof) a.smash(at.x, at.z, r, amount)
  }
  /** What its arm makes of the air, whether or not it meets anybody. */
  const rush = (side: number) => a.cue('gorger-rush', { ...ahead(m, 0.35, 0.4, side), id: m.id })
  /** It gathers itself faster the more it has in it. */
  const over = b.t >= move.time - (mass(m) < gorger.grown ? 0 : 0.25 + 0.35 * keen(m))
  const gallop = gorger.charge * Math.max(gorger.rush, heft(m))
  const near = (r: number, arc: number, each: (p: Player, d: number, i: number) => void) =>
    players.forEach((p, i) => {
      if (p.hp <= 0 || p.inside || p.vehicle || p.seat || p.held || Math.abs(p.y - m.y) > (m.roof || a.decks(p.roof) ? Math.min(storey, h * 0.7) : h * 0.7)) return
      const d = dist(p, m)
      if (d < r && (d < 0.7 || Math.abs(wrap(toward(m, p) - m.yaw)) < arc)) each(p, d, i)
    })
  // One blow a player from each swing.
  const once = (i: number, then: () => void) => {
    const bit = 1 << (i % 30)
    if ((b.mind.landed ?? 0) & bit) return
    b.mind.landed = (b.mind.landed ?? 0) | bit
    then()
  }
  const shove = (p: Player, v: number, up = 0) => {
    const d = dist(p, m) || 1
    a.fling(p, ((p.x - m.x) / d) * v, ((p.z - m.z) / d) * v, up)
  }
  m.speed = 0
  switch (move.name) {
    case 'charge-tell':
      if (aimed.player) turn(m, toward(m, meet(m, b, aimed.player, gallop * 0.85)), 3.2, dt)
      if (done) {
        const p = aimed.player
        b.mind.landed = 0
        b.mind.lane = p ? toward(m, meet(m, b, p, gallop * 0.85)) : m.yaw
        m.yaw = b.mind.lane
        const lead = Math.min(40, (p ? dist(m, p) : 14) + 9)
        start(b, 'charge', b.aim, { x: m.x + Math.sin(m.yaw) * lead, y: m.y, z: m.z - Math.cos(m.yaw) * lead })
        a.cue('gorger-charge', { ...ahead(m, 0.2, 0.7), id: m.id })
      }
      return true
    case 'charge': {
      const v = gallop * Math.min(1, 0.35 + b.t * 1.6) * (a.mired(m) ? 0.4 : 1)
      const p = aimed.player
      // It leans at first, and swings in as it nears. The last stride is
      // committed: a change of direction then leaves it going the wrong way.
      if (p) {
        const d = dist(m, p),
          to = toward(m, meet(m, b, p, v))
        if (d > 2.4 + wide(m) && Math.abs(wrap(to - m.yaw)) < 1.3) turn(m, to, d < 8 ? 1.3 : 0.6, dt)
      }
      m.speed = v
      const x = m.x,
        z = m.z,
        y = m.y
      const got = a.stride(m, Math.sin(m.yaw) * v * dt, -Math.cos(m.yaw) * v * dt, Math.min(1.3, wide(m) * 0.75))
      if (a.tick % 6 === 0) a.smash(m.x, m.z, wide(m) + 0.4, 60)
      near(wide(m) + 0.85, 1.4, (p, _d, i) =>
        once(i, () => {
          a.hurt(p, gorger.ram[0] + gorger.ram[1] * big, m, 'gorger')
          shove(p, 9, 3.5)
        })
      )
      for (const c of a.vehicles) {
        if (c.hp <= 0 || Math.abs(c.x - m.x) > 7 || Math.abs(c.z - m.z) > 7 || Math.abs(c.y - m.y) > 2.5 || a.gap(c, m.x, m.z) > wide(m) + 0.3) continue
        if (a.tick % 8 === 0) {
          a.wreck(c, 14 + big)
          a.cue('gorger-metal', { x: c.x, y: c.y + 0.8, z: c.z, id: m.id })
          a.alarm(c)
        }
        const d = dist(c, m) || 1
        a.budge(c, ((c.x - m.x) / d) * v * dt * 0.9, ((c.z - m.z) / d) * v * dt * 0.9)
      }
      // The infected in its way are not in its way.
      if (a.tick % 5 === 0) for (const o of a.awake) if (o !== m && o.hp > 0 && !o.inside && o.kind !== 'gorger' && o.kind !== 'brood' && Math.abs(o.y - m.y) < 1 && dist(o, m) < wide(m) + 0.5) a.slay(o)
      const walled = got < 0.35 || a.fenced(m, x, z)
      if (walled) {
        m.x = x
        m.z = z
        m.y = y
        m.speed = 0
        b.mind.cool = 0.4
        start(b, 'crash')
        a.cue('gorger-crash', { ...ahead(m, 0.3, 0.4), id: m.id })
        a.smash(m.x, m.z, wide(m) + 1, 120)
      } else if (done || (b.to && (m.x - b.to.x) * Math.sin(m.yaw) - (m.z - b.to.z) * Math.cos(m.yaw) > 0)) {
        b.mind.cool = 0.3
        start(b, 'skid')
        a.cue('gorger-skid', { x: m.x, y: m.y, z: m.z, id: m.id })
      }
      return true
    }
    case 'skid': {
      const v = gorger.charge * 0.6 * Math.max(0, 1 - b.t / 0.7)
      a.stride(m, Math.sin(m.yaw) * v * dt, -Math.cos(m.yaw) * v * dt, Math.min(1.3, wide(m) * 0.75))
      m.speed = v
      // Missed, it is already turning.
      if (b.t > 0.35) lead(2.2, b.t + 0.6)
      return b.t < 0.6
    }
    case 'sweep':
      if (b.t < 0.62) lead(3.2, 0.84)
      lunge(0.15, 0.8)
      if (passes(b, 0.68, dt)) rush(0.25)
      if (landing(b, move))
        near(wide(m) + 0.8 + h * 0.4, 1.25, (p, _d, i) =>
          once(i, () => {
            a.hurt(p, gorger.sweep[0] + gorger.sweep[1] * big, m, 'gorger')
            shove(p, 7, 2)
          })
        )
      if (passes(b, 0.8, dt)) smash(ahead(m, 0.35, 0), h * 0.25, 50)
      // The hand that went past you comes back open.
      if (over && !(b.mind.grabIn > 1.5) && big >= 2) {
        const p = aimed.player
        if (p && p.hp > 0 && !p.held && !p.vehicle && !p.seat && !p.inside && !p.roof && !(b.gone & torn.armR) && dist(p, m) < wide(m) + 1.6 + h * 0.34 && roll(b) < 0.35 + 0.3 * keen(m)) {
          b.mind.grabIn = 9 - 3 * keen(m)
          wind(a, m, b, 'grab', p.id)
          return true
        }
      }
      return !over
    case 'slam': {
      if (b.t < 0.8) lead(2.6, 1.02)
      lunge(0.2, 0.95)
      if (passes(b, 1.02, dt)) {
        const at = ahead(m, 0.36, 0)
        at.y = m.y
        const r = 2.1 + h * 0.42
        a.cue('gorger-slam', { ...at, id: m.id })
        smash(at, r * 0.8, 90)
        for (const p of players) {
          if (p.hp <= 0 || p.inside || p.vehicle || p.seat || p.held || Math.abs(p.y - m.y) > 1.1) continue
          const d = dist(p, at)
          if (d > r) continue
          // Hardest under the hands. A jump clears the ring.
          const fall = Math.max(0.3, 1 - (d / r) * 0.75)
          a.hurt(p, (gorger.slam[0] + gorger.slam[1] * big) * fall, m, 'gorger')
          shove(p, 6 * fall, 3)
        }
        for (const v of a.vehicles) if (v.hp > 0 && dist(v, at) < r + 6 && Math.abs(v.y - m.y) < 2.5) {
          a.alarm(v)
          if (a.gap(v, at.x, at.z) < 1) a.wreck(v, 18 + big)
        }
      }
      return !over
    }
    case 'grab':
      if (b.t < 0.58) lead(3.2, 0.72)
      lunge(0.2, 0.7)
      if (passes(b, 0.56, dt)) rush(0.1)
      if (landing(b, move)) {
        const p = aimed.player
        if (p && p.hp > 0 && !p.vehicle && !p.seat && !p.inside && !p.held && Math.abs(p.y - m.y) < 1.6 && dist(p, m) < wide(m) + 0.95 + h * 0.32 && Math.abs(wrap(toward(m, p) - m.yaw)) < 0.65) {
          start(b, 'shake', p.id)
          b.mind.crushed = 0
          a.hurt(p, gorger.toss, m, 'gorger')
          a.cue('gorger-grab', { x: p.x, y: p.y + 1, z: p.z, id: m.id })
          a.hold(p, m, held(m, 0))
        }
      }
      return !done
    case 'shake': {
      const p = aimed.player
      if (!p || p.hp <= 0 || !p.held) {
        start(b, 'stagger')
        return true
      }
      a.hold(p, m, held(m, b.t))
      // Torn free, or the bag hurt badly enough that it lets go.
      if (p.held.grip >= 1 || (b.mind.crushed ?? 0) > 70 + big * 6) {
        a.release(p)
        shove(p, 3.5)
        start(b, 'torn-loose')
        b.mind.cool = 0.6
        a.cue('gorger-pain', { ...ahead(m, 0.2, 0.7), id: m.id })
        return true
      }
      if (passes(b, 0.8, dt) || passes(b, 1.5, dt) || passes(b, 2.2, dt) || passes(b, 2.9, dt)) {
        // It hurts; it is never the thing that kills.
        const d = gorger.shake[0] + gorger.shake[1] * big
        a.hurt(p, Math.min(d, Math.max(0, p.hp - 4)), m, 'gorger')
        a.cue('gorger-shake', { x: p.x, y: p.y + 1, z: p.z, id: m.id })
      }
      if (b.t >= move.time - 0.1) {
        a.release(p)
        a.fling(p, Math.sin(m.yaw) * 9, -Math.cos(m.yaw) * 9, 3)
        a.hurt(p, Math.min(gorger.toss, Math.max(0, p.hp - 4)), m, 'gorger')
        start(b, 'toss')
        b.mind.cool = 1.6
      }
      return true
    }
    case 'throw':
      face(2.6)
      if (passes(b, 1.35, dt)) {
        const p = aimed.player,
          from = ahead(m, 0.3, 0.85, 0.15)
        if (p) {
          const to = led(b, p, Math.min(1.6, dist(from, p) / 17))
          to.y += 0.8
          a.hurl({ by: m.id, what: 'body', look: b.mind.look ?? 0, ...from, ...arc(from, to, 17), hit: 22 })
        }
        a.cue('gorger-throw', { ...from, id: m.id })
      }
      return !done
    case 'vomit':
      // Across the way you are running, to be in front of you.
      if (b.t < 1.3) lead(2, 2)
      if (passes(b, 1.4, dt)) a.cue('gorger-vomit', { ...ahead(m, 0.35, 0.6), id: m.id })
      if (landing(b, move)) {
        near(h * 1.2 + 4, 0.36, (p, _d, i) => once(i, () => a.hurt(p, gorger.bile, m, 'gorger')))
        for (const [k, t] of [1.55, 1.95, 2.35].entries())
          if (passes(b, t, dt)) {
            const at = ahead(m, 0, 0)
            const f = wide(m) + 1.6 + k * (1.3 + h * 0.3)
            const spot = { x: at.x + Math.sin(m.yaw) * f, y: m.y, z: at.z - Math.cos(m.yaw) * f }
            if (a.blocked(spot.x, spot.z, 0.5)) continue
            spot.y = a.ground(spot.x, spot.z, m.y)
            a.slick(spot, 1.5 + k * 0.45, 14, 'bile')
            // Not all of what it ate had finished.
            const kin = a.awake.filter((o) => o.mother === m.id && o.hp > 0).length
            if (kin < 4 && mass(m) >= 2) {
              const o = a.spawn(spot, '', 'crawler', m)
              if (n) a.rouse(o, n.p, 14)
              m.mass = mass(m) - 0.7
            }
            if (k === 1 && !b.mind.gave) {
              b.mind.gave = 1
              a.loot('retch-' + m.id, 'Shotgun', spot)
            }
          }
      }
      return !done
    case 'devour': {
      const o = aimed.zombie
      if (!o || (o.hp <= 0 && b.t < 2.4)) {
        if (b.t < 2.4) {
          b.mind.devourIn = 3
          return false
        }
      }
      if (o && o.hp > 0 && b.t < 2.5) {
        // Held up by the scruff, on the way to its mouth.
        const k = Math.min(1, Math.max(0, (b.t - 0.4) / 1.4))
        const at = ahead(m, 0.42 - 0.12 * k, 0.05 + 0.5 * k)
        o.x = at.x
        o.y = at.y
        o.z = at.z
        o.speed = 0
        o.climb = 0.4
      }
      // Enough into the open bag and it comes back up.
      if ((b.mind.taken ?? 0) > 60 + big * 9) {
        if (o && o.hp > 0) {
          o.y = a.ground(o.x, o.z, m.y)
          o.climb = 1
        }
        b.mind.devourIn = 11
        b.phase = enraged
        start(b, 'choke')
        a.cue('gorger-choke', { ...ahead(m, 0.3, 0.7), id: m.id })
        return true
      }
      if (passes(b, 2.5, dt) && o) {
        a.slay(o)
        a.consume(o)
        grow(m, 0.6)
        m.hp = Math.min(full(m), m.hp + 0.16 * full(m))
        b.wounds[regions.crop] = Math.max(0, b.wounds[regions.crop] - 0.12)
        a.cue('gorger-gulp', { ...ahead(m, 0.25, 0.65), id: m.id })
      }
      if (done) {
        b.mind.devourIn = (9 + roll(b) * 5) * (1 - 0.45 * keen(m))
        b.phase = enraged
      }
      return !done
    }
    case 'tear': {
      const v = aimed.vehicle
      face(2.4)
      if (v && (passes(b, 1.1, dt) || passes(b, 1.7, dt)) && a.gap(v, m.x, m.z) < wide(m) + 1.6 + h * 0.15) {
        const p = a.find(v.driver).player
        a.wreck(v, 24 + big * 1.5, p)
        a.cue('gorger-metal', { x: v.x, y: v.y + 1, z: v.z, id: m.id })
        if (passes(b, 1.7, dt) && !m.roof) {
          // Off it comes, over its shoulder.
          const from = ahead(m, 0.1, 0.8)
          a.hurl({ by: m.id, what: 'door', ...from, vx: -Math.sin(m.yaw) * 4, vy: 5, vz: Math.cos(m.yaw) * 4, hit: 20 })
        }
      }
      return !done
    }
    case 'swat': {
      const v = aimed.vehicle
      face(3.4)
      if (passes(b, 0.45, dt)) rush(0.2)
      if (v && passes(b, 0.55, dt) && dist(v, m) < h * 0.6 + 2.8 && v.y < m.y + h + 1.6) {
        a.wreck(v, 34 + big * 1.5, a.find(v.driver).player)
        a.cue('gorger-metal', { x: v.x, y: v.y, z: v.z, id: m.id })
      }
      return !done
    }
    case 'choke':
      return b.t < gorger.choke
    case 'crash':
    case 'stagger':
    case 'torn-loose':
      return !done
    default:
      if (move.name === 'alert' || move.name === 'rage' || move.name === 'toss') face(2)
      return !done && !(n && (move.name === 'listen' || move.name === 'pat') && b.phase === calm && n.d < gorger.near)
  }
}

/** Where a held player hangs: up in its fist, swung about in front of its face. */
export function held(m: Zombie, t: number): Pos {
  const k = Math.min(1, t / 0.5),
    s = Math.max(0, Math.min(1, (t - 0.6) / 0.3)) * Math.max(0, Math.min(1, (3.5 - t) / 0.3))
  const side = Math.sin(t * 8.98) * 0.11 * s
  const at = ahead(m, 0.44 - 0.03 * k + 0.05 * s * Math.cos(t * 8.98), 0, side)
  at.y = m.y + Math.max(0, (0.30 * k + 0.05 * s * Math.sin(t * 17.9)) * tall(m))
  return at
}

function part(m: Zombie, at: Pos): string {
  const h = tall(m),
    dx = at.x - m.x,
    dz = at.z - m.z,
    f = (dx * Math.sin(m.yaw) - dz * Math.cos(m.yaw)) / h,
    r = (dx * Math.cos(m.yaw) + dz * Math.sin(m.yaw)) / h,
    y = (at.y - m.y) / h
  const n = mass(m)
  // Chin, hem of the bag, and how far out the arms begin.
  const [chin, hem, crown, arms] = n < gorger.grown ? [0.83, 0.5, 1.1, 0.13] : n < gorger.huge ? [0.69, 0.32, 0.8, 0.23] : [0.6, 0.18, 0.72, 0.27]
  if (f > 0.02 && y > chin && y < crown && Math.abs(r) < 0.11) return 'head'
  if (f > 0.02 && y >= hem && y <= chin && Math.abs(r) < 0.15) return 'crop'
  if (y < 0.72 && y > 0.14 && Math.abs(r) > arms) return r > 0 ? 'armR' : 'armL'
  if (y < 0.34) return r > 0 ? 'legR' : 'legL'
  return f < 0 ? 'back' : 'chest'
}

function struck(a: Arena, m: Zombie, blow: Blow): number {
  const b = m.beast ?? { wounds: [], mind: {} as Beast['mind'], gone: 0, move: 0, phase: 0 }
  const name = gorgerMoves[b.move].name
  const blast = blow.part === 'blast'
  const region: Region = blow.part in regions ? (blow.part as Region) : blow.part === 'leg' ? 'legR' : blow.part === 'head' ? 'head' : 'chest'
  let share: number = blast ? 0.85 : gorger.takes[region]
  const open = b.wounds[regions.crop] ?? 0
  if (region === 'crop') {
    share = (share + gorger.open * open) * (1 - gorger.hide * Math.min(1, mass(m) / 9))
    // Mid-swallow, retching or reeling, there is nothing between you and it.
    if (name === 'devour' || name === 'choke' || name === 'vomit' || name === 'crash') share *= 1.3
  }
  const damage = blow.damage * share
  if (!m.beast) return damage
  const wear = (r: Region, d: number) => {
    const i = regions[r]
    b.wounds[i] = Math.min(1, b.wounds[i] + d / (gorger.bears[r] * full(m)))
  }
  if (blast) for (const r of ['crop', 'chest', 'back', 'legR', 'legL'] as const) wear(r, damage * 0.35)
  else wear(region, damage)
  if (region === 'crop' || blast) {
    b.mind.taken = (b.mind.taken ?? 0) + damage
    b.mind.crushed = (b.mind.crushed ?? 0) + damage
  }
  for (const s of ['armR', 'armL'] as const)
    if (b.wounds[regions[s]] >= 1 && !(b.gone & torn[s])) {
      b.gone |= torn[s]
      a.cue('gorger-limb', { ...ahead(m, 0.1, 0.35, s === 'armR' ? 0.25 : -0.25), id: m.id })
      stagger(a, m, true)
    }
  if (b.wounds[regions.crop] >= 1 && !(b.gone & torn.crop)) {
    b.gone |= torn.crop
    a.cue('gorger-open', { ...ahead(m, 0.25, 0.5), id: m.id })
    stagger(a, m, true)
  }
  // Enough at once rocks it: harder the bigger it is.
  b.mind.rocked = (b.mind.rockedAt ?? -99) > a.tick - 60 ? (b.mind.rocked ?? 0) + damage : damage
  b.mind.rockedAt = a.tick
  if (b.mind.rocked > (blast ? 0.14 : 0.24) * full(m)) {
    b.mind.rocked = 0
    stagger(a, m, false)
  }
  if (blow.by) {
    m.alert = Math.max(m.alert, 18)
    m.tx = blow.by.x
    m.tz = blow.by.z
  }
  return damage
}
function stagger(a: Arena, m: Zombie, always: boolean) {
  const b = m.beast!,
    name = gorgerMove(b)
  if (name === 'choke' || name === 'crash' || (!always && (name === 'stagger' || name === 'charge' || name === 'rage' || (b.mind.steady ?? 0) > a.tick))) return
  b.mind.steady = a.tick + 60 * 5
  const p = name === 'shake' ? a.find(b.aim).player : undefined
  if (p) a.release(p)
  begin(b, gorgerMoves, 'stagger')
  a.cue('gorger-pain', { ...ahead(m, 0.2, 0.7), id: m.id })
}

function died(a: Arena, m: Zombie, blow: Blow) {
  const b = m.beast!
  const p = gorgerMove(b) === 'shake' ? a.find(b.aim).player : undefined
  if (p) a.release(p)
  // The bag bursts, a leg goes, or it just sits down and stops.
  const legs = Math.max(b.wounds[regions.legR], b.wounds[regions.legL])
  const how = blow.part === 'crop' || blow.part === 'blast' || b.gone & torn.crop ? 'death-burst' : legs > 0.5 || blow.part.startsWith('leg') || m.speed > 3 ? 'death-topple' : 'death-slump'
  if (how === 'death-burst') {
    b.gone |= torn.crop
    a.slick(ahead(m, 0.35, 0), 1.6 + mass(m) * 0.06, 20, 'bile')
  }
  begin(b, gorgerMoves, how)
  a.cue(how === 'death-burst' ? 'gorger-burst' : 'gorger-fall', { ...ahead(m, 0.25, 0.4), id: m.id })
  a.loot('gorger-' + m.id, mass(m) > gorger.huge ? 'Scoped rifle' : 'Rifle', { x: m.x, y: m.y, z: m.z })
}

/**
 * It is as solid as it looks: nobody stands inside it. A charge throws whoever
 * it meets to the side they are nearer to, and goes on past them.
 */
function solid(a: Arena, m: Zombie, players: Player[]) {
  if (m.hp <= 0 || m.inside) return
  // The belly hangs out past the feet, and further the taller it is.
  const body = wide(m) + 0.15 * tall(m),
    charging = gorgerMoves[m.beast!.move].name === 'charge'
  for (const p of players) {
    if (p.hp <= 0 || p.inside || p.vehicle || p.seat || p.held || p.roof !== m.roof || p.y - m.y > tall(m) * 0.7 || m.y - p.y > 1.7) continue
    const x = p.x - m.x,
      z = p.z - m.z,
      d = Math.hypot(x, z)
    if (d >= body) continue
    const u = Math.sin(m.yaw),
      v = -Math.cos(m.yaw)
    if (!charging) {
      const k = (body - d) / (d || 1)
      a.nudge(p, d ? x * k : u * body, d ? z * k : v * body)
      continue
    }
    // To its right or its left, as far as its flank from there.
    const right = x * -v + z * u,
      along = x * u + z * v
    const flank = Math.sqrt(Math.max(0, body * body - along * along))
    const step = Math.min(flank - Math.abs(right), gorger.aside * a.dt) * (right < 0 ? -1 : 1)
    a.nudge(p, -v * step, u * step)
  }
}

export const gorgerMind: Mind = {
  moves: gorgerMoves,
  think(a, m, players) {
    const busy = think(a, m, players)
    solid(a, m, players)
    return busy
  },
  struck, died, part, hull: (m) => ({ height: tall(m), girth: wide(m) }) }

addCues({
  'gorger-idle': { sounds: [['gorger-growl', 0.45, 0.72]] },
  'gorger-growl': { sounds: [['gorger-growl', 0.85, 0.85]] },
  'gorger-alert': { sounds: [['gorger-growl', 1, 0.7], ['gorger-eat', 0.4, 0.6, 0.3]], startle: 60 },
  'gorger-roar': { sounds: [['gorger-roar', 1.2, 0.86]], shake: 0.12, startle: 90 },
  'gorger-rage': { sounds: [['gorger-roar', 1.3, 0.72], ['gorger-roar', 0.6, 1.1, 0.35]], shake: 0.2, startle: 110 },
  'gorger-charge': { sounds: [['gorger-roar', 1.1, 1.05]], shake: 0.1, startle: 80 },
  // Each blow draws back with a noise of its own, since each is got out of a different way.
  'gorger-sweep-back': { sounds: [['gorger-growl', 0.9, 1.15], ['beast-stretch', 0.8, 0.75, 0.08]] },
  'gorger-slam-back': { sounds: [['beast-breath', 0.85, 0.62, 0.02], ['gorger-growl', 1, 0.72, 0.1]] },
  'gorger-grab-back': { sounds: [['beast-gargle', 0.95, 0.62], ['gorger-growl', 0.9, 1.35]] },
  'gorger-throw-back': { sounds: [['gorger-growl', 0.8, 0.95], ['gorger-crunch', 1, 0.7, 0.45]] },
  'gorger-tear-back': { sounds: [['gorger-growl', 1, 0.9], ['beast-stretch', 0.8, 0.6, 0.3]] },
  'gorger-swat-back': { sounds: [['gorger-growl', 0.9, 1.3]] },
  'gorger-rush': { sounds: [['beast-rush', 1.1, 0.42], ['swing', 0.9, 0.55]] },
  'gorger-seize': { sounds: [['gorger-growl', 1, 0.95], ['hit-flesh', 0.7, 0.7, 0.35]] },
  'gorger-grab': { sounds: [['hit-flesh', 0.9, 0.7], ['gorger-growl', 0.9, 1.2, 0.05]], shake: 0.2 },
  'gorger-shake': { sounds: [['hit-flesh', 0.8, 0.8], ['gorger-crunch', 0.5, 1.1]], shake: 0.22 },
  'gorger-slam': { sounds: [['boom', 0.8, 0.8], ['debris', 0.7, 0.8, 0.05], ['body-fall', 1, 0.6]], shake: 0.5, dust: [14, 2.6], startle: 90 },
  'gorger-crash': { sounds: [['crash', 1, 0.8], ['debris', 0.9, 0.8, 0.08], ['gorger-growl', 0.9, 0.8, 0.35]], shake: 0.4, dust: [12, 1.8], startle: 80 },
  'gorger-skid': { sounds: [['debris', 0.5, 1.2]], dust: [8, 1.5] },
  'gorger-metal': { sounds: [['crash', 0.8, 0.95], ['crash-bump', 0.6, 0.85, 0.05]], shake: 0.25 },
  'gorger-throw': { sounds: [['gorger-growl', 0.8, 1.25]] },
  'gorger-retch': { sounds: [['gorger-growl', 1, 0.6], ['gorger-eat', 0.7, 0.55, 0.5]] },
  'gorger-vomit': { sounds: [['gorger-eat', 1.1, 0.5], ['gorger-death', 0.5, 1.3, 0.1]], spray: [26, 0x4a3d1a, 4.5] },
  'gorger-eat': { sounds: [['gorger-eat', 0.9, 1], ['gorger-crunch', 0.6, 1, 0.25]], spray: [5, 0x4a0906, 1.6] },
  'gorger-gulp': { sounds: [['gorger-eat', 1, 0.62], ['gorger-crunch', 0.6, 0.7, 0.4]] },
  'gorger-drag': { sounds: [['body-fall', 0.25, 0.7]], every: 0.6 },
  'gorger-choke': { sounds: [['gorger-eat', 1.1, 0.8], ['gorger-growl', 1, 1.35, 0.3], ['gorger-growl', 0.8, 1.2, 1.4]], spray: [16, 0x4a0906, 3.2] },
  'gorger-pain': { sounds: [['gorger-roar', 0.9, 1.25]] },
  'gorger-limb': { sounds: [['gorger-crunch', 1.1, 0.75], ['hit-flesh', 1, 0.6], ['gorger-roar', 1, 1.2, 0.1]], spray: [26, 0x4a0906, 3.4] },
  'gorger-open': { sounds: [['hit-flesh', 1.1, 0.5], ['gorger-eat', 1, 0.5, 0.1], ['gorger-roar', 1.1, 1.15, 0.2]], spray: [34, 0x4a0906, 3.6] },
  'gorger-burst': { sounds: [['hit-flesh', 1.2, 0.45], ['gorger-death', 1.2, 0.9], ['body-fall', 1, 0.55, 2.1]], spray: [46, 0x4a0906, 5], shake: 0.25 },
  'gorger-fall': { sounds: [['gorger-death', 1.2, 0.8], ['body-fall', 1.1, 0.5, 1.7], ['debris', 0.5, 0.7, 1.75]], startle: 60 },
  'gorger-step': { sounds: [['step', 1, 0.5], ['body-fall', 0.4, 0.55]], shake: 0.14, dust: [3, 0.7], every: 0.12 },
  'gorger-knuckle': { sounds: [['body-fall', 0.3, 0.8]], dust: [2, 0.5], every: 0.12 },
  'hurl-hit': { sounds: [['hit-flesh', 1, 0.7], ['body-fall', 0.8, 0.9]], shake: 0.3, spray: [16, 0x4a0906, 2.6] },
  'hurl-metal': { sounds: [['crash-bump', 1, 0.85], ['body-fall', 0.8, 0.8]], spray: [10, 0x4a0906, 2.2] },
  'hurl-land': { sounds: [['body-fall', 0.9, 0.75]], dust: [5, 0.9], spray: [8, 0x4a0906, 1.8] },
})
