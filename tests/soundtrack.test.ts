import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { dull } from '../src/instinct'
import type { Player, Simulation, Zombie } from '../src/sim'
import { Director, enabled, live, loopPoints, toBar, type Song } from '../src/soundtrack'

test('The soundtrack follows its live flag, and the address can turn it on or off', () => {
  assert.equal(enabled(''), live)
  assert.equal(enabled('?debug=1'), live)
  assert.equal(enabled('?music=1'), true)
  assert.equal(enabled('?quality=Low&music=1'), true)
  assert.equal(enabled('?music=0'), false)
})

type State = Simulation['state']
const player = { id: 'p1', x: 0, y: 0, z: 0, inside: '', vehicle: '' } as unknown as Player
// With its wits about it: a dull walker lets the player come nearer first.
const zombie = (x: number, kind = 'shambler', roused = true) => ({
  id: 'z' + x,
  kind,
  hp: 90,
  x,
  y: 0,
  z: 0,
  inside: '',
  roused,
})
const state = (hours: number, zombies: ReturnType<typeof zombie>[] = [], vehicles: unknown[] = []) =>
  ({ hours, zombies, vehicles }) as unknown as State

const ring = (n: number, d: number) => Array.from({ length: n }, (_, i) => zombie(d + i / 10))
/** Looks four times a second from `from` to `to`, and returns the cues it went through with their times. */
const play = (d: Director, s: (t: number) => State, from: number, to: number, shore = Infinity, p = player) => {
  const cues: [string, number][] = []
  for (let t = from; t <= to; t += 0.25) {
    const cue = d.pick(s(t), p, t, shore)
    if (cue !== cues.at(-1)?.[0]) cues.push([cue, t])
  }
  return cues
}
const luck = () => 0.5

test('Each moment of a run has its cue: day, night, the outage, a fight, a Gorger, the Grackle in flight', () => {
  assert.equal(new Director().pick(state(10), player, 0), 'day')
  assert.equal(new Director().pick(state(20.5), player, 0), 'night')
  assert.equal(new Director().pick(state(29), player, 0), 'night')
  assert.equal(new Director().pick(state(33.9), player, 0), 'day')
  // The grid fails at 10:00 on day 2; that night is still night.
  assert.equal(new Director().pick(state(35), player, 0), 'outage')
  assert.equal(new Director().pick(state(44), player, 0), 'night')
  // A run that says when it fails goes by that.
  assert.equal(new Director().pick({ ...state(33.9), outage: 21.2 }, player, 0), 'outage')
  assert.equal(new Director().pick({ ...state(35), outage: 40 }, player, 0), 'day')
  const six = ring(6, 10)
  assert.equal(new Director().pick(state(10, six), player, 0), 'horde')
  assert.equal(new Director().pick(state(10, [zombie(60, 'gorger')]), player, 0), 'gorger')
  const grackle = { id: 'g', name: 'Grackle', air: { landed: false } }
  const flying = { ...player, vehicle: 'g' } as Player
  assert.equal(new Director().pick(state(10, six, [grackle]), flying, 0), 'flight')
  assert.equal(new Director().pick(state(10, six, [{ ...grackle, air: { landed: true } }]), flying, 0), 'horde')
})

test('The fight music waits for a fight: enough of them, after you, and one of them close', () => {
  const pick = (zombies: ReturnType<typeof zombie>[], p = player) => new Director().pick(state(10, zombies), p, 0)
  assert.equal(pick(ring(4, 11)), 'horde')
  assert.notEqual(pick(ring(3, 11)), 'horde')
  // A crowd down the street that has not seen anyone is no fight, nor is one coming.
  assert.notEqual(pick(ring(30, 40)), 'horde')
  assert.notEqual(pick(ring(6, 15)), 'horde')
  assert.equal(pick(ring(8, 15)), 'horde')
  // Eight who have yet to notice anyone are none either, until something rouses them.
  const asleep = Array.from({ length: 60 }, (_, i) => zombie(15 + i / 100, 'shambler', false)).filter((z) => dull(z as unknown as Zombie)).slice(0, 8)
  assert.equal(asleep.length, 8)
  assert.notEqual(pick(asleep), 'horde')
  assert.equal(pick(asleep.map((z) => ({ ...z, roused: true }))), 'horde')
  // Three are enough once one of them has struck.
  assert.equal(pick(ring(3, 14), { ...player, hurt: 4 } as Player), 'horde')
  // Those indoors are not the street's fight.
  assert.equal(pick(ring(9, 5).map((z) => ({ ...z, inside: 'b1' }))), 'day')
})

test('The fight music stops soon after the fight, and then nothing plays for a while', () => {
  const d = new Director(luck)
  const at = (t: number) => state(10, t < 20 ? ring(6, 10) : t < 30 ? ring(2, 28) : [])
  const cues = play(d, at, 0, 360)
  assert.deepEqual(cues.map((c) => c[0]), ['horde', 'rest', 'day', 'rest'])
  assert.ok(Math.abs(cues[1][1] - 32.5) < 0.5, `stopped at ${cues[1][1]}`)
  // 35 to 60 s of the street alone, then the song of the hour, once through.
  assert.ok(cues[2][1] - cues[1][1] > 34 && cues[2][1] - cues[1][1] < 61)
  assert.ok(Math.abs(cues[3][1] - cues[2][1] - 120) < 1)
  // A scuffle over in a second still gets a phrase of its own.
  const short = play(new Director(luck), (t) => state(10, t < 1 ? ring(6, 10) : []), 0, 30)
  assert.ok(Math.abs(short[1][1] - 12) < 0.5)
})

test('Music rests more than it plays when nothing happens', () => {
  const cues = play(new Director(luck), () => state(10), 0, 1800)
  let playing = 0
  cues.forEach(([cue, t], i) => (playing += cue === 'day' ? (cues[i + 1]?.[1] ?? 1800) - t : 0))
  assert.ok(cues.length > 6 && playing < 900 && playing > 300, `${playing} s of 1800`)
  // Unless the player would rather have it on.
  const d = new Director(luck)
  d.always = true
  assert.deepEqual(play(d, () => state(10), 0, 1800).map((c) => c[0]), ['day'])
  // A new hour of the story is a moment: its song comes in at once.
  const night = play(new Director(luck), (t) => state(t < 200 ? 18.9 : 19.1), 0, 260)
  assert.deepEqual(night.map((c) => c[0]), ['day', 'rest', 'night'])
  assert.equal(night[2][1], 200)
})

test('The song sinks as they gather, and goes before they come', () => {
  const d = new Director(luck)
  assert.equal(d.pick(state(10), player, 0), 'day')
  assert.equal(d.level, 1)
  d.pick(state(10, ring(2, 26)), player, 1)
  const two = d.level
  d.pick(state(10, ring(3, 20)), player, 2)
  assert.ok(two < 1 && d.level < two, `${two} then ${d.level}`)
  assert.ok(d.soon, 'the fight music is made ready')
  const cues = play(d, () => state(10, ring(4, 16)), 2.25, 12)
  assert.deepEqual(cues.map((c) => c[0]), ['day', 'rest'])
  // A fight is never played softly.
  d.pick(state(10, ring(6, 8)), player, 13)
  assert.equal(d.cue, 'horde')
  assert.equal(d.level, 1)
})

test('A moment opens with its song though a crowd stands about, and the song goes as it lingers', () => {
  // Twenty of them 35 m off, none of whom has seen anyone.
  const crowd = () => state(10, ring(20, 35))
  const d = new Director(luck)
  const cues = play(d, crowd, 0, 24)
  assert.deepEqual(cues.map((c) => c[0]), ['day'])
  assert.equal(d.level, 1)
  assert.deepEqual(play(d, crowd, 24.25, 120).map((c) => c[0]), ['day', 'rest'])
  // With several on their way it waits, and begins once they have been gone a while.
  const later = play(new Director(luck), (t) => state(10, t < 60 ? ring(3, 20) : []), 0, 90)
  assert.deepEqual(later.map((c) => c[0]), ['rest', 'day'])
  assert.ok(Math.abs(later[1][1] - 63) < 0.5, `began at ${later[1][1]}`)
})

test('The street a long way below a high roof is no fight', () => {
  const up = { ...player, y: 60 } as Player
  assert.equal(new Director(luck).pick(state(10, ring(12, 8)), up, 0), 'day')
  assert.equal(new Director(luck).pick(state(10, ring(12, 8)), { ...up, y: 7 } as Player, 0), 'horde')
})

test('A Gorger is met at 70 m and only left behind past 110 m', () => {
  const d = new Director(luck)
  assert.equal(d.pick(state(10, [zombie(100, 'gorger')]), player, 8), 'day')
  assert.equal(d.pick(state(10, [zombie(65, 'gorger')]), player, 9), 'gorger')
  assert.equal(d.pick(state(10, [zombie(100, 'gorger')]), player, 10), 'gorger')
  assert.equal(d.pick(state(10, [zombie(120, 'gorger')]), player, 11), 'gorger')
  assert.equal(d.pick(state(10, [zombie(120, 'gorger')]), player, 16.2), 'rest')
})

test('The last stretch of the clear streak has its song, ahead of everything', () => {
  const streak = (hours: number, secondsPerHour: number, vehicles: unknown[] = []) =>
    ({ ...state(40, [], vehicles), streak: hours, secondsPerHour }) as State
  // At 30x a game hour is two minutes: ten minutes are the last five hours.
  assert.equal(new Director().pick(streak(18.9, 120), player, 0), 'outage')
  assert.equal(new Director().pick(streak(19, 120), player, 0), 'last')
  // At the default 2x they are the last twenty game minutes.
  assert.equal(new Director().pick(streak(23.6, 1800), player, 0), 'outage')
  assert.equal(new Director().pick(streak(23.7, 1800), player, 0), 'last')
  // However fast the clock, no earlier than six hours to go.
  assert.equal(new Director().pick(streak(17.9, 10), player, 0), 'outage')
  assert.equal(new Director().pick(streak(18, 10), player, 0), 'last')
  const flying = { ...player, vehicle: 'g' } as Player
  const grackle = { id: 'g', name: 'Grackle', air: { landed: false } }
  assert.equal(new Director().pick(streak(23.9, 1800, [grackle]), flying, 0), 'last')
  // One new arrival resets the streak, and the music with it.
  const d = new Director()
  assert.equal(d.pick(streak(23.9, 1800), player, 0), 'last')
  assert.notEqual(d.pick(streak(0, 1800), player, 1), 'last')
  // Without its song the moment passes as it always did.
  assert.equal(new Director().pick(streak(23.9, 1800), player, 0, Infinity, (cue) => cue !== 'last'), 'outage')
})

test('The lake has its song for someone who stays by the water', () => {
  const d = new Director(luck)
  assert.equal(d.pick(state(10), player, 0, 10), 'day')
  assert.equal(d.pick(state(10), player, 7.9, 10), 'day')
  assert.notEqual(d.pick(state(10), player, 8, 10), 'day')
  assert.equal(d.pick(state(10), player, 8.25, 10), 'lake')
  // It stays along the trail and goes with the shore, and nothing takes its place.
  assert.equal(d.pick(state(10), player, 9, 55), 'lake')
  assert.equal(d.pick(state(10), player, 10, 60), 'rest')
  assert.equal(d.pick(state(10), player, 11, 20), 'rest')
  // By night too, but a fight comes first; afterwards the water has the shore to itself.
  assert.equal(d.pick(state(20), player, 19, 0), 'lake')
  assert.equal(d.pick(state(20, ring(6, 10)), player, 20, 0), 'horde')
  assert.equal(d.pick(state(20), player, 33, 0), 'rest')
  // Not from the air, nor from inside a building on the shore.
  const pick = (p: Player) => play(new Director(luck), () => state(10), 0, 30, 0, p).at(-1)![0]
  assert.equal(pick(player), 'lake')
  assert.equal(pick({ ...player, y: 40 }), 'day')
  assert.equal(pick({ ...player, inside: 'b1' }), 'day')
  const e = new Director()
  const without = (t: number) => e.pick(state(10), player, t, 0, (cue) => cue !== 'lake')
  without(0)
  assert.equal(without(30), 'day')
})

test('Clearing a district nearby is heard once; strays, loading and far districts are not', () => {
  const here = { ...player, hp: 100 } as Player
  const districts = (...counts: number[]) => counts.map((count, i) => ({ x: i * 1000, y: 0, z: 0, count }))
  const looks = (...counts: number[][]) => {
    const d = new Director(),
      s = { sectors: districts(...counts[0]) } as unknown as State
    return counts.map((row) => {
      row.forEach((count, i) => (s.sectors[i].count = count))
      return d.clears(s, here)
    })
  }
  assert.deepEqual(looks([70, 60], [9, 60], [1, 60], [0, 60], [0, 60]), [false, false, false, true, false])
  // A stray walks into the empty district and falls: nothing to celebrate.
  assert.deepEqual(looks([0, 60], [1, 60], [0, 60]), [false, false, false])
  // A wave fills it again, and it is cleared again.
  assert.deepEqual(looks([6, 60], [0, 60], [8, 60], [2, 60], [0, 60]), [false, true, false, false, true])
  // 1,000 m away.
  assert.deepEqual(looks([70, 6], [70, 0]), [false, false])
  // A host's city arriving, not a fight won.
  assert.deepEqual(looks([70, 60], [0, 60]), [false, false])
  // A saved game holding a district's last two.
  assert.deepEqual(looks([2, 60], [0, 60]), [false, true])
  // The dead don't hear it.
  const d = new Director(),
    s = { sectors: districts(6) } as unknown as State
  d.clears(s, here)
  s.sectors[0].count = 0
  assert.equal(d.clears(s, { ...here, hp: 0 }), false)
})

test('Loops jump inside the file, and songs change on their bar lines', () => {
  const breach: Song = { seconds: 100, bar: 2, loop: { start: 0, end: 96, tail: 4 } }
  // The join sits 2 s into the repeated start, clear of an encoder's lead-in and padding.
  assert.deepEqual(loopPoints(breach), { start: 2, end: 98 })
  assert.equal(toBar(breach, 0), 0)
  assert.equal(toBar(breach, 0.5), 1.5)
  assert.ok(Math.abs(toBar(breach, 97.25) - 0.75) < 1e-9)
  // Past the loop's end the bar lines carry on where they were.
  assert.ok(Math.abs(toBar(breach, 96 * 3 + 1.25) - 0.75) < 1e-9)
  // Curfew: 3/4 at 78 bpm.
  const curfew: Song = { seconds: 114.8, bar: 2.307692, loop: { start: 0, end: 110.769, tail: 4 } }
  assert.ok(Math.abs(toBar(curfew, 1) - 1.307692) < 1e-6)
  // Just after a bar line counts as on it.
  assert.equal(toBar(breach, 2.01), 0)
})

test('everyone whose recording is in the game is named in the notices that go out with it', () => {
  const notices = readFileSync('pipeline/notices.mjs', 'utf8'),
    listed = readdirSync('docs').filter((f) => /recordings|audio|effect-sources/.test(f)).map((f) => readFileSync('docs/' + f, 'utf8')).join('\n'),
    names = new Set([...listed.matchAll(/freesound\.org\/people\/([\w-]+)/g)].map((m) => m[1]))
  assert.ok(names.size > 40)
  assert.deepEqual([...names, 'rubberduck', 'Sunset Editorial', 'USC School of Cinematic Arts'].filter((n) => !notices.includes(n)), [])
})
