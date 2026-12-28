import { nerves } from './nerves'

// The sounds inside the player's own head: breath and heartbeat, made from
// recordings the game already has, and the filter the whole street is heard
// through as the end comes near. It is a filter of its own, because a Howler's
// shriek owns the other one (`ears` in src/audio.ts).

type Clips = (key: string) => AudioBuffer[] | undefined

export class Pulse {
  /** What is outside: every effect goes in here. */
  readonly street: BiquadFilterNode
  private through: GainNode
  private inside: GainNode
  private mouth: { in: BiquadFilterNode; out: BiquadFilterNode }
  private chest: BiquadFilterNode
  private heard = { in: 0, out: 0, relief: 0, beats: 0 }
  private shelf = 0
  private open = 1
  private turn = 0
  private still = 0

  /** `count` is told when each clip begins and is over: these take voices like any other. */
  constructor(private c: AudioContext | OfflineAudioContext, out: AudioNode, level: number, private count: (from: number, end: number) => void = () => {}) {
    const filter = (type: BiquadFilterType, at: number, q = 0.7, gain = 0) => {
      const f = c.createBiquadFilter()
      f.type = type
      f.frequency.value = at
      f.Q.value = q
      f.gain.value = gain
      return f
    }
    const gain = (v: number, to: AudioNode) => {
      const g = c.createGain()
      g.gain.value = v
      g.connect(to)
      return g
    }
    this.through = gain(1, out)
    this.street = filter('highshelf', 650)
    this.street.connect(this.through)
    this.inside = gain(level, out)
    // A breath in is thin and high at the teeth; one out is lower and rounder.
    const teeth = filter('highpass', 900),
      throat = filter('highpass', 330)
    this.mouth = { in: teeth, out: throat }
    teeth.connect(filter('peaking', 2600, 0.8, 9)).connect(filter('lowpass', 7000)).connect(this.inside)
    throat.connect(filter('peaking', 1250, 0.9, 7)).connect(filter('lowpass', 4600)).connect(this.inside)
    // Felt more than heard: what is left of a body falling below 190 Hz.
    this.chest = filter('lowpass', 190, 0.9)
    this.chest.connect(this.inside)
  }
  level(v: number) {
    this.inside.gain.setTargetAtTime(v, this.c.currentTime, 0.03)
  }
  // One clip with a swell of its own: up over `rise`, and away by the end.
  private say(buffer: AudioBuffer | undefined, to: AudioNode, t: number, volume: number, rate: number, rise: number) {
    if (!buffer || volume < 0.004) return
    const src = this.c.createBufferSource(),
      g = this.c.createGain(),
      long = buffer.duration / rate
    src.buffer = buffer
    src.playbackRate.value = rate
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(volume, t + long * rise)
    g.gain.linearRampToValueAtTime(0.0001, t + long * 0.99)
    src.connect(g).connect(to)
    src.onended = () => g.disconnect()
    src.start(t)
    this.count(t, t + long)
  }
  /** The player's own breath is held until then: another is to be heard, right behind them. */
  hold(until: number) {
    this.still = until
  }
  update(t: number, clips: Clips) {
    const n = nerves,
      { breaths } = n
    const air = clips('beast-breath'),
      thud = clips('body-fall')
    // A new danger is heard over the street, an old one under it: twelve seconds
    // later whoever is near can be heard again. Running keeps its own level.
    const settled = (fresh: number, rest: number) => rest + (fresh - rest) * n.alarm,
      drawn = (wind: number) => (wind < 0.14 ? 0 : (wind - 0.08) ** 1.15)
    const loud = t < this.still ? 0 : Math.max(drawn(n.lungs), drawn(n.wind) * settled(0.5, 0.235))
    // No two alike: they come and go a little in pitch and strength.
    const vary = 0.94 + 0.12 * Math.abs(Math.sin(++this.turn * 12.9898))
    if (breaths.relief !== this.heard.relief && t >= this.still) this.say(air?.[0], this.mouth.out, t + 0.45, 0.16, 0.72, 0.28)
    else if (breaths.out !== this.heard.out) this.say(air?.[breaths.out % air.length], this.mouth.out, t, 0.27 * loud * vary, (1.12 + 0.2 * n.wind) * vary, 0.3)
    if (breaths.in !== this.heard.in) this.say(air?.[(breaths.in + 1) % air.length], this.mouth.in, t, 0.24 * loud * vary, (1.42 + 0.25 * n.wind) * vary, 0.7)
    // Lub, and the softer dub after it.
    if (n.beats !== this.heard.beats && thud) {
      const deep = (0.25 + 0.75 * n.pound) * settled(0.71, 0.355)
      this.say(thud[0], this.chest, t, 0.85 * deep, 0.92, 0.12)
      this.say(thud[0], this.chest, t + 0.23, 0.55 * deep, 1.12, 0.1)
    }
    this.heard = { ...breaths, beats: n.beats }
    // The street goes dull with little health left, after a crash, and at the end.
    const dull = -Math.max(9 * n.weak * n.weak, 15 * n.ring, 36 * n.hush),
      open = n.dark >= 1 ? 0 : 1 - 0.55 * n.hush
    if (Math.abs(dull - this.shelf) > 0.4 || (dull === 0 && this.shelf !== 0)) {
      this.shelf = dull
      this.street.gain.setTargetAtTime(dull, t, 0.09)
      this.street.frequency.setTargetAtTime(650 - 400 * n.hush, t, 0.2)
    }
    if (open !== this.open && (Math.abs(open - this.open) > 0.03 || open === 1 || open === 0)) {
      this.open = open
      this.through.gain.setTargetAtTime(open, t, open ? 0.1 : 0.012)
    }
  }
}
