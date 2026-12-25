import { strict as assert } from 'node:assert'
import test from 'node:test'
import type { Dent } from '../src/dents'
import { hulls } from '../src/sim'
import { crush, SoftBody } from '../src/softBody'
import { toughness } from '../src/toughness'

const nose = -2.29
/** Struck so, watched until it is still. */
function played(name: string, dents: Dent[], step = 1 / 60) {
  const b = new SoftBody(name, hulls[name])
  b.take(dents)
  let most = 0
  for (let i = 0; b.awake; i++) {
    b.run(step)
    most = Math.max(most, b.moved(0, 0.6, -hulls[name][1])[2])
    assert.ok(i < 999, 'it comes to rest')
  }
  return { b, most }
}
const wall: Dent = [0, -23, 6, 194, 'wall', 18],
  post: Dent = [0, -23, 6, 194, 'post', 18]

test('crush grows in a straight line with speed, and never reaches the cabin', () => {
  const at = (mph: number) => crush('Sedan', [0, -23, 6, 0.06 * (mph / 2.23694) ** 2 * 10, 'wall', 18], hulls.Sedan[1], hulls.Sedan[0])
  assert.ok(at(5) < 0.03, 'a parking bump')
  assert.ok(at(35) > 0.45 && at(35) < 0.7, 'a 35 mph wall test: ' + at(35))
  assert.ok(Math.abs(at(30) - (at(20) + at(40)) / 2) < 0.01)
  assert.ok(at(90) <= 0.8, 'the cabin is never reached')
})

test('a wall flattens the nose, a post wraps it into a V, and the cabin holds', () => {
  const flat = played('Sedan', [wall]).b,
    v = played('Sedan', [post]).b
  const back = (b: SoftBody, x: number) => b.moved(x, 0.6, nose)[2]
  assert.ok(back(flat, 0) > 0.35 && Math.abs(back(flat, 0) - back(flat, 0.85)) < 0.1)
  assert.ok(back(v, 0) > 0.3 && back(v, 0.85) < back(v, 0) / 2 && back(v, -0.85) < back(v, 0) / 2)
  for (const b of [flat, v]) {
    for (const [x, y, z] of [[0, 1.2, -0.6], [0.9, 0.8, 0.3], [-0.9, 1.3, 0.8], [0, 0.6, 2.2]]) assert.ok(Math.hypot(...b.moved(x, y, z)) < 0.02, 'cabin and tail stay')
    assert.ok(b.moved(0, 1, -1.6)[1] > 0.05, 'the bonnet buckles up')
  }
})

test('it goes in deeper than it stays: metal springs back a little', () => {
  const { b, most } = played('Sedan', [wall])
  const left = b.moved(0, 0.6, nose)[2]
  assert.ok(most > left + 0.01 && left > most * 0.6)
})

test('a harder crash goes deeper, a door dishes in, and a blow from the right moves the right', () => {
  const depth = (harm: number) => played('Sedan', [[0, -23, 6, harm, 'wall', 18]]).b.moved(0, 0.6, nose)[2]
  const [slow, fast] = [depth(48), depth(430)]
  assert.ok(slow > 0.1 && slow < fast / 2)
  const { b } = played('Sedan', [[10, 3, 9, 60, 'body', 27]])
  assert.ok(b.moved(0.95, 0.9, 0.3)[0] < -0.01)
  assert.ok(Math.abs(b.moved(-0.95, 0.9, 0.3)[0]) < 0.005)
})

test('the same blows give the same shape on every page, at any frame rate, seen or not', () => {
  const nodes = (b: SoftBody) => [...b.offset]
  const far = (a: number[], b: number[]) => Math.max(...a.map((v, i) => (i % 4 === 3 ? 0 : Math.abs(v - b[i]))))
  assert.deepEqual(nodes(played('Pickup', [wall]).b), nodes(played('Pickup', [wall]).b))
  const smooth = nodes(played('Pickup', [wall]).b)
  assert.ok(far(smooth, nodes(played('Pickup', [wall], 1 / 24).b)) < 0.03)
  // Somebody who comes later works it out in small helpings.
  const late = new SoftBody('Pickup', hulls.Pickup)
  late.take([wall], true)
  assert.ok(late.behind && !late.awake)
  let rounds = 0
  while (late.behind) {
    assert.ok(late.catchUp(24) <= 24)
    rounds++
  }
  assert.ok(rounds > 2)
  assert.ok(far(smooth, nodes(late)) < 0.04, 'near enough the same: ' + far(smooth, nodes(late)))
})

test('mending beats it out, all the way at full health', () => {
  const { b } = played('Sedan', [wall])
  const was = b.moved(0, 0.6, nose)[2]
  b.take([[0, -23, 6, 48, 'wall', 18]])
  const half = b.moved(0, 0.6, nose)[2]
  assert.ok(half > was * 0.4 && half < was * 0.6)
  b.take([])
  assert.ok(Math.hypot(...b.moved(0, 0.6, nose)) < 1e-6)
  b.take([post])
  while (b.awake) b.run(1 / 60)
  assert.ok(b.moved(0, 0.6, nose)[2] > 0.2, 'and can be bent again')
})

test('every vehicle takes six of the worst blows from all sides and stays in one piece', () => {
  for (const name of Object.keys(toughness)) {
    const [wide, front, rear, tall] = hulls[name].map((n) => Math.round(n * 10))
    const b = new SoftBody(name, hulls[name])
    b.take(
      [
        [0, -front, 6, 999, 'wall', 18],
        [0, rear, 6, 999, 'post', 0],
        [wide, 0, 6, 999, 'blast', 27],
        [-wide, 0, 9, 999, 'body', 9],
        [wide, -front, 6, 999, 'wall', 22],
        [-wide, rear, 6, 999, 'blast', 4],
      ],
      true
    )
    b.catchUp()
    const most = Math.max(...b.offset.filter((_, i) => i % 4 < 3).map(Math.abs))
    assert.ok(Number.isFinite(most) && most < 1.4, name + ' ' + most + ' ' + tall)
  }
})
