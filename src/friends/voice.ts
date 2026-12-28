// Voice chat between friends in one room. It is off until a player turns it
// on; then they hear those who have it on too, and are heard for as long as
// they hold the button. What is said goes through the relay as it is said
// (src/friends/speech.ts), to this room alone, and nobody keeps any of it.
import { base64 } from '../ats/wire'
import { Mic, troubleOf, type Trouble } from './mic'
import { Packer, rate, Resampler, samples, unpack } from './speech'

/** The parts of the game's sound this needs (src/audio.ts). */
export type Booth = {
  /** None before the first click. */
  context(): AudioContext | undefined
  /** Where voices go in, past the game's own switches. */
  voices(): AudioNode | undefined
  /** Leaves this much of the game to be heard, 0 to 1. */
  giveWay(share: number): void
}

// What is heard is held back this long (seconds), so that a piece which comes
// a little late is still in time; longer on a line where that was not enough.
const least = 0.1
const most = 0.4
// Past this it has fallen behind: what comes then is let go, to catch up.
const behind = 0.5
// The game's own sound while a friend speaks, and while this player does.
const listening = 0.5
const speaking = 0.35
// How long a voice takes to come in (seconds), and how many samples to come and go.
const edge = 0.006
const fade = 160
/** The longest anyone can hold the button (milliseconds). */
const longest = 120_000

type Line = { gain: GainNode; rate: Resampler; next: number; lead: number }

export class Voice {
  on = false
  /** The microphone is being asked for. */
  opening = false
  trouble?: Trouble
  volume = 0.8
  private mic?: Mic
  // What holds the button down: a key, a thumb, a pad.
  private readonly holds = new Set<string>()
  private down?: Resampler
  private packer = new Packer()
  private readonly piece = new Float32Array(samples)
  private filled = 0
  // In softly, and out again: a voice cut off short is a click.
  private level = 0
  // Speaking, or finishing the piece they let go in.
  private sending = false
  private heardAt = -Infinity
  private loudAt = -Infinity
  private since = 0
  private readonly lines = new Map<string, Line>()
  private readonly muted = new Set<string>()
  private bus?: GainNode

  constructor(
    private readonly booth: Booth,
    private readonly say: (piece: string) => void,
    /** Something to show has changed. */
    private readonly changed: () => void,
    private readonly now = () => performance.now()
  ) {}

  /** From a click: a browser asks for the microphone, and lets sound out, only then. */
  async turn(on: boolean) {
    if (on === this.on) return
    this.on = on
    this.trouble = undefined
    this.holds.clear()
    this.changed()
    if (on) await this.open()
    else this.close()
  }
  private async open() {
    const c = this.booth.context()
    if (this.mic || this.opening || !this.on) return
    this.opening = true
    this.changed()
    try {
      if (!c) throw new DOMException('', 'NotFoundError')
      const mic = await Mic.open(
        c,
        (piece) => this.hear(piece, c.sampleRate),
        () => {
          // Unplugged, or the phone took it for a call: asked for again at the next word.
          this.mic?.close()
          this.mic = undefined
          this.changed()
        }
      )
      // Turned off, or out of the room, while the browser was asking.
      if (!this.on) mic.close()
      else {
        this.mic = mic
        this.trouble = undefined
        mic.live = this.talking
      }
    } catch (e) {
      this.trouble = troubleOf(e)
    }
    this.opening = false
    this.changed()
  }
  private close() {
    this.mic?.close()
    this.mic = undefined
    this.sending = false
    this.filled = 0
    for (const { gain } of this.lines.values()) gain.disconnect()
    this.lines.clear()
    this.booth.giveWay(1)
  }
  /** Out of the room: everything about it is over. */
  leave() {
    void this.turn(false)
    this.muted.clear()
  }

  // ---- Speaking ------------------------------------------------------------------

  get talking() {
    return this.on && this.holds.size > 0
  }
  /** What to tell someone who holds the button. */
  get state(): 'talking' | 'opening' | 'silent' | Trouble {
    if (this.trouble) return this.trouble
    const t = this.now()
    if (!this.mic || t - Math.max(this.heardAt, this.since) > 500) return 'opening'
    return t - Math.max(this.loudAt, this.since) > 2500 ? 'silent' : 'talking'
  }
  hold(what: string, down: boolean) {
    if (!this.on || down === this.holds.has(what)) return
    const before = this.talking
    if (down) this.holds.add(what)
    else this.holds.delete(what)
    if (this.talking === before) return
    if (this.talking) {
      this.since = this.now()
      // A call may have stopped the sound: nothing is said or heard until it runs again.
      const c = this.booth.context()
      if (c && c.state !== 'running') void c.resume().catch(() => {})
      if (!this.sending) {
        this.down = undefined
        this.packer = new Packer()
        this.filled = this.level = 0
        this.sending = true
      }
      if (this.mic) this.mic.live = true
      else void this.open()
    } else if (!this.mic) this.sending = false
    this.tick()
    this.changed()
  }
  release() {
    for (const what of [...this.holds]) this.hold(what, false)
  }
  // What the microphone gives, at the sound card's rate.
  private hear(sound: Float32Array, from: number) {
    this.heardAt = this.now()
    if (!this.sending) return
    this.down ??= new Resampler(from, rate)
    for (const v of this.down.push(sound)) {
      if (Math.abs(v) > 0.002) this.loudAt = this.heardAt
      this.level = Math.min(1, Math.max(0, this.level + (this.talking ? 1 : -1) / fade))
      this.piece[this.filled++] = v * this.level
      if (this.filled < samples) continue
      this.say(base64(this.packer.pack(this.piece)))
      this.filled = 0
      // Let go near the end of a piece, it dies away in one more.
      if (!this.talking && !this.level) {
        this.sending = false
        if (this.mic) this.mic.live = false
        return
      }
    }
  }

  // ---- Listening -----------------------------------------------------------------

  isMuted(who: string) {
    return this.muted.has(who)
  }
  mute(who: string, on: boolean) {
    if (on) this.muted.add(who)
    else this.muted.delete(who)
    this.changed()
  }
  loud(volume: number) {
    this.volume = volume
    const c = this.booth.context()
    if (c) this.bus?.gain.setTargetAtTime(volume ** 2 * 1.6, c.currentTime, 0.03)
  }
  /** Whether this friend is to be heard right now. */
  speaks(id: string) {
    const line = this.lines.get(id),
      c = this.booth.context()
    return !!line && !!c && c.currentTime * c.sampleRate < line.next + c.sampleRate * 0.1
  }
  /** `id`: their place in the room. `who`: them, wherever they sit. */
  said(text: string, id: string, who: string) {
    const c = this.booth.context(),
      out = this.booth.voices()
    if (!this.on || this.muted.has(who) || !c || !out || c.state !== 'running') return
    const piece = unpack(Uint8Array.from(atob(text), (a) => a.charCodeAt(0)))
    if (!piece) return
    if (!this.bus) {
      // One who whispers and one who shouts come out nearer to each other.
      const even = c.createDynamicsCompressor()
      even.threshold.value = -26
      even.ratio.value = 3
      even.attack.value = 0.005
      even.release.value = 0.2
      this.bus = c.createGain()
      this.bus.connect(even).connect(out)
      this.loud(this.volume)
    }
    let line = this.lines.get(id)
    if (!line) {
      const gain = c.createGain()
      gain.connect(this.bus)
      this.lines.set(id, (line = { gain, rate: new Resampler(rate, c.sampleRate), next: -Infinity, lead: least }))
    }
    const at = c.currentTime * c.sampleRate,
      late = at + 0.005 * c.sampleRate - line.next
    let starts = false
    if (late > 0) {
      // Ran dry in the middle of a word, or a new turn to speak.
      line.lead = late < 0.6 * c.sampleRate ? Math.min(most, line.lead + 0.06) : Math.max(least, line.lead - 0.02)
      line.next = Math.ceil(at + line.lead * c.sampleRate)
      starts = true
    } else if (line.next - at > (line.lead + behind) * c.sampleRate) return
    const sound = line.rate.push(piece)
    if (starts) for (let i = 0, n = edge * c.sampleRate; i < n && i < sound.length; i++) sound[i] *= i / n
    const buffer = c.createBuffer(1, sound.length, c.sampleRate)
    buffer.copyToChannel(sound as Float32Array<ArrayBuffer>, 0)
    const src = c.createBufferSource()
    src.buffer = buffer
    src.connect(line.gain)
    // In whole samples, so that one piece follows on from another without a seam.
    src.start(line.next / c.sampleRate)
    line.next += sound.length
    this.tick()
  }
  /** Someone left: their place may go to another. */
  gone(id: string) {
    this.lines.get(id)?.gain.disconnect()
    this.lines.delete(id)
  }
  /** Now and then while it is on: the game gives way to whoever speaks, and comes back. */
  tick() {
    // A finger that was never seen to leave the screen: no microphone stays open for it.
    if (this.talking && this.now() - this.since > longest) this.release()
    if (this.on) this.booth.giveWay(this.talking ? speaking : [...this.lines.keys()].some((id) => this.speaks(id)) ? listening : 1)
  }
}
