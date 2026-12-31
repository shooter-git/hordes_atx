import * as T from 'three'
import { beamGlsl, beamUniforms } from './darkness'
import { heatGlsl, heatUniforms } from './heatShade'
import { cloud, noise, step } from './puffs'

// Marks left on the world: bullet strikes by surface, blood, scorched ground,
// ripples. One pool, one draw call; the oldest mark makes way for the next.

export const mark = { hole: 0, brick: 2, glass: 3, metal: 5, wood: 6, dirt: 7, splat: 8, smear: 9, pool: 10, drops: 11, scorch: 12, ember: 13, ripple: 14, patch: 15 }
export const scarCaps = [44, 90, 170, 280]
export type Scar = {
  x: number; y: number; z: number
  // The way the surface faces.
  n: T.Vector3
  // Metres across, how long it lasts, and how it grows into its size.
  size: number; life: number; age: number
  from: number; spread: number
  // Stretch along its own length, and which way that points in the world.
  long: number; turn: number; lie?: T.Vector3
  look: number; add: number
  r: number; g: number; b: number; alpha: number
  still: boolean
  // Kept when the pool is full, and seconds until the red has gone brown.
  keep: boolean; dry: number
}
// The pool under a body stays as long as the body does (horde.corpse.life in
// src/sim.ts), drying as it goes.
export const pools = { life: 240, dry: 90, share: 0.45 }
const side = 128, across = 4
const hash = (i: number, s: number) => noise(i * 7.31 + 0.5, s * 3.17 + 0.5, 77)

type Texel = [number, number, number, number]
// Colour and cover of a mark at u, v from -1 to 1. Colours are kept grey or
// near it where the pool tints them.
function paint(n: number, u: number, v: number): Texel {
  const r = Math.hypot(u, v), a = Math.atan2(v, u), rim = 1 - step(0.86, 0.99, Math.max(Math.abs(u), Math.abs(v)))
  const rough = cloud(Math.cos(a) * 2.2 + n * 9, Math.sin(a) * 2.2 + 4, 200 + n, 3), grain = cloud(u * 9, v * 9, 220 + n, 3)
  if (n < 3) {
    // A crater: dark at the bottom, pale broken stone, dust round it.
    const edge = (n === 2 ? 0.5 : 0.42) * (0.5 + rough), pit = 1 - step(0.08, 0.2, r)
    const chip = 1 - step(edge * 0.86, edge, r), dust = Math.max(0, 1 - r) ** 2 * 0.35 * (0.5 + grain)
    const lit = 0.62 + 0.5 * (grain - 0.5) + (v < 0 ? 0.16 : -0.22) * step(0.1, edge, r)
    const tone: Texel = n === 2 ? [0.62, 0.36, 0.27, 0] : [0.66, 0.64, 0.6, 0]
    const k = (1 - pit) * lit
    const cover = Math.max(chip * 0.92, dust)
    return [tone[0] * (chip ? k : 0.8), tone[1] * (chip ? k : 0.8), tone[2] * (chip ? k : 0.8), cover * rim]
  }
  if (n === 3 || n === 4) {
    // Glass: a hole, a frosted ring and cracks running out of it.
    let crack = 0
    const rays = n === 3 ? 11 : 8
    for (let i = 0; i < rays; i++) {
      const at = ((i + 0.7 * hash(i, n)) / rays) * 6.283, wander = (noise(r * 6 + i * 3, n, 9) - 0.5) * 0.3 * r
      const off = Math.abs(Math.atan2(Math.sin(a - at - wander), Math.cos(a - at - wander))) * r
      const reach = 0.45 + 0.5 * hash(i, n + 3)
      crack = Math.max(crack, (1 - step(0.004, 0.024, off)) * (1 - step(reach * 0.75, reach, r)))
    }
    for (const at of [0.2, 0.37]) crack = Math.max(crack, (1 - step(0.004, 0.02, Math.abs(r - at * (0.8 + 0.4 * rough)))) * 0.7 * (grain > 0.45 ? 1 : 0.2))
    const frost = (1 - step(0.08, 0.19, r)) * 0.9, hole = 1 - step(0.045, 0.07, r)
    const c = hole ? 0.03 : 0.86
    return [c, c, c * 1.02, Math.max(crack * 0.8, frost, hole) * rim]
  }
  if (n === 5) {
    // Sheet metal: a punched hole, bright torn lip, paint flaked round it.
    const hole = 1 - step(0.13, 0.17, r), lip = step(0.13, 0.17, r) * (1 - step(0.24, 0.3 + 0.12 * rough, r))
    const flake = 1 - step(0.32 + 0.4 * rough * rough, 0.42 + 0.44 * rough * rough, r)
    const c = hole > 0.5 ? 0.02 : lip > 0.3 ? 0.75 + 0.2 * v : 0.3
    return [c, c, c, Math.max(hole, lip, flake * 0.8) * rim]
  }
  if (n === 6) {
    // Wood splits with the grain, up and down.
    const split = 1 - step(0.05, 0.13 + 0.1 * noise(v * 9, 3, 5), Math.abs(u) + Math.max(0, Math.abs(v) - 0.42) * 0.3)
    const torn = 1 - step(0.18, 0.34, Math.hypot(u * 1.5, v * 0.62) + (grain - 0.5) * 0.3)
    const c = split > 0.4 && r < 0.3 ? 0.05 : 0.62 + 0.25 * noise(u * 26, v * 2, 8)
    return [c, c * 0.76, c * 0.5, Math.max(split * (1 - step(0.5, 0.95, Math.abs(v))), torn) * rim]
  }
  if (n === 7) {
    const f = cloud(u * 4, v * 4, 61, 4), d = 1 - step(0.3, 0.75, r + (0.5 - f) * 0.9)
    const c = 0.24 + 0.3 * (f - 0.4) + (r < 0.2 ? -0.12 : 0)
    return [c, c * 0.82, c * 0.62, d * 0.85 * rim]
  }
  if (n === 8 || n === 9 || n === 11) {
    // Blood thrown on a surface. A smear runs up the picture and breaks up.
    let d = 0
    const long = n === 9, beads = n === 11 ? 34 : 30
    if (n !== 11) {
      const y = long ? (v + 0.45) / 1.0 : v, body = Math.hypot(u * (long ? 1.7 : 1), y)
      d = 1 - step(0.2, 0.42, body - (cloud(u * 3 + 5, v * 3, 80 + n, 3) - 0.4) * 0.65)
    }
    for (let i = 0; i < beads; i++) {
      const far = hash(i, n + 20), turn = hash(i, n + 30) * 6.283
      const cx = long ? (hash(i, 41) - 0.5) * 0.9 * (0.4 + far) : Math.cos(turn) * (0.25 + 0.65 * far), cy = long ? -0.4 + 1.3 * far : Math.sin(turn) * (0.25 + 0.65 * far)
      const s = (0.022 + 0.075 * hash(i, 51) ** 2) * (1.15 - 0.6 * far)
      // Beads pull out along the way they flew.
      const dx = u - cx, dy = v - cy, fx = long ? 0 : Math.cos(turn), fy = long ? 1 : Math.sin(turn)
      const along = dx * fx + dy * fy, over = dx * -fy + dy * fx
      d = Math.max(d, 1 - step(0.7, 1, Math.hypot(along / (s * 2.1), over / s)))
    }
    const c = 0.72 + 0.4 * (grain - 0.5)
    return [c, c, c, d * rim]
  }
  if (n === 10) {
    const f = cloud(u * 2.2 + 3, v * 2.2 + 8, 99, 3), d = 1 - step(0.62, 0.7, r + (0.5 - f) * 0.62)
    // A wet edge catches the light.
    const c = 0.72 + 0.5 * step(0.5, 0.64, r + (0.5 - f) * 0.62)
    return [c, c, c, d * rim]
  }
  if (n === 12) {
    // Scorch: soot thrown outward in rays, burnt pale at the very middle.
    const ray = cloud(Math.cos(a) * 5 + 2, Math.sin(a) * 5 + 2, 121, 4), d = Math.max(0, 1 - r / (0.42 + 0.95 * ray * ray + 0.12))
    const c = 0.012 + 0.03 * (1 - step(0, 0.22, r)) + 0.02 * grain
    return [c * 1.06, c, c * 0.94, Math.min(0.93, d * 1.9) * (0.7 + 0.5 * grain) * rim]
  }
  if (n === 13) {
    const f = cloud(u * 5, v * 5, 131, 4)
    return [1, 1, 1, Math.max(0, 1 - r) ** 1.5 * (0.35 + 0.9 * f)]
  }
  if (n === 14) return [1, 1, 1, (Math.exp(-(((r - 0.82) / 0.05) ** 2)) + 0.5 * Math.exp(-(((r - 0.55) / 0.045) ** 2))) * rim]
  const f = cloud(u * 2.5, v * 2.5, 141, 4)
  const c = 0.86 + 0.28 * (cloud(u * 8, v * 8, 143, 3) - 0.5)
  return [c, c, c, (1 - step(0.72, 0.92, r + (0.5 - f) * 0.35)) * rim]
}
let sheet: T.DataTexture | undefined
function pictures() {
  if (sheet) return sheet
  const w = side * across, data = new Uint8Array(w * w * 4)
  const byte = (x: number) => Math.round(Math.max(0, Math.min(1, x)) * 255)
  for (let n = 0; n < across * across; n++)
    for (let y = 0; y < side; y++)
      for (let x = 0; x < side; x++) {
        const t = paint(n, ((x + 0.5) / side) * 2 - 1, ((y + 0.5) / side) * 2 - 1)
        const i = ((Math.floor(n / across) * side + y) * w + (n % across) * side + x) * 4
        for (let c = 0; c < 4; c++) data[i + c] = byte(t[c])
      }
  sheet = new T.DataTexture(data, w, w, T.RGBAFormat)
  sheet.magFilter = T.LinearFilter
  sheet.minFilter = T.LinearMipmapLinearFilter
  sheet.generateMipmaps = true
  sheet.anisotropy = 4
  sheet.needsUpdate = true
  return sheet
}

const vertex = `
attribute vec4 tint; attribute vec2 kind;
varying vec2 vUv; varying vec4 vTint; varying float vAdd,vFar; varying vec3 vBeam;
${beamGlsl}
void main(){
  vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.);
  vBeam=beamOn(mv.xyz);
  vTint=tint; vAdd=kind.y; vFar=length(mv.xyz);
  float n=floor(kind.x+.5);
  vUv=(vec2(mod(n,4.),floor(n/4.))+uv*.984+.008)/4.;
  gl_Position=projectionMatrix*mv;
}`
const fragment = `
uniform sampler2D sheet; uniform vec3 ambient,haze; uniform float fog,burns;
varying vec2 vUv; varying vec4 vTint; varying float vAdd,vFar; varying vec3 vBeam;
${heatGlsl}
void main(){
  vec4 t=texture2D(sheet,vUv);
  float a=t.a*vTint.a;
  if(a<.01)discard;
  if(heatOn.x>0.){
    // Embers glow, and blood is warm for as long as it is red.
    float blood=1.-smoothstep(.12,.36,vTint.g/max(.002,vTint.r));
    if(vAdd<.5)a*=.25+.65*blood;
    gl_FragColor=vec4(heatOut(vAdd>.5?.9:heatOn.y+.03+.36*blood).rgb*a,a);
    return;
  }
  float clear=exp(-fog*fog*vFar*vFar);
  vec3 c=vTint.rgb*t.rgb;
  c=vAdd>.5?c*clear*burns:mix(haze,c*(ambient+vBeam),clear);
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-vAdd));
}`
const up = new T.Vector3(0, 1, 0), forward = new T.Vector3(0, 0, -1)
const blank = { x: 0, y: 0, z: 0, size: 0.1, life: 20, age: 0, from: 1, spread: 0, long: 1, turn: 0, lie: undefined, look: 0, add: 0, r: 1, g: 1, b: 1, alpha: 1, still: false, keep: false, dry: 0 }

export class Scars extends T.InstancedMesh<T.BufferGeometry, T.ShaderMaterial> {
  private pool: Scar[] = []
  private next = 0
  private limit = scarCaps[2]
  private once: Scar[] = []
  private used = 0
  private tint: T.InstancedBufferAttribute
  private kind: T.InstancedBufferAttribute
  private rgb = new T.Color()
  private bx = new T.Vector3()
  private by = new T.Vector3()
  private bz = new T.Vector3()
  private m = new T.Matrix4()
  constructor() {
    const most = scarCaps[3] + 160, g = new T.PlaneGeometry(1, 1)
    const tint = new T.InstancedBufferAttribute(new Float32Array(most * 4), 4), kind = new T.InstancedBufferAttribute(new Float32Array(most * 2), 2)
    g.setAttribute('tint', tint)
    g.setAttribute('kind', kind)
    super(g, new T.ShaderMaterial({
      vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false, side: T.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6,
      blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
      uniforms: { sheet: { value: pictures() }, ambient: { value: new T.Color(1, 1, 1) }, haze: { value: new T.Color(1, 1, 1) }, fog: { value: 0 }, burns: { value: 1 }, ...beamUniforms, ...heatUniforms },
    }), most)
    this.tint = tint
    this.kind = kind
    this.count = 0
    this.frustumCulled = false
    this.renderOrder = 2
    this.name = 'scars'
  }
  get live() {
    return this.pool.filter((s) => s.age < s.life).length
  }
  setQuality(q: number) {
    this.limit = scarCaps[Math.max(0, Math.min(3, q))]
    this.pool.length = Math.min(this.pool.length, this.limit)
    if (this.next >= this.limit) this.next = 0
  }
  empty() {
    for (const s of this.pool) s.life = 0
    this.used = 0
  }
  private fill(s: Scar, color: number, o: Partial<Scar>) {
    const n = s.n
    Object.assign(s, blank, o)
    s.n = n.copy(o.n ?? up)
    this.rgb.setHex(color)
    s.r = this.rgb.r
    s.g = this.rgb.g
    s.b = this.rgb.b
    return s
  }
  stamp(color: number, o: Partial<Scar>) {
    const i = o.keep ? this.room() : this.spare()
    return this.fill((this.pool[i] ??= { ...blank, n: new T.Vector3() }), color, o)
  }
  // The oldest place, passing over what is to be kept: bullet holes make way
  // for each other and not for the blood under the dead.
  private spare() {
    for (let tries = 0; tries < this.limit; tries++) {
      const i = this.next, s = this.pool[i]
      this.next = (this.next + 1) % this.limit
      if (!s?.keep || s.age >= s.life) return i
    }
    return this.next
  }
  // Of the kept ones, too, there are only so many: the farthest off goes.
  private room() {
    const kept = this.pool.map((s, i) => [s, i] as const).filter(([s]) => s.keep && s.age < s.life)
    if (kept.length < this.limit * pools.share) return this.spare()
    const far = (s: Scar) => (s.x - this.eye.x) ** 2 + (s.z - this.eye.z) ** 2
    return kept.reduce((a, b) => (far(b[0]) > far(a[0]) ? b : a))[1]
  }
  eye: { x: number; z: number } = { x: 0, z: 0 }
  now(color: number, o: Partial<Scar>) {
    if (this.used >= 150) return
    this.fill((this.once[this.used++] ??= { ...blank, n: new T.Vector3() }), color, o)
  }
  private put(i: number, s: Scar) {
    // Grows from its first size to its last, then fades at the end of its life.
    const f = s.spread ? Math.min(1, s.age / s.spread) : 1
    const size = s.size * (s.from + (1 - s.from) * (1 - (1 - f) ** 2))
    this.bz.copy(s.n)
    const lie = s.lie ?? (Math.abs(s.n.y) > 0.7 ? forward : up)
    this.by.copy(lie).addScaledVector(s.n, -lie.dot(s.n))
    if (this.by.lengthSq() < 1e-6) this.by.set(1, 0, 0).addScaledVector(s.n, -s.n.x)
    this.by.normalize()
    if (s.turn) this.by.applyAxisAngle(s.n, s.turn)
    this.bx.crossVectors(this.by, this.bz)
    this.m.makeBasis(this.bx.multiplyScalar(size), this.by.multiplyScalar(size * s.long), this.bz)
    this.m.setPosition(s.x, s.y, s.z)
    this.setMatrixAt(i, this.m)
    // Blood goes from red to a dull brown.
    const old = s.dry ? Math.min(1, s.age / s.dry) : 0
    this.tint.setXYZW(i, s.r * (1 - 0.5 * old), s.g + 0.005 * old, s.b + 0.001 * old, s.alpha * Math.min(1, (s.life - s.age) / Math.min(4, s.life * 0.5)))
    this.kind.setXY(i, s.look, s.add)
  }
  update(dt: number) {
    let n = 0
    for (const s of this.pool) {
      if (s.age >= s.life) continue
      s.age += dt
      if (s.age < s.life) this.put(n++, s)
    }
    for (let i = 0; i < this.used; i++) this.put(n++, this.once[i])
    this.used = 0
    this.count = n
    this.visible = n > 0
    if (!n) return
    for (const a of [this.instanceMatrix, this.tint, this.kind]) {
      a.clearUpdateRanges()
      a.addUpdateRange(0, n * a.itemSize)
      a.needsUpdate = true
    }
  }
}
