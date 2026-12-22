// Skin for things that should not have any left: wet and dry, thin enough in
// places for the sun to come through, and open to the raw where it is hurt.
//
// Two sheets to a body and one shared tile:
//   color   the paint; alpha is how thin the skin is there (light comes through)
//   normal  the sculpt's relief; alpha is roughness (wet is low)
//   detail  pores and creases near to: relief in red and green, hollows in
//           blue, and a slow blotch in alpha that wounds eat their way along
// Each creature has a material of its own, so its wounds are its own; all of
// them share one shader.
import * as T from 'three'
import { nightLight, type ActorLight } from '../actorLight'
import { regions } from './beast'

export type FleshUniforms = {
  /** How open each region is, 0 to 1. */
  wound: { value: Float32Array }
  /** Bits of the parts torn off. */
  gone: { value: number }
  /** Extra wetness everywhere, 0 to 1. */
  wet: { value: number }
  /** Paler and duller, 0 to 1: a creature some seconds dead. */
  drained: { value: number }
  /** Repeats of the detail tile across the sheet. */
  pores: { value: number }
  /** Blood behind thin skin pulsing, 0 to 1. */
  pulse: { value: number }
  /** How much darker it stands far off, to be known by its outline, 0 to 1. */
  distant: { value: number }
}

const vertexHead = `
attribute vec2 part;
uniform float wound[${regions}];
uniform int gone;
varying float vWound;
varying float vGone;
varying float vStump;
varying vec3 vRest;
`
// Parts 0 to 7 can be torn off; part 8+n is what shows once part n is gone.
const vertexBody = `
#include <begin_vertex>
vRest = position;
int limb = int(part.x + .5);
vWound = wound[int(part.y + .5)];
bool torn = limb < 8 ? ((gone >> limb) & 1) == 1 : limb < 16 ? ((gone >> (limb - 8)) & 1) == 0 : false;
vGone = torn ? 1. : 0.;
vStump = limb >= 8 && limb < 16 ? 1. : 0.;
`
const fragmentHead = `
uniform sampler2D detail;
uniform float wet, drained, pores, pulse, distant;
varying vec3 vRest;
varying float vWound;
varying float vGone;
varying float vStump;
uniform sampler2D actorLamps;
uniform float actorNight;
float raw, thin, near, hollow, bled, away;
vec4 tile;
`
const colour = `
if (vGone > .5) discard;
thin = sampledDiffuseColor.a;
diffuseColor.a = 1.;
near = 1. - smoothstep(9., 26., length(vViewPosition));
tile = texture2D(detail, vMapUv * pores);
float blotch = texture2D(detail, vMapUv * pores * .13).a;
hollow = mix(.5, tile.b, near);
diffuseColor.rgb *= .80 + .40 * hollow;
// A wound opens from its deepest blotches outward, rimmed with bruise.
float reach = 1.04 - vWound * .36;
float torn = blotch + .30 * (tile.b - .6) + .22 * (tile.a - .5);
float open = smoothstep(reach, reach + .10, torn) * step(.02, vWound);
float rim = smoothstep(reach - .20, reach + .02, torn) * step(.02, vWound);
float deep = smoothstep(reach + .05, reach + .30, torn);
raw = max(open, vStump);
// What has run down from it, along the body as it stands.
float run = texture2D(detail, vec2(vRest.x + vRest.z * .8, vRest.y * .07) * 6.).a;
bled = smoothstep(.92 - .32 * vWound, 1.02 - .32 * vWound, run + .10 * (tile.b - .5)) * smoothstep(reach - .50, reach - .12, blotch) * step(.02, vWound) * (1. - raw);
vec3 meat = mix(vec3(.030, .003, .004), vec3(.150, .015, .012), smoothstep(.25, .85, tile.b)) * (1. - .55 * deep);
meat = mix(meat, vec3(.26, .15, .10), smoothstep(.80, .98, tile.a) * .35);
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.46, .27, .31), rim * .8);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.055, .006, .006), bled * .90);
diffuseColor.rgb = mix(diffuseColor.rgb, meat, raw);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.3, .55, .15))) * vec3(.92, .95, .86), drained * .55);
thin = mix(thin, .15, max(raw, bled)) * (1. - .6 * drained);
away = distant * smoothstep(28., 75., length(vViewPosition));
diffuseColor.rgb *= 1. - .84 * away;
`
const roughness = `
float roughnessFactor = texture2D(normalMap, vNormalMapUv).a;
roughnessFactor = mix(roughnessFactor, roughnessFactor * .5 + .04, wet);
roughnessFactor = clamp(mix(roughnessFactor + (.5 - hollow) * .22, .16 + .2 * tile.a, max(raw, bled * .9)), .08, 1.);
`
const relief = `
vec3 mapN = texture2D(normalMap, vNormalMapUv).xyz * 2. - 1.;
mapN.xy *= normalScale;
mapN.xy += (tile.rg * 2. - 1.) * near * mix(.34, 1.4, raw);
normal = normalize(tbn * mapN);
`
// Sun through thin skin, a sheen of sky on whatever is wet, and a little
// light carried round the edge.
const glow = `
vec3 eyeRay = normalize(vViewPosition);
float facing = max(0., dot(eyeRay, normal));
float edge = 1. - facing;
vec3 blood = mix(vec3(.70, .105, .050), vec3(1.0, .13, .055), pulse);
#if NUM_DIR_LIGHTS > 0
  vec3 sunward = directionalLights[0].direction;
  float through = pow(clamp(dot(eyeRay, -normalize(sunward + normal * .35)), 0., 1.), 2.5);
  // Only from behind: a face the sun is on shows its own colour.
  through *= smoothstep(.10, -.45, dot(normal, sunward));
  outgoingLight += thin * through * 1.5 * (.35 + .65 * edge + .3 * pulse) * directionalLights[0].color * blood * (.35 + diffuseColor.rgb);
#endif
#if NUM_HEMI_LIGHTS > 0
  vec3 bounce = reflect(-eyeRay, normal);
  float skyward = smoothstep(-.25, .7, (vec4(bounce, 0.) * viewMatrix).y);
  vec3 sky = mix(hemisphereLights[0].groundColor * .5, hemisphereLights[0].skyColor, skyward);
  float film = 1. - roughnessFactor;
  outgoingLight += sky * film * film * (.035 + .20 * pow(edge, 4.)) * (.4 + .6 * hollow);
  outgoingLight += thin * hemisphereLights[0].skyColor * blood * diffuseColor.rgb * (.03 + .20 * pulse);
#endif
outgoingLight *= 1. - .35 * away;
outgoingLight += (1. - away) * edge * edge * .4 * (reflectedLight.indirectDiffuse + .35 * reflectedLight.directDiffuse);
`

let blank: T.DataTexture | undefined
/** Stands in for the detail tile until it arrives. */
export function plainDetail() {
  if (!blank) {
    blank = new T.DataTexture(new Uint8Array([128, 128, 128, 128]), 1, 1)
    blank.needsUpdate = true
  }
  return blank
}

export function flesh(sheets: { map: T.Texture | null; normalMap: T.Texture | null; detail: T.IUniform<T.Texture> }, light: ActorLight, pores = 9) {
  const u: FleshUniforms = {
    wound: { value: new Float32Array(regions) },
    gone: { value: 0 },
    wet: { value: 0 },
    drained: { value: 0 },
    pores: { value: pores },
    pulse: { value: 0 },
    distant: { value: 0 },
  }
  const mat = new T.MeshStandardMaterial({ map: sheets.map, normalMap: sheets.normalMap, metalness: 0 })
  // The sheets' first row is their top, which turns the relief's green over.
  mat.normalScale.set(1, -1)
  mat.customProgramCacheKey = () => 'creature-flesh-v2'
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, { detail: sheets.detail })
    light.lend(s.uniforms)
    s.vertexShader = vertexHead + s.vertexShader.replace('#include <begin_vertex>', vertexBody)
    s.fragmentShader =
      fragmentHead +
      s.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + colour)
        .replace('#include <roughnessmap_fragment>', roughness)
        .replace('#include <normal_fragment_maps>', relief)
        .replace('#include <opaque_fragment>', glow + nightLight)
  }
  return { material: mat, uniforms: u }
}
