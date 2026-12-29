import test from 'node:test'
import assert from 'node:assert/strict'
import { BloomEffect } from 'postprocessing'
import type { ShaderMaterial } from 'three'
import { onlyNumbersGlow } from '../src/glow'

test('a pixel that is no number is left out of the glow before it is blurred', () => {
  const m = new BloomEffect({ mipmapBlur: true }).luminancePass.fullscreenMaterial as ShaderMaterial
  onlyNumbersGlow(m)
  const read = m.fragmentShader.indexOf('texture2D(inputBuffer,vUv)'),
    guard = m.fragmentShader.indexOf('floatBitsToUint(texel)'),
    used = m.fragmentShader.indexOf('luminance(texel.rgb)')
  assert.ok(read > 0 && guard > read && used > guard)
})
