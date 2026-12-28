import { dist } from './city'
import { decodeAudio, handheld, songRate } from './device'
import { free } from './free'
import { outageHour } from './gridPower'
import { away, hunting, noticed } from './hunting'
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
/** What a moment calls for: a song, or none. */
export type Choice = Cue | 'rest'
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

// A fight is on when four are after the player within 25 m and one of them is
// close, when eight are, or when a blow has landed with three about. It lasts
// while two still come within 30 m, or one is close.
const fight = { near: 25, four: 4, close: 12, many: 8, struck: 3, keep: 2, keepNear: 30 }
// Seconds before the fight music lets go once nobody comes, and the least it plays.
const calm = 2.5,
  least = 12
// A Gorger's music holds this long after it.
const lull = 6
// Then the street is left to itself for this long, before a song may begin.
const after = [35, 60]
// A song of the hour or the place plays through once and rests this long. One
// that was driven off by a crowd gathering comes back sooner.
const rest = [130, 240],
  driven = [45, 90]
// A song begins only once nobody has been on their way for this long, or it
// would be driven off again in its first bars. When a moment begins, those who
// merely stand about are let be for a while: the song opens on the crowded
// street, and sinks as they turn to come.
const settled = 3,
  opening = [25, 45]
// A Gorger is met within 70 m and left behind beyond 110 m.
const gorgerMet = 70,
  gorgerLeft = 110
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
 * Picks the cue for a moment of play, or 'rest'. Music plays when a moment
 * begins and then leaves a long quiet, so that the city can be heard. As the
 * infected gather the song sinks (`level`) and goes: its leaving is the warning.
 * `shore` is the distance to the lake in metres, 0 on it, `has` says whether a
 * cue has its song (the lake and the last stretch pass without), `length` how
 * long a song is, and `reach` how far off the player is noticed (src/hunting.ts).
 */
export class Director {
  cue?: Choice
  /** How much of the song is left as they gather, 0 to 1. A fight's own music is never held back. */
  level = 1
  /** A fight is coming: its music should be ready to play. */
  soon = false
  /** Songs follow one another without a rest, as the player may prefer. */
  always = false
  private fought = -Infinity
  private began = 0
  private needed = -Infinity
  private moment?: Cue
  private turned = -Infinity
  private stirred = -Infinity
  private due = 0
  private gone = 0
  private lakeside = false
  private arrived?: number
  private crowds?: { of: Simulation['state']['sectors']; most: number[]; last: number[] }
  constructor(private readonly luck: () => number = Math.random) {}
  private between([a, b]: number[]) {
    return this.always ? 0 : a + (b - a) * this.luck()
  }
  pick(
    s: Simulation['state'],
    p: Player,
    t: number,
    shore = Infinity,
    has: (cue: Cue) => boolean = () => true,
    length: (cue: Cue) => number = () => 120,
    reach = noticed.walking
  ): Choice {
    const lake = this.atLake(p, t, shore)
    this.level = 1
    this.soon = false
    // The streak only runs while no infected are left, so there is no fight to interrupt.
    const left = 24 - s.streak
    if (s.streak > 0 && left <= lastHours && left * s.secondsPerHour <= lastSeconds && has('last'))
      return (this.cue = 'last')
    const ride = p.vehicle || p.seat,
      v = ride ? s.vehicles.find((x) => x.id === ride) : undefined
    if (v?.name === 'Grackle' && v.air && !v.air.landed) return (this.cue = 'flight')
    let gorger = Infinity,
      near = 0,
      keep = 0,
      close = 0,
      coming = 0,
      press = 0,
      about = 0
    for (const z of s.zombies) {
      if (z.hp <= 0 || z.inside !== p.inside) continue
      const d = away(z, p)
      if (z.kind === 'gorger') gorger = Math.min(gorger, d)
      if (d > 70) continue
      about += 1 - d / 70
      if (d > 45 || !hunting(z, p, reach, s)) continue
      coming++
      press += 1.2 - d / 45
      if (d < fight.keepNear) keep++
      if (d < fight.near) near++
      if (d < fight.close) close++
    }
    if (gorger < (this.cue === 'gorger' ? gorgerLeft : gorgerMet)) {
      this.fought = t
      return (this.cue = 'gorger')
    }
    const on = this.cue === 'horde' || this.cue === 'gorger'
    if (
      on
        ? keep >= fight.keep || close > 0
        : (near >= fight.four && close > 0) || near >= fight.many || (p.hurt > 3.5 && near >= fight.struck)
    ) {
      if (this.cue !== 'horde') this.began = t
      this.fought = this.needed = t
      this.soon = true
      return (this.cue = 'horde')
    }
    if (this.cue === 'gorger' && t - this.fought < lull) return this.cue
    if (coming >= 3) this.needed = t
    // With this many on their way there will be no time to unpack a song.
    this.soon = t - this.needed < 15
    if (this.cue === 'horde' && (t - this.fought < calm || t - this.began < least)) return this.cue
    // Nobody is coming any more: nothing but the street, for a while.
    if (on) this.due = Math.max(this.due, t + this.between(after))
    if (coming) this.stirred = t
    const hour = s.hours % 24,
      moment = lake && has('lake') ? 'lake' : hour >= 19 || hour < 6 ? 'night' : s.hours >= (s.outage ?? outageHour) ? 'outage' : 'day'
    if (moment !== this.moment) {
      // Coming away from the water is no moment of its own.
      if (this.moment !== 'lake' || moment === 'lake') this.due = on ? this.due : Math.min(this.due, t)
      else this.due = Math.max(this.due, t + this.between(rest))
      this.moment = moment
      this.turned = t
    }
    const age = t - this.turned,
      standing = Math.max(0, Math.min(1, (age - opening[0]) / (opening[1] - opening[0])))
    this.level = this.always ? 1 : Math.max(0, 1 - Math.max(0, press - 0.3) / 1.9 - (standing * Math.max(0, about - 3)) / 9)
    if (this.cue === moment) {
      if (this.level > 0.05) this.gone = t
      if (t - this.began < length(moment) && t - this.gone < 4) return moment
      this.due = t + this.between(t - this.gone < 4 ? rest : driven)
      if (this.always) this.began = this.gone = t
      return (this.cue = this.always ? moment : 'rest')
    }
    if (!this.always && (t < this.due || this.level < 0.6 || (standing && t - this.stirred < settled))) return (this.cue = 'rest')
    this.began = this.gone = t
    return (this.cue = moment)
  }
  /** A district nearby is clear: the song of the hour comes in after the piece that says so. */
  praise(t: number, seconds: number) {
    this.due = Math.min(this.due, t + seconds)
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
  /** Turned down as the infected gather. */
  thin: GainNode
  thinned: number
  t0: number
  fadeAt?: number
}

/**
 * Plays the songs on one bus. A change of cue waits for the next bar line of
 * what is playing, then crossfades, quickly into a fight. A song that has had
 * its time fades by itself, and the fight music stops on its next bar line.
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
  private wanted?: Choice
  private kept?: string
  /** How loud the song of the moment is, 0 when none plays. */
  level = 0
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
  /** Seconds a song takes to play through. */
  length = (cue: Cue) => {
    const song = this.songs[pieces[cue]]
    return song ? (song.loop?.end ?? song.seconds) : 120
  }
  want(cue: Choice) {
    if (cue === this.wanted) return
    this.wanted = cue
    if (cue === 'rest') return this.rest()
    if (cue === 'menu' || stings.has(cue)) this.hush()
    void this.bring(cue)
  }
  /** Turns the song of the moment down as the infected gather, and up again. */
  thin(level: number) {
    const v = this.voices.at(-1),
      now = this.c.currentTime,
      playing = v && v.t0 <= now && (v.fadeAt === undefined || v.fadeAt > now)
    this.level = playing ? level : 0
    if (!v || v.thinned === level) return
    v.thinned = level
    v.thin.gain.setTargetAtTime(level * level, now, level < 1 ? 1.1 : 0.4)
  }
  /** Keeps a song unpacked while it may be needed at any moment. */
  prepare(cue?: Cue) {
    const piece = cue && pieces[cue],
      was = this.kept
    if (piece === was) return
    this.kept = piece
    if (piece && piece in this.songs) void this.buffer(piece)
    const idle = was && !this.voices.some((v) => v.piece === was) ? this.buffers.get(was) : undefined
    this.evict()
    if (handheld) void idle?.then((b) => b && release(b))
  }
  private rest() {
    const now = this.c.currentTime
    let v = this.voices.at(-1)
    if (v && v.t0 > now) {
      // Not begun yet: it never does, and what it was to replace fades as it was told to.
      this.drop(v)
      v = this.voices.at(-1)
    }
    if (!v || v.fadeAt !== undefined) return
    const loud = v.piece === pieces.horde || v.piece === pieces.gorger
    if (loud) this.fade(v, now + toBar(v.song, now - v.t0), 0.6)
    else this.fade(v, now, 8)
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
    if (!buffer || this.above || now - asked > 4 || !cue || cue === 'menu' || (cue !== 'rest' && stings.has(cue))) return this.evict()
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
      if (name !== this.kept && !this.voices.some((v) => v.piece === name)) this.buffers.delete(name)
    // A phone keeps only the files that can't wait for the browser's cache.
    if (handheld)
      for (const name of this.files.keys()) if (!keeps(name)) this.files.delete(name)
  }
  private start(piece: string, song: Song, buffer: AudioBuffer, at: number, rise: number) {
    const src = this.c.createBufferSource(),
      gain = this.c.createGain(),
      thin = this.c.createGain()
    src.buffer = buffer
    if (song.loop) {
      const l = loopPoints(song)
      src.loop = true
      src.loopStart = l.start
      src.loopEnd = l.end
    }
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(1, at + rise)
    src.connect(gain).connect(thin).connect(this.bed)
    src.start(at)
    const v: Voice = { piece, song, src, gain, thin, thinned: 1, t0: at }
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
    v.thin.disconnect()
    this.evict()
    // Another voice may still be on the same copy, or about to be.
    const { buffer } = v.src
    if (handheld && buffer && buffer !== next && v.piece !== this.kept && !this.voices.some((o) => o.src.buffer === buffer))
      release(buffer)
  }
}
