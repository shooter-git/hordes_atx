import type { ShaderMaterial } from 'three'

const read = 'vec4 texel=texture2D(inputBuffer,vUv);'

/**
 * The glow is a blur over the whole picture, so one pixel that is no number, or
 * endless, would turn all of it black. Such a pixel does not glow. This looks at
 * the bits: some graphics drivers take every number for a real one, and leave
 * out a test like isnan.
 */
export function onlyNumbersGlow(m: ShaderMaterial) {
  if (!m.fragmentShader.includes(read)) throw new Error('The glow no longer reads its picture as expected')
  m.fragmentShader = m.fragmentShader.replace(
    read,
    `${read}
if(any(equal(floatBitsToUint(texel)&0x7f800000u,uvec4(0x7f800000u))))texel=vec4(0.);`
  )
  m.needsUpdate = true
}
