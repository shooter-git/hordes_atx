import * as T from 'three'
import { garageAxis, garagePoint, halfLength, halfWidth } from './garagePlan'
import { parkingPoint, parkingSites } from './parkingSites'

// What the light of the sky leaves dark: the night, the inside of a parking
// deck at any hour, and what a lamp worn on the head (src/headlamp.ts) shows
// of them. All of it is in the lighting every built-in material shares.

/** Sky light and moonlight at night, with the street lamps lit and without. */
export const nightSky = { lit: 0.44, dead: 0.25 },
  moonlight = { lit: 0.3, dead: 0.31 }

const share = (n: number) => ({ value: new Float32Array(n) as unknown as number[] })
export const darkUniforms = {
  // The headlamp's spill round your feet: its share of the beam and how far it
  // goes. Then the light of a parking deck's own lamps. Last, how high above
  // itself the headlamp seems to stand, or a beam along the road would light
  // only what stands up from it.
  lampSoft: share(4),
  // The two parking decks close by: the middle of each and the way it runs; half
  // its size, the height of its roof, and how much of this counts.
  deckAt: share(8),
  deckSize: share(8),
  // A friend's lamp (src/friendLamps.ts): where it is and how strong; which way
  // it points and how far it gets before a wall.
  mateAt: share(4),
  mateWay: share(4),
}

// How your lamp falls off, for the lighting and for what has shaders of its own:
// by the way there, and from a hot middle out to an edge nobody can point at.
// A car's has a way of its own there, for faces are seen from the seat, some two
// metres behind it (`lampCar`). It hangs below them, and close before the hood
// they would stand over the beam: so much of their height over it doesn't count
// (`lampLow`).
const falloff = `
float lampShape(float c,float edge){float x=clamp((c-edge)/(1.-edge),0.,1.);return x*x*(.76+.24*x);}
float lampNear(float far){return .44+.17*smoothstep(.4,7.,far);}
float lampCar(float far){return .4+.2*(1.-smoothstep(.5,3.,far))+.2*smoothstep(9.,24.,far);}
float lampLow(float far){return 1.-smoothstep(4.,16.,far);}
float lampFall(float far,float reach){float x=min(1.,far/reach);x*=x;x=1.-x*x;return .01107*x*x/(1.+far*far/clamp(.123*reach*reach,200.,480.));}
`
/** Your lamp as the eye has it: where it is and the cosine of its edge, its way and reach, and its light. */
export const beamUniforms = { beamAt: share(4), beamWay: share(4), beamHue: share(3), beamSoft: share(2) }
/** For smoke, dust, blood and marks, which no real light falls on: what the lamp adds at a point in view space. */
export const beamGlsl = `
uniform vec4 beamAt,beamWay;uniform vec3 beamHue;uniform vec2 beamSoft;
${falloff}
vec3 beamOn(vec3 p){
  vec3 d=p-beamAt.xyz;float far=max(.05,length(d));
  float shape=lampShape(dot(d,beamWay.xyz)/far,beamAt.w);
  float spill=beamSoft.x*(1.-shape)*(1.-smoothstep(.3*beamSoft.y,beamSoft.y,length(p)));
  return beamHue*(shape*lampNear(far)+spill)*lampFall(far,beamWay.w);
}
`

const seen = new T.Vector3()
/** How much your lamp shows of something at a place on the map, 0 to 1: all of it in the beam within some twenty metres. */
export function lampOn(at: T.Vector3, camera: T.Camera) {
  const { beamAt, beamWay, beamHue } = beamUniforms,
    [x, y, z, edge] = beamAt.value,
    [i, j, k, reach] = beamWay.value
  seen.copy(at).applyMatrix4(camera.matrixWorldInverse)
  const dx = seen.x - x, dy = seen.y - y, dz = seen.z - z, far = Math.max(0.05, Math.hypot(dx, dy, dz))
  if (!beamHue.value[0] || far >= reach) return 0
  return T.MathUtils.smoothstep((dx * i + dy * j + dz * k) / far, edge + 0.2 * (1 - edge), edge + 0.75 * (1 - edge)) * (1 - T.MathUtils.smoothstep(far, 18, 40))
}

const deckGlsl = `
float deckDark(vec3 at,vec4 spot,vec4 size){
  vec2 off=at.xz-spot.xy,within=size.xy-abs(vec2(dot(off,spot.zw),dot(off,vec2(-spot.w,spot.z))));
  float edge=min(within.x,within.y);
  return size.w*smoothstep(.35,1.4,edge)*(.5+.5*smoothstep(1.,9.,edge))*(1.-smoothstep(size.z-.3,size.z-.1,at.y));
}
`

let patched = false
/** Give every built-in material that light. Call before the first draw. */
export function patchLights() {
  if (patched) return
  patched = true
  const chunk = T.ShaderChunk as Record<string, string>
  const put = (name: string, find: string, text: string) => {
    if (!chunk[name].includes(find)) throw new Error('three.js changed ' + name)
    chunk[name] = chunk[name].replace(find, () => text)
  }
  const pars = 'lights_pars_begin',
    spot = 'float spotAttenuation = getSpotAttenuation('
  put(pars, 'uniform vec3 ambientLightColor;', 'uniform vec3 ambientLightColor;\n#define WORN_LIGHT\nuniform vec4 lampSoft,deckAt[2],deckSize[2],mateAt,mateWay;' + falloff + deckGlsl)
  // A lamp of negative decay is the headlamp, or at -2 a car's. It gives a pale face much the same
  // from one metre to eight, so that it keeps its features all the way to you,
  // and past that less and less: far off there are eyes before there is a face.
  // And it lights a little of what is beside you.
  put(pars, spot, `
    if(spotLight.decay<0.){
      // By day it is off.
      if(spotLight.color==vec3(0.)){
        light.color=vec3(0.);
        light.visible=false;
        return;
      }
      // One sum for both lamps: a software renderer runs both sides of a branch.
      float far=length(lVector),car=clamp(-spotLight.decay-1.,0.,1.);
      vec3 up=viewMatrix[1].xyz;
      // The road below keeps what it has.
      float over=-car*dot(lVector,up),lift=lampLow(far)*max(0.,over);
      vec3 way=lVector+lift*up;
      float shape=lampShape(dot(way,spotLight.direction)*inversesqrt(dot(way,way)),spotLight.coneCos),near=mix(lampNear(far),lampCar(far),car*smoothstep(-.4,.4,over));
      // Right before the hood it would come from under the chin and miss the face.
      light.direction=normalize(lVector+.7*lift*up);
      // The spill lies round your eye, wherever the lamp is: at the wheel it is
      // what the cabin gets. On what you hold it thins toward the corners of the
      // eye, but a tree or a wall beside you keeps its bark and its bricks. One
      // runs into the other, or the beam would lie on a wall like a stencil.
      float eye=max(.01,length(geometryPosition));
      float spill=lampSoft.x*(1.-shape)*(1.-smoothstep(.3*lampSoft.y,lampSoft.y,eye));
      // Your own hands and gun are nearer still, and would outshine the street.
      float close=mix(.3+.7*smoothstep(.5,1.5,far),1.,car);
      near*=close;
#ifdef HELD
      spill*=close*(.35+.65*smoothstep(.2,1.,-geometryPosition.z/eye));
#else
      spill*=mix(1.4,.35+.65*smoothstep(.2,1.,-geometryPosition.z/eye),car);
#endif
      float cone=shape*near+spill;
      light.direction=normalize(light.direction-2.*spill/max(cone,1e-4)*geometryPosition/eye);
      light.visible=cone>0.&&far<spotLight.distance;
      light.color=light.visible?spotLight.color*cone*lampFall(far,spotLight.distance):vec3(0.);
      return;
    }
    ` + spot)
  // Low has no other spot light (the gun pod's lamp is a drawn beam there), so
  // three's own sums for one are left out with a friend's lamp.
  const own = /float spotAttenuation = getSpotAttenuation\([\s\S]*?\} else \{[\s\S]*?\}/
  if (!own.test(chunk[pars])) throw new Error('three.js changed ' + pars)
  chunk[pars] = chunk[pars].replace(own, (sums) => `
#ifdef NO_MATE
    light.color=vec3(0.);
    light.visible=false;
#else
    ${sums}
#endif
`)
  const body = 'lights_fragment_begin'
  // What the lamp adds is kept apart for the ground (src/lighting.ts), whose
  // own shade must not fall on it, and what reaches a point whichever way it
  // faces, for the light a hanging face gets back (src/actorLight.ts).
  put(body, 'IncidentLight directLight;', 'IncidentLight directLight;\nvec3 torchlight=vec3(0.),wornLight=vec3(0.);')
  put(body, 'SpotLight spotLight;', 'SpotLight spotLight;\n\ttorchlight=reflectedLight.directDiffuse;')
  // The ground, and nothing that faces down, sees the lamp a little higher.
  put(body, 'getSpotLightInfo( spotLight, geometryPosition, directLight );', `getSpotLightInfo( spotLight, geometryPosition, directLight );
		if(spotLight.decay<0.){
			wornLight+=directLight.color;
			directLight.direction=normalize(directLight.direction+lampSoft.w*max(0.,dot(geometryNormal,viewMatrix[1].xyz))*viewMatrix[1].xyz);
		}`)
  // A lamp that is off, or too far away, is not worked out at all: with the
  // muzzle flashes and fires unlit that is most of them, on every pixel.
  const lamps = chunk[body].indexOf('#if ( NUM_SUN_LIGHTS > 0 )'),
    each = /^(\t+)RE_Direct\( directLight,/gm
  if (chunk[body].slice(0, lamps).match(each)?.length !== 2) throw new Error('three.js changed ' + body)
  chunk[body] = chunk[body].slice(0, lamps).replace(each, '$1if ( directLight.visible ) RE_Direct( directLight,') + chunk[body].slice(lamps)
  put(body, '#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )', `float decked=0.;
vec3 spotHere=vec3(0.);
if(deckSize[0].w+deckSize[1].w+mateAt.w>0.)spotHere=cameraPosition-vViewPosition*mat3(viewMatrix);
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
#ifndef NO_MATE
  // A friend's lamp. It is no light of three's, whose number must not change.
  if(mateAt.w>0.){
    vec3 toMate=mateAt.xyz-spotHere;
    float far=max(.05,length(toMate)),cone=lampShape(-dot(toMate,mateWay.xyz)/far,.7317)*lampNear(far);
    if(cone>0.&&far<mateWay.w){
      directLight.visible=true;
      directLight.color=vec3(1.,.84,.63)*mateAt.w*cone*lampFall(far,mateWay.w);
      wornLight+=directLight.color;
      directLight.direction=mat3(viewMatrix)*(toMate/far);
      directLight.direction=normalize(directLight.direction+lampSoft.w*max(0.,dot(geometryNormal,viewMatrix[1].xyz))*viewMatrix[1].xyz);
      RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
    }
  }
#endif
  torchlight=reflectedLight.directDiffuse-torchlight;
#endif
if(deckSize[0].w>0.)decked=deckDark(spotHere,deckAt[0],deckSize[0]);
if(deckSize[1].w>0.)decked=max(decked,deckDark(spotHere,deckAt[1],deckSize[1]));
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )`)
  put(body, 'DirectionalLight directionalLight;', 'DirectionalLight directionalLight;\n\tvec3 unsunned=reflectedLight.directDiffuse;')
  put(body, '#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )', `#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
  reflectedLight.directDiffuse=mix(reflectedLight.directDiffuse,unsunned,decked);
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )`)
  put(body, '#if defined( RE_IndirectSpecular )', '#if defined( RE_IndirectDiffuse )\n  irradiance=irradiance*(1.-.86*decked)+decked*lampSoft.z*vec3(1.,.93,.79);\n#endif\n#if defined( RE_IndirectSpecular )')
  for (const lib of Object.values(T.ShaderLib) as { uniforms?: Record<string, unknown> }[])
    if (lib.uniforms?.ambientLightColor) Object.assign(lib.uniforms, darkUniforms)
}

type Deck = { x: number; z: number; c: number; s: number; w: number; l: number; top: number }
export const decks: Deck[] = parkingSites.map((p) => {
  const [x, z] = parkingPoint(p, 0, p.length / 2)
  return { x, z, c: p.dz, s: -p.dx, w: p.width / 2, l: p.length / 2, top: p.base + p.rise * p.levels }
})
// The County's garage has a sloping roof: up to the lower side of it.
const [gx, gz] = garagePoint(0, 0)
decks.push({ x: gx, z: gz, c: garageAxis[0], s: garageAxis[1], w: halfWidth, l: halfLength, top: 39.7 })

const within = (d: Deck, x: number, z: number) => {
  const X = x - d.x,
    Z = z - d.z
  return Math.min(d.w - Math.abs(X * d.c + Z * d.s), d.l - Math.abs(Z * d.c - X * d.s))
}
const ease = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
/** Sets the two parking decks nearest the eye, and returns how deep in one the eye is, 0 to 1. */
export function shadeDecks(x: number, y: number, z: number) {
  // The nearest three: the decks, and how far inside each the eye is.
  const near: (Deck | undefined)[] = [],
    edge = [-Infinity, -Infinity, -Infinity]
  for (const d of decks) {
    const e = within(d, x, z),
      n = edge.findIndex((a) => e > a)
    if (n < 0) continue
    edge.splice(n, 0, e)
    near.splice(n, 0, d)
    edge.length = 3
  }
  const { deckAt, deckSize } = darkUniforms
  for (let i = 0; i < 2; i++) {
    const d = near[i],
      e = edge[i]
    // Each comes and goes slowly, also where a third takes its place.
    deckSize.value[4 * i + 3] = d ? ease(-110, -60, e) * Math.max(ease(0, 14, e - edge[2]), ease(-6, 0, e)) : 0
    if (!d) continue
    ;[d.x, d.z, d.c, d.s].forEach((v, k) => (deckAt.value[4 * i + k] = v))
    ;[d.w, d.l, d.top].forEach((v, k) => (deckSize.value[4 * i + k] = v))
  }
  return near[0] && y < near[0].top - 0.2 ? ease(0, 6, edge[0]) : 0
}
