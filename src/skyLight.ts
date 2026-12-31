import * as T from 'three'
import { heatGlsl, heatUniforms } from './heatShade'
import { bang, gridCut, gridPower, gridShare } from './gridPower'
import { moods, type Air } from './skyMood'
import { finish } from './weathering'

// Austin's sky, sun and haze in one place. The sky dome, the haze on every
// material and the reflections in the glass all read the same few colours,
// so a street fades into the sky it stands under.
//
// Winter at 30°N: a deep dry blue overhead, a pale band at the horizon that
// turns warm toward the sun, short copper sunsets and a blue dusk.

type RGB = [number, number, number]
type Key = { sun: number; zenith: RGB; edge: RGB; glow: RGB; beam: RGB; fill: RGB; bounce: RGB }
// Sine of the sun's height, then linear colours: overhead, the horizon away
// from the sun, what the haze adds toward it, the beam, skylight on upward
// faces, and light thrown back up off pale paving and limestone.
const keys: Key[] = [
  { sun: -0.32, zenith: [0.006, 0.01, 0.026], edge: [0.028, 0.034, 0.052], glow: [0, 0, 0], beam: [0.6, 0.76, 1], fill: [0.62, 0.76, 1], bounce: [0.17, 0.16, 0.15] },
  { sun: -0.17, zenith: [0.013, 0.024, 0.066], edge: [0.055, 0.066, 0.11], glow: [0.12, 0.05, 0.02], beam: [0.6, 0.76, 1], fill: [0.62, 0.76, 1], bounce: [0.17, 0.16, 0.15] },
  { sun: -0.05, zenith: [0.045, 0.085, 0.165], edge: [0.25, 0.21, 0.22], glow: [0.95, 0.4, 0.11], beam: [1, 0.56, 0.3], fill: [0.78, 0.84, 1], bounce: [0.22, 0.19, 0.17] },
  { sun: 0.03, zenith: [0.082, 0.15, 0.28], edge: [0.47, 0.35, 0.29], glow: [1.2, 0.54, 0.16], beam: [1, 0.52, 0.24], fill: [0.8, 0.86, 1], bounce: [0.3, 0.24, 0.19] },
  // An hour before dark, when a run begins: the low gold already, not an afternoon.
  { sun: 0.1, zenith: [0.092, 0.175, 0.35], edge: [0.58, 0.43, 0.32], glow: [1.2, 0.62, 0.21], beam: [1, 0.6, 0.31], fill: [0.83, 0.86, 1], bounce: [0.35, 0.27, 0.2] },
  { sun: 0.2, zenith: [0.1, 0.215, 0.46], edge: [0.55, 0.6, 0.65], glow: [0.75, 0.47, 0.2], beam: [1, 0.76, 0.5], fill: [0.84, 0.91, 1], bounce: [0.37, 0.31, 0.24] },
  { sun: 0.4, zenith: [0.085, 0.215, 0.5], edge: [0.58, 0.7, 0.8], glow: [0.46, 0.38, 0.25], beam: [1, 0.87, 0.69], fill: [0.83, 0.91, 1], bounce: [0.4, 0.345, 0.275] },
  { sun: 0.62, zenith: [0.075, 0.2, 0.49], edge: [0.58, 0.71, 0.82], glow: [0.36, 0.32, 0.24], beam: [1, 0.92, 0.79], fill: [0.83, 0.91, 1], bounce: [0.42, 0.365, 0.3] },
]

export const skyNow = {
  zenith: new T.Color(),
  edge: new T.Color(),
  glow: new T.Color(),
  beam: new T.Color(),
  fill: new T.Color(),
  bounce: new T.Color(),
}
// Typed arrays, not Vector3 or Color: three copies those into each material
// when it makes the shader, but shares anything it doesn't recognise. One
// write here then reaches every shader in the scene.
const share = (n: number) => ({ value: new Float32Array(n) as unknown as number[] })
export const skyUniforms = {
  hazeSun: share(3),
  hazeGlow: share(3),
  hazeEdge: share(3),
  hazeZenith: share(3),
  // Fog on the ground: density per metre, one over the height it thins by e in,
  // the level it lies on. Last, the colour taken out of the picture.
  hazeLow: share(4),
  // A closed deck of cloud, the strength of the sun's disc, how light the clouds
  // are, and how far the sky has left its clear colours.
  skyDeck: share(4),
  // The failing grid (src/gridPower.ts).
  gridCut,
  // The haze as eyes used to the dark see it, in the screen's colours; w 1 while it counts.
  hazeSeen: share(4),
  // What else such eyes do to a picture (`rods`), 0 while they are not.
  darkEyes: share(2),
}
/** What the weather adds to the haze, per metre, for water: it has a haze of its own. */
export const weatherHaze = { value: 0 }
/** Ground fog at a height, per metre, for what doesn't use three's fog. */
export const fogAt = (y: number) => {
  const [low, thin, level] = skyUniforms.hazeLow.value
  return low * Math.exp(-Math.max(0, y - level) * thin)
}

/** The way to the sun: local solar hour angle, latitude and approximate declination for Dec 13. */
export function sunlight(hour: number) {
  const rad = Math.PI / 180,
    lat = 30.27 * rad,
    d = -23.18 * rad,
    a = (hour - 12.42) * 15 * rad
  const u = Math.cos(d) * Math.cos(a)
  return new T.Vector3(
    -Math.cos(d) * Math.sin(a),
    Math.sin(lat) * Math.sin(d) + Math.cos(lat) * u,
    Math.sin(lat) * u - Math.cos(lat) * Math.sin(d)
  )
}
/** How far the windows, the signs and the Capitol are lit, by the height of the sun: 0 by day to 1. They come on well before it is dark. */
export const lamplight = (height: number) => 1 - T.MathUtils.smoothstep(height, -0.1, 0.24)

const bright = (c: T.Color) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b
const noon = bright(new T.Color(...keys[keys.length - 1].edge))
const over = new T.Color()
export function setSky(dir: T.Vector3, air: Air = moods.clear, level = 0) {
  let i = 1
  while (i < keys.length - 1 && keys[i].sun < dir.y) i++
  const a = keys[i - 1],
    b = keys[i],
    t = T.MathUtils.clamp((dir.y - a.sun) / (b.sun - a.sun), 0, 1)
  for (const k of ['zenith', 'edge', 'glow', 'beam', 'fill', 'bounce'] as const)
    skyNow[k].setRGB(...(a[k].map((v, j) => v + (b[k][j] - v) * t) as RGB))
  // Another kind of day: its colours are given for noon, and follow the light of
  // the hour. Some of a low sun's own colour comes through whatever is above.
  const light = bright(skyNow.edge) / noon,
    cover = air.cover * (1 - 0.3 * T.MathUtils.clamp(1 - Math.abs(dir.y - 0.02) * 5, 0, 1))
  if (cover > 0) {
    for (const k of ['zenith', 'edge', 'glow'] as const) skyNow[k].lerp(over.setRGB(...air[k]).multiplyScalar(light), cover)
    skyNow.fill.lerp(over.setRGB(...air.tint), cover)
    // Light comes back off the ground in the colour that fell on it.
    skyNow.bounce.lerp(over.setRGB(...air.tint).multiplyScalar(bright(skyNow.bounce) * 0.8), 0.7 * cover)
  }
  skyNow.beam.multiply(over.setRGB(...air.sun))
  skyUniforms.hazeLow.value[0] = air.low
  skyUniforms.hazeLow.value[1] = 1 / air.deep
  skyUniforms.hazeLow.value[2] = level
  skyUniforms.hazeLow.value[3] = air.drain
  skyUniforms.skyDeck.value[0] = air.deck
  skyUniforms.skyDeck.value[1] = air.disc
  skyUniforms.skyDeck.value[2] = T.MathUtils.lerp(1, 0.86, air.cover)
  skyUniforms.skyDeck.value[3] = air.cover * air.cover
  dir.toArray(skyUniforms.hazeSun.value)
  if (dir.y < -0.12) {
    // Street lamps and windows stain the air over a town that has power.
    skyNow.edge.add(over.setRGB(0.013, 0.007, 0.001).multiplyScalar(gridPower.value * (1 - 0.6 * air.cover)))
    // A transformer going lights its side of the sky for an instant.
    if (bang.value > 0) {
      skyNow.glow.setRGB(0.03, 0.3, 0.27).multiplyScalar(bang.value)
      skyUniforms.hazeSun.value[0] = bang.x * 0.98
      skyUniforms.hazeSun.value[1] = -0.2
      skyUniforms.hazeSun.value[2] = bang.z * 0.98
    }
  }
  skyNow.glow.toArray(skyUniforms.hazeGlow.value)
  skyNow.edge.toArray(skyUniforms.hazeEdge.value)
  skyNow.zenith.toArray(skyUniforms.hazeZenith.value)
}

// How far the haze brightens toward the sun: a broad warm veil with a tighter
// core. Shared by the dome and by the haze in front of the buildings.
export const rods = `
#ifndef NIGHT_EYES
#define NIGHT_EYES
// Eyes used to the dark: how far colours are gone, and how many times the light is turned up.
uniform vec2 darkEyes;
float nightDim(vec3 c){return 1.-smoothstep(.55,.95,max(c.r,max(c.g,c.b)));}
// They hardly see colours, but for what is bright.
vec3 nightEyes(vec3 c){
  return mix(c,dot(c,vec3(.17,.62,.21))*vec3(.84,.98,1.2),darkEyes.x*nightDim(c));
}
// Nor do they make out much far off: there a street stays as dark as it is by
// the lamp, under a sky that does not.
vec3 nightFar(vec3 c,float d){
  return c/mix(1.,darkEyes.y,smoothstep(14.,42.,d)*nightDim(c));
}
#endif
`
export const veil = `
#ifndef HAZE_VEIL
#define HAZE_VEIL
uniform vec3 hazeSun,hazeGlow;
float hazeVeil(vec3 ray){
  float mu=max(0.,dot(ray,hazeSun));
  float wide=mu*mu;wide*=wide;
  return .42*wide+.58*wide*wide*wide;
}
#endif
`
export const skyGlsl = `
${veil}
uniform vec3 hazeEdge,hazeZenith;uniform vec4 skyDeck;
// The clear sky along a ray, without clouds or the disc.
#ifdef FINE_DETAIL
vec3 clearSky(vec3 ray){
  float up=max(0.,ray.y);
  float low=exp(-up*4.6);
  vec3 c=mix(hazeZenith,hazeEdge,low*.86+.14*(1.-up));
  return c+hazeGlow*hazeVeil(ray)*(.16+.84*exp(-up*2.7));
}
#else
vec3 clearSky(vec3 ray){
  float up=clamp(ray.y,0.,1.);
  return mix(hazeEdge,hazeZenith,.9*up*(2.-up));
}
#endif
`

// Haze by true distance, thinner with height, tinted toward the sun. Most of
// it is worked out at the vertices: a street is painted several times over,
// so every operation in here is paid for on every layer. The ray is scaled by
// the mean density along it, for air that thins by e in 420 m: (1-exp(-x))/x,
// as the first terms of its reciprocal. The camera's own height is already in
// fogDensity (hazeAt).
const vertexPars = `
#ifdef USE_FOG
  varying vec4 vHaze;varying vec2 vGridAt;
  uniform vec4 hazeLow;
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #endif
  ${veil}
#endif`
// View space back to world axes: v * M is transpose(M) * v.
const vertexBody = `
#ifdef USE_FOG
  vec3 hazeRay=mvPosition.xyz*mat3(viewMatrix);
  vGridAt=cameraPosition.xz+hazeRay.xz;
  vHaze.w=hazeVeil(hazeRay*inversesqrt(max(1e-6,dot(hazeRay,hazeRay))));
  #ifdef FOG_EXP2
    float hazeRise=clamp(hazeRay.y/420.,-1.2,3.);
    float hazeThick=fogDensity/(1.+hazeRise*(.5+hazeRise*.083333));
    if(hazeLow.x>0.){
      // Fog on the ground, by its mean density between the eye and the point.
      float eyeUp=max(0.,cameraPosition.y-hazeLow.z)*hazeLow.y,atUp=max(0.,cameraPosition.y+hazeRay.y-hazeLow.z)*hazeLow.y;
      float climb=atUp-eyeUp;
      hazeThick+=hazeLow.x*(abs(climb)<.02?exp(-eyeUp):(exp(-eyeUp)-exp(-atUp))/climb);
    }
    hazeRay*=hazeThick;
  #endif
  vHaze.xyz=hazeRay;
#endif`
const pars = `
#ifdef USE_FOG
  uniform vec3 fogColor;
  uniform vec4 hazeLow,hazeSeen;
  varying vec4 vHaze;varying vec2 vGridAt;
  // Every lamp, sign and lit window reads the power of its own block. Only
  // shaders that name gridPower pay for it, and only while it is failing.
  ${gridShare}
  #define gridPower (gridPower*gridShare(vGridAt))
  #define redLight (redLight*gridShare(vGridAt))
  #ifndef FOG_EXP2
    uniform float fogNear;
    uniform float fogFar;
  #endif
  ${veil}
  ${rods}
#endif`
const body = `
#ifdef USE_FOG
  float hazeSquare=dot(vHaze.xyz,vHaze.xyz);
  #ifdef FOG_EXP2
    float fogFactor=1.-exp(-hazeSquare);
  #else
    float fogFactor=smoothstep(fogNear,fogFar,sqrt(hazeSquare));
  #endif
  // A grey day takes the colour out of everything but blood.
  vec3 hazeTone=gl_FragColor.rgb;
  hazeTone=mix(hazeTone,vec3(dot(hazeTone,vec3(.2126,.7152,.0722))),hazeLow.w*(1.-smoothstep(2.4,4.2,hazeTone.r/(max(hazeTone.g,hazeTone.b)+.004))));
  vec3 hazeFar=fogColor;
  #ifdef TONE_MAPPING
  if(hazeSeen.w>0.)hazeFar=hazeSeen.rgb;
  #endif
  if(darkEyes.x>0.)hazeTone=nightFar(hazeTone,distance(vGridAt,cameraPosition.xz));
  gl_FragColor.rgb=mix(hazeTone,hazeFar+hazeGlow*vHaze.w,fogFactor);
  if(darkEyes.x>0.)gl_FragColor.rgb=nightEyes(gl_FragColor.rgb);
#endif`

/** Density of the air at the camera, which thins by e in 420 m. */
export const hazeAt = (density: number, y: number) =>
  density * Math.exp(-T.MathUtils.clamp(y - 30, 0, 900) / 420)

let patched = false
/** Give every built-in material the haze above. Call before the first draw. */
export function patchHaze() {
  if (patched) return
  patched = true
  const chunk = T.ShaderChunk as Record<string, string>
  chunk.fog_pars_vertex = vertexPars
  chunk.fog_vertex = vertexBody
  chunk.fog_pars_fragment = pars
  chunk.fog_fragment = body
  for (const lib of Object.values(T.ShaderLib) as { uniforms?: Record<string, unknown> }[])
    if (lib.uniforms?.fogColor) Object.assign(lib.uniforms, { hazeSun: skyUniforms.hazeSun, hazeGlow: skyUniforms.hazeGlow, hazeLow: skyUniforms.hazeLow, hazeSeen: skyUniforms.hazeSeen, darkEyes: skyUniforms.darkEyes, gridCut })
}

// The dome: that sky, high streaks and low fair-weather cloud, the disc,
// and stars once it is dark. Replaces the fragment half of three's Sky.
export function dome(material: T.ShaderMaterial) {
  Object.assign(material.uniforms, skyUniforms, heatUniforms)
  material.vertexShader = `
varying vec3 vRay;
void main(){
  vRay=(modelMatrix*vec4(position,0.)).xyz;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  gl_Position.z=gl_Position.w;
}`
  // Phones on the lower settings get softer clouds, under the same sky.
  finish(material)
  material.fragmentShader = `
#ifdef FINE_DETAIL
#define OCTAVES 5
#else
#define OCTAVES 3
#define FINE_DETAIL
#endif
varying vec3 vRay;
uniform float time,cloudCoverage;uniform vec4 hazeLow,hazeSeen;
${rods}
${skyGlsl}
${heatGlsl}
float hash12(vec2 p){
  vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float value(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash12(i),hash12(i+vec2(1.,0.)),f.x),mix(hash12(i+vec2(0.,1.)),hash12(i+1.),f.x),f.y);
}
float fbm(vec2 p){
  float s=0.,a=.5;
  for(int i=0;i<OCTAVES;i++){s+=a*value(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}
  return s*.96875/(1.-2.*a);
}
void main(){
  vec3 ray=normalize(vRay);
  if(heatOn.x>0.){
    // Nothing is colder than a clear sky overhead. The air low down has a
    // little of the day in it, and so has the underside of a cloud.
    float up=max(0.,ray.y),lid=cloudCoverage>0.?smoothstep(.45,.8,fbm(ray.xz/(up+.14)*1.3+time*.002)):0.;
    float h=.15*exp(-up*9.)+.035*exp(-up*2.2)+(.05*cloudCoverage*lid+.09*skyDeck.x*(.6+.8*lid))*smoothstep(0.,.12,up);
    gl_FragColor=heatOut(h);
    return;
  }
  vec3 c=clearSky(ray);
  float day=smoothstep(-.16,.06,hazeSun.y);
  float mu=max(0.,dot(ray,hazeSun));
  if(ray.y>.005&&cloudCoverage>0.&&skyDeck.x<1.){
    vec2 plane=ray.xz/(ray.y+.09);
    float drift=time*.0006;
    // Cirrus drawn out along the winds aloft, then puffs well apart.
    vec2 w=vec2(dot(plane,vec2(.86,.51)),dot(plane,vec2(-.51,.86)));
    float streak=fbm(vec2(w.x*.75+drift,w.y*2.6)+2.*value(w*.7));
    float high=smoothstep(.52,.86,streak)*.62;
    float puffs=fbm(plane*1.55+vec2(drift*2.,4.7));
    float field=value(plane*.52+11.);
    float edge=1.02-cloudCoverage*(.62+.5*field);
    float low=smoothstep(edge,edge+.17,puffs);
    float thick=smoothstep(edge+.04,edge+.34,puffs);
    // Toward the sun the rims light up; away from it the tops are white.
    float rim=pow(mu,14.);
    vec3 sunlit=mix(vec3(.05,.06,.085),mix(vec3(.98,.62,.42),vec3(1.02,1.,.97),smoothstep(.09,.34,hazeSun.y)),day)*skyDeck.z;
    // Under smoke the clouds take its colour.
    sunlit=mix(sunlit,hazeEdge*1.45,skyDeck.w);
    // The more of them there are, the deeper and darker they get below.
    float heavy=smoothstep(.42,.62,cloudCoverage);
    vec3 under=mix(hazeEdge*.92,hazeZenith+hazeEdge*.35,.35+.4*heavy)*(1.-.3*heavy);
    vec3 cloud=mix(sunlit,under,thick*(.62+.3*heavy))+hazeGlow*rim*(1.-.7*thick);
    float fade=smoothstep(.01,.16,ray.y);
    c=mix(c,mix(c,sunlit,.75)+hazeGlow*rim*.4,high*fade*(.35+.65*day));
    c=mix(c,cloud,low*fade*.93);
    mu*=1.-.9*low*fade;
  }
  if(skyDeck.x>0.&&ray.y>-.02){
    // A closed deck: long folds of it, lighter toward the horizon.
    vec3 lid=mix(hazeEdge,hazeZenith,.5);
    if(cloudCoverage>0.){
      vec2 under=ray.xz/(max(0.,ray.y)+.19);
      float drift=time*.004;
      float fold=fbm(under*vec2(.62,.86)+vec2(drift,-drift*.6));
      float tuft=fbm(under*1.9+1.7*fold+vec2(drift*1.7,3.1));
      lid=mix(hazeEdge*1.04,hazeZenith,smoothstep(.27,.72,.62*fold+.4*tuft));
    }
    lid=mix(hazeEdge,lid,smoothstep(.0,.3,ray.y))+hazeGlow*hazeVeil(ray);
    c=mix(c,lid,skyDeck.x);
  }
  // Half a degree of disc, softened by the glare around it.
  c+=skyDeck.y*vec3(1.,.86,.66)*(9.*smoothstep(.99993,.99997,mu)+.55*pow(mu,900.))*smoothstep(-.03,.02,hazeSun.y);
  if(day<.7&&skyDeck.x<.9&&ray.y>0.){
    vec3 q=ray*190.,id=floor(q);
    float n=hash12(id.xy+id.z*57.3);
    vec3 at=fract(q)-.5;
    float star=step(.9925,n)*smoothstep(.34,.0,length(at))*(.25+30.*fract(n*913.)*fract(n*913.)*.05);
    c+=vec3(.8,.88,1.)*star*(1.-day)*(1.-skyDeck.x)*smoothstep(.02,.3,ray.y);
  }
  if(hazeLow.x>0.){
    float up=max(.004,ray.y),through=hazeLow.x*exp(-max(0.,cameraPosition.y-hazeLow.z)*hazeLow.y)/(hazeLow.y*up);
    c=mix(c,hazeEdge+hazeGlow*hazeVeil(ray),1.-exp(-through*through));
  }
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  if(darkEyes.x>0.)gl_FragColor.rgb=nightEyes(gl_FragColor.rgb);
}`
  material.needsUpdate = true
}
