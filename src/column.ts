import { free } from './free'

// A list of numbers that stands in for a plain array in the city's batches.
// A plain array that outgrows its room is copied into fresh memory each time,
// and a block's lists do that over a gigabyte's worth as the city is built.
// These grow in buffers handed on from one block to the next.
//
// Builders go on treating a batch's lists as arrays: push, length, splice and
// slice are here, list[i] and every other array method go through the
// prototype below. That last way is slow. Code that reads or rewrites whole
// lists should use `data`, which is only good up to `length` and until the
// next push.
type Data = Float64Array | Uint32Array
export type Column = number[] & { data: Data; release(): void }

/** The numbers behind a batch's list, a column or a plain array, to read or rewrite in bulk. */
export const raw = (list: number[]): { [i: number]: number } => (list as Partial<Column>).data ?? list

const spare: Data[] = []
function room(size: number, like?: Data) {
  const kind = like?.constructor
  let best = -1
  for (let i = 0; i < spare.length; i++)
    if (
      spare[i].constructor === kind &&
      spare[i].length >= size &&
      (best < 0 || spare[i].length < spare[best].length)
    )
      best = i
  if (best >= 0) return spare.splice(best, 1)[0]
  size = 2 ** Math.ceil(Math.log2(size))
  return like instanceof Uint32Array ? new Uint32Array(size) : new Float64Array(size)
}
/** Lets the browser have the spare buffers back, once a round of building is done. */
export function emptyRooms() {
  free(...spare)
  spare.length = 0
}

const index = (key: string | symbol) => (typeof key === 'string' && key >= '0' && key < ':' ? +key : -1)
const arrayLike = new Proxy(Array.prototype, {
  get(target, key, list: List) {
    const i = index(key)
    if (i < 0) return Reflect.get(target, key, list)
    return i < list.length ? list.data[i] : undefined
  },
  set(_, key, value, list: List) {
    const i = index(key)
    if (i < 0)
      return Reflect.defineProperty(list, key, {
        value,
        writable: true,
        configurable: true,
        enumerable: true,
      })
    if (i > list.length) throw RangeError('A column has no gaps')
    if (i === list.length) list.push(value)
    else list.data[i] = value
    return true
  },
  has: (target, key) => index(key) >= 0 || key in target,
})

class List {
  length = 0
  constructor(public data: Data) {}
  grow(size: number) {
    const old = this.data
    this.data = room(Math.max(size, old.length * 2), old)
    this.data.set(old.subarray(0, this.length) as never)
    if (old.length >= 1024) spare.push(old)
  }
  push(...values: number[]) {
    const n = this.length
    if (n + values.length > this.data.length) this.grow(n + values.length)
    const data = this.data
    for (let i = 0; i < values.length; i++) data[n + i] = values[i]
    return (this.length = n + values.length)
  }
  slice(from = 0, to = this.length) {
    const n = this.length
    return Array.from(
      this.data.subarray(
        from < 0 ? Math.max(0, n + from) : Math.min(from, n),
        to < 0 ? Math.max(0, n + to) : Math.min(to, n)
      )
    )
  }
  splice(from: number, count: number, ...values: number[]) {
    const n = this.length
    const start = from < 0 ? Math.max(0, n + from) : Math.min(from, n),
      gone = Math.max(0, Math.min(count, n - start))
    const cut = this.slice(start, start + gone),
      size = n - gone + values.length
    if (size > this.data.length) this.grow(size)
    if (values.length !== gone) this.data.copyWithin(start + values.length, start + gone, n)
    this.data.set(values, start)
    this.length = size
    return cut
  }
  toJSON() {
    return this.slice()
  }
  /** Hands the buffer on. The list starts over empty. */
  release() {
    if (this.data.length >= 1024) spare.push(this.data)
    this.data = this.data instanceof Uint32Array ? new Uint32Array(0) : new Float64Array(0)
    this.length = 0
  }
}
Object.defineProperty(List.prototype, Symbol.isConcatSpreadable, { value: true })
Object.setPrototypeOf(List.prototype, arrayLike)

/** An empty list of numbers, or of indices (whole numbers from 0 up). */
export const column = (indices = false) =>
  new List(indices ? new Uint32Array(96) : new Float64Array(96)) as unknown as Column
