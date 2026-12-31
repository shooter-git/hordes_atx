// How much the line to a friend carries, as whoever runs the game finds out.
// Snapshots used to leave ten times a second whatever became of them, and on a
// thin line they stood in a row that only grew: the friend saw a world many
// seconds old. Nothing on this page shows that row, which may be in the app's
// page, at the relay or in the network. So the friend says which snapshot is the
// newest they have, and the time that took says whether more are leaving than
// get through. Then they leave farther apart, and evenly: held back all at once
// and let go again, everybody on the friend's screen would move in jerks.

/** Seconds between snapshots, as long as the line carries them. */
export const usual = 1 / 10
/** And at most. */
const widest = 0.5
// So much longer there and back than at its best, and too many are leaving; no
// more than this, and there is room for more. A twentieth of a second less than
// is meant, as a trip is taken for the least it can have been (`came`).
const crowded = 0.13
const free = 0.06
// The oldest without an answer has been away so much longer than at best: wait
// for it, though not for ever, as it may have been lost. One more every half a
// second would be more than a very thin line carries, or one that three share.
const stuck = 0.7
const lost = 3
// Or so many have none, and nothing at all has been heard since: a page that takes
// long over its pictures may not have come to listening yet.
const many = 6
// What is heard within so long of each other came in one go.
const together = 0.01
// The best of the last so many seconds, which is never taken to be longer than this.
const memory = 30
const longest = 1
// One that left when no other was under way stood in no row of ours. So many of
// those one after another say what the line's best is now, whatever it was: a
// phone that goes from the house's network to the street's has a longer way, and
// sending it less would not make that shorter.
const alone = 3

export class Line {
  /** Their page says what it has. An older one doesn't, nor any page through an older relay: it gets them as ever. */
  tells = false
  /** Seconds between snapshots now. */
  every = usual
  private last = -Infinity
  private away: { tick: number; at: number; alone: boolean }[] = []
  private trips: { at: number; took: number; alone: boolean }[] = []
  private took = 0
  // When they were last heard, and the time before that.
  private heard = -Infinity
  private before = -Infinity

  /** `since`: seconds into the time between two, so that all who get ten a second get them with the same picture. */
  constructor(private since = 0) {}

  /**
   * Whether a snapshot is due with this picture, `passed` after the one before.
   * `now` is the clock's: by the game's own time, which stands still while a
   * picture takes long, a line looks quicker than it can ever be again.
   */
  due(now: number, passed: number) {
    this.since += passed
    if (this.since < this.every) return false
    const [oldest] = this.away,
      waits = this.best + stuck
    if (this.tells && oldest && now - this.last < lost) {
      // As far apart as they go and still too many: one at a time.
      if (this.every >= widest) return false
      if (this.heard - oldest.at > waits || (this.away.length > many && now - oldest.at > waits)) return false
    }
    this.since %= this.every
    return true
  }

  /** One of the world at this tick has left. */
  left(tick: number, now: number) {
    this.last = now
    this.away.push({ tick, at: now, alone: !this.away.length })
    if (this.away.length > 60) this.away.shift()
  }

  /**
   * The one of this tick is the newest they have. They say so twenty times a
   * second, and what counts is when they had last said otherwise. Since then
   * this page may have been at work on a long picture, or two, while the word
   * lay here: that is not the line's doing.
   */
  came(tick: number, now: number) {
    this.tells = true
    if (now - this.heard > together) this.before = this.heard
    this.heard = now
    const one = this.away.find((a) => a.tick === tick)
    this.away = this.away.filter((a) => a.tick > tick)
    if (!one) return
    this.trips = this.trips.filter((a) => now - a.at < memory)
    this.trips.push({ at: now, took: now - one.at, alone: one.alone })
    const latest = this.trips.slice(-alone)
    if (latest.length === alone && latest.every((a) => a.alone)) {
      const was = this.best
      this.trips = latest
      // Then they were moved apart for nothing. Not all the way back at once: more
      // infected make each of them bigger, and over a thin line that takes longer too.
      if (this.best > was + crowded) this.every = Math.max(usual, this.every / 2)
    }
    const took = Math.max(this.best, this.before - one.at),
      over = took - this.best
    this.took += (took - this.took) * (this.took ? 0.2 : 1)
    if (over > crowded) this.every = Math.min(widest, this.every * (1 + Math.min(0.25, (over - crowded) / 1.5)))
    else if (over < free) this.every = Math.max(usual, this.every * 0.985)
  }

  /** How old the world on their screen is lately, on the whole (seconds), or by now, if no word comes any more; 0 while they haven't said. */
  behind(now: number) {
    const [oldest] = this.away
    return this.took && Math.max(this.took + this.every / 2, oldest ? now - oldest.at : 0) - this.best / 2
  }
  private get best() {
    return this.trips.reduce((n, a) => Math.min(n, a.took), longest)
  }
}
