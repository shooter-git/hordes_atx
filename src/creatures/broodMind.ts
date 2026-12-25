// The Brood: everybody who was in the lobby when the lights went out, grown
// into one thing that has the whole room. It cannot move, so the room is the
// fight: four limbs that slam, sweep and snatch, sacs on the walls that burst,
// and what crawls out of it. See docs/brood.md for the numbers and why.
import type { Access, Player, Pos, Zombie } from '../sim'
import type { Arena, Mind } from './arena'
import { begin, makeBeast, passes, roll, type Beast, type Move } from './beast'
import { addCues } from './cues'

export const broodMoves: Move[] = [
  { name: 'rest', time: 0 }, // breathing; arms groping
  { name: 'listen', time: 3.4 }, // every arm still, then all reaching one way
  { name: 'notice', time: 1.6 }, // the faces turn
  { name: 'slam', time: 2.1, hit: [0.9, 1] }, // one limb down along a line
  { name: 'sweep', time: 2.3, hit: [1, 1.5] }, // one limb across the floor: jump it
  { name: 'snatch', time: 2.2, hit: [1.28, 1.36] }, // a limb thrown the length of the room
  { name: 'haul', time: 4.2 }, // it has somebody, and pulls
  { name: 'swell', time: 1.8, hit: [1.35, 1.45] }, // a sac by the prey fills and bursts
  { name: 'birth', time: 2.4 },
  { name: 'cry', time: 2.4 }, // calls its crawlers home
  { name: 'open', time: 2.2 }, // a new stage: the arms over its core part
  { name: 'die-wither', time: 7 }, // the lights go out in it, one after another
  { name: 'die-burst', time: 5 }, // blown open from the core outward
]
export const nest = {
  body: 2.2, // radius nobody can walk into
  tall: 3.2,
  ceiling: 5.5, // what it strings its web across at, in any room
  sacs: 8,
  slam: { lock: 0.62, far: 7.6, wide: 0.62, hit: 18 },
  sweep: { far: 6.2, high: 0.42, wide: 1.45, hit: 14 },
  snatch: { lock: 0.95, far: 15, wide: 0.7 },
  haul: { pull: 2.2, near: 3.3, hit: 8, breaks: 60, slack: 3 },
  swell: { r: 2.7, hit: 16 },
  sac: { hurts: 40, young: 60 },
  stages: [0.66, 0.33],
  // How much of a shot gets through: its hide, and its core at each stage,
  // behind folded arms, loosened ones, and open.
  hide: 0.28,
  core: [0.5, 0.65, 1.1],
  birth: 20, // seconds between births
  young: 10,
  hears: 150,
  door: 60,
}
export const broodRegions = { left: 0, right: 1, crown: 2, core: 3 }

export const heart = (r: Access) => ({ x: r.x, z: r.z - r.d * 0.32 })
/** Where the limbs leave the mass, from its left to its right, in its own frame (the face toward -z). */
export const limbRoots: readonly (readonly [number, number, number])[] = [
  [-1.75, 1.7, -0.35],
  [-0.8, 2.5, -0.6],
  [0.85, 2.6, -0.6],
  [1.8, 1.6, -0.3],
]
/** Which limb a blow comes from: the one on that side, the upper two for a long throw. */
export function limbFor(
  m: { x: number; z: number; yaw: number },
  to: { x: number; z: number },
  long: boolean
) {
  const across = (to.x - m.x) * Math.cos(m.yaw) + (to.z - m.z) * Math.sin(m.yaw)
  return long ? (across > 0 ? 2 : 1) : across > 0 ? 3 : 0
}
// A number from the creature's id that never changes, for where its sacs hang.
const mix = (n: number) => {
  n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d)
  n = Math.imul(n ^ (n >>> 12), 0x297a2d39)
  return ((n ^ (n >>> 15)) >>> 0) / 4294967296
}
export type Sac = Pos & { r: number; on: 'wall' | 'web'; side: number }
/**
 * Where the i-th sac hangs: on the walls and under the web, clear of both
 * doors. Worked out from the room and the id alone, so the drawing of it on
 * any machine agrees with the fight.
 */
export function sacAt(i: number, r: Access, id: string, floor: (r: Access, z: number) => number): Sac {
  const seed = makeBeast(id).seed,
    a = mix(seed + i * 7919),
    b = mix(seed + i * 104729 + 13),
    side = i % 2 ? 1 : -1
  const z = r.z + r.d * (-0.36 + 0.68 * ((i + 0.3 + 0.4 * a) / nest.sacs)),
    size = 0.32 + 0.16 * b
  if (i % 4 === 3)
    return {
      x: r.x + side * r.w * (0.13 + 0.15 * a),
      y: r.y + nest.ceiling - 0.75 - size,
      z,
      r: size,
      on: 'web',
      side,
    }
  return {
    x: r.x + side * (r.w / 2 - 0.36),
    y: floor(r, z) + 1.05 + 1.4 * b,
    z,
    r: size,
    on: 'wall',
    side,
  }
}
export const stageAt = (share: number) => (share < nest.stages[1] ? 2 : share < nest.stages[0] ? 1 : 0)
const full = 900

const here = (a: Arena, m: Zombie) => a.players.filter((p) => p.hp > 0 && p.inside === m.inside)
const far = (m: Zombie, p: { x: number; z: number }) => Math.hypot(p.x - m.x, p.z - m.z)
const name = (b: Beast) => broodMoves[b.move].name
// Along and across the line a limb comes down on.
function line(m: Zombie, to: Pos, p: { x: number; z: number }) {
  const n = Math.hypot(to.x - m.x, to.z - m.z) || 1,
    ux = (to.x - m.x) / n,
    uz = (to.z - m.z) / n,
    dx = p.x - m.x,
    dz = p.z - m.z
  return { along: dx * ux + dz * uz, across: Math.abs(dx * uz - dz * ux) }
}
const young = (a: Arena, m: Zombie) => a.awake.filter((c) => c.mother === m.id && c.hp > 0)
function callHome(a: Arena, m: Zombie, at: { x: number; z: number }) {
  a.sighted(m)
  for (const c of young(a, m)) if (c.inside || far(m, c) < 60) a.rouse(c, at, 14)
}

// The room's births go on as they always have: one every twenty seconds while
// anybody is near, ten alive at most, and out of the door after whoever is there.
function breed(a: Arena, m: Zombie, room: Access, players: Player[]) {
  const mind = m.beast!.mind,
    near = players.filter(
      (p) =>
        p.hp > 0 &&
        (p.inside === m.inside || Math.hypot(p.x - room.door.x, p.z - room.door.z) < nest.hears)
    )
  if (!near.length) return
  if (a.tick % 210 === 0) a.cue('brood-breath', m)
  m.birth = (m.birth ?? nest.birth) - a.dt
  const close = near.find(
    (p) => p.inside === m.inside || Math.hypot(p.x - room.door.x, p.z - room.door.z) < nest.door
  )
  if (m.birth <= 0) {
    m.birth = nest.birth
    if (young(a, m).length < nest.young) mind.due = 1
  }
  if (close && a.tick % 60 === 0) for (const c of young(a, m)) if (!c.alert) a.rouse(c, close, 14)
  return close
}

function think(a: Arena, m: Zombie, players: Player[]) {
  const b = m.beast!,
    mind = b.mind,
    dt = a.dt,
    room = a.room(m.inside)
  m.speed = 0
  if (!room) return true
  b.t += dt
  mind.cool = Math.max(0, (mind.cool ?? 1.5) - dt)
  const close = breed(a, m, room, players)
  const guests = here(a, m)
  const go = (move: string, aim?: string, to?: Pos) => {
    begin(b, broodMoves, move, aim, to)
    mind.hurt = 0
  }
  const rest = (cool: number) => {
    go('rest')
    mind.cool = cool * [1, 0.8, 0.62][b.phase]
  }
  const stage = stageAt(m.hp / full)
  if (stage > b.phase) {
    b.phase = stage
    go('open')
    a.cue('brood-open', m)
    return true
  }
  let prey = guests.find((p) => p.id === b.aim)
  const now = name(b),
    spot = (p: Player): Pos => ({ x: p.x, y: a.floor(room, p.z), z: p.z }),
    track = (until: number) => {
      if (prey && b.t < until) b.to = spot(prey)
    },
    low = (p: Player) => p.y - a.floor(room, p.z)
  switch (now) {
    case 'rest':
    case 'listen': {
      if (mind.due) {
        mind.due = 0
        go('birth')
        a.cue('brood-strain', m)
        break
      }
      prey = guests.sort((p, q) => far(m, p) - far(m, q))[0]
      if (!prey) {
        mind.met = 0
        if (now === 'listen') {
          if (b.t > 3.4) go('rest')
        } else if (b.t > (mind.still ?? 9)) {
          mind.still = 9 + 8 * roll(b)
          go('listen')
        }
        break
      }
      if (!mind.met) {
        mind.met = 1
        go('notice', prey.id, spot(prey))
        a.cue('brood-notice', m)
        break
      }
      if (mind.cool) break
      const d = far(m, prey),
        c = roll(b),
        sac = nearSac(a, m, room, prey)
      if (sac >= 0 && c < 0.45) {
        const q = sacAt(sac, room, m.id, a.floor)
        mind.sac = sac
        go('swell', prey.id, q)
        a.cue('brood-swell', { ...q, id: m.id })
        break
      }
      const next =
        b.phase > 0 && c > 0.9 && young(a, m).length > 1
          ? 'cry'
          : d < nest.sweep.far && c < 0.36
            ? 'sweep'
            : d < nest.slam.far
              ? 'slam'
              : d < nest.snatch.far
                ? 'snatch'
                : ''
      if (!next) {
        mind.cool = 1
        break
      }
      go(next, prey.id, spot(prey))
      a.cue(next === 'cry' ? 'brood-cry' : `brood-${next}-back`, m)
      if (next === 'cry') callHome(a, m, prey)
      break
    }
    case 'notice':
      if (b.t > 1.6) rest(0.4)
      break
    case 'slam': {
      const k = nest.slam
      track(k.lock)
      if (passes(b, 0.9, dt) && b.to) {
        a.cue('brood-slam', { ...b.to, id: m.id })
        for (const p of guests) {
          const q = line(m, b.to, p)
          if (q.along > 0 && q.along < k.far && q.across < k.wide && low(p) < 1.2) a.hurt(p, k.hit, m)
        }
      }
      if (b.t > 2.1) {
        // Wounded, it follows with a second limb.
        if (prey && !mind.again && roll(b) < 0.35 * b.phase) {
          mind.again = 1
          go('slam', prey.id, spot(prey))
          a.cue('brood-slam-back', m)
        } else {
          mind.again = 0
          rest(1.6)
        }
      }
      break
    }
    case 'sweep': {
      const k = nest.sweep
      if (passes(b, 1, dt)) a.cue('brood-sweep', m)
      // The limb crosses in half a second, from its own side to the other.
      const u = (b.t - 1) / 0.5
      if (u >= 0 && u <= 1 && b.to) {
        const s = limbFor(m, b.to, false) > 1 ? 1 : -1,
          at = s * k.wide * (1 - 2 * u),
          was = s * k.wide * (1 - 2 * Math.max(0, u - dt / 0.5))
        for (const p of guests) {
          const ahead = (p.x - m.x) * Math.sin(m.yaw) - (p.z - m.z) * Math.cos(m.yaw),
            across = (p.x - m.x) * Math.cos(m.yaw) + (p.z - m.z) * Math.sin(m.yaw),
            angle = Math.atan2(across, ahead)
          if ((angle - at) * (angle - was) <= 0 && at !== was && far(m, p) < k.far && low(p) < k.high)
            a.hurt(p, k.hit, m)
        }
      }
      if (b.t > 2.3) rest(1.5)
      break
    }
    case 'snatch': {
      const k = nest.snatch
      track(k.lock)
      if (passes(b, 1.05, dt)) a.cue('brood-snatch', m)
      if (passes(b, 1.28, dt) && b.to) {
        const to = b.to
        const caught = guests
          .filter((p) => !p.held)
          .map((p) => ({ p, ...line(m, to, p) }))
          .filter((q) => q.along > 0 && q.along < k.far && q.across < k.wide && low(q.p) < 1.3)
        const q = caught.sort((x, y) => x.along - y.along)[0]
        if (q) {
          go('haul', q.p.id, spot(q.p))
          mind.reach = q.along
          a.cue('brood-caught', { ...spot(q.p), id: m.id })
          break
        }
      }
      if (b.t > 2.2) rest(1.4)
      break
    }
    case 'haul': {
      // It pulls; it never pins. Walking away beats it: three metres won, sixty
      // damage or four seconds snaps it.
      const k = nest.haul
      if (!prey) {
        rest(1.4)
        break
      }
      const d = far(m, prey)
      b.to = spot(prey)
      if ((mind.hurt ?? 0) > k.breaks || d > (mind.reach ?? 0) + k.slack || b.t > 4.2) {
        a.cue('brood-snap', { ...b.to, id: m.id })
        rest(2)
      } else if (d < k.near) {
        a.cue('brood-crush', { ...b.to, id: m.id })
        a.hurt(prey, k.hit, m)
        rest(2)
      } else {
        // Hand over hand.
        if (Math.floor(b.t / 0.8) > Math.floor((b.t - dt) / 0.8)) a.cue('brood-haul', { ...b.to, id: m.id })
        mind.reach = Math.min(mind.reach ?? d, d)
        a.push(prey, ((m.x - prey.x) / d) * k.pull * dt, ((m.z - prey.z) / d) * k.pull * dt)
      }
      break
    }
    case 'swell':
      if (passes(b, 1.35, dt)) burst(a, m, room, mind.sac ?? 0, undefined)
      if (b.t > 1.8) rest(1.2)
      break
    case 'birth':
      if (passes(b, 1.3, dt)) {
        const out = nest.body + 0.35
        const c = a.spawn(
          { x: m.x + Math.sin(m.yaw) * out, y: m.y, z: m.z - Math.cos(m.yaw) * out },
          m.inside,
          'crawler',
          m
        )
        c.yaw = m.yaw
        if (close) {
          a.rouse(c, close, 14)
          a.sighted(m)
        }
        a.cue('brood-birth', { ...c })
      }
      if (b.t > 2.4) rest(0.8)
      break
    case 'cry':
      if (b.t > 2.4) rest(1.2)
      break
    case 'open':
      if (passes(b, 1.2, dt) && guests[0]) callHome(a, m, guests[0])
      if (b.t > 2.2) rest(0.6)
      break
    default:
      rest(1)
  }
  return true
}

function nearSac(a: Arena, m: Zombie, room: Access, p: Player) {
  let best = nest.swell.r * 0.8,
    at = -1
  for (let i = 0; i < nest.sacs; i++) {
    if (m.beast!.gone & (1 << i)) continue
    const s = sacAt(i, room, m.id, a.floor),
      d = Math.hypot(s.x - p.x, s.z - p.z)
    if (d < best) {
      best = d
      at = i
    }
  }
  return at
}
// A sac goes, on whoever is beneath it: a player, or its own young.
function burst(a: Arena, m: Zombie, room: Access, i: number, by: Player | undefined) {
  const b = m.beast!
  if (b.gone & (1 << i)) return
  b.gone |= 1 << i
  const s = sacAt(i, room, m.id, a.floor)
  a.cue('brood-sac', { x: s.x, y: s.y, z: s.z, id: m.id })
  for (const p of here(a, m))
    if (Math.hypot(p.x - s.x, p.z - s.z) < nest.swell.r) a.hurt(p, nest.swell.hit, m)
  // Shot early it splashes its own.
  if (by)
    for (const c of young(a, m))
      if (c.inside === m.inside && far(c, s) < nest.swell.r) {
        c.hp -= nest.sac.young
        c.hit = 0.22
        if (c.hp <= 0) {
          c.hp = 1
          a.slay(c)
        }
      }
}

export const brood: Mind = {
  moves: broodMoves,
  think,
  hull: () => ({ height: nest.tall, girth: 2 }),
  part(m, at) {
    const ahead = (at.x - m.x) * Math.sin(m.yaw) - (at.z - m.z) * Math.cos(m.yaw),
      across = (at.x - m.x) * Math.cos(m.yaw) + (at.z - m.z) * Math.sin(m.yaw),
      y = at.y - m.y
    if (ahead > 0.4 && Math.abs(across) < 0.75 && y > 0.45 && y < 2.05) return 'core'
    return y > 2.2 ? 'crown' : across < 0 ? 'left' : 'right'
  },
  *targets(a, m) {
    const room = a.room(m.inside)
    if (!room) return
    for (let i = 0; i < nest.sacs; i++)
      if (!((m.beast?.gone ?? 0) & (1 << i))) yield { ...sacAt(i, room, m.id, a.floor), part: 'sac' + i }
  },
  solid(m, x, z, from) {
    const r = m.hp > 0 ? nest.body : nest.body * 0.7,
      d = Math.hypot(x - m.x, z - m.z)
    return d < r && d < Math.hypot(from.x - m.x, from.z - m.z)
  },
  struck(a, m, { damage, part, by }) {
    const b = (m.beast ??= makeBeast(m.id)),
      room = a.room(m.inside)
    if (part.startsWith('sac') && room) {
      burst(a, m, room, Number(part.slice(3)), by)
      return nest.sac.hurts
    }
    b.mind.hurt = (b.mind.hurt ?? 0) + damage
    const r = broodRegions
    if (part === 'blast') {
      for (const i of [r.left, r.right, r.crown]) b.wounds[i] = Math.min(1, b.wounds[i] + damage / 900)
      return damage
    }
    const region =
      part === 'core' ? r.core : part === 'crown' ? r.crown : part === 'left' ? r.left : r.right
    const dealt = damage * (part === 'core' ? nest.core[Math.min(2, b.phase)] : nest.hide)
    b.wounds[region] = Math.min(1, b.wounds[region] + dealt / 260)
    return dealt
  },
  died(a, m, { part }) {
    begin(m.beast!, broodMoves, part === 'blast' ? 'die-burst' : 'die-wither')
    a.cue(part === 'blast' ? 'brood-die-burst' : 'brood-die', m)
  },
}

addCues({
  'brood-breath': { sounds: [['gorger-growl', 0.35, 0.42]], every: 3 },
  'brood-strain': {
    sounds: [
      ['gorger-growl', 0.8, 0.6],
      ['hit-flesh', 0.5, 0.5, 0.6],
    ],
  },
  'brood-birth': {
    sounds: [
      ['gorger-crunch', 0.9, 0.7],
      ['hit-flesh', 0.9, 0.55, 0.05],
      ['zombie-growl', 0.6, 1.25, 0.7],
    ],
    spray: [36, 0x5e1712, 2.4],
  },
  'brood-notice': {
    sounds: [
      ['zombie-growl', 0.7, 0.5],
      ['zombie-growl', 0.6, 0.62, 0.2],
      ['zombie-growl', 0.6, 0.8, 0.45],
      ['gorger-growl', 0.8, 0.5],
    ],
  },
  // A limb goes up; a limb goes back along the wall; or the hands all open at once.
  'brood-slam-back': {
    sounds: [
      ['gorger-crunch', 0.7, 0.6],
      ['beast-stretch', 1, 0.62, 0.05],
      ['zombie-growl', 0.6, 0.6],
    ],
  },
  'brood-sweep-back': {
    sounds: [
      ['beast-stretch', 0.9, 0.9],
      ['beast-gargle', 1, 0.6, 0.1],
      ['beast-stretch', 0.8, 0.8, 0.45],
    ],
  },
  'brood-snatch-back': {
    sounds: [
      ['beast-crack', 0.8, 0.8],
      ['zombie-snarl', 0.8, 0.7],
      ['zombie-snarl', 0.7, 0.85, 0.28],
      ['zombie-snarl', 0.6, 0.6, 0.5],
    ],
  },
  'brood-haul': {
    sounds: [
      ['beast-stretch', 0.8, 0.8],
      ['zombie-heave', 0.7, 0.72, 0.1],
    ],
  },
  'brood-crush': {
    sounds: [
      ['gorger-crunch', 1, 0.8],
      ['hit-flesh', 1, 0.6],
    ],
    shake: 0.25,
  },
  'brood-slam': {
    sounds: [
      ['body-fall', 1, 0.5],
      ['boom', 0.5, 1.3],
      ['debris', 0.6, 0.9, 0.06],
    ],
    shake: 0.4,
    dust: [14, 1.6],
  },
  'brood-sweep': {
    sounds: [
      ['swing', 1, 0.45],
      ['hit-flesh', 0.5, 0.5, 0.2],
    ],
  },
  'brood-snatch': {
    sounds: [
      ['swing', 1, 0.6],
      ['zombie-attack', 0.7, 0.7],
    ],
  },
  'brood-caught': {
    sounds: [
      ['hit-flesh', 1, 0.7],
      ['zombie-attack', 0.8, 0.6, 0.05],
    ],
    shake: 0.2,
  },
  'brood-snap': {
    sounds: [
      ['gorger-crunch', 0.8, 0.9],
      ['zombie-growl', 0.6, 0.8],
    ],
  },
  'brood-swell': {
    sounds: [
      ['gorger-eat', 0.8, 0.6],
      ['hit-flesh', 0.3, 0.4, 0.6],
    ],
  },
  'brood-sac': {
    sounds: [
      ['hit-flesh', 1, 0.5],
      ['step-water', 0.9, 0.6],
      ['gorger-crunch', 0.5, 0.8],
    ],
    shake: 0.12,
    spray: [60, 0x8a5a1e, 4.5],
  },
  'brood-cry': {
    sounds: [
      ['howl', 0.75, 0.55],
      ['gorger-roar', 0.8, 0.6],
      ['zombie-growl', 0.7, 1.3, 0.3],
    ],
    shake: 0.25,
    startle: 60,
  },
  'brood-open': {
    sounds: [
      ['gorger-roar', 1, 0.55],
      ['gorger-crunch', 1, 0.6, 0.5],
      ['gorger-crunch', 0.9, 0.7, 0.9],
    ],
    shake: 0.35,
    spray: [50, 0x5e1712, 3],
  },
  'brood-die': {
    sounds: [
      ['gorger-death', 1, 0.5],
      ['zombie-death', 0.7, 0.6, 1.2],
      ['zombie-death', 0.6, 0.5, 2.6],
      ['body-fall', 0.9, 0.4, 4.4],
    ],
    shake: 0.3,
  },
  'brood-die-burst': {
    sounds: [
      ['gorger-death', 1, 0.6],
      ['hit-flesh', 1, 0.4],
      ['step-water', 1, 0.5, 0.1],
      ['body-fall', 1, 0.45, 1.5],
    ],
    shake: 0.5,
    spray: [90, 0x5e1712, 6],
  },
})
