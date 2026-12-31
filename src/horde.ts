import type { Sole } from './contact'
import type { Paving } from './paving'
import {crowdShape,bakedNormal,frames,clips,clipPose,crowdSample,lying,slump,stance,stumps,type Movement} from './crowd'
import {trousers,footwear} from './trousers'
import * as T from 'three'
import {garment,portrait,expressions,eyelidWeight} from './portrait'
import {sleeveGeometry,handGeometry} from './sleeves'
import {surfaceAtlas} from './surface'
import {ActorLight,packPose} from './actorLight'
import {shoulderRoom,yieldShoulder} from './shoulderRoom'
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js'
import {Batch,random,hash} from './mesh'
import {broodModel,breathe} from './brood'
import {Menagerie} from './creatures/menagerie'
import {gesture,infectedReady,loadInfected,sculpted,wear} from './infected'
import {wreck,type Wreck} from './wreck'
import {Eyeshine,glanceOf} from './eyeshine'
import {people,personOf} from './people'
import {build,lobbyY,type Access,type Sfx,type Vehicle,type Zombie,type Simulation,type Player,type Pos} from './sim'
import type {Survivor} from './survivors'
import {clamp} from './city'
import {blowAt,handOf,period,seeds,styleOf,swingAt,type Swing} from './attacks'
import {atOnce} from './slices'
import {Bearing,brace,buckle,jaw,kneel,scramble,type Mode} from './bearing'
import {gaitOf,gaits,hurried,running,surge} from './gaits'
import {tumble,restOf,type Rest} from './tumble'
import {fateOf,settled,type Fate,type Fell} from './falls'
import {closest} from './nearSet'
import {heats,warmth} from './thermal'
import {dropAfterUpload} from './device'

// Twelve rigged bodies. Looks 12-23 reuse body look%12 in the clothes of
// the people caught in the outbreak: hospital patient, paramedic, police
// officer, construction crew, UT student, office worker, line cook, jogger,
// firefighter, nurse, musician and National Guard, with pallid skin and gore.
const shirts=[0x85544a,0x365454,0xaa966e,0x46505c,0x87433e,0x677451,0x474452,0x89745e,0x37516a,0xbab6a1,0x657c79,0x876137,
 0x8fa7b5,0x1f2a3a,0x1b2433,0xd9651e,0x7a4420,0x2e3034,0xd8d4c6,0x6c7730,0x9c8456,0x2f7f86,0x4b6a8f,0x7a7458,0xb09a74,0xa8906a,0x283552]
const skin=[0x978775,0xb1a28d,0x8f796b,0x6b574d,0x9c977d,0x786958,0x968171,0x766252,0x978c78,0x9f8a6b,0x968374,0x786451,
 0x8d8a7c,0x7d7a68,0x6f6052,0x8a7d68,0x9a917a,0x8c8676,0x7a6a5a,0x88806a,0x6d5e50,0x958b78,0x847462,0x6b5e4f,0x8b7560,0x95856f,0x94826c]
const trousersColors=[0x303d46,0x453c2f,0x333739,0x575748]
const lookPants=[...Array.from({length:12},(_,i)=>trousersColors[i%4]),
 0x8fa7b5,0x222b38,0x1a2130,0x34445a,0x8c7a5a,0x2a2c30,0x2c2c2c,0x18191b,0x8f7a50,0x2c757b,0x252f40,0x726c52,0x1b1c1f,0x5d5550,0x1f2942]
const hairColors=[0x34271f,0x211e1b,0x573e33,0x4f4536,0x30231f,0x433e39,0x433125,0x64563f,0x241e1b,0x332922,0x625144,0x51463d,
 0x2f2620,0x1d1a17,0x221d19,0x4a3a2c,0x5a4030,0x3a2e26,0x1c1916,0x6a5238,0x2a221c,0x3c2c22,0x5c4a36,0x2a2420,0x241c17,0x5c5850,0x1b1c1f]
// Blood and grime on the outbreak looks, as a share of soaked surface.
const gore=[...Array(12).fill(0),.5,.42,.36,.3,.38,.33,.46,.28,.4,.44,.35,.3,.36,.34,.34]
// Anyone may wear the first 24; the rest are posted to a place (src/posts.ts).
export const looks=24
export const styles=shirts.length
const colors=(list:number[])=>list.map(hex=>new T.Color(hex))
// Drained of hue and not of light, as the bodies are close up.
const drained=(c:T.Color,k=1.1)=>{const l=.27*c.r+.6*c.g+.13*c.b;return c.lerp(new T.Color(.96*l,1.02*l,.98*l),.62).multiplyScalar(k)}
const textiles={skin:colors(skin).map(c=>drained(c)),hair:colors(hairColors),pants:colors(lookPants).map(c=>c.lerp(drained(c.clone(),.82),.5))}
// The other players stand in the distant crowd until their own bodies are here
// (src/survivors.ts), after the last of the dead's looks and in no blood. Each
// takes the clothes of that row nearest their own, and the face where it can.
// Their rows are bodies 2 to 7, whatever looks the dead gain (src/actorLight.ts).
const living=[5,1,2,4,0,3]
for(const look of [...living.keys()]){
 const who=people[living.indexOf(look)]
 textiles.skin.push(new T.Color(who.skin));textiles.hair.push(new T.Color(who.hair));textiles.pants.push(new T.Color(0x4a4a44))
}
const stride=Math.PI*2
let atlas:T.DataTexture|undefined
const Vec=T.Vector3
function body(look:number,material:T.MeshLambertMaterial,low=false){
 const m=new Batch(),bones:T.Bone[]=[],weights:number[]=[],indices:number[]=[]
 const type=look%12
 const shirt=shirts[look],flesh=skin[look],pants=lookPants[look]
 const hair=hairColors[look]
 function joint(parent:number,x:number,y:number,z:number){
  const bone=new T.Bone()
  if(parent>=0)bones[parent].add(bone)
  bone.position.set(x,y,z);bones.push(bone)
 }
 const bind=()=>{
  while(weights.length<m.pos.length/3*4){
   indices.push(bones.length-1,0,0,0);weights.push(1,0,0,0)
  }
 }
 joint(-1,0,.9,0)
 bind()
 joint(0,0,.04,0)
 const garmentStart=m.pos.length/3
 const neckStart=low?0:garment(m,type,shirt,flesh)
 bind()
 joint(1,0,.54,0)
 const head=m.pos.length/3
 if(!low)portrait(m,type,flesh,hair,shirt)
 bind()
 for(const s of [-1,1]){
  joint(1,.219*s,.425,0)
  const forearm=low?0:sleeveGeometry(m,garmentStart,s,type,shirt,flesh,bones.length-1,weights,indices)
  bind()
  joint(bones.length-1,.036*s,-.292,0)
  if(!low)handGeometry(m,s,type,flesh,forearm)
  bind()
  joint(0,s*.099,-.03,0)
  bind()
  joint(bones.length-1,0,-.4,0)
  bind()
 }
 if(!low)trousers(m,garmentStart,type,pants,indices,weights)
 for(const s of [-1,1]){
  joint(s<0?6:10,0,-.383,0)
  if(!low)footwear(m,s,type)
  bind()
 }
 if(!low){
  // Vary build about the bind joints without stretching the skeleton or
  // changing the sole positions and reach used by the contact solver.
  const build=[1.03,.91,.86,1,.94,1.04,.93,.88,1.05,1.01,.94,.92][type]
  for(let i=0;i<m.pos.length;i+=3){
   const joint=indices[i/3*4]
   if(joint===2){
    m.pos[i+1]=1.622+(m.pos[i+1]-1.622)*(.937+type%3*.023)
   }else if(joint===3||joint===7||joint===4||joint===8){
    const origin=(joint===3||joint===4?-.225:.225)
    m.pos[i]=origin+(m.pos[i]-origin)*build
    m.pos[i+2]*=build
   }
  }
 }
 // The upper neck follows the skull when the head turns. The lower
 // rings stay with the collar, including when the actor looks sideways.
 if(!low)for(let i=neckStart;i<head;i++){
   const t=T.MathUtils.smoothstep(m.pos[3*i+1],1.43,1.562)
   indices[i*4+1]=2
   weights[i*4]=1-t
   weights[i*4+1]=t
 }
 if(!low&&gore[look])bloody(m,indices,look)
 const region=low?crowdShape(m,indices,weights):undefined
 const geo=m.geo()
 if(region)geo.setAttribute('region',region)
 if(!low){
  expressions(geo,head,type)
 }
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 const model=new T.SkinnedMesh(geo,material)
 model.add(bones[0]);model.bind(new T.Skeleton(bones))
 model.frustumCulled=false;model.castShadow=model.receiveShadow=true
 return model
}
// Soak irregular patches of the torso, arms, hands and face in dried blood,
// heaviest down the front, and dull the rest with grime.
function bloody(m:Batch,indices:number[],look:number){
 const share=gore[look],seed=look*7.31
 const blood=new T.Color(0x3d0805),grime=new T.Color(0x2b2720),c=new T.Color()
 for(let i=0;i<m.pos.length/3;i++){
  const x=m.pos[3*i],y=m.pos[3*i+1],z=m.pos[3*i+2],joint=indices[4*i]
  const n=Math.sin(x*21+seed)*Math.sin(y*15-seed*.7)*Math.sin(z*27+seed*1.3)+.45*Math.sin(x*57+y*43+z*51+seed*2.1)
  // Front of the chest and chin take most of it; legs only spatter.
  const front=z<0?.22:0,reach=joint===1||joint===2?1:joint===3||joint===4||joint===7||joint===8?.8:.45
  const soak=T.MathUtils.smoothstep(n+front*reach,.62-share,.9-share)*reach
  c.setRGB(m.rgb[3*i],m.rgb[3*i+1],m.rgb[3*i+2]).lerp(grime,.12).lerp(blood,soak*.85)
  m.rgb[3*i]=c.r;m.rgb[3*i+1]=c.g;m.rgb[3*i+2]=c.b
 }
}
// A grounded stride is linear during the planted part. The other shoe swings
// forward with a toe lift. A two-link solve then chooses the knee bend that
// reaches each sampled tread while keeping the stance shoe horizontal.
type Foot = { reach: number, floor: number, lift: number, roll: number, out: number }
const gait = (rush:boolean,cycle:number) => rush ? running : gaits[cycle]

function strideFoot(t:number,side:number,rush:boolean,cycle:number,weight:number):Foot {
  const own = gait(rush,cycle), at = (hurried(t,own,weight) / stride + side * .5) % 1
  const turn = at < 0 ? at + 1 : at
  const stance = own.stance[side]
  const distance = own.pace * stance * weight
  const swing = clamp((turn - stance)/(1-stance), 0, 1)
  const lift = Math.sin(Math.PI*swing)
  const sliding = turn < stance ? turn/stance : .5 + .5*Math.cos(Math.PI*swing)
  const drag = own.scrape[side]
  return {reach:distance*(.5-sliding)+own.ahead[side]*weight,floor:0,lift:own.lift[side]*lift*weight,roll:(drag?-drag:.21)*lift*weight,out:own.out[side]*(.4+.6*weight)}
}

function plant(b:T.Bone[],feet:Foot[],dip:number,advance:number){
  const upper=.4,lower=.383
  let pelvis=.881
  for(const f of feet){
    const limit=Math.sqrt(Math.max(.01,(upper+lower-.001)**2 - f.reach*f.reach))
    pelvis=Math.min(pelvis,.03+f.floor+.076+f.lift+limit)
  }
  b[0].position.y=pelvis-dip+advance*.68
  for(let i=0;i<2;i++){
    const foot=feet[i],index=5+4*i
    const length=pelvis-dip-.03-foot.floor-.076-foot.lift
    const cosKnee=clamp((length*length+foot.reach**2-upper**2-lower**2)/(2*upper*lower))
    const knee=-Math.acos(cosKnee)
    const hip=Math.atan2(foot.reach,length)-Math.atan2(lower*Math.sin(knee),upper+lower*Math.cos(knee))
    b[index].position.y=-.03
    b[index].rotation.set(hip+advance*(i?.72:.16),foot.out*.3,0)
    b[index+1].rotation.set(knee-.47*advance,0,0)
    b[11+i].rotation.set(-hip-knee+foot.roll,foot.out*.7,0)
  }
}

// A crawler spans several stair treads. Support the torso along the ramp
// through their upper edges, including either end of the flight. Rotating
// about world X before yaw also handles a crosswise or downhill crawl.
function ramp(room:Access,z:number){
  const run=room.d*.4-1
  return room.y+1.8*clamp((room.z-room.d*.1-z)/run,0,1)
}
function orient(mesh:T.Object3D,a:Pos & {yaw:number},room?:Access){
  let angle=0,y=a.y
  if(room){
    const radius=1.14*Math.abs(Math.cos(a.yaw))+.66*Math.abs(Math.sin(a.yaw))
    const front=a.z-radius,back=a.z+radius
    const high=lobbyY(room,front),low=lobbyY(room,back)
    y=high
    if(high>low){
      const grade=(ramp(room,front)-ramp(room,back))/(radius*2)
      angle=Math.atan(grade)
      // Tighten the support plane against the actual risers in this span.
      // A full continuous ramp would leave a crosswise body above a tread.
      y=Math.max(high-grade*radius,low+grade*radius)
      const run=room.d*.4-1,start=room.z-room.d*.1
      for(let j=1;j<=10;j++){
        const z=start-run*j/10
        if(z>=front&&z<=back)y=Math.max(y,room.y+j*.18+grade*(z-a.z))
      }
    }
  }
  mesh.position.set(a.x,y,a.z)
  mesh.rotation.set(angle,-a.yaw,0,'XYZ')
}

// Solve swing about local X to support each elbow and hand. The target
// height is the projection of a rotated link onto the parent's up axis.
const upAxis=new Vec(),linkEnd=new Vec(),localAxis=new Vec(),inverse=new T.Quaternion()
function support(bone:T.Bone,axis:T.Vector3,end:T.Vector3,rise:number){
  const v=linkEnd.copy(end).applyQuaternion(bone.quaternion)
  const p=axis.y*v.y+axis.z*v.z,q=axis.z*v.y-axis.y*v.z
  const offset=Math.acos(clamp((rise-axis.x*v.x)/Math.max(.001,Math.hypot(p,q))))
  bone.rotation.x+=clamp(Math.atan2(q,p)-(q<0?-offset:offset),-.54,.54)
  return axis.dot(linkEnd.copy(end).applyQuaternion(bone.quaternion))
}
const fingers=new Vec(0,-.428,-.039)
function crawlHands(b:T.Bone[],swing:number,free=0,loose=0){
  upAxis.set(0,1,0).applyQuaternion(inverse.copy(b[0].quaternion).invert())
  const chest=b[0].position.y+upAxis.dot(b[1].position)
  upAxis.applyQuaternion(inverse.copy(b[1].quaternion).invert())
  for(const j of [3,7]){
    // A hand that strikes is off the ground, by as much as it strikes.
    if(j===free&&loose>=1)continue
    const held=b[j].rotation.x,bent=b[j+1].rotation.x
    const shoulder=chest+upAxis.dot(b[j].position)
    const lift=Math.max(0,(j===3?-1:1)*swing)*.106
    const elbow=shoulder+support(b[j],upAxis,b[j+1].position,.074+lift-shoulder)
    localAxis.copy(upAxis).applyQuaternion(inverse.copy(b[j].quaternion).invert())
    support(b[j+1],localAxis,fingers,.051+lift-elbow)
    if(j===free){
      b[j].rotation.x+=(held-b[j].rotation.x)*loose
      b[j+1].rotation.x+=(bent-b[j+1].rotation.x)*loose
    }
  }
}

// A rounded shoe can miss the uphill step under the corner of its bounding
// box. On a bent knee the trouser cuff can also reach the riser before the
// shoe. Cache rigid vertices in joint space once per shared geometry.
const contactPoint=new Vec()
// What an officer carries (src/infected.ts) comes after his body's own corners and
// holds nothing up: a dead one would lie on his radio, head and legs in the air.
const solid=(g:T.BufferGeometry)=>(g.userData.bare as number|undefined)??g.attributes.position.count
type Contacts={legs:number[][],body:number[][],legBlend:number[],bodyBlend:number[]}
const samples=new WeakMap<T.BufferGeometry,Contacts>()
function plantContact(mesh:T.SkinnedMesh,room:Access,crawl:boolean){
  const g=mesh.geometry,{bones,boneInverses}=mesh.skeleton
  let points=samples.get(g)
  if(!points){
    points={legs:bones.map(()=>[]),body:bones.map(()=>[]),legBlend:[],bodyBlend:[]}
    const pos=g.attributes.position,skin=g.attributes.skinIndex
    for(let i=0;i<solid(g);i++){
      // Most trouser vertices have all their weight on the second joint.
      // Preserve both weights around a bending knee or elbow.
      const w=g.attributes.skinWeight
      if(w.getX(i)!==1&&w.getY(i)!==1){
        points.bodyBlend.push(i)
        if(pos.getY(i)<.56)points.legBlend.push(i)
        continue
      }
      const joint=w.getX(i)===1?skin.getX(i):skin.getY(i)
      const p=contactPoint.fromBufferAttribute(pos,i).applyMatrix4(boneInverses[joint])
      points.body[joint].push(p.x,p.y,p.z)
      if(pos.getY(i)<.56)points.legs[joint].push(p.x,p.y,p.z)
    }
    samples.set(g,points)
  }
  mesh.updateMatrixWorld(true)
  const groups=crawl?points.body:points.legs
  let gap=Infinity
  for(let j=0;j<groups.length;j++){
    const v=groups[j],e=bones[j].matrixWorld.elements
    for(let i=0;i<v.length;i+=3){
      const x=v[i],y=v[i+1],z=v[i+2]
      const height=e[1]*x+e[5]*y+e[9]*z+e[13]
      const depth=e[2]*x+e[6]*y+e[10]*z+e[14]
      gap=Math.min(gap,height-lobbyY(room,depth))
    }
  }
  for(const i of crawl?points.bodyBlend:points.legBlend){
    const p=mesh.getVertexPosition(i,contactPoint).applyMatrix4(mesh.matrixWorld)
    gap=Math.min(gap,p.y-lobbyY(room,p.z))
  }
  mesh.position.y+=clamp(.002-gap,-.195,.195)
}

// The step that goes with a blow: the foot opposite the leading hand comes
// forward, the other stays. The body itself moves by `on`.
function lunge(feet:Foot[],a:Swing,hand:number,on:number){
 const lead=hand>0?0:1,far=Math.max(0,on)*a.weight
 const back=Math.min(0,on)*a.weight
 feet[lead].reach+=far*.42-back*.3
 feet[1-lead].reach-=far*.78+back
 feet[1-lead].roll-=.5*far
}
// Bring an attack over the pose beneath it.
function hurl(b:T.Bone[],a:Swing,hand:number,on:number,crawl:boolean){
 const w=a.weight,mix=(r:T.Euler,x:number,y:number,z:number)=>{r.x+=(x-r.x)*w;r.y+=(y-r.y)*w;r.z+=(z-r.z)*w}
 mix(b[1].rotation,a.chestX,a.chestY*hand,a.chestZ*hand)
 mix(b[2].rotation,a.headX,a.headY*hand,a.headZ*hand)
 for(const [i,x,y,z,e] of [[hand>0?7:3,a.aX,a.aY,a.aZ,a.aE],[hand>0?3:7,a.bX,a.bY,a.bZ,a.bE]]){
  // A crawler's other arm holds it up.
  if(crawl&&i===(hand>0?3:7)){b[i].rotation.x-=Math.max(0,a.chestX+.19)*1.3*w;continue}
  const s=i===7?1:-1
  mix(b[i].rotation,x,y*s,z*s)
  mix(b[i+1].rotation,e,0,0)
 }
 if(!crawl)b[0].rotation.y=a.hip*hand*w
 b[0].position.z-=on*w
}
// How a runner holds its arms: pumping, trailing behind it, or out for you.
const armsOf=[[.34,1.22,.18],[-.62,.3,.34],[1.28,.4,.1]]
// sink: how far a blow has bent the knees (metres).
function pose(b:T.Bone[],time:number,rush:boolean,crawl:boolean,cycle:number,sink:number,a:Swing|undefined,hand:number,climb:number,speed:number,feet?:Foot[],breath=time,on=a?.on??0){
 const run=rush?1.42:1,weight=clamp(speed*1.41,0),own=gaits[crawl?cycle%3:cycle],stoop=crawl?0:rush?running.bend:own.bend
 const t=crawl?time:hurried(time,gait(rush,cycle),weight),swing=Math.sin(t)
 const bend=climb>0?Math.sin(Math.min(1,climb/1.4)*Math.PI):0
 const idle=Math.sin(breath)*.033
 const [reach,elbow,wide]=crawl?[2.64,.43,.18]:rush?armsOf[cycle%3]:[own.arms,own.elbow,own.wide]
 // A crawler has no toes left to rest on: it lies on its thighs.
 b[0].position.set(0,(crawl?.215:.266)+Math.sin(t*2)*.016*weight+.68*bend,crawl?0:-surge(time,gait(rush,cycle),weight))
 b[0].rotation.set(crawl?-1.35:0,0,0)
 b[1].rotation.set(-.189-stoop+.052*swing+idle,Math.sin(t)*.143,own.roll*swing+own.lean)
 b[2].rotation.set((crawl?.8:.2+(rush?0:stoop*.85))+.14*Math.cos(t),Math.sin(t*.5)*.23+idle*2,.18-cycle%3*.15)
 for(let j=0;j<2;j++){
  const s=j?1:-1,i=3+4*j,step=s*swing*weight
  b[i].rotation.set(reach-step*(crawl?.128:.46*run)+.76*bend+idle,-.15*s,s*wide)
  b[i+1].rotation.set(elbow+Math.cos(t)*.15,0,0)
  if(crawl){
    b[i+2].position.y=-.03
    b[i+2].rotation.set(step*.049+.036,0,s*.19)
    b[i+3].rotation.set(-.226-Math.max(0,s*Math.cos(t))*.12*weight,0,0)
    b[11+j].rotation.set(1.4+step*.14,0,0)
  }
 }
 if(a)hurl(b,a,hand,on,crawl)
 if(crawl&&!climb)crawlHands(b,swing*weight,a?hand>0?7:3:0,a?.weight)
 if(!crawl){
   const targets=feet??[0,1].map(i=>strideFoot(t,i,rush,cycle,weight))
   if(a&&!feet)lunge(targets,a,hand,on)
   const drop=rush?0:(own.drop[0]*Math.max(0,swing)+own.drop[1]*Math.max(0,-swing))*weight
   plant(b,targets,sink+drop+(a?a.dip*a.weight:0),bend)
   if(a?.hop){
    // Off the ground, legs trailing.
    const h=a.hop*a.weight,k=Math.min(1,h/.2)
    b[0].position.y+=h
    for(let i=0;i<2;i++){
     const lead=i===(hand>0?0:1),leg=5+4*i
     b[leg].rotation.x+=((lead?.55:-.35)-b[leg].rotation.x)*k
     b[leg+1].rotation.x+=((lead?-1.05:-.85)-b[leg+1].rotation.x)*k
     b[11+i].rotation.x+=(-.35-b[11+i].rotation.x)*k
    }
   }
 }
}
// Local-space point masses are initialized from the current skinned pose.
// Bone lengths and diagonal constraints keep the shoulders and pelvis together.
class Collapse{
 private points:T.Vector3[]=[]
 private previous:T.Vector3[]=[]
 private axes:T.Vector3[]=[]
 private orientation:T.Quaternion[]=[]
 private ends=[1,2,11,4,12,6,14,8,13,10,15]
 private parents=[-1,0,1,1,3,0,5,1,7,0,9]
 private spans:number[][]=[]
 private acc=0
 private age=0
 private correction?:number
 // Particle radii approximate the animated clothing. Once at rest, resolve
 // the actual lowest point against the tread directly beneath each vertex.
 // Cache the offset per actor so the skin is read only once, even on a ramp.
 seat(mesh:T.SkinnedMesh,room:Access,dead:number){
  if(dead<2.5)return
  if(this.correction===undefined){
   mesh.updateMatrixWorld(true)
   let gap=Infinity
   for(let j=0;j<solid(mesh.geometry);j++){
    const p=mesh.getVertexPosition(j,contactPoint).applyMatrix4(mesh.matrixWorld)
    gap=Math.min(gap,p.y-lobbyY(room,p.z))
   }
   this.correction=clamp(.003-gap,-.12,.12)
  }
  mesh.position.y+=this.correction*clamp((dead-2.5)*10,0,1)
 }
 private floor:number[]=[]
 private contact?: (p:T.Vector3)=>number
 /** Once it lies still only its shape is kept, for as long as it is in sight. */
 private still?:Float32Array
 rest?:Rest
 private jerks=false
 private flies=false
 private held:{i:number,till:number,at:T.Vector3}[]=[]
 private rng:()=>number
 constructor(b:T.Bone[],z:Zombie,room?:Access,scale=1,fate?:Fate){
  if(room){
    const sin=Math.sin(z.yaw),cos=Math.cos(z.yaw)
    // Project each particle back into lobby coordinates before enforcing
    // contact. This supports a fallen body across different elevations.
    this.contact=p=>(ramp(room,z.z+(sin*p.x+cos*p.z)*scale)-z.y)/scale
  }
  const rng=this.rng=random(hash(z.id))
  for(let i=0;i<this.parents.length;i++){
   const parent=this.parents[i]
   const offset=b[i].position.clone(),q=b[i].quaternion.clone()
   if(parent>=0){
    offset.applyQuaternion(this.orientation[parent]).add(this.points[parent])
    q.premultiply(this.orientation[parent])
   }
   this.points.push(offset);this.orientation.push(q)
  }
  for(const i of [2,4,8,6,10]){
   const end=new Vec(0,i===2?.27:i===4||i===8?-.382:-.414,i===2?-.045:-.025)
   this.points.push(end.applyQuaternion(this.orientation[i]).add(this.points[i]))
  }
  const {speeds,legs,stay,flies,jerks}=tumble(this.points,z,rng,fate)
  this.jerks=jerks;this.flies=flies
  this.held=[14,15].flatMap((i,j)=>this.points[i].y<.24&&stay[j]?[{i,till:stay[j],at:this.points[i].clone()}]:[])
  const link=(i:number,j:number,k=1)=>this.spans.push([i,j,this.points[i].distanceTo(this.points[j]),k])
  for(let i=0;i<this.points.length;i++){
   if(i<11){
    this.axes.push(this.points[this.ends[i]].clone().sub(this.points[i]).normalize())
    if(i>0)link(i,this.parents[i])
    if(this.ends[i]>=11)link(i,this.ends[i])
   }
   this.previous.push(this.points[i].clone().addScaledVector(speeds[i],-1/60))
   this.floor.push(i===11?.17:i<3?.177:i===14||i===15?.148:i===3||i===7?.097:.081)
  }
  for(const pair of [[3,7],[3,2],[7,2],[5,9],[0,2],[0,3],[0,7],[1,5],[1,9],[3,5],[7,9],[5,7],[9,3]])link(pair[0],pair[1])
  for(const pair of [[0,11],[1,11],[3,12],[7,13],[5,14],[9,15],[6,10],[12,13]])link(pair[0],pair[1],.034*(pair[1]===14||pair[1]===15||pair[1]===10?legs:1))
 }
 update(b:T.Bone[],dt:number){
  if(this.still){
   for(let i=0;i<13;i++){b[i].position.fromArray(this.still,i*7);b[i].quaternion.fromArray(this.still,i*7+3)}
   return
  }
  const p=this.points,delta=new Vec()
  this.acc+=Math.min(dt,.1)
  while(this.acc>=1/60&&this.age<2.5){
   this.acc-=1/60;this.age+=1/60
   // The nerves go on for a moment in some: a hand or a foot starts.
   if(this.jerks&&this.age>.75&&this.age<2.1&&this.rng()<.16){
    const i=12+Math.floor(this.rng()*4)
    this.previous[i].y-=.035;this.previous[i].x+=(this.rng()-.5)*.06;this.previous[i].z+=(this.rng()-.5)*.06
   }
   for(let i=0;i<p.length;i++){
    const a=p[i],prev=this.previous[i]
    delta.subVectors(a,prev).multiplyScalar(a.y<this.floor[i]+(this.contact?.(a)??0)+.01?.69:.991)
    // Dead weight: a leg folded under the hips does not spring back up.
    if(delta.y>0&&this.age>.3&&!this.flies)delta.y*=.5
    prev.copy(a);a.add(delta);a.y-=9.81/3600
   }
   for(let pass=0;pass<6;pass++){
    for(const [i,j,d,k] of this.spans){
     delta.subVectors(p[j],p[i])
     delta.multiplyScalar(.5*k*(1-d/Math.max(delta.length(),.00001)))
     p[i].add(delta);p[j].sub(delta)
    }
    for(let i=0;i<p.length;i++)p[i].y=Math.max(p[i].y,this.floor[i]+(this.contact?.(p[i])??0))
    for(const h of this.held)if(this.age<h.till)p[h.i].copy(h.at)
   }
  }
  b[11].rotation.set(0,0,0);b[12].rotation.set(0,0,0)
  const orientations:T.Quaternion[]=[]
  for(let i=0;i<this.parents.length;i++){
   const q=new T.Quaternion().setFromUnitVectors(this.axes[i],delta.subVectors(p[this.ends[i]],p[i]).normalize()).multiply(this.orientation[i])
   orientations.push(q)
   b[i].position.copy(p[i])
   b[i].quaternion.copy(q)
   if(i===0)continue
   const parent=this.parents[i],inverse=orientations[parent].clone().invert()
   b[i].position.sub(p[parent]).applyQuaternion(inverse)
   b[i].quaternion.premultiply(inverse)
  }
  if(this.age>=settled-.01){
   this.rest=restOf(p,orientations[1])
   this.still=new Float32Array(13*7)
   for(let i=0;i<13;i++){b[i].position.toArray(this.still,i*7);b[i].quaternion.toArray(this.still,i*7+3)}
   this.points=this.previous=this.axes=[];this.orientation=[];this.spans=[]
  }
 }
}
type Bake={g:T.BufferGeometry,n:number,data:Uint32Array,glances:Float32Array,envelope:T.Sphere,rests:Rest[]}
let bake:Bake|undefined
/** Prepares the next crowd's distant bodies, a few poses at a time. */
export function* bakingCrowd():Generator<void,void>{
 atlas??=surfaceAtlas()
 yield
 bake??=yield* baking()
}
function* baking():Generator<void,Bake>{
 const model=body(0,new T.MeshLambertMaterial(),true),g=model.geometry
 const n=g.attributes.position.count,data=new Uint32Array(n*frames*2*clips.length),glances=new Float32Array(frames*clips.length*6),v=new Vec(),way=new Vec(),bounds=new T.Box3()
 const rests:Rest[]=[]
 let drop:Collapse|undefined,stagger:Bearing|undefined
 for(const [mode,name] of clips.entries())for(let j=0;j<frames;j++){
  if(j%8===0)yield
  const {time,breath,rush,crawl,cycle,attack,climb,weight,fall,feed,reel}=clipPose(name,j)
  const swing=attack&&swingAt(attack.style,attack.into,attack.at,attack.end)||undefined
  const b=model.skeleton.bones
  // The real falls, once each: struck in front, from behind and from the side.
  const thrown=falls[name]
  if(thrown){
   if(!j){
    model.skeleton.pose();pose(b,.9,false,false,0,0,undefined,1,0,.6)
    drop=new Collapse(b,{id:'fall',yaw:0,fell:thrown.fell} as unknown as Zombie,undefined,1,thrown.fate)
   }
   for(let k=0;k<3;k++)drop!.update(b,1/60)
   if(j===frames-1){for(let k=0;k<90;k++)drop!.update(b,1/60);rests.push(drop!.rest!)}
  }else{
  if(!j)model.skeleton.pose()
  pose(b,time,rush,crawl,cycle,reel?.07*Math.sin(Math.PI*reel):0,swing,1,climb,weight,stance(name)?.map(reach=>({reach,floor:0,lift:0,roll:0,out:0})),breath)
  slump(b,name)
  if(feed!==undefined)kneel(b,feed,.2)
  if(name==='reel'){
   if(!j){stagger=new Bearing();stagger.heed({id:'reel',hp:1,hit:.22,yaw:0,reel:{a:Math.PI,f:.9,t:.5,part:'torso'}} as unknown as Zombie,0)}
   stagger!.heed({id:'reel',hp:1,hit:0,yaw:0} as unknown as Zombie,.5/frames);stagger!.reel(b,.5/frames,false)
  }
  }
  if(fall){
   const f=Math.min(1,j/17)
   b[0].position.y=.21*(1-f)+.16*f
   b[0].rotation.x=-1.35-.19*f
   b[1].rotation.x*=1-f
   b[11].rotation.x*=1-f;b[12].rotation.x*=1-f
   for(const i of [3,7]){
    b[i].rotation.z+=(i===3?-1:1)*.52*f
    for(let k=i;k<=i+3;k++)b[k].rotation.x*=1-f
   }
  }
  model.updateMatrixWorld(true)
  glanceOf(b[2],glances,(mode*frames+j)*6)
  for(let k=0;k<n;k++){
   model.getVertexPosition(k,v);bounds.expandByPoint(v)
   packPose(v,bakedNormal(model,k,way),data,2*((mode*frames+j)*n+k))
  }
 }
 // A single sphere contains every baked pose, including the interpolated
 // vertices between any two frames. Bind-pose geometry misses crawlers.
 const envelope=bounds.getBoundingSphere(new T.Sphere())
 envelope.radius+=.002
 return {g,n,data,glances,envelope,rests}
}
// How the distant ones are thrown, in the order of restOf's back, front and side.
const falls:{[clip:string]:{fell:Fell,fate:Fate}}={
 fall:{fell:{x:0,z:3.4,up:0,part:'torso'},fate:'thrown'},
 fallFront:{fell:{x:0,z:-2.6,up:0,part:'torso'},fate:'headlong'},
 fallSide:{fell:{x:1.2,z:.5,up:0,part:'torso'},fate:'spun'},
}
function farBatch(light:ActorLight){
 // Each crowd keeps its own: these arrays go to the graphics card with it.
 const {g,n,data,glances,envelope,rests}=bake??atOnce(baking())
 bake=undefined
 const mat=new T.MeshLambertMaterial({vertexColors:true})
 // A phone keeps only the graphics card's copy.
 const tex=dropAfterUpload(new T.DataTexture(data,n,frames*clips.length,T.RGIntegerFormat,T.UnsignedIntType));tex.needsUpdate=true
 const phase=new T.InstancedBufferAttribute(new Float32Array(2048*3),3)
 g.setAttribute('phase',phase)
 const palette=new T.InstancedBufferAttribute(new Float32Array(2048*4),4)
 g.setAttribute('palette',palette)
 light.apply(mat,{texture:tex,cloth:atlas??=surfaceAtlas(),stumps,...textiles})
 const mesh=new T.InstancedMesh(g,mat,2048);mesh.frustumCulled=false;mesh.receiveShadow=true
 for(const a of [phase,palette,mesh.instanceMatrix])a.setUsage(T.DynamicDrawUsage)
 return {mesh,phase,palette,glances,envelope,rests}
}
// Months outdoors: the distant clothes are as faded and dirty as the near.
const lights=shirts.map(hex=>{const c=new T.Color(hex),l=.3*c.r+.59*c.g+.11*c.b;return c.lerp(new T.Color(l,l,l),.36).multiplyScalar(.98)})
const poses=(a:Pos,p:Pos)=>(a.x-p.x)**2+(a.z-p.z)**2
// What the other players need of the frame around them.
// lamp: how much of the viewer's own lamp is on. tubes: how far their goggles turn the light up. haze: per metre, at the eye.
export type Company={events:Sfx[],model:(v:Vehicle)=>T.Object3D|undefined,seat:(v:Vehicle,p:Player)=>readonly (number|undefined)[]|undefined,lamp?:number,tubes?:number,haze?:number,reach?:number}
const shirt=new T.Color()
// The distant falls for each way to die: on the back, the front or the side.
const onto:Record<Fate,0|1|2>={thrown:0,blown:0,limp:2,spun:2,knees:1,headlong:1}
// When an attack's blow falls and is over, for the distant crowd's clip of it.
const blow=(z:Zombie)=>({at:blowAt(z),end:period(z.kind)})
// How far into its attack a body is shown (seconds), and what is left of one
// broken off. Another player's copy may hear of an attack a little late, so
// that catches up over a few frames; one cut short lets go rather than snaps.
function along(clock:Clock,prior:Clock|undefined,z:Zombie|null,dt:number){
 const left=z&&!z.dead&&!z.climb?z.attack??0:0
 if(!z||!left){
  clock.into=prior?.into??0
  clock.ebb=clock.into?Math.max(0,(prior?.ebb??0)-dt/.14):0
  if(!clock.ebb)clock.into=0
  return
 }
 const into=Math.max(0,period(z.kind)-left),was=prior?.ebb===1&&prior.into<=into+.12?prior.into:0
 clock.into=prior?Math.min(into,was+dt*2.4):into
 clock.ebb=1
}
type Clock={own:Bearing,yaw:number,close:boolean,x:number,z:number,t:number,breath:number,pace:number,left:number,right:number,motion?:Movement,lx:number,lz:number,level?:number,into:number,ebb:number,poise:number,wreck?:Wreck}
export class Horde extends T.Group{
 readonly soles:Sole[]=[]
 private near:T.SkinnedMesh[][]=shirts.map(()=>[])
 // The other players, and what makes them: fetched when there is one.
 private others=new Map<string,Survivor>()
 private heart=new T.Vector3()
 /** The middle of a friend's chest as last drawn, for the hands that help them up. */
 chestOf(id:string){return this.others.get(id)?.heart}
 private maker?:typeof import('./survivors')
 private fetching=false
 private renderer?:T.WebGLRenderer
 private small=false
 private illumination=new ActorLight()
 /** The rare creatures with bodies of their own (src/creatures). */
 readonly menagerie=new Menagerie(this.illumination)
 private material=new T.MeshLambertMaterial({vertexColors:true})
 private far=farBatch(this.illumination)
 private eyes=new Eyeshine()
 private clocks=new Map<string,Clock>()
 // Last frame's clocks, written over by the next: a new one for each body
 // every frame is most of what builds up between a phone's collections.
 private worn=new Map<string,Clock>()
 private world?: Simulation
 private fallen=new Map<string,Collapse>()
 private obj=new T.Object3D()
 private bounds=new T.Sphere()
 constructor(){
  super()
  // Build the shared map once, alongside the idle animation frames. Defer
  // individual skin construction until each style first enters the near set.
  this.material.map=atlas??=surfaceAtlas()
  this.illumination.apply(this.material)
  this.add(this.far.mesh,this.menagerie,this.eyes)
 }
 /**
  * Fetch the sculpted bodies and change into them. The ones built in code stand
  * in until then, and for good if the files can't be had.
  */
 async dress(renderer:T.WebGLRenderer,small:boolean){
  this.renderer=renderer;this.small=small
  this.menagerie.loading=loadInfected(renderer,this.illumination,small).then(()=>this.menagerie.load(renderer,small))
  if(!await loadInfected(renderer,this.illumination,small))return
  for(const pool of this.near){
   for(const m of pool)this.remove(m)
   // Clones share the first one's geometry; the material is still in use.
   pool[0]?.geometry.dispose()
   pool.length=0
  }
 }
 private figure(look:number){
  return infectedReady()&&sculpted(look)||body(look,this.material)
 }
 /** One close-up body, for its shaders: what it wears belongs to all of them. */
 sample(){return this.figure(0)}
 /** Build one look's close-up skin ahead of need. False once every look exists. */
 warm(){
  const look=this.near.findIndex(pool=>!pool.length)
  if(look<0)return false
  const m=this.figure(look)
  m.visible=false
  this.near[look].push(m);this.add(m)
  return this.near.some(pool=>!pool.length)
 }
 light(night:number,lamps:T.Texture|null,keen=1){
  this.illumination.set(night,lamps,keen)
 }
 private broods=new Map<string,T.Group>()
 private nest(list:Zombie[]){
  const seen=new Set<string>(),t=performance.now()/1000
  for(const z of list){
   seen.add(z.id)
   let o=this.broods.get(z.id)
   if(!o){o=broodModel();this.broods.set(z.id,o);this.add(o)}
   o.position.set(z.x,z.y,z.z)
   o.rotation.y=-z.yaw
   // Dead, it sags into the floor over three seconds.
   o.visible=z.hp>0||z.dead<3
   if(z.hp<=0)o.scale.setScalar(Math.max(.05,1-z.dead/3))
   // A birth comes every twenty seconds; heave for the first of them.
   breathe(o,t,z.birth!==undefined&&z.birth>18.8?1:0)
  }
  for(const [id,o] of this.broods)if(!seen.has(id)){this.remove(o);this.broods.delete(id)}
 }
 /** Where another player's shots and throws are seen to leave. */
 leaves(id:string,out:T.Vector3){return this.others.get(id)?.leaves(out)}
 /** Another player's head as drawn: its joint with the neck, how it is turned, and where its lamp sits. */
 head(id:string,at:T.Vector3,turned:T.Quaternion){
  const o=this.others.get(id)
  if(!o)return
  const bone=o.body.skeleton.bones[2]
  bone.getWorldPosition(at)
  bone.getWorldQuaternion(turned)
  return o.brow
 }
 private async recruit(){
  if(this.fetching||!this.renderer)return
  this.fetching=true
  let wait=0
  try{
   const made=await import('./survivors')
   if(!await made.loadSurvivors(this.renderer,this.illumination,this.small))return
   // Their shaders are made ahead, or the first one met would stop the picture.
   const one=new made.Survivor({id:'',yaw:0,pitch:0,gear:[],slot:0} as unknown as Player,this.small)
   if(this.parent)await this.renderer.compileAsync(one,new T.PerspectiveCamera(),this.parent as T.Scene)
   one.dispose()
   this.maker=made
  }catch(e){
   // Asked for again every frame somebody is there: wait before another try.
   console.warn('The survivors failed to load',e);wait=30000
  }finally{
   if(wait)setTimeout(()=>{this.fetching=false},wait)
   else this.fetching=false
  }
 }
 /** The other players: people, whole and near at any distance they can be seen from. */
 private company(sim:Simulation,p:Player,quality:number,dt:number,view:T.Frustum|undefined,magnification:number,paving:Paving|undefined,frame:Company|undefined){
  const room=p.inside?sim.access.find(a=>a.id===p.inside):undefined,here=new Set<string>()
  for(const q of Object.values(sim.state.players)){
   if(q.id===p.id||q.inside!==p.inside)continue
   here.add(q.id)
   let o=this.others.get(q.id)
   if(!o){o=new this.maker!.Survivor(q,quality===0||this.small);this.others.set(q.id,o);this.add(o)}
   const ride=q.vehicle||q.seat,craft=ride?sim.state.vehicles.find(v=>v.id===ride):undefined
   const street=paving&&!q.inside&&!q.roof&&q.y>=0&&!craft?paving:undefined
   const floor=(x:number,z:number)=>{
    const y=room?lobbyY(room,z):q.roof||q.y<0||craft?q.y:sim.ground(x,z,q.y)
    return street?.height(x,z,y)??y
   }
   const away=Math.sqrt(poses(q,p))/magnification
   // Whoever they help, as drawn; you yourself, the one who isn't, by your eyes.
   const mate=q.helping?sim.state.players[q.helping]:undefined,flat=!!mate&&mate.hp<=0
   const at=mate&&(this.others.get(mate.id)?.heart??this.heart.set(mate.x,mate.y+(flat?.3:1.25),mate.z))
   o.update(q,{dt,events:frame?.events??[],away,small:quality===0||this.small,level:street?.height(q.x,q.z,q.y)??q.y,floor,craft,friend:at&&{at,down:flat,yaw:mate.yaw},model:craft&&frame?.model(craft),seat:craft&&frame?.seat(craft,q)})
   o.visible=away<900&&(!view||view.intersectsSphere(this.bounds.set(this.obj.position.copy(o.position).setY(o.position.y+1),2.4)))
   // The dark under a sole that is down (src/contact.ts).
   const lies=o.touches.some(c=>c.wide)
   if(street&&!q.vy)for(const c of o.touches)if(c.wide)this.soles.push({x:c.at.x,y:street.height(c.at.x,c.at.z,o.position.y),z:c.at.z,yaw:-o.rotation.y,scale:c.wide,opacity:1/Math.sqrt(c.wide)})
   if(street&&!q.vy&&q.hp>0&&!lies)for(const f of o.gait.feet)if(f.t>=1)this.soles.push({x:f.x,y:f.y,z:f.z,yaw:f.yaw,scale:1,opacity:1-Math.min(1,Math.abs(f.tilt)*1.4)})
  }
  for(const [id,o] of this.others)if(!here.has(id)){this.remove(o);o.dispose();this.others.delete(id)}
 }
 update(sim:Simulation,p:Player,quality:number,dt:number,view?:T.Frustum,magnification=1,paving?:Paving,frame?:Company){
  if(this.world!==sim){this.clocks.clear();this.worn.clear();this.fallen.clear();this.world=sim}
  const {mesh,phase,palette}=this.far
  mesh.count=0
  this.soles.length=0
  const taken=new Uint16Array(shirts.length)
  const room=p.inside?sim.access.find(a=>a.id===p.inside):undefined
  const limit=Math.max([180,300,490,780][quality],frame?.reach??0)
  // Only bodies awake in the simulation can be within the crowd range.
  const all=(sim.active??sim.state.zombies).filter(a=>a.inside===p.inside&&poses(a,p)<limit**2)
  const near=this.menagerie.draw(all,sim,p,quality,dt,q=>room?lobbyY(room,q.z):paving&&!p.roof&&q.y>=0?paving.height(q.x,q.z,sim.ground(q.x,q.z,q.y)):sim.support(q.x,q.z,q.y+.5).y,view)
  // A Brood is a mound of flesh, drawn apart from the crowd.
  this.nest(near.filter(a=>a.kind==='brood'))
  const entities:(Zombie|Player)[]=near.filter(a=>a.kind!=='brood')
  const together=Object.values(sim.state.players).some(q=>q.id!==p.id)
  if(this.maker&&(together||this.others.size))this.company(sim,p,quality,dt,view,magnification,paving,frame)
  else if(together){
   void this.recruit()
   for(const other of Object.values(sim.state.players))if(other.id!==p.id&&other.inside===p.inside)entities.push(other)
  }
  // During zoom, spend the existing skin budget on actors enlarged on
  // screen. Keep clocks for the remaining actors so the motion continues.
  const enlarged=new Set<Zombie|Player>()
  if(view&&magnification>1){
   const test=new T.Sphere(new T.Vector3(),1.35)
   for(const a of entities){
    test.center.set(a.x,a.y+.93,a.z)
    if(view.intersectsSphere(test))enlarged.add(a)
   }
  }
  const still=(a:Zombie|Player)=>'kind' in a&&a.hp<=0&&a.dead>settled
  // The dead behind your back need no body of their own, nor, where there are
  // few to go round, do the living there. A Heavy stands out over the rest.
  const about=new T.Sphere(new T.Vector3(),.5),few=quality<2
  const unseen=(a:Zombie|Player)=>{
   if(!view||!('kind' in a))return false
   const lies=still(a)
   if(!lies&&!few)return false
   about.radius=lies?.5:1.3;about.center.set(a.x,a.y+(lies?.3:1),a.z)
   return !view.intersectsSphere(about)
  }
  // Of two as near the one in the middle of the view goes first.
  const aside=(a:Zombie|Player)=>1+.7*(1-Math.cos(Math.atan2(a.x-p.x,p.z-a.z)-(p.yaw||0)))
  const score=(a:Zombie|Player)=>unseen(a)?Infinity:poses(a,p)*(few?aside(a):1)/(enlarged.has(a)?magnification*magnification:1)*(few&&'kind' in a&&a.kind==='heavy'?.5:1)
  const nearCount=closest(entities,score,still,a=>!!this.clocks.get(a.id)?.close,[9,16,25,40][quality],[15,24,34,46][quality]**2,[2,3,5,8][quality])
  const mates=Object.values(sim.state.players).filter(q=>q.hp>0)
  this.eyes.begin(p,frame?.lamp??(p.inside?0:1-this.menagerie.day),quality,dt,frame?.haze??((this.parent as T.Scene|null)?.fog as T.FogExp2|null)?.density,frame?.tubes)
  for(let rank=0;rank<entities.length;rank++){
   const a=entities[rank]
   const z='kind' in a?a:null
   const crawl=z?.kind==='crawler',rush=z?.kind==='runner'||z?.kind==='spire'||z?.kind==='howler'||z?.act==='burst'
   const form=z?build(z):{scale:1,width:1},scale=form.scale
   // The scene has raised pavement over the simulation terrain. Project
   // only outdoor actors at street level, never a roof or a lobby.
   // Someone aboard a craft stands on its floor, and does not walk.
   const borne=!z&&!!((a as Player).seat||(a as Player).vehicle)
   const street=paving&&!a.inside&&!a.roof&&a.y>=0&&!borne?paving:undefined
   // The pavement lookup is the costliest part of a crowd frame. A body moves
   // a few centimetres per frame, so keep its kerb height until it has gone
   // a third of a metre (more further out), where the change is invisible.
   const was=this.clocks.get(a.id)
   const settle=poses(a,p)<60*60?.35:1.5
   const level=!street?a.y:was?.level!==undefined&&Math.abs(a.x-was.lx)<settle&&Math.abs(a.z-was.lz)<settle&&Math.abs(a.y-was.level)<.6?was.level:street.height(a.x,a.z,a.y)
   const held=was!==undefined&&was.level===level,lx=held?was.lx:a.x,lz=held?was.lz:a.z
   const identity=hash(a.id),variant=z?z.look??identity%looks:styles+living[personOf(a.id).index]
   const cycle=z?gaitOf(z,identity%looks%3):identity%looks%3
   const prior=this.clocks.get(a.id),speed=borne?0:Math.abs(a.speed)
   const moved=prior?Math.hypot(prior.x-a.x,prior.z-a.z):0
   const own=prior?.own??new Bearing()
   // One that lies still has nothing left to do.
   const gone=!!z&&still(z)
   if(z&&!gone)own.heed(z,dt)
   // Up on a pile it crawls over the others; at the foot of one it holds them up.
   const heaped=!!z?.pile&&!z.dead,aloft=heaped&&a.y-sim.ground(a.x,a.z)>.35
   const feeding=!!z?.meal&&!z.dead&&!crawl&&!z.climb&&speed<.05
   // Driven back it steps back; turning on the spot it shuffles round.
   const turned=prior&&z&&!crawl&&!z.dead?Math.abs(Math.atan2(Math.sin(a.yaw-prior.yaw),Math.cos(a.yaw-prior.yaw))):0
   const back=!!prior&&moved<.8&&(a.x-prior.x)*Math.sin(a.yaw)-(a.z-prior.z)*Math.cos(a.yaw)<-.2*moved
   const rate=stride/gait(rush,cycle).pace
   const delta=borne||z?.dead?0:heaped?dt*(.7+.5*seeds(a.id)):moved>.8||!prior?speed*dt:(back?-moved:moved)+(speed<.3?Math.min(.05,turned)*.35:0)
   const t=(prior?.t??z?.phase??0)+delta*rate/scale
   // It holds its breath while it takes you in.
   const breath=(prior?.breath??z?.phase??0)+dt*2.35*(z?.act==='notice'||z?.act==='stare'?0:z?.act==='heed'?.4:1)
   const going=z?.dead?0:Math.max(speed,dt>0?Math.min(.7,(turned/dt)*.3):0,z?.stun&&dt>0?Math.min(1,moved/dt*.6):0)
   const paceWeight=prior?T.MathUtils.damp(prior.pace,going,18,dt):going
   const motion=gone&&rank>=nearCount&&prior?.motion&&!prior.close?prior.motion:rank>=nearCount||!z?crowdSample(t,breath,aloft?1:paceWeight,cycle,rush,crawl||aloft,z?.dead??0,feeding?0:z?.attack??0,aloft?0:z?.climb??0,dt,prior?.motion,this.worn.get(a.id)?.motion,z?.attack?blow(z):undefined,z?.dead?{fall:onto[fateOf(z)]}:feeding?{feed:breath/2.35}:{reel:own.reeling}):undefined
   const clock=this.worn.get(a.id)??{own,yaw:0,close:false,x:0,z:0,t:0,breath:0,pace:0,left:0,right:0,motion:undefined,lx:0,lz:0,level:undefined,into:0,ebb:0,poise:1,wreck:undefined}
   clock.own=own;clock.yaw=a.yaw;clock.close=rank<nearCount;clock.x=a.x;clock.z=a.z;clock.t=t;clock.breath=breath;clock.pace=paceWeight;clock.left=clock.right=0;clock.motion=motion
   clock.lx=lx;clock.lz=lz;clock.level=street?level:undefined
   const who=clock.wreck=z?prior?.wreck?.kind===z.kind?prior.wreck:wreck(z,cycle):undefined
   // Kneeling and climbing take the carriage over, a little at a time.
   const kneed=!!z&&z.act==='knee'&&!z.dead,upright=!feeding&&!kneed&&!heaped
   clock.poise=clamp((prior?.close?prior.poise:upright?1:0)+(upright?dt:-dt)/.3,0)
   along(clock,prior,z,dt)
   this.clocks.set(a.id,clock)
   if(prior)this.worn.set(a.id,prior)
   if(z&&rank<nearCount){
    const pool=this.near[variant],index=taken[variant]++
    let m=pool[index]
    if(!m){
     m=index?clone(pool[0]) as T.SkinnedMesh:this.figure(variant)
     pool.push(m);this.add(m)
    }
    const carved=!!m.userData.sculpted
    orient(m,a,crawl?room:undefined);m.scale.set(scale*form.width,scale,scale*form.width);m.visible=true
    if(street)m.position.y=level
    const going=surge(t,gait(rush,cycle),clamp(paceWeight*1.41,0))
    const feet=[0,1].map(j=>{
     const f=strideFoot(t,j,rush,cycle,clamp(paceWeight*1.41,0))
     // At rest one foot is ahead of the other.
     if(who&&!crawl)f.reach+=who.feet[j]*(1-clamp(paceWeight*1.41,0))
     const lateral=(j?1:-1)*.099*scale
     const x=a.x+lateral*Math.cos(a.yaw)+scale*(f.reach+going)*Math.sin(a.yaw)
     const depth=a.z+lateral*Math.sin(a.yaw)-scale*(f.reach+going)*Math.cos(a.yaw)
     // Sample the uphill edge of the sole. The ankle can still be on
     // the previous tread while a toe or heel projects into the riser.
     const cos=Math.cos(a.yaw)
     const sole=room&&room.name!=='garage'?scale*((cos>0?.191:-.089)*cos+.078*Math.abs(Math.sin(a.yaw))):0
     const floor=room?lobbyY(room,depth-sole):a.roof||a.y<0?a.y:sim.ground(x,depth,a.y)
     const surface=street?.height(x,depth,floor)??floor
     // Use the same contact as the leg solve. The dark patch lightens
     // through the swing and vanishes when the foot leaves the ground.
     if(street&&!crawl&&!z.dead&&!z.climb&&!feeding&&f.lift<.115){
       this.soles.push({x,y:surface,z:depth,yaw:a.yaw,scale,opacity:(1-f.lift/.115)**2})
     }
     f.floor=clamp((surface-level)/scale,-.27,.32)
     return f
    })
    const swing=clock.ebb&&!z.climb&&!feeding?swingAt(styleOf(z),clock.into,blowAt(z),period(z.kind)):undefined
    const hand=swing?handOf(z):1
    // It steps in as far as there is room: not through whoever is watching.
    const on=swing?Math.min(swing.on,Math.max(0,Math.sqrt(poses(a,p))/scale-.86)):0
    if(swing){
     swing.weight*=clock.ebb
     if(!crawl)lunge(feet,swing,hand,on)
    }
    const bones=m.skeleton.bones
    if(m.userData.fallen){
     m.skeleton.pose()
     m.userData.fallen=false
    }
    const prone=crawl||aloft,mode:Mode=feeding?'kneel':kneed?'knee':aloft?'scramble':heaped?'brace':crawl?'crawl':rush?'run':'walk'
    pose(bones,t,rush,prone,cycle,own.sink,swing,hand,heaped?0:z.climb??0,paceWeight,feet,breath,on)
    // 'you' is the player who has just gone down (src/nerves.ts).
    if(feeding)kneel(bones,breath/2.35,(Math.imul(identity,0x9e3779b1)>>>0)/4294967296,z.meal==='you')
    else if(kneed)buckle(bones,own.spent)
    else if(aloft)scramble(bones,t*1.6)
    else if(heaped)brace(bones,breath*1.7)
    const phase=(Math.imul(identity,0x9e3779b1)>>>0)/4294967296
    const held=swing?.weight??0,gape=held*(swing?.jaw??0)
    const pant=.5+.5*Math.sin(breath*(1.08+.24*phase)+phase*stride)
    const open=z.dead?.17:jaw(z,own.spent,Math.min(1,(.055+.16*phase+(rush?.41:.19)*pant)*(1-held)+gape))
    if(carved){gesture(bones,phase,breath,open,held,!!z.dead,prone||!upright,swing?.open);wear(m,who!,breath,clock.poise*(1-held),crawl,!feeding&&!kneed&&!aloft,warmth(z))}
    else{
     m.morphTargetInfluences![0]=z.dead?0:eyelidWeight(breath/2.35,phase)
     m.morphTargetInfluences![1]=open
    }
    if(!prone&&upright&&!z.dead){
     // An independent head turn and uneven arm lead keep adjacent idle
     // silhouettes moving without disturbing the foot targets or contacts.
     const drift=breath*(.47+.36*phase)+phase*stride
     const calm=(1-held)*(1-own.firm),settle=(1-.68*clamp(paceWeight,0,1))*calm
     const glance=Math.sin(drift)+.24*Math.sin(drift*3.4)
     bones[2].rotation.y+=glance*.19*settle
     bones[2].rotation.x+=Math.cos(drift*1.28)*.071*settle
     bones[2].rotation.z+=Math.sin(drift*.64)*.068*calm
     const reach=((phase-.5)*.39+.081*glance)*calm
     bones[3].rotation.x+=reach
     bones[7].rotation.x-=reach
     shoulderRoom(a,clock,entities,nearCount,moved<.8?prior:undefined,dt)
     if((clock.left||clock.right)&&!swing)yieldShoulder(bones,clock)
     own.gather(bones,z,dt)
     own.twitch(bones,breath,phase,(1-held)*(1-own.firm*.6))
     own.look(bones,z,mates.length>1?mates.reduce((b,q)=>q.inside===a.inside&&poses(q,a)<poses(b,a)?q:b):mates[0],dt,held)
    }
    if(!z.dead){
     if(!feeding&&!heaped)own.reel(bones,dt,crawl)
     own.settle(bones,mode,dt)
     // Up the slope of the others.
     if(own.tilt(aloft?1.02:0,dt))m.rotation.set(own.slope,-a.yaw,0,'YXZ')
    }
    if(z.dead){
     let drop=this.fallen.get(a.id)
     if(!drop){
      own.recall(bones)
      drop=new Collapse(bones,z,crawl?undefined:room,scale)
      this.fallen.set(a.id,drop)
      for(let i=0;i<Math.min(25,Math.floor(z.dead*10));i++)drop.update(bones,.1)
     }
     drop.update(bones,dt)
     m.userData.fallen=true
    }
    if(room&&!z.dead&&!z.climb)plantContact(m,room,crawl)
    if(street&&crawl&&!z.dead&&!z.climb){
      // A prone body spans more than two metres. Fit its length to
      // the street grade before bringing the grounded hand into contact.
      const dx=Math.sin(a.yaw),dz=-Math.cos(a.yaw)
      const end=(n:number)=>{
        const x=a.x+dx*n,z=a.z+dz*n
        return street.height(x,z,sim.ground(x,z,a.y))
      }
      const front=end(1),rear=end(-1)
      m.rotation.set(clamp(Math.atan((front-rear)/2),-.18,.18),-a.yaw,0,'YXZ')
      m.position.y=Math.max(level,(front+rear)*.5)+.018
    }
    if(room&&z.dead)this.fallen.get(a.id)!.seat(m,room,z.dead)
    // Keep animation, neighbour contacts and pool order independent of
    // the camera. Allow full climbing height plus the outstretched arm.
    // Fallen bodies can travel away from the original floor contact.
    if(view&&!z.dead)m.visible=view.intersectsSphere(this.bounds.set(m.position,3.2*scale))
    if(!z.dead&&m.visible&&this.eyes.wants(poses(a,p),z.alert>0&&!p.inside))this.eyes.near(m,who!.seed,z.alert>0&&!p.inside)
   }else if(motion&&mesh.count<2048){
    own.away()
    const o=this.obj,lay=z?.dead?this.fallen.get(a.id)?.rest:undefined
    orient(o,a,crawl||z?.dead?room:undefined);o.scale.set(scale*form.width,scale,scale*form.width)
    if(street)o.position.y=level
    if(aloft)o.rotation.set(1.02,-a.yaw,0,'YXZ')
    // One that had a body of its own lies on as it fell.
    if(lay&&!crawl){
     const {from,to}=lying(lay.on),bed=this.far.rests[lay.on],turn=a.yaw+lay.way-bed.way
     motion.from=from;motion.to=to;motion.weight=0
     o.rotation.set(0,-turn,0)
     o.position.x+=scale*((lay.x*Math.cos(a.yaw)-lay.z*Math.sin(a.yaw))-(bed.x*Math.cos(turn)-bed.z*Math.sin(turn)))
     o.position.z+=scale*((lay.x*Math.sin(a.yaw)+lay.z*Math.cos(a.yaw))-(bed.x*Math.sin(turn)+bed.z*Math.cos(turn)))
    }
    o.updateMatrix()
    if(view&&!view.intersectsSphere(this.bounds.copy(this.far.envelope).applyMatrix4(o.matrix)))continue
    phase.setXYZ(mesh.count,motion.from,motion.to,motion.weight)
    const tint=z?lights[variant]:shirt.setHex(personOf(a.id).dyes.top)
    palette.setXYZW(mesh.count,tint.r,tint.g,tint.b,variant+64*(who?who.lost&63:0)+.999*(z?warmth(z):heats.survivor))
    if(who&&!z!.dead&&this.eyes.wants(poses(a,p),z!.alert>0&&!p.inside))this.eyes.far(this.far.glances,motion.from,motion.to,motion.weight,o.matrix,who.seed,z!.alert>0&&!p.inside)
    mesh.setMatrixAt(mesh.count++,o.matrix)
   }
  }
  this.eyes.end()
  // How a body fell is kept for as long as it is about, whoever draws it.
  if(this.fallen.size){const here=new Set(near.map(a=>a.id));for(const key of this.fallen.keys())if(!here.has(key))this.fallen.delete(key)}
  for(let j=0;j<this.near.length;j++){
   for(let i=taken[j];i<this.near[j].length;i++)this.near[j][i].visible=false
  }
  // Ranges count components rather than instances. Reset even on an empty
  // frame in case the previous draw never reached the GPU.
  for(const attr of [phase,palette,mesh.instanceMatrix]){
   attr.clearUpdateRanges()
   if(mesh.count){
    attr.addUpdateRange(0,mesh.count*attr.itemSize)
    attr.needsUpdate=true
   }
  }
 }
}
