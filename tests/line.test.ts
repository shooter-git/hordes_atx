// How far apart the snapshots to a friend leave (src/ats/line.ts), on a made-up
// clock: a page that makes pictures, a line that has room for so much, and a
// friend who says twenty times a second which snapshot is the newest they have.
// tests/together.test.ts has the same with the real pages at both ends.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Line } from '../src/ats/line'

type Ends = {
  seconds: number
  /** Seconds under way, for what leaves at this time: there, and back if that is another. */
  way: (t: number) => number
  back?: (t: number) => number
  /** What the line carries, in megabits a second; none: whatever comes. */
  rate?: number | ((t: number) => number)
  /** How long each snapshot is. */
  size?: (t: number) => number
  /** Seconds a picture takes. Over a long one the page hears late, and slowly. */
  picture?: () => number
}
function play({ seconds, way, back = way, rate = Infinity, size = () => 14_000, picture }: Ends) {
  const line = new Line(),
    sent: { left: number; came: number }[] = [],
    said: { k: number; at: number }[] = []
  let free = 0,
    spoke = 0,
    pictures = 0
  for (let t = 0, was = 0, next = 0, last = 0; t < seconds; was = t, t += next) {
    for (; spoke < t; spoke += 0.05) {
      const k = sent.filter((s) => s.came <= spoke).length - 1
      // None overtakes another.
      if (k >= 0) said.push({ k, at: Math.max(said.at(-1)?.at ?? 0, spoke + back(spoke)) })
    }
    // As a slow page was seen to do it: what came in the later part of a picture
    // waits for the next, and there is time between one word and another.
    const by = picture ? was + 0.4 * (t - was) : t
    for (let i = 0; said.length && said[0].at <= by; i++)
      line.came(said.shift()!.k, t + (picture ? i * 0.012 : 0))
    next = picture?.() ?? 1 / 60
    const at = t + (picture ? 0.85 * next : 0)
    if (line.due(at, at - last)) {
      free = Math.max(at, free) + (size(at) * 8) / ((typeof rate === 'number' ? rate : rate(at)) * 1e6)
      line.left(sent.length, at)
      sent.push({ left: at, came: Math.max(sent.at(-1)?.came ?? 0, free + way(at)) })
    }
    last = at
    if (t >= 20) pictures++
  }
  /** Those that left from one time to another: how many a second, the seconds between them, and how old each was when the next one came. */
  const from = (a: number, b = seconds) => {
    const list = sent.filter((s) => s.left >= a && s.left < b),
      sorted = (l: number[]) => l.sort((x, y) => x - y)
    return {
      rate: list.length / (b - a),
      gaps: sorted(list.slice(1).map((s, i) => s.left - list[i].left)),
      ages: sorted(list.slice(1).map((s, i) => s.came - list[i].left)),
      list,
    }
  }
  return { from, pictures }
}
// The same numbers each time.
const dice = (seed: number) => () =>
  (seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff
const near =
  (m: number, by: number, roll = dice(7)) =>
  () =>
    m + (roll() - 0.5) * 2 * by
const at = (l: number[], p: number) => l[Math.floor(l.length * p)]

test('a line that is long and not thin carries as many as are any use, however long it is', () => {
  for (const [long, least] of [
    [0.6, 9.9],
    [1, 9.9],
    [1.1, 7],
    [1.2, 6],
    [1.5, 4],
    [2, 3],
  ])
    for (const since of [0, 10]) {
      const short = near(0.03, 0.01),
        far = near(long / 2, 0.01),
        { rate } = play({ seconds: 70, way: (t) => (t < since ? short() : far()) }).from(40)
      assert.ok(rate > least, `${rate} a second at ${long} s there and back from ${since} s on`)
    }
})

test('when a long line turns thin, not much stands in the row', () => {
  for (const [long, rate, most] of [
    [1.2, 0.3, 5.5],
    [1.6, 0.3, 5],
    [1.6, 0.2, 6.5],
    [2, 0.3, 5],
    [2, 0.2, 6],
  ]) {
    const { ages } = play({ seconds: 60, way: near(long / 2, 0.01), rate: (t) => (t < 40 ? Infinity : rate) }).from(40)
    assert.ok(ages.at(-1)! < most, `${ages.at(-1)} s old, at ${long} s there and back and ${rate}`)
  }
})

test('a line that turns thin again and again is not met at full pace each time', () => {
  for (const [good, rate] of [[10, 0.3], [15, 0.3], [10, 0.4]]) {
    const { ages } = play({ seconds: 130, way: near(0.04, 0.01), rate: (t) => (t % (good + 2) > good ? rate : 20) }).from(20)
    assert.ok(at(ages, 0.95) < 1.1, `${at(ages, 0.95)} s old, with ${rate} for two seconds after every ${good}`)
  }
})

test('the thinnest line is not taken for a long one', () => {
  // Each takes 1.1 s to get through.
  const { ages } = play({ seconds: 400, way: near(0.06, 0.04), rate: 0.1 }).from(60)
  assert.ok(at(ages, 0.5) < 2.6 && at(ages, 0.95) < 3, `${at(ages, 0.5)} s old, and ${at(ages, 0.95)}`)
})

test('a stumble does not keep them apart', () => {
  // For a second and a half no word comes, and then all that waited, in four goes.
  const waits = (t: number) =>
    t < 30 || t >= 31.5 ? 0.04 : 31.54 - t + Math.floor((t - 30) / 0.375) * 0.083
  const { rate } = play({ seconds: 60, way: () => 0.04, back: waits }).from(31.8, 41.8)
  assert.ok(rate > 9, `${rate} a second in the ten seconds after`)
  // Every half a minute the way there is 0.4 s longer for two seconds.
  const short = near(0.045, 0.015),
    spells = play({
      seconds: 200,
      way: (t) => short() + (t % 30 > 15 && t % 30 < 17 ? 0.4 : 0),
      back: near(0.045, 0.015),
    }).from(10)
  assert.ok(spells.rate > 7, `${spells.rate} a second with one every half a minute`)
  // On a thin line every word is of a longer trip than the last, and that is no stumble.
  const { ages } = play({ seconds: 20, way: near(0.06, 0.04), rate: 0.6 }).from(0)
  assert.ok(ages.at(-1)! < 1.8, `${ages.at(-1)} s old on a thin line, before it is known`)
})

test('on a thin line a crowd that comes and goes does not make them leave in jerks', () => {
  // From a quiet street into a full one and back in twenty seconds.
  const size = (t: number) => 11_600 + 4000 * Math.sin((t / 20) * 2 * Math.PI),
    { ages, gaps } = play({ seconds: 400, way: near(0.06, 0.04), rate: 0.25, size }).from(30)
  assert.ok(gaps.at(-1)! < 1.6, `up to ${gaps.at(-1)} s between two of them`)
  assert.ok(at(ages, 0.95) < 1.6, `${at(ages, 0.95)} s old`)
})

test('on a thin line they leave evenly', () => {
  // One that had to wait does not make the next leave right behind it.
  const { gaps } = play({ seconds: 200, way: near(0.06, 0.04), rate: 0.25 }).from(30)
  assert.ok(gaps[0] > 0.35, `only ${gaps[0]} s between two of them`)
  // Nor does the wait for an answer, where a line carries a little over two a second.
  let long = 0
  for (const rate of [0.23, 0.24, 0.25, 0.26])
    for (const w of [0.03, 0.06])
      long += play({ seconds: 330, way: near(w, w / 3), rate })
        .from(30)
        .gaps.filter((g) => g > 0.65).length
  assert.ok(long / 40 < 4, `${long / 40} long waits a minute`)
})

test('a line that turns half as long again is soon sent as much as before', () => {
  const roll = near(0, 0.01),
    { rate } = play({ seconds: 60, way: (t) => (t < 20 ? 0.25 : 0.375) + roll() }).from(40)
  assert.ok(rate > 9, `${rate} a second twenty seconds later`)
})

test('a page that takes long over its pictures sends a snapshot with each, whatever it has not listened to yet', () => {
  for (const [a, b] of [
    [0.35, 0.65],
    [0.2, 0.5],
    [0.14, 0.26],
  ])
    for (const way of [0.02, 0.06, 0.1]) {
      const roll = dice(7)
      // Quick at first: only then does the line look better than it ever will again.
      let n = 0
      const { from, pictures } = play({
          seconds: 90,
          way: near(way, way / 3),
          picture: () => (n++ < 200 ? 1 / 60 : a + roll() * (b - a)),
        }),
        { list, gaps } = from(20)
      assert.ok(
        list.length > 0.97 * pictures,
        `${list.length} snapshots with ${pictures} pictures of ${a} to ${b} s, ${way} s each way`
      )
      assert.ok(gaps.at(-1)! < 2.1 * b, `${gaps.at(-1)} s between two`)
    }
})
