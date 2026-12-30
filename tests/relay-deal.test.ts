// The relay for playing with friends from the public page (relay/server.ts):
// who gets into a room, what it passes on, and what happens when people drop.
import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import test, { type TestContext } from 'node:test'
import WebSocket from 'ws'
import { relay, type Options } from '../relay/server'
import { isRun, protocol, type FromRelay, type Room } from '../src/friends/protocol'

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
import { joinStart, splitStart } from '../src/opening'
import { starts } from '../src/sim'

test('the relay as it runs today takes a run with a deal in its start, and gives it to whoever comes later', async (t) => {
  // A relay for each city: one lets nobody open many rooms in a row.
  for (const { id } of starts)
    for (const deal of [0, 1, 12778, 2 ** 31, 2 ** 32 - 1]) {
      const { url } = await serve(t)
      const a = await Player.enter(url, { t: 'open' })
      assert.ok(a.in, a.refused)
      const start = joinStart(id, deal)
      const run = { id: 'one', owner: a.id, setup: { start, horde: 'outbreak' } }
      a.say({ t: 'set', k: 'run', b: run })
      const b = await Player.enter(url, { t: 'join', code: a.in.room.code })
      assert.ok(b.in, b.refused)
      const seen = JSON.stringify(b.in)
      assert.ok(seen.includes('"start":"' + start + '"'), seen.slice(0, 400))
      assert.deepEqual(splitStart(start), { start: id, deal })
      // Someone already there hears of the next run as well.
      a.say({ t: 'set', k: 'run', b: { ...run, id: 'two' } })
      await until(() => b.run(), 'word of ' + start)
      assert.deepEqual(b.run()!.b, { ...run, id: 'two' })
      if (deal === 1 && id === 'congress') {
        // And the pacing's part of a snapshot goes through to the friend.
        const pc = { lull: 0.4, spared: 900, herd: { ...{ ids: ['z1', 'z2'], to: { x: 1, z: 2 }, until: 1200, from: 300 } } }
        a.say({ t: 'm', k: 'snap', b: { a: 1, hd: { t: 1, pc }, p: [], z: '' }, to: b.id })
        await until(() => b.heard('snap').length, 'the snapshot')
        assert.deepEqual((b.heard('snap')[0].b as unknown as { hd: { pc: unknown } }).hd.pc, pc)
      }
      a.socket.close(); b.socket.close()
    }
})
test('what it would refuse', () => {
  const run = (start: string) => ({ id: 'one', owner: 'p1', setup: { start, horde: 'heavy' } })
  assert.ok(isRun(run('congress-1x9f2k')))
  assert.ok(!isRun(run('congress:1x9f2k')))
  assert.ok(!isRun({ ...run('congress'), deal: 5 }))
  assert.ok(!isRun({ ...run('congress'), setup: { start: 'congress', horde: 'heavy', deal: 5 } }))
})
