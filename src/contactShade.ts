import * as T from 'three'
import { spilled } from './spatter'
import { palmX, type Carry } from './carry'

// A single-channel local shadow volume follows a carried object through
// the animation. The floor pickup keeps its own unoccluded material.
const sx = 64,
  sy = 40,
  sz = 56,
  scale = 160
const center = new T.Vector3(0, 0.02, 0)
function volume(
  hands: T.BufferGeometry[],
  offsets: T.Vector3[],
  sx: number,
  sy: number,
  sz: number,
  scale: number
) {
  const bounds = new T.Vector3(sx, sy, sz).multiplyScalar(0.5)
  const data = new Uint8Array(sx * sy * sz)
  const v = new T.Vector3()
  for (const [side, hand] of hands.entries()) {
    const p = hand.attributes.position
    const offset = offsets[side]
    for (let j = 0; j < p.count; j++) {
      v.fromBufferAttribute(p, j).add(offset).multiplyScalar(scale).add(bounds).addScalar(-0.5)
      const { x, y, z } = v
      const first = Math.max(1, Math.ceil(x - 4)),
        last = Math.min(sx - 2, x + 4)
      if (first > last || y < -3 || y > sy + 2 || z > sz + 2 || z < -3) continue
      for (let k = Math.max(1, Math.ceil(z - 4)); k <= Math.min(sz - 2, z + 4); k++) {
        const dz = (z - k) ** 2
        for (let b = Math.max(1, Math.ceil(y - 4)); b <= Math.min(sy - 2, y + 4); b++) {
          const d = dz + (y - b) ** 2
          if (d >= 16) continue
          const row = (k * sy + b) * sx
          for (let a = first; a <= last; a++) {
            const t = 1 - (d + (x - a) ** 2) / 16
            if (t > 0) data[row + a] = Math.max(data[row + a], Math.round(255 * t * t))
          }
        }
      }
    }
  }
  const map = new T.Data3DTexture(data, sx, sy, sz)
  map.format = T.RedFormat
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

export function shadowField(pose: Carry, hands: T.BufferGeometry[]) {
  const offsets = hands.map((_, side) =>
    new T.Vector3(palmX(pose) * (side ? -1 : 1), pose.y, pose.z).sub(center)
  )
  return volume(hands, offsets, sx, sy, sz, scale)
}

// A shadow for each glove lets the moving wrist leave the surface without
// dragging a baked dark mark with it. Keep the sampler coordinates local
// to each glove, even on animated meshes within the same prop.
const gloveCenters = [new T.Vector3(0, -0.081, 0), new T.Vector3(0, -0.028, 0.05)]
const size = 40,
  density = 192
export function gloveField(hand: T.BufferGeometry, side: number) {
  return volume([hand], [gloveCenters[side].clone().negate()], size, size, size, density)
}
export function movingShade(base: T.MeshStandardMaterial, main: T.Mesh, support?: T.Mesh) {
  const material = base.clone()
  // The gun in hand: src/arsenalShade.ts takes its stock out of the eye's way.
  material.defines = { ...material.defines, IN_HAND: '' }
  const wrists = support ? [main, support] : [main]
  const maps = wrists.map((hand, i) => gloveField(hand.geometry, i))
  const inverse = wrists.map(() => new T.Matrix4())
  const space = gloveCenters.map((c) =>
    new T.Matrix4().makeScale(density / size, density / size, density / size).setPosition(
      c
        .clone()
        .multiplyScalar(-density / size)
        .addScalar(0.5)
    )
  )
  material.onBeforeRender = () => {
    for (let i = 0; i < wrists.length; i++)
      inverse[i].copy(wrists[i].matrixWorld).invert().premultiply(space[i])
  }
  material.defines!.GRIPPED = ''
  material.customProgramCacheKey = () => base.customProgramCacheKey() + '-wrist-contact'
  material.onBeforeCompile = (s, r) => {
    base.onBeforeCompile(s, r)
    if (s.uniforms.spill) s.uniforms.spill = spilled
    s.uniforms.rightMap = { value: maps[0] }
    s.uniforms.leftMap = { value: maps[1] ?? maps[0] }
    s.uniforms.toRight = { value: inverse[0] }
    s.uniforms.toLeft = { value: inverse[1] ?? inverse[0] }
    const positions = 'varying vec3 rightSpace, leftSpace;\n'
    s.vertexShader =
      positions +
      'uniform mat4 toRight, toLeft;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    vec4 atWorld=modelMatrix*vec4(position,1.);
    rightSpace=(toRight*atWorld).xyz;
    leftSpace=(toLeft*atWorld).xyz;`
      )
    s.fragmentShader =
      positions +
      'uniform highp sampler3D rightMap, leftMap;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    float contact=max(texture(rightMap,rightSpace).r,texture(leftMap,leftSpace).r);
    outgoingLight*=1.-vec3(.86,.87,.89)*contact;
    #include <opaque_fragment>`
      )
  }
  material.addEventListener('dispose', () => maps.forEach((map) => map.dispose()))
  return material
}

export function contactShade(base: T.MeshStandardMaterial, pose: Carry, hands: T.BufferGeometry[]) {
  const material = base.clone()
  const map = shadowField(pose, hands)
  material.defines!.GRIPPED = ''
  material.customProgramCacheKey = () => base.customProgramCacheKey() + '-hand-contact'
  material.onBeforeCompile = (s, r) => {
    base.onBeforeCompile(s, r)
    if (s.uniforms.spill) s.uniforms.spill = spilled
    s.uniforms.handShadow = { value: map }
    s.uniforms.gripCenter = { value: center }
    s.uniforms.gripScale = { value: new T.Vector3(scale / sx, scale / sy, scale / sz) }
    s.fragmentShader =
      'uniform highp sampler3D handShadow; uniform vec3 gripCenter,gripScale;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    float shadowWeight=texture(handShadow,(itemPoint-gripCenter)*gripScale+.5).r;
    outgoingLight*=1.-vec3(.81,.84,.86)*shadowWeight;
    #include <opaque_fragment>`
      )
  }
  material.addEventListener('dispose', () => map.dispose())
  return material
}
// Held as it is, by a hand that has blood of its own to put on it: the same
// shader, so nothing is compiled for it.
export function ownShade(base: T.MeshStandardMaterial) {
  const material = base.clone()
  // Out of focus in the night vision goggles (src/heatShade.ts).
  material.defines!.GRIPPED = ''
  material.customProgramCacheKey = base.customProgramCacheKey
  material.onBeforeCompile = (s, r) => {
    base.onBeforeCompile(s, r)
    s.uniforms.spill = spilled
  }
  return material
}
