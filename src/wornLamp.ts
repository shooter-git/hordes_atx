import * as T from 'three'

// The headlamp floats a stride ahead of the eye, clear of the gun, so anybody
// close is all but touching it and would go white in the face. Bodies are lit
// by it as if they stood no nearer than some two metres from it. The street
// is far enough off as it is.

/** Goes before the fragment shader of anything with a face. */
export const bodily = '#define LAMP_BODY\n'
/** What `decay` is for the headlamp: negative, which tells it from other lamps. */
export const lampDecay = -1.32

const fall = `
float lampFall(float far,float reach,float decay){
  #ifdef LAMP_BODY
    if(decay<0.){
      float fade=pow(far,-decay);
      return inversesqrt(6.25+fade*fade)*pow2(saturate(1.-pow4(far/reach)));
    }
  #endif
  return getDistanceAttenuation(far,reach,abs(decay));
}
`
let patched = false
/** Give every built-in material that light. Call before the first draw. */
export function patchLamp() {
  if (patched) return
  patched = true
  const chunk = T.ShaderChunk as Record<string, string>
  const put = (find: string, text: string) => {
    if (!chunk.lights_pars_begin.includes(find)) throw new Error('three.js changed lights_pars_begin')
    chunk.lights_pars_begin = chunk.lights_pars_begin.replace(find, () => text)
  }
  put('getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay )', 'lampFall( lightDistance, pointLight.distance, pointLight.decay )')
  put('void getPointLightInfo(', fall + 'void getPointLightInfo(')
}
