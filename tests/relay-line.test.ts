// Real pages on the real relay (src/friends/link.ts, src/ats/together.ts): a
// friend says which snapshots came only to a relay that lets the word through.
// One from before that throws the whole message away, commands and all.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import type { AddressInfo } from 'node:net'
import test, { type TestContext } from 'node:test'
import WebSocket, { WebSocketServer } from 'ws'
import { relay } from '../relay/server'
import { Together } from '../src/ats/together'
import { Link } from '../src/friends/link'
import { createSim } from '../src/sim'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const page = 'https://game.example'
const build = '0.2.98 · abcdef0'
const until = async (ok: () => unknown, what: string, ms = 20_000) => {
  for (const end = Date.now() + ms; !ok(); await new Promise((r) => setTimeout(r, 5)))
    if (Date.now() > end) throw new Error('Waited too long for ' + what)
}
const listening = { addEventListener() {}, removeEventListener() {} }
class Socket extends WebSocket {
  constructor(url: string) {
    super(url, { origin: page })
    this.on('error', () => {})
  }
}
const put = (name: string, value: unknown) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true })
put('document', { ...listening, hidden: false, documentElement: { classList: { toggle() {}, remove() {} } } })
put('window', { ...listening, setInterval, setTimeout })
put('sessionStorage', { getItem: () => null, setItem() {}, removeItem() {} })
put('WebSocket', Socket)

const at = (server: { address: () => unknown }) => `ws://127.0.0.1:${(server.address() as AddressInfo).port}/`
async function serve(t: TestContext) {
  const service = relay({ origins: [page], hold: 3000 })
  t.after(() => service.close())
  await new Promise<void>((done) => service.server.listen(0, '127.0.0.1', done))
  return { url: at(service.server), rooms: service.rooms }
}
// The relay as it was: it says nothing of what it takes, and takes commands with
// a number and a list beside them and nothing else.
async function older(t: TestContext) {
  const { url, rooms } = await serve(t),
    server = new WebSocketServer({ port: 0, host: '127.0.0.1' })
  await new Promise((done) => server.on('listening', done))
  t.after(() => {
    for (const c of server.clients) c.terminate()
    server.close()
  })
  server.on('connection', (near) => {
    const far = new Socket(url),
      waiting: string[] = []
    far.on('open', () => waiting.splice(0).forEach((m) => far.send(m)))
    far.on('close', () => near.close())
    near.on('close', () => far.close())
    near.on('message', (d) => {
      const text = d.toString(),
        m = JSON.parse(text) as { k?: string; b?: object }
      if (m.k === 'in' && Object.keys(m.b!).length !== 2) return
      if (far.readyState === WebSocket.OPEN) far.send(text)
      else waiting.push(text)
    })
    far.on('message', (d) => {
      const { takes: _, ...m } = JSON.parse(d.toString()) as { takes?: unknown }
      near.send(JSON.stringify(m))
    })
  })
  return { url: at(server), rooms }
}
const watch = { room() {}, lost() {}, ended() {}, said() {} }

for (const [name, open, tells] of [['of today', serve, true], ['from before that', older, false]] as const)
  test('a friend walks about in the run through a relay ' + name, async (t) => {
    const { url, rooms } = await open(t),
      a = await Link.enter(url, { build, name: [0, 0] }, watch),
      b = await Link.enter(url, { build, name: [1, 1], code: a.room.code }, watch)
    assert.equal(b.session.answers, tells)
    const host = new Together(a, () => 'runner'),
      friend = new Together(b, () => 'runner'),
      sim = await createSim(world, [a.me.id], 'runner'),
      copy = await createSim(world, [b.me.id], 'runner'),
      id = b.me.id
    for (const s of [sim, copy]) {
      s.state.infiltration = false
      s.state.zombies = []
    }
    host.own(sim)
    await until(() => friend.open(), 'the run')
    friend.follow(copy, friend.run!)
    await until(() => sim.state.players[id], 'the friend')
    const words: (number | undefined)[] = []
    a.session.on<{ s: number; c: number[][]; k?: number }>('in', (m) => words.push(m.k))
    let walked = 0,
      last = { ...sim.state.players[id] }
    for (let i = 0; i < 150; i++) {
      copy.step(friend.commands(copy, id, { forward: 1, yaw: Math.floor(i / 30) }))
      friend.frame(copy, id, [], 1 / 60)
      sim.step(host.commands(sim, a.me.id, {}))
      host.frame(sim, a.me.id, [], 1 / 60)
      const p = sim.state.players[id]
      walked += Math.hypot(p.x - last.x, p.z - last.z)
      last = { ...p }
      await new Promise((done) => setTimeout(done, 10))
    }
    assert.ok(walked > 4, `they came ${walked} m`)
    assert.ok(words.length > 20)
    assert.equal(words.filter((k) => k !== undefined).length > 20, tells)
    if (!tells) assert.ok(words.every((k) => k === undefined))
    // Out of the room, so that the relay waits for nobody.
    a.leave()
    b.leave()
    await until(() => !rooms.size, 'the room to close')
  })
