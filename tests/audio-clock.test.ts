import assert from 'node:assert/strict'
import test from 'node:test'
import { Sound } from '../src/audio'
import { bangs } from '../src/gridPower'
import type { Player, Simulation } from '../src/sim'

test('Delayed layers keep their shared panner until the last clip ends, including after a pause', () => {
  const sound = new Sound()
  // The offline renderer can schedule a whole scene before delivering any
  // onended callbacks. Advancing the audio clock must still free voice slots.
  const sources: { startAt: number; onended: () => void }[] = []
  const c = {
    currentTime: 0,
    createBufferSource() {
      const src = {
        playbackRate: { value: 1 },
        startAt: -1,
        onended: () => {},
        connect: (n: unknown) => n,
        start(t: number) {
          this.startAt = t
        },
      }
      sources.push(src)
      return src
    },
    createGain() {
      return { gain: { value: 1 }, connect: () => {}, disconnect: () => {} }
    },
  }
  const mixer = sound as unknown as {
    context: typeof c
    clips: Map<string, { duration: number }[]>
    groups: WeakMap<object, { speaker: { disconnect: () => void }; pending: number }>
    play: (key: string, bus: object, t: number) => boolean
  }
  mixer.context = c
  mixer.clips.set('rack', [{ duration: 0.25 }])
  let disconnected = 0
  const bus = {},
    group = { speaker: { disconnect: () => disconnected++ }, pending: 0 }
  mixer.groups.set(bus, group)
  assert.equal(mixer.play('rack', bus, 0), true)
  assert.equal(mixer.play('rack', bus, 1), true)
  assert.deepEqual(
    sources.map((s) => s.startAt),
    [0, 1]
  )
  // The one a second from now takes no voice yet.
  for (let i = 0; i < 27; i++) assert.ok(mixer.play('rack', {}, 0))
  assert.equal(mixer.play('rack', {}, 0), false)
  c.currentTime = 0.75
  assert.equal(mixer.play('rack', {}, 0.75), true)
  assert.equal(group.pending, 2)
  sources[0].onended()
  assert.equal(disconnected, 0)
  sources[1].onended()
  assert.equal(disconnected, 1)
})

test('one that is only due later takes no voice until then', () => {
  const sound = new Sound() as unknown as { context: object; clips: Map<string, { duration: number }[]>; play: (key: string, bus: object, t: number, volume?: number, rate?: number, important?: boolean) => boolean }
  const node = () => ({ gain: { value: 1 }, playbackRate: { value: 1 }, connect: (n: unknown) => n, disconnect() {}, start() {} })
  const c = { currentTime: 0, createBufferSource: node, createGain: node }
  sound.context = c
  sound.clips.set('boom', [{ duration: 1 }])
  // Thunder rolling in: thirty of them, from four seconds on.
  for (let i = 0; i < 30; i++) assert.ok(sound.play('boom', {}, 4 + i / 100, 1, 1, true))
  for (let i = 0; i < 28; i++) assert.ok(sound.play('boom', {}, 0), 'number ' + i)
  assert.equal(sound.play('boom', {}, 0), false)
  assert.equal(sound.play('boom', {}, 4.5), false)
  c.currentTime = 2
  assert.ok(sound.play('boom', {}, 2))
})

test('a page out of sight falls silent and stops working, unless the sound is a host\u2019s', async () => {
  const sound = new Sound(),
    did: string[] = []
  sound.hide(true)
  sound.hide(false)
  const gain = { value: 1, setTargetAtTime: (v: number) => did.push(String(v)) }
  Object.assign(sound, { context: { currentTime: 0, suspend: async () => did.push('suspend'), resume: async () => did.push('resume') }, outlet: { gain } })
  const wait = () => new Promise((done) => setTimeout(done, 300))
  sound.hide(true)
  await wait()
  assert.deepEqual(did, ['0', 'suspend'])
  did.length = 0
  sound.hide(false)
  // Back before it had stopped.
  sound.hide(true)
  sound.hide(false)
  await wait()
  assert.deepEqual(did, ['resume', '0.875', '0', 'resume', '0.875'])
  did.length = 0
  Sound.host = {} as typeof Sound.host
  sound.hide(true)
  await wait()
  Sound.host = undefined
  assert.equal(did.length, 0)
})

test('the grid failing is heard wherever you are, from where the sky flashes, when it does, and a pause holds it', () => {
  const sound = new Sound(),
    placed: { x: number; z: number; t: number }[] = [],
    played: number[][] = []
  const node = { connect() {}, disconnect() {} }
  const context = { state: 'running', currentTime: 5, listener: { setPosition() {}, setOrientation() {} } }
  Object.assign(sound, {
    context,
    paused: false,
    muted: false,
    event() {},
    distance: () => node,
    place: (_p: Player, e: { x: number; z: number }) => (placed.push({ ...e, t: context.currentTime }), played.push([]), { tone: node, group: { speaker: node, pending: 1 } }),
    play: (_key: string, _to: unknown, t: number) => played.at(-1)!.push(t),
    // As far as this goes.
    friends() {
      throw new Error('enough')
    },
  })
  const p = { id: 'p', x: 900, y: 12, z: -1500, yaw: 0, inside: '' } as Player,
    state = { hours: 21, outage: 21.2, secondsPerHour: 240 } as Simulation['state']
  const run = (seconds: number) => {
    for (let i = 0; i < seconds * 60; i++) {
      state.hours += 1 / 60 / state.secondsPerHour
      context.currentTime += 1 / 60
      assert.throws(() => sound.update({ state } as Simulation, p, []), /enough/)
    }
  }
  run(47)
  assert.equal(placed.length, 0)
  const zero = context.currentTime + (state.outage! - state.hours) * state.secondsPerHour
  run(4)
  assert.equal(placed.length, 2)
  // The pause menu, for half a minute.
  context.currentTime += 30
  run(20)
  assert.equal(placed.length, bangs.length)
  for (const [i, [at, x, z]] of bangs.entries()) {
    assert.ok(Math.abs(Math.atan2(placed[i].x - p.x, placed[i].z - p.z) - Math.atan2(x, z)) < 1e-6)
    // After the flash, as from some way off, and not long after.
    const flash = zero + at + (i > 1 ? 30 : 0),
      first = Math.min(...played[i])
    assert.ok(first > flash + 0.3 && first < flash + 1.5, `${first - flash} for ${at}`)
  }
})
