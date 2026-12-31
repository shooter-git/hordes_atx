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
// They are moved farther apart so often at most, unless it takes longer each time.
// After a stumble all that waited comes within a moment, and every bit of it was
// long under way.
const often = 0.25
// The oldest without an answer has been away so much longer than at best: wait
// for it, though not for ever, as it may have been lost. One more every half a
// second would be more than a very thin line carries, or one that three share.
const stuck = 0.7
const lost = 3
// Or so many have none, and nothing at all has been heard since: a page that takes
// long over its pictures may not have come to listening yet.
const many = 6
// The best of the last so many seconds, which is never taken to be longer than this
// before a trial has shown that it is.
const memory = 30
const longest = 1
// One that left when no other was under way stood in no row of ours. So many of
// those one after another say what the line's best is now, whatever it was: a
// phone that goes from the house's network to the street's has a longer way, and
// sending it less would not make that shorter. But more infected make each of them
// bigger, and over a thin line that takes longer too. Two that leave close together
// tell which it is: over a long way the second takes no longer than the first, and
// over a thin line it has to wait for it.
const alone = 2

export class Line {
  /** Their page says what it has. An older one doesn't, nor any page through an older relay: it gets them as ever. */
  tells = false
  /** Seconds between snapshots now. */
  every = usual
  private last = -Infinity
  private away: { tick: number; at: number; alone: boolean }[] = []
  private trips: { at: number; took: number; least: number; alone: boolean }[] = []
  private took = 0
  // How many left, since the best was last found out, without waiting for the answer.
  private guessed = 0
  // When this page last made a picture, when they were last heard, and when before that picture.
  private drawn = -Infinity
  private heard = -Infinity
  private before = -Infinity
  // When they were last moved farther apart, and the trip that did it.
  private moved = -Infinity
  private then = 0
  // When the second of the two left; Infinity: with one of the next pictures, 0: there is no trial.
  private trial = 0
  private failed = -Infinity
  private long = longest

  /** `since`: seconds into the time between two, so that all who get ten a second get them with the same picture. */
  constructor(private since = 0) {}

  /**
   * Whether a snapshot is due with this picture, `passed` after the one before.
   * `now` is the clock's: by the game's own time, which stands still while a
   * picture takes long, a line looks quicker than it can ever be again.
   */
  due(now: number, passed: number) {
    this.since += passed
    this.drawn = now
    if (this.trial === Infinity && this.away.length && now - this.last >= this.half) {
      this.trial = now
      this.since = 0
      return true
    }
    if (this.since < this.every) return false
    const [oldest] = this.away,
      waits = this.best + stuck
    if (this.tells && oldest && now - this.last < lost) {
      // As far apart as they go and still too many: one at a time. By the line's best
      // the one under way may be there though its answer isn't here yet, and to wait
      // for that would be a jerk. That is no guide if the best isn't known or they
      // have been taking far longer, nor for ever, as the line may have changed.
      if (this.every >= widest) {
        const there = this.away.length === 1 && this.best < this.long && now - oldest.at >= this.best
        if (!there || this.guessed >= many || this.trips.at(-1)!.least > 1.5 * this.best) return false
      }
      if (this.heard - oldest.at > waits || (this.away.length > many && now - oldest.at > waits)) return false
    }
    // One that had to wait doesn't make the next leave right behind it.
    this.since = Math.min(this.since % this.every, passed)
    return true
  }

  /** One of the world at this tick has left. */
  left(tick: number, now: number) {
    this.last = now
    this.away.push({ tick, at: now, alone: !this.away.length })
    if (this.every >= widest && this.away.length > 1) this.guessed++
    if (this.away.length > 60) this.away.shift()
  }

  /**
   * The one of this tick is the newest they have. They say so twenty times a
   * second, and what counts is when they had last said otherwise. Since then
   * this page may have been at work on a long picture, or two, while the word
   * lay here: that is not the line's doing. All that is heard between two
   * pictures came in one go, and a slow page may take long over that as well.
   */
  came(tick: number, now: number) {
    this.tells = true
    if (this.drawn >= this.heard) this.before = this.heard
    this.heard = now
    const one = this.away.find((a) => a.tick === tick)
    this.away = this.away.filter((a) => a.tick > tick)
    if (!one) return
    const took = now - one.at,
      least = this.before - one.at
    this.trips = this.trips.filter((a) => now - a.at < memory)
    this.trips.push({ at: now, took, least, alone: one.alone })
    const latest = this.trips.slice(-alone)
    if (this.trial && one.at >= this.trial) {
      const quickest = Math.min(...this.trips.map((a) => a.took))
      if (took < quickest + crowded) {
        // Then they were moved apart for nothing. Not all the way back at once.
        this.every = this.half
        this.long = Math.max(longest, quickest)
      } else this.failed = now
      this.trial = 0
    } else if (latest.length === alone && latest.every((a) => a.alone)) {
      const longer = Math.min(...latest.map((a) => a.least)) > this.best + crowded
      this.trips = latest
      this.guessed = 0
      if (longer && !this.trial && this.every > usual && now - this.failed > memory) this.trial = Infinity
      // There and back in a third of the time between two of them: there is room for twice as many.
      if (latest.every((a) => a.took < this.every / 3)) this.every = this.half
    }
    const trip = Math.max(this.best, least),
      over = trip - this.best
    this.took += (trip - this.took) * (this.took ? 0.2 : 1)
    if (over > crowded) {
      if (now - this.moved < often && trip <= this.then) return
      this.moved = now
      this.then = trip
      this.every = Math.min(widest, this.every * (1 + Math.min(0.25, (over - crowded) / 1.5)))
    } else if (over < free) this.every = Math.max(this.least, this.every * 0.985)
  }

  /** How old the world on their screen is lately, on the whole (seconds), or by now, if no word comes any more; 0 while they haven't said. */
  behind(now: number) {
    const [oldest] = this.away
    return this.took && Math.max(this.took + this.every / 2, oldest ? now - oldest.at : 0) - this.best / 2
  }
  private get best() {
    return this.trips.reduce((n, a) => Math.min(n, a.took), this.long)
  }
  private get half() {
    return Math.max(this.least, this.every / 2)
  }
  // Over a longer line they leave farther apart, however much it carries: whatever
  // is under way when it turns thin stands in the row.
  private get least() {
    return Math.min(0.3, usual * Math.max(1, this.best / longest) ** 2)
  }
}
