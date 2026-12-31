// The relay for playing Hordes ATX with friends from the public page. It
// introduces up to four players by a room code and passes the game's own
// messages between them, and what they say to those in the room who turned
// voice chat on. It runs none of the game, keeps rooms in memory only, records
// nothing, writes nothing down about the people in them, and refuses anything
// that isn't one of the few messages the game sends (src/friends/protocol.ts).
//
// Settings, all from the environment:
//   PORT       (8787)       HOST (127.0.0.1)
//   ORIGINS    pages allowed to connect, separated by commas
//   IP_HEADER  the header a proxy in front puts each person's address in
//   ROOMS      (25)         rooms open at once
import { createServer, type IncomingMessage } from 'node:http'
import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { WebSocketServer, type WebSocket } from 'ws'
import {
  buildNumber, isBroken, isDevice, isMessage, isName, isRun, isSpeech, largest, newCode, plain, protocol, readCode, seats, sizes, takes,
  type FromRelay, type Json, type Name, type Refusal, type Room as RoomView, type RunValue,
} from '../src/friends/protocol'

export type Options = {
  origins: string[]
  ipHeader?: string
  rooms?: number
  /** Milliseconds, shortened in tests. */
  grace?: number
  hold?: number
  beat?: number
  now?: () => number
}

type Seat = {
  id: string
  name: Name
  /** What the others know their browser by. */
  who?: string
  /** Voice chat is on: they hear, and can be heard. */
  voice: boolean
  token: Buffer
  joined: number
  socket?: WebSocket
  /** Out of sight or dropped just now; the others are told. */
  away: boolean
  /** In the list the game plays with. False once away for longer than `grace`. */
  present: boolean
  absent?: NodeJS.Timeout
  expiry?: NodeJS.Timeout
}
type Room = {
  code: string
  build: string
  host: string
  locked: boolean
  seats: Map<string, Seat>
  run?: RunValue
  broken?: string[]
  /** The run's owner is back with nothing: the others may carry the run on. */
  vacant: boolean
}
type Person = { ip: string; room?: Room; seat?: Seat; heard: number; budget: Budget; speech: Budget; over: number }

// How much one connection may send: messages and characters a second, with
// room for a burst. The run's owner sends each of the others ten snapshots a
// second of at most 16 KB; everyone else about twenty short messages. Whoever
// speaks adds seventeen a second, which have a budget of their own as well: each
// goes out again to everyone who listens.
type Flow = readonly [rate: number, flow: number]
const flows = { owner: [80, 535_000], friend: [60, 75_000], speech: [20, 14_000] } as const satisfies Record<string, Flow>
class Budget {
  private messages = 120
  private characters = 1_000_000
  private at: number
  constructor(now: number) {
    this.at = now
  }
  spend(now: number, size: number, [rate, flow]: Flow) {
    const s = Math.min(5, (now - this.at) / 1000)
    this.at = now
    this.messages = Math.min(rate * 2, this.messages + s * rate)
    this.characters = Math.min(flow * 2, this.characters + s * flow)
    if (this.messages < 1 || this.characters < size) return false
    this.messages--
    this.characters -= size
    return true
  }
}

// Things one address may do only so often: open rooms, guess codes.
class Tally {
  private counts = new Map<string, { n: number; until: number }>()
  constructor(
    private readonly most: number,
    private readonly window: number
  ) {}
  over(ip: string, now: number) {
    const c = this.counts.get(ip)
    return !!c && c.until > now && c.n >= this.most
  }
  add(ip: string, now: number) {
    const c = this.counts.get(ip)
    if (c && c.until > now) c.n++
    else this.counts.set(ip, { n: 1, until: now + this.window })
  }
  sweep(now: number) {
    for (const [ip, c] of this.counts) if (c.until <= now) this.counts.delete(ip)
  }
}

const minutes = 60_000
// A home or a school shares one address, so these leave room for several people.
const perAddress = 16
// A picture of the world is out of date as soon as the next one is made: to
// someone whose connection can't keep up, skip some.
const backlog = 256_000
// What was said two seconds ago is of no more use to anyone.
const stale = 24_000
const stuck = 2_000_000

export function relay(options: Options) {
  const { origins, ipHeader, rooms: most = 25, grace = 8000, hold = 5 * minutes, beat = 5000, now = Date.now } = options
  const rooms = new Map<string, Room>()
  const people = new Map<WebSocket, Person>()
  const opened = new Tally(12, 10 * minutes)
  const guessed = new Tally(10, 10 * minutes)

  const server = createServer((req, res) => {
    const ok = req.method === 'GET' && req.url === '/health'
    res.writeHead(ok ? 200 : 404, { 'content-type': 'text/plain', 'cache-control': 'no-store' }).end(ok ? 'ok' : '')
  })
  const sockets = new WebSocketServer({ noServer: true, maxPayload: largest, perMessageDeflate: false, clientTracking: false })

  const address = (req: IncomingMessage) => {
    const named = ipHeader ? req.headers[ipHeader] : undefined
    const ip = (typeof named === 'string' && named) || req.socket.remoteAddress || ''
    // One household has a whole /64 of IPv6.
    return ip.includes(':') && !ip.startsWith('::ffff:') ? ip.split(':').slice(0, 4).join(':') : ip
  }

  server.on('upgrade', (req, socket, head) => {
    socket.on('error', () => socket.destroy())
    const refuse = (status: string) => socket.end(`HTTP/1.1 ${status}\r\nConnection: close\r\n\r\n`)
    if (!origins.includes(req.headers.origin ?? '')) return refuse('403 Forbidden')
    if (req.url !== '/') return refuse('404 Not Found')
    const ip = address(req)
    let same = 0
    for (const p of people.values()) if (p.ip === ip) same++
    if (same >= perAddress || people.size >= most * seats + 50) return refuse('503 Service Unavailable')
    sockets.handleUpgrade(req, socket, head, (ws) => welcome(ws, ip))
  })

  const send = (ws: WebSocket | undefined, message: FromRelay) => {
    if (ws?.readyState === 1) ws.send(JSON.stringify(message))
  }
  const refuse = (ws: WebSocket, why: Refusal) => {
    send(ws, { t: 'no', why })
    ws.close(4000, why)
  }
  const view = (room: Room): RoomView => ({
    code: room.code,
    host: room.host,
    locked: room.locked,
    friends: [...room.seats.values()].map(({ id, name, away, present, who, voice }) => ({ id, name, away, present, who, voice })),
  })
  const tell = (room: Room) => {
    const text = JSON.stringify({ t: 'room', room: view(room) } satisfies FromRelay)
    for (const seat of room.seats.values()) if (seat.socket?.readyState === 1) seat.socket.send(text)
  }

  function welcome(ws: WebSocket, ip: string) {
    const person: Person = { ip, heard: now(), budget: new Budget(now()), speech: new Budget(now()), over: 0 }
    people.set(ws, person)
    const late = setTimeout(() => person.seat || ws.terminate(), 10_000)
    ws.on('error', () => ws.terminate())
    ws.on('close', () => {
      clearTimeout(late)
      people.delete(ws)
      const { room, seat } = person
      // Not if they are back already on another connection.
      if (room && seat && seat.socket === ws) {
        seat.socket = undefined
        absent(room, seat)
        seat.expiry = setTimeout(() => vacate(room, seat), hold)
      }
    })
    ws.on('message', (data, binary) => {
      const size = (data as Buffer).length
      person.heard = now()
      const owner = !!person.seat && person.room?.run?.owner === person.seat.id
      if (binary || !person.budget.spend(now(), size, flows[owner ? 'owner' : 'friend'])) {
        // Now and then is a stall catching up. All the time is something else.
        if (binary || ++person.over > 600) ws.terminate()
        return
      }
      const text = data.toString()
      if (!plain(text)) return
      let m: { [key: string]: unknown }
      try {
        m = JSON.parse(text)
      } catch {
        return ws.terminate()
      }
      if (!m || typeof m !== 'object') return ws.terminate()
      if (person.room && person.seat && m.t === 'say') {
        if (isSpeech(m.b) && person.speech.spend(now(), size, flows.speech)) speak(person.room, person.seat, m.b)
      } else if (person.room && person.seat) inside(ws, person.room, person.seat, m, size)
      else enter(ws, person, m)
    })
  }

  // ---- Coming in ---------------------------------------------------------------

  function enter(ws: WebSocket, person: Person, m: { [key: string]: unknown }) {
    if (m.t === 'p') return
    if (m.v !== protocol) return refuse(ws, 'protocol')
    const t = now()
    if (m.t === 'back') {
      // By token alone: the room's code may have changed while they were away.
      const all = [...rooms.values()].flatMap((r) => [...r.seats.values()].map((a) => [r, a] as const))
      const [room, seat] = all.find(([, a]) => same(a.token, String(m.token))) ?? []
      // Loaded again as another version of the game: not the same room any more.
      if (!room || !seat || room.build !== m.build) return refuse(ws, 'gone')
      const old = seat.socket
      // Voice chat is off until they turn it on, and a page loaded again starts afresh.
      if (m.fresh === true) seat.voice = false
      take(ws, person, room, seat)
      if (old && old !== ws) refuse(old, 'elsewhere')
      clearTimeout(seat.expiry)
      // A page loaded again has lost the run it was carrying. Out for a moment,
      // so that whoever else is in it takes it on.
      if (m.fresh === true && room.run?.owner === seat.id && !room.run.ended && seat.present) {
        clearTimeout(seat.absent)
        seat.present = false
        room.vacant = true
        tell(room)
        seat.absent = setTimeout(() => {
          room.vacant = false
          here(room, seat)
        }, Math.min(1500, grace))
      } else here(room, seat)
      return
    }
    const { build, name, device } = m
    if (typeof build !== 'string' || build.length > 40 || !isName(name)) return ws.terminate()
    if (device !== undefined && !isDevice(device)) return ws.terminate()
    const who = device && createHash('sha256').update(device).digest('base64url').slice(0, 16)
    if (m.t === 'open') {
      if (opened.over(person.ip, t)) return refuse(ws, 'tries')
      if (rooms.size >= most) return refuse(ws, 'busy')
      opened.add(person.ip, t)
      const room: Room = { code: unused(), build, host: '', locked: false, seats: new Map(), vacant: false }
      rooms.set(room.code, room)
      return sit(ws, person, room, name, who)
    }
    if (m.t !== 'join') return ws.terminate()
    if (guessed.over(person.ip, t)) return refuse(ws, 'tries')
    const room = rooms.get(readCode(String(m.code)) ?? '')
    if (!room) {
      guessed.add(person.ip, t)
      return refuse(ws, 'code')
    }
    // Two copies of the game play together only if they are the same one.
    if (room.build !== build) return refuse(ws, buildNumber(build) > buildNumber(room.build) ? 'newer' : 'older')
    if (room.locked) return refuse(ws, 'locked')
    if (room.seats.size >= seats) return refuse(ws, 'full')
    sit(ws, person, room, name, who)
  }

  function unused() {
    let code: string
    do code = newCode(randomInt)
    while (rooms.has(code))
    return code
  }

  function sit(ws: WebSocket, person: Person, room: Room, name: Name, who?: string) {
    let n = 1
    while (room.seats.has('p' + n)) n++
    const seat: Seat = { id: 'p' + n, name, who, voice: false, token: randomBytes(18), joined: now(), away: false, present: true }
    room.seats.set(seat.id, seat)
    room.host ||= seat.id
    take(ws, person, room, seat)
    tell(room)
  }

  function take(ws: WebSocket, person: Person, room: Room, seat: Seat) {
    person.room = room
    person.seat = seat
    seat.socket = ws
    const values: [string, Json][] = []
    if (room.run) values.push(['run', room.run])
    if (room.broken) values.push(['broken', room.broken])
    send(ws, { t: 'in', you: seat.id, token: seat.token.toString('base64url'), room: view(room), values, takes })
  }

  // ---- In a room ---------------------------------------------------------------

  function inside(ws: WebSocket, room: Room, seat: Seat, m: { [key: string]: unknown }, size: number) {
    const host = room.host === seat.id
    switch (m.t) {
      case 'p':
        return
      case 'm': {
        if (!isMessage(m.k, m.b) || size > sizes[m.k] + 100) return
        const to = typeof m.to === 'string' ? room.seats.get(m.to) : undefined
        // Everything goes to the run's owner or comes from them.
        const owner = room.run?.owner
        if (!to || to === seat || (m.k === 'snap' ? seat.id : to.id) !== owner) return
        const waiting = to.socket?.bufferedAmount ?? 0
        if (waiting > stuck) return to.socket?.terminate()
        if (m.k === 'snap' && waiting > backlog) return
        return send(to.socket, { t: 'm', k: m.k, b: m.b as Json, from: seat.id })
      }
      case 'set': {
        const { run } = room
        const owner = run && !run.ended ? room.seats.get(run.owner) : undefined
        // A run is its owner's to change, or anyone's once the owner has gone.
        if (owner && owner !== seat && owner.present && !room.vacant) return
        if (m.k === 'run' && isRun(m.b) && size < sizes.run && room.seats.has(m.b.owner)) {
          room.run = m.b
          room.vacant = false
        } else if (m.k === 'broken' && isBroken(m.b) && size < sizes.broken) room.broken = m.b
        else return
        for (const other of room.seats.values())
          send(other.socket, { t: 'set', k: m.k, b: m.b as Json, by: seat.id })
        return
      }
      case 'away':
        if (m.on === true) absent(room, seat)
        else here(room, seat)
        return
      case 'voice':
        if (seat.voice === (m.on === true)) return
        seat.voice = m.on === true
        return tell(room)
      case 'lock':
        if (!host) return
        room.locked = m.on === true
        return tell(room)
      case 'remove': {
        const other = host && typeof m.id === 'string' ? room.seats.get(m.id) : undefined
        if (!other || other === seat) return
        const socket = other.socket
        // The code they came in with stops working.
        rooms.delete(room.code)
        room.code = unused()
        rooms.set(room.code, room)
        vacate(room, other)
        if (socket) refuse(socket, 'removed')
        return
      }
      case 'bye':
        vacate(room, seat)
        return ws.close(1000)
    }
  }

  // To those who turned it on and are looking at the game; their page is silent
  // when they aren't.
  function speak(room: Room, seat: Seat, b: string) {
    if (!seat.voice) return
    const text = JSON.stringify({ t: 'say', b, from: seat.id } satisfies FromRelay)
    for (const other of room.seats.values())
      if (other !== seat && other.voice && !other.away && other.socket?.readyState === 1 && other.socket.bufferedAmount < stale)
        other.socket.send(text)
  }

  // Out of sight: the others hear at once, and the game goes on without them
  // after a moment, long enough to answer a prompt.
  function absent(room: Room, seat: Seat) {
    if (seat.away) return
    seat.away = true
    tell(room)
    clearTimeout(seat.absent)
    seat.absent = setTimeout(() => {
      seat.present = false
      tell(room)
    }, grace)
  }
  function here(room: Room, seat: Seat) {
    clearTimeout(seat.absent)
    seat.away = false
    seat.present = true
    tell(room)
  }
  function vacate(room: Room, seat: Seat) {
    clearTimeout(seat.absent)
    clearTimeout(seat.expiry)
    if (room.seats.get(seat.id) !== seat) return
    room.seats.delete(seat.id)
    for (const p of people.values()) if (p.seat === seat) p.seat = p.room = undefined
    if (!room.seats.size) return void rooms.delete(room.code)
    if (room.host === seat.id) room.host = [...room.seats.values()].sort((a, b) => a.joined - b.joined)[0].id
    tell(room)
  }

  // Both sides say a word every few seconds: a proxy closes quiet connections,
  // and a phone that went to sleep never says it did.
  const pulse = setInterval(() => {
    const t = now()
    for (const [ws, p] of people) {
      if (t - p.heard > beat * 4) ws.terminate()
      else send(ws, { t: 'p' })
      p.over = Math.max(0, p.over - 20)
    }
    opened.sweep(t)
    guessed.sweep(t)
  }, beat)

  return {
    server,
    rooms,
    close() {
      clearInterval(pulse)
      for (const room of rooms.values())
        for (const seat of room.seats.values()) {
          clearTimeout(seat.absent)
          clearTimeout(seat.expiry)
        }
      rooms.clear()
      for (const ws of people.keys()) ws.terminate()
      return new Promise<void>((done) => server.close(() => done()))
    },
  }
}

function same(token: Buffer, text: string) {
  const given = Buffer.from(text, 'base64url')
  return given.length === token.length && timingSafeEqual(given, token)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { PORT = '8787', HOST = '127.0.0.1', ORIGINS = '', IP_HEADER, ROOMS = '25' } = process.env
  const origins = ORIGINS.split(',').map((a) => a.trim()).filter(Boolean)
  if (!origins.length) throw new Error('Set ORIGINS to the pages that may connect')
  const { server, close } = relay({ origins, ipHeader: IP_HEADER?.toLowerCase(), rooms: Number(ROOMS) })
  server.listen(Number(PORT), HOST, () => console.log('Relay ready'))
  for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => void close().then(() => process.exit()))
}
