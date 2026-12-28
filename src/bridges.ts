import { bats } from './bats'
import { guitarist } from './shores'
import {cityLamps} from './signArt'
import {byLattice,latticeClearance} from './lattice'
import {byFirst} from './firstGrade'
import {firstBridge} from './firstBridge'
import {firstSurface} from './firstStreet'
import {isFirst,firstLocal} from './firstPlan'
import {pfluger} from './pflugerPlan'
import {pflugerBridge} from './pfluger'
import {riverPlans,riverFor} from './riverPlan'
import {riverSurface,nearRail} from './riverSurface'
import {riverBridge} from './riverBridges'
import {byRiver} from './riverGrade'
import parking from './data/parking.json'
import {parkingLines} from './parking'
import {inLane} from './clearance'
import {docks,confluence} from './landings'
import {landings} from './landingPlan'
import {within} from './city'
import { shoring } from './banks'
import { crossing } from './unionArt'
import * as T from 'three'
import {Batch,type V} from './mesh'
import { streetLit } from './poolLight'
import type {World,Point,Road} from './world'
import shore from './data/lakeside.json'
import {grove} from './trees'

const concrete=0xb3a792, stone=0x897f70
const metal=0x565957, steel=0x444949, rail=0x797771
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

/** What is painted on a bridge, in the light of its own lamps like its asphalt. */
function painted(group:T.Group,lines:Batch,paint?:T.Material){
  streetLit(lines)
  const m=lines.mesh(paint)
  m.name='Bridge paint'
  group.add(m)
}

function boardwalk(group:T.Group,r:Road){
  const b=new Batch(),w=r.w/2
  for(let i=1;i<r.p.length;i++){
    const {l,angle,at}=frame(r.p[i-1],r.p[i],r.bridge!)
    b.quad(at(0,-w,-.22),at(l,-w,-.22),at(l,w,-.22),at(0,w,-.22),concrete)
    for(const sign of [-1,1]){
      const side=w*sign
      for(const [h,width,height,c] of [[-.398,.291,.709,metal],[1.204,.104,.083,rail],[.296,.192,.092,steel]])
        b.box(c,...at(l/2,side,h),width,height,l+.04,angle)
      const n=Math.ceil(l/2.6)
      for(let j=0;j<n;j++)b.box(steel,...at(j*l/n,side,.593),.152,1.203,.095,angle)
      for(let k=0;k<4;k++){
        const y=.476+k*.171
        b.quad(at(0,side,y),at(l,side,y),at(l,side,y+.029),at(0,side,y+.029),rail)
      }
    }
    for(let t=1.43;t<l;t+=1.43)b.quad(at(t,-w,.073),at(t,w,.073),at(t+.038,w,.073),at(t+.038,-w,.073),stone)
  }
  add(group,b,r.name!)
}

export function* bridges(group:T.Group,world:World,asphalt:T.Material,grade:(x:number,z:number)=>number,earth?:T.Material,paint?:T.Material) {
  const span=new Batch()
  yield* crossing(span)
  const railway=span.mesh(paint)
  railway.name='Rail crossing'
  group.add(railway)
  yield
  if(world.roads.some(isFirst)){
    const deck=new Batch(),lights=new Batch(),paving=new Batch(),lines=new Batch()
    firstSurface(paving,lines,world,grade)
    painted(group,lines,paint)
    yield
    firstBridge(deck,lights)
    add(group,deck,'Drake Bridge')
    group.add(lights.mesh(cityLamps),paving.mesh(asphalt))
    yield
  }
  for(const p of riverPlans){
    if(!world.roads.some(r=>riverFor(r)===p))continue
    const deck=new Batch(),lights=new Batch(),paving=new Batch(),lines=new Batch()
    riverSurface(paving,lines,p,grade)
    painted(group,lines,paint)
    yield
    riverBridge(deck,lights,p)
    add(group,deck,p.id==='lamar'?'Lamar Boulevard Bridge':'Congress Avenue Bridge')
    group.add(lights.mesh(cityLamps),paving.mesh(asphalt))
    yield
  }
  for(const road of world.roads)if(road.bridge&&road.name==='Boardwalk Trail'){
    boardwalk(group,road)
    yield
  }
  if(world.roads.some(r=>r.name==='Pfluger Bridge')){
    const deck=new Batch(),lights=new Batch()
    pflugerBridge(deck,lights,pfluger)
    yield
    add(group,deck,'Pfluger Bridge')
    group.add(lights.mesh(cityLamps))
    yield
  }
  if(world.roads.some(r=>riverFor(r)===riverPlans.find(p=>p.id!=='lamar'))){
    const shore=new Batch()
    guitarist(shore,grade)
    add(group,shore,'Guitarist statue')
    group.add(bats())
    yield
  }
  const t=world.terrain
  const ground=(x:number,z:number)=>{
    if(byFirst(x,z)||byRiver(x,z)||byLattice(x,z))return grade(x,z)
    const a=(x-t.x)/t.step,b=(z-t.z)/t.step
    const j=Math.floor(b)*t.cols+Math.floor(a)
    const y=(i:number)=>t.heights[i]*(1-a%1)+t.heights[i+1]*(a%1)
    return y(j)*(1-b%1)+y(j+t.cols)*(b%1)
  }
  group.add(yield* shoring(world,ground,earth))
  yield
  add(group,parkingLines(world,ground),'West Fifth and south bank parking')
  yield
  const waterfront=new Batch()
  docks(waterfront)
  confluence(waterfront,ground)
  add(group,waterfront,'Rowing docks and Confluence walk')
  yield
  group.add(grove(parking.planting as Point[],ground))
  const cells=new Map<number,Point[]>()
  const paths={...world,roads:Object.values(landings.walks).map(p=>({p,w:5.8}))}
  for(const p of banks){
    if(world.zilker?.has(...p))continue
    // Dense returns inside the spiral are represented by the lower measured crowns.
    if(Math.hypot(p[0]+1473.33,p[1]-948.36)<10.4)continue
    if(byFirst(...p)){
      const {s,d}=firstLocal(...p)
      if(s>-22&&s<280&&Math.abs(d)<(s>194?22:20))continue
    }
    if(latticeClearance(p[0],p[1],4)||nearRail(...p)||inLane(paths,...p))continue
    if(landings.docks.some(d=>within(...p,d.p,2.8)))continue
    const key=Math.floor(p[0]/620)*100+Math.floor(p[1]/620)
    if(!cells.has(key))cells.set(key,[])
    cells.get(key)!.push(p)
  }
  for(const points of cells.values())group.add(grove(points,ground,true))
}
