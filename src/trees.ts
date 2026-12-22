import { treeRuns } from './visibleRuns'
import type { StreetVisibility } from './streetVisibility'
import {isDrive} from './southCongress'
import * as T from 'three'
import {random,hash, type Batch} from './mesh'
import type {City} from './city'
import {inLane} from './clearance'
import type {Point,Road,World} from './world'

// A single leaf spray with fine branchlets and irregular clusters. Alpha test
// writes depth so windy cards can overlap freely without per-frame sorting.
function spray(){
  const c=document.createElement('canvas')
  c.width=c.height=256
  const ctx=c.getContext('2d')!
  const rnd=random(88061)
  // Taper each shoot into alternating side twigs. Leave wide enough gaps
  // around the edges to survive the mip levels used across the street.
  const twig=(x:number,y:number,u:number,v:number,width:number)=>{
    ctx.strokeStyle='#63513d'
    ctx.lineWidth=width
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.quadraticCurveTo((x+u)*.5+6,(y+v)*.5+8,u,v)
    ctx.stroke()
  }
  for(let j=0;j<13;j++){
    const a=j*2.4+.27*rnd()
    const dx=Math.cos(a)*(70+37*rnd())
    const dy=Math.sin(a)*(65+30*rnd())-26
    twig(126,156,126+dx,156+dy,1.7)
    for(let k=1;k<=5;k++){
      const t=(k+.45*rnd())*.189
      const fork=(k%2?1:-1)*(.08+.2*rnd())
      const x=126+t*dx+dy*fork,y=156+t*dy-dx*fork-6
      twig(126+dx*(t-.21),156+dy*(t-.21),x,y,.88)
      const size=12+11*rnd()
      const light=66+(165-y)*.24+55*rnd()
      for(let n=0;n<47;n++){
        const angle=rnd()*Math.PI*2,r=size*Math.sqrt(rnd())
        const u=x+r*Math.cos(angle),v=y+r*Math.sin(angle)*.82
        if(u<7||u>249||v<7||v>249)continue
        const value=Math.floor(light+47*rnd()-1.5*(v-y))
        const red=Math.floor(.78*value+18*rnd()),blue=Math.floor(.44*value+7*rnd())
        ctx.fillStyle='rgb('+red+','+value+','+blue+')'
        ctx.beginPath()
        ctx.ellipse(u,v,3+3.3*rnd(),1.4+1.5*rnd(),angle+rnd()-.5,0,Math.PI*2)
        ctx.fill()
      }
    }
  }
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  return map
}
const breeze={value:0}
let foliage:T.MeshLambertMaterial|undefined
function leaves(){
  if(foliage)return foliage
  foliage=new T.MeshLambertMaterial({map:spray(),alphaTest:.38,side:T.DoubleSide})
  foliage.onBeforeRender=()=>{breeze.value=performance.now()*.001}
  foliage.onBeforeCompile=s=>{
    s.uniforms.wind=breeze
    s.vertexShader='uniform float wind; attribute vec4 branch; attribute vec4 spread;\n'+s.vertexShader
      .replace('#include <beginnormal_vertex>',`
        // Keep the sunlit side of the crown on the same branches as the eye turns.
        float direction=abs(branch.w);
        vec3 slope=vec3(.55*sin(direction),.84,.55*cos(direction));
        vec3 objectNormal=normalize(slope+vec3(vec4(position.xy*.78,.28,0.)*viewMatrix));
      `)
      .replace('#include <begin_vertex>',`
        vec2 p=position.xy*abs(spread.xy);
        float tilt=spread.z + .018*sin(wind*1.8+branch.w);
        vec2 q=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*p;
        vec3 center=branch.xyz;
        center.x+=min(1.,abs(spread.y)*.31)*(.074*sin(wind*1.05+center.x*.14+center.z*.2)+.025*sin(wind*2.+branch.w));
        vec3 transformed=center+vec3(vec4(q,0.,0.)*viewMatrix);
      `)
      .replace('#include <uv_vertex>',`
        #include <uv_vertex>
        if(spread.x<0.) vMapUv.x=1.-vMapUv.x;
      `)
      .replace('#include <color_vertex>',`
        #include <color_vertex>
        // A signed height distinguishes cool narrow crowns from broad oaks.
        // The lower leaf sprays stay darker inside the crown.
        vec3 tone=spread.y<0.?vec3(.68,.82,1.26):vec3(.94,.93,.97);
        if(branch.w<0.)tone*=vec3(.79,.85,1.18);
        vTint=tone*spread.w*(.9+.51*position.y);
      `)
    s.vertexShader='varying vec3 vTint;\n'+s.vertexShader
    s.fragmentShader='varying vec3 vTint;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      diffuseColor.rgb*=vTint;
    `)
  }
  return foliage
}

const bark=new T.MeshLambertMaterial({vertexColors:true})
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

// Where grove() ends the first length of a surveyed trunk, and its shade. It
// draws the same numbers in the same order.
export function trunkFork(point:TreePoint){
  const rng=random(hash(point[0]+','+point[1])),{h}=dimensions(point,rng)
  rng()
  const y=h*(.26+.14*rng()),bow=.093*h
  const x=bow*(rng()-.5),z=bow*(rng()-.5)
  rng();rng()
  const tone=rng()<.5?0x6d6050:0x5f5247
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
    const tone=new T.Color(rng()<.5?0x6d6050:0x5f5247)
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
      spans.push(scale*(rng()>.5?1:-1),scale*(.74+rng()*.35)*(tall?-1.17:1.),rng()*1.4-.7,tint*light*(.68+.38*rng()))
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
  group.add(trunk,canopy)
  return group
}
bark.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 barkUV; attribute vec4 base; attribute vec3 tip;\n'+s.vertexShader
    .replace('#include <beginnormal_vertex>',`
      vec3 axis=normalize(tip-base.xyz);
      vec3 right=normalize(cross(axis,vec3(0.,0.,1.)));
      mat3 frame=mat3(right,axis,cross(right,axis));
      vec3 objectNormal=frame*normal;
    `)
    .replace('#include <begin_vertex>',`
      barkUV=vec2(uv.x*6.283185*base.w+base.x,uv.y*length(tip-base.xyz)+base.y);
      vec3 transformed=mix(base.xyz,tip,position.y+.5)+frame*vec3(position.x,0.,position.z)*base.w;
    `)
  s.fragmentShader='varying vec2 barkUV;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    // Break up the smooth cylinder with ridges along the grain. Attenuate
    // fine detail before its frequency exceeds one cycle per pixel.
    float grain=barkUV.x*16.+.19*sin(barkUV.y*5.+barkUV.x*29.);
    float ridge=.5+.5*cos(grain*6.28318+.72*sin(grain*3.+barkUV.y*8.));
    float pits=fract(sin(dot(floor(barkUV*vec2(74.,19.)),vec2(12.34,78.91)))*4721.7);
    float profile=.56+.37*ridge+.28*pits;
    diffuseColor.rgb*=mix(profile,.86,smoothstep(.08,.54,fwidth(grain)));
  `)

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
