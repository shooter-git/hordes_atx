import assert from 'node:assert/strict'
import test from 'node:test'
import { Sound } from '../src/audio'
import bank from '../src/data/sfx.json'
import { bazooka, rocketLauncher } from '../src/launchers'
import { nerves } from '../src/nerves'
import { letGo } from '../src/reloads'
import type { Player, Sfx, Simulation } from '../src/sim'

type Played = { key: string; t: number; gain: number; rate: number }
// What is played for one event, so many metres east of the listener.
function heard(e: Partial<Sfx> & { type: Sfx['type']; name: string }, d: number, { mine = false, reserve = 0, inside = '' } = {}) {
  const sound = new Sound() as unknown as Record<string, unknown> & { event: (sim: Simulation, p: Player, e: Sfx, mine: boolean) => void }
  const played: Played[] = [], echoes: object[] = [], place = { hz: 0, level: 0, ref: 0 }
  Object.assign(sound, {
    context: { currentTime: 0 },
    distance: () => 'streets',
    place: (_: Player, __: Sfx, hz: number, level: number, how: { ref?: number }) => (Object.assign(place, { hz, level, ref: how.ref }), { tone: {}, group: { pending: 1, speaker: { connect: (n: object) => echoes.push(n) } } }),
    play: (key: string, _: object, t: number, gain = 1, rate = 1) => played.push({ key, t, gain, rate }),
    land: (_: Simulation, key: string, __: Sfx, ___: object, t: number, gain = 1, rate = 1) => played.push({ key, t, gain, rate }),
  })
  const me = { id: 'me', x: 0, y: 4, z: 0, inside, gear: [{ name: e.name, ammo: 0, reserve }] } as unknown as Player
  const sim = { state: { players: { me, friend: { ...me, id: 'friend' } }, zombies: [] }, visible: () => true } as unknown as Simulation
  sound.event(sim, me, { id: mine ? 'me' : 'friend', x: d, y: 4, z: 0, ...e } as Sfx, mine)
  for (const { key } of played) assert.ok(key in bank, key)
  return { played, echoes, ...place }
}

test('a rocket is heard blocks away, late, as a thump that comes back off the houses', () => {
  for (const type of ['shot', 'blast'] as const)
    for (const name of [rocketLauncher, bazooka]) {
      const near = heard({ type, name }, 10), far = heard({ type, name }, 400)
      assert.ok(near.played.length > 4 && !near.echoes.length)
      assert.ok(far.played.length && far.hz <= 700 && far.echoes.length === 1)
      for (const a of far.played) assert.ok(a.t >= 400 / 342 && a.rate < 0.7, a.key)
      assert.equal(heard({ type, name }, 800).played.length, 0)
    }
  assert.equal(heard({ type: 'shot', name: 'Scoped rifle' }, 400).played.length, 0)
})

test('it is duller the farther off it is, and the old one is the deeper of the two', () => {
  for (const type of ['shot', 'blast'] as const) {
    const tones = [0, 20, 60, 100, 200].map((d) => heard({ type, name: rocketLauncher }, d).hz)
    for (const [i, hz] of tones.entries()) assert.ok(!i || hz < tones[i - 1] || hz === 700, tones.join())
  }
  // Clip by clip, among those both have.
  const [now, old] = [rocketLauncher, bazooka].map((name) => heard({ type: 'shot', name }, 0, { mine: true }).played.filter((a) => a.key !== 'swing'))
  for (const a of now) assert.ok(old.find((b) => b.key === a.key)!.rate < a.rate, a.key)
  // One's own is the louder.
  const theirs = heard({ type: 'shot', name: rocketLauncher }, 5).played
  for (const a of now) assert.ok(theirs.find((b) => b.key === a.key)!.gain < a.gain, a.key)
})

test('the tube thrown away is heard once, whether or not there is another', () => {
  const swings = (type: 'shot' | 'reload', reserve: number) => heard({ type, name: rocketLauncher }, 0, { mine: true, reserve }).played.filter((a) => a.key === 'swing' && a.t < letGo).length
  assert.deepEqual([swings('shot', 0), swings('shot', 1), swings('reload', 1)], [1, 0, 1])
  assert.ok(heard({ type: 'foley', name: 'tube', gain: 1 }, 1).played.length)
})

test('loading a rocket from behind goes on for as long as it takes', () => {
  const { played } = heard({ type: 'reload', name: bazooka }, 0, { mine: true, reserve: 3 }), at = played.map((a) => a.t)
  assert.deepEqual(at, [...at].sort((a, b) => a - b))
  assert.ok(played.length > 6 && at[0] < 0.4 && at.at(-1)! > 3.6 && at.at(-1)! < 4.2)
})

test('the ears ring after one fired in a room, or too close', () => {
  const rings = (run: () => void) => {
    nerves.ring = 0
    run()
    return nerves.ring
  }
  assert.equal(rings(() => heard({ type: 'shot', name: bazooka }, 0, { mine: true })), 0)
  assert.equal(rings(() => heard({ type: 'shot', name: bazooka }, 0, { mine: true, inside: 'hall' })), 1)
  assert.equal(rings(() => heard({ type: 'hurt', name: 'Blast' }, 0, { mine: true })), 1)
  assert.equal(rings(() => heard({ type: 'hurt', name: 'Blast' }, 6)), 0)
  nerves.ring = 0
})
