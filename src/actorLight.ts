import { cast, portraits, portraitStrength, faceColor } from './complexion'
import { outfit } from './garments'
import { atlasU, atlasV } from './surface'
import { bodily } from './wornLamp'
import * as T from 'three'

// The fourth animation channel was unused. Pack the signed unit vector in
// three 8-bit lanes. Every resulting integer fits exactly in a float32, so
// two nearby frames still cost just two texelFetch calls per vertex.
export function packNormal(n: T.Vector3) {
  return (
    Math.round(127.5 * (n.x + 1)) +
    256 * Math.round(127.5 * (n.y + 1)) +
    65536 * Math.round(127.5 * (n.z + 1))
  )
}

const panels = cast.map((face, variant) => {
  const { tile, across } = outfit(variant)
  const center = atlasU(tile, across(0))
  return new T.Vector4(center, atlasU(tile, across(0.97)) - center, atlasV(tile, 0), face)
})

export const farAnimation = `
uniform highp sampler2D anim;
attribute vec3 phase;
varying vec3 vDetail;
uniform vec4 panels[12];
attribute vec3 region;
attribute vec4 palette;
uniform vec3 skinTones[32], hairTones[32], denim[32];
vec3 posedNormal(highp float bits) {
  highp vec3 lanes = floor(bits * vec3(1., 1./256., 1./65536.));
  return mod(lanes,256.) / 127.5 - 1.;
}
`
export const samplePose = `
#include <beginnormal_vertex>
int tick = int(phase.x);
int nextTick = int(phase.y);
highp vec4 aPose = texelFetch(anim,ivec2(gl_VertexID,tick),0);
highp vec4 bPose = texelFetch(anim,ivec2(gl_VertexID,nextTick),0);
objectNormal = mix(posedNormal(aPose.w),posedNormal(bPose.w),phase.z);
`

// Carry the same outfit across the distance switch, including bare arms,
// high visibility strips and the dark edge of a jacket.
const dress = `
#include <color_vertex>
// Looks 12-25 wear new clothes on rigged body look%12, and so do the living, 26-31.
int look = int(palette.w);
int variant = look - 12 * (look / 12);
int area = int(region.x);
bool jacket = variant%3==0;
vec3 dye = palette.rgb;
vec4 panel=panels[variant];
vDetail=vec3(0.);
if (area==6) {
  float rise=(position.y-.926)/.564;
  float front=clamp(.5+uv.y*2.6,0.,1.);
  float py=mix(203.-47.*rise,9.+139.*rise,front);
  vDetail=vec3(panel.x+panel.y*uv.x,panel.z+(py-6.)/1024.,-1.);
  if (jacket && region.y<0.) dye*=.51;
  if ((variant==1 || variant==5) && region.y>0.) dye=mix(dye,vec3(.45,.39,.12),.43);
  if (variant==8 && region.z>0.) dye=mix(dye,vec3(.48,.46,.35),.54);
} else if (area==1 || (area==5 && !jacket)) dye=skinTones[look];
else if (area==2) dye=variant%5==0 ? skinTones[look] : (variant%6==3 ? palette.rgb : hairTones[look]);
else if (area==3) dye=denim[look];
else if (area==4) dye=vec3(.019,.014,.012);
else if (area==0 || area==5) {
  if (variant==6) dye=vec3(.25,.21,.166);
  if (variant==11) dye=vec3(.076,.058,.041);
}
if (look>=12 && look<26 && area!=4) {
  // Distant gore: blotches down the front, matching the near skins.
  float n = sin(position.x*21.+float(look))*sin(position.y*15.)*sin(position.z*27.+float(look)*1.3);
  dye = mix(dye*.88, vec3(.045,.006,.004), smoothstep(.2,.55,n+(position.z<0.?.22:0.))*.8);
}
if (region.z<0.){
  float faceY=clamp(.38+3.3*(1.627-position.y),.07,.86);
  float faceX=.5+uv.x*(variant<6?-.32:.32);
  vec2 cell=vec2(mod(panel.w,3.),floor(panel.w/3.));
  float weight=smoothstep(.0,.65,uv.y)*(1.-smoothstep(1.66,1.70,position.y));
  vDetail=vec3(weight*(cell+vec2(faceX,faceY))/vec2(3.,2.),weight);
}
vColor.rgb*=dye;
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
  vec3 pallor=mix(vec3(dot(pigment,vec3(.27,.59,.14))),pigment,.37);
  diffuseColor.rgb=mix(diffuseColor.rgb,pallor*vec3(.74,.78,.69),.85*vDetail.z);
}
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
  vec3 cool = vec3(.13,.18,.26) * (.47+.66*up+.94*rim*rim);
  vec3 lit = vec3(1.18,.76,.39) * lamp * up;
  outgoingLight += actorNight * distanceFade * diffuseColor.rgb * (cool+lit);
}
#include <opaque_fragment>
`

// The sculpted bodies (src/infected.ts). The colour sheet's alpha is how much
// of a texel the look's dye tints; the normal sheet's alpha is roughness.
const dyed = `
diffuseColor.rgb *= mix(vec3(1.), vColor.rgb, sampledDiffuseColor.a);
diffuseColor.a = 1.;
`
const sheetRoughness = `
float roughnessFactor = texture2D(normalMap, vNormalMapUv).a;
`
// Light passes a little way through dead skin and off the fuzz of cloth, so
// neither goes black at the edge of the lit side.
export const softEdge = `
float softRim = 1. - max(0., dot(normalize(vViewPosition), normal));
outgoingLight += softRim * softRim * .5 * (reflectedLight.indirectDiffuse + .35 * reflectedLight.directDiffuse);
`

export class ActorLight {
  private night = { value: 0 }
  private lamps = { value: null as T.Texture | null }

  set(amount: number, atlas: T.Texture | null) {
    this.night.value = atlas ? T.MathUtils.clamp(amount, 0, 1) : 0
    this.lamps.value = atlas
  }

  /** Hands a shader of its own (src/creatures/flesh.ts) the street lamps `nightLight` reads. */
  lend(uniforms: { [name: string]: T.IUniform }) {
    uniforms.actorLamps = this.lamps
    uniforms.actorNight = this.night
  }

  sculpt(mat: T.MeshStandardMaterial) {
    mat.customProgramCacheKey = () => 'infected-sculpt-v2'
    mat.onBeforeCompile = (s) => {
      s.uniforms.actorLamps = this.lamps
      s.uniforms.actorNight = this.night
      s.fragmentShader =
        bodily + 'uniform sampler2D actorLamps;uniform float actorNight;\n' +
        s.fragmentShader
          .replace('#include <color_fragment>', dyed)
          .replace('#include <roughnessmap_fragment>', sheetRoughness)
          .replace('#include <opaque_fragment>', softEdge + nightLight)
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
    }
  ) {
    mat.customProgramCacheKey = () => (animation ? 'infected-crowd-v3' : 'infected-near-v3')
    mat.onBeforeCompile = (s) => {
      s.uniforms.actorLamps = this.lamps
      s.uniforms.actorNight = this.night
      s.fragmentShader =
        bodily + 'uniform sampler2D actorLamps;uniform float actorNight;\n' +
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
            .replace('#include <opaque_fragment>', surfaceLight + '\n#include <opaque_fragment>')
        return
      }
      s.uniforms.anim = { value: animation.texture }
      s.uniforms.panels = { value: panels }
      s.uniforms.garments = { value: animation.cloth }
      s.fragmentShader =
        'uniform sampler2D garments,portraits;uniform float portraitStrength;varying vec3 vDetail;\n' +
        s.fragmentShader.replace('#include <color_fragment>', distantColor)
      s.uniforms.skinTones = { value: animation.skin }
      s.uniforms.hairTones = { value: animation.hair }
      s.uniforms.denim = { value: animation.pants }
      s.vertexShader =
        farAnimation +
        s.vertexShader
          .replace('#include <beginnormal_vertex>', samplePose)
          .replace('#include <begin_vertex>', 'vec3 transformed = mix(aPose.xyz,bPose.xyz,phase.z);')
          .replace('#include <color_vertex>', dress)
    }
  }
}
