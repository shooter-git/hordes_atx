// What the lake does about the things in it. The water is a mirror nothing
// shows through, so whatever swims beneath is drawn on it: a dark shape with
// its limbs working, two lights where the eyes are, and everything it does to
// the surface - the vee it pushes, the rings it leaves, foam, and air coming up.
// One instanced sheet of squares lying on the water; nothing is drawn when the
// lake is empty.
import * as T from 'three'

const most = 420
/** The surface, a finger above the drawn water (src/lake.ts). */
export const surface = 0.078
const kinds = { shape: 0, eyes: 1, ring: 2, foam: 3, bubbles: 4 } as const
/** Lights are drawn a little larger the further off they are, as mist makes them. */
const carry = (away: number) => 1 + Math.max(0, away - 8) * 0.105
const up = new T.Vector3(0, 1, 0),
  facing = new T.Quaternion(),
  v = new T.Vector3()
type Mark = { kind: number; x: number; z: number; vx: number; vz: number; yaw: number; from: number; to: number; long: number; age: number; life: number; strength: number; seed: number }

const vertex = `
attribute vec4 own;
varying vec4 vOwn;
varying vec2 vSpot;
`
const fragment = `
varying vec4 vOwn;
varying vec2 vSpot;
// No sine: a compiler may round one two ways at a cell's two sides, and the cells show.
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float grain(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
float froth(vec2 p) { return .55 * grain(p) + .3 * grain(p * 2.3 + 7.) + .15 * grain(p * 5.1 + 3.); }
float rod(vec2 p, vec2 a, vec2 b, float r) { vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)) - r; }
`
// vOwn: which kind, how strong, a number of its own, and where it is in its time.
const paint = `
#include <color_fragment>
float kind = vOwn.x, much = vOwn.y, seed = vOwn.z, beat = vOwn.w, cover = 0.;
vec2 q = vSpot;
float d = length(q);
vec3 light = vec3(0.);
if (kind < .5) {
  // Head first: shoulders, long arms sweeping, the bound legs trailing and weaving.
  vec2 p = q; p.x += (.05 + .22 * smoothstep(-.1, 1., p.y)) * sin(p.y * 5. - beat * 3.4) * smoothstep(-.35, .6, p.y);
  p += .035 * vec2(grain(q * 5. + beat) - .5, grain(q * 5. - beat + 9.) - .5);
  float s = .28 * sin(beat * 1.7);
  float b = rod(p, vec2(0., -.60), vec2(0., -.56), .085);
  b = min(b, rod(p, vec2(0., -.36), vec2(0., .02), .15));
  b = min(b, rod(p, vec2(0., .0), vec2(0., .82), .075));
  b = min(b, rod(p, vec2(.17, -.40), vec2(.42, -.30 - s), .040));
  b = min(b, rod(p, vec2(.42, -.30 - s), vec2(.50, -.68 - s), .032));
  b = min(b, rod(p, vec2(-.17, -.40), vec2(-.38, -.24 + s), .040));
  b = min(b, rod(p, vec2(-.38, -.24 + s), vec2(-.44, -.55 + s), .032));
  cover = (1. - smoothstep(-.02, .085, b)) * much;
  diffuseColor.rgb = vec3(.010, .017, .012);
} else if (kind < 1.5) {
  // Two eyes, drawn out toward you as any light on water is.
  vec2 e = vec2(abs(q.x + .06 * (grain(vec2(q.y * 6. + beat, seed)) - .5)) - .27, q.y);
  float core = exp(-dot(e * vec2(8.5, 5.5), e * vec2(8.5, 5.5)));
  float haze = exp(-dot(e * vec2(3.4, 2.1), e * vec2(3.4, 2.1)));
  cover = clamp(core + haze * .55, 0., 1.) * much;
  light = vec3(.62, 1., .40) * (core * 2.2 + haze * .55) * much;
  diffuseColor.rgb = vec3(.4, .5, .3);
} else if (kind < 2.5) {
  float r = .80 + .06 * (froth(q * 3. + seed) - .5), w = mix(.20, .07, beat);
  cover = (1. - smoothstep(0., w, abs(d - r))) * .75 + (1. - smoothstep(0., w * .7, abs(d - r * .66))) * .35;
  cover *= much * (.55 + .7 * froth(q * 4. + seed));
  // Bright on the side toward the sky, dark in the trough behind it.
  diffuseColor.rgb = mix(vec3(.03, .05, .04), vec3(.36, .41, .38), smoothstep(-.05, .05, d - r + .02));
} else if (kind < 3.5) {
  float f = froth(q * 3.4 + seed);
  f = mix(f, 1. - abs(2. * froth(q * 6.5 + seed) - 1.), .45); // lace, not cloud
  cover = smoothstep(.46 + .38 * beat, .72 + .26 * beat, f + .24 * (1. - d)) * (1. - smoothstep(.45, 1., d + .5 * (grain(q * 3. + seed) - .5))) * much * .8;
  diffuseColor.rgb = vec3(.38, .42, .39) * (.6 + .6 * f);
} else {
  vec2 c = floor(q * 5. + seed), g = fract(q * 5. + seed) - .5;
  float h = hash(c), up = fract(beat * (1. + h) + h);
  vec2 o = (vec2(hash(c + 3.), hash(c + 8.)) - .5) * .5;
  float r = .30 * up;
  cover = (1. - smoothstep(0., .06, abs(length(g - o) - r))) * (1. - up) * (1. - smoothstep(.5, 1., d)) * much;
  diffuseColor.rgb = vec3(.48, .53, .49);
}
if (cover < .012) discard;
diffuseColor.a = min(cover, .96);
// To a thermal camera what swims below is not there. What it stirs up is a
// little less cold than the skin of the water was.
#ifdef HEAT
heat = heatAir.x + .07;
sheer = kind < 1.5 ? 0. : .6 * diffuseColor.a;
#endif
`

export class Wake {
  readonly mesh: T.InstancedMesh
  private readonly marks: Mark[] = []
  private readonly own: T.InstancedBufferAttribute
  private readonly o = new T.Object3D()
  private n = 0
  private clock = 0
  constructor() {
    const square = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)
    this.own = new T.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(T.DynamicDrawUsage)
    square.setAttribute('own', this.own)
    const mat = new T.MeshLambertMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 })
    mat.customProgramCacheKey = () => 'creature-wake-v5'
    mat.onBeforeCompile = (s) => {
      s.vertexShader = vertex + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOwn = own; vSpot = position.xz;')
      s.fragmentShader = fragment + s.fragmentShader.replace('#include <color_fragment>', paint).replace('#include <opaque_fragment>', 'outgoingLight += light;\n#include <opaque_fragment>')
    }
    this.mesh = new T.InstancedMesh(square, mat, most)
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.mesh.frustumCulled = false
    this.mesh.count = 0
    this.mesh.visible = false
    this.mesh.renderOrder = 3
  }
  private add(m: Partial<Mark> & Pick<Mark, 'kind' | 'x' | 'z' | 'from' | 'to' | 'life' | 'strength'>) {
    // The oldest gives way: a wake matters most where it is being made.
    if (this.marks.length >= most - 60) this.marks.shift()
    this.marks.push({ vx: 0, vz: 0, yaw: Math.random() * 6.3, long: 1, age: 0, seed: Math.random() * 40, ...m })
  }
  /** Rings going out from a point. */
  ring(x: number, z: number, size: number, strength = 0.5, life = 2.6) {
    this.add({ kind: kinds.ring, x, z, from: size * 0.18, to: size, life, strength })
  }
  foam(x: number, z: number, size: number, strength = 0.7, life = 3.2, vx = 0, vz = 0) {
    this.add({ kind: kinds.foam, x, z, vx, vz, from: size * 0.5, to: size, life, strength })
  }
  /** Air coming up. */
  bubbles(x: number, z: number, size: number, life = 1.6) {
    this.add({ kind: kinds.bubbles, x, z, from: size, to: size * 1.15, life, strength: 0.8 })
  }
  /** Something heavy going through the surface. */
  splash(x: number, z: number, size: number) {
    this.ring(x, z, size * 2.1, 0.75, 2.2)
    this.ring(x, z, size * 1.2, 0.8, 1.5)
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * 6.283 + Math.random(),
        r = size * (0.2 + 0.35 * Math.random())
      this.foam(x + Math.cos(a) * r, z + Math.sin(a) * r, size * (0.55 + 0.5 * Math.random()), 0.95, 2.6 + 1.6 * Math.random(), Math.cos(a) * size * 0.35, Math.sin(a) * size * 0.35)
    }
  }
  /** One length of the vee behind something swimming that way. */
  vee(x: number, z: number, yaw: number, speed: number, wide: number, strength = 1) {
    const cx = Math.cos(yaw),
      cz = Math.sin(yaw)
    for (const s of [-1, 1])
      this.add({
        kind: kinds.foam, x: x + cx * s * wide * 0.5, z: z + cz * s * wide * 0.5, vx: cx * s * speed * 0.2, vz: cz * s * speed * 0.2,
        yaw: yaw + s * 0.35, from: 0.16 + 0.05 * speed, to: 0.45 + 0.11 * speed, long: 2.1, life: 1.5 + 0.22 * speed, strength: strength * Math.min(0.85, 0.24 + 0.11 * speed),
      })
  }
  private put(kind: number, x: number, z: number, yaw: number, w: number, l: number, strength: number, seed: number, beat: number) {
    if (this.n >= most || strength < 0.01) return
    const o = this.o
    o.position.set(x, surface + (kind === kinds.eyes ? 0.012 : kind === kinds.shape ? -0.006 : 0), z)
    o.rotation.set(0, -yaw, 0)
    o.scale.set(w, 1, l)
    o.updateMatrix()
    this.mesh.setMatrixAt(this.n, o.matrix)
    this.own.setXYZW(this.n++, kind, strength, seed, beat)
  }
  /** For this frame: a body under the surface, `deep` metres down to its back. */
  shape(x: number, z: number, yaw: number, deep: number, beat: number, flat = 1) {
    // Upright, all there is to see from above is its head and shoulders.
    this.put(kinds.shape, x, z, yaw, 0.75 + 0.42 * flat, 0.6 + 0.9 * flat, 0.88 * T.MathUtils.clamp(1.15 - deep * 0.62, 0, 1), 1, beat)
  }
  /** For this frame: its eyes, just under, seen from `eye`. */
  eyes(x: number, z: number, eye: T.Vector3, bright: number, size: number, seed: number) {
    const yaw = Math.atan2(eye.x - x, z - eye.z)
    // Seen low across the water a light is a streak; from above, a spot.
    const low = Math.hypot(eye.x - x, eye.z - z) / Math.max(0.4, eye.y)
    const grown = size * carry(Math.hypot(eye.x - x, eye.z - z))
    this.put(kinds.eyes, x, z, yaw, 0.21 * grown, 0.24 * grown * Math.min(5, 1 + low * 0.55), bright, seed, this.clock * 1.3)
  }
  /** For this frame: the water it pushes up in front, which is what shows of a wake from far off. */
  crest(x: number, z: number, eye: T.Vector3, size: number, strength: number, seed: number) {
    this.stand(kinds.foam, v.set(x, surface + size * 0.12, z), eye, size, size * 0.42, strength, seed + Math.floor(this.clock * 7) * 3.7, 0.35)
  }
  /** For this frame: the same two lights in the air, turned to `eye`. */
  glint(at: T.Vector3, eye: T.Vector3, bright: number) {
    const away = at.distanceTo(eye),
      size = 0.115 * carry(away)
    v.copy(at).lerp(eye, Math.min(0.5, 0.12 / Math.max(away, 0.3)))
    this.stand(kinds.eyes, v, eye, size, size, bright, 3, this.clock * 1.3)
  }
  private stand(kind: number, at: T.Vector3, eye: T.Vector3, w: number, h: number, strength: number, seed: number, beat: number) {
    if (this.n >= most || strength < 0.01) return
    const o = this.o
    o.position.copy(at)
    o.rotation.set(Math.PI / 2, 0, 0)
    o.quaternion.premultiply(facing.setFromAxisAngle(up, Math.atan2(eye.x - at.x, eye.z - at.z)))
    o.scale.set(w, 1, h)
    o.updateMatrix()
    o.rotation.set(0, 0, 0)
    this.mesh.setMatrixAt(this.n, o.matrix)
    this.own.setXYZW(this.n++, kind, strength, seed, beat)
  }
  update(dt: number) {
    this.clock += dt
    for (let i = this.marks.length - 1; i >= 0; i--) {
      const m = this.marks[i]
      m.age += dt
      if (m.age >= m.life) {
        this.marks.splice(i, 1)
        continue
      }
      m.x += m.vx * dt
      m.z += m.vz * dt
      m.vx *= Math.exp(-0.9 * dt)
      m.vz *= Math.exp(-0.9 * dt)
      const u = m.age / m.life,
        grow = m.from + (m.to - m.from) * (1 - (1 - u) * (1 - u))
      this.put(m.kind, m.x, m.z, m.yaw, grow, grow * m.long, m.strength * (1 - u) * Math.min(1, m.age * 10), m.seed, u)
    }
    this.mesh.count = this.n
    this.mesh.visible = this.n > 0
    if (this.n) {
      this.mesh.instanceMatrix.needsUpdate = true
      this.own.needsUpdate = true
    }
    this.n = 0
  }
}
