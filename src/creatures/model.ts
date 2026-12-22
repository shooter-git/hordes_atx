// The creatures' bodies: one file each, public/models/creatures/<name>.bin,
// packed by pipeline/creatures/pack.mjs, with two sheets for each of its forms
// and one tile of skin detail they all share. A creature may have several
// forms (the Gorger's three sizes), each with its own skeleton of the same
// bones. Loaded behind the menu; until then src/horde.ts draws a stand-in.
import * as T from 'three'
import type { ActorLight } from '../actorLight'
import { dropAfterUpload, dropTopLevel } from '../device'
import { free } from '../free'
import { flesh, plainDetail } from './flesh'
import type { BoneSpec } from './rig'
import type { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'

type Level = { vertices: number; indices: number; v: [number, number]; i: [number, number] }
export type FormHead = {
  scale: number
  /** Height it was sculpted at, metres. */
  height: number
  /** Repeats of the skin detail across its sheet. */
  pores: number
  bones: BoneSpec[]
  levels: Level[]
}
export type Form = Omit<FormHead, 'levels'> & {
  name: string
  /** Finest first. Phones and the lower qualities start at the second. */
  levels: T.BufferGeometry[]
}
export type Model = {
  forms: Map<string, Form>
  /** A skin for one creature. Hand it back when the creature is gone. */
  dress(form: string): Skin
  undress(form: string, skin: Skin): void
}
export type Skin = ReturnType<typeof flesh>
type Decoder = { decodeGltfBuffer(target: Uint8Array, count: number, size: number, source: Uint8Array, mode: string): void }

const base = () => new URL('models/creatures/', new URL(import.meta.env.BASE_URL, document.baseURI)).href
const detail: T.IUniform<T.Texture> = { value: null as unknown as T.Texture }
/** The skin tile they share, for surfaces that are not a body's (src/creatures/lair.ts). */
export function skinDetail() {
  detail.value ??= plainDetail()
  return detail
}
let detailLoading: Promise<void> | undefined
// One for them all: each has a worker and two copies of the transcoder.
let loader: KTX2Loader | undefined
/** Lets go of what unpacked the sheets, once every body is here. */
export function closeSheets() {
  loader?.dispose()
  loader = undefined
}

/** Unpacks <name>.bin. No page needed: the tests read it too. */
export function readForms(file: ArrayBuffer, decoder: Decoder) {
  const size = new DataView(file).getUint32(0, true)
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, size))) as { stride: number; grain?: number; forms: Record<string, FormHead> }
  const at = ([offset, length]: [number, number]) => new Uint8Array(file, 4 + size + offset, length)
  const forms = new Map<string, Form>()
  for (const [name, f] of Object.entries(head.forms)) {
    const shared = new Map<number, T.BufferGeometry>()
    const levels = f.levels.map((level) => {
      const n = level.vertices
      const g = new T.BufferGeometry()
      const wide = n < 65536 ? 2 : 4,
        index = new Uint8Array(level.indices * wide)
      decoder.decodeGltfBuffer(index, level.indices, wide, at(level.i), 'TRIANGLES')
      g.setIndex(new T.BufferAttribute(wide === 2 ? new Uint16Array(index.buffer) : new Uint32Array(index.buffer), 1))
      // A lower level may draw from the vertices of the one before it.
      const twin = shared.get(level.v[0])
      if (twin) {
        for (const [name, a] of Object.entries(twin.attributes)) g.setAttribute(name, a)
        return g
      }
      shared.set(level.v[0], g)
      const raw = new Uint8Array(n * head.stride)
      decoder.decodeGltfBuffer(raw, n, head.stride, at(level.v), 'ATTRIBUTES')
      // Positions and places on the sheet, packed without their last few bits.
      const grain = head.grain ?? 1
      if (grain > 1) {
        const words = new Int16Array(raw.buffer)
        for (let o = 0; o < words.length; o += head.stride / 2) for (const k of [0, 1, 2, 6, 7]) words[o + k] *= grain
      }
      // Position, part and region, normal, uv, joints, weights: 24 bytes, drawn as they are.
      const words = new T.InterleavedBuffer(new Int16Array(raw.buffer), head.stride / 2),
        halves = new T.InterleavedBuffer(new Uint16Array(raw.buffer), head.stride / 2),
        signed = new T.InterleavedBuffer(new Int8Array(raw.buffer), head.stride),
        bytes = new T.InterleavedBuffer(raw, head.stride)
      g.setAttribute('position', new T.InterleavedBufferAttribute(words, 3, 0, true))
      g.setAttribute('part', new T.InterleavedBufferAttribute(bytes, 2, 6, false))
      g.setAttribute('normal', new T.InterleavedBufferAttribute(signed, 3, 8, true))
      g.setAttribute('uv', new T.InterleavedBufferAttribute(halves, 2, 6, true))
      g.setAttribute('skinIndex', new T.InterleavedBufferAttribute(bytes, 4, 16, false))
      g.setAttribute('skinWeight', new T.InterleavedBufferAttribute(bytes, 4, 20, true))
      return g
    })
    forms.set(name, { ...f, name, levels })
  }
  return forms
}

export async function loadModel(name: string, renderer: T.WebGLRenderer, light: ActorLight, small: boolean): Promise<Model> {
  const [{ MeshoptDecoder }, { KTX2Loader }, file] = await Promise.all([
    import('three/addons/libs/meshopt_decoder.module.js'),
    import('three/addons/loaders/KTX2Loader.js'),
    fetch(base() + name + '.bin').then((r) => {
      if (!r.ok) throw Error(name + '.bin: ' + r.status)
      return r.arrayBuffer()
    }),
  ])
  await MeshoptDecoder.ready
  const forms = readForms(file, MeshoptDecoder)
  free(new Uint8Array(file))
  loader ??= new KTX2Loader()
    .setTranscoderPath(import.meta.env.BASE_URL + 'basis/')
    .setWorkerLimit(1)
    .detectSupport(renderer)
  const unpacking = loader
  const sheet = async (file: string, colour: boolean) => {
    const r = await fetch(base() + file + '.ktx2')
    if (!r.ok) throw Error(file + ': ' + r.status)
    const picture = await r.arrayBuffer()
    // A phone never sees the largest level at its size; don't unpack it.
    const large = small && new DataView(picture).getUint32(20, true) > 1024
    const t = await new Promise<T.CompressedTexture>((done, fail) =>
      unpacking.parse(large ? dropTopLevel(picture) : picture, done, fail)
    )
    t.colorSpace = colour ? T.SRGBColorSpace : T.NoColorSpace
    t.anisotropy = small ? 2 : 8
    return dropAfterUpload(t)
  }
  detail.value ??= plainDetail()
  detailLoading ??= sheet('flesh-detail', false).then(
    (t) => {
      t.wrapS = t.wrapT = T.RepeatWrapping
      detail.value = t
    },
    () => {}
  )
  await detailLoading
  const sheets = new Map<string, { map: T.Texture; normalMap: T.Texture; detail: typeof detail }>()
  for (const form of forms.keys()) {
    const [map, normalMap] = await Promise.all([sheet(`${name}-${form}-color`, true), sheet(`${name}-${form}-normal`, false)])
    sheets.set(form, { map, normalMap, detail })
  }
  // Kept for the next creature: a browser drops a shader nothing uses, and
  // making it again as one comes round a corner would stop the picture.
  const spare = new Map<string, Skin[]>()
  return {
    forms,
    dress: (form) => {
      const skin = spare.get(form)?.pop() ?? flesh(sheets.get(form)!, light, forms.get(form)!.pores)
      skin.uniforms.wound.value.fill(0)
      for (const k of ['gone', 'wet', 'drained', 'pulse'] as const) skin.uniforms[k].value = 0
      skin.uniforms.lit.value.setRGB(0, 0, 0)
      skin.uniforms.breath.value.set(0, 0)
      return skin
    },
    undress: (form, skin) => {
      const list = spare.get(form)
      if (list) list.push(skin)
      else spare.set(form, [skin])
    },
  }
}
