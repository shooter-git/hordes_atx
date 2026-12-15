import {byFirst} from './firstGrade'
import {firstBridge} from './firstBridge'
import {firstSurface} from './firstStreet'
import {isFirst,firstLocal} from './firstPlan'
import {pfluger} from './pflugerPlan'
import {pflugerBridge} from './pfluger'
import {deckJoint} from './deckJoint'
import parking from './data/parking.json'
import {parkingLines} from './parking'
import {inLane} from './clearance'
import {docks,confluence} from './landings'
import {landings,bridgeWidth} from './landingPlan'
import {within} from './city'
import {bridgeLamp} from './lampSites'
import {embankment} from './banks'
import * as T from 'three'
import {Batch,random,type V,lit} from './mesh'
import type {World,Point,Road} from './world'
import shore from './data/lakeside.json'
import {grove} from './trees'

const concrete=0xb3a792, stone=0x897f70, trim=0xd2c9ba
const metal=0x565957, steel=0x444949, rail=0x797771
const train=shore.track as Point[]
const banks=shore.trees as Point[]
type Local=(along:number,side:number,height:number)=>V

function frame(a:Point,b:Point,y:number){
  const l=Math.hypot(b[0]-a[0],b[1]-a[1])
  const dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l
  const at:Local=(t,s,h)=>[a[0]+dx*t+dz*s,y+h,a[1]+dz*t-dx*s]
  return {l,at,angle:Math.atan2(dx,dz)}
}
function add(group:T.Group,b:Batch,name:string){
  if(!b.pos.length)return
  const m=b.mesh()
  m.name=name
  group.add(m)
}

// OSM way 170833594. Plate girders and stone piers follow the mapped alignment.
function railway(group:T.Group){
  const b=new Batch(),rnd=random(1886)
  const rust=[0x544639,0x75604d,0x61564b,0x5c4738]
  const panels=[0x448994,0x344960,0xac6340,0x75474a,0xbe9d58,0xd5c8a4,0x4f7268]
  for(let i=1;i<train.length;i++){
    const {at,l,angle}=frame(train[i-1],train[i],12.3)
    const n=Math.ceil(l/29.6),span=l/n
    b.box(0x4b4037,...at(l*.5,0,0),4.22,.416,l+.077,angle)
    for(const s of [-1,1]) {
      b.box(steel,...at(l*.5,.716*s,.38),.098,.168,l+.03,angle)
      b.box(metal,...at(l*.5,2.08*s,1.96),.061,.084,l+.074,angle)
    }
    for(let t=.35;t<l;t+=1.11)b.box(0x664d37,...at(t,0,.255),3.51,.11,.235,angle)
    for(let j=0;j<n;j++){
      const start=j*span,mid=start+span*.5
      b.box(stone,...at(start,0,-8.88),4.88,12.026,2.27,angle)
      b.box(steel,...at(start,0,-1.46),4.12,2.432,1.54,angle)
      b.box(0x907259,...at(start,0,-3.014),5.43,.738,2.921,angle)
      b.box(0x69503c,...at(start,0,-11.53),5.292,2.84,2.667,angle)
      for(const s of [-1,1]){
        const w=s*1.84
        b.box(rust[j%4],...at(mid,w,.12),.342,2.541,span-.052,angle)
        b.box(steel,...at(mid,w,-1.172),.548,.144,span,angle)
        for(let k=.3;k<span;k+=2.61){
          b.box(steel,...at(start+k,w,.113),.481,2.473,.096,angle)
          b.box(metal,...at(start+k,2.08*s,1.49),.078,.97,.084,angle)
          // Abstract weathered paint bands, without lettering or copied artwork.
          if(rnd()<.8){
            const a=start+k+.17,bx=start+Math.min(k+2.39,span-.06),z=s*2.024
            if(bx<=a)continue
            b.quad(at(a,z,-.82),at(a,z,1.19-rnd()*.49),at(bx,z,1.24-rnd()*.7),at(bx,z,-.79),panels[Math.floor(rnd()*panels.length)])
          }
        }
      }
    }
  }
  add(group,b,'Rail crossing')
}

// Congress retains the earlier arches beneath the wider box girders.
function arches(b:Batch,road:Road,count:number,span:number,start:number){
  const congress=span>34,drop=congress?8.47:5.32
  const {at,angle}=frame(road.p[0],road.p[road.p.length-1],road.bridge!)
  const depth=road.bridge!-1
  const rib=(t:number)=>-1.36-drop*(2*t-1)**2
  for(let j=0;j<=count;j++){
    const cut=!congress&&j===0?11:0
    const base=start+j*span+cut
    for(const s of [-1,1]){
      const w=(congress?6.1:7.86)*s
      b.box(stone,...at(base,w,-depth*.62),1.99,depth+.76,1.559,angle)
      b.box(concrete,...at(base,w,-1.44),2.698,.915,2.083,angle)
      if(j===count)continue
      for(let k=0;k<14;k++){
        const t=k/14,q=(k+1)/14,a=base+(span-cut)*t,e=base+(span-cut)*q
        const h=rib(t),H=rib(q)
        b.quad(at(a,w,h),at(e,w,H),at(e,w,H-.93),at(a,w,h-.93),concrete)
        b.quad(at(a,w,h-.93),at(e,w,H-.93),at(e,w-s*.95,H-.93),at(a,w-s*.95,h-.93),stone)
        if(k%2===0&&k>0&&h<-1.9)
          b.box(concrete,...at(a,w-s*.36,h*.5-.53),.607,-h-1.056,.455,angle)
      }
    }
  }
}
function details(group:T.Group,r:Road,roads:Road[]){
  const b=new Batch(),w=bridgeWidth(r)*.5
  const board=r.name==='Boardwalk Trail',ped=board||r.name==='Pfluger Bridge'
  const congress=r.name==='CONGRESS AVE'||r.name==='S CONGRESS AVE'
  for(let i=1;i<r.p.length;i++){
    const {l,angle,at}=frame(r.p[i-1],r.p[i],r.bridge!)
    const mid=l/2,n=Math.ceil(l/(board?2.6:3.25))
    const joint=congress?deckJoint(roads,r,i):undefined
    const beam=(color:number,d:number,h:number,width:number,height:number,extra:number)=>{
      if(joint)joint.beam(b,color,d,h,width,height)
      else b.box(color,...at(mid,d,h),width,height,l+extra,angle)
    }
    // Keep the deck silhouette when the street detail tile streams out.
    b.quad(at(0,-w,-.22),at(l,-w,-.22),at(l,w,-.22),at(0,w,-.22),ped?concrete:steel)
    for(const s of [-1,1]){
      const side=w*s
      beam(ped?metal:stone,side,-.398,.291,.709,.062)
      if(!ped){
        const walk=congress?3.08:1.99
        beam(concrete,s*(w-walk/2),.08,walk,.18,.12)
        beam(trim,s*(w-walk+.034),.154,.125,.113,.09)
        beam(concrete,s*(w-.822),-1.264,1.096,.735,.057)
      }
      // The east walk in the 2024 river photograph has three
      // horizontal metal rails. The City centerlines run opposite ways.
      if(congress && s*(r.p[i][1]-r.p[i-1][1])>0){
        for(const height of [.53,.86,1.22])
          beam(0xbfc3be,side,height,.127,.096,.07)
        const posts=Math.ceil(l/2.63)
        for(let j=0;j<posts;j++){
          if(j===0&&joint?.skipFirst)continue
          const t=j===0&&joint?joint.start*side:j*l/posts
          b.box(0xc3b49d,...at(t,side,.674),.156,1.092,.143,angle)
          b.box(0xa59783,...at(t,side,.255),.31,.25,.31,angle)
        }
      }else{
        beam(ped?rail:trim,side,1.204,ped?.104:.303,ped?.083:.195,.125)
        beam(ped?steel:concrete,side,.296,.192,ped?.092:.279,.066)
        for(let j=0;j<n;j++){
          const t=j*l/n
          if(j!==0||!joint?.skipFirst)b.box(ped?steel:concrete,...at(j===0&&joint?joint.start*side:t,side,.593),.152,1.203,ped?.095:.327,angle)
          if(!ped){
            for(let k=1;k<=4;k++){
              const m=t+k*l/(n*5)
              b.quad(at(m-.069,side,.38),at(m+.069,side,.38),at(m+.069,side,1.12),at(m-.069,side,1.12),concrete)
            }
          }
        }
      }
      if(congress){
        const d=s*6.96
        beam(0xdddcca,d,.111,.142,.021,0)
        for(let t=5;t<l-1;t+=11.7){
          b.box(0x474844,...at(t,d,.155),.232,.082,1.51,angle)
          b.cyl(0xefeee3,...at(t,d,.58),.048,.827,0,0,7)
          b.cyl(0xaaa895,...at(t,d,.862),.05,.068,0,0,7)
        }
      }
      if(ped)for(let k=0;k<4;k++){
        const y=.476+k*.171
        b.quad(at(0,side,y),at(l,side,y),at(l,side,y+.029),at(0,side,y+.029),rail)
      }
      if(!ped)for(let t=bridgeLamp.first;t<l;t+=bridgeLamp.spacing){
        b.cyl(concrete,...at(t,side,1),.213,2,0,0,8)
        b.cyl(metal,...at(t,side,4.85),.097,7.62,0,0,8)
        b.box(rail,...at(t,side-.773*s,9.11),1.923,.091,.094,angle,0,-s*.553)
        b.box(trim,...at(t,side-bridgeLamp.reach*s,9.512),1.064,.18,.458,angle)
      }
    }
    if(ped){
      for(let t=1.43;t<l;t+=1.43)b.quad(at(t,-w,.073),at(t,w,.073),at(t+.038,w,.073),at(t+.038,-w,.073),stone)
      if(!board&&l>7){
        b.box(steel,...at(mid,0,-1.19),w*1.96,.593,1.24,angle)
        b.box(steel,...at(mid,0,-6.31),.792,4.02,1.22,angle)
        for(const s of [-1,1])
          b.box(metal,...at(mid,s*w*.33,-3.041),.398,4.21,.731,angle,0,-.68*s)
      }
    }
  }
  if(congress)arches(b,r,4,36.3,0)
  if(r.name==='S LAMAR BLVD')arches(b,r,6,32,9)
  add(group,b,r.name!)
}

export function bridges(world:World,asphalt:T.Material,grade:(x:number,z:number)=>number):T.Group {
  const group=new T.Group()
  railway(group)
  if(world.roads.some(isFirst)){
    const deck=new Batch(),lights=new Batch(),paving=new Batch()
    firstSurface(paving,deck,world,grade)
    firstBridge(deck,lights)
    add(group,deck,'Drake Bridge')
    group.add(lights.mesh(lit),paving.mesh(asphalt))
  }
  const names=['CONGRESS AVE','S CONGRESS AVE','S LAMAR BLVD','Boardwalk Trail']
  for(const road of world.roads)
    if(road.bridge&&names.includes(road.name??''))details(group,road,world.roads)
  if(world.roads.some(r=>r.name==='Pfluger Bridge')){
    const deck=new Batch(),lights=new Batch()
    pflugerBridge(deck,lights,pfluger)
    add(group,deck,'Pfluger Bridge')
    group.add(lights.mesh(lit))
  }
  const t=world.terrain
  const ground=(x:number,z:number)=>{
    if(byFirst(x,z))return grade(x,z)
    const a=(x-t.x)/t.step,b=(z-t.z)/t.step
    const j=Math.floor(b)*t.cols+Math.floor(a)
    const y=(i:number)=>t.heights[i]*(1-a%1)+t.heights[i+1]*(a%1)
    return y(j)*(1-b%1)+y(j+t.cols)*(b%1)
  }
  group.add(embankment(world,ground))
  add(group,parkingLines(world,ground),'West Fifth and south bank parking')
  const waterfront=new Batch()
  docks(waterfront)
  confluence(waterfront,ground)
  add(group,waterfront,'Rowing docks and Confluence walk')
  group.add(grove(parking.planting as Point[],ground))
  const cells=new Map<number,Point[]>()
  const paths={...world,roads:Object.values(landings.walks).map(p=>({p,w:5.8}))}
  for(const p of banks){
    // Dense returns inside the spiral are represented by the lower measured crowns.
    if(Math.hypot(p[0]+1473.33,p[1]-948.36)<10.4)continue
    if(byFirst(...p)){
      const {s,d}=firstLocal(...p)
      if(s>-22&&s<280&&Math.abs(d)<(s>194?22:20))continue
    }
    if(inLane(paths,...p))continue
    if(landings.docks.some(d=>within(...p,d.p,2.8)))continue
    const key=Math.floor(p[0]/620)*100+Math.floor(p[1]/620)
    if(!cells.has(key))cells.set(key,[])
    cells.get(key)!.push(p)
  }
  for(const points of cells.values())group.add(grove(points,ground,true))
  return group
}
