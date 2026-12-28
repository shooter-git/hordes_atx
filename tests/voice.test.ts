// Voice chat (src/friends/voice.ts): what speech is made into and read from,
// when it is sent, and how it is put back together on a line that stumbles.
import { resolveObjectURL } from 'node:buffer'
import assert from 'node:assert/strict'
import test from 'node:test'
import { base64 } from '../src/ats/wire'
import { isSpeech } from '../src/friends/protocol'
import { bytes, Packer, rate, Resampler, samples, unpack } from '../src/friends/speech'
import { Voice, type Booth } from '../src/friends/voice'

// As near to a voice as a few lines come: a buzz through three moving
// resonances, a syllable every half second or so, and hisses between them.
function voice(seconds: number) {
  const out = new Float32Array(seconds * rate),
    was = new Float32Array(6)
  let turn = 0,
    seed = 7
  for (let i = 0; i < out.length; i++) {
    const t = i / rate
    turn += (120 + 25 * Math.sin(t * 5)) / rate
    seed = (seed * 1103515245 + 12345) & 0x7fffffff
    let v = 0
    ;[[500 + 250 * Math.sin(t * 7), 80, 1], [1500 + 500 * Math.sin(t * 4 + 1), 110, 0.5], [2600, 160, 0.25]].forEach(([hz, wide, much], k) => {
      const r = Math.exp((-Math.PI * wide) / rate),
        y = (2 * (turn % 1) - 1) * (1 - r) + 2 * r * Math.cos((2 * Math.PI * hz) / rate) * was[k * 2] - r * r * was[k * 2 + 1]
      was[k * 2 + 1] = was[k * 2]
      was[k * 2] = y
      v += y * much
    })
    const hiss = Math.sin(t * 6.9 + 2) > 0.75
    out[i] = hiss ? (seed / 0x40000000 - 1) * 0.05 : v * Math.max(0, Math.sin(t * 13.8)) ** 0.6 * 0.45
  }
  return out
}
const power = (a: ArrayLike<number>) => Array.from(a).reduce((n, v) => n + v * v, 0) / a.length
const db = (of: number, to: number) => 10 * Math.log10(of / to)

test('speech comes back as it went, whichever pieces of it arrive', () => {
  const said = voice(4),
    packer = new Packer(),
    clean: number[] = []
  let all = 0,
    off = 0
  for (let i = 0; i + samples <= said.length; i += samples) {
    const piece = said.subarray(i, i + samples),
      packed = packer.pack(piece)
    assert.equal(packed.length, bytes)
    assert.ok(isSpeech(base64(packed)), 'the relay lets it through')
    // Read on its own, without the ones before it.
    const heard = unpack(packed)!,
      wrong = piece.map((v, k) => v - heard[k])
    all += power(piece)
    off += power(wrong)
    if (power(piece) > 1e-4) clean.push(db(power(piece), power(wrong)))
  }
  assert.ok(db(all, off) > 20, `${db(all, off).toFixed(1)} dB over its own noise`)
  assert.ok(Math.min(...clean) > 10, `${Math.min(...clean).toFixed(1)} dB at worst`)
  // Silence is silent.
  const nothing = new Packer().pack(new Float32Array(samples))
  assert.ok(Math.max(...unpack(nothing)!.map(Math.abs)) < 0.001)
  // Too loud is only cut short, and rubbish is nothing.
  assert.ok(unpack(new Packer().pack(new Float32Array(samples).fill(9)))!.every((v) => v <= 1))
  assert.equal(unpack(new Uint8Array(5)), undefined)
  assert.equal(unpack(new Uint8Array(bytes).fill(255)), undefined)
})

test('a voice keeps its pitch, loudness and length at any sound card’s rate, without a seam', () => {
  for (const [from, to] of [[48000, rate], [44100, rate], [96000, rate], [rate, 48000], [rate, 44100], [rate, 24000]]) {
    const change = new Resampler(from, to),
      out: number[] = []
    for (let i = 0; i < from; i += 1024)
      out.push(...change.push(Float32Array.from({ length: Math.min(1024, from - i) }, (_, k) => 0.5 * Math.sin((2 * Math.PI * 1000 * (i + k)) / from))))
    assert.ok(Math.abs(out.length - to) <= 40, `${from} to ${to}: ${out.length}`)
    const wave = (f: (a: number) => number) => out.slice(1000).reduce((n, v, i) => n + v * f((2 * Math.PI * 1000 * (i + 1000)) / to), 0) / ((out.length - 1000) / 2)
    const [c, s] = [wave(Math.cos), wave(Math.sin)]
    assert.ok(Math.abs(Math.hypot(c, s) - 0.5) < 0.01, `${from} to ${to}: ${Math.hypot(c, s)}`)
    const rest = out.slice(1000).map((v, i) => v - c * Math.cos((2 * Math.PI * 1000 * (i + 1000)) / to) - s * Math.sin((2 * Math.PI * 1000 * (i + 1000)) / to))
    assert.ok(db(0.125, power(rest)) > 45, `${from} to ${to}: ${db(0.125, power(rest)).toFixed(0)} dB`)
  }
  // What the relay's pieces can't hold is gone, not turned into a whistle.
  const high = new Resampler(48000, rate).push(Float32Array.from({ length: 48000 }, (_, i) => Math.sin((2 * Math.PI * 11000 * i) / 48000)))
  assert.ok(db(power(high.slice(500)), 0.5) < -50)
})

// A sound card that notes what is played on it and when.
class Node {
  gain = { value: 1, setTargetAtTime() {} }
  threshold = { value: 0 }
  ratio = { value: 0 }
  attack = { value: 0 }
  release = { value: 0 }
  connect(to: unknown) {
    return to
  }
  disconnect() {}
}
class Card {
  state = 'running'
  currentTime = 1
  readonly played: { at: number; sound: Float32Array }[] = []
  constructor(readonly sampleRate = 48000) {}
  createGain = () => new Node()
  createDynamicsCompressor = () => new Node()
  createBuffer(_: number, length: number) {
    const sound = new Float32Array(length)
    return { sound, copyToChannel: (a: Float32Array) => sound.set(a) }
  }
  createBufferSource() {
    return Object.assign(new Node(), {
      buffer: undefined as unknown as { sound: Float32Array },
      start: function (this: { buffer: { sound: Float32Array } }, at: number) {
        card(this).push({ at, sound: this.buffer.sound })
      },
    })
  }
}
let now = 0
let playing: Card
const card = (_: unknown) => playing.played
function table(rateOf = 48000) {
  playing = new Card(rateOf)
  const sent: string[] = [],
    shares: number[] = []
  const booth: Booth = { context: () => playing as unknown as AudioContext, voices: () => new Node() as unknown as AudioNode, giveWay: (n) => shares.push(n) }
  const chat = new Voice(booth, (b) => sent.push(b), () => {}, () => now)
  return { chat, sent, shares, card: playing }
}
// A microphone in the browser's place.
function browser(answer: () => Promise<unknown>) {
  const made = { hear: undefined as ((e: { data: Float32Array }) => void) | undefined, live: false, track: { stopped: false, onended: null as (() => void) | null, stop() { this.stopped = true } }, asked: 0 }
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { mediaDevices: { getUserMedia: () => (made.asked++, answer().then(() => ({ getAudioTracks: () => [made.track] }))) } },
  })
  // The worker beside the sound is the real one, with this side of its line played.
  type Worker = { port: { onmessage?: (e: { data: boolean }) => void }; process(x: Float32Array[][]): boolean }
  let Made: new () => Worker
  const base = class { port = { postMessage: (data: Float32Array) => heard?.({ data }) } }
  let heard: ((e: { data: Float32Array }) => void) | undefined
  Object.assign(globalThis, {
    AudioWorkletNode: class extends Node {
      port
      constructor() {
        super()
        const worker = new Made()
        made.hear = ({ data }) => { for (let i = 0; i < data.length; i += 128) worker.process([[data.slice(i, i + 128)]]) }
        this.port = {
          set onmessage(f: typeof heard) { heard = f },
          postMessage: (data: boolean) => { made.live = data; worker.port.onmessage!({ data }) },
        }
      }
    },
  })
  const addModule = async (url: string) =>
    void new Function('AudioWorkletProcessor', 'registerProcessor', await resolveObjectURL(url)!.text())(base, (_: string, made: typeof Made) => (Made = made))
  Object.assign(playing, { audioWorklet: { addModule }, createMediaStreamSource: () => new Node(), destination: new Node() })
  return made
}
const settle = () => new Promise((r) => setTimeout(r))

test('nothing is sent but what is said while the button is held', async () => {
  const { chat, sent, shares } = table()
  const mic = browser(async () => {})
  chat.hold('key', true)
  assert.ok(!chat.talking && !mic.asked, 'off until it is turned on')
  await chat.turn(true)
  assert.equal(mic.asked, 1)
  assert.equal(mic.live, false, 'open, but deaf until the button is held')
  const say = (seconds: number) => {
    for (let i = 0; i < seconds * 48000; i += 1024, now += 1024 / 48) mic.hear!({ data: Float32Array.from({ length: 1024 }, (_, k) => 0.4 * Math.sin((i + k) * 0.05)) })
  }
  say(1)
  assert.equal(sent.length, 0)
  chat.hold('key', true)
  assert.ok(mic.live)
  say(1)
  assert.ok(Math.abs(sent.length - 16.5) < 1, sent.length + ' pieces')
  assert.equal(chat.state, 'talking')
  assert.equal(shares.at(-1), 0.35, 'the game gives way')
  // Held twice over, by a thumb and a key: let go only when both are.
  chat.hold('finger 1', true)
  chat.hold('key', false)
  assert.ok(chat.talking)
  const before = sent.length
  chat.hold('finger 1', false)
  say(1)
  assert.ok(sent.length - before <= 2, 'only the piece they let go in, and one to die away in')
  assert.equal(mic.live, false)
  assert.equal(shares.at(-1), 1)
  // It comes in softly and goes out again.
  const [first, last] = [unpack(Uint8Array.from(atob(sent[0]), (c) => c.charCodeAt(0)))!, unpack(Uint8Array.from(atob(sent.at(-1)!), (c) => c.charCodeAt(0)))!]
  assert.ok(Math.max(...first.slice(0, 16).map(Math.abs)) < 0.06 && Math.max(...first.slice(300).map(Math.abs)) > 0.3)
  assert.ok(Math.max(...last.slice(-4).map(Math.abs)) < 0.02, 'no click at the end')
  // A microphone that gives nothing is said to.
  chat.hold('key', true)
  for (let i = 0; i < 200; i++, now += 1024 / 48) mic.hear!({ data: new Float32Array(1024) })
  assert.equal(chat.state, 'silent')
  // A finger never seen to leave the screen lets go by itself.
  now += 121_000
  chat.tick()
  assert.ok(!chat.talking)
  // Off, or out of the room: the microphone is given back.
  chat.leave()
  assert.ok(mic.track.stopped && !chat.on)
})

test('a microphone refused, missing or taken away leaves the listening as it was', async () => {
  const { chat, sent, card } = table()
  let mic = browser(() => Promise.reject(new DOMException('', 'NotAllowedError')))
  await chat.turn(true)
  assert.equal(chat.trouble, 'refused')
  chat.said(base64(new Packer().pack(new Float32Array(samples).fill(0.1))), 'p2', 'them')
  assert.equal(card.played.length, 1)
  // Allowed meanwhile: holding the button asks again.
  mic = browser(async () => {})
  chat.hold('key', true)
  await settle()
  assert.equal(chat.trouble, undefined)
  assert.ok(mic.hear && mic.live)
  // Unplugged. The next word opens the one there is now.
  mic.track.onended!()
  chat.hold('key', false)
  chat.hold('key', true)
  await settle()
  assert.equal(mic.asked, 2)
  // Turned off while the browser is still asking: not left open behind their back.
  await chat.turn(false)
  let answer!: () => void
  mic = browser(() => new Promise<void>((r) => (answer = r)))
  const turning = chat.turn(true)
  await settle()
  void chat.turn(false)
  answer()
  await turning
  assert.ok(mic.track.stopped)
  assert.equal(sent.length, 0)
})

test('a friend is heard in one piece, catches up after a stall, and can be muted', () => {
  const { chat, card } = table()
  browser(() => Promise.reject(new DOMException('', 'NotFoundError')))
  void chat.turn(true)
  const packer = new Packer(),
    said = voice(4)
  let at = 0
  const next = () => base64(packer.pack(said.subarray(at, (at += samples))))
  const seams = () => card.played.slice(1).map((p, i) => Math.round((p.at - card.played[i].at) * 48000) - card.played[i].sound.length)
  // Steady, give or take what a line does to it.
  for (let i = 0; i < 20; i++) {
    chat.said(next(), 'p2', 'them')
    card.currentTime += 0.06 + (i % 2 ? 0.03 : -0.03)
  }
  assert.deepEqual(new Set(seams()), new Set([0]), 'each begins where the last ended')
  assert.ok(card.played[0].at - 1 >= 0.1 && card.played[0].at - 1 < 0.13)
  assert.ok(chat.speaks('p2') && !chat.speaks('p3'))
  // Nothing for half a second, and then all of it at once: a gap, a longer
  // wait from then on, and what is too late is let go.
  card.currentTime += 0.5
  const before = card.played.length
  for (let i = 0; i < 20; i++) chat.said(next(), 'p2', 'them')
  const wait = card.played[before].at - card.currentTime
  assert.ok(wait > 0.15 && wait < 0.2, 'waits ' + wait)
  const last = card.played.at(-1)!
  assert.ok(last.at - card.currentTime < 0.75, 'never far behind')
  card.currentTime += 3
  assert.ok(!chat.speaks('p2'))
  // Muted by who they are, so that another place in the room changes nothing.
  chat.mute('them', true)
  const count = card.played.length
  chat.said(next(), 'p2', 'them')
  chat.said(next(), 'p4', 'them')
  assert.equal(card.played.length, count)
  chat.said(next(), 'p3', 'another')
  chat.mute('them', false)
  chat.said(next(), 'p4', 'them')
  assert.equal(card.played.length, count + 2)
  // Not while the page's sound is stopped, or it would all come at once later.
  card.state = 'suspended'
  chat.said(next(), 'p3', 'another')
  chat.said('A'.repeat(647) + '/', 'p3', 'another')
  assert.equal(card.played.length, count + 2)
})
