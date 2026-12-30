import assert from 'node:assert/strict'
import test from 'node:test'
import { Sound } from '../src/audio'
import type { Player, Sfx, Simulation } from '../src/sim'
import '../src/pace'

// What is told by ear, sounded from behind a house.
function sounded(name: string, seen = false) {
  const sound = new Sound() as unknown as Record<string, unknown> & { event: (sim: Simulation, p: Player, e: Sfx, mine: boolean) => void },
    bus = { hz: 0, level: 0 },
    shots: number[] = []
  let over = 0
  Object.assign(sound, {
    context: { currentTime: 0 },
    place: (_: Player, __: Sfx, hz: number, level: number) => (Object.assign(bus, { hz, level }), { tone: {}, group: { pending: 1, speaker: {} } }),
    land: (_: Simulation, __: string, ___: Sfx, ____: object, t: number) => shots.push(t),
    dip: (_: number, hold = 0.6) => (over = hold),
  })
  const sim = { state: { players: {}, zombies: [] }, visible: () => seen } as unknown as Simulation
  sound.event(sim, { id: 'me', x: 0, y: 0, z: 0, inside: '' } as Player, { type: 'beast', name, id: 'x', x: 65, y: 1, z: 0 } as unknown as Sfx, false)
  return { ...bus, over, shots: shots.sort((a, b) => a - b) }
}

test('what a crowd and a far gun have to say gets past the houses and the song', () => {
  for (const [name, from] of [['crowd-cry', 1400], ['far-shots', 2000], ['gorger-near', 1400]] as const) {
    const { hz, level } = sounded(name)
    assert.ok(hz >= from && level > 0.6, `${name}: ${hz} Hz at ${level}`)
  }
  // Anything else from behind a wall stays as dull as it was.
  const other = sounded('gorger-growl')
  assert.deepEqual([other.hz, other.level, other.over], [650, 0.4, 0])
  assert.ok(sounded('crowd-cry').over >= 2)
  assert.ok(sounded('far-shots').over >= 4)
  assert.equal(sounded('gorger-near').over, 0)
})

test('the far shots never come twice in the same rhythm', () => {
  const heard = new Set<string>()
  for (let i = 0; i < 12; i++) {
    const { shots } = sounded('far-shots')
    assert.ok(shots.length >= 2 && shots.length <= 6)
    heard.add(shots.map((t) => (t - shots[0]).toFixed(1)).join(' '))
  }
  assert.ok(heard.size > 8, String(heard.size))
})
