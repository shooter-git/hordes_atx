// Speech, made small enough for the relay to pass on: 16,000 samples a second
// of 4 bits each, in pieces of 60 thousandths of a second. The game makes and
// reads it itself, because no two browsers agree on a format they all have.
//
// What is sent is how far each sample is from what the two before it lead one
// to expect, in steps that grow and shrink with the voice. A piece says where
// it starts from, so one can go missing without spoiling the next.

export const rate = 16_000
/** Samples in a piece. */
export const samples = 960
const head = 6
export const bytes = head + samples / 2

// What the next sample is taken to be, from the last two: each piece uses the
// one that fits it best. Hisses are flat, vowels are smooth.
const guesses = [
  [1, 0],
  [1.45, -0.55],
  [1.75, -0.82],
  [0.45, 0.1],
] as const
const steps = Array.from({ length: 89 }, (_, i) => Math.round(7 * 1.1 ** i))
const change = [-1, -1, -1, -1, 2, 4, 6, 8]
const within = (v: number, low: number, high: number) => (v < low ? low : v > high ? high : v)
const word = (v: number) => within(Math.round(v), -32768, 32767)

/** The next sample, from the four bits sent for it. The writer runs it too, so both go the same way. */
class Course {
  a = 0
  b = 0
  size = 0
  next(four: number, guess: readonly [number, number]) {
    const step = steps[this.size],
      by = ((four & 7) + 0.5) * step * 0.25
    const v = word(this.a * guess[0] + this.b * guess[1] + (four & 8 ? -by : by))
    this.b = this.a
    this.a = v
    this.size = within(this.size + change[four & 7], 0, steps.length - 1)
    return v
  }
  copy() {
    return Object.assign(new Course(), this)
  }
}

export class Packer {
  private course = new Course()
  /** `piece`: `samples` of them, from -1 to 1. */
  pack(piece: Float32Array): Uint8Array {
    let best: { off: number; course: Course; out: Uint8Array } | undefined
    guesses.forEach((guess, which) => {
      const course = this.course.copy(),
        out = new Uint8Array(bytes),
        view = new DataView(out.buffer)
      view.setInt16(0, course.a, true)
      view.setInt16(2, course.b, true)
      out[4] = course.size
      out[5] = which
      let off = 0
      for (let i = 0; i < samples; i++) {
        const want = within(piece[i], -1, 1) * 32767,
          far = want - (course.a * guess[0] + course.b * guess[1]),
          four = Math.min(7, Math.floor((Math.abs(far) * 4) / steps[course.size])) | (far < 0 ? 8 : 0)
        out[head + (i >> 1)] |= four << ((i & 1) * 4)
        off += (course.next(four, guess) - want) ** 2
      }
      if (!best || off < best.off) best = { off, course, out }
    })
    this.course = best!.course
    return best!.out
  }
}
/** A piece as samples from -1 to 1; none if it isn't one. */
export function unpack(piece: Uint8Array): Float32Array | undefined {
  if (piece.length !== bytes || piece[4] >= steps.length || piece[5] >= guesses.length) return
  const view = new DataView(piece.buffer, piece.byteOffset),
    course = Object.assign(new Course(), { a: view.getInt16(0, true), b: view.getInt16(2, true), size: piece[4] }),
    guess = guesses[piece[5]],
    out = new Float32Array(samples)
  for (let i = 0; i < samples; i++) out[i] = course.next((piece[head + (i >> 1)] >> ((i & 1) * 4)) & 15, guess) / 32768
  return out
}

// Sixteen crossings of a windowed sinc, looked up at so many places between
// two samples.
const reach = 8
const places = 128
/** From one number of samples a second to another, a stretch at a time and without a seam. */
export class Resampler {
  private readonly step: number
  private readonly half: number
  private readonly table: Float32Array[] = []
  private kept: Float32Array
  private at: number
  constructor(from: number, to: number) {
    this.step = from / to
    // Nothing above what both can hold, or it would come back as a whistle.
    const cut = 0.92 * Math.min(1, to / from)
    this.half = Math.ceil(reach / cut)
    for (let p = 0; p <= places; p++) {
      const taps = new Float32Array(this.half * 2)
      let sum = 0
      for (let i = 0; i < taps.length; i++) {
        const x = i - this.half + 1 - p / places,
          w = Math.abs(x) < this.half ? 0.5 + 0.5 * Math.cos((Math.PI * x) / this.half) : 0
        sum += taps[i] = w * cut * (x ? Math.sin(Math.PI * cut * x) / (Math.PI * cut * x) : 1)
      }
      this.table.push(taps.map((v) => v / sum))
    }
    this.kept = new Float32Array(this.half * 2)
    this.at = this.half
  }
  push(more: Float32Array): Float32Array {
    const all = new Float32Array(this.kept.length + more.length)
    all.set(this.kept)
    all.set(more, this.kept.length)
    const out = new Float32Array(Math.max(0, Math.ceil((all.length - this.half - this.at) / this.step)))
    let n = 0
    while (n < out.length && Math.floor(this.at) + this.half < all.length) {
      const i = Math.floor(this.at),
        taps = this.table[Math.round((this.at - i) * places)]
      let v = 0
      for (let k = 0, from = i - this.half + 1; k < taps.length; k++) v += all[from + k] * taps[k]
      out[n++] = v
      this.at += this.step
    }
    const gone = Math.max(0, Math.floor(this.at) - this.half)
    this.kept = all.slice(gone)
    this.at -= gone
    return n === out.length ? out : out.slice(0, n)
  }
}
