import type { MeshStandardMaterial } from 'three'

// Only the asphalt batch reads this tag. Marked motor streets pass the
// signed lane coordinate and the strength of traffic instead of a redundant
// world-space UV. Plain joins, service roads and bridge decks keep their UVs.
export const laneTag = 1024

export function streetWear(material: MeshStandardMaterial) {
  const illuminate = material.onBeforeCompile
  material.customProgramCacheKey = () => 'paved-road-wear'
  material.onBeforeCompile = (shader, renderer) => {
    illuminate.call(material, shader, renderer)
    shader.vertexShader =
      'varying vec2 vLane;\n' +
      shader.vertexShader.replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
       vLane = vec2(0.);
       if (uv.x > 900.) {
         vLane = vec2(uv.x - ${laneTag}., uv.y);
         #ifdef USE_MAP
           vMapUv = position.xz / 6.;
         #endif
         #ifdef USE_NORMALMAP
           vNormalMapUv = position.xz / 6.;
         #endif
       }`
      )
    shader.fragmentShader =
      'varying vec2 vLane;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
         #ifdef USE_MAP
           // Cross the six-metre aggregate with a broader, softer layer
           // from the same scan. Bias toward its mottling, not big stones.
           vec2 patchUV = mat2(.261, .164, -.164, .261) * vMapUv;
           float stain = clamp((texture2D(map, patchUV, 1.35).g - .108) * 4.2, -.28, .20);
           float footprint = fwidth(vLane.x);
           float wheel = abs(abs(fract(vLane.x + .08 * stain) - .5) - .234);
           float wear = vLane.y * (1. - smoothstep(1.81, 2., abs(vLane.x)))
                      * (1. - smoothstep(.13, .42, footprint))
                      * (1. - smoothstep(.035, .16 + footprint * .32, wheel));
           diffuseColor.rgb *= vec3(.94, .97, 1.02) * (1. + stain - .24 * wear);
         #endif`
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
         #ifdef USE_MAP
           roughnessFactor += .12 * stain - .105 * wear;
         #endif`
        )
  }
}
