import * as T from 'three'
import { armoury, etched } from './arsenalShade'

// The modelled weapons and gear: made by pipeline/arsenal, packed into two
// files, and unpacked an item at a time when somebody holds or drops it. Until
// they arrive, in Node, or if they can't be had, src/gear.ts, src/kitArt.ts and
// src/grackle.ts keep their own models.
//
// A model is a set of named parts in the hands' space (metres, the grip at the
// origin, the muzzle toward -z) and the points they turn on or line up with.

export type Level = 'full' | 'low'
export type Pivot = { at: [number, number, number]; axis?: [number, number, number] }
export type Weapon = { parts: Map<string, T.BufferGeometry>; pivots: Record<string, Pivot> }

type Block = { n: number; m: number; scale: number; v: [number, number]; i: [number, number] }
type Head = {
  stride: number
  kinds: string[]
  items: Record<string, { pivots: Record<string, Pivot>; levels: Record<Level, Record<string, Block>> }>
}
type Decoder = {
  decodeGltfBuffer(target: Uint8Array, count: number, size: number, source: Uint8Array, mode: string): void
}

type Pack = { head: Head; file: ArrayBuffer; base: number; decoder: Decoder }
const packs = new Map<string, Pack>()
const files = ['arsenal', 'gear']
let loading: Promise<boolean> | undefined
const made = new Map<string, Weapon>()

export const arsenalReady = () => packs.size === files.length

/** Fetch every model. False when they can't be had. */
export function loadArsenal() {
  if (typeof document === 'undefined') return Promise.resolve(false)
  loading ??= (async () => {
    const [{ MeshoptDecoder }, ...got] = await Promise.all([
      import('three/addons/libs/meshopt_decoder.module.js'),
      ...files.map((name) =>
        fetch(new URL('models/arsenal/' + name + '.bin', new URL(import.meta.env.BASE_URL, document.baseURI))).then((r) => {
          if (!r.ok) throw Error(name + '.bin: ' + r.status)
          return r.arrayBuffer()
        })
      ),
    ])
    await MeshoptDecoder.ready
    files.forEach((name, i) => openArsenal(got[i], MeshoptDecoder, name))
    return true
  })().catch((e) => {
    console.warn('The modelled weapons and gear failed to load', e)
    // Asked again every frame: wait before another try.
    setTimeout(() => (loading = undefined), 30000)
    return false
  })
  return loading
}

/** Read the directory of a packed file (pipeline/arsenal/pack.mjs). */
export function openArsenal(file: ArrayBuffer, decoder: Decoder, name = 'arsenal') {
  const size = new DataView(file).getUint32(0, true)
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, size))) as Head
  made.clear()
  packs.set(name, { head, file, base: 4 + size, decoder })
  return Object.keys(head.items)
}
export function closeArsenal() {
  packs.clear()
  made.clear()
}

/** One item's parts and pivots; `low` is the copy that lies in the street. */
export function arsenal(name: string, level: Level = 'full'): Weapon | undefined {
  const pack = [...packs.values()].find((p) => p.head.items[name])
  if (!pack) return
  const item = pack.head.items[name]
  const key = name + level
  let w = made.get(key)
  if (!w) {
    w = { parts: new Map(), pivots: item.pivots }
    for (const [part, block] of Object.entries(item.levels[level])) w.parts.set(part, unpack(pack, block, part.endsWith('/glow')))
    made.set(key, w)
  }
  return w
}

const tone = new T.Color()
function unpack(pack: Pack, b: Block, lit: boolean) {
  const { head, file, base, decoder } = pack
  const read = (at: [number, number], count: number, size: number, mode: string) => {
    const out = new Uint8Array(count * size)
    decoder.decodeGltfBuffer(out, count, size, new Uint8Array(file, base + at[0], at[1]), mode)
    return out
  }
  const raw = read(b.v, b.n, head.stride, 'ATTRIBUTES')
  const wide = b.n < 65536 ? 2 : 4
  const index = read(b.i, b.m, wide, 'TRIANGLES')
  const v = new DataView(raw.buffer)
  const position = new Float32Array(b.n * 3),
    normal = new Int16Array(b.n * 4),
    coat = new Uint8Array(b.n * 4),
    wear = new Uint8Array(b.n * 4),
    make = new Int16Array(b.n * 4)
  for (let i = 0; i < b.n; i++) {
    const o = i * head.stride
    for (let k = 0; k < 3; k++) position[i * 3 + k] = v.getInt16(o + k * 2, true) * b.scale
    // The normal is folded onto an octahedron.
    let x = v.getInt16(o + 8, true) / 32767,
      y = v.getInt16(o + 10, true) / 32767
    const z = 1 - Math.abs(x) - Math.abs(y)
    if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x >= 0 ? 1 : -1), (1 - Math.abs(x)) * (y >= 0 ? 1 : -1)]
    const l = 32767 / Math.hypot(x, y, z)
    normal[i * 4] = Math.round(x * l)
    normal[i * 4 + 1] = Math.round(y * l)
    normal[i * 4 + 2] = Math.round(z * l)
    for (let k = 0; k < 3; k++) coat[i * 4 + k] = raw[o + 12 + k]
    coat[i * 4 + 3] = raw[o + 20]
    for (let k = 0; k < 4; k++) wear[i * 4 + k] = raw[o + 16 + k]
    // The finish, which way it runs, and the middle of the stock here.
    make[i * 4] = raw[o + 15] & 31
    make[i * 4 + 1] = raw[o + 15] >> 5
    make[i * 4 + 2] = v.getInt16(o + 6, true)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(position, 3))
  g.setAttribute('normal', new T.BufferAttribute(normal, 4, true))
  if (lit) {
    const color = new Float32Array(b.n * 3)
    for (let i = 0; i < b.n; i++) {
      tone.setRGB(coat[i * 4] / 255, coat[i * 4 + 1] / 255, coat[i * 4 + 2] / 255, T.SRGBColorSpace)
      tone.toArray(color, i * 3)
    }
    g.setAttribute('color', new T.BufferAttribute(color, 3))
  } else {
    g.setAttribute('coat', new T.BufferAttribute(coat, 4, true))
    g.setAttribute('wear', new T.BufferAttribute(wear, 4, true))
    g.setAttribute('make', new T.BufferAttribute(make, 4))
  }
  g.setIndex(new T.BufferAttribute(wide === 2 ? new Uint16Array(index.buffer) : new Uint32Array(index.buffer), 1))
  g.computeBoundingSphere()
  return g
}

/** A mesh for each part, named after it. Its glass and lamps move with it. */
export function assemble(name: string, level: Level = 'full') {
  const w = arsenal(name, level)
  if (!w) return
  const group = new T.Group()
  group.userData.pivots = w.pivots
  const parts = new Map<string, T.Object3D>()
  for (const [key, g] of w.parts) {
    const [part, kind] = key.split('/')
    const mesh = new T.Mesh(g, kind === 'clear' ? etched : kind === 'glow' ? glowing : armoury)
    mesh.castShadow = false
    mesh.receiveShadow = !kind
    // A part made of glass alone still needs a node to move.
    const body = parts.get(part)
    if (body) {
      mesh.name = key
      body.add(mesh)
    } else {
      mesh.name = part
      // A speed loader is only there while it's used.
      mesh.visible = part !== 'loader'
      parts.set(part, mesh)
      group.add(mesh)
    }
  }
  return group
}
const glowing = new T.MeshBasicMaterial({ vertexColors: true })
