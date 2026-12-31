import { dropAfterUpload } from './device'
import * as T from 'three'
import table from './data/finish.json'
import { streetReflection, streetUniforms } from './vehicleGlass'
import { lettering } from './fleetSheet'
import { random } from './mesh'

// One shader draws every surface of a vehicle. Each vertex names its finish in
// src/data/finish.json, how much sky it sees and how near it is to a panel
// gap; paint, damage and lamps are uniforms of the one vehicle. Dirt, dust,
// scratches, blood and cracks come from a small tile made here, so wear costs
// no download and no two vehicles match.
const kinds = [
  'plain', 'paint', 'glass', 'metal', 'gloss', 'grain', 'cloth', 'tyre', 'checker',
  'head', 'tail', 'amber', 'beacon', 'decal', 'screen', 'letter',
]
const tone = new T.Color()
const finishA = table.map(([, hex, rough]) => {
  tone.setHex(parseInt(hex as string, 16))
  return new T.Vector4(tone.r, tone.g, tone.b, rough as number)
})
const finishB = table.map(([, , , metal, kind]) => new T.Vector4(metal as number, kinds.indexOf(kind as string), 0, 0))
export const finish = (name: string) => table.findIndex((row) => row[0] === name)

const size = 256
let grit: T.DataTexture | undefined
// Red: soft cloudy dirt. Green: scratches. Blue: spatter. Alpha: cracks.
export function gritTile() {
  if (grit) return grit
  const rnd = random(90210)
  const data = new Uint8Array(size * size * 4)
  // Six layers of soft noise, each a lattice blended between its points.
  const octave = (n: number) => {
    const g = Float32Array.from({ length: n * n }, rnd)
    const layer = new Float64Array(size * size)
    for (let y = 0; y < size; y++) {
      const v = (y / size) * n, j = Math.floor(v)
      const t = (v - j) ** 2 * (3 - 2 * (v - j))
      const near = (j % n) * n, far = ((j + 1) % n) * n
      for (let x = 0; x < size; x++) {
        const u = (x / size) * n, i = Math.floor(u)
        const s = (u - i) ** 2 * (3 - 2 * (u - i))
        const a = i % n, b = (i + 1) % n
        layer[x + y * size] = (g[a + near] * (1 - s) + g[b + near] * s) * (1 - t) + (g[a + far] * (1 - s) + g[b + far] * s) * t
      }
    }
    return layer
  }
  const layers = [4, 8, 16, 32, 64, 128].map(octave)
  const seeds = Float64Array.from({ length: 68 }, () => rnd() * size)
  const drops = Array.from({ length: 150 }, () => [rnd() * size, rnd() * size, 0.8 + 9 * rnd() ** 5, 0.6 + rnd()])
  const wrap = (d: number) => d - size * Math.round(d / size)
  // How wet each drop leaves the few pixels it reaches.
  const wet = new Float64Array(size * size)
  for (const [u, v, r, k] of drops) {
    const wide = Math.ceil((1.35 * r) / k) + 1, tall = Math.ceil(1.35 * r) + 1
    for (let y = Math.floor(v) - tall; y <= v + tall; y++)
      for (let x = Math.floor(u) - wide; x <= u + wide; x++) {
        const a = x & (size - 1), b = y & (size - 1)
        const i = a + b * size
        wet[i] = Math.max(wet[i], 1.35 - Math.hypot(wrap(a - u) * k, wrap(b - v)) / r)
      }
  }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const p = x + y * size, i = p * 4
      let cloud = 0
      for (let k = 0; k < 6; k++) cloud += layers[k][p] * 0.5 ** (k + 1) * (k > 3 ? 1.6 : 1)
      data[i] = Math.min(255, 255 * cloud)
      // Cracks run where the two nearest seeds are equally far.
      let a = 1e9, b = 1e9
      for (let k = 0; k < 68; k += 2) {
        const dx = wrap(x - seeds[k]), dy = wrap(y - seeds[k + 1])
        const d = dx * dx + dy * dy
        if (d < a) {
          b = a
          a = d
        } else if (d < b) b = d
      }
      data[i + 3] = 255 * Math.max(0, 1 - (Math.sqrt(b) - Math.sqrt(a)) / 2.6)
      data[i + 2] = 255 * Math.min(1, Math.max(0, wet[p] + 0.5 * (layers[4][p] - 0.5)))
    }
  for (let k = 0; k < 70; k++) {
    // Mostly along the panel, as branches and walls leave them.
    let x = rnd() * size, y = rnd() * size
    const a = (rnd() - 0.5) * 0.7, n = 12 + rnd() * 90, deep = 60 + rnd() * 195
    for (let j = 0; j < n; j++) {
      const i = ((x & (size - 1)) + (y & (size - 1)) * size) * 4 + 1
      data[i] = Math.max(data[i], deep * Math.sin((Math.PI * j) / n))
      x += Math.cos(a) + size
      y += Math.sin(a) + size
    }
  }
  grit = new T.DataTexture(data, size, size, T.RGBAFormat)
  grit.wrapS = grit.wrapT = T.RepeatWrapping
  grit.magFilter = T.LinearFilter
  grit.minFilter = T.LinearMipmapLinearFilter
  grit.generateMipmaps = true
  grit.anisotropy = 4
  grit.needsUpdate = true
  return dropAfterUpload(grit)
}

/** What makes one vehicle its own: shared by its body, glass and wheels. */
export type Wear = {
  coat: { value: T.Color[] }
  // A number of its own, damage 0-1, burnt out 0-1, dirt 0-1.
  wear: { value: T.Vector4 }
  // Head lamps, tail lamps, light-bar phase (0 off), amber.
  lamps: { value: T.Vector4 }
  // To a thermal camera (src/heatShade.ts): how warm the engine is, the tyres
  // and what has burnt, and how far along the car the engine sits.
  warm: { value: T.Vector4 }
  // From inside: the sun's direction in the cabin, and the cabin's shape.
  sun: { value: T.Vector3 }
  room: { value: T.Vector4 }
  // A white roof: where it starts and ends along the car, and whether it has
  // one (src/fleetModel.ts).
  roof: { value: T.Vector4 }
  // The driver sits this far left of the cabin's middle.
  berth: { value: number }
  // Its windows: metres each is wound down, 7 all the way, 9 shot out
  // (src/windows.ts). Then where the windscreen was struck, and how hard.
  panes: { value: Float32Array }
  blow: { value: T.Vector4 }
  // Bullet holes: how many, where each round met the hull and how broad it
  // is, and the way it was going.
  holed: { value: number }
  holeAt: { value: Float32Array }
  holeTo: { value: Float32Array }
  // The cage its bodywork bends with (src/softBody.ts): how far the metal has
  // moved at each node and how crushed it is. Then the corner the cage starts
  // from and whether there is one, its size, its nodes each way, and where the
  // origin of what is drawn lies in it: the driver's eye, for the cabin.
  soft: { value: T.Data3DTexture }
  softLo: { value: T.Vector4 }
  softSize: { value: T.Vector3 }
  softNodes: { value: T.Vector3 }
  softEye: { value: T.Vector3 }
  // Its wheels' hubs: a wheel is pushed about whole and stays round.
  hubs: { value: Float32Array }
}
/** Wheels a vehicle can have, and the number its first one's points carry. */
export const mostHubs = 10,
  firstHub = 100
/** Holes a vehicle keeps; the oldest makes way for the next. */
export const mostHoles = 20
const unbent = new T.Data3DTexture(new Uint16Array(4), 1, 1, 1)
unbent.type = T.HalfFloatType
unbent.needsUpdate = true
export const newWear = (): Wear => ({
  coat: { value: [new T.Color(), new T.Color(), new T.Color()] },
  wear: { value: new T.Vector4(0, 0, 0, 0.5) },
  lamps: { value: new T.Vector4(0, 0, 0, 0) },
  warm: { value: new T.Vector4(0, 0, 0, -1.5) },
  sun: { value: new T.Vector3(0, 1, 0) },
  room: { value: new T.Vector4(1, -0.36, 0.5, -0.6) },
  // A new Vector4 ends in 1, which would give every car the roof.
  roof: { value: new T.Vector4(0, 0, 0, 0) },
  berth: { value: 0 },
  panes: { value: new Float32Array(16) },
  blow: { value: new T.Vector4() },
  holed: { value: 0 },
  holeAt: { value: new Float32Array(mostHoles * 4) },
  holeTo: { value: new Float32Array(mostHoles * 3) },
  soft: { value: unbent },
  softLo: { value: new T.Vector4() },
  softSize: { value: new T.Vector3(1, 1, 1) },
  softNodes: { value: new T.Vector3(1, 1, 1) },
  softEye: { value: new T.Vector3() },
  hubs: { value: new Float32Array(mostHubs * 3) },
})

/** Only what `bending` reads. */
export const caged = ({ soft, softLo, softSize, softNodes, softEye }: Wear) => ({ soft, softLo, softSize, softNodes, softEye })

const K = Object.fromEntries(kinds.map((k, i) => [k, i.toFixed(1)]))
const is = (k: string) => `(abs(vSurf.y-${K[k]})<.5)`
const varyings = `
varying vec4 vTone; varying vec4 vSurf; varying vec3 vLocal; varying vec3 vFacing; varying vec2 vSheet; varying float vBent; varying float vScraped;
uniform vec4 wear; uniform vec4 lamps; uniform vec4 warm; uniform sampler2D grit;
uniform vec3 sun; uniform vec4 room; uniform float berth;
`
// How far the cage has carried a point, and how crushed the metal is there.
export const bending = `
uniform highp sampler3D soft; uniform vec4 softLo; uniform vec3 softSize; uniform vec3 softNodes; uniform vec3 softEye;
vec4 carried(vec3 p){
  return textureLod(soft,(clamp((p-softLo.xyz)/softSize,0.,1.)*(softNodes-1.)+.5)/softNodes,0.);
}
`
const crumple = `
// The rest of it, only a little out of true until it is a wreck.
float harm=max(wear.y*.3,wear.z);
if(harm>.02){
  // Broad dents pushed inward, deepest at the corners of a wreck.
  vec3 q=position*2.3+wear.x*37.;
  vec3 k=vec3(sin(q.y*1.7+q.z*1.3)+sin(q.z*3.1+q.x),sin(q.x*1.9+q.z*2.3),sin(q.x*2.7+q.y*2.1)+sin(q.y*4.3));
  float hit=smoothstep(.2,1.5,k.x+k.y*.7);
  // Toward the middle and never along the normal, which would open seams.
  vec3 middle=vec3(0.,.55,clamp(position.z,-3.8,3.8)*.8);
  transformed-=normalize(position-middle)*harm*hit*.085*smoothstep(.1,.5,length(position-middle));
  transformed+=k*vec3(.010,.013,.012)*harm;
}
`
const wheeled = `
attribute vec4 surf; uniform vec3 hubs[${mostHubs}];
// Where a wheel's middle has gone, level with where it was. w: is it one?
vec4 wheelTo(){
  int n=int(surf.w+.5)-${firstHub};
  if(n<0||n>=${mostHubs}) return vec4(0.);
  // As far as the metal at its leading or its trailing edge, whichever is
  // pushed further. The hub is as high as the wheel is round.
  vec3 r=vec3(0.,0.,hubs[n].y*.9),fore=carried(hubs[n]-r).xyz,aft=carried(hubs[n]+r).xyz;
  vec3 far_=abs(fore.z)>abs(aft.z)?fore:aft;
  return vec4(far_.x,0.,far_.z,1.);
}
`
const vertexHead = `
attribute vec2 sheet;
uniform vec4 finishA[${table.length}]; uniform vec4 finishB[${table.length}]; uniform vec3 coat[3];
${varyings}
${bending}${wheeled}
`
const vertexBody = `
#include <begin_vertex>
int stuff=int(surf.x+.5);
vTone=finishA[stuff];
vec4 more=finishB[stuff];
if(stuff<3) vTone.rgb=coat[stuff];
vSurf=vec4(more.xy,surf.y/255.,surf.z/255.);
vLocal=position;
vFacing=normal;
vSheet=sheet;
vBent=0.;vScraped=0.;
// The metal goes with the cage. A wheel drawn by itself is laid out round its
// hub, keeps its shape and is left alone.
vec3 inCage=position+softEye;
vec4 rolls=softLo.w>.5?wheelTo():vec4(0.);
if(rolls.w>.5) transformed+=rolls.xyz;
else if(softLo.w>.5&&dot(inCage,inCage)>.36){
  vec4 far_=carried(inCage);
  vBent=far_.w;
  // The slope of it, for how the panel now takes the light.
  const float e=.09;
  vec3 ax=vec3(e,0.,0.),ay=ax.yxy,az=ax.yyx;
  vec3 tx=ax*2.+carried(inCage+ax).xyz-carried(inCage-ax).xyz;
  vec3 ty=ay*2.+carried(inCage+ay).xyz-carried(inCage-ay).xyz;
  vec3 tz=az*2.+carried(inCage+az).xyz-carried(inCage-az).xyz;
  vec3 bent=cross(ty,tz)*normal.x+cross(tz,tx)*normal.y+cross(tx,ty)*normal.z;
  transformed+=far_.xyz;
  // What faced the blow and was driven back has lost its paint.
  float went=length(far_.xyz);
  vScraped=smoothstep(.10,.42,went)*smoothstep(.25,.85,-dot(normal,far_.xyz)/max(went,.001));
  if(dot(bent,bent)>1e-12) vNormal=normalize(normalMatrix*bent);
}
#ifdef CRUMPLE
${crumple}
// Lettering has its own few corners: hold it clear of the bent panel.
if(${is('decal')}||${is('letter')}) transformed+=normal*.045*max(wear.y*.3,wear.z);
#endif
`

// The coarser panels under it stand up to a centimetre proud of lettering.
// Drawn along the line of sight, it keeps its place on screen and wins.
const nearer = `
#include <project_vertex>
if(${is('decal')}||${is('letter')}) gl_Position=projectionMatrix*vec4(mvPosition.xyz*.997,1.);
`

// Tilt a surface by the slope of a height field that is only known here.
const relief = `
// Three sets of folds in crushed sheet, each along the line where it is nought.
vec3 foldAt(vec3 p,float own){
  vec3 q=p+own*vec3(3.,5.,7.);
  q+=.10*sin(q.yzx*5.3+1.3)+.05*sin(q.zxy*11.1);
  return vec3(sin(q.z*13.+q.x*3.1),sin(q.x*8.3-q.z*7.1+q.y*5.),sin(q.y*15.+q.x*6.7+q.z*4.));
}
float foldHeight(vec3 p,float own){
  vec3 a=foldAt(p,own);
  a=sqrt(a*a+vec3(.02,.03,.03));
  return -a.x-.7*a.y-.45*a.z;
}
vec3 dented(vec3 n,float h){
  vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);
  vec3 a=cross(py,n),b=cross(n,px);
  float det=dot(px,a)*faceDirection;
  vec3 g=sign(det)*(dFdx(h)*a+dFdy(h)*b);
  return normalize(abs(det)*n-g);
}
`

// The city cruiser wears the sedan's body, and its white roof belongs to no
// other sedan. So it is worked out here from the place on the car: no other car
// carries a seam for it, and its edge is one clean line at any distance, dented
// or not. It fills the skin between the two grooves (roof_ditch in
// pipeline/fleet/sedan.py). The car's number is on it twice, as crews overhead
// and in front read it.
const whiteRoof = `
float flush=0.;
#ifndef CABIN
if(roof.w>.5){
  // Its doors are white below their windows only: the frames and the pillars
  // are black. The sedan's own paint runs on up the foot of the pillar.
  if(${is('paint')}&&vLocal.y>.985+.033*vLocal.z) base=coat[0];
  vec2 at=vLocal.xz;
  vec3 in_=vec3(.545-.03*(at.y-.3)*(at.y-.3)-abs(at.x),at.y-roof.x-roof.z*at.x*at.x,roof.y-at.y);
  vec2 atX=dFdx(at),atY=dFdy(at);
  // Shared with the pixels it only partly covers.
  vec3 over=clamp(in_/max(sqrt(dFdx(in_)*dFdx(in_)+dFdy(in_)*dFdy(in_)),1e-5)+.5,0.,1.);
  if(vLocal.y>1.25&&${is('paint')}){
    float white=over.x*over.y*over.z;
    base=mix(base,coat[1],white);
    // A flat black strip lies in the grooves: no rounded lips to glint there.
    flush=1.-smoothstep(.014,.03,abs(in_.x));
    // Large and black behind the light bar, read from behind; small and white
    // on the black edge ahead of it, read from in front.
    bool front=at.y<roof.x+.02;
    vec4 cell=front?vec4(0.,roof.x-.055,-.308,-.111):vec4(0.,.525,.985,.46);
    vec2 q=vec2(at.x-cell.x,cell.y-at.y)/cell.zw+.5;
    if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){
      vec2 to=vec2(.125,.1171875);
      vec2 dx=vec2(atX.x,-atX.y)/cell.zw*to,dy=vec2(atY.x,-atY.y)/cell.zw*to;
      float ink=textureGrad(sheetMap,(q+vec2(floor(own*4.),-floor(fract(own*7.3)*2.)))*to+vec2(0.,.1171875),dx,dy).a;
      // Close to, a dot of the sheet is wider than a pixel: keep the edge as fine.
      float dot_=max(length(dx*vec2(2048.,1024.)),length(dy*vec2(2048.,1024.)));
      ink=clamp((ink-.5)*clamp(1./dot_,1.,6.)+.5,0.,1.);
      base=mix(base,front?vec3(.84,.83,.79):vec3(.011,.012,.013),ink);
    }
  }
}
#endif
`
// The same car's door handles stand over round cups pressed in the doors, and
// the doors are every sedan's: cut them away over the cups the car brings,
// which are marked in vSheet (pull() in pipeline/fleet/police.py). So are the
// pale silver and clear fronts of its light bar and the lacquer and bright cap
// of its wheels (mark() there): the finishes they share with other cars mirror
// the street, and by day the bar would be the darkest thing on a white roof.
const cityCar = `
float led=0.,polish=0.;
#ifndef CABIN
if(roof.w>.5){
  if(${is('paint')}&&vSheet.x<.5&&abs(vLocal.x)>.8){
    vec2 cup=vLocal.zy-(vLocal.z<.4?vec2(-.083,.8):vec2(.962,.815));
    if(dot(cup,cup)<.00245) discard;
  }
  // Stuck on the outside: not to be read backwards through the windscreen.
  if((${is('decal')}||${is('letter')})&&inside>.5) discard;
  // Nor do its tail lamps show red there: that is the back of their housing.
  if(${is('tail')}&&inside>.5){ base=vec3(.012); metal=0.; rough=.8; }
  // A faint shadow in the cup, and most of it behind the handle.
  if(${is('paint')}&&vSheet.x>.5){ ao=mix(1.,ao,.45)*(1.-.24*vSheet.y); gloss=.4; }
  if(${is('beacon')}){
    // Six lamps in a row, just seen in each clear pale lens.
    vec2 at=vec2(vSheet.x*6.,vSheet.y*1.9);
    led=mix(smoothstep(.45,.16,length(vec2(fract(at.x)-.5,at.y-.95))),.3,smoothstep(.25,.8,fwidth(at.x)));
    base=mix(vec3(.60,.63,.61),vec3(.78,.80,.78),led);
  }else if(vSheet.x>.5&&vLocal.y>1.4){
    base=${is('head')}?vec3(.58,.61,.60):vec3(.80,.81,.82);
    metal=.12; rough=.45;
    // Fine ribs along the top, until they are thinner than a pixel.
    float r=vLocal.z*125.;
    base*=1.-.2*step(.5,vSheet.y)*mix(smoothstep(.12,.45,abs(fract(r)-.5)),.5,smoothstep(.3,.7,fwidth(r)));
  }else if(vSheet.x>.5&&(${is('gloss')}||${is('metal')})) polish=1.;
}
#endif
`
// The door that is cut away over a cup still stands in the shadow map: the cup
// takes its light where the door would, still behind the handle.
const cupLight = `
#include <worldpos_vertex>
#ifdef USE_SHADOWMAP
if(roof.w>.5&&sheet.x>.5&&${is('paint')}) worldPosition.xyz+=mat3(modelMatrix)*vec3(sign(position.x)*.022,0.,0.);
#endif
`
// Its red stands on the left and its blue on the right, and both flash in the
// same beat (siren in src/fleetModel.ts): on one side the outermost block with
// its corner, on the other the two further in, then the reverse. An amber block
// in the middle of the rear goes with the outermost of its side. The white roof
// beside a lit block takes its colour.
const cityGlow = `
#ifndef CABIN
if(roof.w>.5&&lamps.z>.5){
  bool left=vLocal.x<0.,outer=left==(lamps.z<1.5);
  vec3 red=vec3(1.,.012,.010),blue=vec3(.006,.060,.80);
  if(${is('beacon')}){
    float k=abs(vLocal.x)/.106;
    glow=vec3(0.);
    if(outer?k>3.||k<1.:k>1.&&k<3.){
      outgoingLight*=.3;
      glow=(k<1.?vec3(1.,.30,.02):left?red:blue)*(1.1+5.*led)+.5*led;
    }
  }else if(${is('paint')}&&vLocal.y>1.3){
    float away=max(abs(vLocal.z-.05)-.14,0.);
    vec2 d=(vec2(-vLocal.x,vLocal.x)-(lamps.z<1.5?vec2(.42,.21):vec2(.21,.42)))/(.11+.5*away);
    d=exp(-6.*away-d*d);
    glow=base*(red*d.x+blue*d.y)*1.4;
  }
}
// The bar's clear fronts are no head lamps.
if(roof.w>.5&&(vSheet.x>.5&&${is('head')}||inside>.5&&${is('tail')})) glow=vec3(0.);
#endif
`
const holeHead = `uniform vec4 roof; uniform vec3 coat[3]; uniform float holed; uniform vec4 holeAt[${mostHoles}]; uniform vec3 holeTo[${mostHoles}];\n`

// A pane slides down into its door, or is gone altogether once shot out.
const slideHead = 'uniform float panes[16]; varying float vDrop;\n'
const slide = `
int pane_=int(surf.w+.5);
vDrop=pane_>0?panes[pane_-1]:0.;
if(vDrop<6.) transformed.y-=vDrop;
`

function patch(m: T.MeshStandardMaterial, w: Wear, glass: boolean, inside = false) {
  m.onBeforeCompile = (s) => {
    let f0 = ''
    Object.assign(s.uniforms, streetUniforms, w, {
      finishA: { value: finishA },
      finishB: { value: finishB },
      grit: { value: gritTile() },
      sheetMap: lettering,
    })
    if (inside) f0 = '#define CABIN\n'
    s.vertexShader = vertexHead + (glass ? slideHead : '') + s.vertexShader.replace('#include <begin_vertex>', vertexBody + (glass ? slide : '')).replace('#include <project_vertex>', nearer)
    if (!glass) s.vertexShader = 'uniform vec4 roof;\n' + s.vertexShader.replace('#include <worldpos_vertex>', cupLight)
    let f = s.fragmentShader
    const swap = (chunk: string, code: string) => (f = f.replace(`#include <${chunk}>`, code))
    swap(
      'color_fragment',
      `
      vec3 flat3=abs(vFacing);
      vec2 tile=flat3.x>.62?vLocal.zy:(flat3.y>.66?vLocal.xz:vLocal.xy);
      float own=wear.x;
      vec4 cloud=texture2D(grit,tile*.41+own*vec2(.37,.71));
      vec4 speck=texture2D(grit,tile*1.9+own*vec2(.13,.29));
      #ifdef CABIN
      float pebble=texture2D(grit,tile*31.).r;
      float weave=texture2D(grit,tile*vec2(47.,29.)).r;
      #else
      float pebble=texture2D(grit,tile*9.).r;
      float weave=texture2D(grit,tile*7.).r;
      #endif
      float inside=gl_FrontFacing?0.:1.;
      float ao=vSurf.z;
      float metal=vSurf.x,rough=vTone.w;
      vec3 base=vTone.rgb;
      ${glass ? '// Glass keeps its tint where others keep metal.\n      float tint=metal; metal=0.;' : ''}
      float gloss=1.;
      float gap=0.;
      vec3 glow=vec3(0.);
      ${
        glass
          ? ''
          : `${whiteRoof}${cityCar}
      if(${is('paint')}||${is('gloss')}||${is('grain')}||${is('tail')}){
        // A panel gap, widened to a pixel and thinned by the same amount, so
        // it neither breaks up nor thickens with distance.
        float d=vSurf.w*.014,px=max(fwidth(d),.7*max(length(dFdx(vLocal)),length(dFdy(vLocal))));
        float wide=min(px,.016);
        gap=clamp((.0032+.5*wide-d)/wide,0.,1.)*min(1.,.0064/px);
      }
      if(${is('decal')}||${is('screen')}){
        // Slopes come from the panel, not the moved place: at a cell's edge the
        // jump would otherwise read as a great distance and leave a stray line.
        vec2 at=vSheet,atX=dFdx(vSheet),atY=dFdy(vSheet);
        bool word=false;
        // One of eight number plates.
        if(at.x<.12501&&at.y>.8866) at+=vec2(mod(floor(own*2.),2.)*.125,-floor(fract(own*3.7)*4.)*.11328125);
        // POLICE has a panel across both doors but belongs on the front one:
        // drawn in from that end, whichever side it is on.
        else if(at.x>.25&&at.x<.5&&at.y>.875){
          word=true;
          vec2 from=vec2(vLocal.x<0.?.25:.5,.9375);
          at=from+(at-from)*1.7; atX*=1.7; atY*=1.7;
          // Short of the cell's ends, where a number plate would show through.
          if(at.x<.254||at.x>.496||abs(at.y-.9375)>.0625) discard;
        }
        // And one of eight unit numbers, on the boot beside the word as well.
        // The state's cars wear none on their flanks.
        else{
          if(at.x>.625&&at.x<.6875&&at.y>.8125&&at.y<.875) at+=vec2(-.0625,.125);
          if(at.x>.56249&&at.x<.62501&&at.y>.9374){
            if(vLocal.z>2.&&abs(vLocal.x)>.9) discard;
            at+=vec2(floor(own*4.)*.0625,-floor(fract(own*7.3)*2.)*.0625);
          }
        }
        vec4 ink=textureGrad(sheetMap,at,atX,atY);
        // The motto under it is finer than a pixel from a few steps away, so
        // its ink thins into the white of the door and not into dots.
        if(ink.a<(word?.05:.36)) discard;
        base=word?mix(vec3(.60,.59,.55),ink.rgb,min(1.,ink.a*1.5)):ink.rgb;
        if(${is('screen')}) glow=ink.rgb*ink.rgb*1.6;
      }
      if(${is('grain')}) { base*=.86+.3*pebble;
        #ifdef CABIN
        // Not the city car's guard, which stands out in the street.
        if(roof.w<.5||vLocal.z>-1.06) base=base*2.5+.008;
        #endif
        rough=min(1.,rough+.2*(pebble-.5)); }
      if(${is('cloth')}) base*=.82+.38*weave;
      #ifdef CABIN
      if(${is('cloth')}) base=base*1.5+.010;
      #endif
      if(${is('checker')}){
        vec2 c=tile*26.; vec2 e=abs(fract(c)-.5);
        bool odd=mod(floor(c.x)+floor(c.y),2.)>.5;
        float bar=odd?length(e*vec2(1.,3.)):length(e*vec2(3.,1.));
        float px=fwidth(c.x)+fwidth(c.y);
        base*=1.+.35*smoothstep(.5,.3,bar)*clamp(1.4-px,0.,1.);
      }
      if(inside>.5&&${is('paint')}) {
        #ifdef CABIN
        base=vec3(.15,.155,.15);
        #else
        base=vec3(.045);
        #endif
        metal=0.; rough=1.; }
      // Dirt thrown up from the road, dust settled on top and dirt left in
      // corners. Streaks run down where water has carried it.
      float low=smoothstep(.95,.12,vLocal.y+.38*(cloud.r-.5));
      float run=texture2D(grit,vec2(tile.x*1.7+own,tile.y*.16)).r;
      float dust=wear.w*(low*low*(.25+.75*speck.r)+max(vFacing.y,0.)*.42*smoothstep(.36,.66,cloud.r)+(1.-ao)*.35*speck.r+.30*smoothstep(.52,.72,run)*(1.-flat3.y));
      dust=clamp(dust*(inside>.5?.3:1.),0.,.86)*(${is('grain')}?.7:1.);
      #ifdef CABIN
      // Laid out from the driver's eye, so nothing here is near the road; and
      // a bonnet under more dust than this no longer shows its colour.
      dust=wear.w*(max(vFacing.y,0.)*(vLocal.z>-1.06?.16:.10)*smoothstep(.40,.70,cloud.r)+.05*speck.r);
      #endif
      if(${is('head')}||${is('beacon')}||${is('screen')}||${is('decal')}) dust*=.4;
      dust*=1.-.6*polish;
      float nick=0.;
      if(${is('paint')}&&inside<.5){
        nick=smoothstep(.25,.75,texture2D(grit,tile*.83+own*vec2(.9,.4)).g)*(.25+.75*max(wear.w-.3,wear.y));
        base=mix(base,mix(base*1.5+.06,vec3(.30,.29,.28),step(.5,fract(own*7.3))*.6),nick*.55);
      }
      // Paint gone where the metal was struck: primer round bare steel, and
      // the smears of whatever it met.
      float raw=0.;
      #ifndef CABIN
      if(vBent+vScraped>.02&&inside<.5&&(${is('paint')}||${is('gloss')}||${is('grain')})){
        // Most of the paint stays on. It goes in streaks where it was dragged
        // along what it met, and in thin lines where a fold is sharpest.
        float fine=texture2D(grit,tile*5.3+own*vec2(.6,.2)).r;
        float streak=texture2D(grit,tile*vec2(.9,6.5)+own*vec2(.2,.7)).r*.7+fine*.3;
        float score=max(texture2D(grit,tile*vec2(.55,1.6)+own*vec2(.3,.8)).g,.8*texture2D(grit,tile*vec2(1.3,2.7)+own).g);
        score=smoothstep(.12,.6,score)*vScraped;
        float chipped=vScraped*.42+(streak-.5)*1.7-.40+score*.3;
        raw=smoothstep(0.,.16,chipped);
        float primer=smoothstep(-.16,.02,chipped);
        vec3 q=foldAt(vLocal,own);
        float crack=(1.-smoothstep(.02,.09,min(abs(q.x),abs(q.y)*1.3)))*smoothstep(.45,.95,vBent)*smoothstep(.46,.62,fine);
        crack*=1.-smoothstep(.006,.03,length(fwidth(vLocal)));
        primer=max(primer,crack*.8); raw=max(raw,crack*.5);
        if(!${is('paint')}) { raw*=.35; primer*=.25; score*=.5; }
        base=mix(base,base*.55+.02,score*.7);
        base=mix(base,base*.35+vec3(.085,.08,.076),primer*.7);
        base=mix(base,mix(vec3(.17,.165,.16),vec3(.36,.36,.37),fine),raw*.7);
      }
      #endif
      base=mix(base,vec3(.172,.154,.130)*(.7+.5*cloud.r),dust*.86);
      rough=mix(rough,.95,dust);
      metal*=1.-dust*.9;
      rough=mix(rough,.58,raw*.7); metal=mix(metal,.45,raw*.6); gloss*=1.-raw*.75;
      gloss*=(1.-dust)*(1.-dust);
      // Old blood: one patch, on about half of them.
      vec3 mark=vec3(sin(own*51.)*.8,.62+.3*sin(own*23.),sin(own*91.)>0.?-1.7+.5*sin(own*17.):.4+sin(own*37.));
      float near=1.-smoothstep(.12,.72,length((vLocal-mark)*vec3(.55,1.,.75)));
      float blood=
      #ifdef CABIN
      .0*
      #endif
      step(.42,fract(own*5.17))*smoothstep(.40,.56,texture2D(grit,tile*.62+own).b*.8+near*.62-.36)*step(.01,near)*(1.-inside);
      if(${is('decal')}||${is('screen')}||${is('cloth')}) blood*=.3;
      base=mix(base,vec3(.058,.0055,.004),blood*.9);
      rough=mix(rough,.38,blood); metal*=1.-blood;
      gloss*=1.-.6*blood;
      // Burnt out: bare grey and rust, everything soft gone to char.
      float burn=wear.z;
      if(burn>.01){
        float b=burn*(${is('metal')}?.93:1.);
        vec3 char_=mix(vec3(.018,.016,.015),vec3(.105,.052,.028),smoothstep(.42,.72,cloud.r)*(${is('paint')}||${is('metal')}?1.:.15));
        char_=mix(char_,vec3(.16,.15,.14),smoothstep(.35,.85,cloud.r*.5+pebble*.5)*.55*max(vFacing.y,.12));
        base=mix(base,char_,b); rough=mix(rough,.96,b); metal*=1.-b; gloss*=1.-.94*b;
      }
      float dent=0.;
      #ifndef CABIN
      // Where a round went in: the hull is only a box, so follow its line to
      // the skin. Bare metal round a black hole, in a shallow dent.
      float grain_=max(length(dFdx(vLocal)),length(dFdy(vLocal)));
      if(holed>.5&&inside<.5){
        float pit=0.,bare=0.;
        for(int i=0;i<${mostHoles};i++){
          if(float(i)>=holed) break;
          vec3 way=holeTo[i],off=vLocal-holeAt[i].xyz;
          float along=dot(off,way);
          if(along<-.25||along>2.6||dot(vFacing,way)>-.1) continue;
          float r=length(off-way*along)/holeAt[i].w;
          if(r>.05) continue;
          // Never thinner than a pixel, only fainter.
          float wide=max(.0065,grain_*.6),seen=min(1.,.0085/wide);
          pit=max(pit,(1.-smoothstep(wide*.75,wide*1.25,r))*seen);
          bare=max(bare,(1.-smoothstep(.0095,.0125,r*(.55+.9*pebble)))*min(1.,.02/max(grain_,.001)));
          dent=min(dent,-.0045*(1.-smoothstep(.005,.032,r)));
        }
        if(!(${is('tyre')}||${is('cloth')}||${is('grain')}||${is('glass')})){
          base=mix(base,vec3(.34,.345,.35)*(.6+.8*pebble),bare); rough=mix(rough,.5,bare);
          metal=mix(metal,.35,bare); gloss*=1.-bare;
        }
        base=mix(base,vec3(.003),pit); rough=mix(rough,1.,pit); metal*=1.-pit; gloss*=1.-pit;
      }
      #endif
      base*=1.-gap*.96; gloss*=1.-gap;
      `
      }
      diffuseColor=vec4(base,1.);
      `
    )
    swap('roughnessmap_fragment', 'float roughnessFactor=clamp(rough,.05,1.);')
    swap('metalnessmap_fragment', 'float metalnessFactor=metal;')
    swap(
      'normal_fragment_maps',
      glass
        ? ''
        : `
      // One height field for every relief, so its slope is known everywhere:
      // the rounded lips of a panel gap, pebbled plastic, tyre rubber.
      float footprint=max(length(dFdx(vLocal)),length(dFdy(vLocal)));
      float lip=${is('paint')}||${is('gloss')}||${is('grain')}?1.-flush:0.;
      float bumps=-.0030*lip*(1.-smoothstep(.002,.0085,vSurf.w*.014));
      bumps+=(${is('grain')}?.00022:0.)*pebble*clamp(1.-400.*footprint,0.,1.);
      bumps+=(${is('tyre')}?.0012:0.)*speck.r*clamp(1.-60.*footprint,0.,1.);
      bumps+=dent;
      vec3 tilted=dented(normal,bumps);
      normal=normalize(mix(tilted,normal,smoothstep(.0016,.0045,footprint)));
      if(vBent>.03&&!${is('tyre')}){
        // Crushed sheet folds in creases. Their slope is worked out here and not
        // from the next pixel, which shows as steps along a bonnet.
        const float e=.004;
        float h0=foldHeight(vLocal,own);
        vec3 slope=vec3(foldHeight(vLocal+vec3(e,0.,0.),own),foldHeight(vLocal+vec3(0.,e,0.),own),foldHeight(vLocal+vec3(0.,0.,e),own))-h0;
        slope=normalMatrix*slope*(.018/e)*smoothstep(.3,.62,cloud.r)*smoothstep(.05,.7,vBent)*(1.-smoothstep(.03,.09,footprint));
        normal=normalize(normal-slope+normal*dot(slope,normal));
      }
      `
    )
    swap(
      'aomap_fragment',
      `
      float shut=ao*ao*.35+ao*.65;
      #ifdef CABIN
      // Light that has bounced round the cabin.
      shut=.45+.55*ao;
      #endif
      reflectedLight.indirectDiffuse*=shut;
      reflectedLight.directDiffuse*=mix(.45,1.,smoothstep(.0,.42,ao));
      reflectedLight.directSpecular*=smoothstep(.05,.6,ao);
      #ifdef CABIN
      // The cabin is no caster in the street's shadow map. Follow the ray to
      // the sun out through the roof, a wall or a window instead.
      if(vLocal.z>-1.06){
        float up=(room.z-vLocal.y)/max(sun.y,.02);
        vec3 seat_=vLocal-vec3(berth,0.,0.);
        vec3 out_=seat_+sun*up;
        float roofed=smoothstep(room.w-.03,room.w+.02,out_.z)*smoothstep(room.x+.02,room.x-.02,abs(out_.x));
        float side=(room.x*sign(sun.x)-seat_.x)/(abs(sun.x)<.001?.001:sun.x);
        float sill=vLocal.y+sun.y*side,sz=vLocal.z+sun.z*side;
        float walled=(1.-smoothstep(room.y-.02,room.y+.02,sill))*step(side,up);
        float post=smoothstep(.055,.03,abs(sz-.08))*step(side,up);
        float shaded=side<up?max(walled,post):roofed;
        float through=(1.-shaded)*step(.0,sun.y);
        reflectedLight.directDiffuse*=through;
        reflectedLight.directSpecular*=through;
        // The head lamp hangs just ahead of the glass: it must not flood in.
        reflectedLight.directDiffuse*=1.-.72*roadNight;
        reflectedLight.indirectDiffuse*=.80;
      }
      #endif
      `
    )
    swap(
      'opaque_fragment',
      `
      vec3 eye=normalize(vViewPosition);
      float facing=clamp(dot(eye,normal),0.,1.);
      float grazing=pow(1.-facing,5.);
      vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
      vec3 wp=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
      ${
        glass
          ? `
      // The coat of the pane alone: what lies behind shows through the rest.
      vec3 bounced=street(ray,wp,0.);
      float dirty=wear.w*(.10+.34*smoothstep(.42,.74,cloud.r)+.25*smoothstep(.5,.7,speck.r)*cloud.r);
      float wiped=vLocal.z<0.?smoothstep(.05,.5,abs(vLocal.x)):1.;
      dirty*=mix(.45,1.,wiped);
      float sheen=.055+.945*grazing;
      float lit=dot(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse,vec3(.3333))/max(.02,dot(base,vec3(.3333)));
      float veil=mix(mix(.22,.44,smoothstep(.1,.5,vLocal.z)),.93,tint);
      vec3 through=base*lit*.05;
      if(vDrop>6.) discard;
      float hurt=max(max(wear.y,step(.83,fract(own*11.3))*.35),blow.w);
      #ifdef CABIN
      vec3 chip=vec3(sin(own*31.)>0.?.62:-.62,.12+.2*sin(own*9.),-.85);
      #else
      vec3 chip=vec3(sin(own*9.)*.4,1.15,vLocal.z>.6?1.2:(sin(own*31.)>0.?-.75:.2));
      #endif
      if(blow.w>0.) chip=blow.xyz;
      // A struck pane: cracks run out from the blow, crossed by a few rings.
      vec3 off=vLocal-chip;
      vec2 hit=flat3.x>.62?off.zy:off.xy;
      float far_=length(hit),px=max(length(dFdx(vLocal)),length(dFdy(vLocal)));
      float wob=texture2D(grit,vec2(far_*1.3+own,own*3.)).r-.5;
      float spoke=atan(hit.y,hit.x)*2.069+own*9.+wob*1.1;
      float id=floor(spoke+.5);
      float reach=.16+.34*fract(sin(id*91.7+own*40.)*43.);
      float ray_=abs(spoke-id)/2.069*far_;
      float ring=abs(fract(far_*11.+.5*sin(id*37.))-.5)/11.;
      float fine=.0005+.32*px;
      float web=(1.-smoothstep(fine*.6,fine*1.5,ray_))*step(far_,reach)+(1.-smoothstep(fine*.6,fine*1.4,ring))*step(far_,reach*.55)*step(.45,fract(id*.37));
      web=min(1.,web*.0016/fine*.9)*(1.-.55*far_/.5)+smoothstep(.030,.0,far_)*.6;
      if(blow.w>0.){
        // The one shot through the windscreen, and no other pane.
        float struck=step(flat3.x,.62)*step(abs(off.z),.8);
        if(struck>.5&&far_<.011) discard;
        web*=struck;
      }
      web*=step(.05,hurt)*(.45+hurt)*step(abs(off.x)*step(flat3.x,.62)+abs(off.z)*step(.62,flat3.x),.7);
      if(wear.z>.4&&texture2D(grit,tile*.7+own).r<.60) discard;
      #ifdef CABIN
      // From the driver's seat: clear in the middle, with road film and the
      // sweep of the wipers showing toward the edges.
      vec2 rim=min(vSheet,1.-vSheet);
      float side_=1.-smoothstep(.0,.16,min(rim.x,rim.y*1.4));
      float film=wear.w*side_*(.05+.30*smoothstep(.35,.7,cloud.r))+.010;
      sheen=.012+.30*grazing;
      outgoingLight=bounced*sheen*.6+vec3(.30,.28,.24)*lit*film+vec3(.62,.68,.68)*lit*web*.55;
      diffuseColor.a=clamp(sheen+film+web*.5,0.,1.);
      if(sheen>2.)
      #endif
      outgoingLight=bounced*sheen+through+vec3(.24,.21,.17)*lit*dirty*.8+vec3(.62,.68,.68)*lit*web*.55;
      #ifndef CABIN
      diffuseColor.a=clamp(veil+sheen*.7+dirty*.8+web*.6+wear.z*.4,0.,1.);
      #endif
      `
          : `
      float shiny=1.-inside;
      if(${is('glass')}){
        // Far off the panes are solid: a dark cabin under the same coat.
        outgoingLight=vec3(.012,.016,.018)*(1.-.6*roadNight)+street(ray,wp,.05)*(.055+.945*grazing)*(1.-.4*dust);
      }else if(${is('paint')}||${is('gloss')}||${is('tail')}||${is('amber')}||${is('beacon')}){
        // Lacquer over the colour: sharp sky and street at a glancing angle.
        float coatF=(.042+.93*grazing)*gloss*shiny*smoothstep(.1,.75,ao);
        #ifdef CABIN
        // A bonnet seen this flat would mirror nothing but sky, and black
        // paint would pass for grey.
        coatF=vLocal.z>-1.06?coatF*.35:min(coatF,(.042+.08*grazing)*gloss);
        // So close to the eye the probe's steps would show.
        vec3 bounced=street(ray,wp,.6);
        #else
        vec3 bounced=street(ray,wp,.42-.3*polish)*1.3;
        coatF=min(1.,coatF*(1.+1.8*polish));
        // Where the city car's black bonnet folds over, away from the eye, the
        // glancing coat would be a hole full of sky.
        if(roof.w>.5&&vBent>.03) coatF*=smoothstep(-.12,.06,dot(normal,eye));
        #endif
        outgoingLight=outgoingLight*(1.-.8*coatF)+bounced*coatF;
        outgoingLight+=street(normalize(ray+vec3(0.,.35,0.)),wp,.8)*base*metal*.55*shut;
        #if NUM_DIR_LIGHTS>0
        float sunny=smoothstep(.0,.25,dot(reflectedLight.directDiffuse,vec3(1.))/max(.01,dot(base,vec3(1.))));
        outgoingLight+=directionalLights[0].color*pow(max(dot(reflect(-eye,normal),directionalLights[0].direction),0.),1400.-1100.*polish)*2.4*gloss*shiny*sunny;
        #endif
      }else if(${is('metal')}||${is('head')}||${is('checker')}){
        #ifdef CABIN
        vec3 bounced=street(ray,wp,max(rough,.35));
        // Trim mostly mirrors the dim cabin; the mirrors look out behind.
        if(vLocal.z>-1.06) bounced*=vSurf.x>.95&&vTone.w<.12&&vFacing.z>.8?.55:.38;
        #else
        vec3 bounced=street(ray,wp,rough)*(1.+.7*polish);
        #endif
        #ifdef CABIN
        if(vTone.w<.05){
          // Mirror glass: road, a line of roofs and trees, and sky. The probes
          // draw every storey, which this small reads as a vent.
          float along=atan(ray.x,ray.z)*.45+dot(wp.xz,vec2(.0016,.0011));
          float roofs=.012+.075*texture2D(grit,vec2(along,.37)).r;
          vec3 behind=mix(vec3(.80,.90,.97),vec3(.34,.54,.77),smoothstep(.03,.26,ray.y));
          vec3 town=mix(vec3(.060,.075,.055),vec3(.26,.25,.23),smoothstep(.35,.65,texture2D(grit,vec2(along*1.7,.81)).r));
          behind=mix(town,behind,smoothstep(roofs-.006,roofs+.006,ray.y));
          behind=mix(behind,mix(vec3(.17,.168,.16),vec3(.060,.063,.067),smoothstep(0.,.13,-ray.y)),smoothstep(-.003,.004,-ray.y));
          outgoingLight=behind*vTone.rgb*(1.-.9*roadNight);
        }else
        #endif
        outgoingLight+=bounced*mix(base,vec3(1.),grazing*.7)*metal*(1.-.5*rough)*shut*(1.-.7*burn);
        if(${is('head')}) outgoingLight+=street(ray,wp,.3)*.12*gloss;
      }else if(${is('decal')}||${is('screen')}){
        outgoingLight+=street(ray,wp,.4)*(.03+.5*grazing)*gloss;
      }
      if(${is('head')}) glow=vec3(1.,.90,.74)*lamps.x*5.*step(vFacing.z,.5);
      if(${is('tail')}){
        // Light guides behind the lens: faint bars by day, lit when driven.
        float rows=abs(fract(vLocal.y*46.)-.5),px=fwidth(vLocal.y)*46.;
        float bars=mix(smoothstep(.16,.30,rows),.6,clamp(px,0.,1.));
        outgoingLight*=.55+.75*bars;
        glow=vec3(1.,.035,.018)*lamps.y*(.35+1.9*bars);
      }
      if(${is('amber')}) glow=vec3(1.,.36,.03)*lamps.w*3.;
      if(${is('beacon')}){
        float phase=vTone.r>vTone.b?1.:2.;
        float cell_=fract(vLocal.x*9.);
        if(roof.w<.5) outgoingLight*=.7+.5*smoothstep(.1,.3,abs(cell_-.5));
        glow=(vTone.r>vTone.b?vec3(1.,.012,.010):vec3(.004,.045,.62))*step(.5,1.-abs(lamps.z-phase))*3.2;
      }
      ${cityGlow}
      outgoingLight+=glow*(1.-burn);
      `
      }
      #ifdef HEAT
      if(heatOn.x>0.){
        ${
          glass
            ? `// Heat does not go through glass, which mirrors a cold sky.
        heat=heatFar(mix(heatOn.w,heatOn.z,.45-.5*vFacing.y)+.035*warm.x+.03*dirty+.03*web,length(vViewPosition));`
            : `// Sheet metal is as warm as the air, but over the engine and at the wheels.
        heat=heatOf(base,normal,vViewPosition,${is('glass')}?.7:.25*metal)-.035-.045*max(vFacing.y,0.);
        float fore=(vLocal.z-warm.w)/.75,bay=exp(-fore*fore)*(.35+.65*max(vFacing.y,abs(vFacing.z)))*(.75+.25*cloud.r);
        if(${is('grain')}||gap>.5) bay*=1.35;
        if(${is('glass')}) bay=0.;
        float wheel=${is('tyre')}?1.:${is('metal')}&&(dot(vLocal,vLocal)<.16||vLocal.y<.55&&abs(vLocal.x)>.5)?1.5:0.;
        heat=max(heat,heatFar(heatBody(max(warm.x*bay,warm.y*wheel)),length(vViewPosition)));
        // Burnt out, it is an oven for some minutes.
        heat=max(heat,heatBody(warm.z*(.62+.55*cloud.r-.25*max(vFacing.y,0.))));`
        }
      }
      #endif
      #include <opaque_fragment>
      `
    )
    if (glass) f = f.replace('#include <premultiplied_alpha_fragment>', '')
    s.fragmentShader = f0 + varyings + (glass ? 'varying float vDrop; uniform vec4 blow;\n' : holeHead) + 'uniform sampler2D sheetMap; uniform mat3 normalMatrix;\n' + f.replace('void main() {', streetReflection + relief.replace('faceDirection', '(gl_FrontFacing?1.:-1.)') + 'void main() {')
  }
  m.customProgramCacheKey = () => (glass ? 'fleet-glass-2' : 'fleet-body-2') + (inside ? '-in' : '') + (m.defines?.CRUMPLE !== undefined ? 1 : 0)
}

/** Shadows of a bent vehicle: its own depth, bent the same way. */
export function shadowFinish(w: Wear) {
  const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, caged(w), { wear: w.wear, hubs: w.hubs })
    const bent = `#include <begin_vertex>
vec4 rolls=softLo.w>.5?wheelTo():vec4(0.);
if(rolls.w>.5) transformed+=rolls.xyz;
else if(softLo.w>.5&&dot(position,position)>.36) transformed+=carried(position).xyz;
${crumple}`
    s.vertexShader = 'uniform vec4 wear;\n' + bending + wheeled + s.vertexShader.replace('#include <begin_vertex>', bent)
  }
  m.customProgramCacheKey = () => 'fleet-shadow'
  return m
}

export function bodyFinish(w: Wear, inside = false) {
  const m = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.5, metalness: 0 })
  if (!inside) m.defines = { ...m.defines, CRUMPLE: '' }
  patch(m, w, false, inside)
  return m
}
export function paneFinish(w: Wear, inside = false) {
  // One side only: the far panes seen from inside would blend out of order.
  const m = new T.MeshStandardMaterial({ side: inside ? T.DoubleSide : T.FrontSide, roughness: 0.05, transparent: true, depthWrite: false, premultipliedAlpha: true })
  if (inside) m.forceSinglePass = true
  else m.defines = { ...m.defines, CRUMPLE: '' }
  patch(m, w, true, inside)
  return m
}
