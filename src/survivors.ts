import * as T from 'three'
import { berthOf, cabined, cushion } from './seating'
import { panesOf } from './fleetModel'
import { windowOf } from './windows'
import { nightLight, softEdge, type ActorLight } from './actorLight'
import { arsenal } from './arsenal'
import { armoury } from './arsenalShade'
import type { Carry } from './carry'
import type { Fit } from './fit'
import { free } from './free'
import { Gait, type Build } from './gait'
import { glove } from './gloves'
import { compacts, hip, Spring } from './handling'
import { Hands } from './hands'
import { eyeIn } from './openCraft'
import { personOf, trades, type Look } from './people'
import { download, sheet as unpack, unpacker } from './sheets'
import { thrown, weapons, type Player, type Sfx, type Vehicle } from './sim'
import { stance, styles } from './strikes'

// The other players, seen from outside: living people with the weapon they
// carry in both hands (docs/survivors.md). Fetched once somebody else is there.
//
// Six whole people come from pipeline/survivors, each with a skeleton of their
// own, and are dyed here. Their gloves, weapons and the handling of them are the
// first person's own, so every grip fits. What is new is the body between: feet
// that stay where they are put (src/gait.ts), arms and legs bent to reach what
// they hold and stand on, and a back, neck, eyes and lids that go along.

const { clamp, lerp, smoothstep } = T.MathUtils
type V3 = T.Vector3
const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)

// ---- Files ----
type Span = [offset: number, length: number]
type Level = { vertices: number; indices: number; /** Without what is on their back. */ bare: number; v: Span; i: Span }
type Entry = { parts: string[]; bones: [number, number, number][]; hands: [number, number, number][]; feet: number[]; full: Level; less: Level }
type File = { stride: number; scale: number; people: Entry[]; data: Uint8Array; decoder: Decoder }
type Decoder = {
  decodeGltfBuffer(target: Uint8Array, count: number, size: number, source: Uint8Array, mode: string, filter?: string): void
}
let kit: { file: File; material: T.MeshStandardMaterial } | undefined
let loading: Promise<boolean> | undefined
const base = () => new URL('models/survivors/', new URL(import.meta.env.BASE_URL, document.baseURI)).href

/** Open survivors.bin (pipeline/survivors/pack.mjs). Nobody is unpacked until they are met. */
export function readSurvivors(file: ArrayBuffer, decoder: Decoder): File {
  const size = new DataView(file).getUint32(0, true)
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, size))) as Omit<File, 'data' | 'decoder'>
  return { ...head, data: new Uint8Array(file, 4 + size), decoder }
}

export const survivorsReady = () => !!kit
export function loadSurvivors(renderer: T.WebGLRenderer, light: ActorLight, small: boolean) {
  if (typeof document === 'undefined') return Promise.resolve(false)
  loading ??= (async () => {
    const [{ MeshoptDecoder }, loader, bytes] = await Promise.all([import('three/addons/libs/meshopt_decoder.module.js'), unpacker(renderer), download(base() + 'survivors.bin')])
    await MeshoptDecoder.ready
    const file = readSurvivors(bytes, MeshoptDecoder)
    const map = await unpack(loader, base() + 'survivors-color.ktx2', true, small)
    const skins = await unpack(loader, base() + 'survivors-skin.ktx2', true, small)
    const normalMap = await unpack(loader, base() + 'survivors-normal.ktx2', false, small)
    loader.dispose()
    kit = { file, material: cloth(light, map, skins, normalMap) }
    return true
  })().catch((e) => {
    console.warn('The survivors failed to load', e)
    // Asked for again every frame somebody is there: wait before another try.
    setTimeout(() => (loading = undefined), 30000)
    return false
  })
  return loading
}
/** For benches and tests, which read the files themselves. */
export function useSurvivors(file: File, light: ActorLight, map: T.Texture | null = null, skins: T.Texture | null = null, normalMap: T.Texture | null = null) {
  built.clear()
  kit = { file, material: cloth(light, map, skins, normalMap) }
}

function cloth(light: ActorLight, map: T.Texture | null, skins: T.Texture | null, normalMap: T.Texture | null) {
  // Hems, cuffs and hair are one layer thick: both sides of them show.
  const mat = new T.MeshStandardMaterial({ vertexColors: true, map, normalMap, metalness: 0, side: T.DoubleSide, shadowSide: T.DoubleSide })
  mat.normalScale.set(1, -1)
  mat.customProgramCacheKey = () => 'survivors-v2'
  const skin = { value: skins }
  mat.onBeforeCompile = (s) => {
    light.lend(s.uniforms)
    s.uniforms.skins = skin
    s.vertexShader = 'attribute float kind;varying float vKind;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKind=kind;')
      // Webbing lies on cloth that folds under it: it wins by three centimetres.
      .replace('#include <project_vertex>', '#include <project_vertex>\nif(kind>3.5){vec4 nearer=projectionMatrix*(mvPosition+vec4(0.,0.,.03,0.));gl_Position.z=nearer.z/nearer.w*gl_Position.w;}')
    s.fragmentShader =
      'uniform sampler2D actorLamps,skins;uniform float actorNight;varying float vKind;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
// What a corner is: 0 cloth, 1 skin and eyes, 2 hair, 3 plain colour, 4 webbing.
#ifdef USE_MAP
if (vKind > 3.5) diffuseColor.rgb *= 2.;
else if (vKind > 2.5) diffuseColor.rgb = vec3(1.);
else if (vKind > 1.5) {
  // Locks are painted light on black, and the black is not there.
  if (sampledDiffuseColor.g < .14) discard;
  diffuseColor.rgb = vec3((max(sampledDiffuseColor.g,.46)-.17)*1.9);
} else if (vKind > .5) diffuseColor.rgb = texture2D(skins,vMapUv).rgb;
else diffuseColor.rgb *= 2.;
#endif
diffuseColor.rgb *= vColor.rgb;
diffuseColor.a = 1.;
`
        )
        .replace('#include <normal_fragment_maps>', 'vec3 unmarked = normal;\n#include <normal_fragment_maps>\nif (vKind > .5 && vKind < 3.5) normal = unmarked;')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vColor.a;')
        .replace('#include <opaque_fragment>', softEdge + nightLight)
  }
  return mat
}

// ---- One person's body ----
// What each part is made of and dyed with, and how rough it is.
const parts: Record<string, { kind: number; rough: number; dye?: (l: Look) => number }> = {
  skin: { kind: 1, rough: 0.55 },
  eyes: { kind: 1, rough: 0.12 },
  arms: { kind: 1, rough: 0.6 },
  hair: { kind: 2, rough: 0.72, dye: (l) => l.hair },
  top: { kind: 0, rough: 0.92, dye: (l) => l.dyes.top },
  under: { kind: 0, rough: 0.9, dye: (l) => l.dyes.under },
  bottom: { kind: 0, rough: 0.92, dye: (l) => l.dyes.bottom },
  boots: { kind: 0, rough: 0.6, dye: (l) => l.dyes.boots },
  hat: { kind: 0, rough: 0.9, dye: (l) => l.dyes.hat },
  webbing: { kind: 4, rough: 0.82, dye: (l) => l.dyes.webbing },
  pack: { kind: 0, rough: 0.9, dye: (l) => l.dyes.pack },
  metal: { kind: 3, rough: 0.38, dye: () => 0x6e6a62 },
  team: { kind: 3, rough: 0.7, dye: () => 0x28ccb9 },
}
/** Where each bone turns in the pose the body was made in, and what follows from it. */
type Rig = {
  at: V3[]
  off: V3[]
  hands: V3[]
  build: Build
  thigh: number
  shin: number
  upper: number
  fore: number
  /** Against a man of 1.77 m. */
  size: number
  /** The lowest edge of the pack, from the chest. */
  pack: V3
  rests: { thigh: T.Quaternion[]; shin: T.Quaternion[]; upper: T.Quaternion[]; fore: T.Quaternion[]; foot: T.Quaternion[]; collar: V3[] }
}
type Built = { near?: Mesh; far: Mesh; rig: Rig }
type Mesh = { geometry: T.BufferGeometry; whole: number; bare: number }
const built = new Map<string, Built>()
const tone = new T.Color(),
  grey = new T.Color()

// A cross on the back of the pack, laid over whatever bulges there: squares of
// a grid seven corners wide. One more scrap of the same body, so nothing more to draw.
const wide = 7,
  arm = 0.115
function cross(corner: (i: number) => V3, faces: ArrayLike<number>, middle: V3) {
  const at: V3[] = [],
    ray = new T.Ray(vec(), vec(0, 0, -1)),
    hit = vec(),
    cells: number[] = []
  const tris = Array.from({ length: faces.length / 3 }, (_, t) => [0, 1, 2].map((k) => corner(faces[t * 3 + k])))
  for (let i = 0; i < wide * wide; i++) {
    const c = vec(((i % wide) / 3 - 1) * arm + middle.x, (Math.floor(i / wide) / 3 - 1) * arm + middle.y, middle.z)
    ray.origin.copy(c).setZ(2)
    for (const [a, b, d] of tris) if (ray.intersectTriangle(a, b, d, false, hit)) c.z = Math.max(c.z, hit.z)
    c.z += 0.005
    at.push(c)
  }
  for (let y = 0; y < wide - 1; y++)
    for (let x = 0; x < wide - 1; x++) {
      if ((x < 2 || x > 3) && (y < 2 || y > 3)) continue
      const a = y * wide + x
      cells.push(a, a + 1, a + wide, a + 1, a + wide + 1, a + wide)
    }
  return { at, cells }
}

function unpacked(file: File, who: Entry, level: Level, look: Look, role = ''): Mesh {
  const trade = trades[role],
    sewn = trade?.cross === undefined ? 0 : wide * wide
  const n = level.vertices,
    all = n + sewn,
    raw = new Uint8Array(n * file.stride),
    index = new Uint8Array(level.indices * 2)
  const from = ([offset, length]: Span) => file.data.subarray(offset, offset + length)
  file.decoder.decodeGltfBuffer(raw, n, file.stride, from(level.v), 'ATTRIBUTES')
  file.decoder.decodeGltfBuffer(index, level.indices, 2, from(level.i), 'TRIANGLES')
  const v = new DataView(raw.buffer)
  const position = new Float32Array(all * 3),
    normal = new Int8Array(all * 4),
    uv = new Uint16Array(all * 2),
    joint = new Uint8Array(all * 4),
    weight = new Uint8Array(all * 4),
    color = new Uint16Array(all * 4),
    kind = new Uint8Array(all)
  const dyes = who.parts.map((name) => {
    const p = parts[name],
      hex = (name === 'pack' ? trade?.pack : undefined) ?? p.dye?.(look)
    tone.setHex(hex ?? 0xffffff)
    // Months outdoors have taken the edge off every dye.
    if (hex !== undefined && p.kind % 4 === 0) tone.lerp(grey.setScalar(0.3 * tone.r + 0.59 * tone.g + 0.11 * tone.b), 0.18)
    return [tone.r * 65535, tone.g * 65535, tone.b * 65535, p.rough * 65535, p.kind]
  })
  for (let i = 0; i < n; i++) {
    const o = i * file.stride,
      dye = dyes[v.getUint16(o + 6, true)]
    for (let a = 0; a < 3; a++) position[i * 3 + a] = v.getInt16(o + a * 2, true) * file.scale
    for (let a = 0; a < 4; a++) {
      if (a < 3) normal[i * 4 + a] = v.getInt8(o + 8 + a)
      joint[i * 4 + a] = raw[o + 16 + a]
      weight[i * 4 + a] = raw[o + 20 + a]
      color[i * 4 + a] = dye[a]
    }
    kind[i] = dye[4]
    uv[i * 2] = v.getUint16(o + 12, true)
    uv[i * 2 + 1] = v.getUint16(o + 14, true)
  }
  let faces = new Uint16Array(index.buffer)
  if (sewn) {
    const own = (i: number, name: string) => who.parts[v.getUint16(i * file.stride + 6, true)] === name,
      corner = (i: number) => vec().fromArray(position, i * 3)
    const back = [...faces.subarray(level.bare)],
      patch = new T.Box3().setFromPoints(back.filter((i) => own(i, 'team')).map(corner))
    const { at, cells } = cross(corner, back.filter((i) => own(i, 'pack')), patch.getCenter(vec()))
    tone.setHex(trade!.cross!)
    at.forEach((c, k) => {
      const i = n + k
      c.toArray(position, i * 3)
      normal.set([0, 0, 127, 0], i * 4)
      joint[i * 4] = 1
      weight[i * 4] = 255
      color.set([tone.r * 65535, tone.g * 65535, tone.b * 65535, 0.7 * 65535], i * 4)
      kind[i] = 3
    })
    faces = new Uint16Array([...faces, ...cells.map((i) => i + n)])
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(position, 3))
  g.setAttribute('normal', new T.BufferAttribute(normal, 4, true))
  g.setAttribute('uv', new T.BufferAttribute(uv, 2, true))
  g.setAttribute('skinIndex', new T.BufferAttribute(joint, 4))
  g.setAttribute('skinWeight', new T.BufferAttribute(weight, 4, true))
  g.setAttribute('color', new T.BufferAttribute(color, 4, true))
  g.setAttribute('kind', new T.BufferAttribute(kind, 1))
  g.setIndex(new T.BufferAttribute(faces, 1))
  free(raw)
  return { geometry: g, whole: faces.length, bare: level.bare }
}
function rigOf(e: Entry): Rig {
  const at = e.bones.map((b) => vec(...b)),
    hands = e.hands.map((b) => vec(...b)),
    off = at.map((p, i) => (parents[i] < 0 ? p.clone() : p.clone().sub(at[parents[i]])))
  const way = (a: V3, b: V3) => b.clone().sub(a).normalize(),
    far = (a: number, b: number) => at[a].distanceTo(at[b])
  const side = [0, 1],
    limb = (i: number) => 3 + 4 * i
  const ahead = vec(1, 0, 0)
  const elbow = side.map((i) => way(at[limb(i)], at[limb(i) + 1]).cross(way(at[limb(i) + 1], hands[i])).normalize())
  const [sole, ball, heel] = e.feet
  const thigh = far(9, 10),
    shin = far(10, 12)
  return {
    at, off, hands, thigh, shin,
    upper: far(7, 8),
    fore: at[8].distanceTo(hands[1]),
    size: (thigh + shin + sole) / 0.972,
    pack: vec(),
    build: { leg: thigh + shin, ankle: sole, ball, heel, half: at[9].x },
    rests: {
      thigh: side.map((i) => basis(way(at[5 + 4 * i], at[6 + 4 * i]), ahead, new T.Quaternion()).invert()),
      shin: side.map((i) => basis(way(at[6 + 4 * i], at[11 + i]), ahead, new T.Quaternion()).invert()),
      upper: side.map((i) => basis(way(at[limb(i)], at[limb(i) + 1]), elbow[i], new T.Quaternion()).invert()),
      fore: side.map((i) => basis(way(at[limb(i) + 1], hands[i]), elbow[i], new T.Quaternion()).invert()),
      foot: side.map((i) => {
        const d = off[18 + i]
        return new T.Quaternion().setFromAxisAngle(upward, Math.atan2(d.x, -d.z))
      }),
      collar: side.map((i) => off[3 + 4 * i].clone().normalize()),
    },
  }
}
function bodyFor(look: Look, small: boolean, role: string): Built {
  // A trade this version hasn't heard of looks like nothing in particular.
  if (!Object.hasOwn(trades, role)) role = ''
  const key = JSON.stringify([look.index, look.dyes, role])
  let b = built.get(key)
  const { file } = kit!,
    who = file.people[look.index]
  if (!b) {
    built.set(key, (b = { far: unpacked(file, who, who.less, look, role), rig: rigOf(who) }))
    const { geometry: g, bare, whole } = b.far,
      load = new T.Box3()
    for (let i = bare; i < whole; i++) load.expandByPoint(tmp.fromBufferAttribute(g.attributes.position, g.index!.getX(i)))
    b.rig.pack.set(0, load.min.y + 0.03, load.max.z - 0.03).sub(b.rig.at[1])
  }
  // Phones never draw the full one, and never unpack it.
  if (!small) b.near ??= unpacked(file, who, who.full, look, role)
  return b
}

// ---- Hands seen from outside ----
type Wrist = { at: V3; axis: V3 }
const sewn = new Map<string, T.BufferGeometry>()
// How many corners go round each piece of a glove, and how many rings it has
// (src/gloves.ts), then the rings worth keeping from a few steps away.
const lattice: [number, number, number[]][] = [
  [24, 11, [0, 2, 4, 6, 8, 10]],
  ...Array.from({ length: 4 }, (): [number, number, number[]] => [14, 16, [0, 2, 4, 6, 8, 10, 12, 14, 15]]),
  [22, 18, [0, 2, 4, 6, 8, 10, 12, 14, 16, 17]],
  [24, 14, [0, 1, 3, 7, 8, 9, 10, 13]],
]
/** The first person's glove with a quarter of its faces and without its sleeve. */
export function mitten(side: number, pose?: Carry, fit?: Fit) {
  const key = side + (fit ?? (pose ? JSON.stringify(pose) : ''))
  let g = sewn.get(key)
  if (g) return g
  const whole = glove(side, pose, fit)
  const from = whole.geometry,
    keep: number[] = [],
    index: number[] = []
  let first = 0
  const p = from.attributes.position
  const middle = (ring: number) => {
    const c = vec()
    for (let j = 0; j < 24; j++) c.add(vec().fromBufferAttribute(p, first + ring * 24 + j))
    return c.divideScalar(24)
  }
  let wrist: Wrist | undefined
  for (const [n, rings, kept] of lattice) {
    if (n === 24 && rings === 14) {
      const at = middle(3)
      wrist = { at, axis: middle(13).sub(at).normalize() }
    }
    const start = keep.length,
      m = n / 2
    for (const r of kept) for (let j = 0; j < n; j += 2) keep.push(first + r * n + j)
    const face = (a: number, b: number, c: number) => index.push(a, ...(side > 0 ? [b, c] : [c, b]))
    for (let r = 1; r < kept.length; r++)
      for (let j = 0; j < m; j++) {
        const a = start + (r - 1) * m + j,
          b = start + (r - 1) * m + ((j + 1) % m)
        face(a, b, a + m)
        face(b, b + m, a + m)
      }
    const end = start + (kept.length - 1) * m
    for (let j = 1; j < m - 1; j++) {
      face(start, start + j + 1, start + j)
      face(end, end + j, end + j + 1)
    }
    first += n * rings
  }
  g = new T.BufferGeometry()
  for (const [name, a] of Object.entries(from.attributes)) {
    const size = a.itemSize,
      out = new (a.array.constructor as Float32ArrayConstructor)(keep.length * size)
    keep.forEach((v, i) => {
      for (let k = 0; k < size; k++) out[i * size + k] = a.array[v * size + k]
    })
    g.setAttribute(name, new T.BufferAttribute(out, size, a.normalized))
  }
  g.setIndex(index)
  g.userData = { material: whole.material, wrist }
  from.dispose()
  sewn.set(key, g)
  return g
}
const wholes = new Map<string, T.BufferGeometry | undefined>()
// A weapon whose parts are not moving, in one piece: one draw, not five.
function whole(name: string) {
  const made = arsenal(name, 'low')
  if (!made) return
  let g = wholes.get(name)
  if (g) return g
  const parts = [...made.parts].filter(([k]) => !k.includes('/') && k !== 'loader').map(([, p]) => p)
  g = new T.BufferGeometry()
  const index: number[] = []
  let first = 0
  for (const p of parts) {
    for (const i of p.index!.array) index.push(first + i)
    first += p.attributes.position.count
  }
  for (const key of Object.keys(parts[0].attributes)) {
    const a = parts[0].attributes[key],
      out = new (a.array.constructor as Float32ArrayConstructor)(first * a.itemSize)
    let at = 0
    for (const p of parts) {
      out.set(p.attributes[key].array as Float32Array, at)
      at += p.attributes[key].array.length
    }
    g.setAttribute(key, new T.BufferAttribute(out, a.itemSize, a.normalized))
  }
  g.setIndex(index)
  wholes.set(name, g)
  return g
}

class Arms extends Hands {
  /** The weapon as a whole, while nothing on it moves. */
  private solid = new T.Mesh(undefined, armoury)
  private moving = 0
  constructor() {
    super(true)
    this.solid.name = 'weapon'
    this.solid.visible = false
    // As the parts do, or it would change colour when they take over.
    this.solid.receiveShadow = true
    this.add(this.solid)
    // The figure wears the gloves itself: its hands also have other things to do.
    this.remove(this.main, this.support)
  }
  protected sew(side: number, pose?: Carry, fit?: Fit) {
    const g = mitten(side, pose, fit)
    // The cupped hand is reshaped by its owner.
    if (fit !== 'cup') return new T.Mesh(g, g.userData.material as T.Material)
    const own = g.clone()
    own.userData = { ...g.userData, wrist: undefined }
    const m = new T.Matrix4().makeRotationY(-0.2).scale(vec(0.74, 1, 0.94)),
      w = g.userData.wrist as Wrist
    own.userData.wrist = { at: w.at.clone().applyMatrix4(m), axis: w.axis.clone().transformDirection(m) }
    return new T.Mesh(own, g.userData.material as T.Material)
  }
  protected hold(name: string) {
    super.hold(name)
    const g = whole(name)
    this.solid.userData.name = g ? name : ''
    if (g) this.solid.geometry = g
  }
  /** One piece, or every part where it has got to. */
  settle(dt: number, close: boolean) {
    const h = this.handling,
      w = h.work
    const busy = w.parts.size > 0 || w.rightFree > 0 || h.since < 0.2 || h.locked || !!h.nock || h.name === 'Crossbow' || h.name === 'Chainsaw'
    this.moving = busy ? 0.3 : this.moving - dt
    const one = !!this.solid.userData.name && (!close || this.moving <= 0)
    this.solid.visible = one && h.held
    // The parts give way by what they are painted with. Whether each is there at
    // all (`visible`) is the handling's to say: turned off here, only those it
    // moves would ever come back. Glass and lamps are parts of their own: they stay.
    for (const m of this.held.children) if (m instanceof T.Mesh && m.material === (one ? armoury : nothing)) m.material = one ? nothing : armoury
  }
  dispose() {
    this.flash.geometry.dispose()
    this.flash.material.dispose()
  }
  hand(side: number) {
    return side > 0 ? this.main : this.support
  }
}
const nothing = new T.MeshBasicMaterial({ visible: false })

// ---- Bones ----
// The first thirteen are the crowd's (src/horde.ts): hips, chest, head, then arm,
// forearm, thigh and shin of the left and of the right, and the feet. Then jaw,
// belly, neck, collarbones, toes, eyes and upper lids (pipeline/survivors/human.py).
const parents = [-1, 14, 15, 16, 3, 0, 5, 17, 7, 0, 9, 6, 10, 2, 0, 1, 1, 1, 11, 12, 2, 2, 2, 2]
// Parents before children.
const order = parents.map((_, i) => i).sort((a, b) => depth(a) - depth(b))
function depth(i: number): number {
  return parents[i] < 0 ? 0 : 1 + depth(parents[i])
}
const chain = vec(),
  outward = vec(),
  tmp = vec(),
  M = new T.Matrix4(),
  E = new T.Euler(),
  Q = new T.Quaternion(),
  R = new T.Quaternion(),
  upward = new T.Vector3(0, 1, 0)
/** The knee or elbow of a limb from root to tip, bent toward `pole`. A tip out of reach is brought back. */
export function bend(root: V3, tip: V3, a: number, b: number, pole: V3, mid: V3) {
  chain.subVectors(tip, root)
  const far = Math.max(1e-4, chain.length()),
    d = clamp(far, Math.abs(a - b) + 0.02, a + b - 0.0015)
  chain.divideScalar(far)
  tip.copy(root).addScaledVector(chain, d)
  const x = (a * a - b * b + d * d) / (2 * d)
  outward.copy(pole).addScaledVector(chain, -pole.dot(chain)).normalize()
  mid.copy(root).addScaledVector(chain, x).addScaledVector(outward, Math.sqrt(Math.max(0, a * a - x * x)))
}
// A bone's turn: along its length one way, its hinge the other.
function basis(along: V3, hinge: V3, out: T.Quaternion) {
  const y = chain.copy(along).negate(),
    x = outward.copy(hinge).addScaledVector(y, -hinge.dot(y)).normalize()
  return out.setFromRotationMatrix(M.makeBasis(x, y, tmp.crossVectors(x, y)))
}
// ---- How people hold things ----
// The first person has everything up in front of the eye; nobody carries it so.
// A long gun lives in the pocket of the shoulder: its butt stays there, muzzle
// down when all is quiet, level to fire, and the head comes down to the stock.
// To load, the muzzle goes up and the eyes go to the well. Running, it is held
// across the chest. A handgun hangs low in front of the belt, arms easy, and is
// pushed out to the eye. Clubs rest on the shoulder; what fits one hand hangs.
type Six = [number, number, number, number, number, number]
type Hold = { stock?: boolean; rest: Six; run: Six; up: Six; work: Six }
// Place (of the butt from the shoulder's pocket, or of the grip from between the
// shoulders), then pitch, yaw and roll.
const long: Hold = {
  stock: true,
  rest: [-0.012, -0.05, 0.004, -0.74, 0.46, 0.14],
  run: [-0.01, -0.33, -0.05, 0.5, 1, 0.3],
  up: [-0.008, 0.012, 0, 0, 0.02, 0],
  work: [-0.03, -0.155, -0.03, 0.2, 0.18, -0.04],
}
const aimed: Six = [-0.03, 0.045, 0, 0, 0, 0]
const short: Hold = {
  rest: [0.015, -0.44, -0.27, -0.92, 0.1, 0],
  run: [0.15, -0.3, -0.25, -0.2, 0.3, 0.12],
  up: [0.012, -0.09, -0.52, 0, 0.02, 0],
  work: [0.035, -0.16, -0.31, 0.3, 0.12, -0.05],
}
const sill: Six = [0.03, 0.05, -0.3, 0.04, 0.02, 0]
const holdOf = (name: string) => (compacts.has(name) || name === 'Nail gun' ? short : styles[name] || thrown(weapons[name]) || name === 'Chainsaw' || name === 'Compound bow' ? undefined : long)
// The rest are carried from the eye as before, lower.
const ready = (name: string): Six => {
  if (name === 'Compound bow') return [0.02, -0.56, -0.34, -0.5, 0.55, 0.5]
  if (name === 'Chainsaw') return [0.19, -0.67, -0.2, 0.12, 0.4, -0.1]
  return name === 'Propane tank' || name === 'Cinder block' ? [0, -0.56, -0.36, 0, 0, 0] : [0.25, -0.72, -0.12, -0.1, 0.15, -0.05]
}
const raised = (name: string): Six => {
  if (name === 'Chainsaw') return [0.2, -0.52, -0.28, 0.2, 0.45, -0.15]
  if (name === 'Compound bow') return [0.115, -0.285, -0.27, 0.02, 0.1, -0.03]
  return [0.24, -0.3, -0.3, -0.1, 0.15, -0.05]
}
// Clubs, from between the shoulders: on the shoulder or hanging, and at a run.
const slung = stance({ p: [0.15, -0.25, -0.265], d: [0.05, 0.74, 0.67], e: [1, 0, 0] }),
  ported = stance({ p: [0.12, -0.42, -0.24], d: [-0.5, 0.84, -0.12], e: [-0.8, -0.5, -0.1] }),
  hung = stance({ p: [0.255, -0.5, -0.1], d: [-0.05, -0.42, -0.9], e: [0, -0.9, 0.42] }),
  pumped = stance({ p: [0.23, -0.33, -0.24], d: [-0.1, 0.5, -0.85], e: [0, -0.85, -0.5] })
/** The middle of a stock's end, on the weapon. */
const butts = new Map<string, V3>()
function buttOf(name: string) {
  let b = butts.get(name)
  const g = !b && whole(name)?.attributes.position
  if (b || !g) return b ?? vec(0, 0.0, 0.26)
  let back = -9,
    low = 9,
    high = -9
  for (let i = 0; i < g.count; i++) back = Math.max(back, g.getZ(i))
  for (let i = 0; i < g.count; i++)
    if (g.getZ(i) > back - 0.03) {
      low = Math.min(low, g.getY(i))
      high = Math.max(high, g.getY(i))
    }
  butts.set(name, (b = vec(0, lerp(low, high, 0.6), back)))
  return b
}
const pose: Six = [0, 0, 0, 0, 0, 0],
  still = [0, 0, 0] as const
const toward = (to: Six, k: number) => k && to.forEach((v, i) => (pose[i] += (v - pose[i]) * k))
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const damp = (from: number, to: number, rate: number, dt: number) => from + (to - from) * (1 - Math.exp(-rate * dt))

export type Scene = {
  events: Sfx[]
  dt: number
  /** Metres from the eye that is looking. */
  away: number
  small: boolean
  /** The surface they stand on, and the one under each foot. */
  level: number
  floor: (x: number, z: number) => number
  /** Where the friend is whom they are helping: the middle of the chest, and whether that friend is down. */
  friend?: { at: V3; down: boolean }
  /** What they ride in, and how it is drawn. */
  craft?: Vehicle
  model?: T.Object3D
  seat?: readonly (number | undefined)[]
}

export class Survivor extends T.Group {
  readonly gait: Gait
  readonly rig: Rig
  private settled = 0
  readonly look: Look
  readonly body: T.SkinnedMesh
  readonly arms = new Arms()
  /** The gloves, left then right, and how firmly each has hold of the weapon. */
  readonly fists = [new T.Mesh(), new T.Mesh()]
  readonly hold = [1, 1]
  /** Knees and elbows in the figure's space, for the tests: left, right. */
  readonly joints = { knee: [vec(), vec()], elbow: [vec(), vec()], shoulder: [vec(), vec()], wrist: [vec(), vec()], hip: [vec(), vec()], ankle: [vec(), vec()], gap: [0, 0] }
  private near?: Mesh
  private far: Mesh
  private role: string
  private seen: Player
  private pitch = 0
  private eager = 0
  private sight = 0
  private blade = 0
  private wound = 0
  private dash = 0
  // The free arm goes out ahead while the other is drawn back to throw.
  private point = 0
  // Seconds since they fell, up to when they lie still.
  private fallen = 0
  // The way someone fell: looking about from the ground doesn't turn them.
  private lying = 0
  // Hurt and waiting for a friend they lie back on their pack, 1; dead they lie
  // on their face. And how much strength is left to hold the head up.
  private back = 0
  private hurt = 0
  // At work on a friend, and on one knee for it when that friend is on the ground.
  private tend = 0
  private kneel = 0
  private low = 0
  private friend = vec(0, 0.4, -0.7)
  private time = 0
  private breath = 0
  // Busy loading, 0 to 1: the eyes are on it.
  private labour = 0
  private fly = 0
  private was = ''
  private poles = [vec(-0.6, -1, 0.3), vec(0.6, -1, 0.3)]
  private pull = vec()
  /** What touches the ground besides a foot that stands: where, and how wide against a sole. */
  readonly touches = Array.from({ length: 4 }, () => ({ at: vec(), wide: 0 }))
  /** The middle of the chest, in the street. */
  readonly heart = vec()
  // What is left of the last jump of the hand under the weapon.
  private slip = vec()
  private last = vec()
  // Where the right hand was, and what is left of the way from there to the next thing.
  private had = ''
  private palm = vec()
  private shift = vec()
  private tilt = new T.Quaternion()
  private grip = new T.Quaternion()
  private working = false
  // How far the chest is behind a turn of the head, how still they stand, how
  // out of breath they are, and what a blow has done to them.
  private trail = 0
  private faced = 0
  private rest = 0
  private puff = 0
  private hp = 100
  private flinch = [new Spring(17, 0.42), new Spring(15, 0.4), new Spring(14, 0.5)]
  // Where the eyes have gone, where they are, and when they and the lids move next.
  private glance = [0, 0, 0, 0]
  private stare = 1
  private wink = 2
  private seed: number
  private rnd() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
    return this.seed / 4294967296
  }

  constructor(p: Player, small = false) {
    super()
    this.look = personOf(p.id)
    this.role = p.role
    const made = bodyFor(this.look, small, this.role)
    this.rig = made.rig
    this.gait = new Gait(made.rig.build)
    this.seen = { ...p }
    this.pitch = p.pitch
    this.faced = p.yaw
    this.hp = p.hp
    this.seed = (this.look.index + 1) * 7919
    this.far = own(made.far)
    this.near = made.near && own(made.near)
    this.body = new T.SkinnedMesh((this.near ?? this.far).geometry, kit!.material)
    const bones = this.rig.off.map((at) => {
      const b = new T.Bone()
      b.position.copy(at)
      return b
    })
    bones.forEach((b, i) => parents[i] >= 0 && bones[parents[i]].add(b))
    this.body.add(bones[0])
    this.body.updateMatrixWorld(true)
    this.body.bind(new T.Skeleton(bones))
    this.body.frustumCulled = false
    this.body.castShadow = this.body.receiveShadow = true
    this.body.name = 'survivor'
    for (const f of this.fists) f.frustumCulled = false
    this.add(this.body, this.arms, ...this.fists)
  }

  update(p: Player, s: Scene) {
    const { dt, craft } = s,
      name = p.gear[p.slot].name
    this.time += dt
    // ---- Where they are and what they are at ----
    const rig = p.rig?.phase,
      falling = rig === 'freefall' || rig === 'deploy',
      hanging = rig === 'canopy'
    const wing = !!craft?.wing && p.vehicle === craft.id,
      basket = !!craft?.bag,
      // For a moment a page may have the player and not yet, or no longer, the
      // vehicle they are in: then they are on foot.
      bench = !!craft && !!p.seat && !basket,
      driving = !!craft && !!p.vehicle && !wing && !basket
    const mode = p.hp <= 0 ? 'down' : wing ? 'wing' : driving ? 'drive' : bench ? 'bench' : falling ? 'fall' : hanging ? 'hang' : basket ? 'ride' : 'foot'
    const afoot = mode === 'foot' || mode === 'ride' || mode === 'down'
    const down = mode === 'down'
    // Helped up, they take their time, unless they are off at once.
    const rise = this.back && !((p.speed ?? 0) > 1) ? 1.05 : 2.5
    this.fallen = down ? Math.min(1.3, this.fallen + dt) : Math.max(0, Math.min(this.fallen, 0.84) - dt * rise)
    if (down && this.fallen < 0.25) this.back = p.down === undefined ? 0 : 1
    this.hurt = damp(this.hurt, !down || p.down ? 1 : 0, 3.2, dt)
    this.pitch = damp(this.pitch, p.pitch, 16, dt)
    const seated = mode === 'drive' || mode === 'bench',
      seatedYaw = mode === 'drive' || wing ? craft!.yaw : undefined
    if (!down && !this.fallen) this.lying = p.yaw
    const yaw = seatedYaw ?? (down ? this.lying : this.lying + turn(p.yaw - this.lying) * (1 - ease(this.fallen / 0.84)))
    if (mode !== this.was) {
      this.was = mode
      this.gait.reset({ x: p.x, y: s.level, z: p.z, yaw, dt, floor: s.floor })
    }
    const tending = !!p.helping && mode === 'foot'
    this.tend = clamp(this.tend + (tending ? dt : -dt) / 0.45, 0, 1)
    const tend = ease(this.tend)
    if (tending && s.friend) this.low = damp(this.low, s.friend.down ? 1 : 0, 8, dt)
    // On one knee once they have got there.
    this.kneel = clamp(this.kneel + (tending && s.friend?.down !== false && this.gait.speed < 0.9 ? dt : -dt) / 0.5, 0, 1)
    const kneel = ease(this.kneel)
    const gaze = turn(p.yaw - yaw)

    // Snapshots come ten times a second: let the clock of a reload run between.
    const seen = this.seen,
      left = seen.reload
    Object.assign(seen, p)
    if (left > 0 && p.reload > 0 && Math.abs(left - p.reload) < 0.35) seen.reload = Math.max(1e-3, left - dt + clamp(p.reload - left + dt, -dt, dt) * 0.3)
    seen.pitch = this.pitch

    const g = this.gait
    let spot = p
    if (basket) {
      // They step to the rim to look over it.
      const eye = eyeIn(craft!, p)
      spot = { ...p, x: eye.x - 0.1 * Math.sin(p.yaw), z: eye.z + 0.1 * Math.cos(p.yaw) }
    }
    if (tend && s.friend && mode === 'foot') {
      // Help reaches two metres and arms do not: they are seen to step up close.
      const dx = s.friend.at.x - p.x,
        dz = s.friend.at.z - p.z,
        d = Math.hypot(dx, dz) || 1,
        step = clamp(d - 0.74, 0, 0.7) * tend
      spot = { ...p, x: p.x + (dx / d) * step, z: p.z + (dz / d) * step }
    }
    const flying = mode === 'foot' && !!p.vy && p.y > s.level + 0.02
    const base = flying || !afoot || p.y - s.level > 0.5 ? p.y : s.level
    const bladed = this.blade
    if (afoot) g.update({ x: spot.x, y: base, z: spot.z, yaw, dt, floor: s.floor, flying, vy: p.vy, bladed: bladed / 0.6 })
    const run = afoot ? g.run : 0,
      swing = afoot ? g.swing : 0

    // ---- The weapon, as its owner feels it ----
    const stowed = mode === 'drive' ? 1 : tend ? tend : wing ? 1 - clamp(((craft!.wing!.out ?? 0) - 0.36) / 0.64, 0, 1) : 0
    const arms = this.arms,
      h = arms.handling
    arms.stowed = 0
    const lent = { ...seen, vehicle: '', hp: 1, aim: seen.aim && !down } as Player
    arms.update(lent, dt, s.events)
    arms.settle(dt, s.away < 14)
    // Up to the eye takes an arm longer than a first person cares to wait.
    this.sight += clamp(h.aim - this.sight, -dt / 0.3, dt / 0.36)
    const a = this.sight * this.sight * (3 - 2 * this.sight),
      club = !!styles[name],
      toss = thrown(weapons[name]),
      pair = name === 'Propane tank' || name === 'Cinder block'
    const busy = bench || p.aim || p.reload > 0 || h.since < 0.9 || !!h.swing?.active,
      ahead = busy ? 1 : afoot && g.speed > 5.6 ? 0.3 : 0
    // Word of a shot comes with the shot: up with it at once.
    this.eager = this.eager < ahead ? Math.min(ahead, this.eager + dt / (h.since < 0.12 && !toss && !club ? 0.05 : 0.28)) : Math.max(ahead, this.eager - dt / 0.6)
    const up = smoothstep(this.eager, 0, 1)
    this.labour = damp(this.labour, p.reload > 0 && !down && !stowed ? 1 : 0, 9, dt)

    // ---- Hips ----
    let sit = 0,
      hipY = g.height,
      hipZ = 0,
      hipTurn = turn(g.hipYaw - yaw) + lerp(0.09, 0.16, run) * swing
    const { size } = this.rig
    if (!afoot) {
      hipTurn = 0
      hipY = 0.95 * size
    }
    this.position.set(afoot ? g.x : p.x, afoot ? g.ground : p.y, afoot ? g.z : p.z)
    this.rotation.set(0, -yaw, 0, 'YXZ')
    let tip = 0
    if (mode === 'drive') {
      const [ahead = 0, eye = 1.46, aside = 0] = s.seat ?? []
      sit = 1
      hipY = 0.1
      this.place(s, craft!, aside, cushion(craft!.name, eye), -ahead + 0.06)
    } else if (mode === 'bench') {
      // Hips to the front of the vehicle, the back turning to where they look;
      // past what a back can do they come round on the seat.
      const [ahead = 0, height = 0.6, aside = 0] = s.seat ?? [],
        round = turn(p.yaw - (craft?.yaw ?? p.yaw))
      sit = 1
      hipY = 0.1
      hipTurn = this.settled = clamp(-round, -1.1, 1.1)
      // Beside a wall the legs stay ahead of them, however far the hips come round.
      if (cabined(craft, p)) {
        const wall = Math.sign(aside)
        this.settled = -round + wall * clamp(wall * (round + hipTurn), -0.9, 0.04)
      }
      if (craft) {
        // Shooting out, they lean to the middle of their window, clear of its pillars,
        // and duck a little: the roof is lower there.
        const panes = cabined(craft, p) ? panesOf(craft.name) : undefined,
          own = panes?.[windowOf(panes, berthOf(craft, p)!.at[0], aside)],
          middle = own ? clamp((own.lo[2] + own.hi[2]) / 2 + ahead - 0.06, -0.19, 0.19) * smoothstep(Math.sin(round) * Math.sign(aside), 0.2, 0.9) : 0
        this.place(s, craft, aside, height - 0.4 * Math.abs(middle), -ahead + 0.06 + middle)
        if (!s.model) this.rotation.set(0, -craft.yaw, 0, 'YXZ')
        this.quaternion.multiply(R.setFromAxisAngle(upward, -round))
      }
    } else if (wing) {
      const w = craft!.wing!
      sit = this.fly = damp(this.fly, w.landed ? 0 : 1, 7, dt)
      hipY = lerp(0.88 * size, 0.72, sit)
      hipZ = lerp(0, -0.04, sit)
      this.place(s, craft!, 0, 0, 0)
      // The harness nods with the pilot after a shot.
      if (s.model) {
        this.quaternion.multiply(s.model.children[0].quaternion)
        s.model.userData.manned = true
      }
    } else if (mode === 'fall') {
      tip = -1.1
      hipY = 1.02
    }
    if (kneel) {
      hipY = lerp(hipY, 0.53 * size, kneel)
      hipZ = 0.05 * kneel
      tip = -0.24 * kneel
      hipTurn *= 1 - kneel
    }
    // The knees go first, then the whole of them, forward and a little to one side.
    const t = this.fallen,
      buckle = ease(t / 0.42),
      drop = ease((t - 0.2) / 0.62)
    if (t) {
      hipY = lerp(lerp(hipY, 0.5 * size, buckle), this.back ? 0.125 : 0.135, drop)
      hipZ = this.back ? lerp(0.2 * buckle, 0.34, drop) : lerp(-0.06 * buckle, 0.12, drop)
      tip = this.back ? lerp(1, 0.34, this.hurt) * drop - 0.3 * buckle * (1 - drop) : -1.42 * drop
    }
    // Lying back, still with it: what is left of the strength, and of the pose.
    const alive = this.back * this.hurt * drop

    // ---- Back and head ----
    // The chest turns side on behind a long gun, a bow or a club, less so when
    // the hips already point the other way. The hips come round some of the way
    // with it: a back that twists at the belt alone carries its pack out sideways.
    const longer = !compacts.has(name) && !toss && name !== 'Chainsaw'
    const want = (club ? 0.3 + 0.12 * up : longer ? lerp(0.24, 0.5, up) : pair || name === 'Chainsaw' ? 0 : toss ? 0.12 : 0.1) * (1 - stowed) * (1 - 0.55 * smoothstep(-hipTurn, 0.1, 0.8))
    this.blade = damp(this.blade, mode === 'drive' ? 0 : want, 9, dt)
    const [coil, stoop, give] = h.swing?.body ?? still
    // Drawn back behind the ear, and through: 1 to -1.
    const fling = toss && !pair && !down ? clamp((h.position.z + 0.433) / (h.position.z > -0.433 ? 0.24 : 0.14), -1, 1) : 0
    this.point = damp(this.point, Math.max(0, fling), 16, dt)
    const windup = fling * (fling > 0 ? 0.72 : 0.5)
    this.wound = club ? coil : damp(this.wound, clamp(windup, -0.75, 0.8), 30, dt)
    // Out of breath after a run, for a while.
    this.puff += clamp(Math.max(run, 0.55 * alive) - this.puff, -dt * 0.09, dt * 0.16)
    this.breath += dt * lerp(1.35, 3.6, this.puff)
    const breath = Math.sin(this.breath + this.look.index) * lerp(1, 2.6, this.puff),
      kick = h.since < 1 && !club && !toss ? Math.exp(-h.since * 13) * 0.06 : 0
    // A blow: the chest gives and twists, the knees too, and all of it comes back.
    if (p.hp < this.hp - 0.5 && p.hp > 0 && this.hp > 0) {
      const hard = clamp((this.hp - p.hp) / 22, 0.35, 1.1),
        way = this.rnd() < 0.5 ? -1 : 1
      this.flinch[0].v -= 5.4 * hard
      this.flinch[1].v += 7.5 * hard * way
      this.flinch[2].v -= 5 * hard
    }
    this.hp = p.hp
    const [bow, wrench, sag] = this.flinch.map((f) => f.step(0, dt))
    // The head turns first and the chest comes after it.
    this.trail = clamp(this.trail * Math.exp(-dt * 8) + turn(p.yaw - this.faced), -0.5, 0.5)
    this.faced = p.yaw
    // Standing about, the weight goes from one leg to the other.
    const quiet = afoot && !down && !g.going && !g.air ? 1 : 0
    this.rest = damp(this.rest, quiet * (1 - 0.8 * Math.max(a, up * 0.6)), quiet ? 1.6 : 9, dt)
    const slow = this.time + this.look.index * 2.7,
      ease1 = Math.sin(slow * 0.47) + 0.6 * Math.sin(slow * 0.29 + 1.3),
      lounge = this.rest * clamp(ease1 * 1.4, -1, 1)
    // Hips and shoulders turn against each other with every step, over the leg
    // that carries; the head stays all but still, and steadier behind the sights.
    const freely = 1 - 0.7 * a,
      sway = swing * lerp(0.15, 0.27, run) * freely,
      over = Math.sin(g.phase * Math.PI * 2) * clamp(g.speed / 1.6, 0, 1) * (afoot ? 1 - g.air : 0)
    const chestYaw = this.blade + this.wound - sway - 0.6 * this.trail * (1 - 0.7 * a) + wrench * 0.5
    // Into a start, back from a stop, and into a turn at speed.
    const surge = afoot ? clamp(g.surge * 0.02, -0.17, 0.2) : 0,
      bank = afoot ? clamp(g.sway * 0.016, -0.15, 0.15) : 0
    const weak = afoot && !down ? 0.09 * (1 - smoothstep(p.hp, 12, 45)) : 0
    const lean = -0.03 - 0.23 * run * (g.ahead >= 0 ? 1 : 0.2) - 0.07 * a - 0.06 * up + kick + 0.006 * breath + (sit ? 0.07 * sit : 0) + g.dipped * 0.9 - surge + bow - weak - 0.34 * kneel - 0.1 * tend
    const nod = this.pitch
    // Back under what is lifted over the head, and down with it; back and through with a throw.
    const heave = club ? stoop : toss && !pair ? clamp(h.position.z + 0.433, -0.2, 0.3) * 0.7 : 0
    const hips = hipTurn + (afoot ? 0.4 * this.blade + 0.5 * (club ? coil : this.wound) : 0)
    const { rig: body } = this
    const pelvis = spots[0].set(-lerp(0.02, 0.012, run) * over + 0.022 * lounge, hipY - 0.006 * Math.abs(lounge) + 0.12 * sag - give * (afoot ? 1 : 0), hipZ - 0.1 * give)
    const f = drop
    turns[0].setFromEuler(E.set(tip + lean * 0.35 * (1 - f) + (sit ? 0.12 * sit : 0) - 0.12 * buckle * (1 - f), -hips + (this.back ? 0.1 : 0.25) * f, (0.05 * swing * (1 - run) - 0.045 * lounge - bank * 0.6) * (1 - f) + (this.back ? 0.05 : 0.16) * f, 'YXZ'))
    turns[1].setFromEuler(E.set((tip + lean + heave + nod * lerp(0.28, 0.4, a)) * (1 - f) - (this.back ? 0.2 : 0.42) * buckle * (1 - f) + (this.back ? lerp(1.2, 0.4, this.hurt) + 0.012 * breath * this.hurt : -1.5) * f, -chestYaw * (1 - f) + (this.back ? 0.12 : 0.32) * f, (clamp(g.aside, -5, 5) * -0.01 - bank - lerp(0.02, 0.04, run) * over * freely + 0.03 * lounge) * (1 - f) + 0.06 * f, 'YXZ'))
    turns[14].slerpQuaternions(turns[0], turns[1], 0.5)
    const tuck = longer && !club && name !== 'Compound bow' ? a : 0
    const gazed = clamp(nod, -1.2, 1.2) * 0.92
    this.watch(dt, this.rest * (1 - a), busy)
    const [aside, above] = this.glance
    turns[2].setFromEuler(E.set(lerp(gazed - 0.06 * tuck - 0.7 * bow + 0.006 * breath - 0.25 * weak + 0.35 * above * this.rest - 0.42 * this.labour - 0.25 * kneel, this.back ? lerp(1.3, 0.04 + 0.6 * clamp(nod, -0.6, 0.6), this.hurt) : -1.35, f) - 0.35 * buckle * (1 - f), -clamp(gaze, -1.2, 1.2) * (1 - f + 0.9 * alive) + 0.2 * sway - 0.75 * aside * this.rest - 0.12 * this.labour + (this.back ? 0.7 * (1 - this.hurt) : 1.15) * f, -0.13 * tuck - 0.008 * over * freely - bank * 0.35 - 0.3 * wrench - 0.02 * lounge, 'YXZ'))
    turns[15].slerpQuaternions(turns[1], turns[2], 0.45)
    for (const i of [14, 1, 15, 2, 16, 17]) spots[i].copy(body.off[i]).applyQuaternion(turns[parents[i]]).add(spots[parents[i]])
    void pelvis
    if (this.back && f) {
      // The pack is under them: it stays on the ground and they rest on it.
      // The bedroll under it gives.
      const sunk = -0.05 - tmp.copy(body.pack).applyQuaternion(turns[1]).add(spots[1]).y
      if (sunk > 0) for (const i of [0, 14, 1, 15, 2, 16, 17]) spots[i].y += sunk * f
    }
    // Where the ribs are, from a point at the belt: what elbows and hands go round.
    const chest = at.chest.set(0, 0.94 * size, 0).sub(body.at[1]).applyQuaternion(turns[1]).add(spots[1])
    const eye = at.eye.subVectors(body.at[21], body.at[2]).applyQuaternion(turns[2]).add(spots[2])

    // ---- The weapon, as others see it ----
    const hold = holdOf(name),
      dash = (this.dash = damp(this.dash, afoot ? h.sprint * h.sprint * (3 - 2 * h.sprint) : 0, 14, dt))
    const inhand = at.gun,
      held = at.held,
      { stay } = h
    const line = at.line.setFromEuler(E.set(nod * lerp(0.3, 1, Math.max(a, up * 0.85, this.labour)), -gaze, 0, 'YXZ'))
    // It goes along with the shoulders it hangs from.
    line.premultiply(R.setFromAxisAngle(thumb, 0.6 * sway * (1 - a)))
    // Between the shoulders.
    const between = at.between.addVectors(body.at[3], body.at[7]).multiplyScalar(0.5).sub(body.at[1]).applyQuaternion(turns[1]).add(spots[1])
    if (hold) {
      for (let i = 0; i < 6; i++) pose[i] = hold.rest[i]
      toward(hold.run, dash * (1 - up))
      toward(hold.up, up)
      // Seated, there is a door in front: up to the window, close in.
      if (bench && !hold.stock) toward(sill, 1)
      toward(hold.work, this.labour)
      if (hold.stock) toward(aimed, a)
      // The small moves of the first person's hands ride on it: kick, breath, loading.
      held.setFromEuler(E.set(pose[3], pose[4], pose[5], 'YXZ')).premultiply(Q.copy(h.quaternion).multiply(R.copy(stay.quaternion).invert())).premultiply(line)
      const small = tmp.subVectors(h.position, stay.position).multiplyScalar(0.8).applyQuaternion(line)
      if (hold.stock) {
        const pocket = tmp2.subVectors(body.at[7], body.at[1])
        pocket.x += pose[0] - 0.04
        pocket.y += pose[1]
        pocket.z += pose[2] - 0.088
        inhand.copy(pocket).applyQuaternion(turns[1]).add(spots[1]).add(small).sub(tmp3.copy(buttOf(name)).applyQuaternion(held))
      } else {
        inhand.set(pose[0], pose[1], pose[2]).multiplyScalar(size).applyQuaternion(Q.slerpQuaternions(turns[1], line, Math.max(up, a))).add(between).add(small)
        if (a) {
          // Out to the eye, on the sights.
          inhand.lerp(tmp.copy(h.position).add(tmp4.set(0, -0.004, -0.15)).applyQuaternion(line).add(eye), a)
          held.slerp(Q.copy(line).multiply(h.quaternion), a)
        }
      }
    } else if (club) {
      const one = styles[name].hands === 1,
        calm = one ? hung : slung,
        moved = one ? pumped : ported,
        easy = 1 - up,
        beat = swing * lerp(0.1, 0.2, run)
      inhand.copy(h.position).applyQuaternion(line).add(eye)
      held.copy(line).multiply(h.quaternion)
      if (easy) {
        const k = dash
        const rest = tmp.lerpVectors(calm.pos, moved.pos, k).multiplyScalar(size)
        if (one) rest.z += beat
        if (one) rest.y += Math.abs(beat) * 0.25
        inhand.lerp(rest.applyQuaternion(turns[1]).add(between), easy)
        const lie = Q.slerpQuaternions(calm.quat, moved.quat, k).premultiply(turns[1])
        // Rolled in the palms until the wrists follow on from the forearms.
        const shaft = tmp2.set(0, 1, 0).applyQuaternion(lie),
          cuff = tmp3.set(0, 0, 0),
          arm = tmp4.set(0, 0, 0)
        for (const i of [0, 1]) {
          const hand = arms.hand(i ? 1 : -1),
            w = hand.geometry.userData.wrist as Wrist | undefined
          if (!hand.visible || !w) continue
          cuff.add(tmp5.copy(w.axis).applyQuaternion(hand.quaternion).applyQuaternion(lie))
          arm.add(tmp5.copy(body.at[4 + 4 * i]).setY(body.at[1].y - 0.12).sub(body.at[1]).applyQuaternion(turns[1]).add(spots[1]).sub(rest))
        }
        cuff.addScaledVector(shaft, -cuff.dot(shaft)).normalize()
        arm.addScaledVector(shaft, -arm.dot(shaft)).normalize()
        const roll = Math.atan2(tmp5.crossVectors(cuff, arm).dot(shaft), cuff.dot(arm))
        lie.premultiply(R.setFromAxisAngle(shaft, roll))
        held.slerp(lie, easy)
      }
    } else {
      const from = hip(name),
        low = ready(name),
        high = raised(name),
        calm = 1 - a
      const six = from.map((v, i) => lerp(low[i], high[i], up) - v) as Six
      inhand.copy(h.position)
      inhand.x += six[0] * calm
      inhand.y += six[1] * calm
      inhand.z += six[2] * calm
      if (fling > 0) inhand.add(tmp.set(0.03, 0.1, 0.11).multiplyScalar(fling))
      held.copy(h.quaternion).premultiply(Q.setFromEuler(E.set(from[3], from[4], from[5], 'YXZ')).invert().premultiply(R.setFromEuler(E.set(from[3] + six[3] * calm, from[4] + six[4] * calm, from[5] + six[5] * calm, 'YXZ'))))
      inhand.applyQuaternion(line).add(eye)
      held.premultiply(line)
    }
    if (stowed) {
      inhand.y -= 0.45 * stowed
      held.multiply(Q.setFromEuler(E.set(-0.9 * stowed, 0, 0)))
    }
    // The cheek comes down to the stock: the neck bends until the eye is behind the sights.
    const crane = at.crane.set(0, 0, 0)
    if (hold?.stock && a && !down) {
      crane.copy(stay.position).negate().applyQuaternion(R.copy(stay.quaternion).invert()).applyQuaternion(held).add(inhand).add(tmp.set(-0.03, 0.016, 0.02).applyQuaternion(line)).sub(eye).multiplyScalar(a).clampLength(0, 0.085)
      const neck = tmp.copy(body.off[2]).applyQuaternion(turns[15]),
        to = tmp2.copy(neck).add(crane)
      turns[15].premultiply(Q.identity().slerp(R.setFromUnitVectors(neck.clone().normalize(), tmp3.copy(to).normalize()), 0.8))
      crane.copy(to).sub(tmp.copy(body.off[2]).applyQuaternion(turns[15])).clampLength(0, 0.03)
      spots[2].copy(body.off[2]).applyQuaternion(turns[15]).add(spots[15]).add(crane)
    }
    this.body.skeleton.bones[2].position.copy(body.off[2]).add(crane.applyQuaternion(R.copy(turns[15]).invert()))
    this.face(aside, above, breath, f - alive)
    // Something else in the hand starts where the hand was, not where the first
    // person's comes up from. And word of a reload comes when it is already a
    // tenth of a second old: from where the weapon was, too.
    const working = h.work.leftFree > 0 || h.work.rightFree > 0,
      other = name !== this.had
    const palm = at.palm.copy(arms.hand(1).position).applyQuaternion(held).add(inhand)
    const fade = Math.exp(-dt * 9)
    this.shift.multiplyScalar(fade)
    this.tilt.slerp(Q.identity(), 1 - fade)
    if (this.had && (other || (working && !this.working))) {
      this.shift.subVectors(this.palm, palm).clampLength(0, 0.6)
      if (!other) this.tilt.copy(this.grip).multiply(Q.copy(held).invert())
    }
    this.had = name
    this.working = working
    // It turns about the hand.
    inhand.sub(palm).applyQuaternion(this.tilt).add(palm).add(this.shift)
    held.premultiply(this.tilt)
    this.palm.copy(palm).add(this.shift)
    this.grip.copy(held)

    // Where the hands are wanted on a friend, on their own side of the figure.
    if (tending && s.friend) this.friend.lerp(tmp.copy(s.friend.at).sub(this.position).applyAxisAngle(upward, yaw), this.tend < 0.3 ? 1 : 1 - Math.exp(-dt * 12))

    // ---- Shoulders, and hands on what they hold ----
    const goals = at.goals
    for (const side of [-1, 1]) {
      const i = side < 0 ? 0 : 1,
        glove = arms.hand(side)
      // Getting up, they use them, until the weapon is back.
      const free = stowed > 0.5 || !glove.visible || down || t > 0.3 || (side < 0 && hold === short && dash > 0.4 && !busy)
      this.hold[i] = clamp(this.hold[i] + (free ? -dt : dt) * 3.8, 0, 1)
      const goal = goals[i]
      goal.q.copy(held).multiply(glove.quaternion)
      goal.p.copy(glove.position).applyQuaternion(held).add(inhand)
      const fist = this.fists[i]
      if (glove.visible || !fist.geometry.userData.wrist) fist.geometry = glove.geometry
      // The hand that works a reload was made for an eye above it: from outside
      // it would go through the ribs on its way. Round the front instead.
      const w = this.wrist(i, goal, tmp2),
        c = tmp3.copy(w).sub(chest).applyQuaternion(R.copy(turns[1]).invert())
      const tall = smoothstep(c.y, -0.3, -0.16) * (1 - smoothstep(c.y, 0.38, 0.5)),
        x = clamp(c.x, -0.27, 0.27),
        front = -0.2 * Math.sqrt(1 - (x / 0.29) ** 2)
      if (tall && c.z > front && (side < 0 || x < 0.1)) {
        const push = tmp4.set(0, 0, (front - c.z) * tall).applyQuaternion(turns[1])
        if (side < 0 && h.work.leftFree > 0) goal.p.add(push)
        else this.pull.add(push.multiplyScalar(0.2))
      }
      // A snapshot can bring a reload that is already under way, and another
      // shape of hand has its wrist elsewhere: ease over from where it was on
      // the weapon, which it goes along with however fast that is raised.
      if (side < 0) {
        this.wrist(i, goal, w).sub(inhand).applyQuaternion(R.copy(held).invert())
        const jump = tmp4.subVectors(this.last, w),
          far = jump.length(),
          slack = 0.012 + dt
        this.slip.multiplyScalar(Math.exp(-dt * 13))
        if (this.last.lengthSq() && !club && !free && far > slack && far < 0.9) this.slip.addScaledVector(jump, 1 - slack / far)
        this.last.copy(w)
        goal.p.add(tmp4.copy(this.slip).applyQuaternion(held))
      }
      this.fists[i].material = glove.material
      this.shoulder(i, chest)
    }
    // An arm is only so long: what is out of reach comes nearer.
    this.pull.multiplyScalar(Math.exp(-dt * 14))
    for (let n = 0, far = true; n < 10 && far; n++) {
      far = false
      for (const i of [0, 1]) {
        if (this.hold[i] < 0.5) continue
        const w = this.wrist(i, goals[i], tmp2).add(this.pull),
          d = tmp3.subVectors(w, this.joints.shoulder[i]),
          l = d.length()
        const longest = this.rig.upper + this.rig.fore - 0.012
        if (l <= longest) continue
        this.pull.addScaledVector(d, -(l - longest) / l)
        far ||= l > longest + 1e-4
      }
    }
    arms.position.copy(inhand).add(this.pull)
    arms.quaternion.copy(held)
    if (t) {
      // Let go, it falls beside them and lies flat.
      const loose = clamp((t - 0.12) / 0.5, 0, 1)
      arms.position.lerp(tmp.set(this.back ? 0.62 : 0.42, 0.05, this.back ? -0.2 : -0.62), ease(loose)).setY(lerp(arms.position.y, 0.05, loose * loose))
      arms.quaternion.slerp(Q.setFromEuler(E.set(0.03, 0.9, -1.5, 'YXZ')), ease(loose))
    }
    arms.visible = stowed < 0.98 && s.away < (s.small ? 60 : 140)

    for (const side of [-1, 1]) {
      const i = side < 0 ? 0 : 1,
        goal = goals[i],
        firm = this.hold[i] * this.hold[i] * (3 - 2 * this.hold[i])
      goal.p.add(this.pull)
      if (firm < 1) {
        this.idle(i, s, tend ? 'help' : t && afoot ? 'down' : mode, swing, run, chest)
        goal.p.lerp(loose.p, 1 - firm)
        goal.q.slerp(loose.q, 1 - firm)
        // On its way from one to the other it goes no further than the arm does.
        const d = this.wrist(i, goal, tmp2).sub(this.joints.shoulder[i]),
          over = d.length() - (this.rig.upper + this.rig.fore - 0.012)
        if (over > 0) goal.p.addScaledVector(d.normalize(), -over)
      }
      this.arm(i, goal, dt)
      const fist = this.fists[i]
      fist.position.copy(goal.p)
      fist.quaternion.copy(goal.q)
      fist.visible = s.away < (s.small ? 45 : 90)
    }

    // ---- Legs ----
    for (const i of [0, 1]) this.leg(i, mode, sit, s, yaw, buckle, drop, kneel)
    this.settle()
    this.heart.set(0, 0.17, -0.15).applyQuaternion(turns[1]).add(spots[1]).applyQuaternion(this.quaternion).add(this.position)

    const { joints: j } = this
    const touch = (i: number, on: number, from: V3, wide: number) => {
      const c = this.touches[i]
      c.wide = on > 0.5 ? wide : 0
      if (c.wide) c.at.copy(from).setY(0).applyQuaternion(this.quaternion).add(this.position)
    }
    if (drop > 0.5) {
      touch(0, 1, spots[0], 2.6)
      touch(1, 1, spots[1], this.back && this.hurt > 0.5 ? 1.7 : 2.8)
      touch(2, 1, j.ankle[0], 1)
      touch(3, 1, j.ankle[1], 1)
    } else {
      touch(0, kneel, j.knee[1], 1.2)
      touch(1, kneel, j.ankle[0], 1)
      touch(2, kneel, j.ankle[1], 1)
      touch(3, 0, j.hip[0], 0)
    }

    // ---- What to draw ----
    const close = !s.small && s.away < 26,
      bare = wing || seated
    if (p.role !== this.role) {
      this.role = p.role
      this.far = own(bodyFor(this.look, true, p.role).far)
      this.near = undefined
    }
    if (close) this.near ??= own(bodyFor(this.look, false, this.role).near!)
    const m = close ? this.near! : this.far
    this.body.geometry = m.geometry
    m.geometry.setDrawRange(0, bare ? m.bare : m.whole)
  }
  /** Every bone's turn against its parent's. */
  private settle() {
    const { bones } = this.body.skeleton
    bones[0].position.copy(spots[0])
    bones[0].quaternion.copy(turns[0])
    for (const i of order) if (i) bones[i].quaternion.copy(R.copy(turns[parents[i]]).invert()).multiply(turns[i])
  }
  // The eyes go somewhere, stay, and go on; standing about, the head follows.
  private watch(dt: number, idle: number, busy: boolean) {
    const g = this.glance
    if ((this.stare -= dt) < 0) {
      const far = this.rnd() < 0.35 * idle
      this.stare = far ? 1 + 2.2 * this.rnd() : 0.35 + 1.6 * this.rnd()
      g[2] = busy ? 0 : (this.rnd() - 0.5) * (far ? 1 : 0.22)
      g[3] = busy ? 0 : (this.rnd() - 0.6) * (far ? 0.24 : 0.12)
      if (far && this.wink > 0.3) this.wink = 0.05
    }
    const k = 1 - Math.exp(-dt * 6)
    g[0] += (g[2] - g[0]) * k
    g[1] += (g[3] - g[1]) * k
    if ((this.wink -= dt) < -0.17) this.wink = 1.4 + 4 * this.rnd()
  }
  private face(aside: number, above: number, breath: number, gone: number) {
    const g = this.glance
    // The eyes get there first; what is left for them is what the head has not done.
    const yaw = clamp(g[2] - 0.75 * aside * this.rest + 0.5 * this.trail, -0.45, 0.45) * (1 - gone),
      pitch = clamp(g[3] - 0.35 * above * this.rest, -0.3, 0.25)
    const shut = Math.max(gone, this.wink < 0 ? Math.sin((Math.min(0.17, -this.wink) / 0.17) * Math.PI) : 0)
    for (const i of [0, 1]) {
      turns[20 + i].copy(turns[2]).multiply(Q.setFromEuler(E.set(pitch, -yaw, 0, 'YXZ')))
      turns[22 + i].copy(turns[2]).multiply(Q.setFromAxisAngle(sideways, -0.62 * shut + 0.5 * pitch))
    }
    turns[13].copy(turns[2]).multiply(Q.setFromAxisAngle(sideways, -0.05 * this.puff * (0.6 + 0.4 * breath) - 0.1 * gone))
  }

  /** Where what they fire or throw leaves, in the street: the end of the barrel others see, or the hand. */
  leaves(out: V3) {
    // Put by, behind a wheel: nothing to show for it.
    if (this.hold[1] < 0.5) return
    this.updateWorldMatrix(true, false)
    if (thrown(weapons[this.arms.handling.name])) return out.copy(this.palm).applyMatrix4(this.matrixWorld)
    this.arms.updateMatrix()
    return out.copy(this.arms.muzzle).applyMatrix4(this.arms.matrix).applyMatrix4(this.matrixWorld)
  }

  // On something that tilts and sways: at a point in the craft's own space.
  private place(s: Scene, v: Vehicle, x: number, y: number, z: number) {
    if (s.model) {
      s.model.updateMatrix()
      this.position.set(x, y, z).applyMatrix4(s.model.matrix)
      this.quaternion.copy(s.model.quaternion)
    } else this.position.set(v.x + Math.cos(v.yaw) * x - Math.sin(v.yaw) * z, v.y + y, v.z + Math.sin(v.yaw) * x + Math.cos(v.yaw) * z)
  }
  // Shoulders come forward with a reach, and the collarbone with them.
  private shoulder(i: number, chest: V3) {
    const out = this.joints.shoulder[i],
      b = 3 + 4 * i,
      c = 16 + i
    void chest
    out.copy(this.rig.off[b]).applyQuaternion(turns[1]).add(spots[c])
    const w = this.wrist(i, at.goals[i], tmp2).sub(out),
      l = w.length()
    out.addScaledVector(w, (0.05 * this.hold[i] * smoothstep(l, 0.32, 0.54)) / Math.max(l, 1e-3))
    tmp3.copy(this.rig.rests.collar[i]).applyQuaternion(turns[1])
    turns[c].setFromUnitVectors(tmp3, tmp2.subVectors(out, spots[c]).normalize()).multiply(turns[1])
    this.body.skeleton.bones[b].position.subVectors(out, spots[c]).applyQuaternion(R.copy(turns[c]).invert())
  }
  private wrist(i: number, goal: Goal, out: V3) {
    const w = this.fists[i].geometry.userData.wrist as Wrist
    return out.copy(w.at).applyQuaternion(goal.q).add(goal.p)
  }
  /** Where a hand with nothing to do goes. */
  private idle(i: number, s: Scene, mode: string, swing: number, run: number, chest: V3) {
    const side = i ? 1 : -1,
      root = this.joints.shoulder[i]
    const g = this.gait,
      model = mode === 'wing' ? s.model : undefined
    const fist = this.fists[i]
    if (model) {
      // On the brake toggles, wherever the wing has them.
      const t = model.getObjectByName('toggle' + side)!
      loose.p.copy(t.position)
      loose.q.copy(t.quaternion)
      if (this.hold[i] < 0.5) fist.geometry = mitten(side)
      return
    }
    if (this.hold[i] < 0.5) fist.geometry = mitten(side, undefined, side < 0 ? 'mag' : 'palm')
    if (mode === 'drive') {
      loose.w.set(side * 0.17, chest.y + 0.2, -0.43)
      loose.d.set(side * 0.12, -0.25, 0.4)
      loose.u.set(side * -0.35, 1, -0.35)
    } else if (mode === 'down' && this.back) {
      // One hand behind them on the ground, the other pressed to the side that
      // hurts; with the last of the strength both slip down.
      const lie = ease((this.fallen - 0.15) / 0.6),
        hold = this.hurt
      if (i) {
        const ribs = tmp3.set(0.07 + 0.02 * Math.sin(this.breath), 0.02, -0.165).applyQuaternion(turns[1]).add(spots[1])
        loose.w.set(0.5, 0.07, spots[0].z + 0.02).lerp(ribs, hold)
        loose.d.set(1, 0, 0.45).applyQuaternion(turns[1]).lerp(tmp.set(-0.4, 0.1, 1), 1 - hold)
        loose.u.set(0, 1, 0).applyQuaternion(turns[1]).lerp(tmp.set(0, 1, 0), 1 - hold)
      } else {
        loose.w.set(-0.43, 0.075, spots[0].z + lerp(0.1, 0.36, hold))
        loose.d.set(0.5, lerp(0.05, 0.35, hold), 0.8)
        loose.u.set(1, 0, -0.6)
      }
      loose.w.lerp(tmp.set(side * 0.34, -0.2, -0.1).applyQuaternion(turns[1]).add(root), 1 - lie)
    } else if (mode === 'down') {
      // Out in front to break the fall, then where they end up.
      const lie = ease((this.fallen - 0.3) / 0.6)
      loose.w.set(side * 0.3, -0.12, -0.3).applyQuaternion(turns[1]).add(root)
      loose.w.lerp(tmp.set(side * (i ? 0.44 : 0.36), 0.06, (i ? -0.72 : -0.1) - 0.1), lie)
      loose.d.set(side * -0.35, 0.02, i ? 0.4 : -0.5)
      loose.u.set(0, 1, 0)
    } else if (mode === 'help') {
      // On the ground: both hands press, one after the other. On their feet: one
      // steadies the shoulder and the other sees to it.
      const { low } = this,
        beat = Math.sin(this.time * 5.2 + i * 2.4)
      loose.w.copy(this.friend).add(tmp.set(side * lerp(0.13, 0.085, low), lerp(i ? -0.04 : 0.1, 0.05, low) + 0.018 * beat, lerp(0.05, 0.03, low) + (i ? 0.02 * beat * (1 - low) : 0)))
      loose.d.set(side * lerp(0.35, 0.3, low), lerp(-0.45, 0.55, low), 1)
      loose.u.set(side * lerp(-0.2, -1, low), lerp(1, 0.2, low), lerp(0, -0.35, low))
    } else if (mode === 'fall') {
      loose.w.set(side * 0.3, 0.12, -0.22).applyQuaternion(turns[1]).add(root)
      loose.d.set(side * -0.4, -0.1, 0.4)
      loose.u.set(0, 0.3, -1)
    } else {
      // Swinging opposite the legs, the elbow closing up as they run.
      const beat = swing * side * -1
      const ahead = i ? 0 : this.point
      const lift = beat * lerp(0.42, 0.78, run) + lerp(0.06, 0.12, run) + 1.25 * ahead,
        bent = lerp(0.3, 1.45, run) + Math.max(0, beat) * 0.35 + 0.25 * g.air
      const out = side * (0.13 + 0.05 * run + 0.5 * g.air)
      tmp2.set(Math.sin(out), -Math.cos(out) * Math.cos(lift), -Math.sin(lift)).multiplyScalar(this.rig.upper)
      loose.d.set(side * (0.04 - 0.35 * smoothstep(bent, 0.6, 1.5)), -Math.cos(lift + bent), -Math.sin(lift + bent)).normalize()
      loose.w.copy(root).add(tmp2).addScaledVector(loose.d, this.rig.fore)
      loose.d.negate()
      loose.u.set(side * -0.25, Math.sin(lift + bent) + 0.05, -Math.cos(lift + bent))
    }
    // Turn the glove so its cuff runs back up the arm, thumb the right way.
    const w = fist.geometry.userData.wrist as Wrist
    basis2(loose.d, loose.u, Q)
    basis2(w.axis, thumb, R)
    loose.q.copy(Q).multiply(R.invert())
    loose.p.copy(loose.w).sub(tmp2.copy(w.at).applyQuaternion(loose.q))
  }
  private arm(i: number, goal: Goal, dt: number) {
    const side = i ? 1 : -1,
      j = this.joints,
      root = j.shoulder[i],
      tip = this.wrist(i, goal, j.wrist[i])
    const wanted = tmp4.copy(tip)
    // The elbow hangs down and out, and turns toward where the glove points.
    const axis = tmp3.copy((this.fists[i].geometry.userData.wrist as Wrist).axis).applyQuaternion(goal.q)
    const reach = tmp2.subVectors(tip, root).normalize()
    axis.addScaledVector(reach, -axis.dot(reach))
    const pole = tmp5.set(side * 0.3, -1, 0.22).addScaledVector(axis, 0.2)
    pole.addScaledVector(reach, -pole.dot(reach)).normalize()
    // Never across the body.
    if (pole.x * side < 0.12) pole.x = side * 0.12
    const kept = this.poles[i].lerp(pole, 1 - Math.exp(-dt * 18)).normalize()
    bend(root, tip, this.rig.upper, this.rig.fore, kept, j.elbow[i])
    // Nor into the ribs or what is worn over them: it slides round the outside.
    for (let n = 0; n < 5; n++) {
      const e = tmp3.copy(j.elbow[i]).sub(at.chest).applyQuaternion(R.copy(turns[1]).invert())
      const deep = 1 - Math.hypot(e.x / 0.2, (e.z + 0.012) / 0.172)
      const tall = smoothstep(e.y, -0.12, -0.02) * (1 - smoothstep(e.y, 0.3, 0.42))
      if (deep <= 0 || !tall) break
      const astray = e.x * side < 0
      e.set(side * 1.5 + (astray ? 0 : e.x / 0.04), 0, astray ? -2 : Math.min(0, e.z + 0.012) / 0.0296).normalize().multiplyScalar(deep * tall * 0.2).applyQuaternion(turns[1])
      const line = tmp5.subVectors(tip, root).normalize()
      e.add(j.elbow[i]).sub(root)
      kept.copy(e).addScaledVector(line, -e.dot(line)).normalize()
      bend(root, tip, this.rig.upper, this.rig.fore, kept, j.elbow[i])
    }
    j.gap[i] = wanted.distanceTo(tip)
    const b = 3 + 4 * i
    const along = tmp2.subVectors(j.elbow[i], root).normalize(),
      fore = tmp3.subVectors(tip, j.elbow[i]).normalize(),
      hinge = tmp4.crossVectors(along, fore)
    if (hinge.lengthSq() < 1e-6) hinge.crossVectors(kept, along)
    hinge.normalize()
    basis(along, hinge, turns[b]).multiply(this.rig.rests.upper[i])
    basis(fore, hinge, turns[b + 1]).multiply(this.rig.rests.fore[i])
  }
  private leg(i: number, mode: string, sit: number, s: Scene, yaw: number, buckle: number, drop: number, kneel: number) {
    const side = i ? 1 : -1,
      { rig } = this,
      b = 5 + 4 * i,
      j = this.joints,
      g = this.gait,
      f = g.feet[i]
    const root = j.hip[i].copy(rig.off[b]).applyQuaternion(turns[0]).add(spots[0]),
      tip = j.ankle[i]
    let toe = 0,
      tilt = 0
    const grounded = mode === 'foot' || mode === 'ride' || mode === 'down'
    if (grounded) {
      const c = Math.cos(yaw),
        n = Math.sin(yaw),
        x = f.at[0] - g.x,
        z = f.at[2] - g.z
      tip.set(x * c + z * n, f.at[1] - g.ground, -x * n + z * c)
      toe = turn(f.yaw - yaw)
      tilt = f.tilt
      if (kneel) {
        // One knee down, that foot on its toes behind; the other foot flat ahead.
        const up = Math.sin(kneel * Math.PI) * 0.05
        tip.lerp(i ? tmp.set(0.13, 0.175, 0.44) : tmp.set(-0.15, rig.build.ankle, -0.3), kneel).setY(tip.y + up)
        tilt = lerp(tilt, i ? 1.15 : 0, kneel)
        toe = lerp(toe, side * 0.12, kneel)
      }
      if (buckle && this.back) {
        // They sit down where they stand and slide out: one leg long, one knee up.
        tip.lerp(i ? tmp.set(0.2, rig.build.ankle, spots[0].z - 0.5) : tmp.set(-0.17, 0.075, spots[0].z - 0.97 * rig.build.leg), drop)
        tilt = lerp(tilt, i ? 0 : -1.2, drop)
        toe = lerp(toe, side * (i ? 0.15 : 0.45), drop)
      } else if (buckle) {
        // Kneeling, the heels come up; then the legs lie out behind.
        tip.lerp(tmp.set(side * 0.12, 0.14, 0.3), buckle).lerp(tmp.set(side * (i ? 0.2 : 0.13), 0.1, i ? 0.72 : 0.93), drop)
        tilt = lerp(tilt, i ? 1.35 : 1.5, buckle)
        toe = lerp(toe, side * 0.5, drop)
      }
    } else if (mode === 'wing') {
      const w = s.craft!.wing!,
        speed = clamp(Math.abs(s.craft!.speed) / 5, 0, 1),
        wave = w.phase + (i ? 0 : Math.PI)
      // A run-up in the harness, then the knees up over the seat's edge.
      const go = Math.sin(wave) * speed,
        lift = Math.max(0, Math.cos(wave)) * speed
      tip.set(side * 0.11, rig.build.ankle + 0.02 + 0.2 * lift, -0.02 - 0.36 * go)
      tilt = 0.5 * Math.max(0, -go) + 0.4 * lift
      tip.lerp(tmp.set(side * 0.125, 0.33 + 0.012 * Math.sin(this.time * 1.7 + i), -0.47), sit)
      tilt = lerp(tilt, 0.25, sit)
    } else if (mode === 'hang') {
      tip.set(side * 0.1, 0.13 + 0.03 * Math.sin(this.time * 1.3 + i * 1.7), -0.06 - 0.05 * i)
      tilt = 0.45
    } else if (mode === 'fall') {
      tip.set(side * 0.2, 0.42, 0.42).applyQuaternion(turns[0]).add(tmp.set(0, 0.15, 0.1))
      tip.set(side * 0.19, 1.1, 0.68)
      tilt = 1.2
    } else {
      tip.set(side * 0.13, mode === 'drive' ? -0.16 : -0.23, mode === 'drive' ? -0.7 : -0.47)
      tilt = mode === 'drive' ? -0.35 : 0
      if (mode === 'bench') {
        // Knees and feet stay with the hips while the back turns.
        tip.applyAxisAngle(upward, -this.settled)
        toe = this.settled
      }
    }
    // The knee goes the way the toes and the hips point, between them.
    const way = grounded ? lerp(turn(g.hipYaw - yaw), toe, 0.5) : toe
    const pole = tmp5.set(Math.sin(way) + side * 0.06, grounded ? 2 * this.back * drop : 0.5, -Math.cos(way))
    bend(root, tip, rig.thigh, rig.shin, pole, j.knee[i])
    const along = tmp2.subVectors(j.knee[i], root).normalize(),
      low = tmp3.subVectors(tip, j.knee[i]).normalize(),
      hinge = tmp4.crossVectors(tmp6.subVectors(tip, root), pole).normalize()
    basis(along, hinge, turns[b]).multiply(rig.rests.thigh[i])
    basis(low, hinge, turns[b + 1]).multiply(rig.rests.shin[i])
    turns[11 + i].setFromEuler(E.set(-tilt, -toe, 0, 'YXZ')).multiply(rig.rests.foot[i])
    // Rolling off a foot, the toes stay flat on the ground behind it.
    const flat = grounded && tilt > 0 && !buckle ? Math.max(kneel, f.t >= 1 ? 1 : 1 - f.t * 6) : 0
    turns[18 + i].setFromEuler(E.set(-tilt + Math.min(0.85, tilt) * flat, -toe, 0, 'YXZ')).multiply(rig.rests.foot[i])
  }
  dispose() {
    this.body.skeleton.dispose()
    // The corners and the weapons belong to everybody.
    this.arms.dispose()
  }
}
// Every bone's turn, and where the trunk's are, in the space of the figure at hand.
const turns = parents.map(() => new T.Quaternion()),
  spots = parents.map(() => vec())
const sideways = vec(1, 0, 0)
const ease = (t: number) => {
  const k = clamp(t, 0, 1)
  return k * k * (3 - 2 * k)
}
// Corners belong to everyone dressed alike; how much of the list is drawn does not.
function own(m: Mesh): Mesh {
  const g = new T.BufferGeometry()
  for (const [name, a] of Object.entries(m.geometry.attributes)) g.setAttribute(name, a)
  g.setIndex(m.geometry.index)
  return { ...m, geometry: g }
}
type Goal = { p: V3; q: T.Quaternion }
const at = { chest: vec(), neck: vec(), eye: vec(), gun: vec(), palm: vec(), held: new T.Quaternion(), goals: [0, 1].map((): Goal => ({ p: vec(), q: new T.Quaternion() })), line: new T.Quaternion(), between: vec(), crane: vec() }
const loose = { p: vec(), q: new T.Quaternion(), w: vec(), d: vec(), u: vec() }
const thumb = vec(0, 1, 0)
const tmp2 = vec(), tmp3 = vec(), tmp4 = vec(), tmp5 = vec(), tmp6 = vec()
// A turn that carries z along one direction and y toward another.
function basis2(z: V3, y: V3, out: T.Quaternion) {
  const c = chain.copy(z).normalize(),
    b = outward.copy(y).addScaledVector(c, -y.dot(c)).normalize()
  return out.setFromRotationMatrix(M.makeBasis(tmp.crossVectors(b, c), b, c))
}
