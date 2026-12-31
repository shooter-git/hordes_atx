import * as T from 'three'
import { dyeTexel, forces, hookTexel, ownTexel, parts, type ActorLight } from './actorLight'
import { drawEmblems } from './emblems'
import { drawInsignia } from './insignia'
import { milky, type Wreck } from './wreck'
import { free } from './free'
import { download, sheet as unpack, unpacker } from './sheets'

// The infected up close: thirteen bodies sculpted, dressed, draped and painted
// by pipeline/infected (docs/infected.md), on the skeleton src/horde.ts poses.
// Each look is one body in its own dyes. Until the files arrive,
// and in Node, src/horde.ts builds its simpler bodies in code.

type Dyes = { body: string; top?: number; bottom?: number; hair: number; kit?: number; skin?: number; force?: Force }
// In the order of src/horde.ts's looks: twelve passers-by, then a patient, a
// paramedic, a police officer, road crew, a student, an office worker, a line
// cook, a jogger, a firefighter, a nurse, a musician and a guardsman.
const wardrobe: Dyes[] = [
  { body: 'hoodie', top: 0x6b2f2a, bottom: 0x2f3f52, hair: 0x2c211b },
  { body: 'tee', top: 0x2f4f50, bottom: 0x23262c, hair: 0x1b1614 },
  { body: 'polo', top: 0x7e6a44, bottom: 0x4a4636, hair: 0x2a211b },
  { body: 'worker', top: 0x34465c, bottom: 0x3a3830, hair: 0x2c2724, kit: 0x9c4a1a },
  { body: 'tee', top: 0x702a28, bottom: 0x2f3e55, hair: 0x4a2f1e, skin: 0xe8e4d8 },
  { body: 'starved', bottom: 0x3b3a34, hair: 0x4a443c },
  { body: 'hoodie', top: 0x3a3942, bottom: 0x2b2d33, hair: 0x231b17, skin: 0xe6dfd0 },
  { body: 'runner', top: 0x6d3c66, bottom: 0x24262b, hair: 0x32241c },
  { body: 'polo', top: 0x27435e, bottom: 0x3f3c33, hair: 0x1c1816, skin: 0xe4e2dc },
  { body: 'office', top: 0x8d8977, bottom: 0x2d2c30, hair: 0x6d675e },
  { body: 'office', top: 0x5f7684, bottom: 0x3a3831, hair: 0x4c4640, skin: 0xe2dfd2 },
  { body: 'starved', bottom: 0x2e3c50, hair: 0x2a211b, skin: 0xdfd8c8 },
  { body: 'scrubs', top: 0x86a0ad, bottom: 0x7d97a5, hair: 0x201a17 },
  { body: 'worker', top: 0x1d2839, bottom: 0x1a2130, hair: 0x1d1a17, kit: 0x878d2a },
  { body: 'officer', top: 0x1a2134, bottom: 0x182030, hair: 0x1a1715, force: 'city' },
  { body: 'worker', top: 0x59513d, bottom: 0x35445a, hair: 0x33302c, kit: 0xa8521c },
  { body: 'hoodie', top: 0x6e3f1e, bottom: 0x4f4838, hair: 0x4f3626 },
  { body: 'office', top: 0x9c988a, bottom: 0x1f2024, hair: 0x37302a },
  { body: 'polo', top: 0x96917f, bottom: 0x242424, hair: 0x1c1916, skin: 0xe8e0d6 },
  { body: 'runner', top: 0x66702e, bottom: 0x17181b, hair: 0x5c462f },
  { body: 'turnout', top: 0x7c6a3c, bottom: 0x74633a, hair: 0x26201b },
  { body: 'scrubs', top: 0x2b727a, bottom: 0x28696f, hair: 0x2f241c },
  { body: 'tee', top: 0x25262c, bottom: 0x1b1d22, hair: 0x54201c, skin: 0xe0dcd4 },
  { body: 'guard', hair: 0x241e1a },
  // Posted: a county deputy and a state trooper (src/posts.ts).
  { body: 'deputy', top: 0x8e7e68, bottom: 0x17181c, hair: 0x241c17, force: 'county' },
  // Pale felt is what a trooper wears with long sleeves and a tie.
  { body: 'trooper', top: 0x957f63, bottom: 0x72645f, hair: 0x54504a, kit: 0xcdbfa9, force: 'state' },
  // The university's police, in the trooper's body and sheets: all navy, open at
  // the collar, under a black western hat (`forces` in src/actorLight.ts).
  { body: 'trooper', top: 0x1c2846, bottom: 0x19223e, hair: 0x2a211b, kit: 0x34363b, force: 'campus' },
]
export const sculptedLooks = wardrobe.length
export const bodyOf = (look: number) => wardrobe[look].body
// Those whose sleeves end above the elbow.
const sleeved = new Set(['tee', 'polo', 'scrubs', 'officer', 'runner', 'deputy'])

// Which of the shader's parts each of a body's is; the rest is kit it never dyes.
const partOf: Record<string, number> = {
  top: parts.cloth, collar: parts.cloth, bottom: parts.cloth, skin: parts.skin, head: parts.head, hands: parts.hands,
  upper: parts.mouth, lower: parts.mouth, eyes: parts.eyes, hair: parts.hair, hivis: parts.dyedKit, hardhat: parts.dyedKit,
}
const dyeOf: Record<string, keyof Dyes> = { top: 'top', collar: 'top', bottom: 'bottom', hair: 'hair', hivis: 'kit', hardhat: 'kit', hat: 'kit', head: 'skin', skin: 'skin', hands: 'skin' }

// What the four forces carry, by what it is made of: a colour, and how rough. The
// city's camera is charcoal, a little lighter than the vest behind it; the
// rest is black.
const gear: Record<string, [number, number]> = {
  shell: [0x2d2e32, 0.6], case: [0x26272a, 0.55], rubber: [0x1f2023, 0.52], glass: [0x050507, 0.14], pale: [0x85868a, 0.42],
  alarm: [0xb8451f, 0.5], screen: [0x3a463b, 0.3], pouch: [0x16171c, 0.94], cord: [0x1b1b1e, 0.65], wire: [0x131316, 0.65],
  leather: [0x17171a, 0.44], lamp: [0x2c0e0d, 0.3],
}
// What turns a little about where it hangs, by the body.
const turned: Record<string, number> = { camera: parts.lens, slab: parts.lens, microphone: parts.speaker }

type Level = { vertices: number; indices: number; v: [number, number]; i: [number, number] }
type Force = keyof typeof forces
/**
 * A thing worn: the bone it hangs from, unless it has its own, how it is moved
 * from where it was built, and how each body's own number turns it (`turning` in
 * pipeline/infected/gear.mjs). `shy`: the arm it turns away from as that is
 * raised, and how far. `by`: only the one of two forces in this body.
 */
type Worn = { thing: string; by?: Force; bone?: number; move?: number[]; turn?: number[]; shy?: [arm: number, angle: number] }
type Entry = { shoulder: number; parts: string[]; full: Level & { wears?: Worn[] }; less: Level & { wears?: Worn[] } }
type Run = [first: number, count: number]
// `bare`: how many corners are the body's own; what it wears comes after them.
// `drawn`: the run of the index that a force is made of, where that isn't all of it.
type Body = Entry & { geometry: T.BufferGeometry; part: Uint8Array; wears: Worn[]; bare: number; drawn: { [force: string]: Run }; material: T.MeshStandardMaterial }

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
  const [{ MeshoptDecoder }, loader, file] = await Promise.all([
    import('three/addons/libs/meshopt_decoder.module.js'),
    unpacker(renderer),
    download(base() + 'infected.bin'),
    // The font its letters are in has come by the time the first is drawn.
    drawEmblems().then(drawInsignia),
  ])
  await MeshoptDecoder.ready
  const data = readBodies(file, small, MeshoptDecoder)
  free(new Uint8Array(file))
  const sheet = (name: string, colour: boolean) => unpack(loader, base() + name + '.ktx2', colour, small)
  const made: [string, Body][] = []
  // One body at a time: the transcoder's worker takes one sheet anyway.
  for (const [name, d] of data) {
    const [map, normalMap] = await Promise.all([sheet(name + '-color', true), sheet(name + '-normal', false)])
    const material = new T.MeshStandardMaterial({ map, normalMap, metalness: 0 })
    // The sheets' first row is their top, which turns the relief's green over.
    material.normalScale.set(1, -1)
    light.sculpt(material, small)
    made.push([name, { ...d, material }])
  }
  loader.dispose()
  furnish(made)
  return true
}
/** Takes the bodies into use, each in its material: from here on `sculpted` makes them. */
export const furnish = (made: Iterable<[string, Body]>) => {
  for (const [name, b] of made) bodies.set(name, b)
}

export type Bodies = ReturnType<typeof readBodies>
type Decoder = { decodeGltfBuffer(target: Uint8Array, count: number, size: number, source: Uint8Array, mode: string): void }

type Corners = { position: Float32Array; normal: Int8Array; uv: Uint16Array; joint: Uint8Array; weight: Uint8Array; part: Uint8Array }
// These two go over every corner of every body while the menu waits. Written as
// closures inside readBodies they took a phone more than twice as long.
/** Spreads one piece's corners out from `i` on, its parts numbered from `parted`, on its own bones or all on `bone`. */
function spread({ position, normal, uv, joint, weight, part }: Corners, i: number, raw: Uint8Array, stride: number, scale: number, parted: number, bone = -1) {
  const v = new DataView(raw.buffer)
  for (let o = 0; o < raw.length; o += stride, i++) {
    for (let a = 0; a < 3; a++) position[i * 3 + a] = v.getInt16(o + a * 2, true) * scale
    part[i] = v.getUint16(o + 6, true) + parted
    for (let a = 0; a < 4; a++) {
      normal[i * 4 + a] = a < 3 ? v.getInt8(o + 8 + a) : part[i]
      joint[i * 4 + a] = a || bone < 0 ? raw[o + 16 + a] : bone
      weight[i * 4 + a] = raw[o + 20 + a]
    }
    uv[i * 2] = v.getUint16(o + 12, true)
    uv[i * 2 + 1] = v.getUint16(o + 14, true)
  }
}
/** Copies a list of corners to `at`, each further on by `by`, and says where the next goes. */
function append(index: Uint16Array | Uint32Array, at: number, list: Uint16Array | Uint32Array, by: number) {
  for (let j = 0; j < list.length; j++) index[at + j] = list[j] + by
  return at + list.length
}

/** Unpack infected.bin (pipeline/infected/pack.mjs). */
export function readBodies(file: ArrayBuffer, small: boolean, decoder: Decoder) {
  const size = new DataView(file).getUint32(0, true)
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, size))) as {
    stride: number
    scale: number
    // Not in a file that a browser kept from before anyone carried anything.
    materials?: string[]
    things?: Record<string, { full: Level; less: Level }>
    bodies: Record<string, Entry>
  }
  const at = ([offset, length]: [number, number]) => new Uint8Array(file, 4 + size + offset, length)
  const unpacked = (level: Level) => {
    const raw = new Uint8Array(level.vertices * head.stride)
    decoder.decodeGltfBuffer(raw, level.vertices, head.stride, at(level.v), 'ATTRIBUTES')
    const wide = level.vertices < 65536 ? 2 : 4
    const index = new Uint8Array(level.indices * wide)
    decoder.decodeGltfBuffer(index, level.indices, wide, at(level.i), 'TRIANGLES')
    return { raw, index: wide === 2 ? new Uint16Array(index.buffer) : new Uint32Array(index.buffer) }
  }
  const which = small ? 'less' : 'full'
  const things = new Map(Object.entries(head.things ?? {}).map(([name, levels]) => [name, unpacked(levels[which])]))
  const p = new T.Vector3(),
    move = new T.Matrix4()
  const out = new Map<string, Omit<Body, 'material'>>()
  for (const [name, b] of Object.entries(head.bodies)) {
    const wears = b[which].wears ?? []
    // The body and what everybody in it wears, then what only one force does.
    const pieces: (ReturnType<typeof unpacked> & Partial<Worn>)[] = [unpacked(b[which]), ...wears.map((w) => ({ ...w, ...things.get(w.thing)! }))]
    const n = pieces.reduce((sum, q) => sum + q.raw.length / head.stride, 0)
    // Floats for positions: the contact solver and falling bodies read them.
    const position = new Float32Array(n * 3),
      normal = new Int8Array(n * 4),
      uv = new Uint16Array(n * 2),
      joint = new Uint8Array(n * 4),
      weight = new Uint8Array(n * 4),
      part = new Uint8Array(n)
    const all = { position, normal, uv, joint, weight, part }
    let i = 0
    const first = pieces.map(({ raw, thing, bone, move: moved }) => {
      const start = i
      i += raw.length / head.stride
      spread(all, start, raw, head.stride, head.scale, thing ? b.parts.length : 0, bone)
      if (!moved) return start
      move.set(moved[0], moved[3], moved[6], moved[9], moved[1], moved[4], moved[7], moved[10], moved[2], moved[5], moved[8], moved[11], 0, 0, 0, 1)
      for (let k = start; k < i; k++) {
        p.fromArray(position, k * 3).applyMatrix4(move).toArray(position, k * 3)
        p.fromArray(normal, k * 4).transformDirection(move).multiplyScalar(127).round().toArray(normal, k * 4)
      }
      return start
    })
    // The one force's own first in the list and the other's last, so that each
    // draws one run of it with the body between.
    const own = [...new Set(wears.flatMap((w) => w.by ?? []))],
      order = pieces.map((q, k) => ({ k, turn: q.by ? (own.indexOf(q.by) ? 1 : -1) : 0 })).sort((x, y) => x.turn - y.turn)
    const total = pieces.reduce((sum, q) => sum + q.index.length, 0),
      index = n < 65536 ? new Uint16Array(total) : new Uint32Array(total),
      ends = [0, 0, 0]
    let to = 0
    for (const { k, turn } of order) {
      to = append(index, to, pieces[k].index, first[k])
      ends.fill(to, turn + 1)
    }
    const drawn: Body['drawn'] = own.length ? { [own[0]]: [0, ends[1]], [own[1]]: [ends[0], total - ends[0]] } : {}
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(position, 3))
    // Which part a corner belongs to rides in its normal's spare byte.
    const packed = new T.InterleavedBuffer(normal, 4)
    g.setAttribute('normal', new T.InterleavedBufferAttribute(packed, 3, 0, true))
    g.setAttribute('part', new T.InterleavedBufferAttribute(packed, 1, 3, true))
    g.setAttribute('uv', new T.BufferAttribute(uv, 2, true))
    g.setAttribute('skinIndex', new T.BufferAttribute(joint, 4))
    g.setAttribute('skinWeight', new T.BufferAttribute(weight, 4, true))
    g.setIndex(new T.BufferAttribute(index, 1))
    free(pieces[0].raw)
    out.set(name, { ...b, parts: wears.length ? [...b.parts, ...head.materials!.map((m) => 'gear-' + m)] : b.parts, wears, bare: first[1] ?? n, drawn, geometry: g, part })
  }
  for (const { raw } of things.values()) free(raw)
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
  // Of two forces in one body, each is drawn with its own things only.
  const mine = dyes.force && b.drawn[dyes.force]
  if (mine) g.setDrawRange(...mine)
  g.userData.bare = b.bare
  // Each part's dye, linear, and what it is made of, for the shader to look up.
  const table = b.parts.flatMap((p) => {
    const [carried, thing, stuff] = p.split('-')
    if (carried === 'gear') {
      const [hex, rough] = gear[stuff]
      shade.setHex(hex)
      return [shade.r, shade.g, shade.b, (stuff === 'cord' ? parts.cord : (turned[thing] ?? parts.gear)) + rough / 2]
    }
    // What closes a sleeve, a trouser leg or a waist from inside (pipeline/infected/under.mjs): black, and dull.
    if (p === 'inside') return [0.0015, 0.0015, 0.0015, parts.gear + 0.475]
    const hex = dyes[dyeOf[p]] as number | undefined
    shade.setHex(hex ?? 0xffffff)
    // Months outdoors have faded every dye toward the dust.
    if (hex !== undefined && dyeOf[p] !== 'skin') shade.lerp(faded.setScalar(0.3 * shade.r + 0.59 * shade.g + 0.11 * shade.b), 0.34)
    // The starved man has only his bare feet for shoes.
    const made = p === 'shoes' && dyes.body === 'starved' ? parts.skin : (partOf[p] ?? parts.kit)
    return [shade.r, shade.g, shade.b, !dyes.force ? made : p === 'tie' && dyes.force === 'campus' ? parts.none : made + forces[dyes.force]]
  })
  const mesh = new T.SkinnedMesh(g, b.material)
  const bones = sculptedBones(b.shoulder)
  mesh.add(bones[0])
  mesh.updateMatrixWorld(true)
  mesh.bind(new T.Skeleton(bones))
  mesh.frustumCulled = false
  mesh.castShadow = mesh.receiveShadow = true
  mesh.userData.sculpted = true
  mesh.userData.shoulder = b.shoulder
  mesh.userData.dyes = table
  // What turns on this one: the camera, then the microphone. Most have neither.
  const [lens, speaker] = [parts.lens, parts.speaker].map((kind) => b.wears.find((w) => turned[w.thing] === kind && (!w.by || w.by === dyes.force)))
  if (lens || speaker) mesh.userData.hooks = [...(lens?.turn ?? Array(8).fill(0)), ...(speaker?.turn ?? Array(8).fill(0)), ...(speaker?.shy ?? [0, 0])]
  mesh.userData.sleeved = sleeved.has(dyes.body)
  // A big man's face would go into his collar.
  mesh.userData.stout = dyes.body === 'polo' || dyes.body === 'turnout'
  own(mesh, (look * 0.381) % 1, 1)
  return mesh
}

// A body's own numbers, where its shader looks for them (src/actorLight.ts):
// a seed, how far it is drained, its eyes, and what it has lost with how fresh
// its blood is behind the point; how thin its arms are, where they hang,
// whether they come out of short sleeves, and how warm it is (src/thermal.ts).
function own(mesh: T.SkinnedMesh, seed: number, thin: number, lost = 0, warm = 0) {
  const { skeleton } = mesh
  if (!skeleton.boneTexture) {
    skeleton.computeBoneTexture()
    skeleton.boneMatrices!.set(mesh.userData.dyes as number[], dyeTexel * 4)
    if (mesh.userData.hooks) skeleton.boneMatrices!.set(mesh.userData.hooks as number[], hookTexel * 4)
  }
  const to = skeleton.boneMatrices!,
    o = ownTexel * 4,
    part = (k: number) => (seed * k) % 1
  to[o] = seed
  to[o + 1] = 0.45 + 0.29 * part(13.7)
  to[o + 2] = [0, 0.6, 0.9][milky(seed)]
  to[o + 3] = lost + 0.25 + 0.7 * part(47.9)
  to[o + 4] = thin
  to[o + 5] = mesh.userData.shoulder
  to[o + 6] = mesh.userData.sleeved ? 1 : 0
  to[o + 7] = warm
}

// The bones each loss takes, in the order of its bits.
const lostBones = [4, 8, 6, 10, 5, 9, 14, 15]
const nothing = 0.001
/**
 * Puts one body's wreck (src/wreck.ts) over its pose: how the head, trunk
 * and shoulders hang, what is missing, and the numbers its shader reads. The
 * near set's meshes change owners as the crowd moves, so everything is set
 * every frame. `calm` is how little of the body an attack has, or kneeling or
 * climbing. Hips and legs stay as the contact solver left them, and a crawler
 * flat on the ground. `stands`: on its feet, which may be turned out. `warm`:
 * how warm it is.
 */
export function wear(mesh: T.SkinnedMesh, b: Wreck, breath: number, calm: number, crawl: boolean, stands = true, warm = 0) {
  const { bones } = mesh.skeleton
  own(mesh, b.seed, crawl ? 1 : b.thin, b.lost, warm)
  for (let k = 0; k < lostBones.length; k++) bones[lostBones[k]].scale.setScalar(b.lost & (1 << k) ? nothing : 1)
  bones[2].scale.set(b.skull[0], b.skull[1], b.skull[2])
  const k = crawl ? 0 : calm
  bones[2].position.set(0, 0.54 - b.sink * k, -b.poke * k)
  for (let j = 0; j < 2; j++) {
    const arm = 3 + 4 * j
    bones[arm].position.y = 0.425 - b.drop[j] * k
    bones[arm + 1].position.y = -0.292 - (crawl ? 0 : b.reach[j])
    bones[arm + 1].rotation.z = 0
    bones[extraBones.hands[j]].position.y = -0.245 - (crawl ? 0 : b.reach[j] * 0.6)
  }
  bones[extraBones.jaw].rotation.x -= b.slack * calm
  bones[extraBones.jaw].rotation.z += b.skew * calm
  if (crawl) return
  const tilt = mesh.userData.stout ? T.MathUtils.clamp(b.tilt, -0.32, 0.32) : b.tilt
  // Some walks stoop already (src/gaits.ts): no back bends further than this.
  const room = b.bend < 0 ? T.MathUtils.clamp((bones[1].rotation.x + 0.67) / -b.bend, 0, 1) : 1
  bones[1].rotation.x += b.bend * room * calm
  bones[1].rotation.y += b.twist * calm
  bones[1].rotation.z += b.lean * calm
  bones[2].rotation.x += b.lift * room * calm
  bones[2].rotation.y += b.turn * calm
  bones[2].rotation.z += tilt * calm
  for (let j = 0; j < 2; j++) {
    const arm = 3 + 4 * j,
      s = j ? 1 : -1
    // A walk that turns this foot out itself has the say of it.
    const out = bones[11 + j].rotation.y
    if (stands) bones[11 + j].rotation.y = out - s * b.toes[j] * Math.max(0, 1 - Math.abs(out) / 0.5)
    // The arms of one bent double hang straight down from the shoulders.
    bones[arm].rotation.x -= b.bend * room * 0.6 * calm
    if (b.dead === j) {
      // One hangs, swinging with the step.
      bones[arm].rotation.x *= 1 - 0.85 * calm
      bones[arm + 1].rotation.x *= 1 - 0.8 * calm
    } else if (b.broken === j) {
      // One bends where it has no joint to.
      bones[arm].rotation.x *= 1 - 0.7 * calm
      bones[arm + 1].rotation.x *= 1 - 0.7 * calm
      bones[arm + 1].rotation.z = s * 0.72 * calm
    } else if (b.held) {
      // Held out ahead.
      bones[arm].rotation.x += (0.62 + 0.12 * Math.sin(breath * 0.8 + arm)) * calm
      bones[arm + 1].rotation.x *= 1 - 0.55 * calm
    }
  }
}

/**
 * Jaw, wrists and fingers, which only these bodies have. `swipe` is how much
 * of the body an attack has, `spread` how far it opens the fingers (below 0,
 * a fist).
 */
export function gesture(bones: T.Bone[], seed: number, breath: number, open: number, swipe: number, dead: boolean, crawl: boolean, spread = 1) {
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
    bones[extraBones.fingers[j]].rotation.set(0, 0, -s * (0.18 + 0.32 * own + 0.45 * twitch - 0.75 * swipe * spread))
  }
}
