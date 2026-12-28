// This player's name, what the relay knows this browser by, and the invitation link.
import { store } from '../store'
import { isDevice, isName, newName, readCode, type Name } from './protocol'

const slot = 'atx-name'
const random = (below: number) => crypto.getRandomValues(new Uint32Array(1))[0] % below

/** The name this browser plays under; the first time, one drawn from the lists. */
export function myName(): Name {
  try {
    const name: unknown = JSON.parse(store.getItem(slot) ?? 'null')
    if (isName(name)) return name
  } catch {
    /* none yet */
  }
  return otherName()
}
export function otherName(): Name {
  const name = newName(random)
  try {
    store.setItem(slot, JSON.stringify(name))
  } catch {
    /* no storage: a name for this visit */
  }
  return name
}

const mark = 'atx-device'
/** A number this browser drew once: whoever has it comes back to the same things. For the relay only. */
export function myDevice(): string {
  const made = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))).slice(0, 22).replaceAll('+', '-').replaceAll('/', '_')
  try {
    const kept = store.getItem(mark)
    if (isDevice(kept)) return kept
    store.setItem(mark, made)
  } catch {
    /* no storage: one for this visit */
  }
  return made
}

/** The code in an invitation's address (…/#join=ABCD2345). */
export const invited = (hash: string) => readCode(/^#join=([^&]*)/.exec(hash)?.[1] ?? '')
/** The page itself, without what a tester may have added, and the code. */
export const invitation = (code: string, page: Pick<Location, 'origin' | 'pathname'>) =>
  page.origin + page.pathname.replace(/index\.html$/, '') + '#join=' + code
