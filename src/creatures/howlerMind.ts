import type { Player, Pos, Zombie } from '../sim'
import type { Arena, Mind } from './arena'
import { begin, every, makeBeast, passes, roll, type Beast, type Move } from './beast'
import { addCues } from './cues'
import { howlerTiming as at } from './howlerTiming'

// The Howler is deaf, and is the voice of everything else. It stays at the back
// of the crowd and conducts: it fills two lungs that have come out through its
// back, which takes long enough to see and to stop, and then one of four calls
// goes out with a gesture that says which. Burst a lung while it is full and the
// call dies in its throat, and everything listening loses its place.
// See docs/howler.md.

export const howlerTune = {
  hp: 320,
  /** How near it sees you, and how far each call carries. */
  sight: 45,
  reach: 300,
  /** The distance it likes to keep, and what counts as cornered. */
  keep: [19, 36],
  cornered: 5.5,
  pace: [1.4, 5.2],
  /** Seconds between calls. */
  rest: [11, 17],
  shriek: { reach: 8.5, seconds: 4, rest: 9 },
  lash: { reach: 3.2, hit: 14 },
  clutch: { reach: 1.7, hit: 11 },
  /** Damage that bursts a full lung, or the whole of it at once. */
  lung: 75,
  burst: 115,
  /** How far off the crowd is knocked out of step when a call is cut short. */
  hush: 70,
  /** The orchestra: those near enough to turn and face it as it fills. */
  choir: 45,
}
const k = howlerTune
/** phase: 0 waiting, 1 performing, 2 cornered or with nothing left to call with. */
export const stage = { calm: 0, perform: 1, cornered: 2 } as const

export const howlerMoves: readonly Move[] = [
  { name: 'idle', time: 0 },
  { name: 'walk', time: 0 },
  { name: 'run', time: 0 },
  { name: 'hum', time: at.hum },
  { name: 'alert', time: at.alert },
  { name: 'swell', time: at.swell },
  { name: 'gather', time: at.call },
  { name: 'hunt', time: at.call },
  { name: 'scatter', time: at.call },
  { name: 'send', time: at.call },
  { name: 'shriek', time: at.shriek, hit: [0.63, 1.15] },
  { name: 'lash', time: at.lash, hit: [0.72, 0.8] },
  { name: 'clutch', time: at.clutch, hit: [0.46, 0.6] },
  { name: 'stagger', time: at.stagger },
  { name: 'burst', time: at.burst },
  { name: 'dieDeflating', time: at.dieDeflating },
  { name: 'dieBursting', time: at.dieBursting },
]
export const calls = ['gather', 'hunt', 'scatter', 'send'] as const
const calling = new Set<string>(calls)
const named = (b: Beast) => howlerMoves[b.move].name
const bound = new Set<string>([...calls, 'alert', 'swell', 'shriek', 'lash', 'clutch', 'stagger', 'burst'])

addCues({
  // Two breaths, as the lungs fill (swell in howlerMoves.ts): half way, and then the rest.
  'howler-breath': { sounds: [['beast-breath', 0.6, 0.95, 0.16], ['beast-breath', 0.85, 0.72, 0.72], ['beast-stretch', 0.45, 0.8, 0.6], ['zombie-growl', 0.45, 0.45, 0.2], ['bolt', 0.2, 0.5, 0.75]] },
  // Four calls from one recording: long and low, straight at you, broken, and thrown.
  'howler-gather': { sounds: [['howl', 1, 0.62], ['howl', 0.5, 0.93, 0.35]], startle: 60, shake: 0.35 },
  'howler-hunt': { sounds: [['howl', 1, 0.98], ['howl', 0.55, 1.47, 0.02]], startle: 60, shake: 0.35 },
  'howler-scatter': { sounds: [['howl', 0.9, 1.3], ['howl', 0.8, 1.05, 0.32], ['howl', 0.8, 1.36, 0.62]], startle: 60, shake: 0.35 },
  'howler-send': { sounds: [['howl', 0.9, 0.78], ['howl', 0.8, 1.22, 0.55]], startle: 60, shake: 0.35 },
  'howler-gasp': { sounds: [['beast-breath', 0.85, 1.08], ['beast-stretch', 0.4, 1.3, 0.05]] },
  // src/audio.ts dulls what you hear after this one, for a few seconds.
  'howler-shriek': { sounds: [['howl', 1, 1.7], ['glass', 0.35, 0.9, 0.05]], startle: 40, shake: 0.7 },
  // Cut off: the air goes, the strings let go one by one, and then nothing.
  'howler-cut': { sounds: [['hit-flesh', 1, 0.5], ['fire', 0.8, 1.5], ['bolt', 0.5, 0.9, 0.08], ['bolt', 0.45, 0.7, 0.2], ['bolt', 0.4, 0.5, 0.37]], spray: [26, 0x6d1016, 4.5] },
  // The microphone goes round its head on the cable, and then comes down.
  'howler-swing': { sounds: [['zombie-snarl', 0.7, 0.85], ['beast-rush', 0.4, 0.6, 0.06], ['beast-rush', 0.5, 0.7, 0.27], ['beast-rush', 0.6, 0.82, 0.45]] },
  'howler-lash': { sounds: [['beast-rush', 1, 0.85], ['swing', 0.7, 0.8]] },
  'howler-reach': { sounds: [['zombie-snarl', 1, 0.7], ['beast-stretch', 0.5, 1.2]] },
  'howler-clutch': { sounds: [['beast-rush', 0.8, 1.1], ['zombie-snap', 0.8, 0.8, 0.04]] },
  'howler-hit': { sounds: [['hit-blunt', 1, 1.1], ['casing', 0.4, 0.5]] },
  'howler-hurt': { sounds: [['zombie-growl', 0.9, 1.5]], every: 0.6 },
  'howler-step': { sounds: [['step', 0.35, 1]], every: 0.2 },
  'howler-death': { sounds: [['howl', 0.55, 0.5], ['body-fall', 0.8, 1, 2.6]] },
  'howler-end': { sounds: [['explosion', 0.3, 1.7], ['hit-flesh', 1, 0.6], ['bolt', 0.6, 0.6, 0.08], ['bolt', 0.5, 0.45, 0.22], ['body-fall', 0.9, 0.9, 0.75]], spray: [40, 0x6d1016, 5.5], shake: 0.4 },
})

const into = (yaw: number) => [Math.sin(yaw), -Math.cos(yaw)] as const
const toward = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.atan2(b.x - a.x, a.z - b.z)
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const flat = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z)
const play = (b: Beast, name: string, aim?: string) => {
  if (named(b) !== name) begin(b, howlerMoves, name, aim)
  else b.aim = aim
}
const voiceless = (b: Beast) => b.wounds[2] >= 1 && b.wounds[3] >= 1

type Mark = { p: Player; at: Pos; d: number }
function mark(a: Arena, m: Zombie, players: Player[]): Mark | undefined {
  let best: Mark | undefined
  for (const p of players) {
    if (p.hp <= 0 || p.inside) continue
    const v = p.vehicle || p.seat ? a.vehicles.find((c) => c.id === (p.vehicle || p.seat)) : undefined
    const spot = v ?? p,
      d = flat(spot, m)
    if (!best || d < best.d) best = { p, at: { x: spot.x, y: spot.y, z: spot.z }, d }
  }
  return best
}
const sees = (a: Arena, m: Zombie, t: Mark) => a.visible({ x: m.x, y: m.y + 1.6, z: m.z }, { x: t.at.x, y: t.at.y + 1.5, z: t.at.z })
function face(m: Zombie, a: Arena, yaw: number, rate = 5) {
  m.yaw = turn(m.yaw + Math.max(-a.dt * rate, Math.min(a.dt * rate, turn(yaw - m.yaw))))
}
function walk(a: Arena, m: Zombie, yaw: number, pace: number, facing = yaw) {
  const b = m.beast!
  face(m, a, facing)
  m.speed = (k.pace[0] + (k.pace[1] - k.pace[0]) * pace) * a.temper * (1 - 0.35 * b.wounds[5]) * (m.hit ? 0.5 : 1)
  play(b, pace > 0.4 ? 'run' : 'walk', b.aim)
  const [u, v] = into(yaw),
    got = a.walk(m, u * m.speed * a.dt, v * m.speed * a.dt)
  m.speed *= got
  return got
}

export const howlerMind: Mind = {
  moves: howlerMoves,
  hull: (m) => (m.hp <= 0 ? { height: 0.5, girth: 0.5 } : { height: 1.95, girth: 0.36 }),
  part(m, q) {
    const [u, v] = into(m.yaw),
      x = q.x - m.x,
      z = q.z - m.z,
      y = q.y - m.y
    const ahead = x * u + z * v,
      right = -x * v + z * u,
      full = named(m.beast ?? makeBeast('')) === 'swell' || calling.has(named(m.beast ?? makeBeast('')))
    // Full, the lungs stand above its shoulders, and can be hit from the front.
    if (y > 1.52 && (full ? Math.abs(right) > 0.12 : ahead < -0.06)) return right < 0 ? 'left lung' : 'right lung'
    if (y > 1.2 && ahead < -0.1) return right < 0 ? 'left lung' : 'right lung'
    if (y > 1.62) return 'head'
    if (y < 0.85) return 'leg'
    return Math.abs(right) > 0.26 ? 'arm' : 'torso'
  },
  struck(a, m, { damage, part, by }) {
    const b = (m.beast ??= makeBeast(m.id)),
      n = b.mind
    const region = part === 'head' ? 0 : part === 'left lung' ? 2 : part === 'right lung' ? 3 : part.endsWith('arm') ? 4 : part.endsWith('leg') ? 5 : 1
    const d = damage * [1.8, 1.15, 1, 1, 0.75, 0.75][region]
    const move = named(b),
      full = move === 'swell' ? b.t > 0.35 : calling.has(move) && b.t < 1.7
    const lung = region === 2 || region === 3
    // Outside a call a lung is slack, and hard to burst.
    if (!lung || !full) b.wounds[region] = Math.min(lung ? 0.9 : 1, b.wounds[region] + d / (lung ? 340 : region > 3 ? 150 : 270))
    m.alert = Math.max(m.alert, 15)
    n.saw = Math.max(n.saw ?? 0, 6)
    Object.assign(n, { lx: by.x, ly: by.y, lz: by.z })
    a.cue('howler-hurt', m)
    n.sum = (n.sum ?? 0) + d
    if (full) {
      n.load = (n.load ?? 0) + (lung ? d * (k.burst / k.lung) : d)
      if (n.load >= k.burst && m.hp > d) {
        // The nearer lung goes, or whichever is left.
        const side = lung && b.wounds[region] < 1 ? region : b.wounds[2] < 1 ? 2 : 3
        b.wounds[side] = 1
        n.load = 0
        begin(b, howlerMoves, 'burst', by.id)
        a.cue('howler-cut', { x: m.x, y: m.y + 1.7, z: m.z, id: m.id })
        hush(a, m)
        n.rest = k.rest[0]
      }
    } else if (n.sum > 95 && !(n.calm > a.tick) && !bound.has(move)) {
      n.sum = 0
      n.calm = a.tick + 180
      begin(b, howlerMoves, 'stagger', by.id)
    }
    return d
  },
  died(a, m) {
    const b = m.beast!,
      move = named(b),
      loud = move === 'swell' || calling.has(move) || move === 'shriek'
    begin(b, howlerMoves, loud ? 'dieBursting' : 'dieDeflating')
    if (loud) {
      b.gone |= 1
      b.wounds[1] = b.wounds[2] = b.wounds[3] = 1
      hush(a, m)
    }
    a.cue(loud ? 'howler-end' : 'howler-death', { x: m.x, y: m.y + 1.3, z: m.z, id: m.id })
  },
  think(a, m, players) {
    if (m.inside) return false
    const b = m.beast!,
      n = b.mind
    b.t += a.dt
    n.rest = Math.max(0, (n.rest ?? 0) - a.dt)
    n.hoarse = Math.max(0, (n.hoarse ?? 0) - a.dt)
    n.sum = Math.max(0, (n.sum ?? 0) - a.dt * 70)
    if (n.rest) m.shout = n.rest
    else delete m.shout
    const t = mark(a, m, players)
    if (!t || t.d > 330) {
      m.speed = 0
      return true
    }
    const move = named(b),
      time = howlerMoves[b.move].time
    if (move === 'swell') {
      if (b.t < time) return fill(a, m, t), true
      return call(a, m, t), true
    }
    if (bound.has(move) && b.t < time) return act(a, m, t, move), true
    if (time && b.t >= time) begin(b, howlerMoves, 'idle')

    if (every(b, a.tick, 5) && (n.sees = t.d < k.sight && sees(a, m, t) ? 1 : 0)) {
      n.saw = 20
      Object.assign(n, { lx: t.at.x, ly: t.at.y, lz: t.at.z, last: a.tick })
    } else if (!(n.saw && t.d < 75 && (t.p.roof !== m.roof || Math.abs(t.at.y - m.y) > 1.8) && a.route(m, t.p))) n.saw = Math.max(0, (n.saw ?? 0) - a.dt)
    if (!n.saw) return wait(a, m), true
    m.alert = Math.max(m.alert, 2)
    if (voiceless(b)) return desperate(a, m, t), true
    // The song first: everything else is keeping alive to sing the next.
    if (!n.rest && t.d > k.cornered && (n.sees || a.tick - (n.last ?? 0) > 150)) return swell(a, m, t), true
    keep(a, m, t)
    return true
  },
}

function wait(a: Arena, m: Zombie) {
  const b = m.beast!,
    n = b.mind
  b.phase = stage.calm
  // It hears nothing: what wakes the others tells it nothing.
  m.alert = 0
  if (named(b) === 'hum') return void (m.speed = 0)
  if (named(b) === 'idle' && roll(b) < a.dt / 12) {
    m.speed = 0
    return begin(b, howlerMoves, 'hum')
  }
  // It drifts, slowly, to wherever the crowd is thickest.
  if (!n.wander || a.tick > n.wander) {
    n.wander = a.tick + 60 * (6 + roll(b) * 8)
    const near = a.crowd(m.x, m.z, 30).filter((o) => o !== m)
    const c = near.length ? { x: near.reduce((s, o) => s + o.x, 0) / near.length, z: near.reduce((s, o) => s + o.z, 0) / near.length } : { x: m.x + roll(b) * 16 - 8, z: m.z + roll(b) * 16 - 8 }
    Object.assign(n, { gx: c.x, gz: c.z })
  }
  if (flat(m, { x: n.gx, z: n.gz }) > 3.5 && walk(a, m, toward(m, { x: n.gx, z: n.gz }), 0) > 0.3) return
  n.gx = m.x
  n.gz = m.z
  m.speed = 0
  if (named(b) !== 'idle') play(b, 'idle')
}

// ---- Calling ----
function swell(a: Arena, m: Zombie, t: Mark) {
  const b = m.beast!
  b.phase = stage.perform
  b.mind.load = 0
  m.speed = 0
  begin(b, howlerMoves, 'swell', t.p.id)
  a.cue('howler-breath', { x: m.x, y: m.y + 1.6, z: m.z, id: m.id })
  // Everything near it stops for the breath and turns to face it.
  for (const o of a.crowd(m.x, m.z, k.choir)) if (o !== m && o.kind !== 'gorger' && !o.beast && !o.roof && !a.spared(o) && flat(o, t.at) > 12) {
    a.rouse(o, m, 6)
    o.drawn = Math.max(o.drawn ?? 0, at.swell + 0.1)
  }
}
function fill(a: Arena, m: Zombie, t: Mark) {
  m.speed = 0
  face(m, a, toward(m, t.at), 3)
}
function call(a: Arena, m: Zombie, t: Mark) {
  const b = m.beast!,
    n = b.mind
  const crowd = a.crowd(m.x, m.z, k.reach * a.carry).filter((o) => o !== m && o.kind !== 'gorger' && !o.beast && !a.spared(o))
  const by = crowd.filter((o) => flat(o, m) < 40).length,
    on = crowd.filter((o) => flat(o, t.at) < 28)
  const lost = !n.sees && a.tick - (n.last ?? 0) > 150
  n.sung = (n.sung ?? 0) + 1
  const which = lost ? 'send' : n.sung === 1 ? 'hunt' : by < 4 && on.length < 6 && m.hp < k.hp * 0.7 ? 'gather' : on.length >= 8 && roll(b) < 0.65 ? 'scatter' : by < 5 && crowd.length > 12 && roll(b) < 0.4 ? 'gather' : 'hunt'
  const last = { x: n.lx ?? t.at.x, y: n.ly ?? t.at.y, z: n.lz ?? t.at.z }
  begin(b, howlerMoves, which, t.p.id, which === 'send' ? last : undefined)
  a.howl(m)
  a.cue('howler-' + which, { x: m.x, y: m.y + 1.6, z: m.z, id: m.id })
  n.rest = k.rest[0] + roll(b) * (k.rest[1] - k.rest[0])
  const spot = (r: number) => (roll(b) - 0.5) * r
  if (which === 'hunt' || which === 'send') for (const o of crowd) {
    delete o.drawn
    a.rouse(o, { x: last.x + spot(8), z: last.z + spot(8) }, 25)
    if (which === 'send') o.drawn = 6
  }
  else if (which === 'gather') {
    // A wall of them, between it and you.
    const [u, v] = into(toward(m, t.at))
    for (const o of crowd) {
      a.rouse(o, { x: m.x + u * 6 + spot(9), z: m.z + v * 6 + spot(9) }, 25)
      o.drawn = 7
    }
  } else {
    // Those already on you fan out, close on every side, and then come in.
    on.forEach((o, i) => {
      const r = 11 + roll(b) * 5,
        c = (i / on.length) * Math.PI * 2 + spot(0.5)
      a.rouse(o, { x: t.at.x + Math.cos(c) * r, z: t.at.z + Math.sin(c) * r }, 25)
      o.drawn = 3.6
    })
    for (const o of crowd) if (!on.includes(o)) a.rouse(o, { x: last.x + spot(12), z: last.z + spot(12) }, 25)
  }
}
/** The call is cut short. What was listening stops where it stands, and forgets. */
function hush(a: Arena, m: Zombie) {
  for (const o of a.crowd(m.x, m.z, k.hush)) {
    if (o === m || o.kind === 'gorger' || o.beast) continue
    o.hit = Math.max(o.hit, 0.9 + (flat(o, m) / k.hush) * 0.5)
    o.reaction = 'head'
    o.alert = 0
    delete o.drawn
    o.tx = o.x
    o.tz = o.z
  }
}

// ---- Between calls ----
function keep(a: Arena, m: Zombie, t: Mark) {
  const b = m.beast!,
    n = b.mind,
    away = toward(t.at, m)
  b.phase = stage.perform
  b.aim = t.p.id
  if (t.d < k.shriek.reach && !n.hoarse && n.sees && !t.p.vehicle && !t.p.seat) {
    n.hoarse = k.shriek.rest
    m.speed = 0
    begin(b, howlerMoves, 'shriek', t.p.id)
    return a.cue('howler-gasp', { x: m.x, y: m.y + 1.6, z: m.z, id: m.id })
  }
  // It swings at who it can reach and runs from the rest, unless it has nowhere to go.
  if (t.d < k.lash.reach + ((n.pinned ?? 0) > 0.6 ? 0.6 : -0.2)) return strike(a, m, t)
  if (t.d < k.keep[0]) {
    // Off, behind whoever is nearest; and if it can't, it has to turn round.
    const near = a.crowd(m.x, m.z, 22).filter((o) => o !== m && flat(o, t.at) > 4)
    let best = away,
      most = -Infinity
    for (const s of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) {
      const yaw = away + s,
        [u, v] = into(yaw)
      if (!a.decks(m.roof) && a.blocked(m.x + u * 2.2, m.z + v * 2.2, 0.45)) continue
      let score = -Math.abs(s) * 0.8
      for (const o of near) if (Math.abs(turn(toward(m, o) - yaw)) < 0.6) score += 0.25
      if (score > most) {
        most = score
        best = yaw
      }
    }
    const got = walk(a, m, best, 1)
    n.pinned = got < 0.3 || most === -Infinity ? (n.pinned ?? 0) + a.dt : Math.max(0, (n.pinned ?? 0) - a.dt)
    return
  }
  n.pinned = 0
  if (t.d > k.keep[1] || !n.sees) return void walk(a, m, toward(m, trail(a, m, t)), t.d > 60 ? 0.6 : 0)
  m.speed = 0
  face(m, a, toward(m, t.at), 2.5)
  if (named(b) !== 'idle') play(b, 'idle', t.p.id)
}
/** Where it last saw you, or the way there where a garage's decks lie between. */
function trail(a: Arena, m: Zombie, t: Mark) {
  const n = m.beast!.mind
  return (Math.abs(t.at.y - m.y) < 1.8 && n.sees ? undefined : a.route(m, t.p)) ?? { x: n.lx, z: n.lz }
}
function strike(a: Arena, m: Zombie, t: Mark) {
  const b = m.beast!
  b.phase = stage.cornered
  m.speed = 0
  begin(b, howlerMoves, t.d < k.clutch.reach && roll(b) < 0.6 ? 'clutch' : 'lash', t.p.id)
  a.cue(named(b) === 'lash' ? 'howler-swing' : 'howler-reach', { x: m.x, y: m.y + 1.6, z: m.z, id: m.id })
}
// Nothing left to sing with. It comes for you itself.
function desperate(a: Arena, m: Zombie, t: Mark) {
  const b = m.beast!
  b.phase = stage.cornered
  b.aim = t.p.id
  if (t.d < k.lash.reach - 0.4 && Math.abs(t.at.y - m.y) < 1.8) return strike(a, m, t)
  if (walk(a, m, toward(m, b.mind.sees && Math.abs(t.at.y - m.y) < 1.8 ? t.at : trail(a, m, t)), 1) < 0.2) m.speed = 0
}

function act(a: Arena, m: Zombie, t: Mark, move: string) {
  const b = m.beast!
  m.speed = 0
  const early = move === 'shriek' ? at.shriekBlow : move === 'lash' ? 0.55 : move === 'clutch' ? 0.35 : calling.has(move) ? 9 : 0
  if (b.t < early) face(m, a, toward(m, t.at), 3.4)
  const spec = move === 'lash' ? k.lash : k.clutch
  if (move === 'shriek' && passes(b, at.shriekBlow, a.dt)) {
    a.cue('howler-shriek', { x: m.x, y: m.y + 1.6, z: m.z, id: m.id })
    for (const p of a.players) {
      const d = flat(p, m)
      if (p.hp <= 0 || p.inside || p.vehicle || p.seat || d > k.shriek.reach || Math.abs(p.y - m.y) > 3 || !a.visible({ x: m.x, y: m.y + 1.6, z: m.z }, { x: p.x, y: p.y + 1.5, z: p.z })) continue
      // It hurts nothing. It moves you, and for a moment you hear next to nothing.
      const [u, v] = into(toward(m, p)),
        f = 6.5 * (1 - 0.6 * (d / k.shriek.reach))
      a.fling(p, u * f, v * f)
    }
  }
  // The rush of it, just before it arrives, whether or not anybody is there.
  if ((move === 'lash' && passes(b, at.lashBlow - 0.05, a.dt)) || (move === 'clutch' && passes(b, at.clutchBlow - 0.05, a.dt))) a.cue('howler-' + move, { x: m.x, y: m.y + 1.3, z: m.z, id: m.id })
  if ((move === 'lash' && passes(b, at.lashBlow, a.dt)) || (move === 'clutch' && passes(b, at.clutchBlow, a.dt)))
    for (const p of a.players) {
      if (p.hp <= 0 || p.inside || p.vehicle || p.seat || Math.abs(p.y - m.y) > 1.8 || flat(p, m) > spec.reach || Math.abs(turn(toward(m, p) - m.yaw)) > (move === 'lash' ? 1.1 : 0.7)) continue
      a.hurt(p, spec.hit, m, 'howler')
      a.cue('howler-hit', p)
      const [u, v] = into(toward(m, p))
      if (move === 'lash') a.fling(p, u * 3.5, v * 3.5)
    }
}
