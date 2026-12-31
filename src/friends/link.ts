// The connection to the relay (relay/server.ts), with the few parts of the
// All the Spaces session that Together uses, so playing together works the
// same way on the public page. It finds its own way back after a drop: a phone
// closes the connection whenever the player looks at a message.
import type { Company, Mate } from '../ats/together'
import {
  isBroken, isMessage, isRun, isSpeech, plain, protocol, sayName, type FromRelay, type Json, type Refusal, type Room, type ToRelay,
} from './protocol'

export type Trouble = Refusal | 'offline'
type Ear<A extends unknown[]> = (...a: A) => void
export type Watch = {
  /** The room as it now is: people, code, lock. */
  room(room: Room): void
  /** Waiting to get back to the relay, or back. */
  lost(lost: boolean): void
  /** The place in the room is gone. */
  ended(why: Trouble): void
  /** A piece of what a friend says (src/friends/speech.ts). */
  said(piece: string, from: string): void
}
type Way = Pick<Extract<ToRelay, { t: 'open' }>, 'build' | 'name' | 'device'> & { code?: string }

// Kept for this tab only, so a page the phone closed finds its room again.
const shelf = 'atx-room'
export const forget = () => {
  try {
    sessionStorage.removeItem(shelf)
  } catch {
    /* no storage */
  }
}
export const remembered = () => {
  try {
    return sessionStorage.getItem(shelf) ?? undefined
  } catch {
    return undefined
  }
}

export class Link implements Company {
  readonly me = { id: '' }
  room!: Room
  readonly session: Company['session']
  private socket?: WebSocket
  private token = ''
  private closed = false
  private tries = 0
  private since = 0
  private retry = 0
  private heard = 0
  private takes: readonly string[] = []
  private readonly pulse: number
  private readonly values = new Map<string, Json>()
  private readonly changes = new Map<string, Ear<[Json, string | null]>[]>()
  private readonly ears = new Map<string, Ear<[Json, string]>[]>()
  private readonly crowd: Ear<[Mate[]]>[] = []

  private constructor(
    private readonly address: string,
    private readonly build: string,
    private readonly watch: Watch
  ) {
    const present = () => this.mates(),
      answers = () => this.takes.includes('k')
    this.session = {
      get players() {
        return present()
      },
      get answers() {
        return answers()
      },
      get: <T extends Json>(key: string) => (this.values.get(key) as T | undefined) ?? null,
      set: async (key, value) => {
        this.values.set(key, value)
        this.send({ t: 'set', k: key as 'run', b: value })
      },
      onChange: (key, listener) => add(this.changes, key, listener as Ear<[Json, string | null]>),
      on: (kind, listener) => add(this.ears, kind, listener as Ear<[Json, string]>),
      onPlayers: (listener) => this.crowd.push(listener),
      send: (kind, body = null, to = '') => this.send({ t: 'm', k: kind, b: body, to }),
    }
    document.addEventListener('visibilitychange', this.seen)
    window.addEventListener('online', this.seen)
    this.pulse = window.setInterval(() => {
      if (this.socket?.readyState !== WebSocket.OPEN) return
      // Nothing for a while: the connection is dead and nobody has said so.
      if (performance.now() - this.heard > 16_000) this.drop()
      else this.send({ t: 'p' })
    }, 5000)
  }

  /** Opens a room, or enters the one with this code. */
  static enter(address: string, way: Way, watch: Watch): Promise<Link> {
    const { code, build, name, device } = way
    return new Link(address, build, watch).start(
      code ? { t: 'join', v: protocol, build, name, device, code } : { t: 'open', v: protocol, build, name, device }
    )
  }
  /** Back to the room this tab was in before the page was loaded again. */
  static resume(address: string, build: string, token: string, watch: Watch): Promise<Link> {
    return new Link(address, build, watch).start({ t: 'back', v: protocol, build, token, fresh: true })
  }

  private async start(first: ToRelay) {
    try {
      await this.dial(first)
      return this
    } catch (e) {
      this.close()
      throw e
    }
  }

  // Resolves once in the room; rejects with a Trouble.
  private dial(first: ToRelay): Promise<void> {
    return new Promise((resolve, reject) => {
      const socket = (this.socket = new WebSocket(this.address))
      let inside = false
      const slow = setTimeout(() => socket.close(), 12_000)
      socket.onopen = () => socket.send(JSON.stringify(first))
      socket.onmessage = ({ data }) => {
        if (this.socket !== socket || typeof data !== 'string' || !plain(data)) return
        this.heard = performance.now()
        const m = JSON.parse(data) as FromRelay
        if (m.t === 'no') {
          if (inside) this.end(m.why)
          else reject(m.why)
          return
        }
        if (m.t === 'in') {
          inside = true
          clearTimeout(slow)
          this.tries = 0
          this.me.id = m.you
          this.token = m.token
          this.room = m.room
          this.takes = m.takes ?? []
          try {
            sessionStorage.setItem(shelf, m.token)
          } catch {
            /* no storage: a reload leaves the room */
          }
          resolve()
        }
        this.take(m)
      }
      socket.onclose = () => {
        clearTimeout(slow)
        reject('offline')
        if (inside && this.socket === socket) this.drop()
      }
    })
  }

  private take(m: FromRelay) {
    switch (m.t) {
      case 'in':
        // People first: whether this player had been gone too long decides how
        // the run takes them back.
        this.gather(m.room)
        for (const [k, b] of m.values) this.change(k, b, null)
        return
      case 'room':
        return this.gather(m.room)
      case 'set':
        return this.change(m.k, m.b, m.by)
      case 'say':
        if (isSpeech(m.b)) this.watch.said(m.b, m.from)
        return
      case 'm':
        if (isMessage(m.k, m.b)) for (const ear of this.ears.get(m.k) ?? []) ear(m.b, m.from)
    }
  }
  private gather(room: Room) {
    this.room = room
    for (const ear of this.crowd) ear(this.mates())
    this.watch.room(room)
  }
  // A place in the room goes to whoever comes next, so what is kept for a
  // friend is kept by their browser, or by their name where the relay doesn't
  // tell browsers apart.
  private mates(): Mate[] {
    return this.room.friends.filter((f) => f.present).map(({ id, name, away, who }) => ({ id, away, name: sayName(name), who: who ?? sayName(name) }))
  }
  private change(key: string, value: Json, by: string | null) {
    if (key === 'run' ? !isRun(value) : key !== 'broken' || !isBroken(value)) return
    this.values.set(key, value)
    for (const ear of this.changes.get(key) ?? []) ear(value, by)
  }

  private send(message: ToRelay) {
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(message))
  }

  // Out of sight or back. A connection that died meanwhile is made again.
  private readonly seen = () => {
    const alive = this.socket?.readyState === WebSocket.OPEN
    if (alive) this.send({ t: 'away', on: document.hidden })
    else if (!document.hidden && this.token && !this.closed) this.again(0)
  }

  private drop() {
    const { socket } = this
    this.socket = undefined
    socket?.close()
    if (this.closed || !this.token) return
    if (!this.tries) {
      this.since = performance.now()
      this.watch.lost(true)
    }
    this.again(Math.min(8000, 500 * 2 ** this.tries++))
  }
  private again(wait: number) {
    clearTimeout(this.retry)
    this.retry = window.setTimeout(() => {
      if (this.closed || this.socket) return
      // The relay keeps the place for five minutes.
      if (this.tries && performance.now() - this.since > 6 * 60_000) return this.end('offline')
      this.dial({ t: 'back', v: protocol, build: this.build, token: this.token, fresh: false }).then(
        () => {
          this.watch.lost(false)
          if (document.hidden) this.send({ t: 'away', on: true })
        },
        (why: Trouble) => {
          this.socket = undefined
          if (why === 'offline') this.drop()
          else this.end(why)
        }
      )
    }, wait)
  }

  private end(why: Trouble) {
    if (this.closed) return
    // Another tab has the place now, and remembers it for itself.
    this.close()
    this.watch.ended(why)
  }
  private close() {
    this.closed = true
    clearTimeout(this.retry)
    clearInterval(this.pulse)
    document.removeEventListener('visibilitychange', this.seen)
    window.removeEventListener('online', this.seen)
    this.socket?.close()
    this.socket = undefined
    forget()
  }

  // ---- The room ----------------------------------------------------------------

  get hosting() {
    return this.room.host === this.me.id
  }
  /** Whether this relay carries what friends say. */
  get speaks() {
    return this.room.friends.some((f) => f.voice !== undefined)
  }
  voice(on: boolean) {
    this.send({ t: 'voice', on })
  }
  /** Unless the line is busy with what came before: a voice that comes late is no use. */
  say(b: string) {
    if ((this.socket?.bufferedAmount ?? 0) < 24_000) this.send({ t: 'say', b })
  }
  lock(on: boolean) {
    this.send({ t: 'lock', on })
  }
  remove(id: string) {
    this.send({ t: 'remove', id })
  }
  leave() {
    this.send({ t: 'bye' })
    this.close()
  }
}

function add<T>(lists: Map<string, T[]>, key: string, item: T) {
  const list = lists.get(key)
  if (list) list.push(item)
  else lists.set(key, [item])
}
