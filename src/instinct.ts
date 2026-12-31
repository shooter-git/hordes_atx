// What makes the common infected hard to read: calm ones stand about, or face a
// wall; some let you walk right up before they notice; and one that has noticed
// may stop dead and stare, or break into a short run. All of it follows from
// the id and the clock, never from the shared random numbers, so nothing else
// in a run is disturbed and every page agrees.
import { seeds } from './attacks'
import type { Player, State, Zombie } from './sim'

/**
 * What one is held by. notice: it has just seen you. stare: it stops and looks.
 * coil: it gathers itself, then burst: it runs. knee: a Heavy brought down on
 * one knee. heed: something far off has its mind, and it stands and faces that.
 */
export type Act = 'notice' | 'stare' | 'coil' | 'burst' | 'knee' | 'heed'

/** How far off one that has let its senses go notices anyone, against the rest. */
export const dullness = 0.4
/** The ticks after a quiet start (State.truce) by which all of them have their wits about them again. */
export const wary = 1500
/**
 * How much of their reach they have at this distance. All of it, except on
 * someone's very first run (State.truce): at first only those they walk into
 * notice them, and then those nearest do.
 */
export function mercy(s: Pick<State, 'tick' | 'truce'>, distance: number) {
  if (!s.truce) return 1
  const part = (ticks: number) => Math.min(1, Math.max(0, (s.tick - s.truce!) / ticks))
  return distance > 3.5 + 5.5 * part(600) ? part(wary) : 1
}
/**
 * It pays nobody any heed for now: it has turned away from someone nearly dead,
 * or is one of a herd people have only just been told of (src/pace.ts).
 */
export function spared({ pace, tick }: Pick<State, 'tick' | 'pace'>, m: Pick<Zombie, 'id' | 'trek'>) {
  return !!pace && ((!!m.trek && tick < (pace.spared ?? 0)) || (tick < (pace.herd?.from ?? 0) && pace.herd!.ids.includes(m.id)))
}
/** One of a herd going by (src/pace.ts). */
export const passing = ({ pace }: Pick<State, 'pace'>, m: Pick<Zombie, 'id'>) => !!pace?.herd?.ids.includes(m.id)
/**
 * How much of its reach one has with its mind on something: half of it over a
 * meal. In a herd it has eyes for the back in front of it, and goes by an arm's
 * length off somebody who keeps still, as people are told to. Nine metres will do
 * for someone walking, and twenty for a run or a motor.
 */
export const minding = (s: Pick<State, 'pace'>, m: Pick<Zombie, 'id' | 'meal'>, speed: number) => (m.meal ? 0.5 : passing(s, m) ? (speed > 5 ? 0.45 : speed > 0.6 ? 0.3 : 0.055) : 1)
/** How fast a burst is, against the usual pace. A sprint gets away from it. */
export const burstPace = 2.9
/** One that gets up speed runs on for a moment at an angle, not straight at you (radians). */
export const veer = 0.5

// Another even number for the same one, by purpose and by turn.
export function lot(id: string, n: number) {
  let h = Math.imul((seeds(id) * 4294967296) ^ Math.imul(Math.floor(n * 2) + 1, 0x9e3779b1), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
const common = (m: Zombie) => m.kind === 'shambler' || m.kind === 'runner' || m.kind === 'heavy'

/** A third of the walkers see and hear little until something rouses them. */
export const dull = (m: Pick<Zombie, 'id' | 'kind' | 'roused'>) => m.kind === 'shambler' && !m.roused && (seeds(m.id) * 17) % 1 < 0.35
/** One in six goes to the nearest wall and stands with its face to it. */
export const facesWalls = (m: Zombie) => m.kind !== 'crawler' && (seeds(m.id) * 37) % 1 < 0.17
/** One in ten of the calm ones follows you with its head alone. */
export const watches = (m: Pick<Zombie, 'id'>) => (seeds(m.id) * 41) % 1 < 0.1

/**
 * Whether a calm one stands still now. Each takes turns of its own length, 9 to
 * 21 seconds: most of them it stands through, the others it walks a few
 * seconds and stops.
 */
export function stands(m: Zombie, tick: number) {
  const own = seeds(m.id),
    turn = (9 + 12 * ((own * 7) % 1)) * 60
  const at = tick + own * 9000,
    n = Math.floor(at / turn)
  if (lot(m.id, n) < 0.6) return true
  return at - n * turn > (4 + 5 * lot(m.id, n + 0.5)) * 60
}

const begin = (m: Zombie, act: Act, seconds: number) => {
  m.act = act
  m.left = Math.round(seconds * 60) / 60
}
export function calmDown(m: Zombie) {
  delete m.act
  delete m.left
}

/** Something a long way off has its mind for so long: the head goes round to it first and then, in the last second, the body. */
export function heed(m: Zombie, to: { x: number; z: number }, seconds: number) {
  begin(m, 'heed', seconds)
  m.tx = to.x
  m.tz = to.z
}
/** It stops where it is and looks at whoever is there for so long. */
export const gaze = (m: Zombie, seconds: number) => begin(m, 'stare', seconds)
/** How near anyone can come to one that heeds something else: right up behind it, but not at a run, nor in a car. On a very first run, nearly into it. */
export const heedless = (s: Pick<State, 'tick' | 'truce'>, p: Pick<Player, 'speed' | 'vehicle'>) => {
  const far = p.vehicle ? 26 : p.speed > 5 ? 13 : 5.5,
    least = p.vehicle ? far : 3
  return s.truce ? least + (far - least) * Math.min(1, Math.max(0, (s.tick - s.truce) / wary)) : far
}

/** It has just become aware of someone: a moment of stillness first, unless there is no time for one. */
export function notice(m: Zombie, distance: number) {
  if (m.roused) return
  m.roused = true
  if (!common(m) || distance < 4 || m.hit || m.stun || m.climb || m.attack) return
  begin(m, 'notice', m.kind === 'runner' ? 0.4 : 0.55 + 0.6 * ((seeds(m.id) * 13) % 1))
}

/**
 * On the way to someone it can see. Starts what it does next, and takes a tick
 * off what it is at. `m.act` says what holds it when this returns.
 */
export function nerve(m: Zombie, tick: number, distance: number, dt: number, sees: () => boolean) {
  if (m.act) {
    // A hit breaks off all of it.
    if (m.hit || m.stun) return calmDown(m)
    m.left = (m.left ?? 0) - dt
    if (m.left > 1e-6) return
    if (m.act === 'coil') begin(m, 'burst', 1 + 0.4 * lot(m.id, tick))
    else calmDown(m)
    return
  }
  if (m.kind !== 'shambler' && m.kind !== 'runner') return
  if (m.hit || m.stun || m.attack || m.drawn || distance > 25 || distance < 5 || (m.rests ?? 0) > tick) return
  // Thought over twice a second, each at its own moment.
  if ((tick + Math.floor(seeds(m.id) * 30)) % 30) return
  const own = (seeds(m.id) * 19) % 1,
    chance = lot(m.id, tick)
  if (m.kind === 'runner') {
    if (own < 0.6 && distance > 11 && distance < 24 && chance < 0.45 && sees()) {
      begin(m, 'stare', 0.4 + 0.35 * lot(m.id, tick + 1))
      m.rests = tick + 60 * 25
    }
  } else if (own < 0.24) {
    if (distance < 13 && chance < 0.3 && sees()) {
      begin(m, 'coil', 0.45)
      m.rests = tick + 60 * (9 + 9 * lot(m.id, tick + 1))
    }
  } else if (own < 0.46 && distance > 7 && distance < 19 && chance < 0.25 && sees()) {
    begin(m, 'stare', 0.7 + 0.7 * lot(m.id, tick + 1))
    m.rests = tick + 60 * (18 + 20 * lot(m.id, tick + 2))
  }
}

/** Held on the spot by what it is doing. */
export const held = (m: Zombie) => !!m.act && m.act !== 'burst'
/** The way it runs after stopping to look: round to one side, until it is close. */
export function swerve(m: Zombie, tick: number, distance: number) {
  if (m.kind !== 'runner' || distance < 7 || !m.rests || m.rests - tick < 60 * 22.5) return 0
  return (seeds(m.id) * 23) % 1 < 0.5 ? veer : -veer
}
