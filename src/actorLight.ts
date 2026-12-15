import {portraits,portraitStrength,faceColor} from './complexion'
import * as T from 'three'

// The fourth animation channel was unused. Pack the signed unit vector in
// three 8-bit lanes. Every resulting integer fits exactly in a float32, so
// two nearby frames still cost just two texelFetch calls per vertex.
export function packNormal(n: T.Vector3) {
  return Math.round(127.5*(n.x+1)) + 256*Math.round(127.5*(n.y+1)) +
    65536*Math.round(127.5*(n.z+1))
}

export const farAnimation = `
uniform highp sampler2D anim;
attribute float phase;
attribute float shirt;
attribute vec3 palette;
vec3 posedNormal(highp float bits) {
  highp vec3 lanes = floor(bits * vec3(1., 1./256., 1./65536.));
  return mod(lanes,256.) / 127.5 - 1.;
}
`
export const samplePose = `
#include <beginnormal_vertex>
int tick = int(phase);
int nextTick = tick % 24 == 23 ? (tick >= 72 ? tick : tick-23) : tick+1;
highp vec4 aPose = texelFetch(anim,ivec2(gl_VertexID,tick),0);
highp vec4 bPose = texelFetch(anim,ivec2(gl_VertexID,nextTick),0);
objectNormal = mix(posedNormal(aPose.w),posedNormal(bPose.w),fract(phase));
`

// Same world UV and edge fade as the road bake. Reconstruct the fragment
// position from the Lambert view vector, including bone and instance motion.
// Upward-facing surfaces catch more lamp light than the shadow under a jaw.
// A cool sky reflection preserves separation on the unlit side of a street.
const nightLight = `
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

export class ActorLight {
  private night = {value:0}
  private lamps = {value:null as T.Texture | null}

  set(amount:number, atlas:T.Texture | null) {
    this.night.value = atlas ? T.MathUtils.clamp(amount,0,1) : 0
    this.lamps.value = atlas
  }

  apply(mat:T.MeshLambertMaterial, animation?:T.Texture) {
    mat.customProgramCacheKey = () => animation ? 'infected-batch' : 'infected-near'
    mat.onBeforeCompile = (s) => {
      s.uniforms.actorLamps = this.lamps
      s.uniforms.actorNight = this.night
      s.fragmentShader = 'uniform sampler2D actorLamps;uniform float actorNight;\n' +
        s.fragmentShader.replace('#include <opaque_fragment>',nightLight)
      if (!animation) {
        s.uniforms.portraits = portraits
        s.uniforms.portraitStrength = portraitStrength
        const varying = 'varying vec4 vFace; varying vec3 vFeature;\n'
        s.vertexShader = varying + 'attribute vec4 complexion; attribute vec3 feature;\n' +
          s.vertexShader.replace('#include <begin_vertex>',
            '#include <begin_vertex>\n vFace = complexion; vFeature = feature;')
        s.fragmentShader = varying + 'uniform sampler2D portraits; uniform float portraitStrength;\n' +
          s.fragmentShader.replace('#include <color_fragment>',faceColor)
        return
      }
      s.uniforms.anim = {value:animation}
      s.vertexShader = farAnimation + s.vertexShader
        .replace('#include <beginnormal_vertex>', samplePose)
        .replace('#include <begin_vertex>', 'vec3 transformed = mix(aPose.xyz,bPose.xyz,fract(phase));')
        .replace('#include <color_vertex>', '#include <color_vertex>\n vColor.rgb = mix(vColor.rgb,palette,shirt);')
    }
  }
}
