import * as T from 'three'
import { cushion } from './seating'
import { nightLight, softEdge, type ActorLight } from './actorLight'
import { arsenal } from './arsenal'
import { armoury } from './arsenalShade'
import type { Carry } from './carry'
import { portraits, portraitStrength } from './complexion'
import type { Fit } from './fit'
import { free } from './free'
import { ankle as sole, Gait } from './gait'
import { glove } from './gloves'
import { compacts, hip, run as running } from './handling'
import { Hands } from './hands'
import { readBodies, sculptedBones, type Bodies } from './infected'
import { eyeIn } from './openCraft'
import { personOf, type Look } from './people'
import { download, sheet as unpack, unpacker } from './sheets'
import { thrown, weapons, type Player, type Sfx, type Vehicle } from './sim'
import { styles } from './strikes'

// The other players, seen from outside: living people with the weapon they
// carry in both hands (docs/survivors.md). Fetched once somebody else is there.
//
// The clothes and heads come from pipeline/survivors and are dyed here. Their
// faces are the photographs the infected use, and their gloves, weapons and the
// handling of them are the first person's own, so every grip fits. What is new
// is the body between: feet that stay where they are put (src/gait.ts), and
// arms and legs bent to reach what they hold and stand on.

const { clamp, lerp, smoothstep } = T.MathUtils
type V3 = T.Vector3
const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)

// ---- Files ----
type Faces = { count: number; stride: number; vertices: number; at: [number, number][] }
type Kit = { bodies: Bodies; heads: { shift: Float32Array; hair: Uint8Array; seen: Uint8Array }[]; material: T.MeshStandardMaterial }
let kit: Kit | undefined
let loading: Promise<boolean> | undefined
const base = () => new URL('models/survivors/', new URL(import.meta.env.BASE_URL, document.baseURI)).href
type Decoder = Parameters<typeof readBodies>[2]

/** Unpack survivors.bin (pipeline/survivors/pack.mjs). */
export function readSurvivors(file: ArrayBuffer, decoder: Decoder) {
  const bodies = readBodies(file, false, decoder),
    less = readBodies(file, true, decoder)
  const size = new DataView(file).getUint32(0, true)
  const { faces } = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, size))) as { faces: Faces }
  const heads = faces.at.map(([offset, length]) => {
    const raw = new Uint8Array(faces.vertices * faces.stride)
    decoder.decodeGltfBuffer(raw, faces.vertices, faces.stride, new Uint8Array(file, 4 + size + offset, length), 'ATTRIBUTES')
    const v = new DataView(raw.buffer),
      shift = new Float32Array(faces.vertices * 3),
      hair = new Uint8Array(faces.vertices),
      seen = new Uint8Array(faces.vertices)
    for (let i = 0; i < faces.vertices; i++) {
      for (let a = 0; a < 3; a++) shift[i * 3 + a] = v.getInt16(i * 8 + a * 2, true) / 4000
      hair[i] = raw[i * 8 + 6]
      seen[i] = raw[i * 8 + 7]
    }
    return { shift, hair, seen }
  })
  // The nearer and the further copy share their corners: keep the second's list.
  for (const [name, b] of bodies) b.geometry.userData.less = less.get(name)!.geometry.index
  return { bodies, heads }
}

export const survivorsReady = () => !!kit
export function loadSurvivors(renderer: T.WebGLRenderer, light: ActorLight, small: boolean) {
  if (typeof document === 'undefined') return Promise.resolve(false)
  loading ??= (async () => {
    const [{ MeshoptDecoder }, loader, file] = await Promise.all([import('three/addons/libs/meshopt_decoder.module.js'), unpacker(renderer), download(base() + 'survivors.bin')])
    await MeshoptDecoder.ready
    const parts = readSurvivors(file, MeshoptDecoder)
    free(new Uint8Array(file))
    const map = await unpack(loader, base() + 'survivors-color.ktx2', true, small)
    const normalMap = await unpack(loader, base() + 'survivors-normal.ktx2', false, small)
    loader.dispose()
    kit = { ...parts, material: cloth(light, map, normalMap) }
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
export function useSurvivors(parts: ReturnType<typeof readSurvivors>, light: ActorLight, map: T.Texture | null = null, normalMap: T.Texture | null = null) {
  kit = { ...parts, material: cloth(light, map, normalMap) }
}

function cloth(light: ActorLight, map: T.Texture | null, normalMap: T.Texture | null) {
  // Hems and cuffs are one layer thick: both sides of them show.
  const mat = new T.MeshStandardMaterial({ vertexColors: true, map, normalMap, metalness: 0, side: T.DoubleSide, shadowSide: T.DoubleSide })
  mat.normalScale.set(1, -1)
  mat.customProgramCacheKey = () => 'survivors-v1'
  mat.onBeforeCompile = (s) => {
    light.lend(s.uniforms)
    s.uniforms.portraits = portraits
    s.uniforms.portraitStrength = portraitStrength
    s.vertexShader = 'attribute vec3 visage;varying vec3 vVisage;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvVisage=visage;')
    s.fragmentShader =
      'uniform sampler2D actorLamps,portraits;uniform float actorNight,portraitStrength;varying vec3 vVisage;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
// Only the team's band is painted in colour. It keeps it; the rest takes the
// dye, up to the very edge between the two.
vec3 team = vec3(.021,.604,.485);
vec3 band = team*clamp((sampledDiffuseColor.g-sampledDiffuseColor.r)/(team.g-team.r)*1.04-.03,0.,1.);
diffuseColor.rgb = max(sampledDiffuseColor.rgb-band,0.)*vColor.rgb+band;
diffuseColor.a = 1.;
float face = vVisage.z*portraitStrength;
if(face > .004) {
  vec3 photo = texture2D(portraits,vVisage.xy).rgb;
  // The studio's grey wall beside the cheeks is no part of the face.
  face *= smoothstep(-.012,.014,photo.r-photo.b);
  diffuseColor.rgb = mix(diffuseColor.rgb, photo*(.8+.2*sampledDiffuseColor.g), face);
}
`
        )
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vColor.a;')
        .replace('#include <opaque_fragment>', softEdge + nightLight)
  }
  return mat
}

// ---- One person's body ----
// Where each photograph's middle and eye line lie (src/complexion.ts), and how
// large a pixel of it is on a head, in metres.
const middles = [258, 258, 257, 259, 257, 256],
  eyelines = [193, 199, 192, 192, 199, 181]
const pixel = 0.000492,
  eyeY = 1.64
// Half the width of a photographed face, in its pixels, so far below the eyes.
function outline(down: number) {
  const at = [[-140, 96], [-60, 112], [40, 112], [110, 104], [165, 92], [210, 72], [250, 44]]
  let i = 1
  while (i < at.length - 1 && at[i][0] < down) i++
  const [y, w] = at[i - 1],
    [Y, W] = at[i]
  return lerp(w, W, clamp((down - y) / (Y - y), 0, 1))
}
const rough: Record<string, number> = { head: 0.56, forearms: 0.56, boots: 0.62, armour: 0.8, straps: 0.8, cap: 0.88, tail: 0.6 }
type Built = { geometry: T.BufferGeometry; shoulder: number; near: number; packed: number; less: number; lessPacked: number }
const built = new Map<string, Built>()
const tone = new T.Color(),
  second = new T.Color()

function bodyFor(look: Look): Built {
  const key = JSON.stringify([look.index, look.dyes])
  let b = built.get(key)
  if (b) return b
  const { bodies, heads } = kit!
  const names = ['head_head', 'bottom_lower', 'boots_lower', 'top_' + look.top, 'collar_' + look.top]
  if (look.top === 'hoodie') names.push('armour_hoodie')
  if (look.top === 'shirt') names.push('forearms_shirt')
  if (look.hat) names.push(`${look.hat}_${look.hat}`)
  if (look.tail) names.push('tail_tail')
  // What sits on the back comes last, to be left out in a seat or a harness.
  names.push(look.top === 'hoodie' ? 'pack_pack' : 'straps_' + look.top)
  if (look.top !== 'hoodie') names.push('pack_pack')
  const parts = names.flatMap((name) => {
    const [part] = name.split('_'),
      body = bodies.get(name)!
    const one = { part, body, mirror: false }
    return part === 'bottom' || part === 'boots' ? [one, { ...one, mirror: true }] : [one]
  })
  const count = parts.reduce((n, p) => n + p.body.geometry.attributes.position.count, 0)
  const position = new Float32Array(count * 3),
    normal = new Int8Array(count * 4),
    uv = new Uint16Array(count * 2),
    joint = new Uint8Array(count * 4),
    weight = new Uint8Array(count * 4),
    color = new Uint16Array(count * 4),
    visage = new Float32Array(count * 3)
  const near: number[] = [],
    far: number[] = []
  let at = 0,
    packed = 0,
    lessPacked = 0
  const { dyes } = look
  const hue: Record<string, number> = { head: look.skin, forearms: look.skin, bottom: dyes.bottom, boots: dyes.boots, top: dyes.top, collar: dyes.top, armour: dyes.webbing, straps: dyes.webbing, pack: dyes.pack, cap: dyes.hat, beanie: dyes.hat, tail: look.hair }
  for (const { part, body, mirror } of parts) {
    const g = body.geometry,
      n = g.attributes.position.count,
      a = g.attributes
    if (part === 'straps' || part === 'pack') {
      packed ||= near.length
      lessPacked ||= far.length
    }
    position.set(a.position.array, at * 3)
    normal.set(a.normal.array, at * 4)
    uv.set(a.uv.array, at * 2)
    joint.set(a.skinIndex.array, at * 4)
    weight.set(a.skinWeight.array, at * 4)
    if (mirror)
      for (let i = at; i < at + n; i++) {
        position[i * 3] *= -1
        normal[i * 4] *= -1
        for (let k = i * 4; k < i * 4 + 4; k++) joint[k] = joint[k] === 9 ? 5 : joint[k] === 10 ? 6 : joint[k] === 12 ? 11 : joint[k]
      }
    tone.setHex(hue[part])
    // Months outdoors have taken the edge off every dye.
    if (hue[part] !== look.skin && hue[part] !== look.hair) tone.lerp(second.setScalar(0.3 * tone.r + 0.59 * tone.g + 0.11 * tone.b), 0.3)
    const shine = Math.round((rough[part] ?? 0.93) * 65535)
    const head = part === 'head' ? heads[look.face] : undefined
    if (head) {
      for (let i = 0; i < n * 3; i++) position[at * 3 + i] += head.shift[i]
      if (look.hat) pressed(position, at, n)
    }
    second.setHex(look.hair)
    for (let i = 0; i < n; i++) {
      const h = head ? smoothstep(head.hair[i] / 248, 0.12, 0.7) : 0
      color[(at + i) * 4] = lerp(tone.r, second.r, h) * 65535
      color[(at + i) * 4 + 1] = lerp(tone.g, second.g, h) * 65535
      color[(at + i) * 4 + 2] = lerp(tone.b, second.b, h) * 65535
      color[(at + i) * 4 + 3] = shine + h * 12000
      if (!head) continue
      const o = (at + i) * 3
      // The head is wider than the photograph's face: past its outline would lie
      // the ear, the shadow under the jaw and the wall behind.
      const down = (eyeY - position[o + 1]) / pixel,
        wide = outline(down),
        across = Math.abs(position[o]) / pixel
      visage[o] = ((look.face % 3) * 512 + middles[look.face] + Math.sign(position[o]) * (across < wide * 0.7 ? across : wide * (1 - 0.3 * Math.exp(-(across / wide - 0.7) / 0.3)))) / 1536
      visage[o + 1] = (Math.floor(look.face / 3) * 512 + eyelines[look.face] + down) / 1024
      visage[o + 2] = head.seen[i] / 248
    }
    for (const [list, index] of [[near, g.index!], [far, g.userData.less as T.BufferAttribute]] as const) {
      const s = index.array
      for (let i = 0; i < s.length; i += 3) list.push(at + s[i], at + s[i + (mirror ? 2 : 1)], at + s[i + (mirror ? 1 : 2)])
    }
    if (head) smooth(position, normal, visage, g.index!.array, at, n)
    at += n
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(position, 3))
  geometry.setAttribute('normal', new T.BufferAttribute(normal, 4, true))
  geometry.setAttribute('uv', new T.BufferAttribute(uv, 2, true))
  geometry.setAttribute('skinIndex', new T.BufferAttribute(joint, 4))
  geometry.setAttribute('skinWeight', new T.BufferAttribute(weight, 4, true))
  geometry.setAttribute('color', new T.BufferAttribute(color, 4, true))
  geometry.setAttribute('visage', new T.BufferAttribute(visage, 3))
  // Both levels in one list: a figure draws the stretch it needs.
  geometry.setIndex(new T.BufferAttribute(new Uint16Array(near.concat(far)), 1))
  b = { geometry, shoulder: bodies.get('top_' + look.top)!.shoulder, near: near.length, packed, less: far.length, lessPacked }
  built.set(key, b)
  return b
}
// A hat was made for one head: whatever of another's would stand out of it is
// pressed down inside.
const crown = vec(0, 1.69, -0.002),
  inside = vec(0.0775, 0.073, 0.0985)
function pressed(position: Float32Array, first: number, n: number) {
  const p = vec()
  for (let i = first; i < first + n; i++) {
    p.fromArray(position, i * 3)
    const k = smoothstep(p.y, 1.655, 1.7)
    if (!k) continue
    p.sub(crown)
    const far = Math.hypot(p.x / inside.x, p.y / inside.y, p.z / inside.z)
    if (far > 1) p.multiplyScalar(lerp(1, 1 / far, k))
    p.add(crown).toArray(position, i * 3)
  }
}
// The normals of a head that has been given another shape. Corners split by a
// seam of the sheet lie in one place and share theirs.
const centre = vec(0, 1.63, -0.01),
  round = vec(1 / 0.08 ** 2, 1 / 0.125 ** 2, 1 / 0.1 ** 2)
function smooth(position: Float32Array, normal: Int8Array, visage: Float32Array, index: ArrayLike<number>, first: number, n: number) {
  const sums = new Map<string, V3>()
  const key = (i: number) => [0, 1, 2].map((k) => Math.round(position[(first + i) * 3 + k] * 5000)).join()
  const own = Array.from({ length: n }, (_, i) => {
    const k = key(i)
    let s = sums.get(k)
    if (!s) sums.set(k, (s = vec()))
    return s
  })
  const a = vec(), b = vec(), c = vec()
  for (let i = 0; i < index.length; i += 3) {
    a.fromArray(position, (first + index[i]) * 3)
    b.fromArray(position, (first + index[i + 1]) * 3).sub(a)
    c.fromArray(position, (first + index[i + 2]) * 3).sub(a)
    b.cross(c)
    for (let k = 0; k < 3; k++) own[index[i + k]].add(b)
  }
  for (const s of sums.values()) s.normalize()
  own.forEach((s, i) => {
    // The photograph has its own shadows. Lit again by every hollow of the head
    // they would add up to a skull: a rounder face takes the light.
    // So do the cheeks behind it, or what is left of their hollows would.
    const seen = visage[(first + i) * 3 + 2],
      [x, y, z] = [0, 1, 2].map((k) => position[(first + i) * 3 + k])
    const cheek = smoothstep(Math.abs(x), 0.02, 0.04) * smoothstep(y, 1.5, 1.53) * (1 - smoothstep(y, 1.69, 1.72)) * (1 - smoothstep(z, -0.03, 0.07)),
      even = Math.max(0.6 * seen, 0.85 * cheek)
    if (even) s = a.fromArray(position, (first + i) * 3).sub(centre).multiply(round).normalize().lerp(s, 1 - even).normalize()
    if (s.lengthSq() < 0.5) s = a.fromArray(position, (first + i) * 3).sub(centre).normalize()
    for (let k = 0; k < 3; k++) normal[(first + i) * 4 + k] = Math.round(s.getComponent(k) * 127)
    // A photograph from the front says nothing of the sides, and smears there:
    // toward the ears the head's own even skin takes over.
    if (seen) {
      const nose = Math.abs(x) < 0.022 && y > 1.585 && y < 1.645
      a.set(x, 0, z).sub(b.set(0, 0, -0.01)).multiply(c.set(1 / 0.075 ** 2, 0, 1 / 0.1 ** 2)).normalize()
      if (!nose) visage[(first + i) * 3 + 2] = seen * smoothstep(-a.z, 0.34, 0.74)
    }
  })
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
const thigh = 0.4,
  shin = 0.383
const upperArm = Math.hypot(0.036, 0.292),
  foreArm = Math.hypot(0.004, 0.245, 0.012)
export const armLength = upperArm + foreArm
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
const rest = (x: number, y: number, z: number) => basis(vec(x, y, z).normalize(), vec(1, 0, 0), new T.Quaternion()).invert()
const rests = { leg: rest(0, -1, 0), upper: [rest(-0.036, -0.292, 0), rest(0.036, -0.292, 0)], fore: [rest(-0.004, -0.245, -0.012), rest(0.004, -0.245, -0.012)] }

// Where things are carried when nobody is about to fire: place from the eye,
// then pitch, yaw and roll.
type Six = [number, number, number, number, number, number]
const ready = (name: string): Six => {
  if (name === 'Compound bow') return [0.1, -0.44, -0.4, -0.35, 0.5, 0.35]
  if (name === 'Chainsaw') return [0.2, -0.6, -0.26, 0.1, 0.45, -0.1]
  if (compacts.has(name)) return [0.035, -0.47, -0.33, -0.62, 0.05, 0]
  if (name === 'Nail gun') return [0.1, -0.46, -0.3, -0.5, 0.2, 0]
  if (thrown(weapons[name])) return name === 'Propane tank' || name === 'Cinder block' ? [0, -0.56, -0.36, 0, 0, 0] : [0.23, -0.5, -0.3, -0.1, 0.15, -0.05]
  return [0.115, -0.4, -0.25, -0.58, 0.5, 0.12]
}
// Up and about to: from the hip, reloading, or running with it.
const raised = (name: string): Six => {
  if (name === 'Chainsaw') return [0.2, -0.52, -0.28, 0.2, 0.45, -0.15]
  if (compacts.has(name)) return [0.04, -0.27, -0.42, 0, 0.03, 0]
  if (thrown(weapons[name])) return [0.24, -0.3, -0.3, -0.1, 0.15, -0.05]
  return [0.115, -0.285, -0.27, 0.02, 0.1, -0.03]
}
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
  /** What they ride in, and how it is drawn. */
  craft?: Vehicle
  model?: T.Object3D
  seat?: readonly (number | undefined)[]
}

export class Survivor extends T.Group {
  readonly gait = new Gait()
  private settled = 0
  readonly look: Look
  readonly body: T.SkinnedMesh
  readonly arms = new Arms()
  /** The gloves, left then right, and how firmly each has hold of the weapon. */
  readonly fists = [new T.Mesh(), new T.Mesh()]
  readonly hold = [1, 1]
  /** Knees and elbows in the figure's space, for the tests: left, right. */
  readonly joints = { knee: [vec(), vec()], elbow: [vec(), vec()], shoulder: [vec(), vec()], wrist: [vec(), vec()], hip: [vec(), vec()], ankle: [vec(), vec()], gap: [0, 0] }
  private readonly made: Built
  private seen: Player
  private pitch = 0
  private eager = 0
  private blade = 0
  private wound = 0
  private fall = 0
  private time = 0
  private fly = 0
  private was = ''
  private poles = [vec(-0.6, -1, 0.3), vec(0.6, -1, 0.3)]
  private pull = vec()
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

  constructor(p: Player) {
    super()
    this.look = personOf(p.id)
    this.made = bodyFor(this.look)
    this.seen = { ...p }
    this.pitch = p.pitch
    // Own list of what is drawn, on corners everyone dressed alike shares.
    const g = new T.BufferGeometry()
    for (const [name, a] of Object.entries(this.made.geometry.attributes)) g.setAttribute(name, a)
    g.setIndex(this.made.geometry.index)
    this.body = new T.SkinnedMesh(g, kit!.material)
    const bones = sculptedBones(this.made.shoulder)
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
      bench = !!p.seat && !basket,
      driving = !!p.vehicle && !wing && !basket
    const mode = p.hp <= 0 ? 'down' : wing ? 'wing' : driving ? 'drive' : bench ? 'bench' : falling ? 'fall' : hanging ? 'hang' : basket || p.seat ? 'ride' : 'foot'
    const afoot = mode === 'foot' || mode === 'ride' || mode === 'down'
    if (mode !== this.was) {
      this.was = mode
      this.gait.reset({ x: p.x, y: s.level, z: p.z, yaw: p.yaw, dt, floor: s.floor })
    }
    this.fall = clamp(this.fall + (mode === 'down' ? dt / 0.7 : -dt * 3), 0, 1)
    this.pitch = damp(this.pitch, p.pitch, 16, dt)
    const seated = mode === 'drive' || mode === 'bench'
    const yaw = mode === 'drive' ? craft!.yaw : wing ? craft!.yaw : p.yaw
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
    const flying = mode === 'foot' && !!p.vy && p.y > s.level + 0.02
    const base = flying || !afoot || p.y - s.level > 0.5 ? p.y : s.level
    const bladed = this.blade
    if (afoot) g.update({ x: spot.x, y: base, z: spot.z, yaw, dt, floor: s.floor, flying, vy: p.vy, bladed: bladed / 0.6 })
    const run = afoot ? g.run : 0,
      swing = afoot ? g.swing : 0

    // ---- The weapon, as its owner feels it ----
    const stowed = mode === 'drive' || mode === 'down' ? 1 : wing ? 1 - clamp(((craft!.wing!.out ?? 0) - 0.36) / 0.64, 0, 1) : 0
    const arms = this.arms,
      h = arms.handling
    arms.stowed = 0
    const lent = { ...seen, vehicle: '', hp: 1 } as Player
    arms.update(lent, dt, s.events)
    arms.settle(dt, s.away < 14)
    const a = h.aim * h.aim * (3 - 2 * h.aim),
      club = !!styles[name],
      toss = thrown(weapons[name]),
      pair = name === 'Propane tank' || name === 'Cinder block'
    const busy = bench || p.aim || p.reload > 0 || h.since < 0.9 || !!h.swing?.active,
      ahead = busy ? 1 : afoot && g.speed > 5.6 ? 0.3 : 0
    // Word of a shot comes with the shot: up with it at once.
    this.eager = this.eager < ahead ? Math.min(ahead, this.eager + dt / (h.since < 0.12 && !toss && !club ? 0.05 : 0.24)) : Math.max(ahead, this.eager - dt / 0.6)
    const up = smoothstep(this.eager, 0, 1)

    // ---- Hips ----
    const { bones } = this.body.skeleton
    const place = (i: number, q: T.Quaternion) => bones[i].quaternion.copy(R.copy(world[parents[i]]).invert()).multiply(q)
    let sit = 0,
      hipY = g.height,
      hipZ = 0,
      hipTurn = turn(g.hipYaw - yaw) + lerp(0.075, 0.11, run) * swing
    if (!afoot) {
      hipTurn = 0
      hipY = 0.87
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
      if (craft) {
        this.place(s, craft, aside, height, -ahead + 0.06)
        if (!s.model) this.rotation.set(0, -craft.yaw, 0, 'YXZ')
        this.quaternion.multiply(R.setFromAxisAngle(upward, -round))
      }
    } else if (wing) {
      const w = craft!.wing!
      sit = this.fly = damp(this.fly, w.landed ? 0 : 1, 7, dt)
      hipY = lerp(0.8, 0.72, sit)
      hipZ = lerp(0, -0.04, sit)
      this.place(s, craft!, 0, 0, 0)
      // The harness nods with the pilot after a shot.
      if (s.model) {
        this.quaternion.multiply(s.model.children[0].quaternion)
        s.model.userData.manned = true
      }
    } else if (mode === 'fall') {
      tip = -1.1
      hipY = 0.95
    }
    if (this.fall) {
      const f = this.fall * this.fall * (3 - 2 * this.fall)
      hipY = lerp(hipY, 0.13, f)
      hipZ = 0.35 * f
      tip = 1.45 * f
    }

    // ---- Back and head ----
    // The chest turns side on behind a long gun, a bow or a club, less so when
    // the hips already point the other way. The hips come round some of the way
    // with it: a back that twists at the belt alone carries its pack out sideways.
    const long = !compacts.has(name) && !toss && name !== 'Chainsaw'
    const want = (club ? 0.3 + 0.12 * up : long ? lerp(0.3, 0.54, up) : pair || name === 'Chainsaw' ? 0 : toss ? 0.12 : 0.16) * (1 - stowed) * (1 - 0.55 * smoothstep(-hipTurn, 0.1, 0.8))
    this.blade = damp(this.blade, mode === 'drive' ? 0 : want, 9, dt)
    const home = h.swing?.rest.pos
    const windup = club && home ? (h.position.x - home.x) * 1.5 : toss ? clamp(h.position.z + 0.43, -0.2, 0.5) * 1.5 : 0
    this.wound = damp(this.wound, clamp(windup, -0.75, 0.8), 30, dt)
    const breath = Math.sin(this.time * 1.4 + this.look.index),
      kick = h.since < 1 && !club && !toss ? Math.exp(-h.since * 13) * 0.045 : 0
    // Hips and shoulders turn against each other with every step, over the leg
    // that carries; the head stays all but still, and steadier behind the sights.
    const freely = 1 - 0.7 * a,
      sway = swing * lerp(0.13, 0.23, run) * freely,
      over = Math.sin(g.phase * Math.PI * 2) * clamp(g.speed / 1.6, 0, 1) * (afoot ? 1 - g.air : 0)
    const chestYaw = this.blade + this.wound - sway
    const lean = -0.065 - 0.23 * run * (g.ahead >= 0 ? 1 : 0.2) - 0.07 * a - 0.05 * up + kick + 0.007 * breath + (sit ? 0.1 * sit : 0) + g.dipped * 0.9
    const nod = this.pitch
    const hips = hipTurn + (afoot ? 0.4 * this.blade : 0)
    bones[0].position.set(-lerp(0.016, 0.009, run) * over, hipY, hipZ)
    world[0].setFromEuler(E.set(tip + lean * 0.35 + (sit ? 0.12 * sit : 0), -hips, 0.035 * swing * (1 - run), 'YXZ'))
    const f = this.fall
    world[1].setFromEuler(E.set((tip + lean + nod * lerp(0.28, 0.4, a)) * (1 - f) + f * 1.5, -chestYaw * (1 - f), (clamp(g.aside, -5, 5) * -0.012 - lerp(0.02, 0.035, run) * over * freely) * (1 - f), 'YXZ'))
    const tuck = long && !club && name !== 'Compound bow' ? a : 0
    const look = clamp(nod, -1.2, 1.2) * 0.92
    world[2].setFromEuler(E.set(f ? lerp(look, 1.5, f) : look - 0.06 * tuck, -clamp(gaze, -1.2, 1.2) + 0.2 * sway, -0.13 * tuck - 0.008 * over * freely, 'YXZ'))
    bones[0].quaternion.copy(world[0])
    place(1, world[1])
    place(2, world[2])
    const chest = at.chest.copy(bones[1].position).applyQuaternion(world[0]).add(bones[0].position),
      neck = at.neck.copy(bones[2].position).applyQuaternion(world[1]).add(chest)
    const eye = at.eye.set(0.031, 0.16, -0.085).applyQuaternion(world[2]).add(neck)

    // ---- The weapon, as others see it ----
    // The first person holds everything up in front of the eye. Seen from
    // outside that looks like a salute: bring it down to where people carry it,
    // and all the way up only on the sights.
    const from = hip(name),
      low = ready(name),
      high = raised(name)
    const calm = (1 - a) * (h.swing?.active ? 0 : 1)
    const six = from.map((v, i) => (club ? (i === 1 ? -0.2 * (1 - up) - 0.06 : i === 2 ? 0.08 : i === 3 ? 0 : 0) : lerp(low[i], high[i], up) - v)) as Six
    const inhand = at.gun.copy(h.position)
    inhand.x += six[0] * calm
    inhand.y += six[1] * calm
    inhand.z += six[2] * calm
    // Through the player's own eye the stock is a blur. From outside it would run
    // through the jaw: it goes beside the cheek, a little further out.
    if (tuck) inhand.add(tmp.set(0.036, -0.022, -0.02).multiplyScalar(tuck))
    const held = at.held.copy(h.quaternion)
    if (!club) held.premultiply(Q.setFromEuler(E.set(from[3], from[4], from[5], 'YXZ')).invert().premultiply(R.setFromEuler(E.set(from[3] + six[3] * calm, from[4] + six[4] * calm, from[5] + six[5] * calm, 'YXZ'))))
    // Running, the first person turns it right across the picture: no wrist does
    // that at the chest. Most of the way back.
    const cross = running(name),
      dash = h.sprint * h.sprint * (3 - 2 * h.sprint) * 0.85
    if (dash && !compacts.has(name)) held.premultiply(R.setFromEuler(E.set(cross[3] * dash, cross[4] * dash, cross[5] * dash, 'YXZ')).invert())
    // A club ready to swing stands up in front of the face: at ease it leans
    // out past the shoulder.
    if (club) held.premultiply(R.setFromEuler(E.set(0.12 * calm * (1 - up), 0, -lerp(0.8, 0.95, clamp(g.speed / 3, 0, 1)) * calm * (1 - up))))
    if (stowed) {
      inhand.y -= 0.45 * stowed
      held.multiply(Q.setFromEuler(E.set(-0.9 * stowed, 0, 0)))
    }
    const line = Q.setFromEuler(E.set(nod * lerp(0.3, 1, Math.max(a, up * 0.85)), -gaze, 0, 'YXZ'))
    // It goes along with the shoulders it hangs from.
    line.premultiply(R.setFromAxisAngle(thumb, 0.6 * sway * (1 - a)))
    inhand.applyQuaternion(line).add(eye)
    held.premultiply(line)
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

    // ---- Shoulders, and hands on what they hold ----
    const goals = at.goals
    for (const side of [-1, 1]) {
      const i = side < 0 ? 0 : 1,
        glove = arms.hand(side)
      const free = stowed > 0.5 || !glove.visible
      this.hold[i] = clamp(this.hold[i] + (free ? -dt : dt) * 6, 0, 1)
      const goal = goals[i]
      goal.q.copy(held).multiply(glove.quaternion)
      goal.p.copy(glove.position).applyQuaternion(held).add(inhand)
      const fist = this.fists[i]
      if (glove.visible || !fist.geometry.userData.wrist) fist.geometry = glove.geometry
      // The hand that works a reload was made for an eye above it: from outside
      // it would go through the ribs on its way. Round the front instead.
      const w = this.wrist(i, goal, tmp2),
        c = tmp3.copy(w).sub(chest).applyQuaternion(R.copy(world[1]).invert())
      const tall = smoothstep(c.y, -0.3, -0.16) * (1 - smoothstep(c.y, 0.38, 0.5)),
        x = clamp(c.x, -0.27, 0.27),
        front = -0.2 * Math.sqrt(1 - (x / 0.29) ** 2)
      if (tall && c.z > front && (side < 0 || x < 0.1)) {
        const push = tmp4.set(0, 0, (front - c.z) * tall).applyQuaternion(world[1])
        if (side < 0) goal.p.add(push)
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
    for (let n = 0; n < 4; n++)
      for (const i of [0, 1]) {
        if (this.hold[i] < 0.5) continue
        const w = this.wrist(i, goals[i], tmp2).add(this.pull),
          d = tmp3.subVectors(w, this.joints.shoulder[i]),
          l = d.length()
        if (l > longest) this.pull.addScaledVector(d, -(l - longest) / l)
      }
    arms.position.copy(inhand).add(this.pull)
    arms.quaternion.copy(held)
    arms.visible = stowed < 0.98 && s.away < (s.small ? 60 : 140)

    for (const side of [-1, 1]) {
      const i = side < 0 ? 0 : 1,
        goal = goals[i],
        firm = this.hold[i] * this.hold[i] * (3 - 2 * this.hold[i])
      goal.p.add(this.pull)
      if (firm < 1) {
        this.idle(i, s, mode, swing, run, chest)
        goal.p.lerp(loose.p, 1 - firm)
        goal.q.slerp(loose.q, 1 - firm)
      }
      this.arm(i, goal, dt)
      const fist = this.fists[i]
      fist.position.copy(goal.p)
      fist.quaternion.copy(goal.q)
      fist.visible = s.away < (s.small ? 45 : 90)
    }

    // ---- Legs ----
    for (const i of [0, 1]) this.leg(i, mode, sit, s, yaw, p)

    // ---- What to draw ----
    const m = this.made,
      near = !s.small && s.away < 26,
      bare = wing || seated
    if (near) this.body.geometry.setDrawRange(0, bare ? m.packed : m.near)
    else this.body.geometry.setDrawRange(m.near, bare ? m.lessPacked : m.less)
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
  // Shoulders come forward with a reach.
  private shoulder(i: number, chest: V3) {
    const side = i ? 1 : -1,
      out = this.joints.shoulder[i]
    out.set(this.made.shoulder * side, 0.425, 0).applyQuaternion(world[1]).add(chest)
    const w = this.wrist(i, at.goals[i], tmp2).sub(out),
      l = w.length()
    out.addScaledVector(w, (0.045 * this.hold[i] * smoothstep(l, 0.36, 0.56)) / Math.max(l, 1e-3))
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
    } else if (mode === 'down') {
      loose.w.set(side * 0.42, 0.1, 0.5)
      loose.d.set(side * -0.2, 0.1, 0.4)
      loose.u.set(0, 0.2, -1)
    } else if (mode === 'fall') {
      loose.w.set(side * 0.3, 0.12, -0.22).applyQuaternion(world[1]).add(root)
      loose.d.set(side * -0.4, -0.1, 0.4)
      loose.u.set(0, 0.3, -1)
    } else {
      // Swinging opposite the legs, the elbow closing up as they run.
      const beat = swing * side * -1
      const lift = beat * lerp(0.42, 0.78, run) + lerp(0.06, 0.12, run),
        bent = lerp(0.3, 1.45, run) + Math.max(0, beat) * 0.35 + 0.25 * g.air
      const out = side * (0.13 + 0.05 * run + 0.5 * g.air)
      tmp2.set(Math.sin(out), -Math.cos(out) * Math.cos(lift), -Math.sin(lift)).multiplyScalar(upperArm)
      loose.d.set(side * (0.04 - 0.35 * smoothstep(bent, 0.6, 1.5)), -Math.cos(lift + bent), -Math.sin(lift + bent)).normalize()
      loose.w.copy(root).add(tmp2).addScaledVector(loose.d, foreArm)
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
    const pole = tmp5.set(side * 0.42, -1, 0.3).addScaledVector(axis, 0.35)
    pole.addScaledVector(reach, -pole.dot(reach)).normalize()
    // Never across the body.
    if (pole.x * side < 0.12) pole.x = side * 0.12
    const kept = this.poles[i].lerp(pole, 1 - Math.exp(-dt * 18)).normalize()
    bend(root, tip, upperArm, foreArm, kept, j.elbow[i])
    // Nor into the ribs or what is worn over them: it slides round the outside.
    for (let n = 0; n < 5; n++) {
      const e = tmp3.copy(j.elbow[i]).sub(at.chest).applyQuaternion(R.copy(world[1]).invert())
      const deep = 1 - Math.hypot(e.x / 0.2, (e.z + 0.012) / 0.172)
      const tall = smoothstep(e.y, -0.12, -0.02) * (1 - smoothstep(e.y, 0.3, 0.42))
      if (deep <= 0 || !tall) break
      const astray = e.x * side < 0
      e.set(side * 1.5 + (astray ? 0 : e.x / 0.04), 0, astray ? -2 : Math.min(0, e.z + 0.012) / 0.0296).normalize().multiplyScalar(deep * tall * 0.2).applyQuaternion(world[1])
      const line = tmp5.subVectors(tip, root).normalize()
      e.add(j.elbow[i]).sub(root)
      kept.copy(e).addScaledVector(line, -e.dot(line)).normalize()
      bend(root, tip, upperArm, foreArm, kept, j.elbow[i])
    }
    j.gap[i] = wanted.distanceTo(tip)
    const { bones } = this.body.skeleton,
      b = 3 + 4 * i
    // The shoulder's own place, which a reach moves.
    bones[b].position.copy(root).sub(at.chest).applyQuaternion(R.copy(world[1]).invert())
    const along = tmp2.subVectors(j.elbow[i], root).normalize(),
      fore = tmp3.subVectors(tip, j.elbow[i]).normalize(),
      hinge = tmp4.crossVectors(along, fore)
    if (hinge.lengthSq() < 1e-6) hinge.crossVectors(kept, along)
    hinge.normalize()
    basis(along, hinge, world[b]).multiply(rests.upper[i])
    basis(fore, hinge, world[b + 1]).multiply(rests.fore[i])
    bones[b].quaternion.copy(R.copy(world[1]).invert()).multiply(world[b])
    bones[b + 1].quaternion.copy(R.copy(world[b]).invert()).multiply(world[b + 1])
  }
  private leg(i: number, mode: string, sit: number, s: Scene, yaw: number, p: Player) {
    const side = i ? 1 : -1,
      { bones } = this.body.skeleton,
      b = 5 + 4 * i,
      j = this.joints,
      g = this.gait,
      f = g.feet[i]
    const root = j.hip[i].copy(bones[b].position).applyQuaternion(world[0]).add(bones[0].position),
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
      if (this.fall) tip.lerp(tmp.set(side * 0.13, 0.1, -0.42), this.fall)
    } else if (mode === 'wing') {
      const w = s.craft!.wing!,
        speed = clamp(Math.abs(s.craft!.speed) / 5, 0, 1),
        wave = w.phase + (i ? 0 : Math.PI)
      // A run-up in the harness, then the knees up over the seat's edge.
      const go = Math.sin(wave) * speed,
        lift = Math.max(0, Math.cos(wave)) * speed
      tip.set(side * 0.11, sole + 0.02 + 0.2 * lift, -0.02 - 0.36 * go)
      tilt = 0.5 * Math.max(0, -go) + 0.4 * lift
      tip.lerp(tmp.set(side * 0.125, 0.33 + 0.012 * Math.sin(this.time * 1.7 + i), -0.47), sit)
      tilt = lerp(tilt, 0.25, sit)
    } else if (mode === 'hang') {
      tip.set(side * 0.1, 0.13 + 0.03 * Math.sin(this.time * 1.3 + i * 1.7), -0.06 - 0.05 * i)
      tilt = 0.45
    } else if (mode === 'fall') {
      tip.set(side * 0.2, 0.42, 0.42).applyQuaternion(world[0]).add(tmp.set(0, 0.15, 0.1))
      tip.set(side * 0.19, 1.1, 0.68)
      tilt = 1.2
    } else {
      tip.set(side * 0.13, mode === 'drive' ? -0.18 : -0.3, mode === 'drive' ? -0.62 : -0.44)
      tilt = mode === 'drive' ? -0.35 : 0
      if (mode === 'bench') {
        // Knees and feet stay with the hips while the back turns.
        tip.applyAxisAngle(upward, -this.settled)
        toe = this.settled
      }
    }
    // The knee goes the way the toes and the hips point, between them.
    const way = grounded ? lerp(turn(g.hipYaw - yaw), toe, 0.5) : toe
    const pole = tmp5.set(Math.sin(way) + side * 0.06, grounded ? 0 : 0.5, -Math.cos(way))
    bend(root, tip, thigh, shin, pole, j.knee[i])
    const along = tmp2.subVectors(j.knee[i], root).normalize(),
      low = tmp3.subVectors(tip, j.knee[i]).normalize(),
      hinge = tmp4.crossVectors(tmp6.subVectors(tip, root), pole).normalize()
    basis(along, hinge, world[b]).multiply(rests.leg)
    basis(low, hinge, world[b + 1]).multiply(rests.leg)
    bones[b].quaternion.copy(R.copy(world[0]).invert()).multiply(world[b])
    bones[b + 1].quaternion.copy(R.copy(world[b]).invert()).multiply(world[b + 1])
    Q.setFromEuler(E.set(-tilt, -toe, 0, 'YXZ'))
    bones[11 + i].quaternion.copy(R.copy(world[b + 1]).invert()).multiply(Q)
    void p
  }
  dispose() {
    this.body.skeleton.dispose()
    // The corners and the weapons belong to everybody.
    this.arms.dispose()
  }
}
const longest = armLength - 0.018
const parents = [-1, 0, 1]
const world = Array.from({ length: 13 }, () => new T.Quaternion())
type Goal = { p: V3; q: T.Quaternion }
const at = { chest: vec(), neck: vec(), eye: vec(), gun: vec(), palm: vec(), held: new T.Quaternion(), goals: [0, 1].map((): Goal => ({ p: vec(), q: new T.Quaternion() })) }
const loose = { p: vec(), q: new T.Quaternion(), w: vec(), d: vec(), u: vec() }
const thumb = vec(0, 1, 0)
const tmp2 = vec(), tmp3 = vec(), tmp4 = vec(), tmp5 = vec(), tmp6 = vec()
// A turn that carries z along one direction and y toward another.
function basis2(z: V3, y: V3, out: T.Quaternion) {
  const c = chain.copy(z).normalize(),
    b = outward.copy(y).addScaledVector(c, -y.dot(c)).normalize()
  return out.setFromRotationMatrix(M.makeBasis(tmp.crossVectors(b, c), b, c))
}
