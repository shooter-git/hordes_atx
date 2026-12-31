import { heatDot } from './heatShade'
import { cast, portraits, portraitStrength, faceColor } from './complexion'
import { outfit } from './garments'
import { atlasU, atlasV } from './surface'
import * as T from 'three'
import { emblemCells, emblemSheet, emblems } from './emblems'
import { insignia, insigniaCells, insigniaSheet } from './insignia'

// A pose of a distant body, two whole numbers a vertex: 16 bits for each of
// x, y and z over eight metres (an eighth of a millimetre), and 16 for the
// normal, folded onto a square. Two nearby frames still cost two texelFetch
// calls, and the sheet is half the size that floats would make it.
export const poseSpan = 8
const steps = 65535
const across = (v: number) => Math.round(Math.min(1, Math.max(0, v / poseSpan + 0.5)) * steps)
export function packPose(p: T.Vector3, n: T.Vector3, out: Uint32Array, at: number) {
  const l = Math.abs(n.x) + Math.abs(n.y) + Math.abs(n.z)
  let a = n.x / l,
    b = n.y / l
  if (n.z < 0) [a, b] = [(1 - Math.abs(b)) * (a < 0 ? -1 : 1), (1 - Math.abs(a)) * (b < 0 ? -1 : 1)]
  const lane = (v: number) => Math.round(127 * v) + 127
  out[at] = (across(p.x) | (across(p.y) << 16)) >>> 0
  out[at + 1] = (across(p.z) | (lane(a) << 16) | (lane(b) << 24)) >>> 0
}

const panels = cast.map((face, variant) => {
  const { tile, across } = outfit(variant)
  const center = atlasU(tile, across(0))
  return new T.Vector4(center, atlasU(tile, across(0.97)) - center, atlasV(tile, 0), face)
})

/** How many looks the dead have, and the crowd with the six living after them. */
export const deadLooks = 27,
  crowdLooks = deadLooks + 6
export const farAnimation = `
uniform highp usampler2D anim;
attribute vec3 phase;
varying vec4 vDetail;
uniform vec4 panels[12];
attribute vec3 region;
attribute vec4 palette;
varying float vWarm;
uniform vec4 heatOn;
uniform float heatDot;
uniform vec3 skinTones[${crowdLooks}], hairTones[${crowdLooks}], denim[${crowdLooks}];
uniform int stumps[6];
highp vec3 posedAt(highp uvec2 q) {
  return (vec3(q.x & 65535u, q.x >> 16, q.y & 65535u) / 65535. - .5) * 8.;
}
vec3 posedNormal(highp uvec2 q) {
  highp vec2 e = vec2((q.y >> 16) & 255u, q.y >> 24) / 127. - 1.;
  highp vec3 n = vec3(e, 1. - abs(e.x) - abs(e.y));
  highp float t = max(-n.z, 0.);
  n.xy += vec2(n.x < 0. ? t : -t, n.y < 0. ? t : -t);
  return normalize(n);
}
`
export const samplePose = `
#include <beginnormal_vertex>
int tick = int(phase.x);
int nextTick = int(phase.y);
highp uvec2 aPose = texelFetch(anim,ivec2(drawn,tick),0).xy;
highp uvec2 bPose = texelFetch(anim,ivec2(drawn,nextTick),0).xy;
objectNormal = mix(posedNormal(aPose),posedNormal(bPose),phase.z);
`

// Carry the same outfit across the distance switch, including bare arms,
// high visibility strips and the dark edge of a jacket.
const dress = `
#include <color_vertex>
// Looks 12-26 wear new clothes on rigged body look%12. The living come after
// them, and their clothes were matched to bodies 2-7 (src/horde.ts).
// What the body has lost (src/wreck.ts) is packed above the look: those
// corners all move to one at the joint, which closes the end.
int look = int(palette.w) % 64, lost = int(palette.w) / 64;
int variant = (look < ${deadLooks} ? look : look - ${deadLooks} + 2) % 12;
int limb = int(region.z) - 2, drawn = gl_VertexID;
if (limb >= 0 && lost > 0) {
  if (((lost >> limb) & 1) == 1) drawn = stumps[limb];
  if ((limb == 2 || limb == 3) && ((lost >> (limb + 2)) & 1) == 1) drawn = stumps[limb + 2];
}
int area = int(region.x);
// From afar only their hats tell the campus police from the city's, and the
// troopers have pale ones.
bool hatted = (look == 25 || look == 26) && area == 2 && position.y > 1.69;
bool jacket = variant%3==0;
// How warm it is lies behind the point of the same number (src/thermal.ts).
vWarm = fract(palette.w)*(area==1 || area==2 || (area==5 && !jacket) ? .95 : area==4 ? .45 : .7)*(.8+.22*smoothstep(.2,1.3,position.y));
vec3 dye = palette.rgb;
// The starved men go bare to the waist, and are as pale from afar as close up.
bool bare = look==5 || look==11;
vec3 flesh = skinTones[look]*(bare ? 1.6 : 1.);
vec4 panel=panels[variant];
vDetail=vec4(0.);
if (area==6) {
  float rise=(position.y-.926)/.564;
  float front=clamp(.5+uv.y*2.6,0.,1.);
  float py=mix(203.-47.*rise,9.+139.*rise,front);
  vDetail.xyz=vec3(panel.x+panel.y*uv.x,panel.z+(py-6.)/1024.,-1.);
  if (jacket && region.y<0.) dye*=.51;
  if ((variant==1 || variant==5) && region.y>0.) dye=mix(dye,vec3(.45,.39,.12),.43);
  if (variant==8 && region.z>0.) dye=mix(dye,vec3(.48,.46,.35),.54);
} else if (area==1 || (area==5 && !jacket && look!=25 && look!=26)) dye=flesh;
else if (area==2) dye=variant%5==0 ? flesh : (variant%6==3 ? palette.rgb : hairTones[look]);
else if (area==3) dye=denim[look];
else if (area==4) dye=vec3(.019,.014,.012);
else if (area==0 || area==5) {
  if (variant==6) dye=vec3(.25,.21,.166);
  if (variant==11) dye=vec3(.076,.058,.041);
}
if (bare && (area==0 || area==5 || area==6)) {
  dye = flesh*(area==6 ? 1.15 : 1.);
  vDetail = vec4(0.);
}
if (look<${deadLooks}) {
  // Distant gore: blotches down the front, matching the near skins, dust from
  // the hem to the knee, and an open end where something is gone.
  float n = sin(position.x*21.+float(look))*sin(position.y*15.)*sin(position.z*27.+float(look)*1.3);
  if (area!=4) dye = mix(dye*.88, vec3(.045,.006,.004), smoothstep(.2,.55,n+(position.z<0.?.22:0.))*.8);
  if (area==3) dye = mix(dye, vec3(.075,.062,.046), .5*smoothstep(.62,.1,position.y));
  if (drawn!=gl_VertexID) dye = vec3(.075,.006,.005);
}
if (hatted) dye = look==25 ? vec3(.53,.48,.41) : vec3(.026,.027,.031);
// One at the edge of a brim, two at the top of the crown, by height between.
if (hatted) vDetail.w = position.y<1.73 ? 1. : abs(uv.x)>.9 ? 1.5 : abs(uv.x)<.1 ? 1.75 : 2.;
if (region.z<0.){
  float faceY=clamp(.38+3.3*(1.627-position.y),.07,.86);
  float faceX=.5+uv.x*(variant<6?-.32:.32);
  vec2 cell=vec2(mod(panel.w,3.),floor(panel.w/3.));
  float weight=smoothstep(.0,.65,uv.y)*(1.-smoothstep(1.66,1.70,position.y));
  vDetail.xyz=vec3(weight*(cell+vec2(faceX,faceY))/vec2(3.,2.),weight);
}
vColor.rgb*=dye;
`

// The top two rings of the head, eight corners each (src/crowd.ts), become a
// brim and a crown, square to the axis three of the corners give.
const hat = `
vec3 transformed = mix(posedAt(aPose),posedAt(bPose),phase.z);
if (hatted) {
  int corner = int(mod(floor(atan(uv.x,uv.y)*1.2732+8.5),8.)), ring = gl_VertexID-corner;
  vec3 own = posedAt(aPose), beside = posedAt(texelFetch(anim,ivec2(ring+(corner+2)%8,tick),0).xy);
  vec3 middle = .5*(own+posedAt(texelFetch(anim,ivec2(ring+(corner+4)%8,tick),0).xy));
  vec3 up = normalize(cross(beside-middle,own-middle));
  // The brim turns up at the sides. The crown's own two corners there stay down
  // at its foot, or the hat is one slope from its rim to its top, and those in
  // front and behind halfway, for the crease.
  if (position.y<1.73) transformed += (own-middle)+(.050*uv.x*uv.x-.034)*up;
  else transformed += abs(uv.x)>.9 ? .7*(own-middle)-.030*up : abs(uv.x)<.1 ? .5*(own-middle)+.022*up : .36*(own-middle)+.052*up;
}
// A warm body far off still fills one of a thermal camera's few squares.
if(heatOn.x>0.) transformed += normalize(objectNormal)*clamp(.85*heatDot*distance(cameraPosition,instanceMatrix[3].xyz)-.1,0.,.6);
`

const distantColor = `
#include <color_fragment>
// Interpolate premultiplied UVs at the collar, hem and hairline so a
// partially covered triangle cannot pull pixels from an unrelated tile.
vec2 detailUV=vDetail.xy/max(.01,abs(vDetail.z));
if(vDetail.z<-.01) {
  vec3 fabric=texture2D(garments,detailUV).rgb;
  diffuseColor.rgb*=mix(vec3(1.),fabric,-vDetail.z);
} else if(vDetail.z>.01 && portraitStrength>0.){
  vec3 pigment=texture2D(portraits,detailUV).rgb;
  // Eyes and mouths are holes from out there; the last of the six faces is a darker one.
  float shade=dot(pigment,vec3(.27,.59,.14))*(detailUV.x>.667 && detailUV.y>.5 ? 2.2 : 1.);
  vec3 pallor=mix(vec3(shade),pigment,.3)*mix(.2,1.,smoothstep(.05,.26,shade));
  diffuseColor.rgb=mix(diffuseColor.rgb,pallor*vec3(.74,.78,.69),.85*vDetail.z);
}
// A hat: shade under the brim, a dark band round the foot of the crown.
if(vDetail.w>1.) diffuseColor.rgb*=1.-.6*smoothstep(1.34,1.40,vDetail.w)*(1.-.75*smoothstep(1.54,1.62,vDetail.w));
else if(vDetail.w>0.) diffuseColor.rgb*=mix(1.,.3,smoothstep(.15,.5,vDetail.w));
#ifdef HEAT
heat=heatFar(heatBody(vWarm*(.8+.24*abs(dot(normalize(vNormal),normalize(vViewPosition))))),length(vViewPosition));
#endif
`

// The cloth and hair atlas uses the upper half, with the white unmapped
// corner reserved for teeth and accessories. Gate specular response with
// actual illumination to avoid highlights on the dark side of a wall.
const surfaceLight = `
vec3 eyeRay=normalize(vViewPosition);
float edge=1.-max(0.,dot(eyeRay,normal));
float closeWeight=1.-smoothstep(4.,15.,length(vViewPosition));
float fabric=step(.5,vMapUv.y);
float strands=step(.75,vMapUv.y)*step(.5,vMapUv.x);
float orbit=length(vec2((abs(vFeature.x)-4.)*.65,(vFeature.y-16.)*1.05));
float cornea=vFace.z*(1.-smoothstep(.56,1.,orbit));
float incident=dot(reflectedLight.directDiffuse,vec3(.24,.66,.10));
float lit=incident/(.032+incident);
float bounce=dot(reflectedLight.indirectDiffuse,vec3(.26,.65,.09));
float fuzz=(.025+.37*fabric+.19*strands)*edge*edge;
outgoingLight+=closeWeight*fuzz*(.66*bounce+.25*incident)*vec3(.82,.91,1.);
#if NUM_DIR_LIGHTS > 0
  vec3 halfAngle=normalize(eyeRay+directionalLights[0].direction);
  float highlight=max(0.,dot(normal,halfAngle));
  float gloss=mix(29.,10.,fabric)+96.*cornea;
  float oil=mix(.044,.007,fabric)+.043*strands+.42*cornea;
  outgoingLight+=closeWeight*lit*oil*pow(highlight,gloss)*directionalLights[0].color;
#endif
`

// Same world UV and edge fade as the road bake. Reconstruct the fragment
// position from the Lambert view vector, including bone and instance motion.
/** Tells the night vision goggles (src/heatShade.ts) that this is no lamp, however pale it is in their own beam. */
export const noLamp = `
#ifdef HEAT
if (heatOn.x < 0.) heat = 0.;
#endif
`
// Upward-facing surfaces catch more lamp light than the shadow under a jaw.
// A cool sky reflection preserves separation on the unlit side of a street.
export const nightLight = `
if (actorNight > .001) {
  vec3 site = cameraPosition - vViewPosition * mat3(viewMatrix);
  vec2 atlasUV = (site.xz + vec2(2100.,1500.)) / vec2(3600.,4650.);
  vec2 edgeUV = min(atlasUV, 1.-atlasUV);
  float border = smoothstep(0.,.015,min(edgeUV.x,edgeUV.y));
  float lamp = texture2D(actorLamps,atlasUV).r * border;
  vec3 worldN = normal * mat3(viewMatrix);
  float up = clamp(.55+.5*worldN.y, .06,1.);
  float rim = 1. - clamp(dot(normal, normalize(vViewPosition)), 0.,1.);
  float distanceFade = 1.-smoothstep(42.,125.,length(vViewPosition));
  // Out of the lamps a body is a shape with a pale edge, and no more.
  vec3 cool = vec3(.13,.18,.26) * (.1+.2*up+.62*rim*rim);
  vec3 lit = vec3(1.18,.76,.39) * lamp * up;
  outgoingLight += actorNight * distanceFade * diffuseColor.rgb * (cool+lit);
}
${noLamp}
#include <opaque_fragment>
`

// The sculpted bodies (src/infected.ts). The colour sheet's alpha is how much
// of a texel the look's dye tints; the normal sheet's alpha is roughness.
/** What a part of a body is made of, or that a look goes without it. */
export const parts = { cloth: 0, skin: 1, head: 2, hands: 3, mouth: 4, eyes: 5, hair: 6, dyedKit: 7, kit: 8, gear: 9, lens: 10, speaker: 11, cord: 12, none: 13 } as const
/**
 * Added to each part of a body in the uniform of a force: what is sewn, pinned
 * or dyed otherwise for it is painted over its sheets here, so none of it costs
 * a file. The campus police share the trooper's body and go without his tie.
 */
export const forces = { city: 0.1, county: 0.2, state: 0.3, campus: 0.4 } as const
/**
 * What the forces carry (pipeline/infected/gear.mjs) has no place on their
 * sheets. Its texture coordinates say how worn an edge is and how much sky a
 * corner sees, or where on the cord's coil it lies, and half of how rough it is
 * is added to its part, where the rest have their force. A camera and a
 * microphone, `lens` and `speaker`, turn a little about where they hang, by the
 * officer: the one by its middle, the other by its cord, and that on a shoulder
 * out of the way of a raised arm too.
 */
export const coil = { turns: 128, groove: 0.0036 }
/** Where a body's own numbers lie in its bone texture, which has room after eighteen bones. */
export const ownTexel = 72
/** After them, each part's dye and what it is. */
export const dyeTexel = 74
/** At the end of it, two texels each for the camera and the microphone: a point and an angle, an axis and how far. Then the arm that the microphone makes way for, and how far. */
export const hookTexel = 139
// The first two are the same at every corner of a triangle, but not declared
// flat: an iPhone rewrites the whole index for each draw that has a flat one.
const deadVaryings = `
varying vec4 vOwn, vDye, vRest;
varying float vWarm;
`
// A patch and a badge are stiff, and the sleeve's folds swallowed letters: under
// those of a force the sleeve is round and the chest flat. Each corner keeps
// a little of its own depth, so what lay on top still does. The city's and the
// county's short sleeves were cap sleeves, too short for a patch, and are let
// down to the elbow, as the real ones are, where only the arm moves them.
const stiffened = `
#include <beginnormal_vertex>
vec4 dress = vec4(1., 1., 1., 0.);
vec3 rest = position, firm = position;
#ifdef USE_SKINNING
  int across = textureSize(boneTexture, 0).x, worn = ${dyeTexel} + int(part * 127. + .5);
  dress = texelFetch(boneTexture, ivec2(worn % across, worn / across), 0);
  if (dress.a > .05 && dress.a < .45 && position.y > 1.2) {
    if (dress.a < .25) {
      float hangs = 0.;
      for (int i = 0; i < 4; i++) { int j = int(skinIndex[i] + .5); if (j == 3 || j == 4 || j == 7 || j == 8) hangs += skinWeight[i]; }
      rest.y -= 1.05 * max(0., 1.34 - rest.y) * hangs * hangs * smoothstep(.13, .17, abs(rest.x));
      firm.y = rest.y;
    }
    float bend = clamp(rest.z / .066, -.95, .95), rise = sqrt(1. - bend * bend);
    // The county's star is wider than the round badges, and across from it a
    // name strip lay in folds. The city's are on the vest.
    bool county = dress.a > .15 && dress.a < .25, tape = county && rest.x > 0.;
    float spot = tape ? .074 - rest.x : rest.x + .074;
    vec2 off = vec2(spot / .025, (rest.y - 1.352) / .026) * (tape ? 1.12 : county ? .8 : 1.);
    float sleeve = step(.222, abs(rest.x)) * smoothstep(.066, .050, abs(rest.z)) * smoothstep(1.174, 1.188, rest.y) * smoothstep(1.41, 1.37, rest.y);
    float chest = step(rest.z, 0.) * smoothstep(1.8, 1.3, length(off));
    firm.x = mix(firm.x, sign(firm.x) * (.2149 - .1 * (rest.y - 1.264) + .066 * rise), .94 * sleeve);
    firm.z = mix(firm.z, -.101 - .0028 * spot / .025 + .0169 * (rest.y - 1.352) / .026, .94 * chest);
    objectNormal = mix(objectNormal, vec3(sign(firm.x) * rise, .1, bend), sleeve);
    objectNormal = normalize(mix(objectNormal, vec3(.09 * sign(rest.x), .54, -.84), chest));
  }
  if (dress.a > ${parts.lens}. && dress.a < ${parts.cord}.) {
    // Knocked askew, and never twice alike.
    bool lens = dress.a < ${parts.speaker}.;
    int hook = lens ? ${hookTexel} : ${hookTexel + 2};
    vec4 pin = texelFetch(boneTexture, ivec2(hook % across, hook / across), 0), about = texelFetch(boneTexture, ivec2((hook + 1) % across, (hook + 1) / across), 0);
    float self = texelFetch(boneTexture, ivec2(${ownTexel} % across, ${ownTexel} / across), 0).x;
    float turn = pin.w + about.w * fract(self * (lens ? 23.7 : 41.3));
    vec4 shy = texelFetch(boneTexture, ivec2(${hookTexel + 4} % across, ${hookTexel + 4} / across), 0);
    if (!lens && shy.y > 0.) turn += shy.y * smoothstep(.3, 1., 1. - dot(normalize(getBoneMatrix(shy.x)[1].xyz), normalize(getBoneMatrix(1.)[1].xyz)));
    float c = cos(turn), s = sin(turn);
    vec3 from = rest - pin.xyz;
    firm = pin.xyz + c * from + s * cross(about.xyz, from) + (1. - c) * dot(about.xyz, from) * about.xyz;
    objectNormal = c * objectNormal + s * cross(about.xyz, objectNormal) + (1. - c) * dot(about.xyz, objectNormal) * about.xyz;
  }
#endif
`
// Arms too thin for their hands. The arm hangs straight down in the bind pose,
// so it narrows about its own line, sleeve and all; but an arm that comes out
// of a short sleeve fills it, or the cloth stands off it like a puff.
const wasted = `
#include <begin_vertex>
vec4 own = vec4(0.), build = vec4(1., .2, 0., 0.);
transformed = firm;
#ifdef USE_SKINNING
  own = texelFetch(boneTexture, ivec2(${ownTexel} % across, ${ownTexel} / across), 0);
  build = texelFetch(boneTexture, ivec2(${ownTexel + 1} % across, ${ownTexel + 1} / across), 0);
  ivec4 joint = ivec4(skinIndex + .5);
  float arm = 0.;
  for (int i = 0; i < 4; i++) if (joint[i] == 3 || joint[i] == 4 || joint[i] == 7 || joint[i] == 8) arm += skinWeight[i];
  vec2 bone = vec2(sign(position.x) * (build.y + .036 * smoothstep(1.36, 1.08, position.y)), 0.);
  transformed.xz = mix(transformed.xz, bone + (transformed.xz - bone) * build.x, arm * smoothstep(1.40 - .16 * build.z, 1.28 - .18 * build.z, position.y));
  // The arm stays inside a sleeve let down over it.
  if (abs(dress.a - ${parts.skin}.15) < .08) transformed.xz = mix(transformed.xz, bone, .17 * arm * smoothstep(1.12, 1.20, position.y));
  // What this look goes without shrinks to a point inside the chest.
  if (dress.a > ${parts.cord}.5) transformed = vec3(0., 1.2, 0.);
#endif
vOwn = own;
vWarm = build.w;
vDye = dress;
vRest = vec4(rest, 0.);
`
// A bone scaled to nothing takes its flesh to a point at the joint, and the
// ring that is only partly its own closes over the end as a stump.
const severed = `
#include <skinning_vertex>
#ifdef USE_SKINNING
  vRest.w = dot(skinWeight, 1. - step(vec4(.06), vec4(length(boneMatX[0].xyz), length(boneMatY[0].xyz), length(boneMatZ[0].xyz), length(boneMatW[0].xyz))));
#endif
`
// A cell of src/insignia.ts for the shader: its middle, and its share of the sheet to the metre.
const cellOf = (name: keyof typeof insigniaCells) => {
  const { x, y, across, down } = insigniaCells[name],
    { wide, tall } = insigniaSheet
  return `vec4(${[x / wide, y / tall, across / wide, -down / tall].map((v) => v.toFixed(5)).join(', ')})`
}
// What the city's officers, the county's deputies and the state's troopers wear
// over what their sheets have. Anyone else skips it all at the first test.
const uniformed = `
if (force > 0 && !campus) {
  bool kit = part == ${parts.kit};
  vec3 navy = vec3(.0045, .0085, .030);
  if (kit) {
    // Plain black leather, but for the trooper's buckle; and under what is laid
    // on it, the city's vest is dark navy and has no word across its front.
    float light = dot(diffuseColor.rgb, vec3(.27, .60, .13));
    vec3 own = vec3(min(light, .03));
    if (force == 1 && vRest.y > 1.) {
      float word = vRest.z > 0. ? smoothstep(.06, .30, light) : 0.;
      own = mix(vec3(.30, .37, .66) * min(light, .029), vec3(light), word);
    } else if (force == 3 && vRest.y > 1.6) own = vDye.rgb * (.50 + light);
    else if (force == 3 && vRest.y > 1.) own = diffuseColor.rgb * vec3(.24, 1.05, .78);
    else if (force == 3 && light > .1) {
      own = vec3(.9 * light);
      metal = 1.;
    }
    // Its small level is blocky, so what bled on the vest is drawn darker.
    diffuseColor.rgb = mix(own, diffuseColor.rgb * (force == 1 ? .3 : 1.), smoothstep(.62, .84, redness));
  } else if (force == 3 && cloth) {
    // Royal blue piped in red: straps on the shoulders, and a stripe down each leg.
    float along = abs(vRest.x), trim = -1.;
    if (vRest.y < .975) trim = along > .115 && along < (vRest.y > .845 ? .183 : .195) ? .0155 - abs(vRest.z - .004) : -1.;
    else if (vRest.y > 1.385) trim = min(.0165 + .06 * (along - .098) - abs(vRest.z - .006), min(along - .098, .194 - along));
    if (trim > -.004) {
      vec3 piped = mix(vec3(.27, .009, .024), vec3(.010, .062, .20), smoothstep(-grain, grain, trim - .0034));
      metal = vRest.y > 1. ? smoothstep(grain, -grain, length(vec2(along - .110, vRest.z - .008)) - .0052) : 0.;
      piped = mix(piped, vec3(.50), metal);
      diffuseColor.rgb = mix(diffuseColor.rgb, piped, smoothstep(-grain, grain, trim));
    }
  }
  // One look at the sheet does for whichever of its drawings is here.
  vec4 cell = vec4(0.);
  vec2 from = vec2(0.), wrap = vec2(-1., 1.2), alongX = stepX.xy, alongY = stepY.xy;
  float inside = -1.;
  if (sewn > -.004) {
    cell = force == 1 ? ${cellOf('cityPatch')} : force == 2 ? ${cellOf('countyPatch')} : ${cellOf('statePatch')};
    from = at;
    wrap = vec2(outward / sqrt(1. - bend * bend), 1.);
    alongX = stepX.zy; alongY = stepY.zy;
    inside = sewn;
  } else if ((force == 1 ? kit : cloth) && vRest.z < 0. && vRest.y > 1.27 && abs(vRest.x) < .15) {
    if (force == 1) {
      // On the vest: a badge of cloth, a small word under it, and a name strip.
      wrap.y = 1.03;
      from = (vRest.xy - vec2(-.055, 1.342)) * wrap;
      inside = min(.0338 - abs(from.x), .0418 - abs(from.y));
      cell = ${cellOf('cityBadge')};
      if (from.y < -.0425) {
        from.y += .0565;
        inside = min(.0365 - abs(from.x), .0064 - abs(from.y));
        cell = ${cellOf('police')};
      }
    } else {
      from = (vRest.xy - vec2(-.074, 1.352)) * wrap;
      // As far as a star's points reach and no further: another drawing is next to it.
      inside = force == 2 ? min(.0348 - length(from + vec2(0., .0026)), .0325 - abs(from.y)) : .0265 - max(abs(from.x), abs(from.y));
      cell = force == 2 ? ${cellOf('countyBadge')} : ${cellOf('stateBadge')};
    }
    // A strip for a name, left blank: cloth with a pale edge, black cloth, or a silver bar.
    vec2 strip = force == 1 ? vec2(.035, .0085) - abs(vRest.xy - vec2(.056, 1.340)) : vec2(.032, force == 2 ? .0078 : .0074) - abs(vRest.xy - vec2(.074, 1.338));
    float bar = min(strip.x, strip.y);
    vec3 name = force == 1 ? mix(navy, vec3(.40, .42, .46), smoothstep(-grain, grain, .0006 - abs(bar - .0014))) : force == 2 ? vec3(.007) : vec3(.27, .275, .28) * clamp(1. + 60. * (vRest.y - 1.338), .7, 1.3);
    float on = smoothstep(-grain, grain, bar);
    diffuseColor.rgb = mix(diffuseColor.rgb, name, on);
    laid = on;
    if (force == 3) metal = max(metal, on);
  }
  if (inside > -.004) {
    vec2 k = cell.zw * wrap;
    vec4 ink = textureGrad(insignia, cell.xy + cell.zw * from, k * alongX, k * alongY);
    vec3 art = ink.rgb * ink.rgb;
    float on = smoothstep(-grain, grain, inside);
    if (sewn > -.004) {
      // The rolled edge, silver, gold or black, and a fine line of thread inside it.
      vec3 rolled = force == 1 ? vec3(.60, .60, .64) : force == 2 ? vec3(.50, .24, .035) : vec3(.006, .005, .004);
      vec3 fine = force == 1 ? vec3(.36, .38, .44) : force == 2 ? rolled : vec3(.42, .25, .04);
      art = mix(rolled, art, smoothstep(-grain, grain, inside - .0031));
      art = mix(art, fine, smoothstep(-grain, grain, .0006 - abs(inside - .0051)) * min(1., .0011 / grain));
    } else {
      // Every badge is cut out by being all there is there.
      on *= smoothstep(.5 - min(.4, 900. * grain), .5 + min(.4, 900. * grain), ink.a);
      if (force == 3) {
        // Domed, so its metal is light above and dark below.
        art *= clamp(1. + 12. * from.y, .65, 1.35);
        metal = max(metal, on);
      }
    }
    diffuseColor.rgb = mix(diffuseColor.rgb, art, on);
    laid = max(laid, on);
  }
  if (force < 3 && cloth && vRest.z < 0. && vRest.y > 1.38) {
    // Open at the throat, over a black undershirt.
    float open = .0175 * min(1., (vRest.y - 1.398) / .03) - abs(vRest.x - .0025);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.010, .010, .012), smoothstep(-grain, grain, open));
  }
}
`
const deadColour = `
int part = int(vDye.a + .5);
// Whose uniform, if any: 1 the city's, 2 the county's, 3 the state's, 4 the
// university's. What is left over the part, and never by fract: between two
// corners a whole number may come out a hair too small.
int force = part < ${parts.gear} ? int(10. * (vDye.a - float(part)) + .5) : 0;
bool campus = force == 4;
bool flesh = part == ${parts.skin} || part == ${parts.head} || part == ${parts.hands}, cloth = part == ${parts.cloth};
float tint = sampledDiffuseColor.a;
// The sheet's smaller levels mix neighbours: pale cloth shows through where a
// dye should hide it, and gets into the edges of the skin. How small a level
// this is follows from the footprint; a phone's sheet starts one level down.
vec2 sheetSize = vec2(textureSize(map, 0));
vec2 footX = dFdx(vMapUv) * sheetSize, footY = dFdy(vMapUv) * sheetSize;
float coarse = clamp(.25 * log2(max(dot(footX, footX), dot(footY, footY))) + (sheetSize.x < 1500. ? .5 : 0.), 0., 1.);
float redness = (diffuseColor.r - diffuseColor.g) / max(.02, diffuseColor.r);
if (cloth || part == ${parts.hair} || part == ${parts.dyedKit}) tint = mix(tint, smoothstep(.02, .45, tint), coarse);
else if (part < ${parts.hair}) {
  // Skin takes no dye, so any share of one here is a neighbour's cloth.
  float stray = min(tint, .6);
  diffuseColor.rgb = max(diffuseColor.rgb - .8 * stray, diffuseColor.rgb * .3) / (1. - stray);
  tint = 0.;
}
// How far into the shoulder patch, up to the rounding of its corners, and where
// on it (metres): wrapped round the arm, and read from outside on either. Any
// higher, the cloth under it hangs partly from the chest and would crease it.
float sewn = -1.;
vec2 at = vec2(0.);
vec4 stepX = dFdx(vRest), stepY = dFdy(vRest);
float grain = max(.0005, .6 * length(abs(stepX.xyz) + abs(stepY.xyz)));
float outward = vRest.x < 0. ? 1. : -1., bend = clamp(vRest.z / .066, -.95, .95);
if (force > 0 && cloth) {
  at = vec2(outward * .066 * asin(bend), vRest.y - (force == 1 ? 1.268 : force == 2 ? 1.274 : 1.264));
  bool sleeve = abs(vRest.x) > .222 && at.y > -.09;
  float side = abs(at.x);
  if (sleeve) {
    // An arch between two shoulders, sides that open a little downward and a foot drawn down to a point.
    if (campus) sewn = .008 - length(max(vec2(0.), .008 - vec2(.0465 - .045 * at.y - side, min(max(.040 - at.y, .0534 - length(at - vec2(0., .0026))), at.y + .0465 + .0115 * pow(max(0., 1. - side / .048), 3.)))));
    // The city's: a low arch, scooped shoulders and a shallow point below. The
    // county's: a gable and eight corners. The state's: a shield with three
    // points above and one below.
    else if (force == 1) sewn = min(min(min(.075 - length(at + vec2(0., .0257)), .051 - side), min(.9345 * (.051 - side) - .356 * (.012 - at.y), .944 * (at.y + .0535) - .33 * side)), length(vec2(side - .0535, at.y - .031)) - .010);
    else if (force == 2) sewn = min(min(.9487 * (.058 - at.y) - .3162 * side, .9775 * (.048 - side) - .211 * (.042 - at.y)), .924 * (at.y + .058) - .3823 * side);
    else sewn = min(min(.058 - at.y, .0783 - length(vec2(side + .0308, min(0., at.y - .012)))), length(vec2(side - .0245, at.y - .0945)) - .045);
  }
  if (!campus) {
    // Whatever is yellow in their sheets is brass or a patch's edge, and none is worn.
    float brass = smoothstep(.15, .35, (min(diffuseColor.r, diffuseColor.g) - diffuseColor.b) / max(.02, diffuseColor.r));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.72), brass);
    tint = max(tint, brass);
  }
  // What the sheet has of a patch, badge, buttons and stripe goes under; the
  // blood stays. The trooper's badge, strip and
  // stripe are where what covers them goes.
  float under = max(force == 3 ? 0. : smoothstep(.62, .42, redness), sleeve && force > 2 ? smoothstep(-.036, -.018, sewn) : 0.);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.72), under * (1. - tint));
  tint = mix(tint, 1., under);
  if (campus) {
    // The sheet has his tie's own shade on the shirt, which would be left there.
    float tied = step(vRest.z, 0.) * smoothstep(-.021, -.011, vRest.x) * smoothstep(.006, -.006, vRest.x - .046 + .075 * (vRest.y - 1.04)) * smoothstep(1.012, 1.034, vRest.y);
    diffuseColor.rgb = min(diffuseColor.rgb * mix(1., 2.4, tied), .9);
  }
}
diffuseColor.rgb *= mix(vec3(1.), vDye.rgb, tint);
diffuseColor.a = 1.;
float metal = 0., laid = 0., dust = 0., wound = 0., coiled = 0.;
if (campus && cloth && vRest.y > 1.2) {
  // The university police's shield, edged in gold, and on the chest their oval
  // badge and a name strip. What is on the two is drawn in src/emblems.ts, each
  // of its colours a mix of four.
  if (sewn > -.004) {
    vec2 k = vec2(${emblemCells.patch.across / emblemSheet.wide}, ${emblemCells.patch.down / emblemSheet.tall}), turned = k * vec2(outward / sqrt(1. - bend * bend), 1.);
    vec2 ink = textureGrad(emblems, vec2(${emblemCells.patch.x / emblemSheet.wide}, ${1 - emblemCells.patch.y / emblemSheet.tall}) + k * at, turned * stepX.zy, turned * stepY.zy).rg;
    vec3 patchwork = mix(mix(vec3(.0065, .016, .036), vec3(.62, .37, .10), ink.r), mix(vec3(.55, .15, .014), vec3(.60, .58, .53), ink.r), ink.g), edge = vec3(.55, .255, .03);
    // The rolled edge, and a fine line of thread inside it.
    patchwork = mix(edge, patchwork, smoothstep(-grain, grain, sewn - .0036));
    patchwork = mix(patchwork, edge, smoothstep(-grain, grain, .0006 - abs(sewn - .0056)) * min(1., .0011 / grain));
    diffuseColor.rgb = mix(diffuseColor.rgb, patchwork, smoothstep(-grain, grain, sewn));
  }
  if (vRest.z < 0. && abs(vRest.x) < .15) {
    // The chest slopes under it, so it is taller than the height it covers.
    vec2 from = (vRest.xy - vec2(-.074, 1.352)) * vec2(1., 1.2);
    float oval = .033 - length(vec2(abs(from.x) + .008, from.y));
    vec2 strip = vec2(.030, .0065) - abs(vRest.xy - vec2(.074, 1.338));
    float edge = min(strip.x, strip.y);
    vec3 silver = vec3(.27, .28, .29), face = silver;
    if (oval > -.004) {
      vec2 k = vec2(${-emblemCells.badge.across / emblemSheet.wide}, ${emblemCells.badge.down / emblemSheet.tall}), sloped = k * vec2(1., 1.2);
      vec2 ink = textureGrad(emblems, vec2(${emblemCells.badge.x / emblemSheet.wide}, ${1 - emblemCells.badge.y / emblemSheet.tall}) + k * from, sloped * stepX.xy, sloped * stepY.xy).rg;
      face = mix(mix(vec3(.40, .41, .42), vec3(.012, .018, .075), ink.r), mix(vec3(.12, .125, .13), vec3(.42, .25, .05), ink.r), ink.g);
      // Domed, so its metal is light above and dark below.
      face *= clamp(1. + 14. * from.y, .6, 1.3);
    }
    vec3 name = mix(silver, vec3(.045, .046, .05), smoothstep(-grain, grain, min(edge - .0042, strip.x - .006)));
    metal = smoothstep(-grain, grain, max(oval, edge));
    diffuseColor.rgb = mix(diffuseColor.rgb, oval > edge ? face : name, metal);
    // Open at the throat, over a black undershirt.
    float open = .0175 * min(1., (vRest.y - 1.398) / .03) - abs(vRest.x - .0025);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.010, .010, .012), smoothstep(-grain, grain, open));
  }
}
${uniformed}
float wet = metal;
if (flesh) {
  // Drained of its hue and not of its light, so a face of any tone can still
  // be read: waxy, ashen or livid by body. What is bleeding stays red.
  float open = smoothstep(.60, .80, redness);
  float light = dot(diffuseColor.rgb, vec3(.27, .60, .13));
  // Dark skin goes ashen, which also keeps those faces from the night.
  light *= 1. + .22 * smoothstep(.13, .05, light);
  vec3 hue = mix(vec3(1.05, 1.0, .84), vec3(.88, 1.03, 1.06), smoothstep(.2, .5, vOwn.x));
  hue = mix(hue, vec3(1.03, .97, 1.04), smoothstep(.62, .9, vOwn.x));
  float drain = vOwn.y > 0. ? vOwn.y : .62;
  vec3 dead = mix(diffuseColor.rgb, light * hue, part == ${parts.head} ? drain * .85 : drain);
  // Blood has sunk to the hands and the lower legs and stayed there.
  float mottle = .5 + .5 * sin(vRest.x * 31. + 3. * sin(vRest.y * 23. + vOwn.x * 40.)) * sin(vRest.y * 37. + 2. * sin(vRest.z * 41.));
  float sunk = part == ${parts.head} ? 0. : max(smoothstep(.62, .12, vRest.y), .62 * smoothstep(.18, .22, abs(vRest.x)) * smoothstep(1.16, .74, vRest.y));
  dead *= mix(vec3(1.), vec3(.68, .50, .57), sunk * (.45 + .55 * mottle));
  // The palest faces were blank white masks in the sun.
  if (part == ${parts.head}) dead *= mix(1., .78, smoothstep(.20, .46, light));
  else {
    dead *= .84;
#ifndef PLAIN
    // Bruised in patches, and marbled where the veins have given out.
    float bruise = smoothstep(.55, .95, .5 + .5 * sin(vRest.x * 17. + vOwn.x * 70. + 1.7 * sin(vRest.y * 13.)) * sin(vRest.y * 19. + vRest.z * 15. + vOwn.x * 30.));
    float vein = smoothstep(.20, .02, abs(sin(vRest.x * 39. + 2.8 * sin(vRest.y * 21. + vOwn.x * 60.) + 1.9 * sin(vRest.z * 37. + vRest.y * 9.)))) * smoothstep(.35, .75, mottle);
    dead *= mix(vec3(1.), vec3(.62, .60, .56), bruise) * mix(vec3(1.), vec3(.56, .54, .72), .7 * vein * (1. - coarse));
#endif
  }
  diffuseColor.rgb = mix(dead, diffuseColor.rgb * vec3(.56, .38, .38), open);
  wet = open;
  if (campus) {
    // His straw hid the scalp where it comes through the crown; black does not.
    if (part == ${parts.head}) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.03), smoothstep(1.696, 1.701, vRest.y));
    // Nor does navy hide pale skin where the shirt is torn: it is soaked.
    float torn = part == ${parts.skin} ? step(abs(vRest.x), .19) * smoothstep(1.38, 1.32, vRest.y) : 0.;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.046, .005, .004) * (.4 + mottle), .88 * torn);
    wet = max(wet, .7 * torn);
  } else if (force > 0 && part == ${parts.skin} && abs(vRest.x) < .19) {
    // A shirt tail instead of a bare waist above the belt, but where it bled.
    diffuseColor.rgb = mix(diffuseColor.rgb, (force == 1 ? vec3(.008, .012, .028) : vec3(.20, .16, .11)) * (.5 + light), smoothstep(1.06, 1.03, vRest.y) * (1. - open));
  }
  if (part == ${parts.head}) wet = max(wet, .55 * smoothstep(.040, .018, length(vec2(vRest.x, (vRest.y - 1.562) * 1.2))) * step(vRest.z, -.06));
} else if (part == ${parts.mouth}) {
  diffuseColor.rgb *= vec3(.66, .46, .38);
  wet = 1.;
} else if (part == ${parts.eyes}) {
  // Black, blind white, or one of each. The eye is drawn on a square of its own.
  vec2 e = (vMapUv - vec2(.9711, .03115)) / .0245;
  float r = length(e), pale = vOwn.z < .4 ? 0. : vOwn.z < .8 ? 1. : step(0., vRest.x);
  vec3 white = mix(vec3(.30, .27, .21), vec3(.17, .055, .04), smoothstep(.45, .85, r));
  vec3 iris = mix(vec3(.006), mix(vec3(.40, .42, .38), vec3(.20, .23, .21), smoothstep(.26, .46, r)), pale);
  diffuseColor.rgb = mix(iris, white, smoothstep(mix(.60, .44, pale), mix(.72, .54, pale), r)) * (.45 + .55 * smoothstep(.5, -.3, e.y));
} else if (cloth || part == ${parts.dyedKit}) {
  // Its own stains, so no two in the same shirt are the same person: one dark
  // soaked patch somewhere on the trunk, and the road up to the knee.
  vec3 where = vec3(.13 * sin(vOwn.x * 57.), 1.02 + .30 * fract(vOwn.x * 7.3), -.12 * cos(vOwn.x * 57.));
  float blot = .5 + .5 * sin(vRest.x * 43. + vOwn.x * 90. + 2. * sin(vRest.y * 29.)) * sin(vRest.y * 35. + vRest.z * 27.);
  float soak = smoothstep(.21, .07, length((vRest.xyz - where) * vec3(1., .75, 1.)) + .11 * blot);
  float road = smoothstep(.66, .10, vRest.y) * (.45 + .55 * blot);
  float spilt = smoothstep(.62, .82, redness) * (1. - tint) * (1. - laid);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.070, .058, .043) * (.6 + .6 * blot), .55 * road);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.034, .006, .005), .82 * soak);
  wet = max(metal, fract(vOwn.w) * max(spilt, soak));
} else if (campus && part == ${parts.kit}) {
  // A black felt hat over the straw one, with little of its weave and any blood
  // on it, and plain black leather down to the buckle.
  float light = dot(diffuseColor.rgb, vec3(.27, .60, .13));
  vec3 black = vRest.y > 1.6 ? vDye.rgb * (.66 + light) : vec3(min(light, .03));
  diffuseColor.rgb = mix(black, diffuseColor.rgb, smoothstep(.62, .80, redness));
} else if (part == ${parts.kit}) diffuseColor.rgb *= mix(vec3(1.), vec3(.46, .42, .36), smoothstep(.22, .07, vRest.y));
else if (part >= ${parts.gear}) {
  // Weeks of dust, edges rubbed pale, and here and there a smear of
  // dried blood: elsewhere on each officer.
  float blot = .5 + .5 * sin(vRest.x * 143. + vOwn.x * 90. + 2. * sin(vRest.y * 117.)) * sin(vRest.y * 131. + vRest.z * 97. + vOwn.x * 40.);
  vec2 spot = vRest.xy + vRest.z * vec2(.7, .4) + vOwn.x;
  float fleck = sin(dot(spot, vec2(263., 141.)) + 2.1 * sin(dot(spot, vec2(-97., 311.)))) + sin(dot(spot, vec2(-331., 173.)) + 1.7 * sin(dot(spot, vec2(211., 59.))));
  float drop = smoothstep(.80, .92, sin(vRest.x * 31. + vOwn.x * 130.) * sin(vRest.y * 23. + vOwn.x * 75.) + .13 * fleck) * step(.004, vDye.r + vDye.g);
  float sky = vMapUv.y, edge = vMapUv.x;
  dust = .03 + .14 * blot;
  if (part == ${parts.cord}) {
    // Turns too fine to be told apart are one dull cord.
    wound = vMapUv.y * ${coil.turns}. - vMapUv.x;
    coiled = 1. - smoothstep(.30, .85, fwidth(wound));
    sky = mix(.50, .06 + .94 * (.5 + .5 * cos(6.2832 * wound)), coiled);
    edge = 0.;
    dust *= .5;
  }
  diffuseColor.rgb = mix(vDye.rgb, vDye.rgb + .055, edge * edge * (.35 + .65 * blot));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.080, .074, .064), dust * (1. - .4 * edge));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.030, .008, .006), .75 * drop) * (.30 + .70 * sky);
  dust = mix(dust, 0., drop);
}
// Torn through: clotted at the rim, wet inside, and the end of the bone. What
// is left above it has soaked it up.
int lost = int(vOwn.w);
// Nor does it get on what hangs at a hip beside it.
if (lost > 0 && (part < ${parts.gear} || vRest.y > 1.1)) {
  int mine = vRest.x < 0. ? lost : lost >> 1;
  bool arm = abs(vRest.x) > .19 && vRest.y > .6;
  float above = arm ? (mine & 1) > 0 ? vRest.y - 1.06 : (mine & 64) > 0 ? vRest.y - .83 : 9. : (mine & 16) > 0 ? vRest.y - .89 : (mine & 4) > 0 ? vRest.y - .46 : 9.;
  float run = .5 + .5 * sin(vRest.x * 90. + 2.5 * sin(vRest.z * 60. + vOwn.x * 50.));
  float soaked = smoothstep(.06 + .13 * run, .01, above);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.040, .005, .004), .88 * soaked);
  wet = max(wet, .8 * soaked);
  float torn = smoothstep(.05, .36, vRest.w + (vRest.w > .01 ? .10 * sin(vRest.x * 170.) * sin(vRest.y * 150. + vRest.z * 130.) : 0.));
  float strand = .5 + .5 * sin(vRest.x * 230. + 3. * sin(vRest.z * 170.));
  vec3 meat = mix(vec3(.020, .002, .002), mix(vec3(.045, .004, .003), vec3(.078, .012, .009), strand), smoothstep(.25, .65, vRest.w));
  meat = mix(meat, vec3(.27, .20, .12), smoothstep(.82, .88, vRest.w));
  diffuseColor.rgb = mix(diffuseColor.rgb, meat, torn);
  wet = max(wet, torn);
}
`
// The shirt's wrinkles and stitches are not on what is sewn or pinned over it.
const smoothed = `
vec3 unwrinkled = normal;
#include <normal_fragment_maps>
normal = normalize(mix(normal, unwrinkled, .8 * max(max(metal, laid), smoothstep(-grain, grain, sewn))));
if (part >= ${parts.gear}) {
  normal = unwrinkled;
  if (coiled > 0.) {
    // The cord's turns, as the relief of a round wire.
    vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), rx = cross(py, normal), ry = cross(normal, px);
    float area = dot(px, rx), slope = -${(Math.PI * coil.groove).toFixed(5)} * sin(6.2832 * wound) * coiled;
    normal = normalize(abs(area) * normal - sign(area) * slope * (dFdx(wound) * rx + dFdy(wound) * ry));
  }
}
`
// Only what is wet shines: skin that did looked like metal in the headlamp.
const deadRoughness = `
float roughnessFactor = texture2D(normalMap, vNormalMapUv).a;
roughnessFactor = part == ${parts.eyes} ? .09 : mix(roughnessFactor, min(roughnessFactor, .28), wet);
if (part >= ${parts.gear}) roughnessFactor = mix(2. * fract(vDye.a), .9, dust);
`
// Light passes a little way through dead skin and off the fuzz of cloth, so
// neither goes black at the edge of the lit side.
export const softEdge = `
float softRim = 1. - max(0., dot(normalize(vViewPosition), normal));
outgoingLight += softRim * softRim * .5 * (reflectedLight.indirectDiffuse + .35 * reflectedLight.directDiffuse);
`

// To a thermal camera (src/heatShade.ts): skin bright and the face brightest,
// cloth between it and the air, what is worn over that nearly cold. A wound is
// as hot as the blood still is, and the edges have cooled.
const deadHeat = `
#ifdef HEAT
if (heatOn.x > 0.) {
  float share = part == ${parts.head} || part == ${parts.mouth} ? 1. : flesh ? .9 : part == ${parts.eyes} ? .8 : part == ${parts.hair} ? .5 : cloth ? .66 : part >= ${parts.gear} ? .22 : .42;
  share += .22 * wet + (cloth || flesh ? .22 * (.4 - sqrt(dot(diffuseColor.rgb, vec3(.21, .72, .07)))) : 0.) - .24 * softRim * softRim;
  // Blood is warmest in the trunk and the neck, slow to reach hands and shins,
  // and shows through in blotches.
  share *= .84 + .2 * smoothstep(.3, .06, abs(vRest.x)) * smoothstep(.8, 1.3, vRest.y);
  share -= flesh ? .2 * step(.17, abs(vRest.x)) * smoothstep(.98, .76, vRest.y) + .16 * smoothstep(.6, .15, vRest.y) : 0.;
  share += .3 * (heatGrain(vRest.xyz * vec3(17., 8., 17.) + vOwn.x * 31.) - .5) * (flesh ? 1. : .3) + .1 * (heatGrain(vRest.xyz * 46.) - .5);
  heat = heatFar(heatBody(vWarm * share), length(vViewPosition));
}
#endif
`

// A lamp held above the eyes leaves a hanging face black. This much comes back
// off the ground and the clothes under it, so a face can be read before a fight.
// No more from a flash at its nose than from one a metre off. The headlamp
// (src/darkness.ts) has that in its own falloff.
const faceFill = `
if (part == ${parts.head} || part == ${parts.eyes} || part == ${parts.mouth}) {
  vec3 bounce = vec3(0.);
#ifdef WORN_LIGHT
  bounce = wornLight;
#endif
#if NUM_POINT_LIGHTS > 0
  for (int i = 0; i < NUM_POINT_LIGHTS; i++)
    bounce += pointLights[i].color * min(1., getDistanceAttenuation(length(pointLights[i].position + vViewPosition), pointLights[i].distance, pointLights[i].decay));
#endif
  outgoingLight += diffuseColor.rgb * bounce * (part == ${parts.head} ? mix(.08, .018, smoothstep(.06, .30, diffuseColor.g)) : .11) * (.35 + .65 * max(0., dot(normalize(vViewPosition), normal)));
}
// A pale face right at the lamp, or in a muzzle's flash, keeps its features.
if (part >= ${parts.skin} && part <= ${parts.hands}) {
  float glare = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)), over = max(0., glare - .55);
  outgoingLight *= (glare - over + over / (1. + 1.6 * over)) / max(.001, glare);
}
// A badge and a name plate throw the lamp back, but what is on them stays to be seen.
if (metal > 0.) {
  vec3 plain = min(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, outgoingLight), shine = outgoingLight - plain;
  outgoingLight = plain + shine / (1. + 5. * metal * max(shine.r, max(shine.g, shine.b)));
}
// The headlamp hangs at the brow of anyone in reach, where it burned a black
// hat's brim white.
if (campus && part == ${parts.kit} && vRest.y > 1.6) outgoingLight *= min(1., .05 / max(.001, max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b))));
`

const unlit = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)
unlit.needsUpdate = true

export class ActorLight {
  private night = { value: 0 }
  private lamps = { value: null as T.Texture | null }

  /** amount: how much of a night it is. Without an atlas no street lamp is lit. */
  set(amount: number, atlas: T.Texture | null, keen = 1) {
    this.night.value = T.MathUtils.clamp(amount, 0, 2) * keen
    this.lamps.value = atlas ?? unlit
  }

  /** Hands a shader of its own (src/creatures/flesh.ts) the street lamps `nightLight` reads. */
  lend(uniforms: { [name: string]: T.IUniform }) {
    uniforms.actorLamps = this.lamps
    uniforms.actorNight = this.night
  }

  /** `plain` leaves out the finest marks, for a phone. */
  sculpt(mat: T.MeshStandardMaterial, plain = false) {
    if (plain) mat.defines = { ...mat.defines, PLAIN: '' }
    mat.customProgramCacheKey = () => 'infected-dead-v11'
    mat.onBeforeCompile = (s) => {
      s.uniforms.actorLamps = this.lamps
      s.uniforms.actorNight = this.night
      s.uniforms.emblems = emblems
      s.uniforms.insignia = insignia
      s.vertexShader =
        deadVaryings +
        'attribute float part;\n' +
        s.vertexShader
          .replace('#include <beginnormal_vertex>', stiffened)
          .replace('#include <begin_vertex>', wasted)
          .replace('#include <skinning_vertex>', severed)
      s.fragmentShader =
        'uniform sampler2D actorLamps,emblems,insignia;uniform float actorNight;\n' +
        deadVaryings +
        s.fragmentShader
          .replace('#include <color_fragment>', deadColour)
          .replace('#include <roughnessmap_fragment>', deadRoughness)
          .replace('#include <normal_fragment_maps>', smoothed)
          .replace('#include <opaque_fragment>', softEdge + deadHeat + faceFill + nightLight)
    }
  }

  apply(
    mat: T.MeshLambertMaterial,
    animation?: {
      texture: T.Texture
      cloth: T.Texture
      skin: T.Color[]
      hair: T.Color[]
      pants: T.Color[]
      stumps: number[]
    }
  ) {
    mat.customProgramCacheKey = () => (animation ? 'infected-crowd-v7' : 'infected-near-v4')
    mat.onBeforeCompile = (s) => {
      s.uniforms.actorLamps = this.lamps
      s.uniforms.actorNight = this.night
      s.fragmentShader =
        'uniform sampler2D actorLamps;uniform float actorNight;\n' +
        s.fragmentShader.replace('#include <opaque_fragment>', nightLight)
      s.uniforms.portraits = portraits
      s.uniforms.portraitStrength = portraitStrength
      if (!animation) {
        const varying = 'varying vec4 vFace; varying vec3 vFeature;\n'
        s.vertexShader =
          varying +
          'attribute vec4 complexion; attribute vec3 feature;\n' +
          s.vertexShader.replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\n vFace = complexion; vFeature = feature;'
          )
        s.fragmentShader =
          varying +
          'uniform sampler2D portraits; uniform float portraitStrength;\n' +
          s.fragmentShader
            .replace('#include <color_fragment>', faceColor)
            .replace('#include <opaque_fragment>', surfaceLight + '\n#ifdef HEAT\nheat=heatFar(heatBody(.5),length(vViewPosition));\n#endif\n#include <opaque_fragment>')
        return
      }
      s.uniforms.anim = { value: animation.texture }
      s.uniforms.panels = { value: panels }
      s.uniforms.garments = { value: animation.cloth }
      s.fragmentShader =
        'uniform sampler2D garments,portraits;uniform float portraitStrength;varying vec4 vDetail;varying float vWarm;\n' +
        s.fragmentShader.replace('#include <color_fragment>', distantColor)
      s.uniforms.skinTones = { value: animation.skin }
      s.uniforms.hairTones = { value: animation.hair }
      s.uniforms.denim = { value: animation.pants }
      s.uniforms.stumps = { value: animation.stumps }
      s.uniforms.heatDot = heatDot
      s.vertexShader =
        farAnimation +
        s.vertexShader
          .replace('#include <beginnormal_vertex>', samplePose)
          .replace('#include <begin_vertex>', hat)
          .replace('#include <color_vertex>', dress)
    }
  }
}
