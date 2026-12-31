import * as T from 'three'
import type { Building } from './world'

// Reuse the facade skyline bake. Each street cell points to one nearby
// building's row in the atlas. Zero indicates open ground with no probe.
const width = 192
const step = 32
const origin = (-width * step) / 2
const rowMap = { value: null as T.DataTexture | null }
const probes = { value: null as T.Texture | null }
export const vehicleNight = { value: 0 }

export function streetRows(buildings: Building[]) {
  const rows = new Float32Array(width * width)
  const nearest = new Float32Array(rows.length).fill(120 ** 2)
  // Mark a neighbourhood around each outline sample rather than doing a
  // full city search from every grid point. Source order breaks ties.
  for (const [i, building] of buildings.entries()) {
    for (const [x, z] of building.p) {
      const X = (x - origin) / step - 0.5
      const Z = (z - origin) / step - 0.5
      for (let j = Math.max(0, Math.ceil(Z - 4)); j <= Math.min(width - 1, Z + 4); j++) {
        for (let k = Math.max(0, Math.ceil(X - 4)); k <= Math.min(width - 1, X + 4); k++) {
          const d = ((X - k) ** 2 + (Z - j) ** 2) * step * step
          const cell = k + j * width
          if (d >= nearest[cell]) continue
          nearest[cell] = d
          rows[cell] = (i + 0.5) / buildings.length
        }
      }
    }
  }
  return rows
}

export function loadRoadReflections(buildings: Building[], skyline: T.Texture) {
  const map = new T.DataTexture(streetRows(buildings), width, width, T.RedFormat, T.FloatType)
  map.needsUpdate = true
  rowMap.value?.dispose()
  rowMap.value = map
  probes.value = skyline
}

// The same reflection for the modelled vehicles (src/fleetShade.ts).
export const streetUniforms = { roadRows: rowMap, roadAtlas: probes, roadNight: vehicleNight }
export const streetReflection = `
uniform sampler2D roadRows; uniform sampler2D roadAtlas; uniform float roadNight;
// What a ray leaving the vehicle meets: the road, the nearest block's roofline
// and windows, or the sky. blur (0-1) widens every edge for rougher surfaces.
vec3 street(vec3 ray,vec3 wp,float blur){
  vec2 coord=(wp.xz-vec2(${origin.toFixed(1)}))/${(width * step).toFixed(1)};
  float row=texture2D(roadRows,coord).r;
  float angle=atan(ray.x,ray.z);
  vec3 probe=texture2D(roadAtlas,vec2(angle*.15915494+.5,row)).rgb;
  float meters=2400.*probe.g*probe.g;
  float roof=400.*probe.r*probe.r-32.;
  float level=wp.y+meters*ray.y/max(.015,length(ray.xz));
  float soft=.9+meters*(.028+blur*.9);
  float openSky=mix(1.,smoothstep(roof-soft,roof+soft,level),step(.00001,row)*step(.1,meters));
  // Without a neighbour the horizon still carries trees and far buildings.
  openSky*=smoothstep(.035-blur*.3,.085+blur*.35,ray.y);
  vec3 sky=mix(vec3(.80,.90,.97),vec3(.20,.41,.68),smoothstep(.05,.88,ray.y));
  sky+=vec3(.42,.38,.30)*exp(-ray.y*ray.y*60.);
  vec3 stone=mix(vec3(.075,.092,.100),vec3(.33,.30,.26),probe.b*step(.00001,row)+.22*step(row,.00001));
  float band=1.-smoothstep(.23,.41,abs(fract(level*.272)-.5));
  float clear=(1.-smoothstep(40.,180.,meters))*step(.1,meters)*(1.-min(1.,blur*2.));
  stone*=1.-band*.47*clear;
  vec3 seen=mix(stone,sky,openSky);
  vec3 road=mix(vec3(.050,.053,.056),vec3(.115,.112,.105),smoothstep(-.7,-.05,ray.y));
  seen=mix(seen,road,smoothstep(.015-blur*.2,.06+blur*.4,-ray.y));
  seen*=1.-.90*roadNight;
  float windows=roadNight;
  #ifdef HEAT
  // Painted light, which goggles would turn up (src/nightView.ts).
  if(heatOn.x<0.)windows*=.1;
  #endif
  seen+=vec3(.53,.32,.12)*windows*band*clear*(1.-openSky)*smoothstep(.64,.94,fract(angle*4.41));
  return seen;
}
`

const varying = 'varying vec4 roadPane; varying vec3 cabinEye; varying float sideWindow;\n'
export function roadGlass(m: T.MeshStandardMaterial) {
  m.customProgramCacheKey = () => 'road-glazing-v2'
  m.onBeforeCompile = (s) => {
    s.uniforms.roadRows = rowMap
    s.uniforms.roadAtlas = probes
    s.uniforms.roadNight = vehicleNight
    s.vertexShader =
      varying +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      roadPane=vec4(position,uv.x);
      sideWindow=step(.8,abs(normal.x));
      cabinEye=(cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix)-position;
      `
      )
    s.fragmentShader =
      varying +
      'uniform sampler2D roadRows; uniform sampler2D roadAtlas; uniform float roadNight;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      if(abs(roadPane.w+28.) < .5){
        // A broad horizon reflection rolls over the curved shoulder and bonnet.
        vec3 eye=normalize(vViewPosition);
        float horizon=inverseTransformDirection(reflect(-eye,normal),viewMatrix).y;
        float grazing=1.-clamp(dot(eye,normal),0.,1.);
        vec3 clearcoat=mix(vec3(.029,.027,.024),vec3(.13,.19,.25),smoothstep(.015,.18,horizon));
        clearcoat+=vec3(.14,.16,.17)*(1.-smoothstep(.0,.13,abs(horizon-.24)));
        outgoingLight+=clearcoat*(.065+.315*grazing*grazing)*(1.-.88*roadNight);
      }else if(roadPane.w < -30.){
        vec3 eye=normalize(vViewPosition);
        vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
        vec3 wp=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
        vec2 coord=(wp.xz-vec2(${origin.toFixed(1)}))/${(width * step).toFixed(1)};
        float row=texture2D(roadRows,coord).r;
        float angle=atan(ray.x,ray.z);
        vec3 probe=texture2D(roadAtlas,vec2(angle*.15915494+.5,row)).rgb;
        float meters=2400.*probe.g*probe.g;
        float roof=400.*probe.r*probe.r-32.;
        float level=wp.y+meters*ray.y/max(.015,length(ray.xz));
        float blur=.9+meters*.028;
        float openSky=mix(1.,smoothstep(roof-blur,roof+blur,level),step(.00001,row)*step(.1,meters));
        vec3 sky=mix(vec3(.64,.80,.91),vec3(.15,.37,.63),smoothstep(.05,.88,ray.y));
        vec3 stone=mix(vec3(.065,.089,.105),vec3(.33,.30,.26),probe.b);
        float band=1.-smoothstep(.23,.41,abs(fract(level*.272)-.5));
        float clear=1.-smoothstep(40.,180.,meters);
        stone*=1.-band*.47*clear;
        vec3 bounced=mix(stone,sky,openSky);
        bounced=mix(bounced,vec3(.042,.052,.06),smoothstep(.09,.43,-ray.y));
        bounced*=1.-.87*roadNight;
        bounced+=vec3(.53,.32,.12)*roadNight*band*clear*(1.-openSky)*smoothstep(.64,.94,fract(angle*4.41));
        float edge=pow(1.-clamp(dot(eye,normal),0.,1.),3.);
        // Opaque bent glass with a second, recessed layer. Project the far
        // light and seats at different depths so they shift with the eye.
        vec3 local=normalize(cabinEye);
        vec3 p=roadPane.xyz;
        bool high=roadPane.w < -32.5;
        float belt=high?1.43:(roadPane.w < -31.5?1.12:.91);
        float u=(sideWindow>.5?p.z:p.x);
        float tangent=sideWindow>.5?local.z:local.x;
        vec2 rear=vec2(u,p.y)-vec2(tangent,local.y)*1.16;
        float backLight=smoothstep(.025,.12,rear.y-belt)*(1.-smoothstep(high?1.04:.34,high?1.25:.53,rear.y-belt));
        float pillar=smoothstep(.035,.092,abs(fract(rear.x*.83+.31)-.5));
        vec2 seat=vec2(u,p.y-belt)-vec2(tangent,local.y)*.52;
        float head=length(vec2(abs(fract(seat.x*.96+.18)-.5)*5.3,(seat.y-(high?.39:.12))*7.7));
        float silhouette=smoothstep(.79,1.01,head)*smoothstep(-.09,.03,seat.y);
        vec3 cabin=mix(vec3(.013,.023,.028),vec3(.082,.124,.133),backLight*pillar*silhouette);
        cabin*=1.-.67*roadNight;
        float height=p.y-belt;
        float trim=roadPane.w < -31.5?1.:smoothstep(.012,.058,height)*(1.-smoothstep(.45,.528,height));
        float tint=mix(.15,.09,smoothstep(.16,.91,p.z)*sideWindow);
        if(roadPane.w < -31.5) outgoingLight=outgoingLight*.18+cabin+bounced*(.24+.48*edge);
        else outgoingLight=outgoingLight*.12+cabin*trim+bounced*(tint+.48*edge)*(.48+.52*trim);
      }
      #include <opaque_fragment>
      `
      )
  }
}
