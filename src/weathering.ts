import * as T from 'three'

// One tiling mask (pipeline/surfaces/make.py) ages everything the city is
// built of: R fine mineral grain, G broad mottling, B rain streaks. It covers
// four metres; +v is up. Until it arrives, a plain mid value changes nothing.
const blank = new T.DataTexture(new Uint8Array([128, 128, 0, 0]), 1, 1)
blank.needsUpdate = true
export const weather = { value: blank as T.Texture }
export const weatherUniforms = { weatherMap: weather }

// Low, and Medium on phones, leave the finest work out of the shaders: grain,
// drips, covers, leaves and the rooms behind small panes. It has to be a
// define. A software renderer, which the host's checks use, runs both sides of
// a branch. A session still compiles one version of each material unless the
// player crosses that line in the settings.
const finished = new Set<T.Material>()
let fine = true
function mark(m: T.Material) {
  m.defines ??= {}
  if (fine) m.defines.FINE_DETAIL = ''
  else delete m.defines.FINE_DETAIL
  // No friend's lamp lights the street there (src/darkness.ts).
  if (fine) delete m.defines.NO_MATE
  else m.defines.NO_MATE = ''
}
export function finish<M extends T.Material>(m: M) {
  finished.add(m)
  mark(m)
  return m
}
// Four-way filtering costs a software renderer four reads, so Low goes without.
let sharp = false
export function loadWeather(t: T.Texture, desktop: boolean) {
  sharp = desktop
  t.anisotropy = sharp && fine ? 4 : 1
  weather.value = t
}
export function setFineDetail(on: boolean) {
  if (on === fine) return
  fine = on
  if (sharp) {
    weather.value.anisotropy = fine ? 4 : 1
    weather.value.needsUpdate = true
  }
  for (const m of finished) {
    mark(m)
    m.needsUpdate = true
  }
}

// The lawn's own map, shared by every strip of grass.
export const turf = { value: blank as T.Texture }
// Winter turf where the batch says grass: the blades from the map, watered
// green or dormant straw by patches, over the batch's own colour.
export const lawnGlsl = `
uniform sampler2D turfMap;
vec3 lawnAt(vec2 site,vec3 tone){
  vec3 blade=texture2D(turfMap,site/2.9).rgb;
  vec3 patchy=texture2D(turfMap,site.yx/17.).rgb;
  float light=dot(blade,vec3(.3,.6,.1))/.17;
  float dry=smoothstep(.0,.045,patchy.r-patchy.g*.93);
  vec3 grown=tone*light*mix(vec3(.86,.92,.8),vec3(1.12,.94,.82),dry);
  return mix(grown,blade*vec3(1.02,1.03,.8),.42);
}
`

export const weatherGlsl = `
uniform sampler2D weatherMap;
float hashAt(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
// The city's streets stand 17.5 degrees off north. x runs across Congress.
vec2 streetFrame(vec2 site){return vec2(dot(site,vec2(.95354,.30124)),dot(site,vec2(-.30124,.95354)));}
`

// Age for the painted batches, whose surfaces carry nothing but a colour.
// Projected from the world: walls collect streaks and splash, level faces
// collect dust and wear. 'aged' leaves the roughness to use further down.
// Low goes without: half of every street is painted this way.
const onlyFine = (glsl: string) => `\n#ifdef FINE_DETAIL\n${glsl}\n#endif\n`
export const ageVertex = onlyFine('vAge=(modelMatrix*vec4(position,1.)).xyz;')
export const agePars = onlyFine('varying vec3 vAge;') + weatherGlsl
export const ageGlsl = `
float masonry=0.,aged=0.;
vec3 ageFine=vec3(.5,.5,.12);
#ifdef FINE_DETAIL
float paleness=dot(diffuseColor.rgb,vec3(.3,.6,.1));
float ageToll=1.,ageWorn=0.;
masonry=smoothstep(.07,.2,paleness);
{
  vec3 faceNow=normalize(cross(dFdx(vAge),dFdy(vAge))+vec3(1e-7));
  float levelFace=smoothstep(.72,.95,abs(faceNow.y));
  vec2 run=normalize(vec2(faceNow.z,-faceNow.x)+vec2(1e-6,0.));
  vec2 ageAt=mix(vec2(dot(vAge.xz,run),vAge.y),vAge.xz,step(.5,levelFace));
  float ageStep=max(fwidth(ageAt.x),fwidth(ageAt.y));
  ageFine=texture2D(weatherMap,ageAt/1.7).rgb;
  vec3 ageWide=texture2D(weatherMap,ageAt/9.1+.31).rgb;
  aged=(ageWide.g-.5)*.9+(ageFine.g-.5)*.35;
  ageToll=1.+(ageFine.r-.5)*.24*masonry*(1.-smoothstep(.012,.06,ageStep))+aged*.26*(.35+.65*masonry);
  ageToll-=(1.-levelFace)*masonry*(.2*ageWide.b+.12*ageFine.b);
  // Lane paint wears through to what lies under it. Pale roofs do not:
  // cleanTops (src/roofTones.ts) marks them as sheet metal.
  ageWorn=levelFace*smoothstep(.3,.5,paleness)*smoothstep(.53,.7,ageFine.g*.55+ageWide.g*.3+ageFine.r*.25)*step(.5,faceNow.y*faceNow.y);
}
#endif
`
export const ageColor = onlyFine(`
diffuseColor.rgb*=ageToll*mix(vec3(1.),vec3(1.02,1.,.96),masonry);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.146,.138),ageWorn*.6);
`)
// Masonry is matt and never metallic; dark painted steel keeps its sheen.
export const ageRough = onlyFine(`
roughnessFactor=mix(roughnessFactor,.9,masonry)+.12*aged;`)
export const ageMetal = onlyFine(`
metalnessFactor*=1.-masonry;`)

// Fallen leaves on paving: one or none to a cell, thick where the mottling
// gathers them. Returns colour and cover; fades to nothing before it shimmers.
export const fallenGlsl = `
vec4 fallen(vec2 site,float metre,float gather){
  if(metre>.07)return vec4(0.);
  vec2 p=site*7.,cell=floor(p),h=vec2(hashAt(cell+3.1),hashAt(cell+17.7));
  float a=h.x*6.283;
  vec2 q=fract(p)-.5-(h-.5)*.45;
  q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;
  float blade=1.-abs(q.x)/(.17+.13*h.y);
  float edge=abs(q.y)-.13*sqrt(max(0.,blade));
  float cover=(1.-smoothstep(-.01,.012+metre*7.,edge))*step(0.,blade)*step(1.-gather,hashAt(cell+41.3));
  vec3 tone=mix(vec3(.17,.095,.04),vec3(.34,.22,.085),h.y)*(.8+.4*step(0.,q.y));
  return vec4(tone,cover*(1.-smoothstep(.02,.07,metre)));
}
`
