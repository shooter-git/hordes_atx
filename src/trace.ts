// What this device was doing when it last stopped. A browser that closes a page
// for its memory tells nobody: no error, no event, only a fresh start. So the
// game writes down where it is as it goes, on this device only, and a start
// that finds an unfinished note knows the last run was cut short.
export type Note = {
  build: string
  stage: string
  // Seconds of play, or since the page opened while it was still loading.
  seconds: number
  // Megabytes of buffers and textures on the graphics card.
  graphics: number
  quality: string
  // Set when the page was left or put away in the usual way.
  clean?: boolean
  error?: string
  // The run was on the lightest settings, because one of this build was cut short.
  lean?: boolean
  // Whether it ran inside All the Spaces, whose own scene shares the page's memory.
  hosted?: boolean
  // How it went between friends, in figures (`figures` in src/ats/together.ts).
  line?: string
}

// What a run notes when the browser takes the graphics card away from it.
export const lostGraphics = 'graphics context lost'

export const traceSlot = 'atx-last-run'
export type Shelf = Pick<Storage, 'getItem' | 'setItem'>

/**
 * This browser's own storage, never a host's saved data: the note is about the
 * device. A frame may be refused it, which the callers here take in silence.
 */
export const device: Shelf = {
  getItem: (key) => localStorage.getItem(key),
  setItem: (key, value) => localStorage.setItem(key, value),
}

/**
 * The note kept where a sealed frame can: `send` puts it in the player's saved
 * data over the network. One send at a time with a gap between, and only the
 * newest note goes; what fails is dropped, since the next one replaces it.
 */
export function distantShelf(before: string | null, send: (value: string) => Promise<unknown>, gap = 1500) {
  let latest = before,
    sent = before,
    busy: Promise<void> | undefined,
    last = -Infinity
  async function pump(hurry: boolean) {
    while (latest !== null && latest !== sent) {
      const wait = last + gap - performance.now()
      if (wait > 0 && !hurry) await new Promise((resolve) => setTimeout(resolve, wait))
      if (latest === sent) return
      sent = latest
      last = performance.now()
      try {
        await send(sent)
      } catch {
        /* offline, or too many saves at once */
      }
    }
  }
  return {
    getItem: () => latest,
    setItem(_: string, value: string) {
      latest = value
      // A page being put away may not get another turn.
      if ((JSON.parse(value) as Note).clean) return void pump(true)
      busy ??= pump(false).finally(() => (busy = undefined))
    },
    /** The player is leaving: a clean end, sent now. */
    async leave() {
      try {
        if (latest) latest = JSON.stringify({ ...(JSON.parse(latest) as Note), clean: true })
      } catch {
        /* an old note */
      }
      await pump(true)
    },
  }
}

/** What went wrong, without addresses; inside a host only its kind, which names nothing. */
export function plainError(e: unknown, hosted: boolean) {
  const error = e as { name?: string; message?: string } | null | undefined
  if (hosted) return String(error?.name ?? 'Error').slice(0, 40)
  return String(error?.message ?? e).replace(/\b[a-z]+:\/\/\S+/gi, 'a file').slice(0, 120)
}

/** The note the last run left here, if there was one. */
export function lastRun(shelf: Shelf): Note | undefined {
  try {
    const note = JSON.parse(shelf.getItem(traceSlot) ?? 'null') as Note | null
    if (note && typeof note.stage === 'string') return note
  } catch {
    /* no storage, or an old note */
  }
}

/** Whether to start light: after a run was cut short, and from then on until a new build. */
export const startLean = (n: Note | undefined, build: string) =>
  !!n && (!n.clean || n.error === lostGraphics || (!!n.lean && n.build === build))

/** One plain line for the splash when a run starts light. */
export function explain(n: Note) {
  if (n.clean && n.error !== lostGraphics) return 'On the lightest settings, because an earlier run stopped early on this device.'
  const where = n.stage === 'play' ? `after ${n.seconds} s of play` : `while ${n.stage}`
  const facts = [n.build && `v${n.build}`, n.hosted && 'in All the Spaces', n.lean ? 'lightest' : n.quality, `${n.graphics} MB of graphics`, n.error].filter(Boolean).join(', ')
  return `The last run stopped ${where} (${facts}). ${n.line ? `With friends: ${n.line}. ` : ''}This one is on the lightest settings.`
}

export class Trace {
  private note: Note
  private began = performance.now()
  private kept = -Infinity
  constructor(
    private shelf: Shelf,
    build: string,
    lean: boolean,
    hosted = false,
    // Seconds between notes while nothing changes but the time.
    private every = hosted ? 10 : 1
  ) {
    this.note = { build, stage: 'opening', seconds: 0, graphics: 0, quality: '', lean, hosted }
  }
  /** Notes how it is going, if the last note is old enough. */
  beat(change: Partial<Note>) {
    Object.assign(this.note, change)
    if (performance.now() - this.kept > this.every * 1000 - 100) this.write()
  }
  write(change: Partial<Note> = {}) {
    if (change.stage && change.stage !== this.note.stage) this.began = performance.now()
    Object.assign(this.note, change)
    this.kept = performance.now()
    this.note.seconds = Math.round((performance.now() - this.began) / 1000)
    try {
      this.shelf.setItem(traceSlot, JSON.stringify(this.note))
    } catch {
      /* no storage */
    }
  }
}

/** Counts the bytes a context's buffers and textures hold on the graphics card. */
export function meter(gl: WebGL2RenderingContext) {
  const sizes = new WeakMap<object, number>(),
    bound = new Map<number, object | null>()
  let unit = 0,
    total = 0
  const set = (o: object | null | undefined, bytes: number) => {
    if (!o) return
    total += bytes - (sizes.get(o) ?? 0)
    sizes.set(o, bytes)
  }
  const after = (name: string, note: (...args: never[]) => void) => {
    const own = gl as unknown as Record<string, (...args: unknown[]) => unknown>
    const call = own[name]
    own[name] = (...args) => {
      const result = call.apply(gl, args)
      note(...(args as never[]))
      return result
    }
  }
  after('bindBuffer', (target: number, b: object | null) => bound.set(target, b))
  after('bufferData', (target: number, data: number | ArrayBufferView | null) =>
    set(bound.get(target), typeof data === 'number' ? data : (data?.byteLength ?? 0))
  )
  after('activeTexture', (u: number) => (unit = u))
  after('bindTexture', (target: number, t: object | null) => bound.set(unit * 65536 + target, t))
  const texel = (format: number) =>
    // Compressed 4x4 blocks: the 8-byte ones, then the rest; one-channel; half float.
    [0x83f0, 0x83f1, 0x8c4c, 0x8c4d, 0x8d64, 0x9274, 0x9275, 0x9276, 0x9277].includes(format)
      ? 0.5
      : (format >= 0x93b0 && format < 0x93e0) || (format >= 0x83f2 && format <= 0x83f3) || (format >= 0x8c4e && format <= 0x8c4f) || (format >= 0x8e8c && format <= 0x8e8f) || format === 0x8229 || format === 0x9278 || format === 0x9279
        ? 1
        : format === 0x881a
          ? 8
          : format === 0x8814
            ? 16
            : 4
  after('texStorage2D', (target: number, levels: number, format: number, w: number, h: number) =>
    set(bound.get(unit * 65536 + target), w * h * texel(format) * (levels > 1 ? 4 / 3 : 1) * (target === 0x8513 ? 6 : 1))
  )
  after('deleteBuffer', (b: object | null) => set(b, 0))
  after('deleteTexture', (t: object | null) => set(t, 0))
  return { megabytes: () => Math.round(total / 1e6) }
}
