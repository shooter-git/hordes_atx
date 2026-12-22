import * as T from 'three'
import type { ActorLight } from './actorLight'
import { dropAfterUpload, dropTopLevel } from './device'
import { free } from './free'

// The infected up close: thirteen bodies sculpted, dressed, draped and painted
// by pipeline/infected (docs/infected.md), on the skeleton src/horde.ts poses.
// Each look is one body in its own dyes. Until the files arrive,
// and in Node, src/horde.ts builds its simpler bodies in code.

type Dyes = { body: string; top?: number; bottom?: number; hair: number; kit?: number; skin?: number }
// In the order of src/horde.ts's looks: twelve passers-by, then a patient, a
// paramedic, a police officer, road crew, a student, an office worker, a line
// cook, a jogger, a firefighter, a nurse, a musician and a guardsman.
const wardrobe: Dyes[] = [
  { body: 'hoodie', top: 0x6b2f2a, bottom: 0x2f3f52, hair: 0x2c211b },
  { body: 'tee', top: 0x2f4f50, bottom: 0x23262c, hair: 0x1b1614 },
  { body: 'polo', top: 0x7e6a44, bottom: 0x4a4636, hair: 0x2a211b },
  { body: 'worker', top: 0x34465c, bottom: 0x3a3830, hair: 0x2c2724, kit: 0xd2601a },
  { body: 'tee', top: 0x702a28, bottom: 0x2f3e55, hair: 0x4a2f1e, skin: 0xe8e4d8 },
  { body: 'starved', bottom: 0x3b3a34, hair: 0x4a443c },
  { body: 'hoodie', top: 0x3a3942, bottom: 0x2b2d33, hair: 0x231b17, skin: 0xe6dfd0 },
  { body: 'runner', top: 0x6d3c66, bottom: 0x24262b, hair: 0x32241c },
  { body: 'polo', top: 0x27435e, bottom: 0x3f3c33, hair: 0x1c1816, skin: 0xe4e2dc },
  { body: 'office', top: 0xa9a694, bottom: 0x2d2c30, hair: 0x6d675e },
  { body: 'office', top: 0x5f7684, bottom: 0x3a3831, hair: 0x4c4640, skin: 0xe2dfd2 },
  { body: 'starved', bottom: 0x2e3c50, hair: 0x2a211b, skin: 0xdfd8c8 },
  { body: 'scrubs', top: 0x86a0ad, bottom: 0x7d97a5, hair: 0x201a17 },
  { body: 'worker', top: 0x1d2839, bottom: 0x1a2130, hair: 0x1d1a17, kit: 0xb9c22c },
  { body: 'officer', top: 0x1a2233, bottom: 0x161c2a, hair: 0x1a1715 },
  { body: 'worker', top: 0x59513d, bottom: 0x35445a, hair: 0x33302c, kit: 0xe0641a },
  { body: 'hoodie', top: 0xa04a0c, bottom: 0x5d5340, hair: 0x4f3626 },
  { body: 'office', top: 0xc2c0b4, bottom: 0x1f2024, hair: 0x37302a },
  { body: 'polo', top: 0xbdb9ac, bottom: 0x242424, hair: 0x1c1916, skin: 0xe8e0d6 },
  { body: 'runner', top: 0x9cb52c, bottom: 0x17181b, hair: 0x5c462f },
  { body: 'turnout', top: 0x7c6a3c, bottom: 0x74633a, hair: 0x26201b },
  { body: 'scrubs', top: 0x2b727a, bottom: 0x28696f, hair: 0x2f241c },
  { body: 'tee', top: 0x25262c, bottom: 0x1b1d22, hair: 0x54201c, skin: 0xe0dcd4 },
  { body: 'guard', hair: 0x241e1a },
  // Posted: a Travis County deputy and a state trooper (src/posts.ts).
  { body: 'deputy', top: 0xb49c72, bottom: 0x1c1d20, hair: 0x241c17 },
  { body: 'trooper', top: 0xb39a70, bottom: 0x665d57, hair: 0x54504a },
]
export const sculptedLooks = wardrobe.length

const dyeOf: Record<string, keyof Dyes> = { top: 'top', collar: 'top', bottom: 'bottom', hair: 'hair', hivis: 'kit', hardhat: 'kit', head: 'skin', skin: 'skin', hands: 'skin' }

type Level = { vertices: number; indices: number; v: [number, number]; i: [number, number] }
type Entry = { shoulder: number; parts: string[]; full: Level; less: Level }
type Body = Entry & { geometry: T.BufferGeometry; part: Uint8Array; material: T.MeshStandardMaterial }

const bodies = new Map<string, Body>()
let loading: Promise<boolean> | undefined
const base = () => new URL('models/infected/', new URL(import.meta.env.BASE_URL, document.baseURI)).href

export const infectedReady = () => bodies.size > 0

/** Fetch the bodies and their sheets. False when they can't be had. */
export function loadInfected(renderer: T.WebGLRenderer, light: ActorLight, small: boolean) {
  if (typeof document === 'undefined') return Promise.resolve(false)
  loading ??= fetchBodies(renderer, light, small).catch((e) => {
    console.warn('The sculpted infected failed to load', e)
    loading = undefined
    return false
  })
  return loading
}

async function fetchBodies(renderer: T.WebGLRenderer, light: ActorLight, small: boolean) {
  const [{ MeshoptDecoder }, { KTX2Loader }, file] = await Promise.all([
    import('three/addons/libs/meshopt_decoder.module.js'),
    import('three/addons/loaders/KTX2Loader.js'),
    fetch(base() + 'infected.bin').then((r) => {
      if (!r.ok) throw Error('infected.bin: ' + r.status)
      return r.arrayBuffer()
    }),
  ])
  await MeshoptDecoder.ready
  const data = readBodies(file, small, MeshoptDecoder)
  free(new Uint8Array(file))
  const loader = new KTX2Loader()
    .setTranscoderPath(import.meta.env.BASE_URL + 'basis/')
    .setWorkerLimit(1)
    .detectSupport(renderer)
  const sheet = async (name: string, colour: boolean) => {
    const r = await fetch(base() + name + '.ktx2')
    if (!r.ok) throw Error(name + ': ' + r.status)
    const file = await r.arrayBuffer()
    // A phone never sees the largest level at its size; don't unpack it.
    const t = await new Promise<T.CompressedTexture>((done, fail) =>
      loader.parse(small ? dropTopLevel(file) : file, done, fail)
    )
    t.colorSpace = colour ? T.SRGBColorSpace : T.NoColorSpace
    t.anisotropy = small ? 2 : 8
    return dropAfterUpload(t)
  }
  const made: [string, Body][] = []
  // One body at a time: the transcoder's worker takes one sheet anyway.
  for (const [name, d] of data) {
    const [map, normalMap] = await Promise.all([sheet(name + '-color', true), sheet(name + '-normal', false)])
    const material = new T.MeshStandardMaterial({ vertexColors: true, map, normalMap, metalness: 0 })
    // The sheets' first row is their top, which turns the relief's green over.
    material.normalScale.set(1, -1)
    light.sculpt(material)
    made.push([name, { ...d, material }])
  }
  loader.dispose()
  for (const [name, b] of made) bodies.set(name, b)
  return true
}

type Decoder = { decodeGltfBuffer(target: Uint8Array, count: number, size: number, source: Uint8Array, mode: string): void }

/** Unpack infected.bin (pipeline/infected/pack.mjs). */
export function readBodies(file: ArrayBuffer, small: boolean, decoder: Decoder) {
  const size = new DataView(file).getUint32(0, true)
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, size))) as {
    stride: number
    scale: number
    bodies: Record<string, Entry>
  }
  const at = ([offset, length]: [number, number]) => new Uint8Array(file, 4 + size + offset, length)
  const out = new Map<string, Omit<Body, 'material'>>()
  for (const [name, b] of Object.entries(head.bodies)) {
    const level = small ? b.less : b.full
    const n = level.vertices
    const raw = new Uint8Array(n * head.stride)
    decoder.decodeGltfBuffer(raw, n, head.stride, at(level.v), 'ATTRIBUTES')
    const wide = n < 65536 ? 2 : 4
    const index = new Uint8Array(level.indices * wide)
    decoder.decodeGltfBuffer(index, level.indices, wide, at(level.i), 'TRIANGLES')
    const v = new DataView(raw.buffer)
    // Floats for positions: the contact solver and falling bodies read them.
    const position = new Float32Array(n * 3),
      normal = new Int8Array(n * 4),
      uv = new Uint16Array(n * 2),
      joint = new Uint8Array(n * 4),
      weight = new Uint8Array(n * 4),
      part = new Uint8Array(n)
    for (let i = 0; i < n; i++) {
      const o = i * head.stride
      for (let a = 0; a < 3; a++) position[i * 3 + a] = v.getInt16(o + a * 2, true) * head.scale
      part[i] = v.getUint16(o + 6, true)
      for (let a = 0; a < 4; a++) {
        if (a < 3) normal[i * 4 + a] = v.getInt8(o + 8 + a)
        joint[i * 4 + a] = raw[o + 16 + a]
        weight[i * 4 + a] = raw[o + 20 + a]
      }
      uv[i * 2] = v.getUint16(o + 12, true)
      uv[i * 2 + 1] = v.getUint16(o + 14, true)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(position, 3))
    g.setAttribute('normal', new T.BufferAttribute(normal, 4, true))
    g.setAttribute('uv', new T.BufferAttribute(uv, 2, true))
    g.setAttribute('skinIndex', new T.BufferAttribute(joint, 4))
    g.setAttribute('skinWeight', new T.BufferAttribute(weight, 4, true))
    g.setIndex(new T.BufferAttribute(wide === 2 ? new Uint16Array(index.buffer) : new Uint32Array(index.buffer), 1))
    free(raw)
    out.set(name, { ...b, geometry: g, part })
  }
  return out
}

// The bones pose() moves, in its order, then the bodies' own: jaw, hands, fingers.
export const extraBones = { jaw: 13, hands: [14, 15], fingers: [16, 17] } as const
export function sculptedBones(shoulder: number) {
  const bones: T.Bone[] = []
  const joint = (parent: number, x: number, y: number, z: number) => {
    const b = new T.Bone()
    b.position.set(x, y, z)
    if (parent >= 0) bones[parent].add(b)
    bones.push(b)
  }
  joint(-1, 0, 0.9, 0)
  joint(0, 0, 0.04, 0)
  joint(1, 0, 0.54, 0)
  for (const s of [-1, 1]) {
    joint(1, shoulder * s, 0.425, 0)
    joint(bones.length - 1, 0.036 * s, -0.292, 0)
    joint(0, 0.099 * s, -0.03, 0)
    joint(bones.length - 1, 0, -0.4, 0)
  }
  joint(6, 0, -0.383, 0)
  joint(10, 0, -0.383, 0)
  joint(2, 0, 0.128, -0.006)
  for (const [s, forearm] of [
    [-1, 4],
    [1, 8],
  ])
    joint(forearm, 0.004 * s, -0.245, -0.012)
  joint(14, -0.002, -0.08, -0.004)
  joint(15, 0.002, -0.08, -0.004)
  return bones
}

const shade = new T.Color(),
  faded = new T.Color()
/** A new skinned body in one look's dyes, or nothing before the files arrive. */
export function sculpted(look: number) {
  const dyes = wardrobe[look % wardrobe.length]
  const b = bodies.get(dyes.body)
  if (!b) return
  const g = new T.BufferGeometry()
  for (const [name, a] of Object.entries(b.geometry.attributes)) g.setAttribute(name, a)
  g.setIndex(b.geometry.index)
  // Linear dyes in 16 bits: 8 would band the dark ones.
  const table = b.parts.map((p) => {
    const hex = dyes[dyeOf[p]] as number | undefined
    shade.setHex(hex ?? 0xffffff)
    // Months outdoors have faded every dye toward the dust.
    if (hex !== undefined && dyeOf[p] !== 'skin') shade.lerp(faded.setScalar(0.3 * shade.r + 0.59 * shade.g + 0.11 * shade.b), 0.28)
    return [shade.r, shade.g, shade.b].map((c) => Math.round(c * 65535))
  })
  const color = new Uint16Array(b.part.length * 3)
  for (let i = 0; i < b.part.length; i++) color.set(table[b.part[i]], i * 3)
  g.setAttribute('color', new T.BufferAttribute(color, 3, true))
  const mesh = new T.SkinnedMesh(g, b.material)
  const bones = sculptedBones(b.shoulder)
  mesh.add(bones[0])
  mesh.updateMatrixWorld(true)
  mesh.bind(new T.Skeleton(bones))
  mesh.frustumCulled = false
  mesh.castShadow = mesh.receiveShadow = true
  mesh.userData.sculpted = true
  return mesh
}

/**
 * Jaw, wrists and fingers, which only these bodies have, and a bearing of
 * each one's own: a dead arm, a hunch, a broken neck, arms held out. Hips and
 * legs stay as the contact solver left them.
 */
export function gesture(bones: T.Bone[], seed: number, breath: number, open: number, swipe: number, dead: boolean, crawl: boolean) {
  if (!dead && !crawl) {
    const own = (seed * 97) % 1,
      calm = 1 - swipe
    bones[2].rotation.z += (own - 0.5) * 0.75 * calm
    if (own < 0.32) {
      // One arm hangs, swinging with the step.
      const i = own < 0.16 ? 3 : 7
      bones[i].rotation.x *= 1 - 0.85 * calm
      bones[i + 1].rotation.x *= 1 - 0.8 * calm
      bones[1].rotation.z += (i === 3 ? 0.11 : -0.11) * calm
    } else if (own < 0.55) {
      // Bent double, head craned up at you.
      bones[1].rotation.x -= 0.3 * calm
      bones[2].rotation.x += 0.34 * calm
      for (const i of [3, 7]) bones[i].rotation.x += 0.12 * calm
    } else if (own < 0.75) {
      // Reaching out ahead.
      for (const i of [3, 7]) {
        bones[i].rotation.x += (0.62 + 0.12 * Math.sin(breath * 0.8 + i)) * calm
        bones[i + 1].rotation.x *= 1 - 0.55 * calm
      }
    }
  }
  bones[extraBones.jaw].rotation.set(-0.05 - 0.36 * open, 0, 0.05 * Math.sin(seed * 40))
  for (let j = 0; j < 2; j++) {
    const s = j ? 1 : -1
    const own = Math.sin(seed * 61 + j * 2.4)
    const twitch = dead ? 0 : Math.max(0, Math.sin(breath * (0.9 + 0.5 * seed) + own * 3)) ** 6
    // How far the arm is raised decides how the hand hangs from it.
    const raised = T.MathUtils.clamp((bones[3 + 4 * j].rotation.x + bones[4 + 4 * j].rotation.x) / 1.7, 0, 1)
    bones[extraBones.hands[j]].rotation.set(
      crawl ? 0 : -0.42 * raised * (0.6 + 0.4 * own) + 0.35 * swipe,
      crawl ? 0 : -s * raised * (0.9 + 0.35 * own),
      -s * (0.06 + 0.08 * own)
    )
    bones[extraBones.fingers[j]].rotation.set(0, 0, -s * (0.18 + 0.32 * own + 0.45 * twitch - 0.75 * swipe))
  }
}
