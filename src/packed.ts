// A finished stretch of a batch, in as few bytes as hold it exactly. Plain
// lists cost eight bytes a number, about ninety a vertex; this costs twelve to
// twenty-five. For parts that are worked out once and drawn now and then.
type Lists = Record<'pos' | 'rgb' | 'uv' | 'idx', ArrayLike<number>>
export interface Packed {
  /** Meshes are drawn from 32-bit positions and pattern coordinates anyway. */
  pos: Float32Array
  /** Each vertex's colour, by its place in the table. */
  tone: Uint16Array | Uint32Array
  tones: Float64Array
  /** Left out where all are zero. */
  uv?: Float32Array
  idx: Uint16Array | Uint32Array
}

export function packed({ pos, rgb, uv, idx }: Lists): Packed {
  const count = pos.length / 3,
    places = new Map<number, Map<number, Map<number, number>>>(),
    table: number[] = [],
    tone = new Uint32Array(count)
  const within = <V>(map: Map<number, V>, key: number, make: () => V) => {
    let found = map.get(key)
    if (found === undefined) map.set(key, (found = make()))
    return found
  }
  for (let i = 0; i < count; i++) {
    const [r, g, b] = [rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]]
    const blues = within(within(places, r, () => new Map()), g, () => new Map<number, number>())
    tone[i] = within(blues, b, () => table.push(r, g, b) / 3 - 1)
  }
  let plain = true
  for (let i = 0; i < uv.length && plain; i++) plain = Object.is(uv[i], 0)
  return {
    pos: Float32Array.from(pos),
    tone: table.length <= 65536 * 3 ? Uint16Array.from(tone) : tone,
    tones: Float64Array.from(table),
    uv: plain ? undefined : Float32Array.from(uv),
    idx: count <= 65536 ? Uint16Array.from(idx) : Uint32Array.from(idx),
  }
}

/** The stretches in order as one batch's lists, each one's indices after the last one's vertices. */
export function unpacked(parts: Packed[]): Lists {
  const sum = (size: (p: Packed) => number) => parts.reduce((n, p) => n + size(p), 0)
  const count = sum((p) => p.tone.length)
  const pos = new Float32Array(count * 3),
    rgb = new Float64Array(count * 3),
    uv = new Float32Array(count * 2),
    idx = new Uint32Array(sum((p) => p.idx.length))
  let at = 0,
    used = 0
  for (const p of parts) {
    pos.set(p.pos, at * 3)
    if (p.uv) uv.set(p.uv, at * 2)
    for (let i = 0; i < p.tone.length; i++)
      for (let k = 0; k < 3; k++) rgb[(at + i) * 3 + k] = p.tones[p.tone[i] * 3 + k]
    for (let i = 0; i < p.idx.length; i++) idx[used + i] = p.idx[i] + at
    at += p.tone.length
    used += p.idx.length
  }
  return { pos, rgb, uv, idx }
}
