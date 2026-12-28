// The microphone, for voice chat. The browser asks the player before it opens;
// what comes in goes to this page and nowhere else (src/friends/voice.ts sends
// what is said while the button is held).

// Runs beside the sound, so a slow picture delays what is said and loses none
// of it. What it hears while the button is up goes no further than this. The
// browser has a switch for that (`enabled`), but Safari takes up to a quarter
// of a second to act on it and loses pieces for a while after. Written out
// here: a file of its own would need its own place in every build and in the
// offline copy.
const code = `registerProcessor('atx-mic', class extends AudioWorkletProcessor {
  constructor() {
    super(); this.all = new Float32Array(1024); this.n = 0; this.live = false
    this.port.onmessage = ({ data }) => { this.live = data; this.n = 0 }
  }
  process([[x]]) {
    if (!x || !this.live) return true
    this.all.set(x, this.n)
    this.n += x.length
    if (this.n >= this.all.length) { this.port.postMessage(this.all); this.n = 0 }
    return true
  }
})`
const known = new WeakMap<BaseAudioContext, Promise<void>>()
function ready(c: AudioContext) {
  let made = known.get(c)
  if (!made) {
    const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))
    known.set(c, (made = c.audioWorklet.addModule(url).finally(() => URL.revokeObjectURL(url))))
    made.catch(() => known.delete(c))
  }
  return made
}

/** Why there is none: refused, no such thing here, or taken by something else. */
export type Trouble = 'refused' | 'missing' | 'taken'
export const troubleOf = (e: unknown): Trouble => {
  const name = (e as Error | undefined)?.name
  return name === 'NotAllowedError' || name === 'SecurityError' ? 'refused' : name === 'NotReadableError' || name === 'AbortError' ? 'taken' : 'missing'
}

export class Mic {
  private constructor(
    private readonly track: MediaStreamTrack,
    private readonly worker: AudioWorkletNode,
    private readonly nodes: AudioNode[]
  ) {}
  /** `hear` gets what comes in, at the context's own rate. `ended`: unplugged, or taken away. */
  static async open(c: AudioContext, hear: (piece: Float32Array) => void, ended: () => void): Promise<Mic> {
    if (!navigator.mediaDevices?.getUserMedia || !c.audioWorklet) throw new DOMException('', 'NotFoundError')
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
    })
    const [track] = stream.getAudioTracks()
    try {
      // An iPhone may stop the sound as the microphone opens.
      if (c.state !== 'running') void c.resume().catch(() => {})
      await ready(c)
      const from = c.createMediaStreamSource(stream),
        node = new AudioWorkletNode(c, 'atx-mic', { channelCount: 1, channelCountMode: 'explicit' }),
        // It says nothing itself, but one that leads nowhere may never be run.
        nowhere = c.createGain()
      nowhere.gain.value = 0
      from.connect(node).connect(nowhere).connect(c.destination)
      node.port.onmessage = ({ data }) => hear(data as Float32Array)
      track.onended = ended
      return new Mic(track, node, [from, node, nowhere])
    } catch (e) {
      track.stop()
      throw e
    }
  }
  /** Otherwise what it hears is thrown away where it comes in. */
  set live(on: boolean) {
    this.worker.port.postMessage(on)
  }
  close() {
    this.track.onended = null
    this.track.stop()
    for (const n of this.nodes) n.disconnect()
  }
}
