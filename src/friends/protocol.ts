// What the game and the relay (relay/server.ts) agree on for playing with
// friends from the public page. Players never type anything another player
// reads: a room has a code, a player has a name picked from the two lists
// here, and the only messages are the game's own (src/ats/together.ts). Those
// who turn voice chat on can also hear one another (src/friends/voice.ts).
export type Json = string | number | boolean | null | Json[] | { [key: string]: Json }

/** Bumped when either side would misread the other. */
export const protocol = 1

/** Players in one room, the one who opened it included. */
export const seats = 4

// No letter or digit that reads as another: no 0/O, 1/I/L.
const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export const codeLength = 8
const codePattern = new RegExp(`^[${alphabet}]{${codeLength}}$`)

/** A room code as typed or linked, tidied; undefined if it can't be one. */
export function readCode(text: string): string | undefined {
  const code = text.toUpperCase().replace(/[\s-]/g, '')
  return codePattern.test(code) ? code : undefined
}
/** The code in two halves, easier to read out. */
export const showCode = (code: string) => code.slice(0, codeLength / 2) + '-' + code.slice(codeLength / 2)
/** `random` gives a whole number below its argument, from a secure source. */
export const newCode = (random: (below: number) => number) =>
  Array.from({ length: codeLength }, () => alphabet[random(alphabet.length)]).join('')

const first = [
  'Red', 'Blue', 'Green', 'Gold', 'Silver', 'Copper', 'Violet', 'Amber', 'Quiet', 'Lucky', 'Dusty', 'Swift',
  'Sunny', 'Brave', 'Lone', 'Midnight', 'Neon', 'Electric', 'Cosmic', 'Humble',
]
const second = [
  'Grackle', 'Armadillo', 'Longhorn', 'Mustang', 'Coyote', 'Roadrunner', 'Bobcat', 'Heron', 'Falcon', 'Jackrabbit',
  'Raccoon', 'Otter', 'Turtle', 'Catfish', 'Cicada', 'Firefly', 'Mockingbird', 'Pecan', 'Cactus', 'Bluebonnet',
]
/** A name, as its places in the two lists: it can say nothing else. */
export type Name = [number, number]
export const isName = (a: unknown): a is Name =>
  Array.isArray(a) && a.length === 2 && within(a[0], first.length) && within(a[1], second.length)
export const sayName = (a: Name) => first[a[0]] + ' ' + second[a[1]]
export const newName = (random: (below: number) => number): Name => [random(first.length), random(second.length)]

const within = (v: unknown, end: number) => Number.isInteger(v) && (v as number) >= 0 && (v as number) < end
const isObject = (v: unknown): v is { [key: string]: unknown } => !!v && typeof v === 'object' && !Array.isArray(v)

// Made once by each browser and told to the relay alone, which gives the others
// a mark made from it: the same browser has the same mark another day, and
// nobody can take a friend's from what they are shown.
const devicePattern = /^[\w-]{22}$/
export const isDevice = (v: unknown): v is string => typeof v === 'string' && devicePattern.test(v)

/** A piece of speech (src/friends/speech.ts), always the same length. */
const speechPattern = /^[A-Za-z0-9+/]{648}$/
export const isSpeech = (v: unknown): v is string => typeof v === 'string' && speechPattern.test(v)

/** The most one message may weigh (characters of JSON), by what it carries. */
export const sizes = { in: 8_000, join: 100, leave: 100, snap: 16_000, run: 400, broken: 48_000 } as const
export const largest = 50_000

// The page builds parts of its display from names in the run, so nothing that
// could be markup or an escape goes through, in either direction.
const unsafe = /[<>\\&]|__proto__/
/** Whether a message's raw text holds only what the game itself writes. */
export const plain = (text: string) => !unsafe.test(text)

const roles = new Set<unknown>(['runner', 'marksman', 'clearer', 'medic', 'mechanic', 'demolitionist'])
const snapKeys = new Set(['a', 'hd', 'c', 'p', 'z', 'zx', 'v', 'k', 'q', 'f', 'l', 's', 'g', 'h', 'e'])
/**
 * What this relay lets through that the first one threw away. It says so to
 * whoever comes in, and a page sends none of it unasked: so either may be
 * updated before the other. `k`: with a friend's commands, the newest snapshot
 * they have, by which the run's owner sends no more than their line carries.
 */
export const takes = ['k'] as const
const shapes: { [kind: string]: (b: unknown) => boolean } = {
  // A few ticks of commands: numbers only.
  in: (b) =>
    isObject(b) &&
    Object.keys(b).every((k) => k === 's' || k === 'c' || k === 'k') &&
    (b.k === undefined || (Number.isInteger(b.k) && (b.k as number) >= 0)) &&
    Number.isInteger(b.s) &&
    Array.isArray(b.c) &&
    b.c.length <= 120 &&
    b.c.every((c) => Array.isArray(c) && c.length <= 8 && c.every((v) => v === null || typeof v === 'number')),
  join: (b) =>
    isObject(b) &&
    roles.has(b.role) &&
    Object.keys(b).every((k) => k === 'role' || k === 'back') &&
    (b.back === undefined || typeof b.back === 'boolean'),
  leave: (b) => b === null,
  snap: (b) => isObject(b) && Object.keys(b).every((k) => snapKeys.has(k)) && Array.isArray(b.p) && b.p.length <= seats,
}
const word = /^[\w-]{1,24}$/
/** Whether this is a message the game sends. */
export const isMessage = (kind: unknown, body: unknown): kind is 'in' | 'join' | 'leave' | 'snap' =>
  typeof kind === 'string' && Object.hasOwn(shapes, kind) && shapes[kind](body)

export type RunValue = { id: string; owner: string; setup: { start: string; horde: string }; ended?: boolean }
export const isRun = (v: unknown): v is RunValue =>
  isObject(v) &&
  Object.keys(v).every((k) => k === 'id' || k === 'owner' || k === 'setup' || k === 'ended') &&
  [v.id, v.owner].every((a) => typeof a === 'string' && word.test(a)) &&
  isObject(v.setup) &&
  Object.keys(v.setup).length === 2 &&
  [v.setup.start, v.setup.horde].every((a) => typeof a === 'string' && word.test(a)) &&
  (v.ended === undefined || typeof v.ended === 'boolean')
/** The street fixtures broken so far, by id. */
export const isBroken = (v: unknown): v is string[] =>
  Array.isArray(v) && v.length <= 2000 && v.every((a) => typeof a === 'string' && a.length <= 40)

/**
 * `who`: the mark of their browser. `voice`: voice chat is on, so they hear and
 * can be heard. A relay from before voice chat says neither.
 */
export type Friend = { id: string; name: Name; away: boolean; present: boolean; who?: string; voice?: boolean }
export type Room = { code: string; host: string; locked: boolean; friends: Friend[] }

/** Why the relay turned someone away or closed their place. */
export type Refusal =
  | 'code' | 'full' | 'locked' | 'older' | 'newer' | 'tries' | 'busy' | 'removed' | 'gone' | 'elsewhere' | 'protocol'

export type ToRelay =
  | { t: 'open'; v: number; build: string; name: Name; device?: string }
  | { t: 'join'; v: number; build: string; name: Name; device?: string; code: string }
  // Back after a drop; `fresh` when the page was loaded again and holds no run.
  | { t: 'back'; v: number; build: string; token: string; fresh: boolean }
  | { t: 'set'; k: 'run' | 'broken'; b: Json }
  | { t: 'm'; k: string; b: Json; to: string }
  | { t: 'away'; on: boolean }
  | { t: 'voice'; on: boolean }
  | { t: 'say'; b: string }
  | { t: 'lock'; on: boolean }
  | { t: 'remove'; id: string }
  | { t: 'bye' }
  | { t: 'p' }
export type FromRelay =
  // `takes`: as above. A relay from before that says nothing of it.
  | { t: 'in'; you: string; token: string; room: Room; values: [string, Json][]; takes?: readonly string[] }
  | { t: 'room'; room: Room }
  | { t: 'set'; k: string; b: Json; by: string }
  | { t: 'm'; k: string; b: Json; from: string }
  | { t: 'say'; b: string; from: string }
  | { t: 'no'; why: Refusal }
  | { t: 'p' }

/** The number a build shows after its last dot (0.2.97 is 97), to say whose is older. */
export const buildNumber = (build: string) => Number(/^\d+\.\d+\.(\d+)/.exec(build)?.[1] ?? NaN)
