// The run keeps itself: at a quiet moment, on a pause and as the page goes out
// of sight. Whoever dies can go back to a little before, and a phone that
// closes the page costs them minutes and not the evening. It never touches a
// save somebody made, and makes way for one where there is no room for both.
//
// What it kept last is held here for the end of the run, and lies in a place of
// its own for a page that was closed. A run with friends in it isn't kept: who
// dies goes back to them, and they carry it on when this page is closed.
import { thinning } from './checkpoint'
import { away, hunting, reachOf } from './hunting'
import { spared } from './instinct'
import { aloft } from './openCraft'
import { destitute } from './scavenge'
import { checkpoint, drop, entryOf, newRun, sealed, type Entry, type Note } from './saves'
import type { Player, Simulation, State, Vehicle } from './sim'
import { auto, store } from './store'

const second = 60
// A new run leaves the last one's alone for so long.
const grace = 300 * second
// How soon after the last one: on leaving at a quiet moment, and at any such
// moment; then at one that will do, for that is better than to go back a
// quarter of an hour, and at last whenever they have been left alone for a bit.
// `first`: after a run begins, or is gone back to.
const gaps = { leaving: 10 * second, first: 45 * second, quiet: 90 * second, fair: 180 * second, poor: 300 * second }
// Milliseconds of work a picture, the last piece of it not counted. Where
// pictures are slow to come it is a sixteenth of the time between them, or it
// would take a minute; one that was late by itself doesn't count.
const share = 1

/** How many are after them within so many metres, or were until they let go of someone nearly dead. */
function after(sim: Simulation, p: Player, far: number) {
  const s = sim.state,
    reach = reachOf(p, s)
  let n = 0
  for (const m of sim.active) if (away(m, p) < far && (hunting(m, p, reach, s) || (m.hp > 0 && m.inside === p.inside && spared(s, m)))) n++
  return n
}
/** Whether it is about to run into something, or into the lake. */
function crashing(sim: Simulation, v: Vehicle) {
  const speed = Math.abs(v.speed),
    way = Math.sign(v.speed)
  if (speed < 2) return false
  for (let d = 3; d < 5 + speed * 2.5; d += 1.5) {
    const x = v.x + Math.sin(v.yaw) * way * d,
      z = v.z - Math.cos(v.yaw) * way * d
    if (sim.blocked(x, z, 1)) return true
    for (const o of sim.state.vehicles) if (o !== v && Math.abs(o.x - x) < 2.5 && Math.abs(o.z - z) < 2.5 && Math.abs(o.y - v.y) < 3) return true
  }
  return false
}
/** Nobody would want to come back to it: nearly dead, in something's grip, or falling. */
function dying(p?: Player) {
  return !(p?.hp && p.hp >= 35) || !!p.down || !!p.held || !!p.flung || p.vy < -8 || (!!p.rig && ['freefall', 'deploy', 'canopy'].includes(p.rig.phase))
}
const surrounded = (sim: Simulation, p: Player) => after(sim, p, 7) > 3 || after(sim, p, 16) > 9
/** As good as dead. */
export const doomed = (sim: Simulation, id: string) => dying(sim.state.players[id]) || surrounded(sim, sim.state.players[id])
const ride = (sim: Simulation, p: Player) => sim.state.vehicles.find((v) => v.id === (p.vehicle || p.seat))
/** What they are in is nearly a wreck, or will be. */
function wrecked(sim: Simulation, p: Player) {
  const v = ride(sim, p)
  return !!v && (v.hp < 30 || (!aloft(v) && crashing(sim, v)))
}
/** On the ground and in good order. Going downhill the ground is always a little lower. */
function steady(sim: Simulation, p: Player) {
  const v = ride(sim, p)
  return p.hp >= 50 && Math.abs(p.vy) < 1.5 && !(v && aloft(v)) && !wrecked(sim, p)
}
/** A moment to come back to: steady, unhurt for a while, with something to fight with and nobody after them close by. `fair`: some may be, a little way off, and it may be their bare hands. */
export function calm(sim: Simulation, id: string, fair = false) {
  const p = sim.state.players[id]
  if (doomed(sim, id) || p.hurt || !steady(sim, p) || (!fair && destitute(p))) return false
  return !after(sim, p, 15) && after(sim, p, 25) < (fair ? 8 : 3)
}

/**
 * from: the tick it began here. last: of what was kept last. hit, beset: when
 * they were last hurt, and since when somebody has been right beside them. mine: what lies
 * in the browser is this run's. other: it is another's, which has to stay a while.
 */
type Run = { from?: number; last?: number; hit?: number; beset?: number; text?: string; note?: Entry; mine: boolean; other: boolean; stowed: boolean; gone?: boolean }

export class Keeper {
  private run: Run = { mine: false, other: false, stowed: false }
  private busy?: Promise<void>
  private hurry = false
  private wake?: () => void
  private until = 0
  private turned = 0
  private gap = 0
  private share = share
  /** `named`: friends are known by names that can be shown. */
  constructor(private readonly named = true) {}

  /** What there is to go back to in this run. */
  get note() {
    return this.run.note
  }
  /** The same, or for a page just opened what the last one left, as it was written. */
  text(here: boolean) {
    return (here ? this.run.text : undefined) ?? store.getItem(auto) ?? ''
  }
  /** Another run begins, or one goes on from what was kept of it. */
  begin(text?: string) {
    if (!text) this.run = { mine: false, other: !!checkpoint(), stowed: false }
    else if (text === this.run.text) this.run = { ...this.run, last: undefined, hit: undefined, beset: undefined }
    else this.run = { text, note: entryOf(text), mine: true, other: false, stowed: true }
  }
  /**
   * Keeps the run as it stands, if it is time to and it is worth it. `whole`
   * writes all of it, as Simulation.save does. `leaving`: on a pause, or as the
   * page goes.
   */
  keep(sim: Simulation, id: string, whole: () => string, leaving = false) {
    const { run } = this,
      s = sim.state
    run.from ??= s.tick
    const since = s.tick - (run.last ??= s.tick - gaps.quiet + gaps.first)
    this.stow(run, s.tick)
    if (since >= gaps.poor - 40 * second) {
      const p = s.players[id]
      if (p.hurt) run.hit = s.tick
      run.beset = after(sim, p, 7) || surrounded(sim, p) ? (run.beset ?? s.tick) : undefined
    }
    if (this.busy || since < (leaving ? gaps.leaving : gaps.quiet)) return
    // A run with a pace says itself when it is quiet (src/pace.ts). On leaving a
    // look round will do, unless a crowd is on its way, or after long enough without.
    const quiet = () => !s.pace || s.pace.phase === 'quiet' || (leaving && s.pace.phase !== 'peak' && !s.pace.mob.length) || since >= gaps.fair
    const good = () => !s.won && ((quiet() && calm(sim, id, since >= gaps.fair)) || (leaving && since >= gaps.fair && !doomed(sim, id) && !wrecked(sim, s.players[id])) || (since >= gaps.poor && this.spared(sim, id)))
    if (!good()) return
    run.last = s.tick
    this.busy = this.write(s, id, whole, run, good)
      .catch(() => {
        // It went wrong for them meanwhile: again in ten seconds.
        run.last = s.tick - gaps.quiet + gaps.leaving
      })
      .finally(() => {
        this.busy = undefined
        this.hurry = false
      })
  }
  // Unhurt for ten seconds, and alone or beside those who haven't got at them for
  // half a minute.
  private spared(sim: Simulation, id: string) {
    const { hit = 0, beset } = this.run,
      { tick, players } = sim.state,
      p = players[id]
    return !dying(p) && steady(sim, p) && tick - hit > 10 * second && (beset === undefined || tick - beset > 30 * second)
  }
  private async write(s: State, id: string, whole: () => string, run: Run, good: () => boolean) {
    const note: Note = { run: '', at: 0, hours: 0, left: 0, kills: 0, who: [] }
    const text = await sealed(
      thinning(
        s,
        () => {
          Object.assign(note, {
            run: (s.saved ??= newRun()),
            at: Date.now(),
            tick: s.tick,
            hours: s.hours,
            left: s.remaining,
            kills: s.players[id].kills,
            where: s.guests?.length ? 'crew' : 'solo',
            who: (s.guests ?? []).map((g) => g.name ?? (this.named ? g.who : '')).filter(Boolean).slice(0, 3),
          })
          return whole()
        },
        good
      ),
      note,
      this.rest
    )
    if (run.gone) return
    Object.assign(run, { text, note: entryOf(text), stowed: false })
    this.stow(run, s.tick)
  }
  // Into the browser, unless another run's has to stay there a while yet.
  private stow(run: Run, tick: number) {
    if (!run.text || run.stowed || (run.other && tick - run.from! < grace)) return
    run.stowed = true
    run.other = false
    try {
      store.setItem(auto, run.text)
      run.mine = true
    } catch {
      /* no room, or no storage: it is held here all the same */
    }
  }
  /** Lets go of it: the run is won, or somebody has saved it since. */
  clear() {
    const { run } = this
    run.gone = true
    this.run = { from: run.from, mine: false, other: run.other, stowed: false }
    if (!run.mine) return
    try {
      drop(auto)
    } catch {
      /* no storage */
    }
  }

  // ---- A little at a time, so that nobody feels it ----

  private rest = async () => {
    if (this.hurry || performance.now() < this.until) return
    await new Promise<void>((go) => (this.wake = go))
    this.until = performance.now() + this.share
  }
  /** Once a picture: a little of the work. */
  turn() {
    const now = performance.now(),
      gap = now - this.turned
    this.share = Math.max(share, Math.min(gap, this.gap, 250) / 16)
    this.gap = gap
    this.turned = now
    this.wake?.()
    this.wake = undefined
  }
  /** All that is left of it at once, for a page that is going. */
  finish() {
    if (!this.busy) return
    this.hurry = true
    this.turn()
    return this.busy
  }
}
