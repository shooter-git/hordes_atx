// A Brood's crawler: the upper half of a grown man or woman, born wet and
// folded, walking on its hands and on the ends of its own opened ribs. Some go
// straight for whoever is there; some climb to the web and wait to drop.
import type { Player, Zombie } from '../sim'
import type { Arena, Mind } from './arena'
import { begin, roll, type Beast, type Move } from './beast'
import { nest } from './broodMind'
import { addCues } from './cues'

export const broodlingMoves: Move[] = [
  { name: 'unfold', time: 1.6 },
  { name: 'hunt', time: 0 }, // the ordinary walker's chase, at its own pace
  { name: 'climb', time: 0 },
  { name: 'hang', time: 0 },
  { name: 'shake', time: 0.9 }, // about to let go: grit falls first
  { name: 'fall', time: 0 },
  { name: 'land', time: 0.7 },
  { name: 'die-curl', time: 1.4 },
]
export const broodling = {
  pace: 2.15,
  rise: 1.7,
  crawl: 1.4,
  under: 2.4,
  hit: 10,
  climbs: 0.45,
  hang: 0.62,
}

const moves = broodlingMoves
const name = (b: Beast) => moves[b.move].name
export const aloft = (m: Zombie) =>
  !!m.beast && ['climb', 'hang', 'shake', 'fall'].includes(name(m.beast))

function think(a: Arena, m: Zombie, players: Player[]) {
  const b = m.beast!,
    mind = b.mind,
    dt = a.dt,
    room = a.room(m.inside)
  b.t += dt
  // It does not outlive the Brood while they share a room.
  const mother = a.awake.find((o) => o.id === m.mother)
  if (mother && mother.hp <= 0 && mother.inside === m.inside && mother.inside) {
    mind.last ??= 0.6 + 3.6 * roll(b)
    if (mother.dead > mind.last) {
      a.slay(m)
      begin(b, moves, 'die-curl')
      return true
    }
  }
  const now = name(b),
    guests = players.filter((p) => p.hp > 0 && p.inside === m.inside)
  const near = guests.sort(
      (p, q) => Math.hypot(p.x - m.x, p.z - m.z) - Math.hypot(q.x - m.x, q.z - m.z)
    )[0],
    d = near ? Math.hypot(near.x - m.x, near.z - m.z) : Infinity
  if (now === 'unfold') {
    m.speed = 0
    if (b.t < 1.6) return true
    // Nearly half go up the wall, unless somebody is already in reach.
    if (room && m.inside && d > 4 && roll(b) < broodling.climbs)
      begin(b, moves, 'climb', undefined, {
        x: room.x + (roll(b) - 0.5) * room.w * 0.66,
        y: 0,
        z: room.z + room.d * (-0.1 + 0.45 * roll(b)),
      })
    else begin(b, moves, 'hunt')
    return true
  }
  if (now === 'hunt' || !room) return false
  m.speed = 0
  const top = room.y + nest.ceiling - broodling.hang,
    to = b.to
  if (now === 'climb' && to) {
    // To the nearer side wall, up it, then out across the web.
    const wall = room.x + Math.sign(m.x - room.x || 1) * (room.w / 2 - 0.4)
    if (!mind.wall && Math.abs(m.x - wall) > 0.12) {
      m.speed = broodling.pace
      m.yaw = wall > m.x ? Math.PI / 2 : -Math.PI / 2
      a.walk(m, Math.sign(wall - m.x) * m.speed * dt, 0)
    } else if (m.y < top) {
      mind.wall = 1
      m.speed = broodling.rise
      m.yaw = wall > room.x ? Math.PI / 2 : -Math.PI / 2
      m.y = Math.min(top, m.y + broodling.rise * dt)
    } else {
      const dx = to.x - m.x,
        dz = to.z - m.z,
        e = Math.hypot(dx, dz)
      if (e < 0.1) begin(b, moves, 'hang')
      else {
        m.speed = broodling.crawl
        m.x += (dx / e) * m.speed * dt
        m.z += (dz / e) * m.speed * dt
        m.yaw = Math.atan2(dx, -dz)
      }
    }
  } else if (now === 'hang') {
    if (near) m.yaw = Math.atan2(near.x - m.x, m.z - near.z)
    // Somebody beneath it, or the call to go out into the street.
    if (d < broodling.under || (m.alert && !guests.length)) {
      begin(b, moves, 'shake', near?.id)
      a.cue('broodling-shake', m)
    }
  } else if (now === 'shake') {
    if (b.t > 0.9) begin(b, moves, 'fall')
  } else if (now === 'fall') {
    mind.wall = 0
    m.y -= 14 * b.t * dt
    const floor = a.floor(room, m.z)
    if (m.y <= floor) {
      m.y = floor
      begin(b, moves, 'land')
      a.cue('broodling-land', m)
      for (const p of guests)
        if (Math.hypot(p.x - m.x, p.z - m.z) < 0.95 && !p.vehicle && !p.seat) a.hurt(p, broodling.hit, m)
    }
  } else if (now === 'land') {
    if (b.t > 0.7) begin(b, moves, 'hunt')
  }
  return true
}

export const broodlingMind: Mind = {
  moves,
  think,
  pace: broodling.pace,
  struck(a, m, { damage, part }) {
    const b = m.beast
    // Shot off the web, it falls.
    if (b && ['climb', 'hang', 'shake'].includes(name(b)) && b.mind.wall) begin(b, moves, 'fall')
    if (b)
      b.wounds[part === 'head' ? 0 : 1] = Math.min(1, b.wounds[part === 'head' ? 0 : 1] + damage / 100)
    return damage * (part === 'head' ? 2 : part === 'leg' ? 0.8 : 1)
  },
  died(a, m) {
    // From the web it comes down with everything loose.
    const room = a.room(m.inside)
    if (room) m.y = a.floor(room, m.z)
    begin(m.beast!, moves, 'die-curl')
  },
}
addCues({
  'broodling-shake': {
    sounds: [
      ['zombie-growl', 0.8, 1.3],
      ['gorger-crunch', 0.4, 1.2],
    ],
    dust: [6, 0.5],
  },
  'broodling-land': {
    sounds: [
      ['body-fall', 0.9, 0.9],
      ['hit-flesh', 0.6, 0.7],
    ],
    shake: 0.1,
  },
})
