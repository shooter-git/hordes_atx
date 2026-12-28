import bank from './data/sfx.json'
import type { Player, Simulation } from './sim'
import { waterside } from './waterside'

// Exposure and high-frequency cutoff in Hz. These are mix decisions for
// shelter and foliage, not measured acoustic properties of the districts.
export const districts: Record<string, [number, number]> = {
  'UT South': [1.02, 2860],
  'West Campus': [0.84, 1580],
  'Museum District': [0.94, 2030],
  'Medical District': [0.86, 1540],
  'Judges Hill': [1.06, 3020],
  Capitol: [1.04, 3160],
  Waterloo: [1.02, 2720],
  Courthouse: [0.85, 1610],
  'Old West': [1, 2510],
  Congress: [0.87, 1170],
  'Red River': [0.92, 1710],
  'Sixth Street': [0.79, 1230],
  'Market District': [0.91, 1720],
  'Republic Square': [0.98, 2470],
  Warehouse: [0.8, 1310],
  Seaholm: [1, 1990],
  'Convention Center': [0.76, 1050],
  Rainey: [0.9, 1800],
  // Bright wind over a lawn beside the lake is taken for running water.
  'Auditorium Shores': [1.04, 1500],
  'South First': [1.05, 2290],
  SoCo: [0.97, 2140],
  Zilker: [1.05, 1500],
}

const unit = (n: number) => Math.max(0, Math.min(1, n))

/**
 * How hard the wind blows just now, 0 to 1, and its level and its treble, round 1. A steady
 * rush of leaves is taken for a river. Gusts, brighter as they rise, are wind.
 */
export function gust(t: number) {
  const v = unit(0.5 + 0.3 * Math.sin(t * 0.67 + 1.6 * Math.sin(t * 0.11)) + 0.2 * Math.sin(t * 0.41 + 2) + 0.12 * Math.sin(t * 1.33))
  return { force: v, level: 0.2 + 1.05 * v ** 1.5, hz: 0.55 + 0.5 * v }
}

export function soundscape(sim: Simulation, p: Player) {
  const { hours, sectors } = sim.state
  const hour = hours % 24
  const day = unit(Math.min(hour - 5.5, 20.5 - hour) / 2)
  // Across a district boundary, interpolate through the same mix on
  // either side. Do not restart a stream every time the label changes.
  let sum = 0,
    exposure = 0,
    brightness = 0,
    nearest = Infinity
  for (const s of sectors) nearest = Math.min(nearest, Math.hypot(s.x - p.x, s.z - p.z))
  for (const s of sectors) {
    const w = unit(1 - (Math.hypot(s.x - p.x, s.z - p.z) - nearest) / 90)
    if (!w) continue
    const [open, hz] = districts[s.name] ?? [1, 1800]
    exposure += w * open
    brightness += w * hz
    sum += w
  }
  const shelter = p.inside ? 0.25 : 1
  const water = waterside(sim, p)
  // Down by the lake it is still. A bridge stands up in the wind.
  const still = unit((12 - p.y) / 6) * (sim.water(p.x, p.z) ? 1 : 1 - sim.shoreDistance(p.x, p.z, 60) / 60)
  return {
    wind: ((water.under ? 0.02 : 0.098 + day * 0.062) * shelter * exposure * (1 - 0.55 * still)) / sum,
    cutoff: water.under ? 400 : ((p.inside ? 0.36 : 1) * (0.55 + 0.45 * day) * (1 - 0.35 * still) * brightness) / sum,
    /** 1 on the lake and at its edge, where no gust comes up. */
    still,
    creek: 0.2 * shelter * water.creek,
    /** The most treble that comes through from the water. */
    clear: water.under ? 400 : p.inside ? 780 : 6500,
  }
}

type Layer = 'ambience-wind' | 'ambience-creek'
// Some mobile browsers permit the first media element started by a tap
// but block later ones. Decode only the active take on those devices.
// Both recordings are band-limited below 8 kHz.
class Track {
  readonly gain: GainNode
  readonly element = new Audio()
  private readonly src: MediaElementAudioSourceNode
  private readonly controller = new AbortController()
  private readonly formats: string[]
  private blob?: Blob
  private buffer?: AudioBuffer
  private source?: AudioBufferSourceNode
  private offset = 0
  private started = 0
  private paused = false
  private decoding = false
  failed = false

  constructor(
    private readonly context: AudioContext,
    private readonly path: string,
    ext: string,
    out: AudioNode
  ) {
    this.element.loop = true
    this.element.preload = 'auto'
    this.gain = context.createGain()
    this.gain.gain.value = 0
    this.src = context.createMediaElementSource(this.element)
    this.src.connect(this.gain).connect(out)
    this.formats = ext === '.webm' ? ['.webm', '.mp3'] : ['.mp3']
    void this.load()
  }

  get ready() {
    return !!this.source || (!this.element.paused && this.element.readyState >= 2)
  }

  get position() {
    if (!this.buffer) return this.element.currentTime
    const elapsed = this.source ? this.context.currentTime - this.started : 0
    return (this.offset + elapsed) % this.buffer.duration
  }

  get remaining() {
    return (this.buffer?.duration ?? this.element.duration) - this.position
  }

  private release() {
    this.element.onerror = null
    this.element.pause()
    if (this.element.src) URL.revokeObjectURL(this.element.src)
    this.element.removeAttribute('src')
    this.element.load()
    this.blob = undefined
  }

  private async load() {
    const { signal } = this.controller
    if (signal.aborted) return
    const ext = this.formats.shift()
    if (!ext) {
      this.failed = true
      return
    }
    try {
      const response = await fetch(this.path + ext, { signal })
      if (!response.ok) throw Error(response.statusText)
      const blob = await response.blob()
      if (signal.aborted) return
      this.blob = blob
      this.element.onerror = () => {
        this.release()
        void this.load()
      }
      this.element.src = URL.createObjectURL(blob)
      if (!this.paused) void this.play()
    } catch {
      void this.load()
    }
  }

  private async play() {
    if (this.paused || this.decoding || this.controller.signal.aborted) return
    if (this.buffer) {
      if (this.source) return
      const node = this.context.createBufferSource()
      node.buffer = this.buffer
      node.loop = true
      node.connect(this.gain)
      this.started = this.context.currentTime
      node.start(this.started, this.offset)
      this.source = node
      return
    }
    const blob = this.blob
    if (!blob) return
    try {
      await this.element.play()
    } catch (error) {
      // A pause interrupts play() too. Only a policy rejection needs
      // the alternate playback path. Media errors retry MP3 via onerror.
      if (
        !(error instanceof DOMException && error.name === 'NotAllowedError') ||
        this.blob !== blob ||
        this.decoding
      )
        return
      this.decoding = true
      this.offset = this.element.currentTime
      this.release()
      try {
        const decoder = new OfflineAudioContext(1, 1, 16000)
        const decoded = await decoder.decodeAudioData(await blob.arrayBuffer())
        if (!this.controller.signal.aborted) this.buffer = decoded
      } catch {
        void this.load()
      } finally {
        this.decoding = false
      }
      if (this.buffer) void this.play()
    }
  }

  silence(paused: boolean) {
    this.paused = paused
    if (!paused) {
      void this.play()
      return
    }
    this.element.pause()
    if (this.source) {
      this.offset = this.position
      this.source.stop()
      this.source.disconnect()
      this.source = undefined
    }
  }

  dispose() {
    this.controller.abort()
    this.silence(true)
    this.release()
    this.buffer = undefined
    this.src.disconnect()
    this.gain.disconnect()
  }
}

// A layer owns at most one playing and one incoming stream. Keep the
// outgoing file looping while a slow download or an MP3 retry finishes.
export class Ambience {
  private current?: Track
  private incoming?: Track
  private fadeAt?: number
  private retireAt?: number
  private retryAt = 0
  private next: number
  private pausedAt?: number
  private readonly level: GainNode
  private readonly filter: BiquadFilterNode

  constructor(
    private readonly context: AudioContext,
    private readonly layer: Layer,
    private readonly base: string,
    private readonly ext: string,
    out: AudioNode
  ) {
    this.next = Math.floor(Math.random() * bank[layer])
    this.level = context.createGain()
    this.level.gain.value = 0
    this.filter = context.createBiquadFilter()
    this.filter.type = 'lowpass'
    this.filter.Q.value = -3
    this.level.connect(this.filter).connect(out)
  }

  silence(muted: boolean) {
    const now = this.context.currentTime
    if (muted === (this.pausedAt !== undefined)) return
    if (muted) this.pausedAt = now
    else if (this.pausedAt !== undefined) {
      const elapsed = now - this.pausedAt
      if (this.fadeAt !== undefined) this.fadeAt += elapsed
      if (this.retireAt !== undefined) this.retireAt += elapsed
      this.pausedAt = undefined
    }
    this.current?.silence(muted)
    this.incoming?.silence(muted)
  }

  private open() {
    const key = this.layer + '-' + (1 + this.next)
    this.next = (this.next + 1) % bank[this.layer]
    return new Track(this.context, this.base + key, this.ext, this.level)
  }

  update(volume: number, hz: number) {
    if (this.pausedAt !== undefined) return
    const now = this.context.currentTime
    this.level.gain.setTargetAtTime(volume, now, 0.48)
    this.filter.frequency.setTargetAtTime(hz, now, 0.65)
    if (volume <= 0) {
      this.retireAt ??= now + 3
      if (now >= this.retireAt) {
        this.current?.dispose()
        this.incoming?.dispose()
        this.current = this.incoming = undefined
        this.fadeAt = undefined
      }
      return
    }
    this.retireAt = undefined
    if (this.current?.failed) {
      this.current.dispose()
      this.current = undefined
      this.fadeAt = undefined
    }
    if (this.incoming?.failed) {
      this.incoming.dispose()
      this.incoming = undefined
      this.fadeAt = undefined
      this.current?.gain.gain.setTargetAtTime(1, now, 0.1)
      this.retryAt = now + 3
    }
    const playing = this.current
    if (!this.incoming && now >= this.retryAt && (!playing || playing.remaining <= 4)) {
      this.incoming = this.open()
    }
    const next = this.incoming
    if (!next?.ready) return
    this.fadeAt ??= now
    const phase = this.current ? unit((now - this.fadeAt) / 2.5) : 1
    const theta = (phase * Math.PI) / 2
    next.gain.gain.setTargetAtTime(Math.sin(theta), now, 0.1)
    this.current?.gain.gain.setTargetAtTime(Math.cos(theta), now, 0.1)
    if (phase === 1 && (!this.current || this.current.gain.gain.value < 0.005)) {
      this.current?.dispose()
      this.current = next
      this.incoming = undefined
      this.fadeAt = undefined
    }
  }
}
