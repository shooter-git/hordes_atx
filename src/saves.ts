// Runs put away: three of a player's own and three with friends, kept apart,
// so an evening together never lands on top of a run alone. A run goes back
// into the place it came from; a new one takes an empty place, and with none
// empty the player says which is to go.
//
// Each is packed (src/checkpoint.ts) to about a tenth of what it was: a browser
// has room for two or three whole ones. What the lists show stands in front.
import { fatten, pack, thin, unpack } from './checkpoint'
import type { State } from './sim'
import { auto, store } from './store'

export type Where = 'solo' | 'crew'
/** at: when, 0 where it was never noted. left: infected. who: friends in it. tick, where: of a checkpoint, which is in neither list. */
export type Note = { run: string; at: number; hours: number; left: number; kills: number; who: string[]; tick?: number; where?: Where }
export type Entry = Note & { key: string; where: Where }

const form = 'atx2'
/** The one place there was before these. */
export const former = 'atx-save-1'
export const places: Record<Where, string[]> = {
  solo: ['atx-solo-1', 'atx-solo-2', 'atx-solo-3'],
  crew: ['atx-crew-1', 'atx-crew-2', 'atx-crew-3'],
}

function read(key: string) {
  try {
    return store.getItem(key) ?? ''
  } catch {
    return ''
  }
}
// The note stands between the first two bars, and has none of its own.
function noteOf(text: string): Note | undefined {
  if (!text.startsWith(form + '|')) return
  try {
    const n = JSON.parse(decodeURIComponent(text.slice(form.length + 1, text.indexOf('|', form.length + 1)))) as Partial<Note>
    const num = (v: unknown) => (typeof v === 'number' && isFinite(v) ? v : 0)
    return {
      run: String(n.run ?? ''),
      at: num(n.at),
      hours: num(n.hours),
      left: num(n.left),
      kills: num(n.kills),
      who: Array.isArray(n.who) ? n.who.map(String).slice(0, 3) : [],
      ...(n.tick === undefined ? {} : { tick: num(n.tick), where: n.where === 'crew' ? 'crew' : 'solo' }),
    }
  } catch {
    return
  }
}
/** What the run kept of itself (src/keeper.ts), as it is written. */
export function entryOf(text: string): Entry | undefined {
  const note = noteOf(text)
  return note && { where: 'solo', ...note, key: auto }
}
/** The one that lies in the browser. It is on neither list and takes none of the places. */
export const checkpoint = () => entryOf(read(auto))

/** What is kept, the latest first. */
export const list = (where: Where): Entry[] =>
  places[where]
    .flatMap((key) => {
      const note = noteOf(read(key))
      return note ? [{ ...note, key, where }] : []
    })
    .sort((a, b) => b.at - a.at)
/** The same, with the save from before the lists if it is still where it was. */
export const kept = (where: Where): Entry[] =>
  where === 'solo' && waiting()
    ? [...list(where), { run: '', at: 0, hours: 0, left: 0, kills: 0, who: [], key: former, where }]
    : list(where)
/** Where this run goes: its own place, or an empty one. None: they are full. */
export function placeFor(where: Where, run: string) {
  return list(where).find((e) => e.run === run)?.key ?? places[where].find((key) => !read(key))
}
export const newRun = () => Math.random().toString(36).slice(2, 10)

/**
 * The list a run belongs on, and its place there. With a friend in it, or one
 * who may come back, it is a run with friends, and stays one. A run that began
 * alone and was opened to friends goes by a new name from then on: what was
 * kept of it alone is left as it was.
 */
export function home(s: State, shared: boolean) {
  const on = (where: Where) => list(where).some((e) => e.run === s.saved)
  const where: Where = shared || s.guests?.length || on('crew') ? 'crew' : 'solo'
  if (!s.saved || (where === 'crew' && on('solo'))) s.saved = newRun()
  return { where, run: s.saved, key: placeFor(where, s.saved) }
}

/** Puts a run away. `save` writes the whole of it, as Simulation.save does. */
export async function put(key: string, s: State, save: () => string, note: Note) {
  const text = thin(s, save)
  store.setItem(key, await sealed(text, note))
}
/** `rest`: see pack. The note is read last, and may be filled in as the text is. */
export async function sealed(text: string | Iterable<string>, note: Note, rest?: () => Promise<void>) {
  const packed = await pack(text, note, rest)
  return form + '|' + encodeURIComponent(JSON.stringify(note)) + '|' + packed
}
/** The run kept there, for Simulation.load. */
export const take = async (key: string) => (key === former ? read(key) : open(read(key)))
/** The same from the text of it. */
export async function open(text: string) {
  if (!noteOf(text)) throw new Error('Nothing kept there')
  return unpack(text.slice(text.indexOf('|', form.length + 1) + 1))
}
export const drop = (key: string) => store.setItem(key, '')

/**
 * The save from before there were lists goes on the one it belongs to. It is
 * let go of only once its copy has been read back and found to be the same run;
 * without room for both, or with anything amiss, it stays where it is.
 * `named`: friends are kept under names that can be shown. Gives its new place.
 */
export async function adopt(named = true) {
  const text = read(former)
  if (!text) return
  let copy: string | undefined
  try {
    const whole = JSON.parse(text) as { state: State },
      s = whole.state,
      ids = Object.keys(s.players),
      where: Where = s.guests?.length || s.saver || ids.length > 1 ? 'crew' : 'solo',
      key = placeFor(where, '')
    if (!key) return
    const note = {
      run: (s.saved ??= newRun()),
      at: 0,
      hours: s.hours,
      left: s.remaining,
      kills: s.players[s.saver ?? ids[0]]?.kills ?? 0,
      who: named ? (s.guests ?? []).map((g) => g.name ?? g.who).slice(0, 3) : [],
    }
    const thinned = thin(s, () => JSON.stringify(whole))
    const packed = await sealed(thinned, note)
    copy = key
    store.setItem(key, packed)
    if (!same(await take(key), fatten(thinned), s)) return
    copy = undefined
    store.setItem(former, '')
    return key
  } catch {
    /* it stays where it is, and can still be played from there */
  } finally {
    // A copy that is not the run is no use to anyone.
    if (copy) tidy(copy)
  }
}
function tidy(key: string) {
  try {
    if (read(key)) drop(key)
  } catch {
    /* no storage */
  }
}
function same(kept: string, meant: string, s: State) {
  if (kept !== meant) return false
  const is = (JSON.parse(kept) as { state: State }).state
  return is.zombies.length === s.zombies.length && JSON.stringify(is.players) === JSON.stringify(s.players) && is.tick === s.tick
}
/** Still waiting in the one old place. */
export const waiting = () => !!read(former)
