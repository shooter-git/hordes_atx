import assert from 'node:assert/strict'
import test from 'node:test'
import { Sound } from '../src/audio'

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
  for (let i = 0; i < 26; i++) assert.ok(mixer.play('rack', {}, 0))
  assert.equal(mixer.play('rack', {}, 0), false)
  c.currentTime = 0.75
  assert.equal(mixer.play('rack', {}, 0.75), true)
  assert.equal(group.pending, 2)
  sources[0].onended()
  assert.equal(disconnected, 0)
  sources[1].onended()
  assert.equal(disconnected, 1)
})
