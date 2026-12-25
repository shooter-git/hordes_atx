// Tells a landing from a foot set down on a slope. Walking down a bank drops a
// body a little at every step, and running down a steep one takes it off the
// ground again and again. Neither is a fall.
export class Fall {
  private last?: { x: number; y: number; z: number }
  private from?: { x: number; y: number; z: number }
  /** Seconds since they were last going up as fast as a jump does. */
  private leapt = 9
  /** Seconds since they last came down, and whether this drop began soon after. */
  private since = 9
  private soon = false
  private speed = 0
  /**
   * Call it once a frame. Gives the speed in metres a second at which somebody
   * comes down, on the frame they do, and otherwise 0. `down` says they are on
   * the ground; for a friend, of whom only the place is known, it is when they
   * stop falling.
   */
  land({ x, y, z }: { x: number; y: number; z: number }, dt: number, down?: boolean) {
    const was = this.last,
      rate = was && dt > 0 ? (y - was.y) / dt : 0
    this.last = { x, y, z }
    // Carried off by a ladder, a door or a new run.
    if (!was || Math.abs(rate) > 60 || Math.hypot(x - was.x, z - was.z) > 60 * dt) {
      this.from = undefined
      return 0
    }
    this.leapt = rate > 2.2 ? 0 : this.leapt + dt
    this.since += dt
    if (rate < -0.6) {
      if (!this.from) this.soon = this.since < 0.5
      this.from ??= was
      this.speed = Math.max(this.speed, -rate)
    }
    if (!this.from || !(down ?? rate > -0.6)) return 0
    const { from, speed } = this,
      drop = from.y - y,
      ran = Math.hypot(x - from.x, z - from.z)
    this.from = undefined
    this.speed = 0
    // A jump at a run ends far from where it was highest, so it is known by its start.
    const jumped = this.leapt < Math.min(drop / 2 + 0.5, this.since)
    if (speed <= 2 || drop <= 0.3) return 0
    this.since = 0
    if (jumped) return speed
    return drop > (this.soon ? Math.max(1.2, 0.8 * ran) : 0.35 * ran) ? speed : 0
  }
}
