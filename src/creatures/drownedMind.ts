// The Drowned: somebody the lake kept. It rises by filling the lungs that hang
// outside its back and sinks by emptying them, and it treats the whole of Lady
// Bird Lake as its own. Each attack is told before it lands and each hold can
// be broken; see docs/drowned.md for the numbers and why.
import type { Player, Pos, Vehicle, Zombie } from '../sim'
import type { Arena, Mind } from './arena'
import { begin, passes, roll, type Beast, type Move } from './beast'
import { addCues } from './cues'

export const drownedMoves: Move[] = [
  { name: 'deep', time: 0 }, // out of sight on the bottom
  { name: 'stalk', time: 0 }, // closing in, eyes just under the surface
  { name: 'circle', time: 0 }, // going round its prey, looking it over
  { name: 'under', time: 3.2 }, // beneath a boat, knocking on the hull
  { name: 'hand', time: 1.7 }, // one hand on the gunwale, then the other
  { name: 'board', time: 4.2 }, // half out of the water and over the side
  { name: 'coil', time: 0.85 }, // sinks and gathers: the warning before a lunge
  { name: 'lunge', time: 0.85, hit: [0, 0.85] }, // breaches at where the prey was
  { name: 'drag', time: 5.4 }, // has a swimmer, going down
  { name: 'edge', time: 0 }, // waiting in the shallows by the trail
  { name: 'gather', time: 0.95 }, // sinks at the bank: the warning
  { name: 'bank', time: 0.7, hit: [0, 0.7] }, // throws itself up the bank
  { name: 'crawl', time: 0 }, // hauls itself back to the water
  { name: 'spent', time: 1.7 }, // floundering at the surface after a miss
  { name: 'flee', time: 0 }, // hurt or done: down and away
  { name: 'burst', time: 1.6 }, // a float goes: thrashing on the surface
  { name: 'die-sink', time: 6 }, // empties, and goes down looking up
  { name: 'die-float', time: 6 }, // floats burst: rolls over, face down
]
export const lake = {
  // Heights of its feet; the surface is about zero.
  bottom: -2.5,
  under: -1.66, // eyes a hand's width below the surface
  peer: -1.32,
  up: -1.05,
  aboard: -0.42,
  overRail: -0.05, // a pontoon boat's rail is a good deal higher than a kayak's side
  reach: 30,
  nightReach: 48,
  far: 140, // it drifts toward anybody nearer than this
  swim: 4.3,
  dash: 9.6,
  bankDash: 7,
  bankReach: 4.5,
  lungs: 45, // damage that bursts the floats
  hit: 12,
  bank: 14,
  drown: 6, // a second, after the first
  hold: 5,
  knock: 3,
  swipe: 10,
  claw: 5,
  shake: 28, // damage that shakes it off a boat or a swimmer
  kayak: 3.2, // seconds aboard before a kayak goes over
}
// Regions of its body for wounds.
export const drownedRegions = { head: 0, belly: 1, floats: 2, right: 3, left: 4, tail: 5 }
const burstBits = 3

const swimY = -0.7
const attacking = new Set(['under', 'hand', 'board', 'coil', 'lunge', 'drag', 'gather', 'bank'])
const name = (b: Beast) => drownedMoves[b.move].name
const bearing = (a: { x: number; z: number }, b: { x: number; z: number }) =>
  Math.atan2(b.x - a.x, a.z - b.z)
const range = (a: { x: number; z: number }, b: { x: number; z: number }) =>
  Math.hypot(a.x - b.x, a.z - b.z)
const swing = (from: number, to: number, most: number) => {
  const d = Math.atan2(Math.sin(to - from), Math.cos(to - from))
  return from + Math.max(-most, Math.min(most, d))
}
export const isBurst = (b: Beast) => (b.gone & burstBits) === burstBits
/** Under water, or as good as. */
export const sunk = (m: Pick<Zombie, 'y'>) => m.y < lake.under + 0.12

type Prey = { p: Player; d: number; boat?: Vehicle; gap: number; swimming: boolean }
// Everybody it could go for: in a boat, in the water, or walking by it.
function sense(a: Arena, m: Zombie, players: Player[]) {
  const prey: Prey[] = []
  let lure: Player | undefined,
    best = lake.far
  for (const p of players) {
    if (p.hp <= 0 || p.inside || p.y > 7) continue
    const d = range(p, m)
    if (d > lake.far) continue
    const ride = p.vehicle || p.seat
    const boat = ride ? a.vehicles.find((v) => v.id === ride) : undefined
    const held = p.held?.by === m.id
    if (p.held && !held) continue
    const swimming = !ride && (held || (p.y <= swimY + 0.05 && a.water(p.x, p.z)))
    const afloat = !!boat && boat.y < 0.6 && a.water(boat.x, boat.z)
    const shore = !ride && !swimming && !p.roof && d < 22 && p.y - m.y < 4.6
    if (afloat || swimming || shore)
      prey.push({
        p,
        d,
        boat: afloat ? boat : undefined,
        gap: afloat ? a.gap(boat!, m.x, m.z) : d,
        swimming,
      })
    if (d < best && !p.roof && (!ride || afloat)) {
      best = d
      lure = p
    }
  }
  return { prey, lure }
}

function think(a: Arena, m: Zombie, players: Player[]) {
  const b = m.beast!,
    k = lake,
    dt = a.dt,
    mind = b.mind
  b.t += dt
  mind.cool = Math.max(0, (mind.cool ?? 0) - dt)
  mind.beat = Math.max(0, (mind.beat ?? 0) - dt)
  m.speed = 0
  const night = a.hours % 24 >= 20 || a.hours % 24 < 6
  const flat = isBurst(b),
    wild = m.hp < 42
  b.phase = flat ? 2 : wild ? 1 : 0
  const at = { x: m.x, y: 0.05, z: m.z, id: m.id }
  const go = (move: string, to?: Pos) => {
    begin(b, drownedMoves, move, b.aim, to)
    mind.hurt = 0
  }
  // It lets out its air to sink, and that comes up: all there is to say it is coming.
  const dive = (move: string, to?: Pos) => {
    go(move, to)
    if (move === 'coil' || move === 'gather') a.cue('drowned-sink', at)
  }
  const flee = (rest: number) => {
    go('flee')
    mind.cool = rest
  }
  // With its floats burst it cannot sink, and labours along the surface.
  const level = (y: number, rate = 1.5) => {
    const to = flat ? Math.max(y, k.up) : y
    m.y += Math.max(-rate * dt, Math.min(rate * dt, to - m.y))
  }
  // It goes only where there is water; along the shore it slides.
  const swim = (yaw: number, speed: number) => {
    m.speed = speed * a.temper * (flat ? 0.62 : 1)
    const s = m.speed * dt,
      dx = Math.sin(yaw) * s,
      dz = -Math.cos(yaw) * s
    if (a.water(m.x + dx, m.z + dz)) {
      m.x += dx
      m.z += dz
    } else if (a.water(m.x + dx, m.z)) m.x += dx
    else if (a.water(m.x, m.z + dz)) m.z += dz
    else m.speed = 0
    if (m.y > -2.2 && a.tick % 24 === 0 && m.speed > 1) a.cue('drowned-swim', at)
  }

  const now = name(b)
  // Out of the water it can only haul itself back, eyes on the bank.
  if (now === 'crawl') {
    if (a.water(m.x, m.z)) {
      a.cue('drowned-splash', at)
      flee(7)
      return true
    }
    const back = b.to ? bearing(m, b.to) : m.yaw + Math.PI
    m.speed = 1.15
    m.x += Math.sin(back) * m.speed * dt
    m.z -= Math.cos(back) * m.speed * dt
    m.y = a.ground(m.x, m.z, m.y)
    m.yaw = back + Math.PI
    if (a.tick % 50 === 0) a.cue('drowned-haul', { ...at, y: m.y })
    return true
  }

  const reach = night ? k.nightReach : k.reach
  const { prey: all, lure } = sense(a, m, players)
  let prey = all.find((q) => q.p.id === b.aim && q.d < reach * 1.25)
  if (!prey) {
    if (now === 'drag') {
      const p = a.find(b.aim).player
      if (p?.held?.by === m.id) a.release(p)
    }
    prey = all.filter((q) => q.d < reach).sort((x, y) => x.d - y.d)[0]
    if (prey) b.aim = prey.p.id
    else delete b.aim
    if (now === 'bank') {
      go('crawl', b.to)
      return true
    }
    if (!prey) {
      if (now !== 'deep') go('deep')
      level(k.bottom, 1)
      // Along the bottom toward whoever is near the lake.
      if (lure && range(lure, m) > 12) {
        m.yaw = swing(m.yaw, bearing(m, lure), 0.8 * dt)
        swim(m.yaw, night ? 1.7 : 1.1)
      }
      return true
    }
    if (now === 'drag') flee(6)
  }
  m.alert = Math.max(m.alert, 5)
  const { p, d, boat, gap, swimming } = prey,
    yaw = bearing(m, p),
    afloat = !!boat || swimming
  // One of them goes in at a time for each person; the rest circle.
  const mine = !a.awake.some(
    (o) =>
      o !== m &&
      o.kind === 'drowned' &&
      o.hp > 0 &&
      o.beast &&
      o.beast.aim === b.aim &&
      attacking.has(name(o.beast))
  )
  const side = b.seed & 1 ? 1 : -1

  switch (name(b)) {
    case 'deep':
      go('stalk')
      a.cue('drowned-breath', at)
      a.rouse(m, p, 5)
      break
    case 'stalk':
      level(k.under)
      m.yaw = swing(m.yaw, yaw, 2.4 * dt)
      swim(m.yaw, k.swim)
      if (afloat) {
        if (gap < 7.5) go('circle')
      } else if (!a.water(m.x + Math.sin(yaw) * 1.2, m.z - Math.cos(yaw) * 1.2)) go('edge')
      break
    case 'circle': {
      // Eyes out for the first look, then down to a dark shape and a wake.
      level(b.t < 1.3 ? k.peer : k.under, 0.9)
      const ring = boat ? 6.2 : 5.4,
        off = Math.max(-0.9, Math.min(0.9, (d - ring) * 0.45)),
        path = yaw + side * (Math.PI / 2 - off)
      swim(path, k.swim * 0.82)
      m.yaw = swing(m.yaw, path, 3 * dt)
      if (passes(b, dt, dt)) mind.wait = ((wild ? 1.2 : 1.9) + 1.8 * roll(b)) * (boat ? 1.35 : 1)
      if (!afloat || d > 14) go('stalk')
      else if (b.t > (mind.wait ?? 3) && !mind.cool && mine && (boat || d < 6.2))
        dive(boat ? (roll(b) < 0.4 && !flat ? 'under' : 'hand') : 'coil', p)
      break
    }
    case 'under': {
      // Straight beneath the hull: a shape, one knock, and out the far side.
      level(k.under - 0.35, 2)
      if (b.t < 0.1) {
        m.yaw = yaw
        mind.knocked = 0
      }
      swim(m.yaw, k.swim * 1.45)
      if (boat && gap < 0.2 && !mind.knocked && b.t > 0.2) {
        mind.knocked = 1
        a.cue('drowned-knock', { x: boat.x, y: 0.2, z: boat.z, id: m.id })
        a.wreck(boat, k.knock, p)
      }
      if (b.t > 3.2 || !boat || (mind.knocked && gap > 3)) {
        go('circle')
        mind.cool = 1.2
      }
      break
    }
    case 'hand':
      if (!boat) {
        go('circle')
        break
      }
      m.yaw = swing(m.yaw, yaw, 6 * dt)
      if (gap > 0.55) {
        level(k.under)
        swim(yaw, k.swim * 1.25)
        b.t = 0
        // A boat under way simply leaves it behind.
        mind.chase = (mind.chase ?? 0) + dt
        if (mind.chase > 5) {
          mind.chase = 0
          go('circle')
          mind.cool = 2
        }
        break
      }
      mind.chase = 0
      level(k.peer + 0.1)
      if (b.t < dt * 1.5) a.cue('drowned-hand', at)
      if ((mind.hurt ?? 0) > k.shake * 0.6) flee(7)
      else if (b.t > drownedMoves[b.move].time * (wild ? 0.75 : 1)) {
        go('board')
        a.cue('drowned-breach', at)
      }
      break
    case 'board': {
      if (!boat || gap > 1.3 || Math.abs(boat.speed) > 4.5) {
        go('spent')
        break
      }
      m.yaw = swing(m.yaw, yaw, 4 * dt)
      level(boat.name === 'Kayak' ? k.aboard : k.overRail, 1.6)
      if ((mind.hurt ?? 0) > k.shake) {
        a.cue('drowned-splash', at)
        flee(8)
        break
      }
      // Two swipes, each with the arm drawn back first.
      if (passes(b, 0.8, dt) || passes(b, 2.15, dt)) a.cue('drowned-draw', { x: m.x, y: m.y + 1.5, z: m.z, id: m.id })
      if (passes(b, 1.55, dt) || passes(b, 2.85, dt)) {
        a.cue('drowned-swipe', { x: p.x, y: 0.6, z: p.z, id: m.id })
        a.wreck(boat, k.swipe, p)
        if (d < 2.4) a.hurt(p, k.claw, m)
      }
      if (boat.name === 'Kayak' && boat.hp > 0 && b.t > k.kayak) {
        a.capsize(boat, p)
        a.cue('drowned-splash', at)
        flee(5)
      } else if (b.t > drownedMoves[b.move].time) flee(6)
      break
    }
    case 'coil':
      // It stops, sinks a little and draws back. The aim is fixed at the end.
      level(k.under - 0.25, 1.2)
      // It goes for where its prey is headed: change course as it sinks, and it misses.
      if (mind.px !== undefined && b.t > dt * 1.5) {
        const ahead = Math.min(0.75, d / k.dash) / dt
        m.yaw = swing(m.yaw, bearing(m, { x: p.x + (p.x - mind.px) * ahead, z: p.z + (p.z - mind.pz) * ahead }), 3.5 * dt)
      }
      mind.px = p.x
      mind.pz = p.z
      // Keeps up with somebody swimming away until it gathers itself.
      if (b.t < 0.5 && d > 4.5) swim(yaw, k.swim * 0.8)
      if (!afloat) go('stalk')
      else if (b.t > drownedMoves[b.move].time * (wild ? 0.8 : 1)) {
        go('lunge', { x: m.x + Math.sin(m.yaw) * 7, y: 0, z: m.z - Math.cos(m.yaw) * 7 })
        a.cue('drowned-breach', at)
      }
      break
    case 'lunge':
      level(k.up + 0.35, 5)
      swim(m.yaw, k.dash)
      if (swimming && d < 1.25) {
        a.hurt(p, k.hit, m)
        // Burst floats cannot take anybody down.
        if (flat) flee(5)
        else {
          go('drag')
          mind.loose = 0
          a.cue('drowned-grab', at)
        }
      } else if (b.t > drownedMoves[b.move].time) go('spent')
      break
    case 'drag': {
      // Down and away. Fighting, a few shots or five seconds breaks the hold,
      // and then they come up over a third of a second.
      const hold = (y: number) =>
        a.hold(p, m, { x: m.x + Math.sin(m.yaw) * 0.75, y, z: m.z - Math.cos(m.yaw) * 0.75 })
      if (mind.loose) {
        mind.loose += dt
        if (p.held) p.held.grip = 0.99
        if (mind.loose > 0.35 || p.held?.by !== m.id) {
          a.release(p)
          mind.loose = 0
          flee(wild ? 3.5 : 5)
        } else hold(p.y + (swimY - p.y) * Math.min(1, (mind.loose / 0.35) * 0.4))
        break
      }
      level(k.bottom + 0.55, 1.1)
      swim(m.yaw, 0.8)
      if (!swimming) {
        flee(6)
        break
      }
      hold(swimY - 1.15 * Math.min(1, b.t / 0.9))
      if ((p.held?.grip ?? 0) >= 1 || (mind.hurt ?? 0) > k.shake || b.t > k.hold) {
        mind.loose = dt
        a.cue('drowned-loose', at)
      } else if (b.t > 1 && !mind.beat) {
        mind.beat = 0.5
        if ((mind.air = mind.air ? 0 : 1)) a.cue('drowned-air', at)
        a.hurt(p, k.drown / 2, m, 'drowning')
      }
      break
    }
    case 'edge':
      // By a dock or the trail: two lights in the shallows, watching.
      m.yaw = swing(m.yaw, yaw, 2 * dt)
      level(k.peer - 0.12, 0.7)
      if (afloat || d > 14) go('stalk')
      else if (d < k.bankReach + 0.6 && !mind.cool && mine && !p.vehicle) {
        dive('gather')
      } else if (d > 3) swim(yaw + 0.9 * side, 0.7) // keeps level with them
      break
    case 'gather':
      level(k.peer - 0.45, 1.4)
      m.yaw = swing(m.yaw, yaw, 3 * dt)
      if (afloat) go('stalk')
      else if (b.t > drownedMoves[b.move].time) {
        go('bank', { x: m.x, y: m.y, z: m.z })
        a.cue('drowned-breach', at)
      }
      break
    case 'bank': {
      const s = k.bankDash * dt,
        x = m.x + Math.sin(m.yaw) * s,
        z = m.z - Math.cos(m.yaw) * s,
        wet = a.water(x, z),
        g = wet ? k.up : a.ground(x, z, m.y + 1)
      m.speed = k.bankDash
      // Not up a wall, a steep bank or a dock.
      const from = a.water(m.x, m.z) ? -0.9 : a.ground(m.x, m.z, m.y + 1)
      const free = g - from < (from < -0.5 ? 2 : 0.5) && !a.blocked(x, z, 0.4)
      if (free) {
        m.x = x
        m.z = z
        m.y += Math.max(-9 * dt, Math.min(9 * dt, g - m.y))
      }
      const hit = !boat && d < 1.35 && Math.abs(p.y - m.y) < 1.8
      if (hit) {
        a.hurt(p, k.bank, m)
        a.fling(p, Math.sin(m.yaw) * 4, -Math.cos(m.yaw) * 4)
      }
      if (hit || !free || b.t > drownedMoves[b.move].time) {
        go('crawl', b.to)
        a.cue('drowned-bank', { ...at, y: m.y })
      }
      break
    }
    case 'spent':
      level(k.up, 1.5)
      m.yaw = swing(m.yaw, yaw, 1.2 * dt)
      if (b.t > drownedMoves[b.move].time) flee(3)
      break
    case 'burst':
      level(k.up, 2)
      if (b.t > drownedMoves[b.move].time) flee(3)
      break
    case 'flee': {
      level(k.bottom, 1.6)
      m.yaw = swing(m.yaw, yaw + Math.PI + 0.5 * side, 3 * dt)
      if (d < 16) swim(m.yaw, k.swim * 1.1)
      if (b.t > 2.5 && mind.cool < 2.5) go('stalk')
      break
    }
    default:
      go('stalk')
  }
  return true
}

export const drowned: Mind = {
  moves: drownedMoves,
  think,
  hull: (m) => {
    const move = m.beast ? name(m.beast) : ''
    // Hauled out on the bank it lies along the ground.
    return move === 'bank' || move === 'crawl'
      ? { height: 0.85, girth: 0.62 }
      : { height: 1.72, girth: 0.42 }
  },
  part(m, at) {
    const ahead = (at.x - m.x) * Math.sin(m.yaw) - (at.z - m.z) * Math.cos(m.yaw),
      y = at.y - m.y
    const move = m.beast ? name(m.beast) : ''
    if (move === 'bank' || move === 'crawl') return ahead > 0.3 ? 'head' : y > 0.5 ? 'floats' : 'torso'
    if (y > 1.4) return 'head'
    if (ahead < -0.06 && y > 0.8) return 'floats'
    return y < 0.7 ? 'leg' : 'torso'
  },
  struck(a, m, { damage, part, by }) {
    const b = m.beast!
    b.mind.hurt = (b.mind.hurt ?? 0) + damage
    const r = drownedRegions
    const region =
      part === 'head'
        ? r.head
        : part === 'floats'
          ? r.floats
          : part === 'leg'
            ? r.tail
            : part === 'blast'
              ? r.belly
              : b.seed & 4
                ? r.right
                : r.belly
    const dealt = damage * (part === 'head' ? 2 : part === 'leg' ? 0.8 : part === 'floats' ? 1.25 : 1)
    b.wounds[region] = Math.min(
      1,
      b.wounds[region] + (region === r.floats ? damage / lake.lungs : dealt / 90)
    )
    if (part === 'blast') b.wounds[r.floats] = Math.min(1, b.wounds[r.floats] + damage / 80)
    if (b.wounds[r.floats] >= 1 && !isBurst(b)) {
      b.gone |= burstBits
      a.cue('drowned-burst', { x: m.x, y: m.y + 1.2, z: m.z, id: m.id })
      if (by.held?.by === m.id) a.release(by)
      if (!a.water(m.x, m.z)) return dealt
      begin(b, drownedMoves, 'burst', b.aim)
    }
    return dealt
  },
  died(a, m) {
    const b = m.beast!
    for (const p of a.players) if (p.held?.by === m.id) a.release(p)
    begin(b, drownedMoves, isBurst(b) || !a.water(m.x, m.z) ? 'die-float' : 'die-sink')
    a.cue('drowned-death', { x: m.x, y: 0.1, z: m.z, id: m.id })
  },
}

// Recordings already in the game, layered and slowed.
addCues({
  'drowned-swim': { sounds: [['step-water', 0.35, 0.62]], every: 0.5 },
  // The breath that fills the floats: the first thing anybody hears of it.
  'drowned-breath': {
    sounds: [
      ['wing-wind', 0.5, 1.7],
      ['zombie-growl', 0.4, 0.5, 0.35],
    ],
    every: 3,
  },
  'drowned-sink': {
    sounds: [
      ['beast-bubbles', 0.9, 0.92],
      ['zombie-growl', 0.5, 0.5, 0.1],
    ],
    spray: [10, 0xb9cfcb, 1.6],
  },
  'drowned-air': { sounds: [['beast-bubbles', 0.7, 1.05]] },
  'drowned-draw': {
    sounds: [
      ['beast-gargle', 1.1, 0.7],
      ['beast-gargle', 0.9, 0.85, 0.35],
      ['step-water', 0.5, 0.8, 0.05],
    ],
  },
  'drowned-knock': {
    sounds: [
      ['hit-blunt', 0.9, 0.5],
      ['body-fall', 0.6, 0.6, 0.05],
    ],
    shake: 0.12,
  },
  'drowned-hand': {
    sounds: [
      ['hit-flesh', 0.7, 0.6],
      ['step-water', 0.6, 0.9],
      ['zombie-growl', 0.4, 0.55, 0.5],
    ],
  },
  'drowned-breach': {
    sounds: [
      ['step-water', 1, 0.5],
      ['zombie-attack', 0.9, 0.62],
      ['body-fall', 0.5, 0.8, 0.1],
    ],
    spray: [40, 0xb9cfcb, 4],
    startle: 40,
  },
  'drowned-swipe': {
    sounds: [
      ['swing', 0.9, 0.7],
      ['crash-bump', 0.45, 0.8, 0.08],
    ],
  },
  'drowned-grab': {
    sounds: [
      ['zombie-attack', 1, 0.55],
      ['step-water', 1, 0.55],
    ],
    shake: 0.2,
    spray: [50, 0xb9cfcb, 4],
  },
  'drowned-loose': {
    sounds: [
      ['step-water', 0.9, 0.7],
      ['zombie-growl', 0.7, 0.6],
    ],
  },
  'drowned-splash': {
    sounds: [
      ['step-water', 1, 0.5],
      ['body-fall', 0.6, 0.6],
    ],
    spray: [60, 0xb9cfcb, 4.5],
  },
  'drowned-haul': {
    sounds: [
      ['hit-flesh', 0.4, 0.5],
      ['step-water', 0.3, 0.7],
    ],
  },
  'drowned-bank': {
    sounds: [
      ['body-fall', 1, 0.6],
      ['hit-flesh', 0.7, 0.6],
    ],
    shake: 0.15,
  },
  'drowned-burst': {
    sounds: [
      ['hit-flesh', 1, 0.7],
      ['wing-wind', 0.9, 2.2],
      ['zombie-attack', 0.9, 0.7, 0.1],
    ],
    spray: [36, 0x6b1512, 3],
  },
  'drowned-death': {
    sounds: [
      ['wing-wind', 0.7, 1.4],
      ['zombie-death', 0.9, 0.55],
      ['step-water', 0.8, 0.5, 0.6],
    ],
  },
})
