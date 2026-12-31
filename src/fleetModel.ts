import * as T from 'three'
import { free } from './free'
import { heatGlsl, heatUniforms } from './heatShade'
import { hash } from './mesh'
import type { Dent } from './dents'
import { SoftBody } from './softBody'
import { electric, hulls } from './sim'
import { bending, bodyFinish, caged, finish, firstHub, mostHubs, newWear, paneFinish, shadowFinish, type Wear } from './fleetShade'
import { digitCell, drawLettering, sweep } from './fleetSheet'
import { heats } from './thermal'

// The vehicles modelled by pipeline/fleet (docs/fleet.md). They load in the
// background; until a file has arrived, or where there is no page at all,
// src/fleet.ts builds its simpler body in code.

type Decoder = { decodeGltfBuffer(target: Uint8Array, count: number, size: number, source: Uint8Array, mode: string): void }
type PartHead = {
  name: string
  mirror: boolean
  kind: 'body' | 'glass' | 'wheel' | 'moving'
  at?: [number, number, number][]
  // Lean of a moving part's own plane, turned about the x axis.
  tilt?: number
  first: number
  count: number
  levels: [offset: number, bytes: number, indices: number][]
}
type Digits = { at: [number, number, number]; tilt: number; size: number }
type Head = { digits?: Digits[]; name: string; count: number; lo: number[]; unit: number; wheels?: [number, number, number][]; vertices: [number, number]; parts: PartHead[] }
export type FleetPart = PartHead & { position: Float32Array; normal: Int16Array; surf: Uint8Array; sheet: Uint8Array; index: Uint32Array[] }
export type FleetFile = { digits: Digits[]; name: string; wheels: [number, number, number][]; parts: FleetPart[] }

/** Unpacks a file, which is empty afterwards. */
export function decodeFleet(file: ArrayBuffer, decoder: Decoder): FleetFile {
  const bytes = new Uint8Array(file)
  if (String.fromCharCode(...bytes.subarray(0, 4)) !== 'FLT1') throw new Error('Not a vehicle file')
  const start = new DataView(file).getUint32(4, true)
  const head = JSON.parse(new TextDecoder().decode(bytes.subarray(8, start))) as Head
  const packed = new Uint8Array(head.count * 16)
  decoder.decodeGltfBuffer(packed, head.count, 16, bytes.subarray(start + head.vertices[0], start + head.vertices[0] + head.vertices[1]), 'ATTRIBUTES')
  const u16 = new Uint16Array(packed.buffer), i16 = new Int16Array(packed.buffer)
  const parts = head.parts.map((p) => {
    const position = new Float32Array(p.count * 3), normal = new Int16Array(p.count * 3)
    const surf = new Uint8Array(p.count * 4), sheet = new Uint8Array(p.count * 2)
    for (let i = 0; i < p.count; i++) {
      const j = p.first + i
      for (let k = 0; k < 3; k++) position[i * 3 + k] = head.lo[k] + u16[j * 8 + k] * head.unit
      // The two halves of a mirrored part must meet exactly.
      if (p.mirror && Math.abs(position[i * 3]) < 2 * head.unit) position[i * 3] = 0
      let x = i16[j * 8 + 4] / 2047, y = i16[j * 8 + 5] / 2047
      const z = 1 - Math.abs(x) - Math.abs(y), t = Math.max(-z, 0)
      x += x >= 0 ? -t : t
      y += y >= 0 ? -t : t
      const l = 32767 / Math.hypot(x, y, z)
      normal.set([x * l, y * l, z * l], i * 3)
      surf.set([packed[j * 16 + 6], packed[j * 16 + 7], packed[j * 16 + 12], 0], i * 4)
      sheet.set([packed[j * 16 + 14], packed[j * 16 + 15]], i * 2)
    }
    const index = p.levels.map(([offset, size, n]) => {
      const out = new Uint32Array(n)
      if (n) decoder.decodeGltfBuffer(new Uint8Array(out.buffer), n, 4, bytes.subarray(start + offset, start + offset + size), 'TRIANGLES')
      return out
    })
    return { ...p, position, normal, surf, sheet, index }
  })
  free(packed, bytes)
  return { name: head.name, digits: head.digits ?? [], wheels: head.wheels ?? [], parts }
}

/** Whether vertices stay in memory once the graphics card has them. */
export const fleetArrays = { keep: true }
function release(this: T.BufferAttribute) {
  if (fleetArrays.keep) return
  free(this.array)
  this.array = null as unknown as T.TypedArray
}

/** One window: its box in the vehicle's own space, x right and z back. */
export type Pane = { face: 'front' | 'back' | 'side'; lo: [number, number, number]; hi: [number, number, number] }
// Glass that touches is one pane. Each corner of a window is marked with its
// number, from 1, in the spare byte beside its finish; lamps and roofs keep 0.
export function findPanes(position: ArrayLike<number>, normal: ArrayLike<number>, surf: Uint8Array, index: ArrayLike<number>, lowest: number, least: number) {
  const up = new Map<number, number>(), here = new Map<string, number>()
  const root = (i: number) => {
    while (up.get(i) !== i) i = up.get(i)!
    return i
  }
  const corner = (i: number) => {
    if (up.has(i)) return root(i)
    const key = [0, 1, 2].map((k) => Math.round(position[i * 3 + k] * 1000)).join()
    const twin = here.get(key) ?? i
    here.set(key, twin)
    up.set(i, i)
    if (twin !== i) up.set(i, root(twin))
    return root(i)
  }
  for (let i = 0; i < index.length; i += 3) {
    const a = corner(index[i])
    up.set(corner(index[i + 1]), a)
    up.set(corner(index[i + 2]), root(a))
  }
  const made = new Map<number, Pane & { across: number; n: number }>()
  for (const i of up.keys()) {
    const r = root(i)
    let p = made.get(r)
    if (!p) made.set(r, (p = { face: 'side', lo: [9, 9, 9], hi: [-9, -9, -9], across: 0, n: 0 }))
    for (let k = 0; k < 3; k++) {
      p.lo[k] = Math.min(p.lo[k], position[i * 3 + k])
      p.hi[k] = Math.max(p.hi[k], position[i * 3 + k])
    }
    p.across += Math.abs(normal[i * 3]) / 32767
    p.n++
  }
  const kept = [...made].filter(([, p]) => p.hi[1] > lowest && p.hi[1] - p.lo[1] > least && Math.max(p.hi[0] - p.lo[0], p.hi[2] - p.lo[2]) > 0.25).slice(0, 16)
  const number = new Map<number, number>()
  kept.forEach(([r, p], k) => {
    number.set(r, k + 1)
    if (p.across < 0.6 * p.n) p.face = p.lo[2] + p.hi[2] < 0 ? 'front' : 'back'
  })
  for (const i of up.keys()) surf[i * 4 + 3] = number.get(root(i)) ?? 0
  return kept.map(([, { face, lo, hi }]): Pane => ({ face, lo, hi }))
}

// The bodies are modelled as a skin. Round each window runs the trim that
// gives its pillars, sills and header their depth, or with the glass out they
// would be sheets of metal, seen edge-on as wires.
const deep = 0.05
export function reveals(p: FleetPart): FleetPart {
  const mark = p.surf.slice(), { position, normal } = p
  // A lone screen on a cart or a boat has no pillars.
  if (!findPanes(position, normal, mark, p.index.flatMap((i) => [...i]), 1.2, 0.2).some((w) => w.face === 'side')) mark.fill(0)
  const at: number[] = [], facing: number[] = [], surf: number[] = [], made = new Map<number, number>()
  const key = (i: number) => [0, 1, 2].map((k) => Math.round(position[i * 3 + k] * 1000)).join()
  const a = new T.Vector3(), b = new T.Vector3(), n = new T.Vector3()
  const rim = (i: number) => {
    let v = made.get(i)
    if (v === undefined) {
      made.set(i, (v = at.length / 3))
      for (const back of [0, deep]) {
        for (let k = 0; k < 3; k++) at.push(position[i * 3 + k] - (normal[i * 3 + k] / 32767) * back)
        facing.push(0, 0, 0)
        surf.push(finish('trim'), back ? 120 : 190, 255, 0)
      }
    }
    return v
  }
  const index = p.index.map((list, level) => {
    const out: number[] = [], edges = new Map<string, [number, number] | undefined>()
    // Far off the panes are opaque and nobody sees behind them.
    if (level > 1) return new Uint32Array(0)
    for (let i = 0; i < list.length; i += 3)
      for (let k = 0; k < 3; k++) {
        const from = list[i + k], to = list[i + ((k + 1) % 3)]
        if (!mark[from * 4 + 3] || !mark[to * 4 + 3]) continue
        const name = [key(from), key(to)].sort().join(' ')
        edges.set(name, edges.has(name) ? undefined : [from, to])
      }
    for (const e of edges.values()) {
      if (!e) continue
      const [from, to] = e
      // Not where the two halves of a mirrored pane meet.
      if (p.mirror && !position[from * 3] && !position[to * 3]) continue
      const f = rim(from), t = rim(to)
      a.fromArray(position, from * 3)
      b.fromArray(position, to * 3).sub(a)
      n.fromArray(normal, from * 3).cross(b).normalize()
      for (const v of [f, f + 1, t, t + 1]) for (let k = 0; k < 3; k++) facing[v * 3 + k] += n.getComponent(k)
      out.push(f, t, t + 1, f, t + 1, f + 1)
    }
    return new Uint32Array(out)
  })
  for (let i = 0; i < facing.length; i += 3) n.fromArray(facing, i).normalize().multiplyScalar(32767).toArray(facing, i)
  const count = at.length / 3
  return { name: p.name + ' trim', mirror: p.mirror, kind: 'body', first: 0, count, levels: [], position: new Float32Array(at), normal: new Int16Array(facing), surf: new Uint8Array(surf), sheet: new Uint8Array(count * 2), index }
}

// The dark inside of a door is one flat piece with a corner at each end. Only
// corners bend with the metal (src/softBody.ts), so a door that is pushed in
// would go through it: near by it is made of pieces about as big as the cage's.
const piece = 0.3
export function supple(p: FleetPart): FleetPart {
  const dark = finish('panel'), { position, normal, surf, sheet } = p
  // The new corners, each between two others.
  const at: number[] = [], facing: number[] = [], from: number[] = [], halves = new Map<number, number>()
  const place = (i: number, k: number) => (i < p.count ? position[i * 3 + k] : at[(i - p.count) * 3 + k])
  const way = (i: number, k: number) => (i < p.count ? normal[i * 3 + k] : facing[(i - p.count) * 3 + k])
  const long = (a: number, b: number) => Math.hypot(place(a, 0) - place(b, 0), place(a, 1) - place(b, 1), place(a, 2) - place(b, 2))
  const half = (a: number, b: number) => {
    const key = Math.min(a, b) * 65536 + Math.max(a, b)
    let v = halves.get(key)
    if (v === undefined) {
      halves.set(key, (v = p.count + from.length))
      for (let k = 0; k < 3; k++) {
        at.push((place(a, k) + place(b, k)) / 2)
        facing.push((way(a, k) + way(b, k)) / 2)
      }
      from.push(a < p.count ? a : from[a - p.count])
    }
    return v
  }
  const cut = (a: number, b: number, c: number, out: number[]) => {
    const ab = long(a, b), bc = long(b, c), ca = long(c, a), most = Math.max(ab, bc, ca)
    if (most <= piece) return void out.push(a, b, c)
    // Always the longest side, so that two pieces that share it agree.
    const [u, v, w] = most === ab ? [a, b, c] : most === bc ? [b, c, a] : [c, a, b], m = half(u, v)
    cut(u, m, w, out)
    cut(m, v, w, out)
  }
  const index = p.index.map((list, level) => {
    if (level > 1) return list
    const out: number[] = [], kept = new Uint32Array(list.length)
    let n = 0
    for (let i = 0; i < list.length; i += 3) {
      const a = list[i], b = list[i + 1], c = list[i + 2]
      if (surf[a * 4] === dark && Math.max(long(a, b), long(b, c), long(c, a)) > piece) cut(a, b, c, out)
      else {
        kept[n++] = a
        kept[n++] = b
        kept[n++] = c
      }
    }
    if (!out.length) return list
    const all = new Uint32Array(n + out.length)
    all.set(kept.subarray(0, n))
    all.set(out, n)
    return all
  })
  if (!from.length) return p
  const count = p.count + from.length
  const grown = <A extends Float32Array | Int16Array | Uint8Array>(list: A, size: number, more: (i: number, k: number) => number) => {
    const all = new (list.constructor as new (n: number) => A)(count * size)
    all.set(list)
    from.forEach((_, i) => { for (let k = 0; k < size; k++) all[(p.count + i) * size + k] = more(i, k) })
    return all
  }
  return {
    ...p, count, index,
    position: grown(position, 3, (i, k) => at[i * 3 + k]),
    normal: grown(normal, 3, (i, k) => facing[i * 3 + k]),
    surf: grown(surf, 4, (i, k) => surf[from[i] * 4 + k]),
    sheet: grown(sheet, 2, (i, k) => sheet[from[i] * 2 + k]),
  }
}

type Range = [start: number, count: number]
/** Shared buffers for one kind of vehicle, and which triangles make what. */
export type Fitted = {
  // The whole vehicle standing still, and its body without wheels, by level.
  parked: T.BufferGeometry[]
  frame: T.BufferGeometry[]
  glass: T.BufferGeometry[]
  wheels: { hub: T.Vector3; geometry: T.BufferGeometry; further: T.BufferGeometry[] }[]
  triangles: number[]
  panes: Pane[]
}

class Pool {
  chunks: { position: Float32Array; normal: Int16Array; surf: Uint8Array; sheet: Uint8Array }[] = []
  count = 0
  /** `mark` tells a wheel's points which hub they turn on. */
  add(p: FleetPart, sx = 1, at?: number[], mark = 0) {
    const first = this.count
    const position = p.position.slice(), normal = p.normal.slice()
    // Half a turn puts a wheel on the left; a mirrored panel only flips x.
    for (let i = 0; i < position.length; i += 3) {
      position[i] *= sx
      normal[i] *= sx
      if (at) {
        position[i] += at[0]
        position[i + 1] += at[1]
        position[i + 2] += at[2]
      }
    }
    let { surf } = p
    if (mark) {
      surf = surf.slice()
      for (let i = 3; i < surf.length; i += 4) surf[i] = mark
    }
    this.chunks.push({ position, normal, surf, sheet: p.sheet })
    this.count += p.count
    return (index: Uint32Array, out: number[]) => {
      for (let i = 0; i < index.length; i += 3)
        if (sx > 0) out.push(first + index[i], first + index[i + 1], first + index[i + 2])
        else out.push(first + index[i], first + index[i + 2], first + index[i + 1])
    }
  }
  attributes() {
    const position = new Float32Array(this.count * 3), normal = new Int16Array(this.count * 3)
    const surf = new Uint8Array(this.count * 4), sheet = new Uint8Array(this.count * 2)
    let n = 0
    for (const c of this.chunks) {
      position.set(c.position, n * 3)
      normal.set(c.normal, n * 3)
      surf.set(c.surf, n * 4)
      sheet.set(c.sheet, n * 2)
      n += c.surf.length / 4
      free(c.position, c.normal)
    }
    const attributes = {
      position: new T.BufferAttribute(position, 3),
      normal: new T.BufferAttribute(normal, 3, true),
      surf: new T.BufferAttribute(surf, 4),
      sheet: new T.BufferAttribute(sheet, 2, true),
    }
    for (const a of Object.values(attributes)) a.onUpload(release)
    return attributes
  }
}

export function assemble(files: FleetFile[]): Fitted {
  const pool = new Pool()
  const body: number[][] = [[], [], []], round: number[][] = [[], [], []], panes: number[][] = [[], [], []]
  const parts = files.flatMap((f) => f.parts.flatMap((p) => (p.kind === 'glass' ? [p, reveals(p)] : p.kind === 'body' ? [supple(p)] : [p])))
  const hubs = files.flatMap((f) => f.wheels)
  let wheelsPut = 0
  for (const p of parts) {
    const into = p.kind === 'glass' ? panes : p.kind === 'wheel' ? round : body
    const copies =
      p.kind === 'wheel'
        ? (p.at ?? hubs).map((at) => pool.add(p, at[0] < 0 ? -1 : 1, at, firstHub + wheelsPut++))
        : p.mirror
          ? [pool.add(p), pool.add(p, -1)]
          : [pool.add(p)]
    p.index.forEach((index, k) => copies.forEach((put) => put(index, into[k])))
  }
  // Far away the glass is drawn with the body, as one opaque piece.
  const solid = 2
  const all: number[] = []
  const add = (list: number[]): Range => {
    const start = all.length
    for (const i of list) all.push(i)
    return [start, list.length]
  }
  const levels = [0, 1, 2].map((k) => {
    const b = add(body[k])
    if (k === solid) b[1] += add(panes[k])[1]
    return { body: b, wheels: add(round[k]) }
  })
  const clear = panes.slice(0, solid).map(add)
  const attributes = pool.attributes()
  const windows = findPanes(attributes.position.array, attributes.normal.array, attributes.surf.array as Uint8Array, panes.flat(), 1.2, 0.2)
  const index = new T.BufferAttribute(pool.count > 65535 ? new Uint32Array(all) : new Uint16Array(all), 1)
  const whole = new T.BufferGeometry()
  whole.setAttribute('position', attributes.position)
  whole.computeBoundingSphere()
  whole.computeBoundingBox()
  const view = ([start, count]: Range) => {
    const g = new T.BufferGeometry()
    for (const [name, a] of Object.entries(attributes)) g.setAttribute(name, a)
    g.setIndex(index)
    g.setDrawRange(start, count)
    g.boundingSphere = whole.boundingSphere
    g.boundingBox = whole.boundingBox
    return g
  }
  // A wheel that turns by itself, whole and as it is drawn further off.
  const made = new Map<string, T.BufferGeometry[]>()
  const wheel = (w: FleetPart, sx: number) => {
    const key = w.name + sx
    const known = made.get(key)
    if (known) return known
    const p = new Pool(), put = p.add(w, sx), attributes = Object.entries(p.attributes())
    const cuts = w.index.map((index) => {
      const g = new T.BufferGeometry(), list: number[] = []
      put(index, list)
      for (const [name, a] of attributes) g.setAttribute(name, a)
      g.setIndex(list)
      return g
    })
    cuts[0].computeBoundingSphere()
    for (const g of cuts) g.boundingSphere = cuts[0].boundingSphere
    made.set(key, cuts)
    return cuts
  }
  const parked = levels.map((l) => view([l.body[0], l.body[1] + l.wheels[1]]))
  return {
    parked,
    frame: levels.map((l) => view(l.body)),
    glass: clear[0][1] ? clear.map(view) : [],
    wheels: parts
      .filter((p) => p.kind === 'wheel')
      .flatMap((p) => (p.at ?? hubs).map((at) => {
        const [geometry, ...further] = wheel(p, at[0] < 0 ? -1 : 1)
        return { hub: new T.Vector3(...at), geometry, further }
      })),
    panes: windows,
    triangles: levels.map((l, i) => (l.body[1] + l.wheels[1] + (clear[i]?.[1] ?? 0)) / 3),
  }
}

export const sources: Record<string, string[]> = {
  Sedan: ['sedan'],
  // The cruiser is the sedan with wheels, door handles and a front plate of its
  // own: the sedan's would hang behind the push guard's shelf.
  'Police cruiser': ['sedan!wheel+handles+plate', 'police'],
  Pickup: ['pickup'],
  'City bus': ['bus'],
  'Fire truck': ['fire'],
  'Golf cart': ['cart'],
  Pedicab: ['pedicab'],
  Bike: ['bike'],
  'E-scooter': ['scooter'],
  Kayak: ['kayak'],
  'Pontoon boat': ['pontoon'],
  'Tesla Model 3': ['model3'],
  'Tesla Model Y': ['modely'],
  Cybertruck: ['cybertruck'],
  Cybercab: ['cybercab'],
  Waymo: ['waymo'],
  Zoox: ['zoox'],
  'State trooper SUV': ['trooper'],
}
const fitted = new Map<string, Fitted>()
export const install = (name: string, kind: Fitted) => fitted.set(name, kind)
// The sedan's door handles are no part by themselves but lie among its trim:
// all of it that is on the doors below the glass.
const handle = ({ position: p }: FleetPart, i: number) => p[i * 3] > 0.85 && p[i * 3 + 1] > 0.74 && p[i * 3 + 1] < 0.87 && p[i * 3 + 2] > -0.3 && p[i * 3 + 2] < 1.1
// Nor is the front plate: it lies with the rear one.
const ahead = ({ position: p }: FleetPart, i: number) => p[i * 3 + 2] < 0
const trimmed = (p: FleetPart, name: string, gone: typeof handle): FleetPart => (p.name === name ? { ...p, index: p.index.map((list) => list.filter((_, i) => !gone(p, list[i - (i % 3)]))) } : p)
/** 'sedan!wheel+handles' is the sedan's file without its wheel and its door handles. */
export const without = (file: FleetFile, left?: string): FleetFile => {
  const out = left?.split('+') ?? []
  if (!left) return file
  let parts = file.parts.filter((p) => !out.includes(p.name))
  if (out.includes('handles')) parts = parts.map((p) => trimmed(p, 'fine', handle))
  if (out.includes('plate')) parts = parts.map((p) => trimmed(p, 'plates', ahead))
  return { ...file, wheels: out.includes('wheel') ? [] : file.wheels, parts }
}
/** A modelled vehicle's windows, once its model has arrived. */
export const panesOf = (name: string): readonly Pane[] | undefined => fitted.get(name)?.panes
export const fleetReady = (name: string) => fitted.has(name)

const base = () => new URL('models/fleet/', new URL(import.meta.env.BASE_URL, document.baseURI))
let loading: Promise<void> | undefined
/** Start loading the models; each kind changes over as its files arrive. */
export function loadFleet() {
  if (typeof document === 'undefined') return Promise.resolve()
  loading ??= (async () => {
    const { MeshoptDecoder } = await import('three/addons/libs/meshopt_decoder.module.js')
    await Promise.all([MeshoptDecoder.ready, drawLettering()])
    const files = new Map<string, Promise<FleetFile>>()
    const get = async (entry: string) => {
      const [name, part] = entry.split('!')
      let f = files.get(name)
      if (!f) {
        f = fetch(new URL(name + '.bin', base())).then(async (r) => {
          if (!r.ok) throw new Error(r.status + ' ' + name)
          return decodeFleet(await r.arrayBuffer(), MeshoptDecoder)
        })
        files.set(name, f)
      }
      return without(await f, part)
    }
    // Ask for everything at once: one after another, these files alone took
    // some computers seven seconds.
    for (const name of [...Object.values(sources), ...Object.values(cabinFiles)].flat()) get(name).catch(() => {})
    // Kits first: a body dresses in them the moment it arrives.
    await get('kits').then(installKits, (e) => console.warn('Kit models failed to load', e))
    for (const [name, list] of Object.entries(sources)) {
      try {
        fitted.set(name, assemble(await Promise.all(list.map(get))))
      } catch (e) {
        console.warn('Vehicle model failed to load', name, e)
      }
    }
    for (const [name, list] of Object.entries(cabinFiles)) {
      try {
        cabins.set(name, assembleCabin(await Promise.all(list.map(get))))
      } catch (e) {
        console.warn('Driver view failed to load', name, e)
      }
    }
    // Everything above was copied into the vehicles' own buffers.
    for (const file of files.values())
      file.then(({ parts }) => parts.forEach((p) => free(...(Object.values(p) as ArrayBufferView[]), ...p.index))).catch(() => {})
  })().catch((e) => console.warn('Vehicle models failed to load', e))
  return loading
}

// Factory colours, muted by a decade of sun. The first is the one the sedan
// and pickup have always worn.
const coats: Record<string, number[]> = {
  Sedan: [0x476a73, 0x8f9396, 0x2b2e32, 0xc9c7bf, 0x6e1f1c, 0x2f4a3a, 0x31415c, 0x8b7f6a],
  'Police cruiser': [0x0b0d10],
  'City bus': [0xe1dcca],
  'Fire truck': [0x86110d],
  'Golf cart': [0xe8e2d3, 0x4d634e, 0x9fb0b8],
  Pedicab: [0xedb332],
  Bike: [0xb44431, 0x2f6f73, 0xd6d4cc],
  'E-scooter': [0x3ab897],
  Kayak: [0xe88726, 0x3d7f4a, 0xb8322a],
  'Tesla Model 3': [0xd9dadb, 0x14161a, 0x53585e, 0x1f3f78, 0x8f1220],
  'Tesla Model Y': [0xd9dadb, 0x7d8388, 0x8f1220, 0x1f3f78],
  Cybertruck: [0x9b9fa1],
  Cybercab: [0x9d865c],
  Waymo: [0xe2e4e5],
  Zoox: [0x7fa3a1],
  'State trooper SUV': [0x0c0e11],
  Pickup: [0xb65730, 0xd6d4cc, 0x23272c, 0x7d868c, 0x274a6b, 0x6d1b18, 0x4b5a41, 0x9c8a63],
}
// Doors, sweeps and bands; then cloth, webbing and hose.
const seconds: Record<string, number> = { 'Police cruiser': 0xe8e7df, 'City bus': 0x137282, 'Fire truck': 0xe4e3dd, 'State trooper SUV': 0xe6e5df }
// The city's patrol car, alone on the sedan's body to have these: its white
// roof, its door cups and its light bar (src/fleetShade.ts).
// Where a white roof starts, behind its black front edge, and ends, short of
// the back glass; then how far its front edge falls back toward the sides. The
// other cars on the sedan's body have none.
const roofs: Record<string, [number, number, number]> = { 'Police cruiser': [-0.205, 0.885, 0.07] }
const thirds: Record<string, number> = { 'City bus': 0xd08a1e, 'Fire truck': 0xb9b09a }
// Ids run in order, so stir them: neighbours must not match.
const chance = (s: string) => (Math.imul(hash(s) ^ (hash(s) >>> 13), 0x9e3779b1) >>> 0) / 4294967296
export function coat(name: string, id = '') {
  const list = coats[name]
  return list ? list[id ? Math.floor(chance('coat' + id) * list.length) : 0] : 0xffffff
}

// The same id always gives the same paint, dirt and scars, inside and out.
function dressed(name: string, id: string) {
  const wear = newWear(), c = wear.coat.value
  c[0].setHex(coat(name, id))
  c[1].setHex(seconds[name] ?? coat(name, id))
  c[2].setHex(thirds[name] ?? 0x295063)
  if (roofs[name]) wear.roof.value.set(...roofs[name], 1)
  wear.wear.value.set(chance('wear' + id), 0, 0, 0.35 + 0.55 * chance('dirt' + id))
  return wear
}

type State = { kind: Fitted; body: T.Mesh; glass?: T.Mesh; frame?: T.Mesh; rolling?: T.Mesh[]; glow?: T.Mesh; level: number; speed: number; brake: number; scar: number; whole?: boolean } & Bends
const stateOf = (o: T.Object3D) => o.userData.fleet as State | undefined
export const vehicleWear = (o: T.Object3D) => stateOf(o)?.wear
export const cabinWear = (o: T.Object3D) => (o.userData.cabin as CabinState | undefined)?.wear

// Let a coarser cut stand in while the shadow map is drawn: nobody can tell,
// and the sun passes over every parked car a second time.
function thinShadow(mesh: T.Mesh, near: T.BufferGeometry, far: T.BufferGeometry) {
  const { start, count } = near.drawRange
  mesh.onBeforeShadow = (_r, _o, _c, _s, g) => g === near && g.setDrawRange(far.drawRange.start, far.drawRange.count)
  mesh.onAfterShadow = (_r, _o, _c, _s, g) => g === near && g.setDrawRange(start, count)
}

export function modelled(name: string, id = ''): T.Group | undefined {
  const kind = fitted.get(name)
  if (!kind) return
  const group = new T.Group()
  group.name = name
  const wear = dressed(name, id)
  kind.wheels.slice(0, mostHubs).forEach(({ hub }, i) => hub.toArray(wear.hubs.value, i * 3))
  const body = new T.Mesh(kind.parked[0], bodyFinish(wear))
  body.castShadow = body.receiveShadow = true
  thinShadow(body, kind.parked[0], kind.parked[1])
  group.add(body)
  let glass: T.Mesh | undefined
  if (kind.glass.length) {
    glass = new T.Mesh(kind.glass[0], paneFinish(wear))
    glass.renderOrder = 1
    group.add(glass)
  }
  // Some have been in a scrape before anyone finds them.
  const scar = chance('scar' + id) > 0.72 ? 0.25 + 0.3 * chance('dent' + id) : 0
  const state: State = { kind, wear, body, glass, level: 0, speed: 0, brake: 0, scar }
  group.userData.fleet = state
  return group
}

/** Body and wheels as separate meshes for a vehicle under way, or undefined
 * when this group was built in code. */
export function modelledFrame(group: T.Object3D): T.Group | undefined {
  const s = stateOf(group)
  if (!s?.kind.wheels.length) return
  const out = new T.Group(), finish = s.body.material
  const frame = new T.Mesh(s.kind.frame[s.level], finish)
  frame.name = 'frame'
  frame.castShadow = frame.receiveShadow = true
  thinShadow(frame, s.kind.frame[0], s.kind.frame[1])
  out.add(frame)
  for (const { hub, geometry } of s.kind.wheels) {
    const wheel = new T.Mesh(geometry, finish)
    wheel.name = 'wheel'
    wheel.castShadow = wheel.receiveShadow = true
    wheel.position.copy(hub)
    out.add(wheel)
  }
  s.frame = frame
  s.rolling = out.children.slice(1) as T.Mesh[]
  if (s.bent) frame.customDepthMaterial = s.body.customDepthMaterial
  return out
}

// Head lamps, tail lamps and how far their light reaches down the road.
export const lampsAt: Record<string, { head?: number[]; tail?: number[] }> = {
  Sedan: { head: [0.66, 0.64, -2.2], tail: [0.7, 0.86, 2.2] },
  'Police cruiser': { head: [0.66, 0.64, -2.2], tail: [0.7, 0.86, 2.2] },
  Pickup: { head: [0.76, 0.86, -2.6], tail: [0.93, 0.9, 2.62] },
  'City bus': { head: [0.87, 0.87, -5.7], tail: [1, 1, 5.75] },
  'Fire truck': { head: [0.78, 1.14, -4.45], tail: [1.06, 0.86, 4.5] },
  'Golf cart': { head: [0.43, 0.545, -1.2], tail: [0.5, 0.55, 1.2] },
  Pedicab: { head: [0, 0.865, -0.52], tail: [0.44, 0.62, 1.52] },
  Bike: { head: [0, 0.845, -0.52], tail: [0, 0.53, 0.9] },
  'E-scooter': { head: [0, 1.02, -0.42], tail: [0, 0.245, 0.58] },
  'Tesla Model 3': { head: [0.7, 0.6, -2.2], tail: [0.74, 0.85, 2.15] },
  'Tesla Model Y': { head: [0.72, 0.77, -2.25], tail: [0.76, 1.07, 2.25] },
  Cybertruck: { head: [0.7, 0.99, -2.8], tail: [0.6, 1.2, 2.85] },
  Cybercab: { head: [0.62, 0.59, -2.05], tail: [0.6, 0.79, 2.1] },
  Waymo: { head: [0.68, 0.78, -2.2], tail: [0.74, 0.98, 2.2] },
  Zoox: { head: [0.455, 0.775, -1.66], tail: [0.455, 0.775, 1.66] },
  'State trooper SUV': { head: [0.75, 0.86, -2.6], tail: [0.93, 1.24, 2.68] },
}
const glowFinish = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
  uniforms: { power: { value: new T.Vector2() }, ...heatUniforms, ...caged(newWear()) },
  vertexShader: `
    ${bending}
    attribute vec3 lamp;
    varying vec2 v; varying float kind;
    void main(){
      v=uv; kind=lamp.x;
      vec3 lens=position;
      if(kind<1.5&&softLo.w>.5) lens+=carried(position).xyz;
      vec4 at=modelViewMatrix*vec4(lens,1.);
      if(kind<1.5){
        // Turned to the eye, a little in front of the lens, and only seen
        // from the side the lamp shines to.
        vec3 aim=normalize(normalMatrix*vec3(0.,0.,kind<.5?-1.:1.));
        float seen=smoothstep(-.05,.55,dot(aim,normalize(-at.xyz)));
        at.xyz*=.985;
        at.xy+=(uv*2.-1.)*lamp.y*seen*(1.+.02*length(at.xyz));
      }
      gl_Position=projectionMatrix*at;
    }`,
  fragmentShader: `
    uniform vec2 power; varying vec2 v; varying float kind;
    ${heatGlsl}
    void main(){
      vec2 p=v*2.-1.;
      vec3 c;
      if(kind<1.5){
        float r=length(p);
        float a=pow(max(0.,1.-r),2.6)+.35*pow(max(0.,1.-r*4.),2.);
        c=(kind<.5?vec3(1.,.88,.68)*power.x:vec3(1.,.05,.025)*power.y)*a;
      }else{
        // The pool the head lamps throw on the road.
        float along=smoothstep(0.,.12,v.y)*pow(1.-v.y,1.5);
        float across=exp(-pow(p.x/(.25+.75*v.y),2.)*3.);
        c=vec3(1.,.88,.68)*power.x*along*across*.34;
        // In the goggles (src/nightView.ts) the road is bright enough without it.
        if(heatOn.x<0.)c*=.04;
      }
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      // Light is not heat (src/heatShade.ts).
      if(heatOn.x>0.) gl_FragColor=vec4(0.);
    }`,
})
const glows = new Map<string, T.BufferGeometry>()
function glowFor(name: string) {
  const at = lampsAt[name]
  if (!at) return
  let g = glows.get(name)
  if (!g) {
    const position: number[] = [], uv: number[] = [], lamp: number[] = [], index: number[] = []
    const quad = (corners: number[][], kind: number, r: number) => {
      const i = position.length / 3
      corners.forEach((c, k) => {
        position.push(...c)
        uv.push(k === 1 || k === 2 ? 1 : 0, k > 1 ? 1 : 0)
        lamp.push(kind, r, 0)
      })
      index.push(i, i + 1, i + 2, i, i + 2, i + 3)
    }
    for (const [kind, p] of [[0, at.head], [1, at.tail]] as const)
      if (p) for (const s of p[0] ? [-1, 1] : [1]) quad(Array(4).fill([p[0] * s, p[1], p[2]]), kind, kind ? 0.26 : 0.42)
    if (at.head) {
      const [x, , z] = at.head, w = x + 2.6
      quad([[-w, 0.09, z - 0.4], [w, 0.09, z - 0.4], [w, 0.09, z - 15], [-w, 0.09, z - 15]], 2, 0)
    }
    g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setAttribute('lamp', new T.Float32BufferAttribute(lamp, 3))
    g.setIndex(index)
    g.computeBoundingSphere()
    glows.set(name, g)
  }
  const mesh = new T.Mesh(g, glowFinish)
  mesh.renderOrder = 2
  return mesh
}

type Bent = { body: SoftBody; map: T.Data3DTexture }
type Bends = { wear: Wear; seen?: boolean; bent?: Bent; version?: number }
// Working out a shape nobody saw made takes 5 to 30 ms. Far off it can wait its
// turn: this many steps of it are done a frame, over the whole street.
const patience = 24
let spare = patience,
  frameAt = -1
/** The cage a struck vehicle bends with, and its shape as the shader reads it. */
function bend(s: Bends, v: Seen, away: number, t: number, dt: number) {
  const hull = hulls[v.name]
  if (!hull || (!s.bent && !v.dents?.length)) return
  // Bent before anyone here saw it happen, or too far off to see it.
  const past = !s.seen || away > 70
  if (!s.bent) {
    const body = new SoftBody(v.name, hull),
      map = new T.Data3DTexture(new Uint16Array(body.offset.length), body.nx, body.ny, body.nz)
    map.type = T.HalfFloatType
    map.minFilter = map.magFilter = T.LinearFilter
    s.bent = { body, map }
    cage(s.wear, s.bent)
  }
  const { body, map } = s.bent
  body.take(v.dents, past)
  if (t !== frameAt) [frameAt, spare] = [t, patience]
  if (body.behind) {
    if (away < 40) body.catchUp()
    else if (spare > 0) spare -= body.catchUp(spare)
  }
  body.run(dt)
  if (body.version === s.version) return
  s.version = body.version
  const data = map.image.data as Uint16Array
  for (let i = 0; i < data.length; i++) data[i] = T.DataUtils.toHalfFloat(body.offset[i])
  map.needsUpdate = true
}
function cage(w: Wear, { body, map }: Bent) {
  w.soft.value = map
  w.softLo.value.set(...body.lo, 1)
  w.softSize.value.set(...body.size)
  w.softNodes.value.set(body.nx, body.ny, body.nz)
}
/** The bent metal of a vehicle that has been hit, for whoever sits in it. */
export const metalOf = (o: T.Object3D) => stateOf(o)?.bent?.body
/** How far a wheel has been knocked back: as in `wheelTo` of the shader. */
export function knocked(o: T.Object3D, x: number, radius: number, z: number) {
  const body = stateOf(o)?.bent?.body
  if (!body) return
  const fore = body.moved(x, radius, z - radius * 0.9),
    aft = body.moved(x, radius, z + radius * 0.9)
  return Math.abs(fore[2]) > Math.abs(aft[2]) ? fore : aft
}
/** How far the nose has been pushed back, and turned, for what is bolted to it. */
export function noseOf(o: T.Object3D, name: string) {
  const body = stateOf(o)?.bent?.body,
    hull = hulls[name]
  if (!body || !hull) return
  const [left, middle, right] = [-0.7, 0, 0.7].map((k) => body.moved(k * hull[0], 0.55, -hull[1]))
  return { version: body.version, at: [0, 1, 2].map((k) => (left[k] + middle[k] + right[k]) / 3), yaw: Math.atan2(left[2] - right[2], 1.4 * hull[0]) }
}
const robotaxis = new Set(['Cybercab', 'Waymo', 'Zoox'])
// Nothing in these gets warm but whoever drives them.
const pushed = new Set(['Bike', 'Pedicab', 'Kayak', 'E-scooter'])
/** Which of a light bar's lamps are lit t seconds in: 0 none, 1 red or 2 blue.
 * On the city's bar both sides flash at once: 1 is red's outer lamps with blue's
 * inner ones, 2 the reverse. */
export function siren(name: string, t: number) {
  // Two quick flashes of one, then two of the other.
  const beat = (t * 2.4) % 2, in_ = beat % 1
  const lit = roofs[name] ? in_ % 0.34 < 0.2 && in_ < 0.6 : (in_ * 5) % 1.6 < 0.8 && in_ < 0.66
  return lit ? 1 + Math.floor(beat) : 0
}
/** The soft glow of the city car's light bar: one at each lit pair of blocks, on
 * the face of the bar toward the eye, and only while they are lit. `t` is the
 * clock its lenses flash by (dressVehicle), `night` how dark it is, 0 to 1. */
export function barGlow(v: { name: string; x: number; y: number; z: number; yaw: number }, eye: T.Vector3, t: number, night: number) {
  const out: { color: number; at: T.Vector3; size: number; alpha: number }[] = [], lit = siren(v.name, t)
  const s = Math.sin(v.yaw), c = Math.cos(v.yaw), dx = eye.x - v.x, dz = eye.z - v.z
  const across = dx * c + dz * s, back = dz * c - dx * s, far = Math.hypot(across, back), z = 0.05 + (back < 0 ? -0.14 : 0.14)
  // Whoever sits in it has the roof between.
  if (!lit || (far < 0.95 && eye.y < v.y + 1.5)) return out
  for (const side of [-1, 1]) {
    const outer = (lit === 1) === side < 0, x = side * (outer ? 0.45 : 0.21)
    // The lenses look ahead and behind; only the corner's shine to its side.
    const seen = Math.min(1, (1.6 * Math.max(Math.abs(back), outer ? side * across : 0)) / Math.max(far, 0.01))
    if (seen < 0.02) continue
    const at = new T.Vector3(v.x + x * c - z * s, v.y + 1.5, v.z + x * s + z * c)
    // Brought toward the eye and made smaller by as much, it looks the same and
    // the roof and the windscreen's frame no longer cut through it.
    const near = Math.max(0.3, 1 - 0.85 / Math.max(at.distanceTo(eye), 0.01))
    out.push({ color: side < 0 ? 0xff2020 : 0x2a5cff, at: at.lerpVectors(eye, at, near), size: near * (outer ? 1 : 0.85), alpha: seen * (0.22 + 0.5 * night) })
  }
  return out
}
type Seen = { dents?: Dent[]; name: string; hp: number; driver: string; speed: number; lights?: boolean }
/** Level of detail, lamps and damage for one vehicle, once a frame. out: it is driven without lights. beat: the clock its light bar flashes by. */
export function dressVehicle(o: T.Object3D, v: Seen, away: number, quality: number, night: number, t: number, dt: number, ablaze = false, out = false, beat = t) {
  const s = stateOf(o)
  if (!s) return
  const reach = (v.name === 'City bus' || v.name === 'Fire truck' ? 1.5 : 1) * [0.55, 0.75, 1, 1.4][quality]
  // A tenth of slack keeps a car at the edge from flickering between two.
  const step = (d: number, level: number) => away > d * reach * (s.level >= level ? 0.92 : 1)
  const level = step(44, 2) ? 2 : step(15, 1) ? 1 : 0
  if (level !== s.level || s.frame) {
    s.level = level
    s.body.geometry = s.kind.parked[level]
    if (s.frame) s.frame.geometry = s.kind.frame[level]
    // The city car's wheels are half as costly again as any other's: under way,
    // too, they are drawn no finer than its body.
    if (roofs[v.name]) s.rolling?.forEach((w, i) => (w.geometry = level ? s.kind.wheels[i].further[level - 1] : s.kind.wheels[i].geometry))
    if (s.glass) {
      s.glass.visible = level < 2
      if (level < 2) s.glass.geometry = s.kind.glass[level]
    }
  }
  const on = v.driver && v.hp > 0
  const { wear, lamps } = s.wear
  wear.value.y = Math.max(s.scar, 1 - v.hp / 100)
  wear.value.z = v.hp > 0 ? 0 : 1
  const whole = !s.bent
  bend(s, v, away, t, dt)
  s.seen = true
  if (whole && s.bent) {
    s.body.customDepthMaterial = shadowFinish(s.wear)
    if (s.frame) s.frame.customDepthMaterial = s.body.customDepthMaterial
  }
  const slowing = on && dt > 0 && (Math.abs(v.speed) < 0.2 || (Math.abs(s.speed) - Math.abs(v.speed)) / dt > 2.2)
  s.brake += ((slowing ? 1 : 0) - s.brake) * Math.min(1, dt * 14)
  s.speed = v.speed
  // What a drive leaves warm, for a thermal camera.
  const { value: warm } = s.wear.warm,
    ease = (at: number, to: number, up: number, down: number) => at + (to - at) * (1 - Math.exp(-dt / (to > at ? up : down)))
  if (hulls[v.name]) warm.w = hulls[v.name][1] * (v.name === 'City bus' ? 0.85 : -0.7)
  warm.x = ease(warm.x, on && !pushed.has(v.name) ? heats.engine * (electric.has(v.name) ? 0.4 : 1) : 0, 25, 240)
  warm.y = ease(warm.y, on ? Math.min(1, Math.abs(v.speed) / 14) * heats.tyre + s.brake * Math.min(1, Math.abs(v.speed) / 8) * (heats.brake - heats.tyre) : 0, 12, 120)
  warm.z = v.hp <= 0 && (s.whole || ablaze) ? heats.wreck : warm.z * Math.exp(-dt / 200)
  s.whole = v.hp > 0
  const flash = (on || v.lights) && (v.name === 'Police cruiser' || v.name === 'State trooper SUV' || v.name === 'Fire truck') ? siren(v.name, beat) : 0
  // A robotaxi with nobody in it stands with its hazards going.
  const waiting = !v.driver && v.hp > 0 && robotaxis.has(v.name) && level < 2 ? (t % 0.9 < 0.45 ? 1 : 0) : 0
  lamps.value.set(on ? (out ? 0 : 0.35 + 0.65 * night) : waiting * 0.25, on ? (out ? 0 : 0.3 * Math.max(night, 0.25)) + s.brake : waiting * 0.8, flash, waiting)
  if (on && night > 0.15 && level < 2 + quality) {
    if (!s.glow && (s.glow = glowFor(v.name))) {
      s.glow.onBeforeRender = () => {
        for (const [k, u] of Object.entries(caged(s.wear))) glowFinish.uniforms[k].value = u.value
        glowFinish.uniforms.power.value.set(lamps.value.x * night * 0.62, lamps.value.y * night * 0.8)
        glowFinish.uniformsNeedUpdate = true
      }
      o.add(s.glow)
    }
    if (s.glow) s.glow.visible = true
  } else if (s.glow) s.glow.visible = false
}
// How the driver's view differs by vehicle, for the light that enters it.
export const cabinFiles: Record<string, string[]> = {
  Sedan: ['sedan-cab'],
  'Police cruiser': ['sedan-cab', 'police-cab'],
  Pickup: ['pickup-cab'],
  'City bus': ['bus-cab'],
  'Fire truck': ['fire-cab'],
  'Golf cart': ['cart-cab'],
  Pedicab: ['pedicab-cab'],
  Bike: ['bike-cab'],
  'E-scooter': ['scooter-cab'],
  Kayak: ['kayak-cab'],
  'Pontoon boat': ['pontoon-cab'],
  'Tesla Model 3': ['tesla-cab', 'tesla-hood'],
  'Tesla Model Y': ['tesla-cab', 'modely-hood'],
  Cybertruck: ['tesla-cab', 'cybertruck-hood'],
  Cybercab: ['cybercab-cab'],
  Waymo: ['waymo-cab'],
  Zoox: ['zoox-cab'],
  'State trooper SUV': ['trooper-cab', 'state-cab'],
}
// Half width, belt and roof heights, where the roof starts, and how far left
// of the middle the driver sits.
const car: Room = [0.8, -0.36, 0.5, -0.6, 0.37]
type Room = [number, number, number, number, number]
const rooms: Record<string, Room> = {
  Sedan: car,
  'Police cruiser': car,
  'Tesla Model 3': car,
  'Tesla Model Y': car,
  Cybertruck: car,
  Cybercab: car,
  Waymo: car,
  Pickup: [0.8, -0.36, 0.5, -0.6, 0.42],
  'State trooper SUV': [0.93, -0.36, 0.5, -0.6, 0.44],
  'City bus': [1.19, -0.57, 0.78, -0.98, 0.55],
  'Fire truck': [1.19, -0.56, 0.84, -0.98, 0.55],
  Zoox: [0.78, -0.4, 0.5, -0.45, 0],
  'Golf cart': [0.69, -9, 0.57, -1, 0.29],
  Pedicab: [0.6, -9, 0.4, 0.1, 0],
  'Pontoon boat': [1.18, -9, 0.95, -0.78, 0.52],
}
type Moving = { name: string; hub: T.Vector3; tilt: number; geometry: T.BufferGeometry }
type CabinKind = { body: T.BufferGeometry; glass?: T.BufferGeometry; moving: Moving[]; digits: Digits[] }
const cabins = new Map<string, CabinKind>()

export function assembleCabin(files: FleetFile[]): CabinKind {
  const parts = files.flatMap((f) => f.parts)
  const pool = (list: FleetPart[], glazed = false) => {
    const p = new Pool(), index: number[] = []
    for (const part of list) {
      p.add(part)(part.index[0], index)
      if (part.mirror) p.add(part, -1)(part.index[0], index)
    }
    const g = new T.BufferGeometry(), made = p.attributes()
    if (glazed) {
      // Seen from inside: ahead, behind, left and right (src/windows.ts).
      const surf = made.surf.array as Uint8Array
      const found = findPanes(made.position.array, made.normal.array, surf, index, 0.2, 0.5).map((w) => (w.face === 'front' ? 1 : w.face === 'back' ? 2 : w.lo[0] < 0 ? 3 : 4))
      for (let i = 3; i < surf.length; i += 4) surf[i] = surf[i] && found[surf[i] - 1]
    }
    for (const [name, a] of Object.entries(made)) g.setAttribute(name, a)
    g.setIndex(index)
    g.computeBoundingSphere()
    return g
  }
  const glass = parts.filter((p) => p.kind === 'glass')
  return {
    digits: files.flatMap((f) => f.digits),
    body: pool(parts.filter((p) => p.kind === 'body')),
    glass: glass.length ? pool(glass, true) : undefined,
    moving: parts
      .filter((p) => p.kind === 'moving')
      .map((p) => ({ name: p.name, hub: new T.Vector3(...p.at![0]), tilt: p.tilt ?? 0, geometry: pool([p]) })),
  }
}
// Two figures of a speed, side by side, read from the lettering sheet.
function figures(size: number) {
  const g = new T.BufferGeometry(), w = size * 0.6
  const position: number[] = []
  for (const x of [-w, 0]) position.push(x, -size / 2, 0, x + w, -size / 2, 0, x + w, size / 2, 0, x, size / 2, 0)
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(Array(8).fill([0, 0, 1]).flat(), 3))
  g.setAttribute('surf', new T.Float32BufferAttribute(Array(8).fill([finish('screen'), 255, 255, 0]).flat(), 4))
  g.setAttribute('sheet', new T.Float32BufferAttribute(new Float32Array(16), 2))
  g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7])
  g.computeBoundingSphere()
  return g
}
function write(g: T.BufferGeometry, n: number) {
  const sheet = g.attributes.sheet as T.BufferAttribute
  ;[n > 9 ? Math.floor(n / 10) % 10 : -1, n % 10].forEach((d, i) => {
    // A corner of the sheet left clear stands for no figure.
    const [a, b, c, e] = d < 0 ? [0.999, 0.001, 0.999, 0.001] : digitCell(d)
    ;[[a, b], [c, b], [c, e], [a, e]].forEach(([u, v], k) => sheet.setXY(i * 4 + k, u, v))
  })
  sheet.needsUpdate = true
}
export const installCabin = (name: string, kind: CabinKind) => cabins.set(name, kind)
export const cabinReady = (name: string) => cabins.has(name)

export type CabinState = Bends & { steer?: T.Object3D; speed?: T.Object3D; hull?: T.Object3D; figures: T.BufferGeometry[]; shown?: number; yaw?: number; turn: number; pace: number; push: number }
export function modelledCabin(name: string, id = ''): T.Group | undefined {
  const kind = cabins.get(name)
  if (!kind) return
  const group = new T.Group()
  group.name = 'cockpit ' + name
  const wear = dressed(name, id)
  const room = rooms[name]
  const [w, belt, roof, brow, berth] = room ?? [0, -9, 9, 9, 0]
  wear.room.value.set(w, belt, roof, brow)
  wear.berth.value = berth
  const surface = bodyFinish(wear, true)
  const body = new T.Mesh(kind.body, surface)
  body.receiveShadow = !room
  group.add(body)
  const state: CabinState = { wear, figures: [], turn: 0, pace: 0, push: 0 }
  for (const m of kind.moving) {
    const plane = new T.Group(), mesh = new T.Mesh(m.geometry, surface)
    plane.position.copy(m.hub)
    plane.rotation.x = m.tilt
    plane.add(mesh)
    group.add(plane)
    if (m.name === 'steer') state.steer = mesh
    if (m.name === 'needle-speed') state.speed = mesh
    if (m.name === 'needle-hull') state.hull = mesh
  }
  for (const d of kind.digits) {
    const mesh = new T.Mesh(figures(d.size), surface)
    mesh.position.set(...d.at)
    mesh.rotation.x = d.tilt
    group.add(mesh)
    state.figures.push(mesh.geometry)
    write(mesh.geometry, 0)
  }
  if (state.speed) state.speed.rotation.z = -sweep(0)
  if (state.hull) state.hull.rotation.z = -sweep(1)
  if (kind.glass) {
    const glass = new T.Mesh(kind.glass, paneFinish(wear, true))
    glass.renderOrder = 1
    group.add(glass)
  }
  group.userData.cabin = state
  return group
}

const kitParts = new Map<string, T.BufferGeometry>()
let kitFinish: T.MeshStandardMaterial | undefined
export function installKits(file: FleetFile) {
  for (const p of file.parts) {
    const pool = new Pool(), index: number[] = []
    pool.add(p)(p.index[0], index)
    if (p.mirror) pool.add(p, -1)(p.index[0], index)
    const g = new T.BufferGeometry()
    for (const [name, a] of Object.entries(pool.attributes())) g.setAttribute(name, a)
    g.setIndex(index)
    g.computeBoundingSphere()
    kitParts.set(p.name, g)
  }
}
/** An upgrade kit as fitted, with the pieces that come and go by name. */
export function modelledKit(kit: string, vehicle = ''): T.Group | undefined {
  // A part shaped for one body goes before the kit's usual one.
  const shaped = kit + '@' + vehicle
  if (kitParts.has(shaped)) kit = shaped
  if (!kitParts.has(kit)) return
  if (!kitFinish) {
    const wear = newWear()
    wear.wear.value.set(0.31, 0, 0, 0.45)
    wear.lamps.value.set(0.5, 0, 0, 0)
    kitFinish = bodyFinish(wear)
  }
  const group = new T.Group()
  for (const [name, geometry] of kitParts) {
    const [owner, piece] = name.split(':')
    if (owner !== kit) continue
    const mesh = new T.Mesh(geometry, kitFinish)
    mesh.castShadow = mesh.receiveShadow = true
    if (piece) mesh.name = piece
    group.add(mesh)
  }
  return group
}

const inverse = new T.Quaternion()
/** The wheel, needles and sunlight of the driver's own view. toSun is a
 * direction in the world. */
export function driveCabin(o: T.Object3D, v: Seen & { yaw: number }, toSun: T.Vector3, night: number, dt: number) {
  const s = o.userData.cabin as CabinState | undefined
  if (!s) return
  bend(s, v, 0, frameAt, dt)
  s.seen = true
  const soon = 1 - Math.exp(-dt * 9)
  const turned = s.yaw === undefined ? 0 : Math.atan2(Math.sin(v.yaw - s.yaw), Math.cos(v.yaw - s.yaw))
  const rate = dt > 0 ? turned / dt : 0
  s.yaw = v.yaw
  // Hands turn further at a crawl than at speed for the same bend.
  const want = T.MathUtils.clamp((rate * 9) / Math.max(3, Math.abs(v.speed)), -1.9, 1.9) * (v.speed < 0 ? -1 : 1)
  s.turn += (want - s.turn) * soon
  const pull = dt > 0 ? T.MathUtils.clamp((v.speed - s.pace) / dt, -14, 9) : 0
  s.push += (pull - s.push) * soon
  s.pace = v.speed
  // The body leans on its springs about the driver.
  o.position.z = -s.push * 0.0011
  o.position.y -= s.push * 0.0005
  if (s.steer) s.steer.rotation.z = -s.turn
  if (s.speed) s.speed.rotation.z = -sweep(Math.min(1, (Math.abs(v.speed) * 2.237) / 100))
  const mph = Math.min(99, Math.round(Math.abs(v.speed) * 2.237))
  if (s.shown !== mph) for (const g of s.figures) write(g, mph)
  s.shown = mph
  if (s.hull) s.hull.rotation.z = -sweep(T.MathUtils.clamp(v.hp / 100, 0, 1))
  s.wear.wear.value.y = Math.max(0, 1 - v.hp / 100)
  s.wear.lamps.value.set(night, 0.3 * night, 0, 0)
  o.getWorldQuaternion(inverse).invert()
  s.wear.sun.value.copy(toSun).applyQuaternion(inverse).normalize()
}

/** One of each way a vehicle is drawn, to make the shaders ahead of a run. */
export function sampler() {
  const out = new T.Group()
  for (const o of [modelled('Sedan'), modelledCabin('Sedan'), modelledCabin('Bike'), modelledKit('bumper'), glowFor('Sedan')]) if (o) out.add(o)
  return out
}
