import * as T from 'three'
import { milky } from './wreck'

// Eyes that give the headlamp back out of the dark: two dull points at the
// edge of what it reaches, before there is a body to go with them. One draw for
// every pair, near or far. The street hides them by its depth, as it would.
export const pairs = [24, 40, 64, 64]
// Between an eye and the middle of the face, and from the neck joint up and
// forward to that middle (pipeline/infected/anatomy.py), in metres.
const half = 0.0335
export const brow = new T.Vector3(0, 0.16, -0.095)

const vertex = `
attribute vec3 corner;
attribute vec4 middle;
attribute vec4 across;
uniform float line, bright;
varying vec2 vAt;
varying float vGlow;
void main() {
  vec4 c = viewMatrix * vec4(middle.xyz, 1.);
  float far = max(.4, -c.z);
  // One line of the picture, in metres, at that distance. Eyes further apart
  // than they are keep a gap between them that can be seen, but never wider
  // than the face: on a phone's few lines they looked like goggles.
  float dot1 = line * far / projectionMatrix[1][1];
  c.xyz += mat3(viewMatrix) * across.xyz * corner.z * clamp(1.9 * dot1, ${half}, .072);
  // In front of its own face.
  c.xyz *= 1. - .12 / far;
  // Past the lamp's own reach only those of one that has seen you are left, and
  // on a phone they were less than a dot: they are to be noticed.
  float size = max(.0095, mix(1.42, 1.95, smoothstep(30., 42., far)) * dot1);
  c.xy += corner.xy * size;
  vAt = corner.xy;
  // The lamp still shows a face at ten metres: there they have to outdo it.
  vGlow = middle.w * (corner.z > 0. ? across.w : 1.) * bright * (bright > 1. ? 1. + .6 * smoothstep(6., 11., far) : 1.);
  gl_Position = projectionMatrix * c;
}
`
const fragment = `
varying vec2 vAt;
varying float vGlow;
void main() {
  float r = dot(vAt, vAt);
  if (r > 1.) discard;
  gl_FragColor = vec4(mix(vec3(.46, .17, .035), vec3(.86, .46, .15), exp(-4. * r)) * vGlow * (1. - r) * (1. - r), 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

const smooth = (a: number, b: number, x: number) => T.MathUtils.smoothstep(x, a, b)
const fades = (d: number, keen: boolean, tubes: boolean) =>
  tubes ? 1 - smooth(24, 44, d) : keen ? 1 - smooth(60, 85, d) : 1 - smooth(16, 31, d)
/**
 * How bright a pair is: `d` metres off, `facing` how squarely it looks at you
 * and `aim` how squarely your lamp points at it (cosines), `dark` how dark it
 * is. It fades from sixteen metres to thirty, as the lamp does, and up close,
 * where the eyes themselves are seen. Those of one that has seen you (`keen`)
 * show much further off, which is how you know. Goggles (`tubes`) make more of
 * all of them.
 */
export const shine = (d: number, facing: number, aim: number, dark: number, keen = false, tubes = false) =>
  dark <= 0.25 ? 0 : smooth(0.25, 0.9, dark) * smooth(2.8, 6, d) * fades(d, keen, tubes) * smooth(0.45, 0.85, facing) * (0.12 + 0.88 * smooth(0.6, 0.94, aim))

const side = new T.Vector3(),
  ahead = new T.Vector3(),
  spot = new T.Vector3(),
  chain = new T.Matrix4()

export class Eyeshine extends T.Mesh<T.InstancedBufferGeometry, T.ShaderMaterial> {
  private middle: T.InstancedBufferAttribute
  private across: T.InstancedBufferAttribute
  private eye = new T.Vector3()
  private view = new T.Vector3()
  private dark = 0
  private most = 0
  private time = 0
  private haze = 0
  // How far goggles turn the light up, 0 without them.
  private gain = 0
  // How far off each pair held is, and which is furthest. The crowd comes in no
  // order (src/nearSet.ts), and where there are too many the nearest count.
  private gaps = new Float32Array(Math.max(...pairs))
  private worst = 0
  constructor() {
    const g = new T.InstancedBufferGeometry(),
      corner: number[] = [],
      most = Math.max(...pairs)
    for (const s of [-1, 1]) for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) corner.push(x, y, s)
    g.setAttribute('corner', new T.Float32BufferAttribute(corner, 3))
    g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7])
    const middle = new T.InstancedBufferAttribute(new Float32Array(most * 4), 4),
      across = new T.InstancedBufferAttribute(new Float32Array(most * 4), 4)
    for (const a of [middle, across]) a.setUsage(T.DynamicDrawUsage)
    g.setAttribute('middle', middle)
    g.setAttribute('across', across)
    g.instanceCount = 0
    super(
      g,
      new T.ShaderMaterial({
        uniforms: { line: { value: 2 / 900 }, bright: { value: 1.12 } },
        vertexShader: vertex,
        fragmentShader: fragment,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      })
    )
    this.middle = middle
    this.across = across
    // Always drawn, if only with none in it, so its shader is made with the rest.
    this.frustumCulled = false
    this.renderOrder = 5
  }
  // A phone draws fewer lines: the size of one follows the picture drawn to.
  // Low draws straight to the screen, where light added to light already
  // turned into colours comes out far brighter.
  onBeforeRender = (renderer: T.WebGLRenderer) => {
    const target = renderer.getRenderTarget(),
      { line, bright } = this.material.uniforms
    line.value = 2 / Math.max(1, target?.height ?? renderer.domElement.height)
    bright.value = this.gain ? 1 / this.gain : target ? 1.12 : 0.42
    this.material.uniformsNeedUpdate = true
  }

  /** Starts a frame seen from `p`'s eyes. `dark` is how much of your headlamp is on, `gain` how far goggles turn the light up. */
  begin(p: { x: number; y: number; z: number; yaw: number; pitch: number }, dark: number, quality: number, dt: number, haze = 0, gain = 0) {
    this.time += dt
    this.dark = dark
    this.haze = haze
    this.gain = gain
    this.most = dark > 0.25 ? pairs[quality] : 0
    this.geometry.instanceCount = 0
    this.eye.set(p.x, p.y + 1.62, p.z)
    const flat = Math.cos(p.pitch || 0)
    this.view.set(Math.sin(p.yaw || 0) * flat, Math.sin(p.pitch || 0), -Math.cos(p.yaw || 0) * flat)
  }
  /** Whether one `d2` square metres off could show, one that has seen you (`keen`) or not. */
  wants(d2: number, keen = false) {
    return this.most > 0 && d2 > 5 && d2 < (this.gain ? 45 : keen ? 80 : 30) ** 2 && (this.geometry.instanceCount < this.most || d2 < this.gaps[this.worst] ** 2)
  }
  /** A posed body's, from its head bone, whose matrices this frame's draw has yet to bring up to date. */
  near(mesh: T.SkinnedMesh, seed: number, keen = false) {
    const { bones } = mesh.skeleton
    mesh.updateMatrix()
    chain.copy(mesh.matrix)
    for (let i = 0; i < 3; i++) {
      bones[i].updateMatrix()
      chain.multiply(bones[i].matrix)
    }
    this.glint(spot.copy(brow).applyMatrix4(chain), ahead.set(0, 0, -1).transformDirection(chain), side.set(1, 0, 0).transformDirection(chain), seed, keen)
  }
  /** A distant body's, from the pose its clip was baked in (`glances`), between two frames of it. */
  far(glances: Float32Array, from: number, to: number, weight: number, matrix: T.Matrix4, seed: number, keen = false) {
    const mix = (k: number) => glances[from * 6 + k] + (glances[to * 6 + k] - glances[from * 6 + k]) * weight
    spot.set(mix(0), mix(1), mix(2)).applyMatrix4(matrix)
    ahead.set(mix(3), mix(4), mix(5)).transformDirection(matrix)
    side.set(-ahead.z, 0, ahead.x).normalize()
    this.glint(spot, ahead, side, seed, keen)
  }
  private glint(at: T.Vector3, look: T.Vector3, across: T.Vector3, seed: number, keen: boolean) {
    const x = this.eye.x - at.x,
      y = this.eye.y - at.y,
      z = this.eye.z - at.z,
      d = Math.hypot(x, y, z) || 1
    let glow = shine(d, (look.x * x + look.y * y + look.z * z) / d, -(this.view.x * x + this.view.y * y + this.view.z * z) / d, this.dark, keen, this.gain > 0)
    if (glow < 0.01) return
    const n = this.geometry.instanceCount,
      full = n >= this.most,
      i = full ? this.worst : n
    if (full && d >= this.gaps[i]) return
    // A blink every few seconds, and no two the same.
    const blink = (this.time / (3.4 + 3 * seed) + seed * 7) % 1
    if (blink < 0.035) glow *= Math.abs(blink / 0.0175 - 1)
    glow *= (0.65 + 0.35 * ((seed * 23) % 1)) * Math.exp(-((this.haze * d) ** 2))
    this.gaps[i] = d
    if (full) for (let k = 0; k < n; k++) this.worst = this.gaps[k] > this.gaps[this.worst] ? k : this.worst
    else {
      this.geometry.instanceCount++
      if (!n || d > this.gaps[this.worst]) this.worst = i
    }
    this.middle.setXYZW(i, at.x, at.y, at.z, glow)
    // A milky eye gives little back, so some show one point and not two.
    const blind = milky(seed)
    if (blind === 1) this.middle.setW(i, glow * 0.6)
    this.across.setXYZW(i, across.x, across.y, across.z, blind === 2 ? 0.25 : 1)
  }
  end() {
    const n = this.geometry.instanceCount
    if (!n) return
    for (const a of [this.middle, this.across]) {
      a.clearUpdateRanges()
      a.addUpdateRange(0, n * a.itemSize)
      a.needsUpdate = true
    }
  }
}

/** Where a baked pose's eyes are and which way they look: six numbers. */
export function glanceOf(head: T.Object3D, out: Float32Array, at: number) {
  spot.copy(brow).applyMatrix4(head.matrixWorld).toArray(out, at)
  ahead.set(0, 0, -1).transformDirection(head.matrixWorld).toArray(out, at + 3)
}
