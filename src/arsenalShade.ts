import * as T from 'three'
import { clean, spatter } from './spatter'
import { random } from './mesh'
import { streetReflection, streetUniforms } from './vehicleGlass'

// One shader for every weapon. A corner carries its colour, its finish (the
// order of `finishes` in pipeline/arsenal/kit.py), the light that reaches it,
// how near a worn edge it lies, dried blood and dirt. Grain, scratches, finger
// marks and pores come from a small tile made here, laid on in the item's own
// space, so nothing is downloaded and nothing slides when a part moves.

// Roughness, metalness, strength of the fine relief, how blotchy the sheen is.
// Then: how far edges rub, what shows there (0 the same stuff paler, 1 bare
// steel), how readily it scratches, how much dust it holds.
const table: [string, number[], number[]][] = [
  ['paint', [0.5, 0, 0.12, 0.2], [0.6, 0, 0.3, 0.6]],
  ['steel', [0.48, 0.5, 0.12, 0.24], [0.85, 1, 0.5, 0.5]],
  ['bright', [0.27, 1, 0.05, 0.22], [0.5, 0, 0.5, 0.35]],
  ['enamel', [0.52, 0.05, 0.16, 0.18], [1, 1, 0.6, 0.7]],
  ['polymer', [0.6, 0, 0.42, 0.14], [0.55, 0, 0.35, 0.8]],
  ['rubber', [0.86, 0, 0.5, 0.08], [0.25, 0, 0.1, 1]],
  ['wood', [0.42, 0, 0.1, 0.2], [0.5, 0, 0.35, 0.5]],
  ['timber', [0.72, 0, 0.3, 0.12], [0.6, 0, 0.4, 0.8]],
  ['concrete', [0.96, 0, 1.6, 0.05], [0.5, 0, 0.2, 0.7]],
  ['cloth', [0.95, 0, 0.9, 0.04], [0.2, 0, 0, 1]],
  ['paper', [0.88, 0, 0.12, 0.05], [0.5, 0, 0.3, 0.9]],
  ['galvanised', [0.44, 0.85, 0.12, 0.3], [0.5, 0, 0.4, 0.6]],
  ['brass', [0.3, 1, 0.05, 0.25], [0.5, 0, 0.4, 0.4]],
  ['cast', [0.5, 0.85, 0.3, 0.2], [0.8, 0, 0.4, 0.8]],
  ['lens', [0.06, 0, 0, 0.05], [0, 0, 0.05, 0.12]],
  ['leather', [0.62, 0, 0.6, 0.2], [0.6, 0, 0.3, 0.6]],
  ['glow', [1, 0, 0, 0], [0, 0, 0, 0]],
  ['glass', [0.07, 0, 0, 0.05], [0, 0, 0.1, 0.4]],
  ['wire', [0.4, 0.8, 0.1, 0.1], [0, 0, 0, 0.6]],
  ['flesh', [0.6, 0, 0.3, 0.2], [0, 0, 0, 0.5]],
  ['ground', [0.33, 1, 0.08, 0.2], [0.3, 0, 0.7, 0.3]],
  ['liquid', [0.05, 0, 0, 0], [0, 0, 0, 0]],
  ['chequer', [0.55, 0, 0.1, 0.12], [0.5, 0, 0.2, 0.8]],
  ['knurl', [0.42, 0.85, 0.05, 0.2], [0.6, 1, 0.2, 0.7]],
  ['stipple', [0.7, 0, 0.3, 0.1], [0.3, 0, 0.2, 0.9]],
  ['cased', [0.36, 0.9, 0.08, 0.2], [0.6, 0, 0.5, 0.6]],
]
export const finishNames = table.map(([name]) => name)
const vec = (row: number[]) => new T.Vector4(...(row as [number, number, number, number]))

const size = 512
let tile: T.DataTexture | undefined
/** Red, green: the slope of a fine grain. Blue: soft clouds. Alpha: scratches. */
export function grainTile() {
  if (tile) return tile
  const rnd = random(41717),
    mask = size - 1
  const height = new Float32Array(size * size),
    cloud = new Float32Array(size * size)
  const octave = (to: Float32Array, n: number, k: number) => {
    const g = Float32Array.from({ length: n * n }, rnd),
      step = size / n
    for (let y = 0; y < size; y++) {
      const j = Math.floor(y / step),
        b = (y / step - j) ** 2 * (3 - 2 * (y / step - j)),
        r0 = j * n,
        r1 = ((j + 1) % n) * n
      for (let x = 0; x < size; x++) {
        const i = Math.floor(x / step),
          a = (x / step - i) ** 2 * (3 - 2 * (x / step - i)),
          i1 = (i + 1) % n
        to[x + y * size] += k * ((g[r0 + i] * (1 - a) + g[r0 + i1] * a) * (1 - b) + (g[r1 + i] * (1 - a) + g[r1 + i1] * a) * b)
      }
    }
  }
  for (const [n, k] of [[256, 0.5], [128, 0.6], [64, 0.35]]) octave(height, n, k)
  for (const [n, k] of [[4, 0.3], [8, 0.26], [16, 0.18], [32, 0.12], [64, 0.08], [128, 0.06]]) octave(cloud, n, k)
  const data = new Uint8Array(size * size * 4)
  const byte = (v: number) => Math.max(0, Math.min(255, Math.round(v)))
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = x + y * size
      data[i * 4] = byte(127.5 + 210 * (height[((x + 1) & mask) + y * size] - height[((x - 1) & mask) + y * size]))
      data[i * 4 + 1] = byte(127.5 + 210 * (height[x + ((y + 1) & mask) * size] - height[x + ((y - 1) & mask) * size]))
      data[i * 4 + 2] = byte(255 * (0.5 + 1.7 * (cloud[i] - 0.5)))
    }
  for (let k = 0; k < 420; k++) {
    let x = rnd() * size,
      y = rnd() * size
    const long = k % 7 === 0
    const a = long ? (rnd() - 0.5) * 0.5 : rnd() * Math.PI,
      n = long ? 80 + rnd() * 260 : 6 + 60 * rnd() ** 2,
      deep = 40 + 215 * rnd() ** 2,
      bend = (rnd() - 0.5) * 0.004
    for (let j = 0; j < n; j++) {
      const i = ((x & mask) + (y & mask) * size) * 4 + 3
      data[i] = Math.max(data[i], deep * Math.sin((Math.PI * j) / n) * (0.6 + 0.4 * rnd()))
      x += Math.cos(a + bend * j) + size
      y += Math.sin(a + bend * j) + size
    }
  }
  tile = new T.DataTexture(data, size, size, T.RGBAFormat)
  tile.wrapS = tile.wrapT = T.RepeatWrapping
  tile.magFilter = T.LinearFilter
  tile.minFilter = T.LinearMipmapLinearFilter
  tile.generateMipmaps = true
  tile.anisotropy = 4
  tile.needsUpdate = true
  return tile
}

/** Shared by every weapon: 1 indoors, where the street is not what it mirrors. */
export const indoors = { value: 0 }

/** The stock of the gun in hand, as the eye comes down on the sights: beyond x
 * metres behind the grip it is gone, over a soft edge of y. */
export const cheek = { value: new T.Vector2(9, 0.01) }

const K = Object.fromEntries(finishNames.map((k, i) => [k, i + '.']))
const is = (...names: string[]) => '(' + names.map((k) => `abs(vMake.x-${K[k]})<.5`).join('||') + ')'

const shared = `
varying vec3 itemPoint; varying vec3 itemNormal; varying vec4 vCoat; varying vec4 vWear; varying vec3 vMake;
varying vec4 vFinish; varying vec4 vHabit; varying mat3 vTurn;
`
const vertexHead =
  shared +
  `
attribute vec4 coat; attribute vec4 wear; attribute vec4 make;
uniform vec4 finishA[${table.length}]; uniform vec4 finishB[${table.length}];
`
const vertexBody = `
#include <begin_vertex>
itemPoint=position; itemNormal=normal;
// Handed over from here: some drivers fail when both stages share the matrix.
vTurn=normalMatrix;
vCoat=vec4(mix(coat.rgb/12.92,pow((coat.rgb+.055)/1.055,vec3(2.4)),step(.04045,coat.rgb)),coat.a);
vWear=wear;
vMake=vec3(make.xy,make.z/40000.);
int stuff=int(make.x+.5);
vFinish=finishA[stuff]; vHabit=finishB[stuff];
`
const fragmentHead = `
uniform sampler2D grain; uniform float indoors; uniform vec2 spill;
${spatter}
#ifdef IN_HAND
uniform vec2 cheek;
#endif
${streetReflection}
// A room: a pale ceiling with two rows of lamps, dim walls, a dark floor.
vec3 room(vec3 r,float blur){
  vec3 c=mix(vec3(.20,.17,.14),vec3(.44,.40,.34),smoothstep(.1-blur*.4,.6+blur*.4,r.y));
  c=mix(c,vec3(.085,.070,.056),smoothstep(.0-blur*.3,.3+blur*.5,-r.y));
  vec2 at=r.xz/max(.08,r.y);
  float soft=.05+blur*1.3;
  float lamp=(1.-smoothstep(.16,.16+soft,abs(abs(at.x)-.75)))*(1.-smoothstep(.5,.5+soft,abs(fract(at.y*.4)-.5)*2.5))*smoothstep(.12,.4,r.y);
  c+=vec3(2.3,2.05,1.65)*lamp/(1.+5.*blur);
  // A window behind the shoulder.
  float pane=(1.-smoothstep(.18,.18+soft,abs(atan(r.x,r.z)-1.1)))*(1.-smoothstep(.2,.2+soft,abs(r.y-.12)));
  return c+vec3(.55,.68,.80)*pane/(1.+3.*blur);
}
// Even at night a town lights its sky a little.
vec3 around(vec3 r,vec3 wp,float blur){ return indoors>.5?room(r,blur):street(r,wp,.18+blur*.8)*1.15+vec3(.024,.026,.031)*(.65+.35*r.y); }
vec3 grainAt(vec3 p,vec3 w,out vec3 lean){
  vec4 a=texture2D(grain,p.zy),b=texture2D(grain,p.xz+.37),c=texture2D(grain,p.xy+.71);
  vec2 u=a.rg*2.-1.,v=b.rg*2.-1.,q=c.rg*2.-1.;
  lean=w.x*vec3(0.,u.y,u.x)+w.y*vec3(v.x,0.,v.y)+w.z*vec3(q.x,q.y,0.);
  return vec3(w.x*a.b+w.y*b.b+w.z*c.b,w.x*a.a+w.y*b.a+w.z*c.a,0.);
}
`
// Colour, roughness, metalness and relief are settled together, up front.
const settle = `
#ifdef IN_HAND
{
  // The grip stays, and what is steel reaches a little further than the wood.
  float beyond=itemPoint.z-cheek.x-(${is('wood', 'chequer', 'rubber', 'polymer')}?0.:.016);
  float speck=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  if((itemPoint.y>-.018||itemPoint.z>.07)&&beyond>-cheek.y*speck) discard;
}
#endif
vec3 up3=normalize(itemNormal);
vec3 w3=pow(abs(up3),vec3(5.)); w3/=w3.x+w3.y+w3.z;
float seed=vCoat.a;
vec3 where_=itemPoint+seed*vec3(.31,.17,.23);
vec3 leanFine,leanWide;
// 28 mm and 190 mm of the item to a tile.
vec3 fine=grainAt(where_*36.,w3,leanFine);
vec3 wide=grainAt(where_*5.3,w3,leanWide);
float footprint=length(fwidth(itemPoint));
float rough=vFinish.x,metal=vFinish.y;
vec3 base=vCoat.rgb;
vec3 tilt=-leanFine*vFinish.z;
float open=vWear.x,edge=vWear.y*6.,dirt=vWear.w;
float blot=wide.x*.7+fine.x*.3;
float sheen=1.;
`
const paintwork = `
if(${is('wood', 'timber', 'chequer')}){
  // Rings around a pith well off to one side, drawn out along the stock.
  vec3 q=vMake.y<.5?itemPoint.yzx:(vMake.y<1.5?itemPoint.xzy:itemPoint);
  vec3 qn=abs(vMake.y<.5?up3.yzx:(vMake.y<1.5?up3.xzy:up3));
  q.y-=vMake.z;
  vec2 face=normalize(qn.xy+.001); face*=face;
  vec4 s1=texture2D(grain,vec2(q.y*7.,q.z*.7+seed)),s2=texture2D(grain,vec2(q.x*7.+.5,q.z*.7+seed));
  vec4 along=s1*face.x+s2*face.y;
  vec4 p1=texture2D(grain,vec2(q.y*30.,q.z*1.7)),p2=texture2D(grain,vec2(q.x*30.+.5,q.z*1.7));
  vec4 fibre=p1*face.x+p2*face.y;
  p1=texture2D(grain,vec2(q.y*88.+.21,q.z*7.3)),p2=texture2D(grain,vec2(q.x*88.+.77,q.z*7.3));
  vec4 pore=p1*face.x+p2*face.y;
  float bow=texture2D(grain,vec2(q.z*1.1+seed,.31)).b-.5;
  float ring=length((q.xy+vec2(.052+.02*bow,-.034+.03*bow))*vec2(1.,.72))*1000.+1.7*(along.b-.5)+2.4*bow;
  float turn=fract(ring*.43);
  float late=smoothstep(.35,.92,turn)*(1.-smoothstep(.92,1.,turn));
  float shown=1.-smoothstep(.35,1.3,footprint*1000.);
  late=mix(.4,late,shown);
  float figure=smoothstep(.25,.8,along.b);
  // Year rings are faint; what shows is fine fibre, darker streaks along the
  // stock and short open pores.
  base*=mix(vec3(1.10,1.07,1.03),vec3(.80,.74,.69),late*.62);
  base*=.86+.28*figure;
  base*=.86+.28*fibre.b;
  float slit=smoothstep(.66,.84,pore.b)*shown;
  base*=1.-.34*slit;
  tilt=vec3(0.);
  // Oil in the grain: a soft sheen that shifts with the figure, dull in the pores.
  rough+=.16*slit-.07*figure*(1.-slit)+.05*(1.-fibre.b);
  if(${is('timber')}) { base=mix(base,vec3(dot(base,vec3(.33)))*vec3(1.05,1.,.92),.25*blot); }
}
if(${is('chequer', 'knurl', 'stipple')}){
  // Cut diamonds: two sets of grooves crossing at a slant.
  vec2 s=w3.x>.5?itemPoint.zy:(w3.y>.5?itemPoint.xz:itemPoint.xy);
  vec3 su=w3.x>.5?vec3(0.,0.,1.):vec3(1.,0.,0.),sv=w3.y>.5?vec3(0.,0.,1.):vec3(0.,1.,0.);
  float pitch=${is('knurl')}?1.05:1.35;
  vec2 d=vec2(s.x*.5+s.y*.866,-s.x*.5+s.y*.866)*1000./pitch;
  vec2 f=fract(d)-.5;
  float seen=1.-smoothstep(.25,.75,footprint*1000./pitch);
  vec2 slope=sign(f)*smoothstep(.02,.14,abs(f))*.62*seen;
  tilt+=su*(slope.x-slope.y)*.5+sv*(slope.x+slope.y)*.866;
  float groove=smoothstep(.30,.5,max(abs(f.x),abs(f.y)));
  base*=mix(.72,1.-.62*groove,seen);
  dirt=max(dirt,.5*groove*seen);
}
if(${is('bright', 'ground', 'brass')}){
  // Brushed: hair lines along the part stretch every highlight.
  vec3 q=vMake.y<.5?where_.yzx:(vMake.y<1.5?where_.xzy:where_);
  vec3 qn=abs(vMake.y<.5?up3.yzx:(vMake.y<1.5?up3.xzy:up3));
  float hair=texture2D(grain,vec2((qn.x>qn.y?q.y:q.x)*62.,q.z*1.9)).r-.5;
  vec3 across=normalize(cross(up3,vMake.y<.5?vec3(1.,0.,0.):(vMake.y<1.5?vec3(0.,1.,0.):vec3(0.,0.,1.)))+.0001);
  tilt+=across*hair*(${is('ground')}?.20:.10);
  rough+=hair*.12;
}
if(${is('galvanised')}){
  // Zinc freezes in large flat crystals.
  vec2 s=w3.x>.5?itemPoint.zy:(w3.y>.5?itemPoint.xz:itemPoint.xy);
  s=s*130.+3.*wide.x; vec2 c=floor(s); float best=9.,id=0.;
  for(int j=-1;j<2;j++) for(int i=-1;i<2;i++){ vec2 g=vec2(i,j); vec2 h=fract(sin(vec2(dot(c+g,vec2(127.1,311.7)),dot(c+g,vec2(269.5,183.3))))*43758.5); float dd=length(g+h-fract(s)); if(dd<best){best=dd;id=h.x;} }
  base*=.80+.42*id; rough+=.16*(id-.5);
}
if(${is('cloth')}){
  vec2 s=w3.x>.5?itemPoint.zy:(w3.y>.5?itemPoint.xz:itemPoint.xy);
  vec2 t=s*1000.*2.6; float seen=1.-smoothstep(.25,.8,footprint*2600.);
  float weave=.5+.5*sin(t.x)*sin(t.y);
  base*=mix(.86,.66+.5*weave,seen);
}
if(${is('concrete')}){ base*=.72+.55*fine.x; base=mix(base,base*.35,smoothstep(.70,.80,fine.x*.6+wide.x*.5)); }
if(${is('cased')}){
  // Case hardening leaves clouds of straw, brown and blue in the steel.
  vec3 soft=grainAt(where_*11.,w3,leanWide);
  float t=clamp(wide.x*.55+soft.x*.6-.08,0.,1.);
  vec3 cloud=mix(vec3(.80,.90,1.12),vec3(1.12,1.02,.82),smoothstep(.30,.50,t));
  base*=mix(cloud,vec3(.80,.66,.58),smoothstep(.55,.78,t))*(.86+.28*soft.x);
}
if(${is('leather')}){ base*=.8+.4*wide.x; }
if(${is('cast')}){ base*=.75+.5*blot; }
// Handling: a sheen that comes and goes, and prints left in the oil.
rough+=vFinish.w*(blot-.5)*1.5;
#ifndef FAR
if(${is('steel', 'bright', 'enamel', 'lens', 'brass', 'glass')}){
  vec2 s=w3.x>.5?itemPoint.zy:(w3.y>.5?itemPoint.xz:itemPoint.xy);
  vec2 cell=floor(s*46.+seed*7.),in_=fract(s*46.+seed*7.)-.5;
  vec2 h=fract(sin(vec2(dot(cell,vec2(12.9,78.2)),dot(cell,vec2(39.3,11.1))))*43758.5);
  in_=(in_-(h-.5)*.35)*mat2(cos(h.x*6.),sin(h.x*6.),-sin(h.x*6.),cos(h.x*6.));
  float pad=(1.-smoothstep(.20,.34,length(in_*vec2(1.35,1.))))*step(.52,h.y)*smoothstep(.3,.6,wide.x);
  float ridge=.5+.5*sin((length(in_*vec2(1.,.8)+vec2(.03,.12))+.03*fine.x)*21.7*6.283*.95);
  rough+=pad*(.10+.16*ridge*(1.-smoothstep(.1,.35,footprint*1000.)));
}
#endif
// Edges rubbed by holsters, hands and walls, in patches.
float rub=vHabit.x*(.10+1.35*smoothstep(.42,.80,wide.x));
// As wide as a pixel, but short of the 6 mm that stand for "no edge near": from
// afar whole panels would come out patched otherwise.
float line=clamp(footprint*1100.,.32,4.);
float bare=(1.-smoothstep(.0,line,edge-rub*(.10+1.1*max(0.,fine.x-.42))))*smoothstep(.05,.35,rub)*step(.001,vHabit.x)*open;
float cut=smoothstep(.30,.85,wide.y)*.8+smoothstep(.45,.95,fine.y)*.35*smoothstep(.45,.7,wide.x);
cut*=vHabit.z;
if(vHabit.y>.5){
  bare=smoothstep(.25,.75,bare+cut*.55);
  base=mix(base,vec3(.40,.385,.365),bare*.85);
  rough=mix(rough,.30,bare); metal=mix(metal,1.,bare);
}else{
  base=mix(base,base*1.5+.012,bare*.55+cut*.35);
  rough+=.10*cut-.10*bare*(1.-metal);
}
// Dirt in the corners, dust on what faces up, old blood where it splashed.
float dusty=clamp((dirt*1.15+.20*smoothstep(.55,1.,up3.y)*smoothstep(.45,.75,wide.x))*vHabit.w*(.45+.9*fine.x)*(1.-.8*bare),0.,.75);
base=mix(base,vec3(.112,.098,.080)*(.6+.8*fine.x),dusty*.75);
rough=mix(rough,.95,dusty*.85); metal*=1.-.8*dusty; sheen*=1.-.75*dusty;
float gore=smoothstep(.42,.60,vWear.z*1.05+.55*(blot-.5))*step(.004,vWear.z);
// And what this player has just done with it, most of it at the far end.
float fresh=spill.x>.004?splashed(itemPoint*1000.,spill.x*(.38+.72*smoothstep(.10,.42,length(itemPoint)))):0.;
gore=max(gore,fresh); sheen*=1.-.5*fresh;
base=mix(base,mix(vec3(.060,.0060,.0045),vec3(.022,.004,.003),fine.x)*(1.+.7*fresh*spill.y),gore*.95);
rough=mix(rough,.34+.3*fine.x+fresh*(.30-.12*spill.y),gore); metal*=1.-gore;
base*=mix(1.,.72+.28*open,.8);
diffuseColor=vec4(base,diffuseColor.a);
`
const lens = `
if(${is('lens')}){
  // Coated glass: near black straight on, violet to green toward the rim.
  float face=clamp(dot(normalize(vViewPosition),normal),0.,1.);
  vec3 tint=mix(vec3(.35,1.05,.62),vec3(1.05,.42,1.25),smoothstep(.35,.95,face));
  vec3 bounced=around(ray,wp,.0);
  outgoingLight=vec3(.004,.005,.007)+bounced*tint*(.10+.8*pow(1.-face,4.))+reflectedLight.directSpecular;
  outgoingLight+=vCoat.rgb*.05*around(-ray*vec3(1.,-1.,1.),wp,.6)*face;
}
`

function patch(m: T.MeshStandardMaterial, clear: boolean) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, streetUniforms, {
      finishA: { value: table.map(([, a]) => vec(a)) },
      finishB: { value: table.map(([, , b]) => vec(b)) },
      grain: { value: grainTile() },
      indoors,
      cheek,
      spill: clean,
    })
    s.vertexShader = vertexHead + s.vertexShader.replace('#include <begin_vertex>', vertexBody)
    let f = s.fragmentShader
    const swap = (chunk: string, code: string) => (f = f.replace(`#include <${chunk}>`, code))
    swap('color_fragment', settle + paintwork)
    swap('roughnessmap_fragment', 'float roughnessFactor=clamp(rough,.045,1.);')
    swap('metalnessmap_fragment', 'float metalnessFactor=clamp(metal,0.,1.);')
    swap('normal_fragment_maps', 'normal=normalize(vTurn*normalize(up3+tilt-up3*dot(tilt,up3)));')
    swap(
      'aomap_fragment',
      `
      reflectedLight.indirectDiffuse*=open*open*.4+open*.6;
      float lit=mix(.35,1.,smoothstep(.05,.55,open));
      reflectedLight.directDiffuse*=lit;
      reflectedLight.directSpecular*=lit*sheen;
      // A street lamp glints on steel at night; it doesn't burn it white.
      reflectedLight.directSpecular/=1.+3.*roadNight*dot(reflectedLight.directSpecular,vec3(.333));
      `
    )
    swap(
      'opaque_fragment',
      `
      vec3 eye=normalize(vViewPosition);
      vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
      vec3 wp=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
      float nv=clamp(dot(eye,normal),0.,1.);
      {
        // The surroundings, blurred by the finish, by the usual fit to its lobe.
        vec4 k=roughnessFactor*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);
        float a4=min(k.x*k.x,exp2(-9.28*nv))*k.x+k.y;
        vec2 fit=vec2(-1.04,1.04)*a4+k.zw;
        vec3 f0=mix(vec3(.04),base*1.2+vec3(.075,.078,.082),metalnessFactor);
        float hidden=clamp(pow(nv+open,exp2(-6.*roughnessFactor))-1.+open,0.,1.);
        // Steel takes the light of the sky but little of its blue.
        vec3 mirror=around(ray,wp,roughnessFactor);
        // At night the far end of the street is no light at all, but the lamps
        // behind the player still find what faces them.
        if(indoors<.5) mirror+=vec3(.078,.076,.072)*roadNight*nv*nv*smoothstep(-.35,.25,dot(ray,normalize(cameraPosition-wp)));
        mirror=mix(mirror,dot(mirror,vec3(.2126,.7152,.0722))*vec3(1.03,1.,.96),.76*smoothstep(0.,.5,metalnessFactor));
        outgoingLight+=mirror*(f0*fit.x+fit.y)*hidden*sheen;
        #ifdef IN_HAND
        // What light the player's own coat and face throw back keeps the near
        // end of a dark gun from going black.
        if(indoors<.5) outgoingLight+=vec3(.215,.205,.19)*(min(base,vec3(.08))+.06)*nv*nv*open*smoothstep(.3,.9,up3.z);
        #endif
      }
      ${
        clear
          ? `
      // Bottle glass: what it mirrors stays, the rest shows through.
      float rim=pow(1.-nv,2.);
      vec3 mirrored=around(ray,wp,.05)*(.05+.9*pow(1.-nv,5.))+reflectedLight.directSpecular;
      if(${is('liquid')}){
        outgoingLight=vCoat.rgb*(.55*around(-eye*mat3(viewMatrix),wp,.8)+reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)+mirrored;
        diffuseColor.a=.80;
      }else{
        float film=clamp(dusty*1.2+gore,0.,.9);
        outgoingLight=mix(vCoat.rgb*(.35+.75*rim)*around(-eye*mat3(viewMatrix),wp,.7),outgoingLight,film)+mirrored;
        diffuseColor.a=clamp(.30+.55*rim+film+dot(mirrored,vec3(.3)),0.,1.);
      }`
          : lens
      }
      #include <opaque_fragment>
      `
    )
    s.fragmentShader = shared + f.replace('void main() {', fragmentHead + 'void main() {')
  }
  // Close to the lamp, and dimmed for it (src/darkness.ts).
  m.defines = { ...m.defines, HELD: '' }
  m.customProgramCacheKey = () => (clear ? 'arsenal-clear' : 'arsenal')
}
export const armoury = new T.MeshStandardMaterial({ roughness: 0.5, metalness: 0 })
patch(armoury, false)
/** The same finish on a material of its own that can thin out. */
export function thinned(m: T.MeshStandardMaterial) {
  const own = m.clone()
  own.transparent = true
  if (m === armoury) patch(own, false)
  return own
}
export const etched = new T.MeshStandardMaterial({ roughness: 0.1, metalness: 0, transparent: true, depthWrite: false })
patch(etched, true)
