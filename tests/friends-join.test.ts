// The way into a friend's run (src/friends/index.ts), against the real relay:
// the one who runs it may drop out of sight just as a friend's city is ready.
import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import test from 'node:test'
import WebSocket from 'ws'
import { relay } from '../relay/server'
import { protocol, type FromRelay } from '../src/friends/protocol'

const page = 'https://game.example'
const build = '0.2.98 · abcdef0'
const until = async (ok: () => unknown, what: string, ms = 15_000) => {
  for (const end = Date.now() + ms; !ok(); await new Promise((r) => setTimeout(r, 5)))
    if (Date.now() > end) throw new Error('Waited too long for ' + what)
}
// As much of a page as the friends panel touches.
const element = () => ({ hidden: true, textContent: '', innerHTML: '', className: '', dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} }, setAttribute() {}, removeAttribute() {}, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, append() {} })
const shelf = () => ({ getItem: () => null, setItem() {}, removeItem() {} })
const listening = { addEventListener() {}, removeEventListener() {} }
class Socket extends WebSocket {
  constructor(url: string) {
    super(url, { origin: page })
    this.on('error', () => {})
  }
}
const put = (name: string, value: unknown) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true })
put('document', { ...listening, hidden: false, documentElement: element(), body: element(), getElementById: element, querySelector: element, querySelectorAll: () => [], createElement: element })
put('window', { ...listening, setInterval, setTimeout, dispatchEvent: () => true })
put('location', { hash: '', href: page + '/', pathname: '/', search: '', origin: page })
put('history', { replaceState() {} })
put('sessionStorage', shelf())
put('localStorage', shelf())
put('matchMedia', () => ({ matches: false, ...listening }))
put('WebSocket', Socket)

const host = async (url: string, first: object) => {
  const socket = new Socket(url), got: FromRelay[] = []
  socket.on('message', (d) => got.push(JSON.parse(d.toString()) as FromRelay))
  await until(() => socket.readyState === WebSocket.OPEN, 'a connection')
  const say = (m: object) => socket.send(JSON.stringify(m))
  say({ v: protocol, build, name: [0, 0], ...first })
  await until(() => got.some((m) => m.t === 'in'), 'a room')
  return { socket, say, in: got.find((m): m is Extract<FromRelay, { t: 'in' }> => m.t === 'in')! }
}

test('a friend whose city is ready while the host is out of reach goes in once they are back', async (t) => {
  const { Friends } = await import('../src/friends')
  const service = relay({ origins: [page], grace: 40, hold: 20_000 })
  await new Promise<void>((r) => service.server.listen(0, '127.0.0.1', r))
  t.after(() => service.close())
  const url = `ws://127.0.0.1:${(service.server.address() as AddressInfo).port}/`
  const first = await host(url, { t: 'open' })
  // The page's part (start in src/main.ts): once the city is there, into the
  // run if someone is running it, and otherwise back to the panel.
  let ready = false, loading = false, tries = 0, inside = ''
  const friends = new Friends(url, build, {
    role: () => 'runner', showing: () => false, open() {}, offer() {}, hands: () => 'keys', binding: () => false,
    booth: { context: () => undefined, voices: () => undefined, giveWay() {} }, idle: () => !inside, busy: () => loading,
    enter: () => {
      if (loading) return
      loading = true
      void until(() => ready, 'the city').then(() => {
        tries++
        loading = false
        const run = friends.together!.open()
        if (run) friends.follow((inside = run.id))
      })
    },
  })
  location.hash = '#join=' + first.in.room.code
  ;(friends as unknown as { code: string }).code = first.in.room.code
  friends.act('join')
  await until(() => friends.me, 'the friend')
  first.say({ t: 'set', k: 'run', b: { id: 'one', owner: first.in.you, setup: { start: 'congress', horde: 'heavy' } } })
  await until(() => friends.together!.open(), 'the run')
  first.socket.terminate()
  await until(() => !friends.together!.open(), 'the host to be missed')
  ready = true
  await until(() => tries === 1 && !loading, 'the city')
  assert.equal(inside, '', 'nobody is running it now')
  const again = await host(url, { t: 'back', token: first.in.token, fresh: false })
  await until(() => friends.together!.open(), 'the host to be back')
  await until(() => inside === 'one', 'the friend to go in')
  // Out of the room, so that the relay waits for nobody.
  friends.act('leave')
  again.say({ t: 'bye' })
  await until(() => !service.rooms.size, 'the room to close')
})
