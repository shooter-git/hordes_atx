// Every friend's own copy of a run they share, and bringing it back from one.
import assert from 'node:assert/strict'
import test from 'node:test'
import { store } from '../src/store'
import { Room } from './room'

Object.assign(store, { getItem: () => null, setItem: () => {} })
/** What this page would put away, as src/main.ts does. */
function text(room: Room, id: string) {
  const { together, sim } = room.at(id),
    live = sim.state,
    whole = together.entire(sim)
  assert.ok(whole, id + ' has the whole of it')
  try {
    sim.state = whole
    return together.save(sim, id)
  } finally {
    sim.state = live
  }
}
async function evening() {
  const room = await Room.of('Quick Heron', 'Brave Otter')
  const { sim, s } = room.at('p1'),
    { x, y, z } = s.players.p1
  // Near them both, and far beyond what a friend is shown.
  for (let i = 0; i < 40; i++) sim.spawn({ x: x + (i % 8) * 4, y, z: z - 30 - i }, '', 'shambler')
  for (let i = 0; i < 60; i++) {
    const at = sim.free(x + 500 + (i % 10) * 6, z - 600 - i * 3)
    sim.spawn({ x: at.x, y: sim.ground(at.x, at.z), z: at.z }, '', i % 9 ? 'shambler' : 'heavy')
  }
  Object.assign(s.players.p1, { kills: 7, hp: 64 })
  Object.assign(s.players.p2, { kills: 5, hp: 81 })
  await room.go(60)
  return room
}

test('when the run is put away every friend is given the whole of it, once', async () => {
  const room = await evening(),
    host = room.at('p1'),
    friend = room.at('p2')
  assert.ok(host.s.saved, 'it has its name as soon as a friend is in it')
  assert.equal(friend.s.saved, host.s.saved)
  assert.equal(friend.together.due('p2'), false, 'nobody has saved yet')
  host.together.put(host.sim)
  await room.go(20)
  assert.equal(friend.together.due('p2'), false, 'not before all of it has come')
  let due = 0
  for (let i = 0; i < 30; i++) {
    await room.go(60)
    due += +friend.together.due('p2')
  }
  assert.equal(due, 1)
  assert.equal(host.together.due('p1'), false)

  const live = friend.sim.state,
    was = live.zombies.length
  const mine = JSON.parse(text(room, 'p2')).state,
    theirs = JSON.parse(text(room, 'p1')).state
  assert.equal(friend.sim.state, live)
  assert.equal(live.zombies.length, was, 'their view of the run is not touched')
  assert.ok(friend.sim.puppet)
  // Their own view has the far city as it was when they came in, not as it is.
  assert.notEqual(was, host.s.zombies.length)
  assert.equal(mine.zombies.length, host.s.zombies.length)
  assert.deepEqual(new Set(mine.zombies.map((m: { id: string }) => m.id)), new Set(theirs.zombies.map((m: { id: string }) => m.id)))
  assert.equal(mine.vehicles.length, theirs.vehicles.length)
  assert.equal(mine.pickups.length, theirs.pickups.length)
  assert.equal(mine.remaining, theirs.remaining)
  assert.ok(Math.abs(mine.hours - theirs.hours) < 0.01)
  assert.equal(mine.saver, 'p2')
  assert.deepEqual(mine.guests.map((g: { who: string }) => g.who), ['Quick Heron'])

  // One who comes in later is given nothing for a save from before their time.
  const late = await room.enter('p3', 'Calm Fox')
  for (let i = 0; i < 15; i++) {
    await room.go(60)
    assert.equal(late.together.due('p3'), false)
  }
  // The next one is for all of them.
  host.together.put(host.sim)
  const got = new Set<string>()
  for (let i = 0; i < 30; i++) {
    await room.go(60)
    for (const id of ['p2', 'p3']) if (room.at(id).together.due(id)) got.add(id)
  }
  assert.deepEqual([...got].sort(), ['p2', 'p3'])
})

test('a friend brings the run back without the one who ran it, and everyone has their things', async () => {
  const room = await evening()
  await room.go(1200)
  const saved = text(room, 'p2'),
    name = room.at('p1').s.saved,
    all = room.at('p1').s.zombies.length
  const later = new Room()
  const friend = await later.enter('p1', 'Brave Otter', saved)
  assert.deepEqual([friend.p.kills, friend.s.saved, friend.s.zombies.length], [5, name, all])
  const host = await later.enter('p2', 'Quick Heron')
  await later.go(30)
  assert.equal(later.owner, 'p1')
  assert.equal(host.s.players.p2.kills, 7)
  assert.equal(host.s.saved, name)
})

test('nobody is given a copy of themselves lying on the ground', async () => {
  const room = await evening(),
    host = room.at('p1')
  host.s.players.p2.hp = 0
  host.s.players.p2.down = 40
  host.together.put(host.sim)
  for (let i = 0; i < 20; i++) {
    host.s.players.p2.down = 40
    await room.go(60)
    assert.equal(room.at('p2').together.due('p2'), false)
  }
  Object.assign(host.s.players.p2, { hp: 40, down: 0 })
  await room.go(30)
  assert.equal(room.at('p2').together.due('p2'), true, 'back on their feet')
})
