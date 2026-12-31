// The mess the creatures make: blood and worse in the air, stains where it
// lands, grit shaken out of the street, slicks underfoot, and the birds that
// leave before you have seen why. Each is one instanced mesh, drawn only while
// there is some of it.
import * as T from 'three'
import type { Slick } from './arena'

const drops = 420,
  stains = 160,
  puffs = 90,
  pools = 24,
  birds = 36

type Drop = { p: T.Vector3; v: T.Vector3; size: number; colour: T.Color; left: number; clear?: boolean }
type Puff = { p: T.Vector3; v: T.Vector3; size: number; age: number; life: number; colour: T.Color }
type Bird = { p: T.Vector3; v: T.Vector3; age: number; beat: number }

// A soft ragged blot, thinner at the edge, used flat on the ground and facing the eye.
const blot = `
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float grain(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
float cover(vec2 q, float seed, float ragged, float soft) {
  float a = atan(q.y, q.x);
  float r = length(q) * (1. + ragged * (grain(vec2(a * 2.2 + seed * 7., seed)) - .5) + ragged * .7 * (grain(q * 5. + seed) - .5));
  return (1. - smoothstep(soft, .98, r)) * (1. - smoothstep(.80, 1., length(q)));
}
`

export class Mess extends T.Group {
  private readonly drops: Drop[] = []
  private readonly puffs: Puff[] = []
  private readonly birds: Bird[] = []
  private stain = 0
  private stainAge = new Float32Array(stains).fill(1e6)
  private readonly drop: T.InstancedMesh
  private readonly mark: T.InstancedMesh
  private readonly puff: T.InstancedMesh
  private readonly pool: T.InstancedMesh
  private readonly bird: T.InstancedMesh
  private o = new T.Object3D()
  private floor = (p: T.Vector3) => p.y
  constructor() {
    super()
    const batch = (g: T.BufferGeometry, m: T.Material, n: number) => {
      // own: how solid each one is, and a number of its own.
      g.setAttribute('own', new T.InstancedBufferAttribute(new Float32Array(n * 2), 2).setUsage(T.DynamicDrawUsage))
      const mesh = new T.InstancedMesh(g, m, n)
      mesh.count = 0
      mesh.frustumCulled = false
      mesh.visible = false
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      this.add(mesh)
      return mesh
    }
    // One shader for all that is wet or dusty; the birds have a plain one.
    this.drop = batch(new T.PlaneGeometry(2, 2), this.ink(1.1, true, true, 0.42), drops)
    this.drop.setColorAt(0, new T.Color())
    const square = () => new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)
    this.mark = batch(square(), this.ink(0.9, false), stains)
    this.mark.setColorAt(0, new T.Color())
    this.pool = batch(square(), this.ink(0.55, true), pools)
    this.pool.setColorAt(0, new T.Color())
    this.puff = batch(new T.PlaneGeometry(2, 2), this.ink(0.5, false, true), puffs)
    this.puff.setColorAt(0, new T.Color())
    // Two triangles for the wings, a sliver for the body; the shader beats them.
    const wing = new T.BufferGeometry()
    wing.setAttribute('position', new T.Float32BufferAttribute([0, 0, -0.07, 0, 0, 0.06, -0.19, 0, 0.03, 0, 0, -0.07, 0.19, 0, 0.03, 0, 0, 0.06, 0, 0.015, -0.13, 0.022, 0, 0.12, -0.022, 0, 0.12], 3))
    wing.computeVertexNormals()
    this.bird = batch(wing, new T.MeshLambertMaterial({ side: T.DoubleSide }), birds)
    const feather = new T.Color(0x14131a)
    for (let i = 0; i < birds; i++) this.bird.setColorAt(i, feather)
  }
  private ink(ragged: number, wet: boolean, eye = false, soft = eye ? 0.02 : 0.62) {
    const mat = new T.MeshLambertMaterial({ transparent: true, depthWrite: false, polygonOffset: !eye, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })
    mat.customProgramCacheKey = () => 'creature-mess-2'
    mat.onBeforeCompile = (s) => {
      // How ragged its edge is, how soft, whether it is wet, whether it faces the eye.
      s.uniforms.ink = { value: new T.Vector4(ragged, soft, wet ? 1 : 0, eye ? 1 : 0) }
      s.vertexShader = 'attribute vec2 own; uniform vec4 ink; varying vec2 vOwn; varying vec2 vSpot;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOwn = own; vSpot = ink.w > .5 ? position.xy : position.xz;')
      s.fragmentShader =
        'uniform vec4 ink; varying vec2 vOwn; varying vec2 vSpot;\n' +
        blot +
        s.fragmentShader
          .replace('#include <color_fragment>', '#include <color_fragment>\nfloat c = cover(vSpot, vOwn.y, ink.x, ink.y); if (c * vOwn.x < .01) discard; diffuseColor.a = c * vOwn.x; float curd = grain(vSpot * 7. + vOwn.y); diffuseColor.rgb *= mix(1., .45 + 1.1 * curd * curd, ink.z);')
          .replace(
            '#include <opaque_fragment>',
            // To a thermal camera what is wet is still warm, and dust is not there.
            '#ifdef HEAT\nheat = heatBody(ink.z > .5 ? .5 : .1); sheer = ink.w > .5 && ink.z < .5 ? 0. : diffuseColor.a;\n#endif\n' +
            'if (ink.z > .5) { vec3 b = reflect(normalize(-vViewPosition), normalize(normal + .35 * (vec3(grain(vSpot * 9.), grain(vSpot * 9. + 7.), .5) - .5))); outgoingLight += (.05 + .5 * pow(1. - abs(dot(normalize(vViewPosition), normal)), 3.)) * max(0., b.y + .3) * vec3(.62, .68, .74) * c * (.2 + reflectedLight.indirectDiffuse * 3.); }\n#include <opaque_fragment>'
          )
    }
    return mat
  }
  private own(mesh: T.InstancedMesh) {
    return mesh.geometry.getAttribute('own') as T.InstancedBufferAttribute
  }

  /** Throws n drops from a point, most of them along a direction. */
  spray(at: T.Vector3, n: number, colour: number, speed = 2.6, along?: T.Vector3, size = 0.035) {
    // Lake water leaves no mark where it lands.
    const clear = colour === water
    for (let i = 0; i < n && this.drops.length < drops; i++) {
      const v = new T.Vector3(Math.random() - 0.5, Math.random() * 0.8, Math.random() - 0.5).multiplyScalar(along ? speed * 0.55 : speed)
      if (along) v.addScaledVector(along, speed * (0.6 + Math.random() * 0.8))
      this.drops.push({ p: at.clone(), v, size: size * (0.45 + Math.random() * 1.5), colour: new T.Color(colour).multiplyScalar(0.6 + Math.random() * 0.6), left: 3, clear })
    }
  }
  /** The finest of a spray, hanging in the air a moment. */
  mist(at: T.Vector3, colour: number, along: T.Vector3, size: number) {
    if (this.puffs.length >= puffs) return
    this.puffs.push({ p: at.clone(), v: along.clone().add(new T.Vector3(Math.random() - 0.5, Math.random() * 0.6 - 0.2, Math.random() - 0.5)), size, age: 0, life: 0.5 + Math.random() * 0.4, colour: new T.Color(colour) })
  }
  /** Grit and dust from the ground, spreading outward. */
  dust(at: T.Vector3, n: number, spread: number) {
    for (let i = 0; i < n && this.puffs.length < puffs; i++) {
      const a = Math.random() * Math.PI * 2,
        r = spread * (0.3 + 0.5 * Math.random())
      this.puffs.push({
        p: new T.Vector3(at.x + Math.cos(a) * r * 0.5, at.y + 0.1 + Math.random() * 0.15, at.z + Math.sin(a) * r * 0.5),
        v: new T.Vector3(Math.cos(a) * r * 1.4, 0.25 + Math.random() * 0.5, Math.sin(a) * r * 1.4),
        size: 0.22 + 0.3 * Math.random() * Math.min(2, spread),
        age: 0,
        life: 0.9 + Math.random() * 0.9,
        colour: dustColour,
      })
    }
  }
  /** Birds up off the roofs and wires around a point, away from it. */
  startle(at: T.Vector3, n: number) {
    for (let i = 0; i < n && this.birds.length < birds; i++) {
      const a = Math.random() * Math.PI * 2,
        r = 9 + Math.random() * 20
      const out = new T.Vector3(Math.cos(a), 0, Math.sin(a))
      this.birds.push({
        p: at.clone().addScaledVector(out, r).setY(at.y + 7 + Math.random() * 8),
        v: out.multiplyScalar(4 + Math.random() * 4).setY(3.5 + Math.random() * 2),
        age: -Math.random() * 0.9,
        beat: Math.random() * 6,
      })
    }
  }
  splat(at: T.Vector3, size: number, colour: T.Color) {
    const i = this.stain++ % stains
    const o = this.o
    o.position.set(at.x, at.y + 0.012, at.z)
    o.rotation.set(0, Math.random() * 6.3, 0)
    o.scale.set(size, 1, size * (0.7 + Math.random() * 0.6))
    o.updateMatrix()
    this.mark.setMatrixAt(i, o.matrix)
    this.mark.setColorAt(i, colour)
    this.stainAge[i] = 0
  }

  update(dt: number, camera: T.Vector3, slicks: readonly Slick[] | undefined, floor: (p: T.Vector3) => number) {
    this.floor = floor
    const o = this.o
    // Drops, and what they leave.
    let n = 0
    const streaks = this.own(this.drop)
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i]
      d.v.y -= 9.81 * dt
      d.p.addScaledVector(d.v, dt)
      d.left -= dt
      const y = this.floor(d.p)
      if (d.p.y < y || d.left <= 0) {
        if (d.left > 0 && !d.clear && Math.random() < 0.5) this.splat(d.p.setY(y), d.size * (4 + Math.random() * 9), d.colour.multiplyScalar(0.7))
        this.drops.splice(i, 1)
        continue
      }
      // Strung out along its way, its face to the eye.
      const long = 1 + Math.min(5, d.v.length() * 0.55)
      along.copy(d.v).normalize()
      facing.copy(camera).sub(d.p)
      if (facing.lengthSq() < 0.5) continue
      across.crossVectors(along, facing).normalize()
      o.matrix.makeBasis(across.multiplyScalar(d.size * 1.5), along.multiplyScalar(d.size * 1.5 * long), facing.normalize()).setPosition(d.p)
      this.drop.setMatrixAt(n, o.matrix)
      this.drop.setColorAt(n, d.colour)
      streaks.setXY(n++, 0.96, i * 0.53)
    }
    this.show(this.drop, n, streaks)
    const marks = this.own(this.mark)
    let live = false
    for (let i = 0; i < stains; i++) {
      this.stainAge[i] += dt
      const a = 0.85 * (1 - T.MathUtils.smoothstep(this.stainAge[i], 45, 60))
      marks.setXY(i, a, i * 0.37)
      if (a > 0) live = true
    }
    this.show(this.mark, live ? stains : 0, marks)
    // Dust, turned to the eye.
    n = 0
    const own = this.own(this.puff)
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const f = this.puffs[i]
      f.age += dt
      if (f.age > f.life) {
        this.puffs.splice(i, 1)
        continue
      }
      f.v.multiplyScalar(Math.exp(-2.6 * dt))
      f.p.addScaledVector(f.v, dt)
      const u = f.age / f.life
      o.position.copy(f.p)
      o.lookAt(camera)
      o.scale.setScalar(f.size * (0.7 + 2.4 * u))
      o.updateMatrix()
      this.puff.setMatrixAt(n, o.matrix)
      this.puff.setColorAt(n, f.colour)
      own.setXY(n++, 0.30 * (1 - u) * Math.min(1, u * 9), i * 0.71)
    }
    this.show(this.puff, n, own)
    // Slicks, spreading as they land and drying out at the end.
    n = 0
    const wet = this.own(this.pool)
    for (const k of slicks ?? []) {
      if (n >= pools || Math.hypot(k.x - camera.x, k.z - camera.z) > 160) continue
      o.position.set(k.x, this.floor(o.position.set(k.x, k.y + 0.4, k.z)) + 0.016, k.z)
      const seed = (Math.abs(k.x * 12.7 + k.z * 7.3) % 6.3) + 0.1
      o.rotation.set(0, seed, 0)
      o.scale.setScalar(k.r * 1.18)
      o.scale.y = 1
      o.updateMatrix()
      this.pool.setMatrixAt(n, o.matrix)
      this.pool.setColorAt(n, slickColours[k.kind] ?? slickColours.bile)
      wet.setXY(n++, Math.min(0.93, k.left / 4), seed)
    }
    this.show(this.pool, n, wet)
    n = 0
    for (let i = this.birds.length - 1; i >= 0; i--) {
      const b = this.birds[i]
      b.age += dt
      if (b.age < 0) continue
      if (b.age > 9) {
        this.birds.splice(i, 1)
        continue
      }
      b.p.addScaledVector(b.v, dt)
      b.v.y = Math.max(0.6, b.v.y - dt * 0.6)
      b.v.x += Math.sin(b.age * 2 + b.beat) * dt * 2
      b.v.z += Math.cos(b.age * 1.7 + b.beat) * dt * 2
      o.position.copy(b.p)
      o.rotation.set(0, Math.atan2(-b.v.x, -b.v.z), 0)
      // The wingbeat is a squeeze in width: enough at the size a bird is seen.
      const beat = Math.sin(b.age * 26 + b.beat)
      o.scale.set(0.35 + 0.65 * Math.abs(beat), 1 + beat, 1)
      o.updateMatrix()
      this.bird.setMatrixAt(n++, o.matrix)
    }
    this.show(this.bird, n)
  }
  private show(mesh: T.InstancedMesh, n: number, own?: T.InstancedBufferAttribute) {
    mesh.count = n
    mesh.visible = n > 0
    if (!n) return
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    if (own) own.needsUpdate = true
  }
}
/** The colour of thrown lake water. */
export const water = 0xb9cfcb
const along = new T.Vector3(),
  across = new T.Vector3(),
  facing = new T.Vector3()
const dustColour = new T.Color(0x7c756a)
const slickColours: { [kind: string]: T.Color } = {
  bile: new T.Color(0x40371a),
  silk: new T.Color(0xb9b2a0),
  slime: new T.Color(0x35412c),
}
