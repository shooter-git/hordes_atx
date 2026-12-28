import { dropAfterUpload } from './device'
import * as T from 'three'
import { roomUniforms } from './roomLight'
import { paint, random, type Batch } from './mesh'

// One shared, mipmapped, 256² surface atlas. R is aggregate, G is mineral
// clouding, B is veining, A is fine grain. All channels are linear data.
let atlas: T.DataTexture | undefined
function grain() {
  if (atlas) return atlas
  const rnd = random(41933),
    n = 256,
    data = new Uint8Array(n * n * 4)
  const grid = Float32Array.from({ length: n * n }, rnd)
  function noise(x: number, y: number, k: number) {
    const u = (x * k) / n,
      v = (y * k) / n,
      i = Math.floor(u),
      j = Math.floor(v)
    const q = (a: number, b: number) => grid[(a % k) + (b % k) * n]
    const s = (u - i) ** 2 * (3 - 2 * (u - i)),
      t = (v - j) ** 2 * (3 - 2 * (v - j))
    return (
      ((1 - s) * q(i, j) + s * q(i + 1, j)) * (1 - t) + ((1 - s) * q(i, j + 1) + s * q(i + 1, j + 1)) * t
    )
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = 4 * (y * n + x)
      const cloud =
        0.49 * noise(x, y, 4) + 0.31 * noise(x, y, 8) + 0.13 * noise(x, y, 16) + 0.07 * noise(x, y, 32)
      data[i] = 255 * noise(x, y, 64)
      data[i + 1] = 255 * cloud
      data[i + 2] = 255 * Math.pow(Math.abs(Math.sin(Math.PI * ((x * 3 - y) / n + cloud * 2.7))), 16)
      data[i + 3] = 255 * grid[i / 4]
    }
  atlas = new T.DataTexture(data, n, n)
  atlas.wrapS = atlas.wrapT = T.RepeatWrapping
  atlas.generateMipmaps = true
  atlas.minFilter = T.LinearMipmapLinearFilter
  atlas.magFilter = T.LinearFilter
  atlas.needsUpdate = true
  return dropAfterUpload(atlas)
}

// Panels marked using spare UVs get a cool, luminous glass finish.
export function pane(g: Batch) {
  for (let j = g.uv.length - 48; j < g.uv.length; j += 2) g.uv[j] = -1
}

const varyings = 'varying vec3 lobbyPoint, lobbyEye; varying float lobbyGlass;\n'
const surface = /* glsl */ `
{
 vec3 p=lobbyPoint;
 vec2 edge=lobbySize.xy-abs(p.xz);
 float w=lobbySize.x,d=lobbySize.y,h=lobbySize.z,bay=lobbySize.w;
 float run=d*.8-1.;
 float base=1.8*clamp((-.2*d-p.z)/run,0.,1.);
 float above=max(0.,p.y-base);
 float endBase=step(p.z,0.)*1.8;
 float lampX=2.11+(w-2.24)*.5;
 float drop=h-p.y;
 float bayZ=abs(fract((p.z+d)/bay)-.5)*bay;
 vec3 N=transformDirectionByInverseViewMatrix(normal,viewMatrix);
 vec3 V=normalize(lobbyEye-p);
 bool horizontal=abs(N.y)>.72;
 bool floorFace=N.y>.72&&above<.12;
 vec2 uv=horizontal?p.xz:vec2(abs(N.x)>abs(N.z)?p.z:p.x,p.y);
 vec4 grit=texture2D(lobbyGrain,uv*.38);
 vec4 fine=texture2D(lobbyGrain,uv*1.55);
 vec2 footprint=fwidth(uv);
 float closeUp=1.-smoothstep(.018,.09,max(footprint.x,footprint.y));
 float speck=.16*(grit.r-.5)+.24*(fine.a-.5)+.18*(fine.g-.5);
 float finish=1.+speck+.42*(grit.g-.5);
 // Staggered masonry on exposed service walls, with softened joints.
 if(!horizontal&&lobbyBlock>.0&&min(edge.x,edge.y)<.02){
    vec2 block=uv*vec2(2.,4.)*lobbyBlock;
    block.x+=.5*mod(floor(block.y),2.);
    vec2 mortar=min(fract(block),1.-fract(block));
    float shade=smoothstep(.008,.039,mortar.x)*smoothstep(.012,.066,mortar.y);
    finish*=mix(1.,.54+.46*shade,closeUp);
 }
 float timber=lobbySurface.x, polish=lobbySurface.y, sky=lobbySurface.z;
 vec3 baseTint=diffuseColor.rgb;
 // How much of its light the room has left (src/roomLight.ts).
 vec3 lamp=lobbyLight*roomLamp;
 vec3 daylight=roomDay;
 vec3 bounce=vec3(.19,.2,.23)*roomRest.z+lamp*.19;
 // Contact gradients around architectural joints and the inside of each bay.
 float contact=.36+.64*smoothstep(.0,.44,above);
 if(horizontal)contact=.47+.53*smoothstep(.0,.85,min(edge.x,edge.y));
 else {
   contact*=.58+.42*smoothstep(.0,.42,drop);
   if(abs(N.x)>.76)contact*=.70+.30*smoothstep(.01,.25,.5*bay-bayZ);
 }
 float endDist=p.y-endBase-2.16;
 vec3 fixture=vec3(abs(p.x)-lampX,endDist*.62,edge.y);
 float sconce=1./(.27+dot(fixture,fixture)*1.65);
 float wash=exp2(-.55*pow(abs(abs(p.x)-.52*w),2.)-.25*bayZ*bayZ);
 float wall=exp2(-.41*edge.x*edge.x-.72*bayZ*bayZ);
 float fan=exp2(-1.25*bayZ*bayZ/(.18+max(0.,drop)*.35));
 vec3 irradiance=bounce+lamp*(sconce*.81+.38*wash+.82*wall*fan);
 irradiance+=daylight*sky*(.058+.55*wall);
 vec3 sheen=vec3(0.);
 if(horizontal&&drop<.7){
   irradiance=vec3(.21,.22,.24)*roomRest.z+lamp*(.3+1.24*wash+.38*wall);
   irradiance*=.55+.45*smoothstep(.02,.42,bay*.5-bayZ);
 }else if(floorFace){
   // Occlusion at risers and grazing light on the tread lip.
   float tread=(p.z+.2*d)*10./run;
   float up=fract(tread);
   if(tread<0.&&tread>-10.&&lobbySurface.w<.5)
     contact*=.53+.47*smoothstep(.0,.3,up);
   float band=abs(fract((p.z+.48*p.x)/bay)-.5);
   float shaft=smoothstep(.065,.102,band)*(1.-smoothstep(.30,.42,band));
   irradiance+=daylight*sky*shaft*max(0.,1.-edge.x*.117)*.78;
   irradiance+=lamp*(.065+.31*wash);
   finish-=polish*(.26*grit.b+.07*fine.b);
   if(timber>.5&&(p.y<.004||p.y>.018)){
      vec2 planks=vec2(p.x*5.,p.z*.58+floor(p.x*5.)*.323);
      vec2 seam=min(fract(planks),1.-fract(planks));
      float joint=min(smoothstep(.0,.027,seam.x),smoothstep(.0,.004,seam.y));
      finish*=mix(1.,.72+.28*joint,closeUp);
      finish+=.095*sin(27.*p.x+grit.g*7.)+.14*(fine.r-.5);
   }
   // Intersect the reflected eye ray with the local room envelope. Broaden
   // the practicals and break the reflected strips with the finish grain.
   vec3 ray=vec3(-V.x,max(.025,abs(V.y)),-V.z);
   ray.xz+=(grit.rg-.5)*(.035-.018*polish);
   vec2 bounds=(lobbySize.xy-sign(ray.xz)*p.xz)/max(abs(ray.xz),vec2(.0001));
   float t=min(min(bounds.x,bounds.y),drop/ray.y);
   vec3 q=p+ray*t;
   float rz=abs(fract((q.z+d)/bay)-.5);
   float source=0.;
   if(q.y>h-.07){
      float dx=abs(q.x)-w*.52;
      source=exp2(-dx*dx*1.91-8.*rz*rz);
      if(h>10.)source=1.-smoothstep(.3*w,.56*w,length(q.xz));
   }else if(bounds.y<bounds.x){
      float dy=q.y-step(q.z,0.)*1.8;
      float dx=abs(q.x)-lampX;
      source=exp2(-dx*dx*3.-(dy-2.16)*(dy-2.16));
      dx=abs(q.x)-1.66;
      source+=.64*exp2(-dx*dx*4.-(dy-1.6)*(dy-1.6)*.38);
   }else{
      source=sky*(1.-smoothstep(.34,.49,rz))*max(0.,1.-abs(q.y-2.3)*.34);
   }
   sheen+=mix(lamp,daylight,.26)*source*(.09+.34*polish)*(.36+.64*grit.g)*(1.-.76*ray.y);
 }
 // Recessed windows admit diffuse skylight; diagonal streaks and a low
 // skyline break up the reflection without rendering the outdoor scene.
 if(lobbyGlass>.5){
   float zd=abs(fract((p.z+d)/bay)-.5);
   float phase=floor(uv.x*1.74+V.z*1.8);
   float skyline=1.0+1.37*fract(sin(phase*17.475)*1523.2);
   float glow=smoothstep(.72,3.6,above+.39*grit.g);
   glow*=.41+.59*smoothstep(skyline-.04,skyline+.04,above+V.y*.3);
   float shade=1.-smoothstep(.24,.45,zd);
   float streak=pow(abs(sin(2.4*p.z+.94*p.y+V.z)),12.);
   sheen+=(roomPane*(.07+.75*glow+.16*streak)+roomStreet*(1.-smoothstep(.5,2.8,above+.5*grit.g)))*(.43+.57*shade);
 }
 // The sign over each door, on its battery.
 vec3 toSign=vec3(p.x,p.y-3.1-step(p.z,0.)*1.8,edge.y-.5);
 irradiance+=vec3(1.,.05,.025)*roomRest.x*1.25/(1.+.62*dot(toSign,toSign));
 float rim=1.-abs(dot(N,V));
 vec3 ambient=baseTint*irradiance*(.78+.22*abs(N.y));
 // What a dark room gives back beyond its due (src/roomLight.ts), it gives
 // close by: the wall at the far end stays behind whoever stands before it.
 float gain=mix(roomRest.y,min(roomRest.y,.7),smoothstep(3.5,11.,length(lobbyEye-p)));
 outgoingLight=(outgoingLight*gain+ambient)*contact*finish+sheen;
 outgoingLight+=lamp*(.019*rim*rim+.023*sconce+.028*wall);
}
`

export function roomFinish(w: number, d: number, h: number, bay: number, light: number, style: string) {
  const material = paint.clone()
  const timber = style === 'stacks' || style === 'residence'
  const polished = /^(tower|rotunda|museum|gallery)$/.test(style)
  const sky = /^(tower|rotunda|workshop|residence)$/.test(style)
  material.roughness = polished ? 0.46 : 0.67
  material.customProgramCacheKey = () => 'interior-finish-v4'
  material.onBeforeCompile = (s) => {
    s.uniforms.lobbyBlock = {
      value: style === 'workshop' ? 1.6 : /^(garage|detention)$/.test(style) ? 1 : 0,
    }
    Object.assign(s.uniforms, roomUniforms)
    s.uniforms.lobbyGrain = { value: grain() }
    s.uniforms.lobbySize = { value: new T.Vector4(w, d, h, bay) }
    s.uniforms.lobbyLight = { value: new T.Color(light) }
    s.uniforms.lobbySurface = {
      value: new T.Vector4(
        +timber,
        polished ? 1 : timber ? 0.47 : 0.18,
        sky ? 1 : 0.13,
        +(style === 'garage')
      ),
    }
    s.vertexShader =
      varyings +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
     #include <begin_vertex>
     lobbyPoint=position;
     lobbyEye=cameraPosition-modelMatrix[3].xyz;
     lobbyGlass=step(1.,-uv.x);
   `
      )
    s.fragmentShader =
      varyings +
      'uniform float lobbyBlock; uniform sampler2D lobbyGrain; uniform vec4 lobbySize, lobbySurface; uniform vec3 lobbyLight,roomLamp,roomDay,roomPane,roomStreet,roomRest;\n' +
      s.fragmentShader.replace('#include <opaque_fragment>', surface + '\n#include <opaque_fragment>')
  }
  return material
}

// Bake soft contact onto trim, the backs of shelving and perimeter tiles
// once per build. The fragment pass handles contact inside the larger faces.
export function bakeDetails(g: Batch, w: number, d: number, h: number, bay: number) {
  for (let i = 0; i < g.pos.length; i += 3) {
    const x = Math.abs(g.pos[i]),
      z = g.pos[i + 2],
      y = g.pos[i + 1]
    const wall = w - x,
      end = d - Math.abs(z)
    const joint = Math.abs((z + d) / bay - Math.round((z + d) / bay)) * bay
    const seam = Math.max(0, 1 - joint / 0.31) * Math.max(0, 1 - Math.abs(wall) / 0.34)
    const recess = Math.max(0, 1 - Math.abs(wall) / 0.21)
    const edge = Math.max(0, 1 - Math.abs(Math.min(end, wall)) / 0.51)
    const ao = (1 - 0.18 * seam) * (1 - 0.13 * recess) * (1 - 0.18 * edge) * (y >= h - 0.04 ? 0.81 : 1)
    g.rgb[i] *= ao
    g.rgb[i + 1] *= ao
    g.rgb[i + 2] *= ao
  }
}
