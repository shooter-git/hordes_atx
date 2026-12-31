import * as T from 'three'
import { beamGlsl, beamUniforms } from './darkness'
import { heatGlsl, heatUniforms } from './heatShade'

// Every loose speck in the air: smoke, flame, sparks, grit, blood and spray.
// One pool with a hard cap, drawn as one instanced mesh, so a street on fire
// costs a single draw call however much is in the air.

// Pictures in the sheet, four to a row.
export const look = { glow: 0, smoke: 1, flame: 4, spark: 7, drop: 8, grit: 10, spray: 11, ring: 12, star: 13, wisp: 14 }
// lit takes the light of the scene; fire runs down its own heat from white
// to red; glow is plain coloured light.
export const lit = 0, fire = 1, glow = 2

export type Puff = {
  x: number; y: number; z: number
  vx: number; vy: number; vz: number
  // Metres across at birth, and how many times that at the end.
  size: number; grow: number
  life: number; age: number
  look: number; mode: number
  r: number; g: number; b: number; alpha: number
  // Air resistance per second, and what gravity does (negative rises).
  drag: number; fall: number
  roll: number; spin: number
  // Drawn out along its path by this many seconds of travel.
  streak: number
  // Where it lands, and how much of its speed it keeps when it does.
  floor: number; bounce: number
  // Share of its life spent fading in.
  rise: number
  // How readily the wind takes it.
  wind: number
  // Its turn to go when there is too much to paint: 0 to 1, the highest first.
  spare: number
}
const blank: Puff = {
  x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 0.1, grow: 1, life: 0, age: 0, look: 0, mode: 0,
  r: 1, g: 1, b: 1, alpha: 1, drag: 0, fall: 0, roll: 0, spin: 0, streak: 0, floor: -Infinity, bounce: 0, rise: 0, wind: 0, spare: 0,
}
// How many at once on Low, Medium, High and Ultra, and how many screenfuls
// of them may be painted over each other.
export const caps = [150, 300, 620, 960]
const cover = [1.3, 2.2, 4.5, 7]
// The scatter wanted for a richer picture, as a share of what is asked for.
export const richness = [0.45, 0.7, 1, 1.25]

// ---- The sheet ----
const side = 128, across = 4
function hash(x: number, y: number, s: number) {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
const ease = (t: number) => t * t * (3 - 2 * t)
export const step = (a: number, b: number, x: number) => ease(Math.max(0, Math.min(1, (x - a) / (b - a))))
export function noise(x: number, y: number, s: number) {
  const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j)
  const a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}
export function cloud(x: number, y: number, s: number, octaves = 4) {
  let sum = 0, k = 0.5, all = 0
  for (let i = 0; i < octaves; i++) {
    sum += k * noise(x, y, s + i * 17)
    all += k
    k *= 0.5
    x *= 2.03
    y *= 2.03
  }
  return sum / all
}
// Density and shade of one picture at u, v from -1 to 1 (v up).
function paint(n: number, u: number, v: number): [number, number] {
  const r = Math.hypot(u, v), rim = 1 - step(0.82, 0.99, Math.max(Math.abs(u), Math.abs(v)))
  if (n === look.glow) return [Math.max(0, 1 - r) ** 2.2, 1]
  if (n >= look.smoke && n < look.flame) {
    // Billows: round lobes eaten away at the edge, lit from above.
    const wx = cloud(u * 1.7 + 9, v * 1.7, n * 7, 3) - 0.5, wy = cloud(u * 1.7, v * 1.7 + 5, n * 11, 3) - 0.5
    const f = cloud(u * 2.6 + wx * 1.6 + 3, v * 2.6 + wy * 1.6 + 7, n * 31, 5)
    const body = Math.max(0, 1 - r * 1.04 - (0.62 - f) * 0.95)
    const f2 = cloud(u * 2.6 + wx * 1.6 + 3 + 0.12, v * 2.6 + wy * 1.6 + 7 + 0.34, n * 31, 5)
    return [Math.min(1, body * 1.7) * rim, Math.max(0, Math.min(1, 0.5 + 0.28 * v + (f - f2) * 2.6))]
  }
  if (n >= look.flame && n < look.spark) {
    // A tongue: broad at the foot, torn and forked at the tip.
    const h = (v + 1) / 2, bend = (cloud(h * 2.2 + n * 3, n, 5, 2) - 0.5) * 0.9 * h
    const width = 0.62 * Math.sin(Math.PI * Math.min(1, 0.22 + h * 0.8)) ** 0.8 * (1 - h * 0.55)
    const tear = cloud(u * 3.1 + n * 5, h * 3.4 - n, n * 13, 4)
    const d = 1 - Math.abs(u - bend) / Math.max(0.02, width) - (0.72 - tear) * (0.5 + 1.9 * h)
    // Its foot is round and thin, where the fuel is still only vapour.
    const foot = step(0.02, 0.4, h - 0.5 * (u - bend) * (u - bend))
    return [Math.max(0, Math.min(1, d * 1.25)) * foot * rim, 1]
  }
  if (n === look.spark) {
    // A streak with a bright head at the top.
    const h = (v + 1) / 2
    return [Math.max(0, 1 - Math.abs(u) * (1.6 + 2.4 * (1 - h))) ** 1.5 * h ** 1.4 * (1 - step(0.9, 1, h)), 1]
  }
  if (n === look.drop || n === look.drop + 1) {
    // A thrown sheet of fluid breaking into strings and beads.
    let d = 0
    for (let i = 0; i < 9; i++) {
      const a = hash(i, n, 3) * 6.283, k = Math.sqrt(hash(i, n, 5)) * 0.68, s = 0.08 + 0.2 * hash(i, n, 7) ** 2
      const x = u - Math.cos(a) * k, y = v - Math.sin(a) * k
      d = Math.max(d, 1 - Math.hypot(x, y * (n === look.drop ? 1 : 0.6)) / s)
    }
    const core = 1 - r / (0.5 * (0.55 + cloud(u * 4 + 3, v * 4, n * 9, 3)))
    d = Math.max(d, core)
    return [Math.max(0, Math.min(1, d * 3)) * rim, Math.min(1, 0.45 + 0.55 * cloud(u * 5, v * 5 + 2, n, 2) + (v > 0.1 ? 0.2 : 0))]
  }
  if (n === look.grit) {
    const f = cloud(u * 4 + 11, v * 4, 91, 4)
    let d = Math.max(0, 1 - r * 1.15 - (0.7 - f) * 1.5) * 0.7
    for (let i = 0; i < 14; i++) {
      const a = hash(i, 4, 13) * 6.283, k = hash(i, 5, 13) * 0.85, s = 0.025 + 0.05 * hash(i, 6, 13)
      d = Math.max(d, 1.4 - Math.hypot(u - Math.cos(a) * k, v - Math.sin(a) * k) / s)
    }
    return [Math.min(1, d) * rim, 0.4 + 0.6 * f]
  }
  if (n === look.spray) {
    let d = Math.max(0, 1 - r) ** 2 * 0.35 * (0.5 + cloud(u * 5, v * 5, 51, 3))
    for (let i = 0; i < 22; i++) {
      const a = hash(i, 1, 23) * 6.283, k = Math.sqrt(hash(i, 2, 23)) * 0.88, s = 0.02 + 0.05 * hash(i, 3, 23) ** 2
      d = Math.max(d, Math.min(0.95, 1.3 - Math.hypot(u - Math.cos(a) * k, v - Math.sin(a) * k) / s))
    }
    return [Math.max(0, d) * rim, 0.85]
  }
  if (n === look.ring) return [Math.exp(-(((r - 0.86) / 0.045) ** 2)) + 0.35 * step(0.45, 0.86, r) * (r < 0.86 ? 1 : 0), 1]
  if (n === look.star) {
    const a = Math.atan2(v, u), spike = 0.16 + 0.8 * cloud(Math.cos(a) * 3 + 5, Math.sin(a) * 3 + 5, 71, 3) ** 2.4
    return [Math.max(0, 1 - r / spike) ** 0.8 * rim, 1]
  }
  if (n === look.wisp) {
    // A thin ribbon of smoke that curls as it climbs.
    const bend = (cloud(v * 1.6 + 4, 2, 37, 2) - 0.5) * 1.1, w = 0.1 + 0.16 * (v + 1) * cloud(v * 2, 7, 39, 2)
    const f = cloud(u * 5, v * 3, 41, 3)
    return [Math.max(0, 1 - Math.abs(u - bend) / w) * (0.4 + f) * step(1, 0.5, Math.abs(v)) * rim, 0.7]
  }
  return [0, 0]
}
let sheet: T.DataTexture | undefined
function pictures() {
  if (sheet) return sheet
  const w = side * across, data = new Uint8Array(w * w * 2)
  for (let n = 0; n < across * across; n++)
    for (let y = 0; y < side; y++)
      for (let x = 0; x < side; x++) {
        const [d, s] = paint(n, ((x + 0.5) / side) * 2 - 1, ((y + 0.5) / side) * 2 - 1)
        const i = ((Math.floor(n / across) * side + y) * w + (n % across) * side + x) * 2
        data[i] = Math.round(Math.max(0, Math.min(1, d)) * 255)
        data[i + 1] = Math.round(Math.max(0, Math.min(1, s)) * 255)
      }
  sheet = new T.DataTexture(data, w, w, T.RGFormat)
  sheet.magFilter = T.LinearFilter
  sheet.minFilter = T.LinearMipmapLinearFilter
  sheet.generateMipmaps = true
  sheet.needsUpdate = true
  return sheet
}

const vertex = `
attribute vec4 at, tint, along, kind;
varying vec2 vUv; varying vec4 vTint; varying vec3 vKind; varying float vFar; varying vec3 vBeam;
uniform float pixel;
${beamGlsl}
void main(){
  // What your headlamp adds, at the middle of it.
  vBeam=beamOn((modelViewMatrix*vec4(at.xyz,1.)).xyz);
  vec4 mv=modelViewMatrix*vec4(at.xyz,1.);
  float far=max(.01,-mv.z),size=at.w;
  // Never thinner than a pixel or so: it dims instead, and does not crawl.
  float least=far*pixel*1.4,thin=min(1.,size/least);
  size=max(size,least);
  vec2 c=position.xy;
  if(along.w>0.){
    vec3 a=mat3(modelViewMatrix)*along.xyz,s=cross(a,-normalize(mv.xyz));
    mv.xyz+=a*c.y*max(along.w,size)+s/max(1e-4,length(s))*c.x*size;
  }else{
    float k=cos(kind.z),n=sin(kind.z);
    mv.xy+=mat2(k,n,-n,k)*c*size;
  }
  // A puff the eye passes through thins out instead of filling the screen.
  float near=mix(1.,smoothstep(.12,1.1,far),smoothstep(.15,.6,size));
  vTint=vec4(tint.rgb,tint.a*near*thin);
  // A picture that is no more than a glow says so.
  vKind=vec3(kind.y,kind.w,kind.x<.5&&along.w<=0.?1.:0.);
  vFar=length(mv.xyz);
  float n=floor(kind.x+.5);
  vUv=(vec2(mod(n,4.),floor(n/4.))+(c+.5)*.984+.008)/4.;
  gl_Position=projectionMatrix*mv;
}`
const fragment = `
uniform sampler2D sheet; uniform vec3 ambient, haze; uniform float fog, burns;
varying vec2 vUv; varying vec4 vTint; varying vec3 vKind; varying float vFar; varying vec3 vBeam;
${heatGlsl}
void main(){
  vec2 t=texture2D(sheet,vUv).rg;
  float worn=vKind.y,a,add; vec3 c;
  float clear=exp(-fog*fog*vFar*vFar);
  if(vKind.x<.5){
    // Eaten away from its thin places as it ages.
    a=t.r*smoothstep(worn*.75-.05,worn*.75+.3,t.r)*vTint.a;
    c=mix(haze,vTint.rgb*(ambient+vBeam)*mix(.42,1.2,t.g),clear);
    add=0.;
  }else if(vKind.x<1.5){
    float left=smoothstep(worn*.8-.04,worn*.8+.22,t.r);
    float heat=clamp(t.r*1.05*mix(.72,1.15,t.g)-worn*.72+.1,0.,1.);
    c=mix(vec3(.5,.035,.004),vec3(1.5,.36,.035),smoothstep(.05,.42,heat));
    c=mix(c,vec3(2.3,1.02,.2),smoothstep(.45,.85,heat));
    c=mix(c,vec3(3.,2.2,1.1),smoothstep(.85,1.05,heat));
    c*=vTint.rgb*clear;
    a=left*vTint.a;
    add=.45;
    #ifdef TONE_MAPPING
    // Drawn straight to the screen, layers add after the film curve and would
    // bleach to yellow.
    c*=vec3(.85,.56,.42); add=.2;
    #endif
  }else{
    c=vTint.rgb*clear; a=t.r*vTint.a; add=1.;
  }
  if(a<.004)discard;
  if(heatOn.x>0.){
    // Heat goes through smoke, dust and rain. What burns is white, what bleeds
    // is warm, and a lamp's glow is hardly there.
    float h=.88;
    if(vKind.x<.5){h=.55;a*=smoothstep(2.,4.,vTint.r/(max(vTint.g,vTint.b)+.002));}
    else if(vKind.x<1.5)h=.74+.3*t.r*(1.-worn);
    else if(vKind.z>.5)a*=.45*step(vTint.b,vTint.g*.9);
    a=min(1.,a);
    gl_FragColor=vec4(heatOut(h).rgb*a,a);
    return;
  }
  if(vKind.x>.5)c*=burns;
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-add));
}`

const tau = Math.PI * 2
export class Puffs extends T.Mesh<T.InstancedBufferGeometry, T.ShaderMaterial> {
  private pool: Puff[] = []
  private next = 0
  private limit = caps[2]
  private quality = 2
  // Lights and streaks drawn for this frame only.
  private once: Puff[] = []
  private used = 0
  private at: T.InstancedBufferAttribute
  private tint: T.InstancedBufferAttribute
  private along: T.InstancedBufferAttribute
  private kind: T.InstancedBufferAttribute
  private order: { p: Puff; d: number }[] = []
  private rgb = new T.Color()
  private turns = 0
  // Metres a second, the way a light southerly crosses the lake.
  readonly wind = { x: 0.55, z: -0.35 }
  constructor() {
    const g = new T.InstancedBufferGeometry(), quad = new T.PlaneGeometry(1, 1), most = caps[3] + 260
    g.index = quad.index
    g.setAttribute('position', quad.getAttribute('position'))
    const make = () => {
      const a = new T.InstancedBufferAttribute(new Float32Array(most * 4), 4)
      a.setUsage(T.DynamicDrawUsage)
      return a
    }
    const at = make(), tint = make(), along = make(), kind = make()
    g.setAttribute('at', at)
    g.setAttribute('tint', tint)
    g.setAttribute('along', along)
    g.setAttribute('kind', kind)
    g.instanceCount = 0
    super(g, new T.ShaderMaterial({
      vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false,
      blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
      uniforms: {
        sheet: { value: pictures() }, ambient: { value: new T.Color(1, 1, 1) }, haze: { value: new T.Color(1, 1, 1) },
        // How much of their own light fire and glows have: goggles turn the light up.
        fog: { value: 0 }, burns: { value: 1 }, pixel: { value: 0.002 }, ...beamUniforms, ...heatUniforms,
      },
    }))
    this.at = at
    this.tint = tint
    this.along = along
    this.kind = kind
    this.frustumCulled = false
    this.renderOrder = 6
    this.name = 'puffs'
  }
  get live() {
    let n = 0
    for (const p of this.pool) if (p.age < p.life) n++
    return n
  }
  get rich() {
    return richness[this.quality]
  }
  // A count scaled to the quality, rounded up or down by chance.
  many(n: number) {
    return Math.floor(n * this.rich + Math.random())
  }
  setQuality(q: number) {
    this.quality = Math.max(0, Math.min(3, q))
    this.limit = caps[this.quality]
    this.pool.length = Math.min(this.pool.length, this.limit)
    if (this.next >= this.limit) this.next = 0
  }
  empty() {
    for (const p of this.pool) p.life = 0
    this.once.length = this.used = 0
  }
  private fill(p: Puff, o: Partial<Puff>, color: number) {
    Object.assign(p, blank, o)
    this.rgb.setHex(color)
    p.r = this.rgb.r * (o.r ?? 1)
    p.g = this.rgb.g * (o.g ?? 1)
    p.b = this.rgb.b * (o.b ?? 1)
    return p
  }
  // At the cap, the longest in the air makes way.
  emit(color: number, o: Partial<Puff>) {
    let slot = this.next
    for (let i = 0; i < 12; i++) {
      const p = this.pool[slot]
      if (!p || p.age >= p.life) break
      slot = (slot + 1) % this.limit
    }
    if (slot > this.pool.length) slot = this.pool.length
    this.next = (slot + 1) % this.limit
    const p = this.fill((this.pool[slot] ??= { ...blank }), o, color)
    // Any few in a row are spread evenly over it.
    p.spare = this.turns = (this.turns + 0.618034) % 1
    return p
  }
  now(color: number, o: Partial<Puff>) {
    if (this.used >= 250) return
    const p = this.fill((this.once[this.used] ??= { ...blank }), o, color)
    p.life = 1
    p.spare = (this.used++ * 0.618034) % 1
  }
  // A drawn line of light from a to b.
  line(color: number, a: T.Vector3, b: T.Vector3, width: number, alpha: number, picture = look.glow) {
    const d = Math.max(1e-3, a.distanceTo(b))
    this.now(color, {
      x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2, vx: (b.x - a.x) / d, vy: (b.y - a.y) / d, vz: (b.z - a.z) / d,
      size: width, streak: d, alpha, look: picture, mode: glow,
    })
  }
  update(dt: number, camera: T.PerspectiveCamera, height = 1080) {
    const u = this.material.uniforms, eye = camera.position
    const tan = Math.tan(((camera.fov || 70) * Math.PI) / 360)
    u.pixel.value = (2 * tan) / Math.max(200, height)
    const order = this.order
    let n = 0
    const put = (p: Puff) => {
      const e = (order[n++] ??= { p, d: 0 })
      e.p = p
      e.d = (p.x - eye.x) ** 2 + (p.y - eye.y) ** 2 + (p.z - eye.z) ** 2
    }
    for (const p of this.pool) {
      if (p.age >= p.life) continue
      p.age += dt
      if (p.age >= p.life) continue
      const slow = p.drag ? Math.exp(-p.drag * dt) : 1
      p.vx *= slow
      p.vy = p.vy * slow - p.fall * dt
      p.vz *= slow
      p.x += (p.vx + this.wind.x * p.wind) * dt
      p.y += p.vy * dt
      p.z += (p.vz + this.wind.z * p.wind) * dt
      p.roll += p.spin * dt
      if (p.y < p.floor) {
        p.y = p.floor
        p.vy = Math.abs(p.vy) * p.bounce
        p.vx *= 0.45
        p.vz *= 0.45
        if (!p.bounce) p.age = Math.max(p.age, p.life * 0.8)
      }
      put(p)
    }
    for (let i = 0; i < this.used; i++) put(this.once[i])
    this.used = 0
    const list = order.slice(0, n).sort((a, b) => b.d - a.d)
    // Count what the screen will be asked to paint, and thin everything out
    // together when it is more than the phone or card should be given.
    let area = 0
    for (const { p, d } of list) {
      const s = Math.min(1.2, (p.size * (1 + (p.grow - 1) * (p.age / p.life))) / Math.sqrt(d + 0.04) / (2 * tan))
      area += p.streak ? 0 : s * s * 0.7
    }
    const keep = Math.min(1, cover[this.quality] / Math.max(0.001, area))
    let i = 0
    const at = this.at.array, tint = this.tint.array, along = this.along.array, kind = this.kind.array
    for (const { p, d } of list) {
      if (i * 4 >= at.length) break
      const f = p.age / p.life
      const size = p.size * (1 + (p.grow - 1) * (1 - (1 - f) * (1 - f)))
      // Always the same ones, fading out and in: any others each frame would flicker.
      const left = keep < 1 && !p.streak && size * size > d * 0.004 ? Math.min(1, (keep * 1.1 - p.spare) * 10) : 1
      if (left <= 0) continue
      const k = i * 4
      at[k] = p.x
      // Smoke rests on the ground by its edge as it swells, or the road would cut it off flat.
      at[k + 1] = p.look >= look.smoke && p.look < look.smoke + 3 ? Math.max(p.y, p.floor + size * 0.36) : p.y
      at[k + 2] = p.z
      at[k + 3] = size
      // A drop stays a drop until it is gone: half faded it is a pink petal.
      const fade = (p.rise ? Math.min(1, f / p.rise) : 1) * (p.life === 1 && !p.age ? 1 : p.mode === lit ? 1 - f ** (p.look === look.drop || p.look === look.drop + 1 ? 9 : 3) : Math.min(1, (1 - f) * 2.2))
      tint[k] = p.r
      tint[k + 1] = p.g
      tint[k + 2] = p.b
      tint[k + 3] = p.alpha * fade * left
      const v = p.streak ? Math.hypot(p.vx, p.vy, p.vz) : 0
      along[k] = v ? p.vx / v : 0
      along[k + 1] = v ? p.vy / v : 1
      along[k + 2] = v ? p.vz / v : 0
      along[k + 3] = v ? v * p.streak : 0
      kind[k] = p.look
      kind[k + 1] = p.mode
      kind[k + 2] = p.roll
      kind[k + 3] = f
      i++
    }
    this.geometry.instanceCount = i
    this.visible = i > 0
    for (const a of [this.at, this.tint, this.along, this.kind]) {
      a.clearUpdateRanges()
      a.addUpdateRange(0, i * 4)
      a.needsUpdate = true
    }
  }
}
export const turn = () => Math.random() * tau
