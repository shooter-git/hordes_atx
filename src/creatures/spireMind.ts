import type { Player, Pos, Vehicle, Zombie } from '../sim'
import type { Arena, Mind } from './arena'
import { begin, every, makeBeast, passes, roll, type Beast, type Move } from './beast'
import { addCues } from './cues'
import { spireTiming as at } from './spireTiming'

// The Spire hunts from the city's faces. It keeps a den on one of them and
// hangs there folded until someone comes; then it goes along the walls to
// above them, goes still when it is looked at, and drops. Hurt, it goes back up
// and round the building, and comes again from another side.
//
// On a wall m.y is the lowest part of it, a body's half length under its hold,
// and m.yaw faces into the wall. See docs/spire.md.

export const spireTune = {
  hp: 480,
  /** Metres a second: along a wall watching and going hard, and on the flat. */
  climb: [2.1, 5.4],
  ground: [1.7, 6.3],
  notice: 46,
  /** A pounce: how far it carries, how near is too near, and its pace. */
  leap: { far: 15, near: 4, speed: 15.5, drop: 26, hit: 24 },
  rake: { reach: 2.7, hit: 14 },
  unfold: { reach: 3.5, hit: 18 },
  shove: { reach: 2.6, edge: 2.4, push: 8 },
  /** Hanging from a roof's edge: seconds before their hands give. */
  ledge: 5,
  ride: { hit: 7, seconds: 8 },
  /** Damage inside a second that staggers it, and share of its strength that turns it back. */
  stagger: 120,
  flee: 0.3,
}
const k = spireTune

/** Where it is: on the flat, on a wall, in the air, on a vehicle. */
export const on = { flat: 0, wall: 1, air: 2, ride: 3 } as const
/** What it means to do. Kept in mind.will. */
const will = { den: 0, stalk: 1, hunt: 2, flee: 3, hide: 4 } as const

export const spireMoves: readonly Move[] = [
  { name: 'roost', time: 0 },
  { name: 'idle', time: 0 },
  { name: 'creep', time: 0 },
  { name: 'run', time: 0 },
  { name: 'feel', time: at.feel },
  { name: 'listen', time: at.listen },
  { name: 'alert', time: at.alert },
  { name: 'peer', time: at.peer },
  { name: 'coil', time: at.coil },
  { name: 'leap', time: 0 },
  { name: 'land', time: at.land },
  { name: 'rake', time: at.rake, hit: [0.6, 0.88] },
  { name: 'unfold', time: at.unfold, hit: [0.78, 0.9] },
  { name: 'shove', time: at.shove, hit: [0.66, 0.74] },
  { name: 'ride', time: 0 },
  { name: 'stagger', time: at.stagger },
  { name: 'dieFolding', time: at.dieFolding },
  { name: 'dieUnwinding', time: at.dieUnwinding },
]
const named = (b: Beast) => spireMoves[b.move].name
/** Moves that nothing but their own end, or a hard enough blow, stops. */
const bound = new Set(['alert', 'coil', 'leap', 'land', 'rake', 'unfold', 'shove', 'stagger', 'peer'])

addCues({
  // The harness it can't take off: you hear it before you see it.
  'spire-clink': { sounds: [['beast-gear', 1, 0.92]], every: 2.2 },
  'spire-step': { sounds: [['step', 0.35, 1.5]], every: 0.11 },
  'spire-scrape': { sounds: [['glass', 0.13, 1.9], ['step', 0.4, 0.7]], every: 0.3 },
  'spire-wake': { sounds: [['zombie-growl', 0.7, 0.52], ['beast-crack', 0.6, 0.75, 0.1], ['beast-crack', 0.5, 0.9, 0.4]] },
  // Every joint of it folds, one after another.
  'spire-coil': { sounds: [['beast-crack', 1.2, 0.7], ['beast-stretch', 0.8, 0.9, 0.1], ['glass', 0.22, 1.6, 0.16], ['zombie-growl', 0.8, 0.62, 0.2], ['beast-crack', 1, 0.85, 0.48]] },
  'spire-leap': { sounds: [['zombie-attack', 1, 0.6], ['swing', 0.9, 0.5]] },
  'spire-land': { sounds: [['body-fall', 0.9, 0.7], ['casing', 0.5, 0.6, 0.05], ['debris', 0.35, 1.2]], shake: 0.35, dust: [7, 1.1] },
  // Up on its hind legs with the harness swinging; folded small; or arms drawn back to push.
  'spire-rake-back': { sounds: [['zombie-snarl', 0.9, 0.62], ['beast-gear', 0.8, 0.8, 0.04], ['beast-crack', 0.8, 0.8, 0.22]] },
  'spire-unfold-back': { sounds: [['zombie-growl', 0.9, 0.7], ['beast-crack', 1.4, 0.62], ['beast-stretch', 1.1, 1.05, 0.08], ['beast-crack', 1.4, 0.78, 0.34]] },
  'spire-shove-back': { sounds: [['zombie-heave', 0.9, 0.62], ['beast-gear', 0.7, 0.9, 0.1]] },
  'spire-swing': { sounds: [['beast-rush', 1, 0.75], ['swing', 0.8, 0.62]] },
  'spire-dart': { sounds: [['beast-rush', 1.1, 1], ['beast-crack', 0.9, 1.1], ['zombie-attack', 0.7, 0.7]] },
  'spire-hit': { sounds: [['hit-blade', 1, 0.8], ['hit-flesh', 0.7, 0.8]] },
  'spire-mount': { sounds: [['glass', 0.3, 1.4], ['debris', 0.4, 1.4], ['casing', 0.5, 0.6, 0.1]], dust: [4, 0.6] },
  'spire-metal': { sounds: [['breach', 0.8, 1.3], ['glass', 0.5, 1.1]], shake: 0.4 },
  'spire-hurt': { sounds: [['zombie-growl', 1, 1.35], ['zombie-attack', 0.6, 1.2, 0.05]], every: 0.5 },
  'spire-arm': { sounds: [['hit-flesh', 1, 0.6], ['bolt', 0.7, 0.6], ['glass', 0.6, 1]], spray: [22, 0x5a0908, 4] },
  'spire-death': { sounds: [['zombie-death', 1, 0.62], ['beast-crack', 0.9, 0.6, 0.3], ['beast-crack', 0.8, 0.75, 0.6], ['body-fall', 0.9, 0.8, 0.9]] },
})

const into = (yaw: number) => [Math.sin(yaw), -Math.cos(yaw)] as const
const toward = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.atan2(b.x - a.x, a.z - b.z)
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const flat = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z)
/** Its hold on a wall is this far above m.y, and stands this far off it. */
export const half = 1.15
const off = 0.34

/** The nearest wall face within r of a point at height y: where to hold, and the way into it. */
export function wallNear(a: Arena, x: number, y: number, z: number, r: number, step = 0.5) {
  for (let d = step; d <= r; d += step)
    for (let i = 0; i < 16; i++) {
      const yaw = (i * Math.PI) / 8 + (d * 0.7) % 0.39,
        [u, v] = into(yaw)
      if (!a.solid(x + u * d, y, z + v * d)) continue
      return square(a, x + u * d, y, z + v * d, yaw)
    }
}
// The face just met, squared up to: which way it looks, from where round about is solid.
function square(a: Arena, x: number, y: number, z: number, yaw: number) {
  let nx = 0,
    nz = 0
  for (let i = 0; i < 12; i++) {
    const [u, v] = into((i * Math.PI) / 6)
    if (!a.solid(x + u * 0.55, y, z + v * 0.55)) {
      nx += u
      nz += v
    }
  }
  if (Math.hypot(nx, nz) > 0.5) yaw = Math.atan2(-nx, nz)
  const [u, v] = into(yaw)
  let out = 0
  while (out < 1.4 && a.solid(x - u * out, y, z - v * out)) out += 0.1
  // Closer in, a centimetre or so from the face.
  let lo = out - 0.1
  for (let i = 0; i < 3; i++) {
    const c = (lo + out) / 2
    if (a.solid(x - u * c, y, z - v * c)) lo = c
    else out = c
  }
  return { x: x - u * (out + off), z: z - v * (out + off), yaw }
}

/** Moves it over the face: along (to its right as it faces in) and up. What stopped it, if anything. */
export function crawl(a: Arena, m: Zombie, along: number, up: number): 'top' | 'ground' | 'end' | undefined {
  const [u, v] = into(m.yaw),
    y = m.y + half + up,
    x = m.x - v * along,
    z = m.z + u * along
  if (up < 0 && y - 0.55 <= a.ground(x, z, m.y + 1)) return 'ground'
  // An inside corner: the next face is in the way.
  const face = a.solid(x, y, z) ? undefined : probe(a, x, y, z, u, v)
  if (face === undefined) {
    if (up > 0 && !a.solid(m.x + u * 0.8, y + 0.2, m.z + v * 0.8)) return 'top'
    const s = Math.sign(along) || 1
    for (const swing of a.solid(x, y, z) ? [s * Math.PI * 0.5, s * Math.PI * 0.25] : [-s * Math.PI * 0.5, -s * Math.PI * 0.25]) {
      // Round the corner: out past it, and look back at the building.
      const yaw = m.yaw + swing,
        [p, q] = into(yaw)
      const cx = swing * s > 0 ? m.x : x + u * (off + 0.55) - v * s * 0.5,
        cz = swing * s > 0 ? m.z : z + v * (off + 0.55) + u * s * 0.5
      const d = a.solid(cx, y, cz) ? undefined : probe(a, cx, y, cz, p, q)
      if (d === undefined) continue
      m.x = cx + p * (d - off)
      m.z = cz + q * (d - off)
      m.yaw = turn(yaw)
      return
    }
    return along ? 'end' : 'top'
  }
  m.x = x + u * (face - off)
  m.z = z + v * (face - off)
  m.y += up
  // Square up to a face that curves or slants away.
  const l = probe(a, m.x + v * 0.5, y, m.z - u * 0.5, u, v),
    r = probe(a, m.x - v * 0.5, y, m.z + u * 0.5, u, v)
  if (l !== undefined && r !== undefined && Math.abs(l - r) < 0.7) m.yaw = turn(m.yaw - Math.atan2(r - l, 1) * 0.12)
}
/** How far ahead the face is, up to 1.7 m. */
function probe(a: Arena, x: number, y: number, z: number, u: number, v: number) {
  for (let d = 0.12; d <= 1.7; d += 0.18)
    if (a.solid(x + u * d, y, z + v * d)) {
      let lo = d - 0.18,
        hi = d
      for (let i = 0; i < 4; i++) {
        const c = (lo + hi) / 2
        if (a.solid(x + u * c, y, z + v * c)) hi = c
        else lo = c
      }
      return hi
    }
}
/** How high the face goes above where it holds, looking no further than most. */
function rise(a: Arena, m: { x: number; y: number; z: number; yaw: number }, most: number) {
  const [u, v] = into(m.yaw)
  let h = 0
  while (h < most && a.solid(m.x + u * 0.9, m.y + h + 1.5, m.z + v * 0.9)) h += 1.5
  return h
}

function mount(m: Zombie, w: { x: number; z: number; yaw: number }, y = m.y + 0.1) {
  Object.assign(m, { x: w.x, z: w.z, yaw: w.yaw, y, roof: '' })
  m.beast!.phase = on.wall
  delete m.beast!.mind.down
}
const play = (b: Beast, name: string, aim?: string, to?: Pos) => {
  if (named(b) !== name) begin(b, spireMoves, name, aim, to)
  else {
    b.aim = aim
    b.to = to
  }
}

type Mark = { p: Player; at: Pos; d: number; v?: Vehicle; up: boolean }
function mark(a: Arena, m: Zombie, players: Player[]): Mark | undefined {
  let best: Mark | undefined
  for (const p of players) {
    if (p.hp <= 0 || p.inside) continue
    const v = p.vehicle || p.seat ? a.vehicles.find((c) => c.id === (p.vehicle || p.seat)) : undefined
    const at = v ?? p,
      d = Math.hypot(at.x - m.x, at.z - m.z, (at.y - m.y) * 0.5)
    if (!best || d < best.d) best = { p, at: { x: at.x, y: at.y, z: at.z }, d, v, up: !!p.roof }
  }
  return best
}
const sees = (a: Arena, m: Zombie, t: Mark) => a.visible({ x: m.x, y: m.y + (m.beast!.phase === on.wall ? half : 0.9), z: m.z }, { x: t.at.x, y: t.at.y + 1.3, z: t.at.z })
/** Somebody is looking straight at it, and could tell. */
function watched(a: Arena, m: Zombie, t: Mark) {
  if (t.d > 65) return false
  const p = t.p,
    dy = m.y + 1 - p.y - 1.6,
    d = flat(p, m)
  return Math.abs(turn(toward(p, m) - p.yaw)) < 0.2 + 1.2 / Math.max(4, d) && Math.abs(Math.atan2(dy, d) - p.pitch) < 0.28 && sees(a, m, t)
}

function born(a: Arena, m: Zombie, near: number) {
  const b = m.beast!,
    n = b.mind
  n.born = 1
  n.hp = Math.max(m.hp, 1)
  n.will = will.den
  delete m.wall
  if (near < 60 || m.roof || m.alert) return
  // Nobody can see it arrive: it is already up there.
  const y = a.ground(m.x, m.z, m.y)
  for (const h of [9, 6]) {
    const w = wallNear(a, m.x, y + h, m.z, 48, 1.5)
    if (!w || a.water(w.x, w.z)) continue
    const top = rise(a, { ...w, y: y + h }, 45)
    mount(m, w, y + h + Math.max(0, Math.min(top - 4, roll(b) * 16)) - half)
    Object.assign(n, { dx: m.x, dy: m.y, dz: m.z, den: 1 })
    begin(b, spireMoves, 'roost')
    return
  }
}

export const spireMind: Mind = {
  moves: spireMoves,
  hull(m) {
    const p = m.beast?.phase
    return m.hp <= 0 ? { height: 0.6, girth: 0.6 } : p === on.wall ? { height: 2.3, girth: 0.52 } : { height: 1.35, girth: 0.7 }
  },
  part(m, q) {
    const [u, v] = into(m.yaw),
      x = q.x - m.x,
      z = q.z - m.z,
      y = q.y - m.y
    const right = -x * v + z * u
    // Along its length: up the wall, or ahead on the flat.
    const wall = m.beast?.phase === on.wall
    const lead = wall ? (half - y) * (m.beast!.to && m.beast!.to.y > m.y + 2 ? -1 : 1) : x * u + z * v
    if (lead > (wall ? 0.72 : 0.42) && Math.abs(right) < 0.3 && (wall || y > 0.42)) return 'head'
    if (!wall && y < 0.34) return right < 0 ? 'left leg' : 'right leg'
    if (Math.abs(right) > 0.27) return (right < 0 ? 'left ' : 'right ') + (lead > 0 ? 'arm' : 'leg')
    return 'torso'
  },
  struck(a, m, { damage, part, by }) {
    const b = (m.beast ??= makeBeast(m.id)),
      n = b.mind
    const region = part === 'head' ? 0 : part.endsWith('arm') ? (part[0] === 'l' ? 2 : 3) : part.endsWith('leg') ? (part[0] === 'l' ? 4 : 5) : 1
    const d = damage * [1.9, 1, 0.8, 0.8, 0.8, 0.8][region]
    b.wounds[region] = Math.min(1, (b.wounds[region] ?? 0) + d / (region > 1 ? 180 : 320))
    m.alert = Math.max(m.alert, 12)
    n.fx = by.x
    n.fz = by.z
    n.sum = (n.sum ?? 0) + d
    n.run = (n.run ?? 0) + d
    a.cue('spire-hurt', m)
    // The left forearm goes, joint and all.
    if (region === 2 && b.wounds[2] >= 1 && !(b.gone & 1)) {
      b.gone |= 1
      n.sum = k.stagger
      a.cue('spire-arm', { x: m.x, y: m.y + 0.8, z: m.z, id: m.id })
    }
    if (n.sum >= k.stagger && named(b) !== 'stagger' && !(n.calm > a.tick)) {
      n.sum = 0
      n.calm = a.tick + 210
      // Knocked off whatever it was doing, and off whatever it was holding.
      if (b.phase === on.wall || b.phase === on.ride) drop(m, 0.6)
      else if (b.phase === on.air) Object.assign(n, { vx: n.vx * 0.2, vz: n.vz * 0.2, vy: Math.min(n.vy, 0), dazed: 1 })
      else begin(b, spireMoves, 'stagger')
    }
    if (n.run > k.hp * k.flee && !(b.gone & 1) && m.hp > k.hp * 0.3) {
      n.run = 0
      n.will = will.flee
      n.until = 0
    }
    return d
  },
  died(a, m) {
    const b = m.beast!,
      high = b.phase !== on.flat
    let up: Pos | undefined
    for (const p of a.players) if (p.held?.by === m.id) recover(a, m, p)
    if (high) {
      // It lets go. The body is where it lands; where it fell from goes with it, to be drawn.
      const [u, v] = into(m.yaw)
      up = { x: m.x, y: m.y, z: m.z }
      if (b.phase === on.wall) Object.assign(m, { x: m.x - u * 0.7, z: m.z - v * 0.7 })
      const f = a.support(m.x, m.z, m.y + 0.5)
      if (!f.inside) Object.assign(m, { y: f.y, roof: f.id && f.y > a.ground(m.x, m.z) + 0.3 ? 'sky' : '' })
    }
    b.phase = on.flat
    begin(b, spireMoves, high || roll(b) < 0.4 ? 'dieFolding' : 'dieUnwinding', undefined, up)
    a.cue('spire-death', m)
  },
  think(a, m, players) {
    if (m.inside) return false
    const b = m.beast!,
      n = b.mind,
      dt = a.dt
    b.t += dt
    n.sum = Math.max(0, (n.sum ?? 0) - dt * 90)
    n.cool = Math.max(0, (n.cool ?? 0) - dt)
    if (n.ledge) hanging(a, m)
    const t = mark(a, m, players)
    if (!n.born) born(a, m, t?.d ?? 999)
    // Nobody about: it need not think every tick.
    if (!t || (t.d > 150 && b.phase !== on.air)) {
      m.speed = 0
      return true
    }
    if (b.phase === on.air) return fly(a, m), true
    if (b.phase === on.ride) return ride(a, m), true
    const move = named(b),
      time = spireMoves[b.move].time
    if (bound.has(move) && b.t < time) return act(a, m, t, move), true
    if (move === 'coil') return launch(a, m, t), true
    if (time && b.t >= time) begin(b, spireMoves, b.phase === on.wall ? 'roost' : 'idle', t.p.id)

    const near = t.d < k.notice && (every(b, a.tick, 6) ? (n.sees = sees(a, m, t) ? 1 : 0) : n.sees)
    if (near) {
      n.lx = t.at.x
      n.ly = t.at.y
      n.lz = t.at.z
      n.seen = a.tick
      m.alert = Math.max(m.alert, 9)
    }
    if (n.will === will.den) {
      if (m.alert || (near && (t.d < 34 || t.p.speed > 5))) {
        n.will = will.stalk
        n.from = a.tick
        a.cue('spire-clink', m)
        if (b.phase === on.flat) {
          begin(b, spireMoves, 'alert', t.p.id)
          a.cue('spire-wake', m)
          return true
        }
      } else return home(a, m, t), true
    }
    m.alert = Math.max(m.alert, 1)
    if (n.will !== will.flee && n.will !== will.hide && a.tick - (n.seen ?? a.tick) > 60 * 40) n.will = will.den
    if (n.will === will.flee || n.will === will.hide) return flee(a, m, t), true
    if (b.phase === on.wall) stalk(a, m, t)
    else hunt(a, m, t)
    return true
  },
}

// ---- The den ----
function home(a: Arena, m: Zombie, t: Mark) {
  const b = m.beast!,
    n = b.mind
  m.speed = 0
  if (b.phase === on.wall) {
    if (n.den && Math.hypot(m.x - n.dx, m.y - n.dy, m.z - n.dz) > 2.5 && a.tick - (n.back ?? -9999) < 60 * 60) {
      const [u, v] = into(m.yaw),
        side = (n.dx - m.x) * -v + (n.dz - m.z) * u
      climb(a, m, Math.abs(side) > 1 ? Math.sign(side) : 0, Math.sign(n.dy - m.y) * Math.min(1, Math.abs(n.dy - m.y)), 0)
      return
    }
    // Now and then an arm comes out and feels the wall for footsteps.
    if (named(b) !== 'feel' && roll(b) < a.dt / 14) {
      begin(b, spireMoves, 'feel', t.p.id)
      if (t.d < 60) a.cue('spire-clink', m)
    } else if (named(b) !== 'feel') play(b, 'roost', t.p.id)
    return
  }
  if (named(b) === 'listen') return
  if (roll(b) < a.dt / 9) return begin(b, spireMoves, 'listen', t.p.id)
  // On the ground it looks for somewhere to be.
  if (every(b, a.tick, 90) && !m.roof) {
    const w = wallNear(a, m.x, m.y + 6, m.z, 30, 1.5)
    if (w) Object.assign(n, { wx: w.x, wz: w.z, way: 1 })
  }
  if (n.way) reachWall(a, m, 0.2)
  else play(b, 'idle', t.p.id)
}

/** Goes to the wall it has picked and up onto it. */
function reachWall(a: Arena, m: Zombie, pace: number) {
  const b = m.beast!,
    n = b.mind
  const d = Math.hypot(n.wx - m.x, n.wz - m.z)
  const got = walk(a, m, { x: n.wx, z: n.wz }, pace)
  if (d < 1.1 || got < 0.3) {
    const w = wallNear(a, m.x, m.y + half, m.z, 2.4, 0.3)
    if (w) {
      delete n.way
      mount(m, w)
      a.cue('spire-mount', { x: m.x, y: m.y + 1, z: m.z, id: m.id })
      if (!n.den) Object.assign(n, { dx: m.x, dy: m.y + 9, dz: m.z, den: 1 })
      n.back = a.tick
    } else if ((n.stuck = (n.stuck ?? 0) + a.dt) > 1.5) {
      delete n.way
      n.stuck = 0
    }
  }
}

/** Stands it clear of a wall it has come down against, or it could not walk away. */
function clear(a: Arena, m: Zombie) {
  if (m.roof || !a.blocked(m.x, m.z, 0.37)) return
  for (const s of [0.25, 0.5, 0.8, 1.2])
    for (let i = 0; i < 12; i++) {
      const [u, v] = into(m.yaw + Math.PI + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.52)
      if (a.blocked(m.x + u * s, m.z + v * s, 0.37)) continue
      m.x += u * s
      m.z += v * s
      return
    }
}
function walk(a: Arena, m: Zombie, to: { x: number; z: number }, pace: number) {
  const b = m.beast!,
    want = toward(m, to)
  m.yaw = turn(m.yaw + Math.max(-a.dt * 6, Math.min(a.dt * 6, turn(want - m.yaw))))
  const lame = b.gone & 1 ? 0.72 : 1 - 0.25 * Math.max(b.wounds[4], b.wounds[5])
  m.speed = (k.ground[0] + (k.ground[1] - k.ground[0]) * pace) * a.temper * lame * (m.hit ? 0.5 : 1)
  play(b, pace > 0.35 ? 'run' : 'creep', b.aim)
  const [u, v] = into(m.yaw),
    s = m.speed * a.dt
  const got = a.walk(m, u * s, v * s)
  m.speed *= got
  return got
}
/** Along a face: side and up are a direction, pace 0 to 1. */
function climb(a: Arena, m: Zombie, side: number, up: number, pace: number, aim = m.beast!.aim) {
  const b = m.beast!,
    l = Math.hypot(side, up) || 1
  m.speed = (k.climb[0] + (k.climb[1] - k.climb[0]) * pace) * a.temper * (b.gone & 1 ? 0.55 : 1)
  const s = (m.speed * a.dt) / l
  const hit = crawl(a, m, side * s, up * s)
  play(b, pace > 0.35 ? 'run' : 'creep', aim, up > 0.3 * Math.abs(side) ? { x: m.x, y: m.y + 6, z: m.z } : undefined)
  return hit
}
/** From the face onto the roof behind it. */
function over(a: Arena, m: Zombie, t?: Mark) {
  const [u, v] = into(m.yaw)
  for (const d of [1.1, 1.8, 2.8]) {
    const x = m.x + u * (d + off),
      z = m.z + v * (d + off),
      f = a.support(x, z, m.y + half + 1.6)
    if (f.inside || f.y < m.y - 0.6) continue
    Object.assign(m, { x, z, y: f.y, roof: t?.p.roof && Math.abs(t.p.y - f.y) < 1.5 ? t.p.roof : 'sky' })
    m.beast!.phase = on.flat
    return true
  }
  return false
}

// ---- On the wall ----
function stalk(a: Arena, m: Zombie, t: Mark) {
  const b = m.beast!,
    n = b.mind
  const [u, v] = into(m.yaw)
  // Somebody inside a garage is not on its roof: it makes for the way in.
  const way = t.up && !t.v ? a.route(m, t.p) : undefined,
    go = way ? { ...way, y: a.ground(way.x, way.z) } : t.at
  const side = (go.x - m.x) * -v + (go.z - m.z) * u,
    out = -((go.x - m.x) * u + (go.z - m.z) * v)
  const d = flat(m, go)
  const roof = t.up && !t.v && !way && t.at.y > m.y + 0.5
  // Looked at, it stops, and is part of the building again: but not for ever.
  if (watched(a, m, t) && (n.still ?? 0) < 4.5 && !m.hit && d > 7) {
    n.still = (n.still ?? 0) + a.dt
    m.speed = 0
    return play(b, 'roost', t.p.id, b.to)
  }
  if (n.still && !watched(a, m, t)) n.still = Math.max(0, n.still - a.dt * 0.5)
  if (roof) {
    // Up to the edge, a look over it, and then over.
    const hit = climb(a, m, 0, 1, 1, t.p.id)
    if (hit === 'top') {
      if (n.peered !== 1 && t.d > 4) {
        n.peered = 1
        a.cue('spire-clink', m)
        return begin(b, spireMoves, 'peer', t.p.id, { x: m.x, y: m.y + 6, z: m.z })
      }
      n.peered = 0
      n.will = will.hunt
      if (over(a, m, t)) begin(b, spireMoves, 'idle', t.p.id)
      else drop(m, 0)
    }
    return
  }
  const above = m.y - t.at.y
  if (!way && n.sees && !n.cool && (a.tick - (n.from ?? 0) > 150 || d < 7) && d > 2 && d < k.leap.far && above > -3 && above < k.leap.drop && out > -1) return coil(a, m, t)
  // To a place above them, within a leap.
  const height = go.y + Math.min(9, 4 + d * 0.4)
  const wantUp = Math.abs(m.y - height) > 1 ? Math.sign(height - m.y) : 0
  const wantSide = Math.abs(side) > 1.5 ? Math.sign(side) * (n.flip ?? 1) : 0
  if (n.down || (!wantUp && !wantSide)) {
    // As near as this wall comes. Down, then, and across the open.
    if (n.down || out > k.leap.far - 1 || !n.sees || way) {
      n.down = 1
      if (climb(a, m, 0, -1, 0.7, t.p.id) === 'ground') down(a, m)
    } else play(b, 'roost', t.p.id)
    return
  }
  const hit = climb(a, m, wantSide, wantUp, d > 40 ? 0.8 : 0.25, t.p.id)
  if (hit === 'ground') down(a, m)
  else if (hit === 'end') n.flip = -(n.flip ?? 1)
  else if (hit === 'top') {
    n.will = will.hunt
    if (!over(a, m)) drop(m, 0)
  }
}
function down(a: Arena, m: Zombie) {
  const [u, v] = into(m.yaw)
  m.x -= u * 0.5
  m.z -= v * 0.5
  m.y = a.ground(m.x, m.z, m.y)
  m.yaw = turn(m.yaw + Math.PI)
  m.beast!.phase = on.flat
  delete m.beast!.mind.down
  clear(a, m)
  m.beast!.mind.will = will.hunt
  play(m.beast!, 'idle')
}

// ---- On the flat ----
function hunt(a: Arena, m: Zombie, t: Mark) {
  const b = m.beast!,
    n = b.mind,
    d = flat(m, t.at),
    dy = t.at.y - m.y
  n.will = will.hunt
  if (n.ledge && t.p.held?.by === m.id) {
    // It watches you hang. Once, it reaches over.
    m.speed = 0
    m.yaw = turn(m.yaw + Math.max(-a.dt * 4, Math.min(a.dt * 4, turn(toward(m, t.at) - m.yaw))))
    if (a.tick - n.ledge === 150) {
      a.cue('spire-unfold-back', m)
      return begin(b, spireMoves, 'unfold', t.p.id)
    }
    return play(b, 'idle', t.p.id)
  }
  const level = Math.abs(dy) < 1.7
  // It has had its turn: away, before you have the measure of it.
  if ((n.blows ?? 0) >= 4 && m.hp > k.hp * 0.3 && !(b.gone & 1) && !n.ledge && !n.cool) {
    n.blows = 0
    n.will = will.flee
    n.until = 0
    return
  }
  // Someone with their back to a drop is worth going right up to.
  const indoors = a.decks(m.roof) || a.decks(t.p.roof)
  const edge = level && d < 5 && t.p.roof && !indoors && !t.p.held && !(n.spared > a.tick) ? brink(a, m, t.p) : undefined
  if (level && d < (edge && !n.cool ? k.shove.reach - 0.2 : k.unfold.reach - 0.4) && !t.v && n.sees !== 0) {
    m.speed = 0
    m.yaw = turn(m.yaw + Math.max(-a.dt * 7, Math.min(a.dt * 7, turn(toward(m, t.at) - m.yaw))))
    if (n.cool) {
      // Never so close that you could get under its arms.
      if (d < 1.9 && !t.p.held) {
        const [u, v] = into(m.yaw + Math.PI)
        m.speed = k.ground[0] * a.walk(m, u * a.dt * 2, v * a.dt * 2)
      }
      return play(b, m.speed ? 'creep' : 'idle', t.p.id)
    }
    const pick = edge && d < k.shove.reach ? 'shove' : d < 2.3 && roll(b) < 0.7 ? 'rake' : 'unfold'
    begin(b, spireMoves, pick, t.p.id)
    a.cue(`spire-${pick}-back`, m)
    n.blows = (n.blows ?? 0) + 1
    return
  }
  const clear = !indoors && n.sees && d > k.leap.near && d < k.leap.far && dy < 4 && dy > -k.leap.drop
  if (clear && !n.cool && (t.v || roll(b) < a.dt * 1.6 || !level)) return coil(a, m, t)
  // A feint: across in front of you instead of in.
  if (n.cool && d < 12 && d > 3.6 && level && n.sees) {
    n.side ??= roll(b) < 0.5 ? 1 : -1
    const yaw = toward(m, t.at) + n.side * 1.25,
      [u, v] = into(yaw)
    if (walk(a, m, { x: m.x + u * 4, z: m.z + v * 4 }, 0.6) < 0.4) n.side = -n.side
    return
  }
  const from = m.roof
  // Someone on another deck of a garage is reached by its ramps, not through its floors.
  const way = level && n.sees ? undefined : a.route(m, t.p)
  if (way) {
    m.yaw = toward(m, way)
    if (t.d < 60) n.seen = a.tick
  }
  const got = walk(a, m, way ?? t.at, d > 20 || n.sees || way ? 0.9 : 0.2)
  if (from && !way && !a.decks(from) && (got < 0.25 || (dy < -2 && got < 0.8))) {
    // A roof's edge with its prey below: over it and down the face.
    if (overEdge(a, m, into(toward(m, t.at)), t)) {
      n.will = will.stalk
      return
    }
  }
  if (!m.roof && got < 0.35 && !(b.gone & 1)) {
    // A building in the way is a way.
    n.stuck = (n.stuck ?? 0) + a.dt
    const w = n.stuck > (way ? 1.5 : 0.25) ? wallNear(a, m.x, m.y + 2.4, m.z, 2.4, 0.3) : undefined
    if (w) {
      n.stuck = 0
      mount(m, w)
      n.will = will.stalk
      a.cue('spire-mount', { x: m.x, y: m.y + 1, z: m.z, id: m.id })
    }
  } else n.stuck = 0
  if (a.tick % 20 === 0 && m.speed > 3) a.cue('spire-clink', m)
}
/** Over the edge of a roof that way, and onto the face below it, head first. */
function overEdge(a: Arena, m: Zombie, [u, v]: readonly [number, number], t: Mark) {
  for (const s of [0.8, 1.4, 2.2]) {
    const f = a.support(m.x + u * s, m.z + v * s, m.y + 0.4)
    if (f.inside || f.y > m.y - 3) continue
    const w = wallNear(a, m.x + u * (s + 0.3), m.y - 1.6, m.z + v * (s + 0.3), 2.6, 0.3)
    if (!w) continue
    mount(m, w, m.y - half - 1)
    a.cue('spire-mount', { x: m.x, y: m.y + 1, z: m.z, id: m.id })
    play(m.beast!, 'creep', t.p.id)
    return true
  }
}
/** The way to the nearest edge of the roof it is on, going past nobody. */
function wayOff(a: Arena, m: Zombie, t: Mark) {
  let best = 60,
    yaw: number | undefined
  const you = toward(m, t.at)
  for (let i = 0; i < 16; i++) {
    const w = (i * Math.PI) / 8,
      [u, v] = into(w)
    const past = Math.abs(turn(w - you)) < 0.9 ? 25 : 0
    for (let d = 1; d + past < best; d++) {
      const f = a.support(m.x + u * d, m.z + v * d, m.y + 0.4)
      if (f.inside) break
      if (f.y > m.y - 3) continue
      best = d + past
      yaw = w
      break
    }
  }
  return yaw
}
/** Whether a shove from here would put them over an edge. */
function brink(a: Arena, m: Zombie, p: Player) {
  const [u, v] = into(toward(m, p))
  for (let s = 0.5; s <= k.shove.edge; s += 0.4) {
    const f = a.support(p.x + u * s, p.z + v * s, p.y + 0.4)
    if (f.inside) return
    if (f.y < p.y - 3) return { x: p.x + u * (s - 0.15), z: p.z + v * (s - 0.15), u, v }
  }
}

// ---- Moves that are under way ----
function act(a: Arena, m: Zombie, t: Mark, move: string) {
  const b = m.beast!,
    n = b.mind
  m.speed = 0
  if (move === 'coil' || ((move === 'rake' || move === 'unfold' || move === 'shove') && b.t < 0.42)) {
    if (b.phase === on.flat) m.yaw = turn(m.yaw + Math.max(-a.dt * 3.6, Math.min(a.dt * 3.6, turn(toward(m, t.at) - m.yaw))))
    return
  }
  const blow = move === 'rake' ? at.rakeBlows : move === 'unfold' ? at.unfoldBlow : move === 'shove' ? at.shoveBlow : []
  for (const when of blow) {
    if (!passes(b, when, a.dt)) continue
    const spec = move === 'rake' ? k.rake : move === 'unfold' ? k.unfold : k.shove
    a.cue(move === 'unfold' ? 'spire-dart' : 'spire-swing', m)
    for (const p of a.players) {
      if (p.hp <= 0 || p.inside || p.vehicle || p.seat || Math.abs(p.y - m.y) > 1.8) continue
      const d = flat(m, p)
      if (d > spec.reach || (d > 0.8 && Math.abs(turn(toward(m, p) - m.yaw)) > (move === 'unfold' ? 0.3 : 0.95)) || !a.visible({ x: m.x, y: m.y + 1, z: m.z }, { x: p.x, y: p.y + 1, z: p.z })) continue
      a.cue('spire-hit', p)
      const [u, v] = into(toward(m, p))
      if (move === 'shove') {
        const edge = p.roof && !p.held ? brink(a, m, p) : undefined
        a.hurt(p, 6, m, 'spire')
        if (edge) {
          // Over: but with both hands on the edge.
          Object.assign(n, { ledge: a.tick, ex: edge.x + edge.u * 0.42, ey: p.y - 1.35, ez: edge.z + edge.v * 0.42, bx: p.x, by: p.y, bz: p.z, eu: edge.u, ev: edge.v })
          b.aim = p.id
          a.hold(p, m, { x: n.ex, y: n.ey, z: n.ez }, true)
        } else a.fling(p, u * k.shove.push, v * k.shove.push, 2)
      } else {
        a.hurt(p, 'hit' in spec ? spec.hit : 0, m, 'spire')
        // The long arm brings back what it hooks.
        if (move === 'unfold') a.fling(p, -u * 3.4, -v * 3.4)
      }
    }
    n.cool = move === 'rake' ? 0.3 + roll(b) * 0.5 : 0.5 + roll(b) * 0.7
    if (when === blow[blow.length - 1]) delete n.side
  }
}

function coil(a: Arena, m: Zombie, t: Mark) {
  const b = m.beast!
  m.speed = 0
  begin(b, spireMoves, 'coil', t.p.id, b.phase === on.wall ? { ...t.at } : undefined)
  a.cue('spire-coil', { x: m.x, y: m.y + 1, z: m.z, id: m.id })
}
// It goes for where you are as it leaves, not for where you will be.
function launch(a: Arena, m: Zombie, t: Mark) {
  const b = m.beast!,
    n = b.mind,
    was = b.phase
  const y = m.y + (was === on.wall ? half : 0)
  const speed = t.v ? k.leap.speed + Math.min(9, Math.abs(t.v.speed) * 0.5) : k.leap.speed
  const lead = t.v ? flat(m, t.at) / speed : 0
  const to = { x: t.at.x + (t.v ? Math.sin(t.v.yaw) * t.v.speed * lead : 0), y: t.at.y + (t.v ? 1.3 : 0.2), z: t.at.z - (t.v ? Math.cos(t.v.yaw) * t.v.speed * lead : 0) }
  const d = flat(m, to),
    time = Math.max(0.3, d / speed, Math.sqrt(Math.max(0, y - to.y) / 9) * 0.75)
  if (was === on.wall) {
    const [u, v] = into(m.yaw)
    m.x -= u * 0.35
    m.z -= v * 0.35
  }
  Object.assign(n, { vx: (to.x - m.x) / time, vz: (to.z - m.z) / time, vy: (to.y - y) / time + 0.5 * 14 * time, wide: 0, dazed: 0, hitp: 0 })
  m.y = y
  m.yaw = toward(m, to)
  m.roof = ''
  b.phase = on.air
  begin(b, spireMoves, 'leap', t.p.id, to)
  a.cue('spire-leap', m)
  a.sighted(m)
}
function drop(m: Zombie, push: number) {
  const b = m.beast!,
    [u, v] = into(m.yaw)
  if (b.phase === on.wall) {
    m.x -= u * 0.3
    m.z -= v * 0.3
    m.y += half * 0.5
  }
  Object.assign(b.mind, { vx: -u * push * 3, vz: -v * push * 3, vy: 0, dazed: push ? 1 : 0, hitp: 1 })
  b.phase = on.air
  begin(b, spireMoves, 'leap', b.aim)
}
function fly(a: Arena, m: Zombie) {
  const b = m.beast!,
    n = b.mind,
    dt = a.dt
  n.vy -= 14 * dt
  const x = m.x + n.vx * dt,
    y = m.y + n.vy * dt,
    z = m.z + n.vz * dt
  m.speed = Math.hypot(n.vx, n.vz)
  if (!n.hitp && b.t > 0.1) {
    for (const p of a.players) {
      if (p.hp <= 0 || p.inside || p.vehicle || p.seat || Math.hypot(p.x - x, p.z - z) > 1.25 || Math.abs(p.y + 0.8 - y) > 1.5) continue
      n.hitp = 1
      a.hurt(p, k.leap.hit, m, 'spire')
      a.cue('spire-hit', p)
      a.fling(p, n.vx * 0.35, n.vz * 0.35)
      n.vx *= 0.3
      n.vz *= 0.3
    }
    for (const v of a.vehicles)
      if (v.driver && v.hp > 0 && Math.abs(v.x - x) < 8 && Math.abs(v.z - z) < 8 && y > v.y - 0.6 && y < v.y + 2.6 && a.gap(v, x, z) < 0.35) {
        const c = Math.cos(v.yaw),
          s = Math.sin(v.yaw)
        // It keeps the place it caught, on the bodywork.
        Object.assign(n, { rx: ((x - v.x) * c + (z - v.z) * s) * 0.45, rz: (-(x - v.x) * s + (z - v.z) * c) * 0.55, ry: v.name === 'Grackle' ? 0.5 : 1.45, spd: v.speed, ryaw: v.yaw, on: 1, hitp: 1, ridden: 0 })
        b.phase = on.ride
        begin(b, spireMoves, 'ride', v.id)
        a.cue('spire-metal', { x, y, z, id: m.id })
        a.wreck(v, k.ride.hit)
        return
      }
  }
  if (a.solid(x, y + 0.6, z)) {
    // Into a wall: it takes hold, unless it was knocked there.
    const w = !n.dazed && !(b.gone & 1) ? wallNear(a, m.x, y + 0.6, m.z, 1.8, 0.3) : undefined
    if (w) {
      mount(m, w, y - half + 0.6)
      n.cool = 1.4
      n.will = will.stalk
      a.cue('spire-mount', { x: m.x, y: m.y + 1, z: m.z, id: m.id })
      return begin(b, spireMoves, 'land', b.aim)
    }
    n.vx = n.vz = 0
  } else {
    m.x = x
    m.z = z
  }
  const f = a.support(m.x, m.z, m.y + 0.5)
  m.y = y
  if (y > f.y || f.inside) return
  m.y = f.y
  m.roof = f.id && f.y > a.ground(m.x, m.z) + 0.3 ? 'sky' : ''
  if (m.roof) for (const p of a.players) if (p.roof && Math.abs(p.y - m.y) < 1 && flat(p, m) < 25) m.roof = p.roof
  b.phase = on.flat
  clear(a, m)
  m.speed = 0
  if (n.will !== will.flee) n.will = will.hunt
  n.cool = 1.1 + roll(b) * 1.2
  n.blows = (n.blows ?? 0) + 1
  a.cue('spire-land', m)
  begin(b, spireMoves, n.dazed ? 'stagger' : 'land', b.aim)
  // Water takes it as it takes anyone.
  if (a.water(m.x, m.z)) n.will = will.flee
}

// ---- On a vehicle ----
function ride(a: Arena, m: Zombie) {
  const b = m.beast!,
    n = b.mind,
    v = a.find(b.aim).vehicle
  if (!v || v.hp <= 0 || !v.driver) return drop(m, 0.8)
  const c = Math.cos(v.yaw),
    s = Math.sin(v.yaw)
  Object.assign(m, { x: v.x + n.rx * c - n.rz * s, z: v.z + n.rx * s + n.rz * c, y: v.y + n.ry, yaw: v.yaw, speed: 0 })
  // Hard driving loosens it: braking, swerving, hitting things.
  const jerk = Math.abs(v.speed - n.spd) * 0.055 + Math.abs(turn(v.yaw - n.ryaw)) * Math.min(12, Math.abs(v.speed)) * 0.16
  n.spd = v.speed
  n.ryaw = v.yaw
  n.on = Math.min(1, n.on - jerk + a.dt * 0.05)
  n.ridden += a.dt
  if (passes({ ...b, t: b.t % at.ride }, at.rideBlow, a.dt)) {
    a.wreck(v, k.ride.hit)
    a.cue('spire-metal', { x: m.x, y: m.y + 0.5, z: m.z, id: m.id })
  }
  if (n.on <= 0 || n.ridden > k.ride.seconds) {
    const thrown = n.on <= 0
    drop(m, thrown ? 1 : 0.5)
    n.vx += Math.sin(v.yaw) * v.speed * 0.7
    n.vz -= Math.cos(v.yaw) * v.speed * 0.7
    n.vy = 3
    n.dazed = thrown ? 1 : 0
    n.cool = 3
    if (!thrown) n.will = will.flee
  }
}

// ---- Hands on the edge ----
function hanging(a: Arena, m: Zombie) {
  const b = m.beast!,
    n = b.mind
  const p = a.players.find((q) => q.held?.by === m.id)
  if (!p || p.hp <= 0) {
    delete n.ledge
    return
  }
  const t = (a.tick - n.ledge) * a.dt
  if (p.held!.grip >= 1) return recover(a, m, p)
  if (t > k.ledge) {
    delete n.ledge
    a.topple(p, n.eu * 1.6, n.ev * 1.6)
    return
  }
  a.hold(p, m, { x: n.ex, y: n.ey - 0.1 * (t / k.ledge), z: n.ez }, true)
}
/** Up over the edge and a step in from it. */
function recover(a: Arena, m: Zombie, p: Player) {
  const n = m.beast!.mind
  a.release(p)
  Object.assign(p, { x: n.bx - n.eu * 0.5, y: n.by, z: n.bz - n.ev * 0.5, vy: 0 })
  delete p.flung
  delete n.ledge
  // They saved themself: it lets that be, and comes at them some other way.
  n.cool = 1.6
  n.spared = a.tick + 60 * 20
  if (!(m.beast!.gone & 1)) Object.assign(n, { will: will.flee, until: 0, blows: 0 })
}

// ---- Out of sight ----
function flee(a: Arena, m: Zombie, t: Mark) {
  const b = m.beast!,
    n = b.mind
  if (n.will === will.hide) {
    m.speed = 0
    play(b, b.phase === on.wall ? 'roost' : 'idle', t.p.id)
    // Found early, it gives it up; otherwise it lets you wonder.
    if (a.tick >= n.until || (t.d < 7 && n.sees)) {
      n.will = b.phase === on.wall ? will.stalk : will.hunt
      n.run = n.blows = n.still = 0
      n.from = a.tick
      a.cue('spire-clink', m)
    }
    return
  }
  if (!n.until) {
    n.until = a.tick + 60 * 14
    n.turned = toward(t.at, m)
    delete n.way
    delete n.exit
    // The nearest face, and not one that means going past you.
    const w = b.phase === on.flat && !m.roof ? wallNear(a, m.x, m.y + 3, m.z, 34, 1.5) : undefined
    if (w && flat(w, t.at) > 4) Object.assign(n, { wx: w.x, wz: w.z, way: 1 })
    n.side = roll(b) < 0.5 ? 1 : -1
  }
  const round = Math.abs(turn(toward(t.at, m) - n.turned))
  const lost = !n.sees && t.d > 12 && (round > 1.5 || (n.dark = (n.dark ?? 0) + a.dt) > 4)
  if (lost || a.tick > n.until) {
    n.will = will.hide
    n.until = a.tick + 60 * (4 + roll(b) * 6)
    n.dark = 0
    return
  }
  if (b.phase === on.wall) {
    // Up out of reach, then round the building.
    // From someone on the roof, down out of reach and round.
    const high = t.up ? t.at.y - m.y > 6 : m.y - t.at.y > 13
    const hit = climb(a, m, high ? n.side : n.side * 0.25, high ? 0 : t.up ? -1 : 1, 1, t.p.id)
    if (hit === 'end' || (hit === 'ground' && high)) n.side = -n.side
    else if (hit === 'ground') {
      down(a, m)
      n.will = will.flee
    }
    if (hit === 'top') {
      if (over(a, m)) play(b, 'run', t.p.id)
      else n.side = -n.side
    }
    return
  }
  if (n.way) return reachWall(a, m, 1)
  if (m.roof && !a.decks(m.roof)) {
    // The nearest edge, and over it.
    if (n.exit === undefined || (n.pinned ?? 0) > 0.4) {
      n.exit = wayOff(a, m, t) ?? toward(t.at, m)
      n.pinned = 0
    }
    const e = into(n.exit)
    if (overEdge(a, m, e, t)) return void delete n.exit
    const got = walk(a, m, { x: m.x + e[0] * 6, z: m.z + e[1] * 6 }, 1)
    n.pinned = got < 0.3 ? (n.pinned ?? 0) + a.dt : 0
    return
  }
  // Nothing to climb: off to a distance, and round.
  const away = toward(t.at, m) + (t.d > 18 ? n.side * 1.3 : 0)
  // Whichever way out is open, nearest to straight away from you.
  for (const s of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3]) {
    const [u, v] = into(away + s * n.side)
    if (!m.roof && a.blocked(m.x + u * 1.4, m.z + v * 1.4, 0.4)) continue
    if (walk(a, m, { x: m.x + u * 6, z: m.z + v * 6 }, 1) < 0.3) n.side = -n.side
    return
  }
}

