import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { ActorLight } from '../src/actorLight'
import { bodily, lampDecay, patchLamp } from '../src/wornLamp'

test('the headlamp levels off on bodies close to it, and other lamps are as three makes them', () => {
  patchLamp()
  patchLamp()
  const lights = T.ShaderChunk.lights_pars_begin
  assert.equal(lights.match(/float lampFall\(/g)?.length, 1)
  assert.match(lights, /lampFall\( lightDistance, pointLight\.distance, pointLight\.decay \)/)
  // Only the headlamp's decay is negative; everything else falls off as before.
  assert.ok(lampDecay < 0)
  assert.match(lights, /return getDistanceAttenuation\(far,reach,abs\(decay\)\)/)

  const light = new ActorLight(), near = new T.MeshStandardMaterial(), far = new T.MeshLambertMaterial()
  light.sculpt(near)
  light.apply(far)
  for (const [mat, lib] of [[near, T.ShaderLib.standard], [far, T.ShaderLib.lambert]] as const) {
    const s = { ...lib, uniforms: {} } as unknown as Parameters<typeof mat.onBeforeCompile>[0]
    mat.onBeforeCompile(s, {} as T.WebGLRenderer)
    // Ahead of the lighting it changes.
    const at = s.fragmentShader.indexOf(bodily)
    assert.ok(at >= 0 && at < s.fragmentShader.indexOf('#include <lights_pars_begin>'))
    // Nor does either work out for itself how a lamp falls off: a negative decay would grow with the distance.
    assert.doesNotMatch(s.fragmentShader, /getDistanceAttenuation\(/)
  }
})
