import { dist } from './city'
import { decodeAudio, handheld, songRate } from './device'
import { free } from './free'
import { outageHour } from './gridPower'
import type { Player, Simulation } from './sim'

// The recorded soundtrack, live for everyone; ?music=0 in the address turns it
// off, and the generated horde pulse keeps the music bus then. See
// docs/sound.md, "Soundtrack".
export const live = true

export function enabled(search = globalThis.location?.search ?? '') {
  const flag = new URLSearchParams(search).get('music')
  return flag === null ? live : flag !== '0'
}

export type Cue =
  | 'menu'
  | 'day'
  | 'outage'
  | 'night'
  | 'lake'
  | 'horde'
  | 'flight'
  | 'gorger'
  | 'last'
  | 'won'
  | 'lost'
// The song for each moment: the piece names HO[LO] builds into assets/music.
export const pieces: Record<Cue, string> = {
  menu: 'hold-the-city',
  day: 'congress-avenue',
  outage: 'grid-down',
  night: 'curfew',
  lake: 'lady-bird',
  horde: 'breach',
  flight: 'grackle',
  gorger: 'gorger',
  last: 'hold-your-breath',
  won: 'austin-is-clear',
  lost: 'overrun',
}
// Played over the song of the moment when a district nearby is cleared.
export const cleared = 'block-by-block'
// Stings play once, at once, over whatever was playing.
const stings = new Set<Cue>(['won', 'lost'])
const fights = new Set<Cue>(['horde', 'gorger'])
// Downloaded ahead of time.
const urgent: Cue[] = ['horde', 'won', 'lost']
/** Gives a decoded song's samples back at once. */
const release = (buffer: AudioBuffer) => {
  for (let i = 0; i < buffer.numberOfChannels; i++) free(buffer.getChannelData(i))
}
const keeps = (piece: string) => urgent.some((cue) => pieces[cue] === piece)

// Infected within this many metres make a horde, as for the generated pulse.
const hordeRange = 53
// A horde starts the fight music at six and keeps it while three remain.
const hordeStart = 6,
  hordeKeep = 3
// A Gorger is met within 70 m and left behind beyond 110 m.
const gorgerMet = 70,
  gorgerLeft = 110
// Seconds the fight music holds after the fight ends, so it doesn't flicker.
const calm = 6
// The last stretch of the clear streak: the final six game hours, and no more
// than ten minutes of play, however slowly the game clock runs.
const lastHours = 6,
  lastSeconds = 600
// The lake's song starts for someone who has been within 25 m of the water, and
// under 14 m above it, for eight seconds. It stays with them out to 60 m.
const lakeMet = 25,
  lakeHigh = 14,
  lakeStay = 8
export const lakeLeft = 60
// A district is cleared when it empties after holding this many infected, down
// from the last few, with its middle this near in metres. A stray crossing an
// empty district doesn't clear it, and neither does a saved game loading.
const crowd = 5,
  few = 12,
  nearby = 400

/**
 * Picks the cue for a moment of play. The fight cues hold a few seconds after
 * the fight. `shore` is the distance to the lake in metres, 0 on it, and `has`
 * says whether a cue has its song; the lake and the last stretch pass without.
 */
export class Director {
  cue?: Cue
  private fought = -Infinity
  private lakeside = false
  private arrived?: number
  private crowds?: { of: Simulation['state']['sectors']; most: number[]; last: number[] }
  pick(
    s: Simulation['state'],
    p: Player,
    t: number,
    shore = Infinity,
    has: (cue: Cue) => boolean = () => true
  ): Cue {
    const lake = this.atLake(p, t, shore)
    // The streak only runs while no infected are left, so there is no fight to interrupt.
    const left = 24 - s.streak
    if (s.streak > 0 && left <= lastHours && left * s.secondsPerHour <= lastSeconds && has('last'))
      return (this.cue = 'last')
    const ride = p.vehicle || p.seat,
      v = ride ? s.vehicles.find((x) => x.id === ride) : undefined
    if (v?.name === 'Grackle' && v.air && !v.air.landed) return (this.cue = 'flight')
    let gorger = Infinity,
      horde = 0
    for (const z of s.zombies) {
      if (z.hp <= 0 || z.inside !== p.inside) continue
      const d = dist(z, p)
      if (z.kind === 'gorger') gorger = Math.min(gorger, d)
      if (d < hordeRange) horde++
    }
    if (gorger < (this.cue === 'gorger' ? gorgerLeft : gorgerMet)) {
      this.fought = t
      return (this.cue = 'gorger')
    }
    if (horde >= (this.cue === 'horde' || this.cue === 'gorger' ? hordeKeep : hordeStart)) {
      this.fought = t
      return (this.cue = 'horde')
    }
    if (this.cue && fights.has(this.cue) && t - this.fought < calm) return this.cue
    if (lake && has('lake')) return (this.cue = 'lake')
    const hour = s.hours % 24
    return (this.cue = hour >= 19 || hour < 6 ? 'night' : s.hours >= outageHour ? 'outage' : 'day')
  }
  private atLake(p: Player, t: number, shore: number) {
    if (p.inside || p.y >= lakeHigh || shore >= (this.lakeside ? lakeLeft : lakeMet)) {
      this.lakeside = false
      this.arrived = undefined
    } else {
      this.arrived ??= t
      this.lakeside ||= t - this.arrived >= lakeStay
    }
    return this.lakeside
  }
  /** Whether a district near the player has been cleared since the last look. */
  clears(s: Simulation['state'], p: Player) {
    if (this.crowds?.of !== s.sectors)
      this.crowds = {
        of: s.sectors,
        // A saved game may hold a district's last few: clearing them counts.
        most: s.sectors.map((a) => (a.count ? Math.max(a.count, crowd) : 0)),
        last: s.sectors.map((a) => a.count),
      }
    const { most, last } = this.crowds
    let hit = false
    for (const [i, a] of s.sectors.entries()) {
      if (a.count) most[i] = Math.max(most[i], a.count)
      else {
        if (most[i] >= crowd && last[i] <= few && p.hp > 0 && dist(a, p) < nearby) hit = true
        most[i] = 0
      }
      last[i] = a.count
    }
    return hit
  }
}

// public/music/music.json, written by pipeline/music.mjs. Times are in seconds.
// A looping song's file is its loop (start to end) with its start repeated
// for `tail` seconds after the end.
export type Song = { seconds: number; bar: number; loop?: { start: number; end: number; tail: number } }
type Manifest = { songs: Record<string, Song> }

/**
 * Where a looping source jumps back, as file positions. Both points sit inside
 * the file by the same margin past the loop's own points: the tail repeats the
 * start, so the music is unchanged, and an encoder's lead-in or padding (a few
 * ms of MP3 silence) can't land in the join.
 */
export function loopPoints(song: Song) {
  const l = song.loop!,
    margin = Math.min(2, l.tail / 2)
  return { start: l.start + margin, end: l.end + margin }
}

/**
 * Seconds from a playing position to the song's next bar line, 0 just after
 * one. A loop is whole bars long, so going round it never moves the bar lines.
 */
export function toBar(song: Song, position: number) {
  const m = position - (song.loop?.start ?? 0)
  const left = song.bar - (((m % song.bar) + song.bar) % song.bar)
  return left > song.bar - 0.03 ? 0 : left
}

type Voice = {
  piece: string
  song: Song
  src: AudioBufferSourceNode
  gain: GainNode
  t0: number
  fadeAt?: number
}

/**
 * Plays the songs on one bus. A change of cue waits for the next bar line of
 * what is playing, then crossfades: quickly into a fight, slowly out of one.
 * Songs are decoded, not streamed, so their loops join to the sample. Only the
 * songs still sounding stay decoded, on a phone in mono at 32 kHz (17 MB at
 * most, not 51); the compressed files stay cached for the next time.
 */
export class Soundtrack {
  ready = false
  private manifest: Promise<Manifest | undefined>
  private files = new Map<string, Promise<ArrayBuffer | undefined>>()
  private buffers = new Map<string, Promise<AudioBuffer | undefined>>()
  private voices: Voice[] = []
  private wanted?: Cue
  private songs: Manifest['songs'] = {}
  // The songs play through the bed, which sinks under a piece played over them.
  private bed: GainNode
  private above?: { src: AudioBufferSourceNode; gain: GainNode }
  constructor(
    private c: AudioContext,
    private out: AudioNode,
    private base: string,
    private ext: string
  ) {
    this.bed = c.createGain()
    this.bed.connect(out)
    this.manifest = fetch(base + 'music.json')
      .then((r) => (r.ok ? (r.json() as Promise<Manifest>) : undefined))
      .catch(() => undefined)
      .then((m) => {
        this.songs = m?.songs ?? {}
        this.ready = Object.keys(this.songs).length > 0
        // A fight or the end of a run must not wait for a download.
        if (this.ready) for (const cue of urgent) this.file(pieces[cue])
        return m
      })
  }
  /** Whether a cue's song is among the built ones. */
  has = (cue: Cue) => pieces[cue] in this.songs
  want(cue: Cue) {
    if (cue === this.wanted) return
    this.wanted = cue
    if (cue === 'menu' || stings.has(cue)) this.hush()
    void this.bring(cue)
  }
  private file(piece: string) {
    let f = this.files.get(piece)
    if (!f) {
      const get = (ext: string) =>
        fetch(this.base + piece + ext).then((r) =>
          r.ok ? r.arrayBuffer() : Promise.reject(Error(r.statusText))
        )
      f = get(this.ext).catch(() => undefined)
      this.files.set(piece, f)
    }
    return f
  }
  private buffer(piece: string) {
    let b = this.buffers.get(piece)
    if (!b) {
      b = (async () => {
        const bytes = await this.file(piece)
        if (!bytes) return undefined
        // Decoding empties what it's given. A phone keeps the file only of a
        // song that can't wait for the browser's cache.
        const once = handheld && !keeps(piece)
        if (once) this.files.delete(piece)
        try {
          return await decodeAudio(this.c, once ? bytes : bytes.slice(0), songRate)
        } catch {
          /* fall through to MP3 */
        }
        if (this.ext === '.mp3') return undefined
        // This browser can't decode Opus: switch every song to MP3.
        this.ext = '.mp3'
        this.files.clear()
        const mp3 = await this.file(piece)
        return mp3 ? decodeAudio(this.c, mp3.slice(0), songRate).catch(() => undefined) : undefined
      })()
      this.buffers.set(piece, b)
    }
    return b
  }
  private async bring(cue: Cue) {
    const piece = pieces[cue],
      song = (await this.manifest)?.songs[piece]
    if (!song) return
    const buffer = await this.buffer(piece)
    if (!buffer || this.wanted !== cue) {
      // The moment passed while this was decoding.
      if (this.wanted !== cue) this.evict()
      return
    }
    const now = this.c.currentTime
    let current = this.voices.at(-1)
    // A change that hasn't sounded yet is taken back, and what it was replacing carries on.
    if (current && current.t0 > now) {
      this.drop(current, buffer)
      current = this.voices.at(-1)
      if (current) {
        current.gain.gain.cancelScheduledValues(now)
        current.gain.gain.setValueAtTime(1, now)
        current.fadeAt = undefined
        // Only the last stop() counts: this one puts off the faded song's end.
        current.src.stop(now + 1e7)
      }
    }
    if (current?.piece === piece && current.fadeAt === undefined) return
    const sting = stings.has(cue),
      fight = fights.has(cue)
    const at =
      !current || sting || current.fadeAt !== undefined
        ? now + 0.05
        : now + toBar(current.song, now - current.t0)
    if (current && current.fadeAt === undefined) this.fade(current, at, sting ? 0.4 : fight ? 0.6 : 3)
    this.start(piece, song, buffer, at, fight || sting ? 0.02 : 1.2)
    this.evict()
  }
  /**
   * Plays a short piece once over the song of the moment. It starts on the
   * song's next bar line; the song sinks under it by 20 dB, since the two may
   * not share a key, and rises again as the piece rings out.
   */
  async over(piece: string) {
    const asked = this.c.currentTime,
      song = (await this.manifest)?.songs[piece]
    if (!song || this.above) return
    const buffer = await this.buffer(piece)
    const now = this.c.currentTime,
      cue = this.wanted
    // Too late, or the run is over.
    if (!buffer || this.above || now - asked > 4 || !cue || cue === 'menu' || stings.has(cue)) return this.evict()
    const current = this.voices.at(-1),
      at = Math.max(now + 0.05, current && current.t0 <= now ? now + toBar(current.song, now - current.t0) : 0),
      src = this.c.createBufferSource(),
      gain = this.c.createGain(),
      bed = this.bed.gain,
      rings = Math.max(at + 0.5, at + song.seconds - 4)
    src.buffer = buffer
    src.connect(gain).connect(this.out)
    bed.setValueAtTime(1, at)
    bed.linearRampToValueAtTime(0.1, at + 0.4)
    bed.setValueAtTime(0.1, rings)
    bed.linearRampToValueAtTime(1, rings + 3)
    src.start(at)
    this.above = { src, gain }
    src.onended = () => {
      gain.disconnect()
      if (this.above?.src === src) this.above = undefined
      if (handheld) release(buffer)
    }
    this.evict()
  }
  /** Takes back a piece playing over the songs: the run has ended. */
  private hush() {
    if (!this.above) return
    const { src, gain } = this.above,
      now = this.c.currentTime,
      bed = this.bed.gain,
      level = bed.value
    this.above = undefined
    gain.gain.setValueAtTime(1, now)
    gain.gain.linearRampToValueAtTime(0, now + 0.4)
    src.stop(now + 0.45)
    bed.cancelScheduledValues(now)
    bed.setValueAtTime(level, now)
    bed.linearRampToValueAtTime(1, now + 0.4)
  }
  /** Lets go of every decoded song that isn't playing. */
  private evict() {
    for (const name of this.buffers.keys())
      if (!this.voices.some((v) => v.piece === name)) this.buffers.delete(name)
    // A phone keeps only the files that can't wait for the browser's cache.
    if (handheld)
      for (const name of this.files.keys()) if (!keeps(name)) this.files.delete(name)
  }
  private start(piece: string, song: Song, buffer: AudioBuffer, at: number, rise: number) {
    const src = this.c.createBufferSource(),
      gain = this.c.createGain()
    src.buffer = buffer
    if (song.loop) {
      const l = loopPoints(song)
      src.loop = true
      src.loopStart = l.start
      src.loopEnd = l.end
    }
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(1, at + rise)
    src.connect(gain).connect(this.bed)
    src.start(at)
    const v: Voice = { piece, song, src, gain, t0: at }
    // A sting ends by itself; afterwards nothing plays until the next cue.
    src.onended = () => this.drop(v)
    this.voices.push(v)
  }
  private fade(v: Voice, at: number, length: number) {
    v.gain.gain.setValueAtTime(1, at)
    v.gain.gain.linearRampToValueAtTime(0, at + length)
    v.src.stop(at + length + 0.05)
    v.fadeAt = at
  }
  private drop(v: Voice, next?: AudioBuffer) {
    const i = this.voices.indexOf(v)
    if (i < 0) return
    this.voices.splice(i, 1)
    v.src.onended = null
    try {
      v.src.stop()
    } catch {
      /* already stopped */
    }
    v.gain.disconnect()
    this.evict()
    // Another voice may still be on the same copy, or about to be.
    const { buffer } = v.src
    if (handheld && buffer && buffer !== next && !this.voices.some((o) => o.src.buffer === buffer))
      release(buffer)
  }
}
