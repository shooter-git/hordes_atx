// What the game keeps in localStorage, kept in the person's own saved data
// instead: the app's frame has no storage of its own. Everything is read once
// before the game asks for it, and written a moment after it changes.
import { best } from '../epitaph'
import { former, places } from '../saves'
import { auto } from '../store'

const prefs = 'atx-prefs'
// Runs put away, and what a run keeps of itself. All but the one from before
// the lists come packed already.
const runs = [former, auto, ...places.solo, ...places.crew]
// Small things under names of their own. Whatever is not here is written, and
// never read back.
const small = [best]
// A saved run is about 1.6 MB of JSON: it is stored gzipped, in parts below
// the app's 256 KB a value (about 500 KB in all, of 2 MB a person).
const part = 200_000
// Saves are limited to about two a second; a slider drag writes far more.
const settle = 1000

type Json = string | number | boolean | null | Json[] | { [key: string]: Json }
type Saved = {
  get<T extends Json>(key: string): Promise<T | null>
  update<T extends Json>(key: string, change: (was: T | null) => T): Promise<unknown>
}

/** `handheld`: a phone. `failed` hears of what could not be written. */
export function shelf(saved: Saved, handheld: boolean, failed: (e: Error) => void) {
  // A phone keeps settings of its own: saved data follows the person, and High
  // picked on a computer would come along and end the run for want of memory.
  const ownPrefs = handheld ? prefs + '-phone' : prefs
  const cache = new Map<string, string>()
  let fresh = true
  const pending = new Map<string, ReturnType<typeof setTimeout>>()
  // How many parts of each run lie there.
  const held = new Map<string, number>()
  // Those on their way, which a page that goes has to wait for as well.
  const going = new Set<Promise<void>>()
  const write = (key: string) => {
    const way = send(key).finally(() => going.delete(way))
    going.add(way)
    return way
  }
  const send = async (key: string) => {
    pending.delete(key)
    const value = cache.get(key)
    if (value === undefined) return
    try {
      await put(key, value)
    } catch (e) {
      // What a run keeps of itself goes first where there is no room, and says nothing of its own.
      if (key === auto) return
      try {
        if ((e as { code?: string }).code !== 'too-big' || !cache.get(auto)) throw e
        cache.set(auto, '')
        await put(auto, '')
        await put(key, value)
      } catch (e) {
        failed(e as Error)
      }
    }
  }
  const put = async (key: string, value: string) => {
    if (!runs.includes(key)) return void (await saved.update(key === prefs ? ownPrefs : key, () => value))
    const packed = key === auto ? value : value && (await pack(value)),
      count = Math.ceil(packed.length / part),
      was = held.get(key) ?? 0
    held.set(key, Math.max(count, was))
    // Written half over it is neither the old one nor the new.
    if (key === auto && was) await saved.update(key, () => ({ parts: 0 }))
    for (let i = 0; i < count; i++) {
      const text = packed.slice(i * part, (i + 1) * part)
      await saved.update(key + '.' + i, () => text)
    }
    await saved.update(key, () => ({ parts: count }))
    // Only what is written over makes room.
    for (let i = count; i < was; i++) await saved.update(key + '.' + i, () => '')
    held.set(key, count)
  }
  return {
    /** Whether there were no settings of this device's yet. */
    get fresh() {
      return fresh
    },
    /** Fetches all of it. */
    async read() {
      const own = await saved.get(ownPrefs)
      fresh = typeof own !== 'string'
      // A phone's first visit takes the rest of its settings from the person's others.
      const value = fresh && handheld ? await saved.get(prefs) : own
      if (typeof value === 'string') cache.set(prefs, value)
      for (const key of small) {
        const value = await saved.get(key)
        if (typeof value === 'string') cache.set(key, value)
      }
      // One that can't be read takes none of the others with it.
      await Promise.allSettled(
        runs.map(async (key) => {
          const head = await saved.get<{ parts: number }>(key)
          if (!head?.parts) return
          held.set(key, head.parts)
          const parts = await Promise.all(Array.from({ length: head.parts }, (_, i) => saved.get<string>(key + '.' + i)))
          if (parts.every((p) => typeof p === 'string')) cache.set(key, key === auto ? parts.join('') : await unpack(parts.join('')))
        })
      )
    },
    getItem: (key: string) => cache.get(key) ?? null,
    setItem(key: string, value: string) {
      cache.set(key, value)
      clearTimeout(pending.get(key))
      pending.set(key, setTimeout(() => void write(key), runs.includes(key) ? 0 : settle))
    },
    /** Writes what is still waiting, as the page goes. */
    leave: () =>
      Promise.all([
        ...going,
        ...[...pending.keys()].map((key) => {
          clearTimeout(pending.get(key))
          return write(key)
        }),
      ]),
  }
}

async function pack(text: string) {
  const zipped = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))
  const bytes = new Uint8Array(await new Response(zipped).arrayBuffer())
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(binary)
}

async function unpack(base64: string) {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
}
