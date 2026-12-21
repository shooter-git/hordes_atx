import { BufferAttribute, SRGBColorSpace, type BufferGeometry, type Texture } from 'three'

// Only the near actors have these attributes. The neutral, generated faces
// share one sheet. Keep the original painted skin until the KTX2 is ready.
export const portraits = { value: null as Texture | null }
export const portraitStrength = { value: 0 }
export function loadCast(texture: Texture) {
  texture.colorSpace = SRGBColorSpace
  portraits.value = texture
  portraitStrength.value = 1
}

// Pixel landmarks in each 512-square cell, measured from the upper left.
// Center, eye spacing / 2, eye line, brow, nose, lips, chin and exposure.
const landmarks = [
  [258, 65, 193, 159, 284, 346, 440, 1],
  [258, 70, 199, 151, 272, 344, 437, 1.36],
  [257, 67, 192, 161, 279, 342, 443, 0.94],
  [259, 66, 192, 156, 280, 346, 447, 0.98],
  [257, 65, 199, 153, 287, 349, 436, 0.95],
  [256, 69, 181, 143, 253, 326, 450, 1.08],
]
export const cast = [0, 3, 4, 1, 2, 5, 3, 1, 4, 2, 0, 5]
const across = [0, 0.26, 0.51, 0.75, 1, 1.24, 1.52, 1.74, 1.84, 1.89]

export function complexion(geo: BufferGeometry, first: number, cols: number, type: number) {
  const tile = cast[type]
  const [center, span, eyes, brow, nose, lips, chin, gain] = landmarks[tile]
  const scan = [
    chin - 5,
    chin - 24,
    chin - 48,
    lips + 30,
    lips + 15,
    lips + 4,
    lips,
    lips - 4,
    lips - 14,
    nose + 18,
    nose,
    nose - 16,
    nose - 36,
    eyes + 33,
    eyes + 20,
    eyes + 10,
    eyes,
    eyes - 10,
    eyes - 18,
    brow,
    brow - 12,
    brow - 31,
    brow - 74,
    46,
    32,
    29,
  ]
  const uv = new Float32Array(geo.attributes.position.count * 4)
  const feature = new Float32Array(geo.attributes.position.count * 3)
  for (let r = 0; r < scan.length; r++) {
    // Bring the mouth corners in toward the narrow mandible.
    const width = r < 3 ? [0.49, 0.68, 0.79][r] : r < 9 ? 0.81 : r < 13 ? 0.81 + 0.0475 * (r - 8) : 1
    const fade = r === 0 ? 0.2 : r === 1 ? 0.68 : r < 22 ? 1 : r === 22 ? 0.86 : r === 23 ? 0.21 : 0
    for (let col = 0; col < cols; col++) {
      const i = first + r * cols + col
      const j = col - 9,
        a = Math.abs(j)
      if (a > 9) continue
      const x = center + Math.sign(j) * (type < 6 ? -1 : 1) * span * across[a] * width
      uv[i * 4] = ((tile % 3) * 512 + x) / 1536
      uv[i * 4 + 1] = (Math.floor(tile / 3) * 512 + scan[r]) / 1024
      uv[i * 4 + 2] = fade * (a < 7 ? 1 : a === 7 ? 0.77 : a === 8 ? 0.29 : 0)
      uv[i * 4 + 3] = gain
      feature[i * 3] = j
      feature[i * 3 + 1] = r
      feature[i * 3 + 2] = ((type * 7) % 12) / 11
    }
  }
  geo.setAttribute('complexion', new BufferAttribute(uv, 4))
  geo.setAttribute('feature', new BufferAttribute(feature, 3))
}

export const faceColor = `
#include <color_fragment>
if (vFace.z * portraitStrength > .001) {
  vec3 pigment = texture2D(portraits,vFace.xy).rgb;
  float luma = dot(pigment,vec3(.27,.59,.14));
  vec3 skin = mix(vec3(luma),pigment,.37) * vFace.w * vec3(.88,.94,.81);
  skin *= mix(vec3(1.),sampledDiffuseColor.rgb,.85);
  float x = abs(vFeature.x), y = vFeature.y;
  float castId = vFeature.z;
  vec2 orbit = vec2(x-4.,y-16.);
  float socket = 1.-smoothstep(.1,1.,length(orbit*vec2(.40,.29)));
  skin *= mix(vec3(1.),vec3(.48,.38,.46),socket);
  float lens = 1.-smoothstep(.74,1.,length(orbit*vec2(.65,1.06)));
  vec2 gaze = orbit - vec2(sign(vFeature.x)*(.36*castId-.18),.18-.29*castId);
  float iris = length(gaze*vec2(1.32,1.02))*(.82+.47*castId);
  vec3 eye = mix(vec3(.31,.32,.27),pigment,.2+.47*castId);
  eye *= .6+.4*smoothstep(.6,.84,iris);
  eye *= .44+.56*smoothstep(.13,.28,iris);
  eye += .36*(1.-smoothstep(.02,.17,length(gaze-vec2(.2,.24))));
  skin = mix(skin,eye,lens);
  float corner = .05*vFeature.x*(castId-.5);
  float cavity = 1.-smoothstep(.64,1.05,length(vec2(x*(.214+.074*castId),(y-6.+corner)*(.84+.18*castId))));
  skin = mix(skin,vec3(.016,.006,.007),cavity);
  #ifdef TEAMMATE
    skin = pigment * vFace.w;
  #endif
  diffuseColor.rgb = mix(diffuseColor.rgb,skin,vFace.z * portraitStrength);
}
`
