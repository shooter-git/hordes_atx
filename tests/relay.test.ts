// The relay for playing with friends from the public page (relay/server.ts):
// who gets into a room, what it passes on, and what happens when people drop.
import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import test, { type TestContext } from 'node:test'
import WebSocket from 'ws'
import { relay, type Options } from '../relay/server'
import gear from '../src/data/gear.json'
import {
  buildNumber, isDevice, isMessage, isRun, isSpeech, newCode, plain, protocol, readCode, sayName, showCode, type FromRelay, type Room,
} from '../src/friends/protocol'

const page = 'https://game.example'
const build = '0.2.98 · abcdef0'
const until = async (ok: () => unknown, what = 'it', ms = 3000) => {
  for (const end = Date.now() + ms; !ok(); await new Promise((r) => setTimeout(r, 5)))
    if (Date.now() > end) throw new Error('Waited too long for ' + what)
}
async function serve(t: TestContext, options: Partial<Options> = {}) {
  const service = relay({ origins: [page], grace: 60, hold: 400, beat: 1000, ...options })
  await new Promise<void>((r) => service.server.listen(0, '127.0.0.1', r))
  t.after(() => service.close())
  return { ...service, url: 'ws://127.0.0.1:' + (service.server.address() as AddressInfo).port + '/' }
}
type In = Extract<FromRelay, { t: 'in' }>
class Player {
  got: FromRelay[] = []
  closed = false
  constructor(readonly socket: WebSocket) {
    socket.on('message', (d) => this.got.push(JSON.parse(d.toString())))
    socket.on('close', () => (this.closed = true))
    socket.on('error', () => {})
  }
  static async dial(url: string, headers: { [name: string]: string } = {}) {
    const p = new Player(new WebSocket(url, { origin: page, headers }))
    await until(() => p.socket.readyState !== WebSocket.CONNECTING, 'a connection')
    return p
  }
  static async enter(url: string, first: object, headers?: { [name: string]: string }) {
    const p = await Player.dial(url, headers)
    p.say({ v: protocol, build, name: [0, 0], ...first })
    await until(() => p.in || p.refused || p.closed, 'an answer')
    return p
  }
  say(m: object) {
    this.socket.send(JSON.stringify(m))
  }
  get in() {
    return this.got.find((m): m is In => m.t === 'in')!
  }
  get refused() {
    return this.got.find((m) => m.t === 'no')?.why
  }
  get id() {
    return this.in.you
  }
  get room(): Room {
    return (this.got.filter((m) => m.t === 'room').at(-1) as Extract<FromRelay, { t: 'room' }> | undefined)?.room ?? this.in.room
  }
  heard(kind: string) {
    return this.got.filter((m) => m.t === 'm' && m.k === kind) as Extract<FromRelay, { t: 'm' }>[]
  }
  said() {
    return this.got.filter((m) => m.t === 'say') as Extract<FromRelay, { t: 'say' }>[]
  }
  run() {
    return this.got.filter((m) => m.t === 'set' && m.k === 'run').at(-1) as Extract<FromRelay, { t: 'set' }> | undefined
  }
}
const run = (owner: string, id = 'one') => ({ id, owner, setup: { start: 'congress', horde: 'heavy' } })
const snap = { a: 1, p: [], z: '' }

test('codes and names say nothing but themselves', () => {
  let n = 0
  const code = newCode((below) => n++ % below)
  assert.equal(readCode(code), code)
  assert.equal(readCode(' ' + showCode(code).toLowerCase() + ' '), code)
  for (const bad of ['', 'ABC', 'ABCDEFG0', 'ABCDEFGHJ', '<script>']) assert.equal(readCode(bad), undefined)
  assert.equal(sayName([0, 0]), 'Red Grackle')
  assert.equal(buildNumber(build), 98)
  assert.ok(Number.isNaN(buildNumber('')))
  assert.ok(!plain('{"name":"<img onerror=x>"}') && !plain('{"a":"\\u003cimg"}') && !plain('{"__proto__":1}'))
  assert.ok(isMessage('snap', snap) && isMessage('in', { s: 1, c: [[1, null, 0.5]] }) && isMessage('leave', null))
  assert.ok(!isMessage('chat', 'hello') && !isMessage('in', { s: 1, c: [['hello']] }) && !isMessage('constructor', {}))
  for (const role of Object.keys(gear.roles)) assert.ok(isMessage('join', { role }) && isMessage('join', { role, back: true }), role)
  // Which snapshot is the newest they have may go with the commands, and nothing else may.
  assert.ok(isMessage('in', { s: 1, c: [], k: 0 }) && isMessage('in', { s: 1, c: [[1, null]], k: 73_412 }))
  for (const k of [-1, 1.5, '7', null, [7], {}]) assert.ok(!isMessage('in', { s: 1, c: [], k }), JSON.stringify(k))
  assert.ok(!isMessage('in', { s: 1, k: 7 }) && !isMessage('in', { c: [], k: 7 }) && !isMessage('in', { s: 1, c: [], k: 7, note: 'hello' }))
  assert.ok(!isMessage('join', { role: 'admin' }) && !isMessage('snap', { ...snap, note: 'hello' }))
  assert.ok(isRun(run('p1')) && !isRun({ ...run('p1'), note: 'x' }) && !isRun(run('not a word')))
})

test('friends meet by code, and the run passes between them and nobody else', async (t) => {
  const { url, rooms } = await serve(t)
  const host = await Player.enter(url, { t: 'open' })
  assert.equal(host.id, 'p1')
  const code = host.in.room.code
  const guest = await Player.enter(url, { t: 'join', code: showCode(code).toLowerCase(), name: [1, 2] })
  const stranger = await Player.enter(url, { t: 'open' })
  assert.equal(guest.id, 'p2')
  await until(() => host.room.friends.length === 2, 'the host to hear')
  host.say({ t: 'set', k: 'run', b: run('p1') })
  await until(() => guest.run(), 'the run')
  guest.say({ t: 'm', k: 'join', b: { role: 'runner' }, to: 'p1' })
  guest.say({ t: 'm', k: 'in', b: { s: 1, c: [[1, 0]] }, to: 'p1' })
  host.say({ t: 'm', k: 'snap', b: snap, to: 'p2' })
  await until(() => host.heard('in').length && guest.heard('snap').length, 'the messages')
  assert.deepEqual(host.heard('in')[0], { t: 'm', k: 'in', b: { s: 1, c: [[1, 0]] }, from: 'p2' })
  // Whoever comes in hears that word of what came goes through as well, and it does.
  assert.deepEqual([host, guest].map((p) => p.in.takes), [['k'], ['k']])
  guest.say({ t: 'm', k: 'in', b: { s: 2, c: [], k: 41 }, to: 'p1' })
  await until(() => host.heard('in').length === 2, 'the next')
  assert.deepEqual(host.heard('in')[1].b, { s: 2, c: [], k: 41 })
  // Someone arriving later is told about the run at once.
  const third = await Player.enter(url, { t: 'join', code })
  assert.deepEqual(third.in.values, [['run', run('p1')]])
  // Nothing of it reached the other room, which has a p1 of its own.
  assert.ok(!stranger.got.some((m) => m.t === 'm' || m.t === 'set'))
  for (const p of [host, guest, third, stranger]) p.say({ t: 'bye' })
  await until(() => rooms.size === 0, 'the rooms to go')
})

test('only the game’s own messages pass, and only the ways the game sends them', async (t) => {
  const { url } = await serve(t)
  const host = await Player.enter(url, { t: 'open' })
  const code = host.in.room.code
  const [a, b] = [await Player.enter(url, { t: 'join', code }), await Player.enter(url, { t: 'join', code })]
  host.say({ t: 'set', k: 'run', b: run('p1') })
  await until(() => b.run(), 'the run')
  a.say({ t: 'm', k: 'chat', b: 'hello', to: 'p1' })
  a.say({ t: 'm', k: 'in', b: { s: 1, c: [], note: 'hello' }, to: 'p1' })
  a.say({ t: 'm', k: 'in', b: { s: 1, c: [], k: 'hello' }, to: 'p1' })
  a.say({ t: 'm', k: 'in', b: { s: 1, c: [] }, to: 'p3' })
  a.say({ t: 'm', k: 'snap', b: snap, to: 'p3' })
  a.say({ t: 'set', k: 'run', b: run('p2', 'mine') })
  a.say({ t: 'set', k: 'note', b: 'hello' })
  a.say({ t: 'lock', on: true })
  a.say({ t: 'remove', id: 'p3' })
  host.say({ t: 'm', k: 'snap', b: { ...snap, p: [{ id: 'p1', gear: '<img src=x>' }] }, to: 'p3' })
  host.say({ t: 'm', k: 'snap', b: { ...snap, z: 'A'.repeat(17_000) }, to: 'p3' })
  // Then one that is right: everything before it was dealt with.
  a.say({ t: 'm', k: 'in', b: { s: 2, c: [] }, to: 'p1' })
  host.say({ t: 'm', k: 'snap', b: { ...snap, a: 2 }, to: 'p3' })
  await until(() => host.heard('in').length && b.heard('snap').length, 'the good ones')
  assert.equal(host.got.filter((m) => m.t === 'm').length, 1)
  assert.deepEqual(b.got.filter((m) => m.t === 'm').map((m) => m.b), [{ ...snap, a: 2 }])
  assert.deepEqual(b.run()!.b, run('p1'))
  assert.equal(b.room.locked, false)
  assert.equal(b.room.friends.length, 3)
})

test('strangers, full and locked rooms, and other versions are turned away', async (t) => {
  const { url } = await serve(t, { ipHeader: 'x-address' })
  const from = (ip: string) => ({ 'x-address': ip })
  const elsewhere = new Player(new WebSocket(url, { origin: 'https://elsewhere.example' }))
  await until(() => elsewhere.closed, 'the refusal')
  assert.equal(elsewhere.got.length, 0)
  const host = await Player.enter(url, { t: 'open' }, from('1.1.1.1'))
  const code = host.in.room.code
  const join = (more: object = {}, ip = '2.2.2.2') => Player.enter(url, { t: 'join', code, ...more }, from(ip))
  assert.equal((await join({ build: '0.2.97 · 1234567' })).refused, 'older')
  assert.equal((await join({ build: '0.2.99 · 1234567' })).refused, 'newer')
  assert.equal((await join({ v: protocol + 1 })).refused, 'protocol')
  const typed = await join({ name: 'Anything I like' })
  assert.ok(typed.closed && !typed.in)
  host.say({ t: 'lock', on: true })
  await until(() => host.room.locked, 'the lock')
  assert.equal((await join()).refused, 'locked')
  host.say({ t: 'lock', on: false })
  await until(() => !host.room.locked, 'the unlocking')
  const guests = [await join(), await join(), await join()]
  assert.deepEqual(guests.map((g) => g.id), ['p2', 'p3', 'p4'])
  assert.equal((await join()).refused, 'full')
  // Guessing codes runs out, for that address only and for right ones too.
  for (let i = 0; i < 10; i++) assert.equal((await join({ code: 'ABCDEFGH' }, '3.3.3.3')).refused, 'code')
  assert.equal((await join({}, '3.3.3.3')).refused, 'tries')
  assert.equal((await join({}, '4.4.4.4')).refused, 'full')
})

test('a removed player is out, and so is the code they came in with', async (t) => {
  const { url } = await serve(t)
  const host = await Player.enter(url, { t: 'open' })
  const code = host.in.room.code
  const guest = await Player.enter(url, { t: 'join', code })
  const friend = await Player.enter(url, { t: 'join', code })
  host.say({ t: 'remove', id: 'p2' })
  await until(() => guest.closed && friend.room.friends.length === 2, 'the removal')
  assert.equal(guest.refused, 'removed')
  assert.notEqual(host.room.code, code)
  assert.equal((await Player.enter(url, { t: 'join', code })).refused, 'code')
  assert.equal((await Player.enter(url, { t: 'back', token: guest.in.token })).refused, 'gone')
  // The friend's place survives the change of code.
  friend.socket.terminate()
  assert.equal((await Player.enter(url, { t: 'back', token: friend.in.token })).id, 'p3')
  assert.equal((await Player.enter(url, { t: 'join', code: host.room.code })).id, 'p2')
})

test('a short drop goes unnoticed by the game; a long one passes the run on', async (t) => {
  const { url } = await serve(t)
  const host = await Player.enter(url, { t: 'open' })
  const guest = await Player.enter(url, { t: 'join', code: host.in.room.code })
  const of = (id: string) => guest.room.friends.find((f) => f.id === id)
  host.say({ t: 'set', k: 'run', b: run('p1') })
  await until(() => guest.run(), 'the run')
  host.say({ t: 'away', on: true })
  await until(() => of('p1')!.away, 'the news')
  assert.ok(of('p1')!.present)
  // Not theirs to take while the owner may still come back.
  guest.say({ t: 'set', k: 'run', b: run('p2') })
  host.say({ t: 'away', on: false })
  await until(() => !of('p1')!.away, 'the return')
  assert.deepEqual(guest.run()!.b, run('p1'))
  host.socket.terminate()
  await until(() => !of('p1')!.present, 'the absence')
  guest.say({ t: 'set', k: 'run', b: run('p2') })
  await until(() => (guest.run()!.b as { owner: string }).owner === 'p2', 'the run to pass on')
  const back = await Player.enter(url, { t: 'back', token: host.in.token })
  assert.equal(back.id, 'p1')
  // They hear they had been out before they hear they are in again.
  assert.equal(back.in.room.friends[0].present, false)
  await until(() => back.room.friends[0].present, 'the return')
  assert.deepEqual(back.in.values, [['run', run('p2')]])
  back.socket.terminate()
  await until(() => !of('p1'), 'the place to be given up')
  assert.equal(guest.room.host, 'p2')
})

test('a page loaded again has lost its run, so the others take it on', async (t) => {
  const { url } = await serve(t)
  const host = await Player.enter(url, { t: 'open' })
  const guest = await Player.enter(url, { t: 'join', code: host.in.room.code })
  host.say({ t: 'set', k: 'run', b: run('p1') })
  await until(() => guest.run(), 'the run')
  const back = await Player.enter(url, { t: 'back', token: host.in.token, fresh: true })
  await until(() => host.closed && !guest.room.friends[0].present, 'the gap')
  assert.equal(host.refused, 'elsewhere')
  guest.say({ t: 'set', k: 'run', b: run('p2') })
  await until(() => (back.run()?.b as { owner: string } | undefined)?.owner === 'p2', 'the run to pass on')
  await until(() => guest.room.friends[0].present, 'the return')
})

test('a flood is dropped, then cut off', async (t) => {
  const { url } = await serve(t)
  const host = await Player.enter(url, { t: 'open' })
  const guest = await Player.enter(url, { t: 'join', code: host.in.room.code })
  host.say({ t: 'set', k: 'run', b: run('p1') })
  await until(() => guest.run(), 'the run')
  for (let i = 0; i < 2000; i++) guest.say({ t: 'm', k: 'in', b: { s: i, c: [] }, to: 'p1' })
  await until(() => guest.closed, 'the cut')
  assert.ok(host.heard('in').length < 200, host.heard('in').length + ' got through')
  assert.ok(!host.closed)
})

const speech = (letter = 'A') => letter.repeat(648)
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms))

test('what is said reaches those in the room who turned voice chat on, and nobody else', async (t) => {
  const { url } = await serve(t)
  const host = await Player.enter(url, { t: 'open' })
  const code = host.in.room.code
  const [talks, listens, off] = [await Player.enter(url, { t: 'join', code }), await Player.enter(url, { t: 'join', code }), await Player.enter(url, { t: 'join', code })]
  const stranger = await Player.enter(url, { t: 'open' })
  stranger.say({ t: 'voice', on: true })
  assert.deepEqual(off.in.room.friends.map((f) => f.voice), [false, false, false, false], 'off until they turn it on')
  // Not before they have turned it on themselves.
  listens.say({ t: 'voice', on: true })
  talks.say({ t: 'say', b: speech('B') })
  talks.say({ t: 'voice', on: true })
  await until(() => off.room.friends.filter((f) => f.voice).length === 2, 'the room to be told')
  // Only speech, all of one length, and in the relay's own words.
  for (const b of ['hello', speech('<'), speech() + 'A', speech().slice(1), 7, null, [speech()]]) talks.say({ t: 'say', b })
  talks.say({ t: 'say', b: speech('C'), from: 'p1', note: 'hello' })
  await until(() => listens.said().length, 'the voice')
  assert.deepEqual(listens.said(), [{ t: 'say', b: speech('C'), from: 'p2' }])
  // Someone who looks away hears nothing: their page is silent too. Nor once it is off.
  listens.say({ t: 'away', on: true })
  await until(() => talks.room.friends[2].away, 'the news')
  talks.say({ t: 'say', b: speech('D') })
  listens.say({ t: 'away', on: false })
  await until(() => !talks.room.friends[2].away, 'the return')
  listens.say({ t: 'voice', on: false })
  await until(() => !talks.room.friends[2].voice, 'the switch')
  talks.say({ t: 'say', b: speech('E') })
  host.say({ t: 'voice', on: true })
  await until(() => talks.room.friends[0].voice, 'the host')
  talks.say({ t: 'say', b: speech('F') })
  await until(() => host.said().length, 'the host to hear')
  assert.deepEqual([host, talks, listens, off, stranger].map((p) => p.said().map((m) => m.b[0]).join('')), ['F', '', 'C', '', ''])
  assert.ok(isSpeech(speech('+')) && !isSpeech(speech('-')))
})

test('a voice keeps its own pace, beside the game and through a drop, and starts afresh with the page', async (t) => {
  const { url } = await serve(t)
  const host = await Player.enter(url, { t: 'open' })
  const guest = await Player.enter(url, { t: 'join', code: host.in.room.code })
  for (const p of [host, guest]) p.say({ t: 'voice', on: true })
  host.say({ t: 'set', k: 'run', b: run('p1') })
  await until(() => guest.run() && host.room.friends[1].voice, 'the run and the voices')
  // Two seconds of play and speech from a friend: seventeen pieces a second
  // beside twenty commands, and all of it gets through.
  for (let i = 0; i < 34; i++) {
    guest.say({ t: 'say', b: speech() })
    guest.say({ t: 'm', k: 'in', b: { s: i, c: [[1, 0]] }, to: 'p1' })
    await pause(10)
  }
  await until(() => host.heard('in').length === 34, 'the commands')
  assert.equal(host.said().length, 34)
  // Far more than anyone can say: most of it goes no further, and the game's own still does.
  for (let i = 0; i < 60; i++) guest.say({ t: 'say', b: speech() })
  guest.say({ t: 'm', k: 'in', b: { s: 99, c: [] }, to: 'p1' })
  await until(() => host.heard('in').length === 35, 'the next command')
  assert.ok(host.said().length < 65, host.said().length + ' got through')
  assert.ok(!guest.closed)
  // Back after a drop it is on as it was. A page loaded again has it off.
  guest.socket.terminate()
  const back = await Player.enter(url, { t: 'back', token: guest.in.token })
  assert.equal(back.in.room.friends[1].voice, true)
  const again = await Player.enter(url, { t: 'back', token: guest.in.token, fresh: true })
  assert.equal(again.in.room.friends[1].voice, false)
})

test('a friend’s browser is known again another day, by a mark that gives nothing away', async (t) => {
  const { url } = await serve(t)
  const device = 'q83vEjRWeJq83vEjRWeJqw',
    other = 'AAAAAAAAAAAAAAAAAAAAAA'
  assert.ok(isDevice(device) && !isDevice(device + 'A') && !isDevice('Red Grackle') && !isDevice(7))
  const host = await Player.enter(url, { t: 'open', device })
  const guest = await Player.enter(url, { t: 'join', code: host.in.room.code, device: other })
  // A game from before this says nothing of itself.
  const older = await Player.enter(url, { t: 'join', code: host.in.room.code })
  const [a, b, c] = older.in.room.friends.map((f) => f.who)
  assert.match(a!, /^[\w-]{16}$/)
  assert.notEqual(a, b)
  assert.equal(c, undefined)
  assert.ok(![host, guest, older].some((p) => JSON.stringify(p.got).includes(device)), 'what they were told is the relay’s alone')
  const later = await Player.enter(url, { t: 'open', device, name: [3, 3] })
  assert.equal(later.in.room.friends[0].who, a)
  const odd = await Player.enter(url, { t: 'open', device: 'Anything I like' })
  assert.ok(odd.closed && !odd.in)
})
