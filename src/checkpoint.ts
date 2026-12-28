// The run keeps itself: in a quiet moment, on a pause and as the page goes out
// of sight, so a phone that closes the game loses minutes and not the evening.
// It has a place of its own and never touches the save someone made by hand,
// which goes first if there is no room for both.
//
// A save is close to two million characters, nearly all of it infected standing
// where they were put. Those are cut down to what they can't do without and the
// whole is packed, to about a tenth.
import { base64 } from './ats/wire'
import type { Kind, State, Zombie } from './sim'

export const autoSlot = 'atx-auto-1'
const packed = 'atx1',
  plain = 'atx0'
export type Note = { at: number; hours: number; left: number }
type Row = (string | number)[]

const kinds: Kind[] = ['shambler', 'runner', 'crawler', 'heavy', 'gorger', 'howler', 'spire', 'brood', 'drowned']
const usual = new Set(['id', 'x', 'y', 'z', 'yaw', 'hp', 'inside', 'roof', 'speed', 'kind', 'hit', 'dead', 'phase', 'climb', 'alert', 'tx', 'tz', 'attack', 'look', 'meal', 'drawn', 'shout', 'way'])
const cm = (v: number) => Math.round(v * 100) / 100
// Standing about, with nothing on its mind and nothing the matter with it.
function idle(m: Zombie) {
  if (m.hp <= 0 || m.alert || m.climb || m.hit) return false
  for (const k in m) if (!usual.has(k)) return false
  return true
}
const row = (m: Zombie): Row => [m.id, kinds.indexOf(m.kind), cm(m.x), cm(m.y), cm(m.z), cm(m.yaw), m.hp, cm(m.phase), m.inside, m.roof, ...(m.look === undefined ? [] : [m.look])]
const body = ([id, kind, x, y, z, yaw, hp, phase, inside, roof, look]: Row) =>
  ({ id, x, y, z, yaw, hp, inside, roof, speed: 0, kind: kinds[+kind], hit: 0, dead: 0, phase, climb: 0, alert: 0, tx: x, tz: z, attack: 0, ...(look === undefined ? {} : { look }) }) as Zombie

/** The state as text, small. `save` is whatever writes a whole save. */
export function thin(s: State, save: () => string) {
  const all = s.zombies,
    rows: Row[] = [],
    rest: Zombie[] = []
  for (const m of all) if (idle(m)) rows.push(row(m))
    else rest.push(m)
  try {
    s.zombies = rest
    // A save never holds a line break of its own.
    return save() + '\n' + JSON.stringify(rows)
  } finally {
    s.zombies = all
  }
}
/** The save it came from, near enough: for Simulation.load. */
export function fatten(text: string) {
  const cut = text.lastIndexOf('\n')
  if (cut < 0) return text
  const save = JSON.parse(text.slice(0, cut)) as { state: State }
  // By number, as they were: the order they stand in is the order they act in.
  save.state.zombies = [...save.state.zombies, ...(JSON.parse(text.slice(cut)) as Row[]).map(body)].sort((a, b) => num(a.id) - num(b.id))
  return JSON.stringify(save)
}
const num = (id: string) => Number(id.slice(1)) || 0

export async function pack(text: string, note: Note) {
  const head = [note.at, cm(note.hours), note.left].join('|') + '|'
  if (typeof CompressionStream === 'undefined') return plain + '|' + head + text
  const bytes = await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()
  return packed + '|' + head + base64(new Uint8Array(bytes))
}
/** A save in either form, as Simulation.load wants it. */
export async function unpack(text: string) {
  if (text.startsWith('{')) return text
  const [form, , , , ...body] = text.split('|')
  if (form === plain) return fatten(body.join('|'))
  if (form !== packed) throw new Error('Unknown save')
  const bytes = Uint8Array.from(atob(body[0]), (c) => c.charCodeAt(0))
  return fatten(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text())
}
/** When it was made and how things stood, without opening it. */
export function noteOf(text: string | null | undefined): Note | undefined {
  const [form, at, hours, left] = (text ?? '').slice(0, 80).split('|')
  return form === packed || form === plain ? { at: +at, hours: +hours, left: +left } : undefined
}

// Five minutes, in milliseconds.
const grace = 300_000
type Shelf = { getItem(key: string): string | null; setItem(key: string, value: string): void }
/** Keeps the run on the shelf by itself, no oftener than it has to. */
export class Keeper {
  private busy = false
  private last = -Infinity
  private tick = -1
  /** Whether what lies there is from the run being played. */
  own = false
  constructor(private readonly shelf: Shelf) {}
  /** What it kept last, if it is still there. */
  get note() {
    try {
      return noteOf(this.shelf.getItem(autoSlot))
    } catch {
      return undefined
    }
  }
  /** Lets go of it: after a win, or a save by hand that is newer. */
  clear() {
    this.last = -Infinity
    try {
      if (this.shelf.getItem(autoSlot)) this.shelf.setItem(autoSlot, '')
    } catch {
      /* nowhere to keep anything */
    }
  }
  /** Another run begins: from the checkpoint itself, or one that has nothing to do with it. */
  begin(own: boolean) {
    this.own = own
    this.last = -Infinity
    this.tick = -1
  }
  /** Writes it unless it did so less than `gap` seconds ago. `dying`: a moment nobody would want back. */
  async keep(s: State, save: () => string, gap: number, dying = false) {
    const now = Date.now()
    if (this.busy || now - this.last < gap * 1000 || s.tick === this.tick || s.won) return false
    const note = this.note
    // An evening's run is not lost to a new one of a few minutes, nor a good
    // moment to one with teeth already in them.
    if (note && (this.own ? dying && now - note.at < grace : s.tick < grace * 0.06)) return false
    this.busy = true
    this.last = now
    this.tick = s.tick
    try {
      const text = await pack(thin(s, save), { at: now, hours: s.hours, left: s.remaining })
      this.shelf.setItem(autoSlot, text)
      this.own = true
      return true
    } catch {
      // No room, or no storage: the save made by hand stays as it is.
      return false
    } finally {
      this.busy = false
    }
  }
}
