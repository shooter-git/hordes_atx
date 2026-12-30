// How a run is written down small: for the saves someone makes (src/saves.ts)
// and for those the run makes of itself (src/keeper.ts).
//
// A save is close to two million characters, nearly all of it infected standing
// where they were put. Those are cut down to what they can't do without and the
// whole is packed, to about a tenth.
import type { Kind, State, Zombie } from './sim'

const packed = 'atx1',
  plain = 'atx0'
export type Note = { at: number; hours: number; left: number }
type Row = (string | number)[]

const kinds: Kind[] = ['shambler', 'runner', 'crawler', 'heavy', 'gorger', 'howler', 'spire', 'brood', 'drowned']
const usual = new Set(['id', 'x', 'y', 'z', 'yaw', 'hp', 'inside', 'roof', 'speed', 'kind', 'hit', 'dead', 'phase', 'climb', 'alert', 'tx', 'tz', 'attack', 'look', 'meal', 'drawn', 'shout', 'way'])
// As much text as is packed at a time.
const piece = 12_000
const cm = (v: number) => Math.round(v * 100) / 100
// Standing about, with nothing on its mind and nothing the matter with it.
const calm = (m: Zombie) => m.hp > 0 && !m.alert && !m.climb && !m.hit
function idle(m: Zombie) {
  if (!calm(m)) return false
  for (const k in m) if (!usual.has(k)) return false
  return true
}
const row = (m: Zombie): Row => [m.id, kinds.indexOf(m.kind), cm(m.x), cm(m.y), cm(m.z), cm(m.yaw), m.hp, cm(m.phase), m.inside, m.roof, ...(m.look === undefined ? [] : [m.look])]
const body = ([id, kind, x, y, z, yaw, hp, phase, inside, roof, look]: Row) =>
  ({ id, x, y, z, yaw, hp, inside, roof, speed: 0, kind: kinds[+kind], hit: 0, dead: 0, phase, climb: 0, alert: 0, tx: x, tz: z, attack: 0, ...(look === undefined ? {} : { look }) }) as Zombie

/** The state as text, small. `save` is whatever writes a whole save. */
export const thin = (s: State, save: () => string) => [...thinning(s, save)].join('')
/**
 * The same a little at a time, for a run that goes on meanwhile. Whoever is
 * standing about is written down first. What is kept is the moment that ends:
 * those who have stirred by then are taken as they are then. `good`: whether
 * it is still a moment worth keeping.
 */
export function* thinning(s: State, save: () => string, good = () => true): Generator<string> {
  const written = new Map<Zombie, string>()
  let n = 0
  for (const m of [...s.zombies]) {
    if (idle(m)) written.set(m, JSON.stringify(row(m)))
    if (++n % 32 === 0) yield ''
  }
  if (!good()) throw new Error('The moment has passed')
  const all = s.zombies,
    rows: string[] = [],
    rest: Zombie[] = []
  let head: string
  for (const m of all) {
    const text = calm(m) ? (written.get(m) ?? (idle(m) ? JSON.stringify(row(m)) : '')) : ''
    if (text) rows.push(text)
    else rest.push(m)
  }
  try {
    s.zombies = rest
    // A save never holds a line break of its own.
    head = save() + '\n['
  } finally {
    s.zombies = all
  }
  yield ''
  for (let i = 0; i < head.length; i += piece) yield head.slice(i, i + piece)
  for (let i = 0; i < rows.length; i += 200) yield (i ? ',' : '') + rows.slice(i, i + 200).join(',')
  yield ']'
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

/** `rest` is waited for between two pieces of the work. */
export async function pack(text: string | Iterable<string>, note: Note, rest: () => void | Promise<void> = () => {}) {
  const head = () => [note.at, cm(note.hours), note.left].join('|') + '|',
    pieces = typeof text === 'string' ? [text] : text
  if (typeof CompressionStream === 'undefined') {
    const out: string[] = []
    for (const piece of pieces) {
      await rest()
      out.push(piece)
    }
    return plain + '|' + head() + out.join('')
  }
  const { readable, writable } = new CompressionStream('gzip'),
    to = writable.getWriter(),
    from = readable.getReader(),
    letters = new TextEncoder(),
    zipped: Uint8Array<ArrayBuffer>[] = []
  const write = async () => {
    try {
      for (const piece of pieces) {
        await rest()
        if (piece) await to.write(letters.encode(piece))
      }
      await to.close()
    } catch (e) {
      await to.abort(e).catch(() => {})
      throw e
    }
  }
  const read = async () => {
    for (let r = await from.read(); !r.done; r = await from.read()) zipped.push(r.value)
  }
  await Promise.all([write(), read()])
  await rest()
  const bytes = new Uint8Array(zipped.reduce((n, a) => n + a.length, 0))
  let at = 0
  for (const a of zipped) {
    bytes.set(a, at)
    at += a.length
  }
  // Three bytes are four letters: a piece of any number of threes stands alone.
  const out: string[] = []
  for (let i = 0; i < bytes.length; i += 24_576) {
    await rest()
    out.push(btoa(String.fromCharCode(...bytes.subarray(i, i + 24_576))))
  }
  return packed + '|' + head() + out.join('')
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
