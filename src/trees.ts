import { treeRuns } from './visibleRuns'
import type { StreetVisibility } from './streetVisibility'
import {isDrive} from './southCongress'
import * as T from 'three'
import {random,hash, type Batch} from './mesh'
import type {City} from './city'
import {inLane} from './clearance'
import type {Point,Road,World} from './world'
import { finish, weather } from './weathering'
import { skyUniforms, veil } from './skyLight'

// Four sprays share one sheet (pipeline/surfaces/make.py): live oak, cedar
// elm, crape myrtle, and leaves on the ground. Alpha test writes depth so
// windy cards can overlap freely without per-frame sorting. An empty texel
// stands in until the sheet arrives, and wherever nothing is drawn.
const empty=new T.DataTexture(new Uint8Array(4),1,1)
empty.colorSpace=T.SRGBColorSpace
empty.needsUpdate=true
export const leafSheet={value:empty as T.Texture}
export function loadLeaves(sheet:T.Texture){
  leafSheet.value=sheet
}
// The kind rides above the brightness, which never reaches this step.
const kindStep=8
type Kind=0|1|2
const breeze={value:0}
let foliage:T.MeshLambertMaterial|undefined
// Cards turn about their centres to face whoever draws them: the eye, or the
// sun when it draws the shadows.
const cardPlace=`
        vec2 p=position.xy*abs(spread.xy);
        float tilt=spread.z + .018*sin(wind*1.8+branch.w);
        vec2 q=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*p;
        vec3 center=branch.xyz;
        center.x+=min(1.,abs(spread.y)*.31)*(.074*sin(wind*1.05+center.x*.14+center.z*.2)+.025*sin(wind*2.+branch.w));
        vec3 transformed=center+vec3(vec4(q,0.,0.)*viewMatrix);
      `
const cardUv=`
        float leafKind=floor(spread.w/${kindStep}.);
        vec2 leafAt=spread.x<0.?vec2(1.-uv.x,uv.y):uv;
        vLeaf=(vec2(mod(leafKind,2.),floor(leafKind*.5))+vec2(.008)+.984*vec2(leafAt.x,1.-leafAt.y))*.5;`
// Thin leaves average away in the smaller mips and a far crown would go
// bald. Lift the cut-out by the level being read.
// The sheet is this module's own sampler, not the material's map: the shadow
// pass copies a map onto its material, and leaves and limbs share one there.
const cardAlpha=`
        vec4 spray=texture2D(leafSheet,vLeaf);
        vec2 leafTexel=vLeaf*vec2(textureSize(leafSheet,0));
        float leafLevel=max(0.,.5*log2(max(dot(dFdx(leafTexel),dFdx(leafTexel)),dot(dFdy(leafTexel),dFdy(leafTexel)))));
        if(spray.a*(1.+.34*leafLevel)<.42)discard;`
const limbFrame=`
      vec3 axis=normalize(tip-base.xyz);
      vec3 right=normalize(cross(axis,vec3(0.,0.,1.)));
      frame=mat3(right,axis,cross(right,axis));`
// Limbs and leaves differ only by which attributes their geometry has: a card
// has no tip. With the fine detail on they share one program, to save
// compiling two. Without it each gets its own half, because a software
// renderer would pay for both.
function wooded(kind:'limb'|'leaf'){
  const m=finish(new T.MeshLambertMaterial({side:T.DoubleSide}))
  const shared=()=>'FINE_DETAIL' in (m.defines??{})
  m.customProgramCacheKey=()=>'tree-2'+(shared()?'whole':kind)
  m.onBeforeCompile=s=>{
    const limb=(test:string)=>shared()?`bool limb=${test};`:`const bool limb=${kind==='limb'};`
    s.uniforms.wind=breeze
    s.uniforms.hazeSun=skyUniforms.hazeSun
    s.uniforms.hazeGlow=skyUniforms.hazeGlow
    s.uniforms.leafSheet=leafSheet
    s.uniforms.weatherMap=weather
    s.vertexShader=veil+`uniform float wind; attribute vec4 branch,spread,base; attribute vec3 tip,color;
      varying vec3 vTint; varying vec2 vLeaf,barkUV;\n`+s.vertexShader
      .replace('#include <uv_vertex>',`#include <uv_vertex>
        ${limb('dot(tip,tip)>0.')}
        mat3 frame=mat3(1.);
        if(limb)vLeaf=vec2(-9.);
        else{${cardUv}}`)
      .replace('#include <beginnormal_vertex>',`
        vec3 objectNormal;
        if(limb){${limbFrame}
          objectNormal=frame*normal;
        }else{
          // Keep the sunlit side of the crown on the same branches as the eye turns.
          float direction=abs(branch.w);
          vec3 slope=vec3(.72*sin(direction),.7,.72*cos(direction));
          objectNormal=normalize(slope+vec3(vec4(position.xy*.62,.24,0.)*viewMatrix));
        }
      `)
      .replace('#include <begin_vertex>',`${cardPlace}
        if(limb){
          barkUV=vec2(uv.x*6.283185*base.w+base.x,uv.y*length(tip-base.xyz)+base.y);
          transformed=mix(base.xyz,tip,position.y+.5)+frame*vec3(position.x,0.,position.z)*base.w;
        }else barkUV=vec2(0.);`)
      .replace('#include <shadowmap_vertex>',`
        #ifdef USE_SHADOWMAP
          // A card facing the eye cuts straight through the same card facing
          // the sun. Ask for the shade of each spray as a whole, from outside
          // its own crown, so that only other trees and walls darken it.
          if(!limb)worldPosition.xyz=center+normalize(vec3(hazeSun.x,abs(hazeSun.y)+.02,hazeSun.z))*abs(spread.y)*1.7;
        #endif
        #include <shadowmap_vertex>`)
      .replace('#include <color_vertex>',`
        #include <color_vertex>
        if(limb)vTint=color;
        else{
          // A signed height distinguishes cool narrow crowns from broad oaks.
          // The lower leaf sprays stay darker inside the crown.
          vec3 tone=spread.y<0.?vec3(.93,.98,1.02):vec3(1.);
          if(branch.w<0.)tone*=vec3(.9,.95,1.02);
          vTint=tone*mod(spread.w,${kindStep}.)*(.88+.3*position.y);
        }
      `)
    s.fragmentShader='varying vec3 vTint; varying vec2 vLeaf,barkUV; uniform sampler2D leafSheet,weatherMap;\n'+s.fragmentShader
      .replace('#include <map_fragment>',`
      #include <map_fragment>
      ${limb('vLeaf.x<-1.')}
      diffuseColor.rgb*=vTint;
      if(limb){
        // Blocky plates split by furrows along the grain, grey lichen where the
        // rain runs. Both come from the shared mask, so mips keep them quiet.
        float furrow=texture2D(weatherMap,barkUV*vec2(1.9,.42)).g;
        vec3 fleck=vec3(.5);
        #ifdef FINE_DETAIL
        furrow=furrow*.6+texture2D(weatherMap,barkUV*vec2(5.3,1.5)).g*.4;
        fleck=texture2D(weatherMap,barkUV*vec2(.9,.5)).rgb;
        #endif
        float deep=smoothstep(.56,.4,furrow);
        diffuseColor.rgb*=1.12-.62*deep+.5*(fleck.r-.5);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.2,.17),smoothstep(.6,.8,fleck.g)*.35);
      }else{
        ${cardAlpha}
        diffuseColor.rgb*=spray.rgb;
      }
    `)
      .replace('#include <opaque_fragment>',`
      // Looking up into a crown against the sun, the leaves glow.
      #if NUM_DIR_LIGHTS > 0 && defined(FINE_DETAIL)
        if(!limb){
          float through=max(0.,dot(normalize(vViewPosition),-directionalLights[0].direction));
          outgoingLight+=diffuseColor.rgb*vec3(1.06,1.1,.5)*directionalLights[0].color*(through*through*through)*.16;
        }
      #endif
      // To a thermal camera (src/heatShade.ts) leaves are as cool as the air, and bark hardly warmer: a trunk is as tall as somebody standing.
      if(heatOn.x>0.)heat=heatFar(limb?heatOn.z-.02+.04*(.4-diffuseColor.g):mix(heatOn.w,heatOn.z,.55)+.34*(.24-sqrt(diffuseColor.g))+.02*normal.y,length(vViewPosition));
      #include <opaque_fragment>`)
  }
  return m
}
const bark=wooded('limb')
function leaves(){
  if(foliage)return foliage
  foliage=wooded('leaf')
  foliage.onBeforeRender=()=>{breeze.value=performance.now()*.001}
  return foliage
}
const up=new T.Vector3(0,1,0)
const segment=new T.CylinderGeometry(.57,1,1,6,1,true)
const plane=new T.PlaneGeometry()
function instances(source:T.BufferGeometry){
  const g=new T.InstancedBufferGeometry()
  g.index=source.index?.clone()??null
  for(const [key,attr]of Object.entries(source.attributes))g.setAttribute(key,attr.clone())
  return g
}

const runs=new WeakMap<T.Group,ReturnType<typeof treeRuns>>()
export function cullGrove(group:T.Group,view?:StreetVisibility) {
  runs.get(group)?.select(view)
}

type TreePoint = Point | [number,number,number,number,number]
// Flight and rendering use the same seeded dimensions when there is no scan.
function dimensions(point:TreePoint,rng:()=>number){
  const surveyed=point.length===5
  const tall=surveyed ? point[3]/point[2]<.274 : rng()<.22
  const h=surveyed ? point[2]*.93 : 4.7+rng()*5.9
  const w=surveyed ? point[3] : h*(tall?.225:.353)
  return {tall,h,w}
}
export function treePost(point:TreePoint){
  const [x,z]=point
  const {h,w}=dimensions(point,random(hash(x+','+z)))
  return {x,z,r:point.length===5?Math.min(.35,Math.max(.14,point[2]*.035)):.25,h,w}
}

// Live oaks hold their leaves through December, cedar elms have turned and
// crape myrtles are nearly done. The survey has heights and spreads but no
// species, so this follows habit: narrow crowns are elms, a few small ones
// myrtles, and the broad crowns that make Austin's streets live oaks.
export function treeKind(point:TreePoint,tall:boolean,h:number):Kind{
  const pick=(hash(point[1]+','+point[0])%997)/997
  if(h<5.4&&pick<.34)return 2
  return pick>(tall?.45:.78)?1:0
}
const barks=[[0x5d544a,0x4d453d],[0x6f665b,0x5f564c],[0xa3917c,0x8d7a67]]
// Where grove() ends the first length of a surveyed trunk, and its shade. It
// draws the same numbers in the same order.
export function trunkFork(point:TreePoint){
  const rng=random(hash(point[0]+','+point[1])),{tall,h}=dimensions(point,rng)
  rng()
  const y=h*(.26+.14*rng()),bow=.093*h
  const x=bow*(rng()-.5),z=bow*(rng()-.5)
  rng();rng()
  const tone=barks[treeKind(point,tall,h)][rng()<.5?0:1]
  return {x,y,z,tone,light:.47+.48*rng()}
}

// 10 tapered, open-ended six-sided limbs and 15 canopy cards per tree.
// Instance attributes live on each cell's disposable geometry.
export function grove(points:TreePoint[],ground:(x:number,z:number)=>number,distant=false):T.Group {
  const group=new T.Group()
  if(!points.length)return group
  const spans:number[]=[],branches:number[]=[],ends:number[]=[],starts:number[]=[],colors:number[]=[]
  const bounds=new T.Box3()
  const limb=(a:T.Vector3,b:T.Vector3,r:number,tint:T.Color)=>{
    starts.push(a.x,a.y,a.z,r)
    ends.push(b.x,b.y,b.z)
    colors.push(tint.r,tint.g,tint.b)
  }
  let padding=9
  for(const point of points){
    const [x,z]=point
    const seed=hash(x+','+z)
    const rng=random(seed)
    const surveyed=point.length===5
    const {tall,h,w}=dimensions(point,rng)
    if(surveyed)padding=Math.max(padding,h*.6,w*2.7)
    const y=ground(x,z), twist=rng()*Math.PI*2
    const split=surveyed? .26+.14*rng():.334
    const bow=surveyed? .093*h:.29
    const root=new T.Vector3(x,y-.7,z)
    const middle=new T.Vector3(x+bow*(rng()-.5),y+h*split,z+bow*(rng()-.5))
    const crown=middle.clone().add(new T.Vector3(.54*rng()-.27,h*(.638-split),.54*rng()-.27))
    const kind=treeKind(point,tall,h)
    const tone=new T.Color(barks[kind][rng()<.5?0:1])
    if(surveyed)tone.multiplyScalar(.47+.48*rng())
    const trunk=(surveyed ? .018:.014)*h+.061*rng()
    if(distant)limb(root,crown,1.45*trunk,tone)
    else{
      limb(root,middle,1.47*trunk,tone)
      limb(middle,crown,trunk,tone)
    }
    const tint=surveyed ? .63+.42*rng():.72+.52*rng()
    const cool=seed%7<3
    function card(v:T.Vector3,scale:number,light:number){
      // Keep even the bottom corner of a rotating leaf spray above head height.
      const center=surveyed?Math.max(v.y,ground(v.x,v.z)+2.35+scale*(tall?.82:.75)):v.y
      // The phase tracks the outward direction of the branch in plan.
      // Its sign identifies cooler crowns without an extra attribute.
      const angle=2*Math.PI+Math.atan2(v.x-x,v.z-z)+.42*(rng()-.5)
      branches.push(v.x,center,v.z,cool?-angle:angle)
      spans.push(scale*(rng()>.5?1:-1),scale*(.74+rng()*.35)*(tall?-1.17:1.),rng()*1.4-.7,kind*kindStep+Math.min(3,tint*light*(.9+.34*rng())))
    }
    for(let j=0;j<(distant?0:4);j++){
      const a=twist+j*1.57+.4*rng()
      const reach=w*(.74+.46*rng())
      const dx=Math.sin(a)*reach,dz=Math.cos(a)*reach
      const start=middle.clone().lerp(crown,j*.151)
      const elbow=start.clone().add(new T.Vector3(dx*.49,h*(.097+rng()*.124),dz*.49))
      const tip=elbow.clone().add(new T.Vector3(dx*.35+dz*.19,h*(.1+rng()*.12),dz*.35-dx*.19))
      limb(start,elbow,trunk*.77,tone)
      limb(elbow,tip,trunk*.45,tone)
      card(tip,w*1.32,.84)
      card(tip.clone().add(new T.Vector3(-dz*.54,h*.1,dx*.54)),w*1.39,.99)
      card(tip.clone().lerp(crown,.61).addScaledVector(up,.112*h),w*1.54,1.15)
    }
    for(let k=0;k<3;k++){
      const a=twist+k*2.09
      const top=crown.clone().add(new T.Vector3(Math.cos(a)*w*.43,h*((distant?.045:.18)+.045*k),Math.sin(a)*w*.43))
      card(top,distant?w*2:w*1.38,distant?.96:1.31)
    }
    bounds.expandByPoint(root);bounds.expandByPoint(crown)
  }
  const wood=instances(segment), leaf=instances(plane)
  wood.instanceCount=starts.length/4;leaf.instanceCount=spans.length/4
  const inst=(list:number[],n:number)=>new T.InstancedBufferAttribute(new Float32Array(list),n)
  wood.setAttribute('base',inst(starts,4)).setAttribute('tip',inst(ends,3)).setAttribute('color',inst(colors,3))
  leaf.setAttribute('branch',inst(branches,4)).setAttribute('spread',inst(spans,4))
  const sphere=bounds.expandByScalar(padding).getBoundingSphere(new T.Sphere())
  wood.boundingSphere=sphere
  leaf.boundingSphere=sphere.clone()
  if(!distant)runs.set(group,treeRuns(wood,leaf,points.length))
  const trunk=new T.Mesh(wood,bark), canopy=new T.Mesh(leaf,leaves())
  trunk.receiveShadow=canopy.receiveShadow=true
  if(!distant){
    trunk.customDepthMaterial=canopy.customDepthMaterial=treeShade()
    casts(trunk)
    casts(canopy)
  }
  group.add(trunk,canopy)
  return group
}
// Trees shade the street from High up. Phones redraw their cached sun map as
// the player walks, and keep the crown shade baked into the ground instead.
let shading=true
export function treeShadows(on:boolean,city?:T.Object3D){
  if(on===shading)return
  shading=on
  city?.traverse(o=>{if(o.userData.treeShade)o.castShadow=on})
}
// The sun needs one flat strip per limb, and only the trees near the light's
// view. The renderer reads both counts just after this call.
function casts(mesh:T.Mesh<T.InstancedBufferGeometry>){
  mesh.userData.treeShade=true
  mesh.castShadow=shading
  let all=0
  mesh.onBeforeShadow=()=>{
    const g=mesh.geometry
    all=g.instanceCount
    g.instanceCount=Math.min(all,g.userData.lit??all)
    g.setDrawRange(0,6)
  }
  mesh.onAfterShadow=()=>{
    mesh.geometry.instanceCount=all
    mesh.geometry.setDrawRange(0,Infinity)
  }
}
// Limbs and leaves as the sun sees them, in one program: a card has no tip.
let shade:T.MeshDepthMaterial|undefined
function treeShade(){
  if(shade)return shade
  shade=new T.MeshDepthMaterial()
  shade.customProgramCacheKey=()=>'tree-shade'
  shade.onBeforeCompile=s=>{
    s.uniforms.wind=breeze
    s.uniforms.leafSheet=leafSheet
    s.vertexShader='uniform float wind; attribute vec4 branch,spread,base; attribute vec3 tip; varying vec2 vLeaf;\n'+s.vertexShader
      .replace('#include <begin_vertex>',`${cardPlace}
        ${cardUv}
        if(dot(tip,tip)>0.){
          // The first face of the tube, turned to stand square to the sun.
          vec3 sunward=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);
          vec3 across=normalize(cross(tip-base.xyz,sunward)+vec3(1e-5));
          transformed=mix(base.xyz,tip,position.y+.5)+across*(uv.x<.08?-1.:1.)*(.785-.43*position.y)*base.w;
          vLeaf=vec2(-9.);
        }`)
    s.fragmentShader='varying vec2 vLeaf; uniform sampler2D leafSheet;\n'+s.fragmentShader.replace('#include <map_fragment>',`
        if(vLeaf.x>-1.){${cardAlpha}
        }`)
  }
  return shade
}
// Inferred planting is confined to a few conspicuously bare approach roads.
// The existing tree inventory takes precedence over these visual accents.
export function boulevard(r:Road) {
  if(r.foot||r.bridge!=null)return false
  const street=r.name??''
  return /^(ROBERT DEDMAN DR|E 20TH ST|S CONGRESS AVE|S 1ST ST|[EW] RIVERSIDE DR)$/.test(street)
    || (street==='RED RIVER ST'&&r.p[0][1]<-370)
}

// Keep these new trunks out of driving lanes, walks, doorways, shore
// and nearby buildings. Reserve across cells before streaming so
// the result doesn't depend on the order the player approaches the district.
export function streetTrees(world:World,city:City):Point[]{
  const walkMap={...world,roads:[...(world.sidewalks??[]),...world.roads.filter(r=>r.foot)]
    .map(r=>({...r,foot:false,w:r.w+1.02}))}
  const points:Point[]=[]
  const planted=new Map<number,Point[]>()
  function mark(p:Point){
    const i=Math.floor(p[0]/8),j=Math.floor(p[1]/8)
    const k=4096*i+j
    if(!planted.has(k))planted.set(k,[])
    planted.get(k)!.push(p)
  }
  for(const p of world.trees??[])mark(p)
  function clear(x:number,z:number){
    if(isDrive(x,z,1.14)||city.blocked(x,z,2.75)||city.water(x,z)||inLane(walkMap,x,z))return false
    for(const a of city.access)if((a.door.x-x)**2+(a.door.z-z)**2<20)return false
    for(let i=Math.floor(x/8)-1;i<=Math.floor(x/8)+1;i++)
      for(let j=Math.floor(z/8)-1;j<=Math.floor(z/8)+1;j++)
        for(const [a,b] of planted.get(4096*i+j)??[])if((a-x)**2+(b-z)**2<45)return false
    for(const a of [-1.24,0,1.24])
      for(const b of [-1.24,0,1.24])if(inLane(world,x+a,z+b))return false
    return true
  }
  for(const r of world.roads){
    if(!boulevard(r))continue
    for(let i=1;i<r.p.length;i++){
      const [x,z]=r.p[i-1],[X,Z]=r.p[i]
      const d=Math.hypot(X-x,Z-z)
      if(d<24)continue
      const u=(X-x)/d,v=(Z-z)/d
      for(const side of [-1,1]){
        const rng=random(hash(x+','+z+','+side))
        for(let a=8+rng()*9;a<d-9;a+=11+rng()*6){
          for(const offset of [2.32+rng()*.68,4.8+rng()*1.85,8+rng()*1.9]){
            const b=(r.w*.5+offset)*side
            const px=x+u*a+v*b,pz=z+v*a-u*b
            if(!clear(px,pz))continue
            const point:Point=[px,pz]
            mark(point)
            points.push(point)
            break
          }
        }
      }
    }
  }
  return points
}

// Dark mulch at the trunk with a small asymmetric clump of blue-green
// sword-shaped leaves. Two triangles per folded leaf, no extra materials.
export function beds(points:Point[],ground:(x:number,z:number)=>number,batch:Batch) {
  for(const [x,z] of points){
    const rng=random(hash('bed'+x+','+z))
    const r=.69+.35*rng()
    const center=batch.pos.length/3
    batch.vertex(x,ground(x,z)+.093,z,0x352d23)
    for(let i=0;i<12;i++){
      const t=i*Math.PI/6,dx=x+Math.cos(t)*r,dz=z+Math.sin(t)*r
      batch.vertex(dx,ground(dx,dz)+.047,dz,rng()<.6?0x71604a:0x665440)
      batch.idx.push(center,center+(i+1)%12+1,center+i+1)
    }
    const spin=rng()*Math.PI*2
    const count=Math.floor(1+rng()*4)
    for(let j=0;j<count;j++){
      const phi=spin+j*1.87
      const px=x+Math.cos(phi)*r*.65,pz=z+Math.sin(phi)*r*.65
      const y=ground(px,pz)+.071,h=.27+rng()*.43
      const colors=rng()<.4?[0x658765,0x889961,0x597546]:[0x718a78,0x96aa8d,0x486351]
      for(let k=0;k<11;k++){
        const a=k*2.39996+phi,u=Math.sin(a),v=Math.cos(a)
        const reach=(.78-.054*k)*h,peak=(.39+.061*k)*h
        const w=.063*h+.022
        batch.quad([px-u*.024,y-.035,pz-v*.024],
          [px+u*reach*.4+v*w,y+peak*.36,pz+v*reach*.4-u*w],
          [px+u*reach,y+peak,pz+v*reach],
          [px+u*reach*.4-v*w,y+peak*.36,pz+v*reach*.4+u*w],colors[k%3],1,1,.41)
      }
    }
  }
}

// The small plants share the crown atlas and vertex format. One draw per
// occupied detail cell, without an artificial stem through each clump.
export class Planting {
  private branches:number[]=[]
  private spans:number[]=[]
  private bounds=new T.Box3()
  shrub([x,y,z]:[number,number,number],radius:number,height:number) {
    const rng=random(hash(x+','+z))
    const phase=rng()*Math.PI*2
    const tint=.58+rng()*.47,cool=rng()<.27
    for(let i=0;i<6;i++){
      const a=phase+i*2.4,top=i===5
      const d=top?0:radius*(.35+.36*rng())
      const w=radius*(1.21+.48*rng())
      const h=height*(top?1:.57+.36*rng())
      const u=x+d*Math.cos(a),v=z+d*Math.sin(a)
      this.branches.push(u,y+.43*h,v,(cool?-1:1)*(a+1))
      this.spans.push(i%2?w:-w,h,rng()*.67-.335,tint*(top?1.28:.78+.24*rng()))
      this.bounds.expandByPoint(new T.Vector3(u,y,v))
    }
  }
  attach(group:T.Group) {
    if(!this.spans.length)return
    const leaf=instances(plane)
    leaf.instanceCount=this.spans.length/4
    leaf.setAttribute('branch',new T.InstancedBufferAttribute(new Float32Array(this.branches),4))
    leaf.setAttribute('spread',new T.InstancedBufferAttribute(new Float32Array(this.spans),4))
    leaf.boundingSphere=this.bounds.expandByScalar(1.32).getBoundingSphere(new T.Sphere())
    const mesh=new T.Mesh(leaf,leaves())
    mesh.receiveShadow=true
    group.add(mesh)
  }
}
