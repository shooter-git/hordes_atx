import type { MeshStandardMaterial } from 'three'
import { skyGlsl, skyUniforms } from './skyLight'
import { finish, weatherUniforms, weatherGlsl } from './weathering'

// Only the asphalt batch reads this tag. Marked motor streets pass the
// signed lane coordinate and the strength of traffic instead of a redundant
// world-space UV. Plain joins, service roads and bridge decks keep their UVs.
export const laneTag = 1024

// Downtown paving after twenty summers: grey, not black. The scanned-looking
// aggregate tiles every three metres; everything longer than that (sealed
// cracks, utility cuts, covers, drips, damp patches) is placed in world space
// so that no two blocks repeat.
export function streetWear(material: MeshStandardMaterial) {
  finish(material)
  const illuminate = material.onBeforeCompile
  material.customProgramCacheKey = () => 'paved-road-wear-v3'
  material.onBeforeCompile = (shader, renderer) => {
    illuminate.call(material, shader, renderer)
    Object.assign(shader.uniforms, skyUniforms, { ...weatherUniforms })
    shader.vertexShader =
      'varying vec2 vLane;\n' +
      shader.vertexShader.replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
       vLane = vec2(0.);
       #ifdef USE_MAP
         vMapUv *= 2.;
       #endif
       #ifdef USE_NORMALMAP
         vNormalMapUv *= 2.;
       #endif
       if (uv.x > 900.) {
         vLane = vec2(uv.x - ${laneTag}., uv.y);
         #ifdef USE_MAP
           vMapUv = position.xz / 3.;
         #endif
         #ifdef USE_NORMALMAP
           vNormalMapUv = position.xz / 3.;
         #endif
       }`
      )
    shader.fragmentShader =
      'varying vec2 vLane;\n' +
      weatherGlsl +
      skyGlsl +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
         vec2 roadSite = vLightUV * vec2(3600., 4650.) - vec2(2100., 1500.);
         vec2 block = streetFrame(roadSite);
         float reach = max(fwidth(block.x), fwidth(block.y));
         vec3 broad = texture2D(weatherMap, block / 27.).rgb;
         vec3 local = vec3(.5, .5, .12);
         #ifdef FINE_DETAIL
         local = texture2D(weatherMap, block.yx / 6.7).rgb;
         #endif
         float lie = broad.g;
         #ifdef FINE_DETAIL
         lie = texture2D(weatherMap, block / 53. + .21).g;
         #endif
         float stain = clamp((broad.g - .5) * .62 + (local.g - .5) * .34, -.3, .26);
         float footprint = fwidth(vLane.x);
         float wheel = abs(abs(fract(vLane.x + .05 * stain) - .5) - .234);
         float wear = vLane.y * (1. - smoothstep(1.81, 2., abs(vLane.x)))
                    * (1. - smoothstep(.13, .42, footprint))
                    * (1. - smoothstep(.035, .16 + footprint * .32, wheel));
         float drip = 0.;
         #ifdef FINE_DETAIL
         // Engines drip down the middle of each lane.
         drip = vLane.y * (1. - smoothstep(.02, .15, abs(fract(vLane.x) - .5)))
                    * smoothstep(.5, .74, local.g) * (1. - smoothstep(.13, .42, footprint));
         #endif
         diffuseColor.rgb *= vec3(1.02, 1., .97) * (1. + stain - .13 * wear - .3 * drip);
         // Long cracks, open where the paving is worst and run over with
         // tar elsewhere. Two sizes of the same map never line up again.
         vec2 crackAt = block / 13.7;
         float near = texture2D(weatherMap, crackAt).a;
         float run = smoothstep(.44, .54, broad.g);
         // Only some stretches have broken up; most of a block is merely worn.
         near *= smoothstep(.47, .56, lie);
         float soft = reach * 5.3;
         float tar = run * smoothstep(.72 - soft * .4, .8 + soft * .2, near) * (1. - smoothstep(.06, .3, reach));
         float split = (1. - run) * smoothstep(.86 - soft, .97, near) * (1. - smoothstep(.03, .14, reach));
         diffuseColor.rgb *= 1. - .55 * tar - .6 * split;
         #ifdef FINE_DETAIL
         float iron = 0.;
         // Utility cuts: one in three 21 m squares, patched in another mix.
         vec2 plot = floor(block / 21.);
         float dice = hashAt(plot);
         vec2 inPlot = block - plot * 21.;
         if (dice < .36) {
         vec2 cutAt = vec2(5.) + 10. * vec2(hashAt(plot + 3.1), hashAt(plot + 7.7));
         vec2 cutSize = mix(vec2(.45, 1.1), vec2(1.5, 3.6), vec2(hashAt(plot + 1.3), hashAt(plot + 5.9)));
         if (hashAt(plot + 9.2) > .5) cutSize = cutSize.yx;
         vec2 cutEdge = cutSize - abs(inPlot - cutAt);
         float inCut = smoothstep(-reach, reach, min(cutEdge.x, cutEdge.y) + .012);
         float seam = (1. - smoothstep(.02, .035 + reach, abs(min(cutEdge.x, cutEdge.y)))) * (1. - smoothstep(.08, .4, reach));
         diffuseColor.rgb *= 1. + inCut * (.34 * hashAt(plot + 4.4) - .3) - .42 * seam;
         }
         // Iron covers, thickest under the older streets.
         if (dice > .52 && reach < .5) {
         vec2 lid = inPlot - vec2(4.) - 13. * vec2(hashAt(plot + 13.3), hashAt(plot + 17.9));
         float lidR = length(lid);
         float rim = hashAt(plot + 2.6) > .45 ? .335 : .125;
         iron = (1. - smoothstep(rim, rim + .008 + reach, lidR)) * (1. - smoothstep(.12, .5, reach));
         float ring = 1. - smoothstep(.008, .014 + reach, abs(lidR - rim * .86));
         vec2 studs = abs(fract(lid * 17.) - .5);
         float tread = smoothstep(.2, .3 + reach * 9., max(studs.x, studs.y)) * step(lidR, rim * .82) * (1. - smoothstep(.01, .04, reach));
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.083, .074, .066) * (.8 + .5 * local.r - .45 * ring + .5 * tread), iron);
         float collar = (1. - iron) * (1. - smoothstep(rim + .1, rim + .13 + reach, lidR)) * (1. - smoothstep(.12, .5, reach));
         diffuseColor.rgb *= 1. - .3 * collar;
         }
         // A little standing water where the paving dips and no drain reaches.
         float dip = lie + .16 * (local.g - .5);
         // After rain it lies in every hollow, with a film between.
         float wet = max(smoothstep(.06, .045, dip), soaked * mix(.16, 1., smoothstep(.47, .37, dip))) * (1. - iron);
         float damp = smoothstep(.12, .055, dip);
         diffuseColor.rgb *= 1. - .4 * damp - .2 * wet;
         #endif
`
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
         roughnessFactor += .1 * stain - .1 * wear - .1 * tar;
         #ifdef FINE_DETAIL
         roughnessFactor -= .22 * iron + .2 * drip;
         roughnessFactor = mix(roughnessFactor, .05, wet);
         #endif
`
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
         #ifdef FINE_DETAIL
         normal = normalize(mix(normal, nonPerturbedNormal, max(wet, max(.35 * tar, .8 * iron))));
         #endif
`
        )
        .replace(
          '#include <opaque_fragment>',
          `// The far street picks up the pale sky at a glancing angle; standing
         // water mirrors it.
         vec3 roadEye = inverseTransformDirection(-normalize(vViewPosition), viewMatrix);
         float graze = 1. - clamp(-roadEye.y, 0., 1.);
         graze *= graze * graze * graze * graze;
         #ifdef FINE_DETAIL
         if (graze > .01 || wet > 0.) {
         vec3 overhead = clearSky(normalize(vec3(roadEye.x, abs(roadEye.y) + .06, roadEye.z)));
         outgoingLight += overhead * occlusion * (1. - wet) * .055 * graze;
         outgoingLight = mix(outgoingLight, mix(vec3(dot(overhead, vec3(.3, .6, .1))), overhead, .3) * (.3 + .55 * occlusion), wet * (.04 + .8 * graze));
         }
         #else
         outgoingLight += hazeEdge * occlusion * (.055 + .4 * soaked) * graze;
         #endif
         #include <opaque_fragment>`
        )
  }
}
