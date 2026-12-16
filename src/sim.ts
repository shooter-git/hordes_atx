import { openingHour, simulationHz } from './gridPower'
import {atTrailBridge, recoverTrail, spanHeight, trailBarrier} from './butlerPlan'
import {austonian} from './secondWestPlan'
import {frostId} from './fourthEastPlan'
import {latticeRail} from './lattice'
import {byRiver,riverDeck,riverBarrier,recoverRiver} from './riverGrade'
import {firstDeck,firstBarrier,recoverFirstWater} from './firstGrade'
import {firstAt,firstLocal,firstRoadHalf,firstRoadY} from './firstPlan'
import {byPfluger,byFirst,underLamar,recoverSpan,pflugerDeck} from './bridgeGrade'
import {countyGarage,garageWalk} from './garagePlan'
import {byCivic,civicBlock} from './civicGrade'
import {atPlaza} from './libraryPlan'
import parking from './data/parking.json'
import {plant} from './roofPlan'
import {mallRise} from './universityPlan'
import type { World } from './world'
export type Role='runner'|'marksman'|'clearer'
export type Command={forward?:number,right?:number,yaw?:number,pitch?:number,fire?:boolean,aim?:boolean,sprint?:boolean,jump?:boolean,reload?:boolean,use?:boolean,cycle?:number,slot?:number,brake?:boolean,assist?:boolean}
export type Pos={x:number,y:number,z:number}
export type Body=Pos & {jumpFloor?:number,id:string,yaw:number,hp:number,inside:string,roof:string,speed:number}
export type Item={name:string,ammo:number,reserve:number}
export type Player=Body & {role:Role,pitch:number,gear:Item[],slot:number,reload:number,cooldown:number,vehicle:string,kills:number,aim:boolean,vy:number,hurt:number,idle:number}
export type Zombie=Body & {kind:'shambler'|'runner'|'crawler'|'heavy',hit:number,reaction?:string,dead:number,phase:number,climb:number,alert:number,tx:number,tz:number,attack:number}
export type Vehicle=Body & {name:string,driver:string}
export type Pickup=Pos & {id:string,name:string,inside:string}
// A street ammo cache can be used again once it has been restocked.
export type Cache=Pos & {id:string,inside:string,ready:number}
export type Sector=Pos & {id:string,yaw:number,name:string,count:number,clear:boolean}
export type Access=Pos & {id:string,name:string,door:Pos,roofX:number,roofY:number,roofZ:number,w:number,d:number}
export type Sfx=Pos & {type:'shot'|'reload'|'hit'|'death'|'blast'|'pickup'|'step'|'hurt'|'enter'|'exit'|'drive'|'growl'|'crash'|'spawn'|'win'|'impact'|'break',id:string,name:string}
// A launched body in flight: bullet, bolt, flare or thrown stock. cone widens
// the hit radius with distance for spread charges and aim assist.
export type Shot=Pos & {id:string,owner:string,name:string,vx:number,vy:number,vz:number,travel:number,age:number,inside:string,roof:string,hits:string[],cone:number}
export type State={tick:number,shots:Shot[],wear:Record<string,number>,broken:string[],hours:number,secondsPerHour:number,streak:number,won:boolean,remaining:number,gas:Pos[],players:Record<string,Player>,zombies:Zombie[],vehicles:Vehicle[],pickups:Pickup[],caches:Cache[],sectors:Sector[],infiltration:boolean,waves:number,nextWave:number,seed:number,serial:number}
import { init } from '@dimforge/rapier3d-compat'
import config from './data/districts.json'
import catalog from './data/gear.json'
import { City, clamp, dist } from './city'
import { advance, boxHit, breakables, cylinderHit, durability, gravity, lob, throwSpeed, type Breakable } from './ballistics'

// radius: blast reach in metres. feed: rounds load one at a time and
// firing interrupts the reload, as with a tube magazine.
// speed: muzzle velocity in m/s. Hand-thrown stock derives its own from range.
// drag: air drag per metre. A round keeps e^(-drag*d) of its muzzle speed
// after d metres: buckshot sheds speed fast, rifle bullets hold it longest.
export type Weapon={kind:string,mag:number,reload:number,range:number,delay:number,damage:number,radius:number,feed:boolean,speed:number,drag:number}
type Entry=[string,number,number,number,number,number,{radius?:number,feed?:number,speed?:number,drag?:number}?]
export const weapons:Record<string,Weapon>=Object.fromEntries(Object.entries(catalog.weapons as unknown as Record<string,Entry>).map(([k,[kind,mag,reload,range,delay,damage,extra]])=>[k,{kind,mag,reload,range,delay,damage,radius:extra?.radius??9,feed:!!extra?.feed,speed:extra?.speed??0,drag:extra?.drag??0}]))
// Hand-thrown stock is used up. A launcher with a reload keeps a reserve.
export const thrown=(w:Weapon)=>(w.kind==='throw'||w.kind==='blast')&&!w.reload
// Game hours before an emptied ammo cache can be used again.
export const restock=1
export const vehicles:Record<string,{speed:number,water:boolean,accel:number,r:number}>=Object.fromEntries(Object.entries(catalog.vehicles).map(([k,[speed,water,accel,r]])=>[k,{speed,water:!!water,accel,r}]))
export function lobbyY(room:Access,z:number){
 const t=clamp((room.z-room.d*.1-z)/(room.d*.4-1),0,1)
 return room.y+1.8*(room.name==='garage'?t:Math.floor(t*10+.00001)/10)
}
const dt=1/simulationHz
const item=(name:string):Item=>({name,ammo:weapons[name].mag,reserve:weapons[name].reload?weapons[name].mag*8:0})
const body=(id:string,{x,y,z}:Pos,yaw=0):Body=>({id,x,y,z,yaw,hp:100,inside:'',roof:'',speed:0})
const at=({x,y,z}:Pos):Pos=>({x,y,z})
const eye=(p:Player):Pos=>({x:p.x,y:p.y+1.62,z:p.z})
const look=(p:Player)=>({x:Math.sin(p.yaw)*Math.cos(p.pitch),y:Math.sin(p.pitch),z:-Math.cos(p.yaw)*Math.cos(p.pitch)})
const lerp=(a:Pos,b:Pos,t:number):Pos=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t})
const cellOf=(x:number,z:number)=>(Math.floor(x/10)+2048)*4096+Math.floor(z/10)+2048
// What a flight segment struck first, as a fraction t along it.
type Strike={t:number,kind:'zombie'|'vehicle'|'gas'|'prop'|'world'|'water',zombie?:Zombie,part?:string,vehicle?:Vehicle,gas?:Pos,prop?:Breakable}
type Flight={inside:string,roof:string,hits:string[],cone:number,travel:number}
const offset=(a:Pos,yaw:number,d:number,r=0)=>({x:a.x+d*Math.sin(yaw)+r*Math.cos(yaw),y:a.y,z:a.z-d*Math.cos(yaw)+r*Math.sin(yaw)})
// Interactions and body contacts must not cross a deck. The lowest mapped
// boardwalk is two metres above the water, ordinary road slopes are gentler.
const sameLevel=(a:Pos,b:Pos)=>Math.abs(a.y-b.y)<2
// Body outlines measured from the fleet.ts models without their mirrors:
// half width, then reach toward the nose (model -z) and toward the tail.
// The fourth figure is the body's height for shots.
export const hulls:Record<string,[number,number,number,number]>={
 'E-scooter':[.22,.59,.59,1.16],Bike:[.22,.87,.87,1.16],Pedicab:[.6,.87,1.57,1.82],Sedan:[.95,2.29,2.27,1.5],
 Pickup:[1.02,2.71,2.71,1.75],'City bus':[1.45,6.08,5.85,3.41],'Police cruiser':[.95,2.4,2.27,1.64],
 'Fire truck':[1.45,4.79,4.56,3.17],'Golf cart':[.68,1.22,1.2,1.88],Kayak:[.4,1.87,1.87,.53],'Pontoon boat':[1.21,3.11,2.96,1.4],
}
const walker=.3
// Signed clearance from a point to a vehicle's outline, negative inside it.
export function hullGap(v:Vehicle,x:number,z:number){
 const [w,front,rear]=hulls[v.name]??[vehicles[v.name].r,vehicles[v.name].r,vehicles[v.name].r]
 const dx=x-v.x,dz=z-v.z,s=Math.sin(v.yaw),c=Math.cos(v.yaw)
 const ex=Math.abs(dx*c+dz*s)-w,ahead=dx*s-dz*c
 const ez=ahead>0?ahead-front:-ahead-rear
 return ex>0||ez>0?Math.hypot(Math.max(ex,0),Math.max(ez,0)):Math.max(ex,ez)
}
const swimY=-.7
const nearest=<T extends Pos>(a:Pos,arr:T[])=>{
 let result=arr[0],best=Infinity
 for(const b of arr){
  const d=(b.x-a.x)**2+(b.z-a.z)**2
  if(d<best){result=b;best=d}
 }
 return result
}
const velocities={shambler:1.18,runner:4.7,crawler:1.04,heavy:1.62}
const elevation={shambler:1.64,runner:1.57,crawler:.6,heavy:2.04}
const decay=(n:number)=>Math.max(0,n-dt)
type Source=Pos & {id:string}
let ready:Promise<void>|undefined
export async function createSim(world:World,ids:string[],role:Role='runner'){
 await (ready??=init())
 return new Simulation(world,ids,role)
}

export class Simulation extends City{
 state:State
 private events:Sfx[]=[]
 // Breakable street fixtures in a 10 m grid. Their damage lives in state.
 props:Breakable[]=[]
 private propGrid=new Map<number,Breakable[]>()
 private brokenSet=new Set<string>()
 private rooms=new Map<string,Access>()
 private next(){return 'e'+this.state.serial++}
 private random(){return (this.state.seed=(Math.imul(this.state.seed,1664525)+1013904223)>>>0)/4294967296}
 private fx(type:Sfx['type'],a:Source,name=''){this.events.push({type,id:a.id,...at(a),name})}
 constructor(world:World,ids:string[],role:Role){
  super(world)
  this.addAccess()
  for(const a of this.access)this.rooms.set(a.id,a)
  this.placeProps(breakables(world,(x,z)=>this.ground(x,z)))
  const s:State={shots:[],wear:{},broken:[],gas:[],players:{},sectors:[],zombies:[],vehicles:[],pickups:[],caches:[],streak:0,won:false,tick:0,hours:openingHour,secondsPerHour:1800,remaining:0,infiltration:true,waves:config.horde.initialWaves,nextWave:11.25,seed:12778,serial:0}
  this.state=s
  const {x,z,road}=config.start
  const start=this.road(x,z,road)
  for(const [i,id] of ids.entries()){
   const a=offset(start,start.yaw,0,i*1.4)
   s.players[id]={...body(id,this.free(a.x,a.z),start.yaw),pitch:0,role,gear:catalog.roles[role].map(item),slot:0,aim:false,kills:0,cooldown:0,reload:0,vehicle:'',vy:0,hurt:0,idle:0}
  }
  const car=(name:string,a:Pos,yaw:number)=>s.vehicles.push({...body(this.next(),a,yaw),name,driver:''})
  for(const [i,row] of config.sectors.entries()){
   const [name,x,z,v,w1,w2]=row as [string,number,number,string,string,string]
   const a=name==='Congress'?start:this.road(x,z)
   s.sectors.push({...a,name,count:0,id:'s'+i,clear:false})
   const spot=(d:number,r:number,rad=.4)=>{
    const t=offset(a,a.yaw,d,r)
    return this.free(t.x,t.z,rad)
   }
   // Authored in each road anchor's local frame, [forward, right] in metres.
   // Keep the campaign random stream independent of level dressing.
   const {pickup,pipe}=config.streetOffsets[name as keyof typeof config.streetOffsets]
   s.gas.push(spot(pipe[0],pipe[1],1.25))
   car(v,spot(4,-3.9,1.85),a.yaw)
   car(config.fleet[i%config.fleet.length],spot(-36,3.9,1.8),a.yaw+Math.PI)
   s.pickups.push({id:this.next(),...spot(pickup[0],pickup[1],1.5),name:w1,inside:''})
   const lobby=nearest(a,this.access)
   s.pickups.push(lobby?{id:this.next(),name:w2,...at(lobby),inside:lobby.id}:{id:this.next(),name:w2,...spot(-5,2),inside:''})
   for(let j=0;j<config.horde.street;j++){
    const t=spot((j%2?1:-1)*(21+this.random()*139),this.random()*71-35)
    if(dist(start,t)>14)this.spawn(t)
   }
  }
  for(const row of config.docks){
   const [x,z,name]=row as [number,number,string]
   const a=this.free(x,z,1,true)
   if(this.wet(a.x,a.z))car(name,{...a,y:0},Math.PI/2)
  }
  for(const a of this.access){
   for(let i=0;i<config.horde.inside;i++){
    const pos=offset(a,0,this.random()*a.d*.45,(this.random()-.5)*a.w*.69)
    pos.y=lobbyY(a,pos.z)
    this.spawn(pos,a.id)
   }
  }
  for(let i=0;i<config.horde.local;i++){
   const a=offset(start,start.yaw,19+i*2.5,(this.random()-.5)*14)
   this.spawn(this.free(a.x,a.z))
  }
  // Add measured-lot vehicles after the legacy spawns to retain stable IDs.
  if(this.access.some(r=>r.id===plant)){
   for(const row of parking.cars){
    const [name,x,z,yaw]=row as [string,number,number,number]
    car(name,this.pos(x,z),yaw)
   }
  }
  // The later street arsenal and ammo caches follow every legacy spawn so
  // their IDs leave earlier entities unchanged.
  for(const [i,row] of config.sectors.entries()){
   const a=s.sectors[i],w3=row[6] as string
   const {extra,ammo}=config.streetOffsets[a.name as keyof typeof config.streetOffsets]
   const spot=([d,r]:number[],rad:number)=>{
    const t=offset(a,a.yaw,d,r)
    return this.free(t.x,t.z,rad)
   }
   s.pickups.push({id:this.next(),...spot(extra,1.5),name:w3,inside:''})
   s.caches.push({id:this.next(),...spot(ammo,1.5),inside:'',ready:0})
  }
  this.recount()
 }
 save(){return JSON.stringify({version:1,bridgeRevision:1,firstRevision:1,riverRevision:2,state:this.state})}
 load(json:string){
  const {version,state,bridgeRevision,firstRevision,riverRevision}=JSON.parse(json)
  if(version!==1||!state?.players||!Array.isArray(state.zombies))throw new Error('Incompatible save')
  // Saves from before the ammo caches receive full ones.
  state.caches??=this.state.caches.map(a=>({...a,ready:0}))
  // Saves from before projectiles and breakable fixtures.
  state.shots??=[];state.wear??={};state.broken??=[]
  this.state=state
  this.brokenSet=new Set(state.broken)
  // Preserve a standing or airborne visitor on the old east landing
  // when opening a save from the flat Capitol roof.
  const east=this.access.find(r=>r.name==='capitol')
  if(east)for(const p of Object.values(this.state.players)){
   const offset=p.y-(east.y+22)
   if(p.roof===east.id&&offset>=-.05&&offset<=1.2)p.y=east.roofY+Math.max(0,offset)
  }
  // The original Austonian landing was at the podium center, 8.44 m
  // from the roof. Keep jump phase and project its square corners inwards.
  const home=this.rooms.get(austonian)
  if(home)for(const p of Object.values(this.state.players)){
   if(p.roof!==austonian||this.onRoof(p.x,p.z,austonian))continue
   const dx=p.x-home.x,dz=p.z-home.z
   const scale=Math.min(1,(config.austonian.radius-.001)/Math.max(.001,Math.hypot(dx,dz)))
   const rise=clamp(p.y-221.57395,0,1.2)
   Object.assign(p,{x:home.roofX+dx*scale,z:home.roofZ+dz*scale,y:home.roofY+rise})
  }
  // Old saves used a pad displaced from the tower. Retain each visitor's
  // local displacement up to the terrace edge and preserve jump velocity.
  const terrace=this.rooms.get(frostId)
  if(terrace)for(const p of Object.values(this.state.players)){
   if(p.roof!==frostId||this.onRoof(p.x,p.z,frostId))continue
   const dx=p.x-terrace.x-26,dz=p.z-terrace.z-10
   const scale=Math.min(1,(config.frost.radius-.001)/Math.max(.001,Math.hypot(dx,dz)))
   const rise=clamp(p.y-127.14095,0,1.2)
   Object.assign(p,{x:terrace.roofX+dx*scale,z:terrace.roofZ+dz*scale,y:terrace.roofY+rise})
  }
  // Prior to the county survey, the center roof inherited the
  // peak of another wing. Preserve motion on all unaffected roofs.
  const county=this.access.find(r=>r.name==='jail')
  if(county)for(const p of Object.values(this.state.players)){
   // A held jump can start 15 cm above the surface and gain another
   // 93 cm. Transfer its offset and velocity, including on descent.
   const offset=p.y-(county.y+62.78)
   if(p.roof===county.id&&offset>=-.05&&offset<=1.2)
    p.y=county.roofY+Math.max(0,offset)
  }
  // Move occupants of the former flat center pad to the flat west
  // landing, retaining the original in-pad position and jump phase.
  const garage=this.rooms.get(countyGarage)
  if(garage)for(const p of Object.values(this.state.players)){
   const jump=p.y-(garage.y+27.3)
   if(p.roof!==countyGarage||jump<-.05||jump>1.2)continue
   const x=garage.roofX+(p.x-garage.x),z=garage.roofZ+(p.z-garage.z)
   const standing=garageWalk(x,z)
   if(standing===undefined)Object.assign(p,{x:garage.roofX,z:garage.roofZ})
   else Object.assign(p,{x,z})
   p.y=(standing??garage.roofY)+Math.max(0,jump)
  }
  // The old plant used one high surface across the entire site. Keep
  // valid positions and the phase of a jump on the middle roof.
  const office=this.rooms.get(plant)
  if(office)for(const p of Object.values(this.state.players)){
   if(p.roof!==plant)continue
   const offset=p.y-(office.y+30.11)
   if(offset>=-.05&&offset<=1.2)p.y=office.roofY+Math.max(0,offset)
   if(!this.onRoof(p.x,p.z,plant))Object.assign(p,{x:office.roofX,z:office.roofZ})
  }
  const restoreBridge=(body:Pos,r=.35,vehicle=false)=>{
   if(this.river&&riverRevision!==2&&byRiver(body.x,body.z)){
    if(riverRevision===1&&body.y>0&&!atTrailBridge(body.x,body.z))return
    if(body.y>=1.95&&body.y<=3.85&&atTrailBridge(body.x,body.z)){
     const y=this.ground(body.x,body.z,body.y)
     const h='vy' in body&&body.vy?clamp(body.y-Number('jumpFloor' in body?body.jumpFloor??2:2),0,1.8):0
     if(trailBarrier(body.x,body.z,spanHeight,r)||this.wet(body.x,body.z)){
      const onTrail=recoverTrail(body.x,body.z,r)
      if(onTrail)Object.assign(body,onTrail)
     }else body.y=y
     if(h)Object.assign(body,{jumpFloor:body.y,y:body.y+h})
     return
    }
    const point=recoverRiver(body.x,body.z,body.y,r,(x,z)=>this.water(x,z),vehicle)
    if(point){
     const old=byRiver(body.x,body.z)?.id==='lamar'?8:13.1
     const height='vy' in body&&body.vy?clamp(body.y-Number('jumpFloor' in body?body.jumpFloor??old:old),0,1.8):0
     Object.assign(body,point)
     if(height)Object.assign(body,{jumpFloor:point.y,y:point.y+height})
    }
   }
   if(this.first&&!firstRevision&&body.y<=0&&byFirst(body.x,body.z)){
    const point=recoverFirstWater(body.x,body.z,r,(x,z)=>this.water(x,z))
    if(point)Object.assign(body,point)
   }
   if(this.first&&!firstRevision&&body.y>5.95&&byFirst(body.x,body.z)){
    const {s,d}=firstLocal(body.x,body.z)
    if(Math.abs(d)<=firstAt(s).w/2&&firstDeck(body.x,body.z)!==undefined){
     // The old flat road ran west of the measured axis. Keep old cars
     // on the traffic side of the divider, including old edge positions.
     const limit=firstRoadHalf(s)-r-.12
     const offset=clamp(d,-limit,limit),p=firstAt(s)
     const y=firstRoadY(s,offset)
     const jump='vy' in body&&body.vy?clamp(body.y-Number('jumpFloor' in body?body.jumpFloor??8.5:8.5),0,1.8):0
     Object.assign(body,{x:p.x+p.dz*offset,z:p.z-p.dx*offset,y:y+jump})
     if(jump)Object.assign(body,{jumpFloor:y})
    }
   }
   if(bridgeRevision||!byPfluger(body.x,body.z)||body.y<=0)return
   const {x,z,y}=body
   // An old approach can lie over dry ground, including the Butler path.
   // Restrict the migration to the former deck and its jump envelope.
   const level=y>=7.8?7.8:2
   if(y<level||y>level+1.2)return
   const road=this.previousSpan(x,z,level)
   if(road||this.water(x,z)){
    const restored=recoverSpan(x,z,y,road)
    if(restored){
     Object.assign(body,restored)
     if('vy' in body&&body.vy)Object.assign(body,{jumpFloor:restored.y-Math.min(1.1,y-level)})
    }
   }
  }
  for(const v of state.vehicles as Vehicle[]){
   if(!vehicles[v.name].water&&(!bridgeRevision||!firstRevision&&byFirst(v.x,v.z)||riverRevision!==2&&byRiver(v.x,v.z))){
    restoreBridge(v,vehicles[v.name].r,true)
    if(byPfluger(v.x,v.z)||byFirst(v.x,v.z)||byRiver(v.x,v.z)||underLamar(v.x,v.z))v.y=this.ground(v.x,v.z,v.y)
    if(v.driver)Object.assign(state.players[v.driver],at(v))
   }
   const r=vehicles[v.name].r
   if(vehicles[v.name].water&&(!firstRevision&&byFirst(v.x,v.z)||riverRevision!==2&&byRiver(v.x,v.z))){
    restoreBridge(v,r)
    if(v.driver)Object.assign(state.players[v.driver],at(v))
   }
   if(vehicles[v.name].water&&this.dock(v.x,v.z,r)){
    const spot=this.free(v.x,v.z,r,true)
    Object.assign(v,{x:spot.x,y:0,z:spot.z})
    if(v.driver)Object.assign(state.players[v.driver],at(v))
   }else if(this.insideNewFixture(v.x,v.z,r)){
    Object.assign(v,this.recoverTrailer(v.x,v.z,r)??this.free(v.x,v.z,r))
    if(v.driver)Object.assign(state.players[v.driver],at(v))
   }else if(!vehicles[v.name].water&&(atPlaza(v.x,v.z)||byCivic(v.x,v.z))){
    // The upper walk now crosses above the old smoothed terrain.
    v.y=this.ground(v.x,v.z)
    if(v.driver)state.players[v.driver].y=v.y
   }
  }
  for(const actor of [...Object.values(this.state.players),...this.state.zombies]){
   if(actor.inside||actor.roof||('vehicle' in actor&&actor.vehicle))continue
   restoreBridge(actor)
   if(byCivic(actor.x,actor.z)){
    const y=this.ground(actor.x,actor.z)
    if(!('vy' in actor)||!actor.vy||actor.y<y)actor.y=y
   }
   if(atPlaza(actor.x,actor.z))actor.y=Math.max(actor.y,this.ground(actor.x,actor.z))
   if(!this.insideNewFixture(actor.x,actor.z,.35))continue
   const rise=Math.max(0,actor.y-this.ground(actor.x,actor.z))
   Object.assign(actor,this.recoverWalker(actor.x,actor.z))
   actor.y+=rise
  }
  // Older saves could put a player above the newly opened east court.
  const ut=this.access.find(r=>r.name==='ut')
  if(ut)for(const p of Object.values(this.state.players)){
   if(p.roof===ut.id&&(Math.abs(p.x-ut.roofX)>4||Math.abs(p.z-ut.roofZ)>4)){
    Object.assign(p,{x:ut.roofX,y:ut.roofY,z:ut.roofZ,vy:0})
   }
  }
  this.events=[]
 }
 spawn(a:Pos,inside=''){
  const r=this.random(),kind=r<.05?'heavy':r<.2?'runner':r<.31?'crawler':'shambler'
  const m:Zombie={...body(this.next(),a,this.random()*Math.PI*2),kind,inside,hp:kind==='heavy'?265:kind==='crawler'?58:90,hit:0,dead:0,phase:this.random()*6.28,climb:0,alert:0,tx:a.x,tz:a.z,attack:0}
  this.state.zombies.push(m)
  this.state.streak=0
  this.fx('spawn',m,kind)
  return m
 }
 private recount(){
  const s=this.state
  for(const sec of s.sectors)sec.count=0
  s.remaining=0
  for(const m of s.zombies)if(m.hp>0){
   // Map pins lead to the door even when the room spans two districts.
   const location=m.inside?this.rooms.get(m.inside)?.door??m:m
   nearest(location,s.sectors).count++
   s.remaining++
  }
  for(const sec of s.sectors)sec.clear=!sec.count
 }
 private wave(){
  const s=this.state
  if(!s.infiltration||s.waves<=0||s.hours<s.nextWave)return
  const groups=Object.values(config.waves),group=groups[s.waves%groups.length]
  const [x,z]=group[Math.floor(this.random()*group.length)]
  const night=s.hours%24>=19||s.hours%24<6
  for(let i=0;i<(night?7:4);i++)this.spawn(this.free(x+this.random()*8,z+this.random()*8))
  s.waves--
  s.nextWave=s.hours+config.horde.interval*(night?.5:1)*(1+this.random())
 }
 private interaction(p:Player):{label:string,run:()=>void}|undefined{
  const s=this.state
  const v=s.vehicles.find(v=>v.id===p.vehicle)
  if(v)return {label:'Exit '+v.name,run:()=>this.exit(p,v)}
  const pick=nearest(p,s.pickups.filter(a=>a.inside===p.inside&&sameLevel(p,a)))
  if(pick && !p.roof && dist(p,pick)<2.55)return {label:'Take '+pick.name,run:()=>{
   const i=p.gear.findIndex(w=>w.name===pick.name)
   const loot=item(pick.name)
   if(i===-1)p.gear.push(loot)
   else {loot.reserve+=p.gear[i].reserve;p.gear[i]=loot}
   p.slot=i===-1?p.gear.length-1:i;p.reload=0
   s.pickups.splice(s.pickups.indexOf(pick),1)
   this.fx('pickup',p,pick.name)
  }}
  const cache=nearest(p,s.caches.filter(a=>a.inside===p.inside&&sameLevel(p,a)))
  if(cache&&!p.roof&&dist(p,cache)<2.55){
   const low=p.gear.filter(g=>weapons[g.name].reload&&g.reserve<weapons[g.name].mag*8)
   if(low.length&&cache.ready>s.hours)return {label:'Ammo cache restocks in '+Math.ceil((cache.ready-s.hours)*60)+' min',run:()=>{}}
   if(low.length)return {label:'Restock ammo',run:()=>{
    for(const g of low)g.reserve=weapons[g.name].mag*8
    cache.ready=s.hours+restock
    this.fx('reload',p,'Ammo')
   }}
  }
  const room=this.rooms.get(p.inside||p.roof)
  if(room){
   if(p.roof){
    if(Math.hypot(p.x-room.roofX,p.z-room.roofZ)<3.5)return {label:'Return to lobby',run:()=>{
     Object.assign(p,at(room),{z:room.z-room.d/2+1.3,y:lobbyY(room,room.z-room.d/2+1.3),inside:room.id,roof:'',yaw:Math.PI,vy:0})
     this.fx('enter',p,'Lobby')
    }}
   }else if(Math.abs(p.x-room.x)<3){
    if(p.z>room.z+room.d/2-3)return {label:'Exit to street',run:()=>{
     Object.assign(p,room.door,{inside:'',vy:0})
     if(room.id===civicBlock)p.yaw=Math.PI/2+.306
     this.fx('exit',p,room.name)
    }}
    if(p.z<room.z-room.d/2+3)return {label:'Access roof',run:()=>{
     Object.assign(p,{x:room.roofX,y:room.roofY,z:room.roofZ,inside:'',roof:room.id,vy:0})
     this.fx('enter',p,'Roof')
    }}
   }
   return
  }
  // Long bodies are boarded from anywhere along their sides and ends.
  let car:Vehicle|undefined,gap=Infinity
  for(const a of s.vehicles){
   if(a.hp<=0||a.driver||!sameLevel(p,a)||Math.abs(p.x-a.x)>8||Math.abs(p.z-a.z)>8)continue
   const g=hullGap(a,p.x,p.z)
   if(g<gap&&(g<1.6||dist(p,a)<4)){car=a;gap=g}
  }
  if(car)return {label:'Drive '+car.name,run:()=>{
   car.driver=p.id;p.vehicle=car.id;p.vy=0;p.reload=0
   delete p.jumpFloor
   Object.assign(p,at(car),{yaw:car.yaw,pitch:0})
   this.fx('enter',p,car.name)
  }}
  const entry=this.access.find(a=>sameLevel(p,a.door)&&dist(p,a.door)<3.6)
  if(entry)return {label:'Enter '+entry.name,run:()=>{
   Object.assign(p,at(entry),{z:entry.z+entry.d/2-1.3,yaw:0,pitch:0,inside:entry.id,vy:0})
   this.fx('enter',p,entry.name)
  }}
 }
 prompt(id:string){const p=this.state.players[id];return p?.hp>0?this.interaction(p)?.label??'':''}
 private dismount(v:Vehicle){
  const spec=vehicles[v.name]
  // Try both sides first, then the corners and ends. Searching the whole
  // map for dry terrain can move a boater to the far shore or onto a bridge.
  for(const turn of [0,Math.PI,.62,-.62,Math.PI+.62,Math.PI-.62,Math.PI/2,-Math.PI/2]){
   const a=offset(v,v.yaw+turn,0,-spec.r-1.1)
   if(hullGap(v,a.x,a.z)<walker+.1||this.blocked(a.x,a.z,.4)||this.sweep(v,a.x-v.x,a.z-v.z,.35))continue
   if(!spec.water&&this.wet(a.x,a.z))continue
   a.y=spec.water&&this.water(a.x,a.z)?swimY:this.ground(a.x,a.z,v.y)
   if(!sameLevel(v,a)||this.river&&riverBarrier(a.x,a.z,a.y,.35)||this.first&&firstBarrier(a.x,a.z,a.y,.35))continue
   if(this.state.vehicles.some(o=>o!==v&&sameLevel(a,o)&&hullGap(o,a.x,a.z)<walker+.1))continue
   return a
  }
  // An enclosed wreck still has to release its occupant on the same surface.
  return {...at(v),y:spec.water?swimY:v.y}
 }
 private exit(p:Player,v:Vehicle){
  Object.assign(p,this.dismount(v),{vehicle:'',speed:0,vy:0})
  delete p.jumpFloor
  v.driver='';v.speed=0
  this.fx('exit',p,v.name)
 }
 private damage(m:Zombie,p:Player,d:number,part='torso'){
  if(m.hp<=0)return
  m.hp=Math.max(0,m.hp-d)
  m.hit=.22;m.reaction=part
  this.fx('hit',m,part)
  if(!m.hp){m.dead=dt;p.kills++;this.fx('death',m,m.kind)}
 }
 private blast(p:Player,a:Pos,name:string){
  this.fx('blast',{...at(a),id:p.id},name)
  const r=weapons[name]?.radius??9
  for(const m of this.state.zombies){
   const d=Math.hypot(m.y-a.y,dist(m,a))
   if(d<r && m.inside===p.inside)this.damage(m,p,(weapons[name]?.damage??300)*(1-d/(r+1)),'blast')
  }
  if(!p.inside)for(const pipe of [...this.state.gas])if(Math.hypot(a.y-pipe.y,dist(a,pipe))<r-1&&this.state.gas.includes(pipe)){
   this.state.gas.splice(this.state.gas.indexOf(pipe),1)
   this.blast(p,pipe,'Gas line')
  }
  if(!p.inside)for(const v of this.state.vehicles){
   const d=Math.hypot(v.y-a.y,dist(v,a))
   if(v.hp>0&&d<r-1)this.wreck(v,p,190*r/9*(1-d/r))
  }
  if(!p.inside)for(const b of this.propsNear(a.x,a.z,r)){
   const d=Math.hypot(b.y+b.h/2-a.y,dist(b,a))
   if(d<r)this.wearProp(b,(weapons[name]?.damage??300)*1.3*(1-d/(r+1)))
  }
 }
 private wreck(v:Vehicle,p:Player,amount:number){
  if(v.hp<=0)return
  v.hp=Math.max(0,v.hp-amount)
  if(!v.hp){
   if(v.driver){const q=this.state.players[v.driver];q.hp=Math.max(0,q.hp-32);this.exit(q,v)}
   this.blast(p,v,v.name)
  }
 }
 private drive(p:Player,v:Vehicle,c:Command){
  const k=vehicles[v.name]
  const gas=clamp(c.forward??0),turn=clamp(c.right??0)
  const resistance=v.speed*(Math.abs(v.speed)*k.accel/(k.speed*k.speed)+(gas===0?.42:0))
  v.speed+=dt*(gas*k.accel-resistance)
  if(c.brake)v.speed*=.9
  v.speed=clamp(v.speed,-k.speed*.4,k.speed)
  v.yaw+=turn*dt*clamp(v.speed/3)*(2.45-1.38*Math.abs(v.speed/k.speed))
  const a=offset(v,v.yaw,v.speed*dt),speed=Math.abs(v.speed)
  const obstacle=this.state.vehicles.find(o=>o.id!==v.id&&sameLevel(o,v)&&dist(o,a)<k.r+vehicles[o.name].r &&dist(o,a)<dist(o,v))
  const leavesDeck=!k.water&&(byPfluger(v.x,v.z)||byFirst(v.x,v.z)||byRiver(v.x,v.z)||underLamar(v.x,v.z))&&Math.abs(this.ground(a.x,a.z,v.y)-v.y)>.43
  if(obstacle||leavesDeck||this.river&&riverBarrier(a.x,a.z,v.y,k.r)||this.first&&firstBarrier(a.x,a.z,v.y,k.r)||this.blocked(a.x,a.z,k.r)||(k.water?!this.water(a.x,a.z)||this.dock(a.x,a.z,k.r):this.wet(a.x,a.z))||this.sweep(v,a.x-v.x,a.z-v.z,k.r)){
   v.speed*=-.29
   if(speed>3){
    this.fx('crash',v,v.name)
    if(obstacle)this.wreck(obstacle,p,speed*2)
    this.wreck(v,p,speed*1.4)
   }
  }else{
   Object.assign(v,a,{y:k.water?0:this.ground(a.x,a.z,v.y)})
  }
  if(!v.hp)return
  // Fixtures in the way give at speed: bins and stops at a jog, shelters at a run.
  if(speed>1.5)for(const b of this.propsNear(v.x,v.z,7)){
   if(!sameLevel(b,v)||![0,1,-1].some(k=>hullGap(v,b.x+b.ux*b.hu*k,b.z+b.uz*b.hu*k)<b.hv))continue
   this.wearProp(b,speed*45)
   v.speed*=.9
   this.wreck(v,p,.6)
   if(!v.hp)return
  }
  for(const m of this.state.zombies){
   if(m.hp<=0||m.inside||Math.abs(m.x-v.x)>7||Math.abs(m.z-v.z)>7||!sameLevel(m,v))continue
   const gap=hullGap(v,m.x,m.z)
   if(speed<1.8){
    // Creeping bodies shove a walker aside along the nearer face.
    if(gap<walker)this.shove(m,v,walker-gap)
    continue
   }
   if(gap>.55)continue
   this.damage(m,p,speed*32,'ram')
   v.speed*=.94
   this.wreck(v,p,1.2)
   if(!v.hp)return
  }
  Object.assign(p,at(v),{speed:v.speed,yaw:v.yaw+(c.yaw??0),pitch:clamp(c.pitch??0,-1.4,1.4)})
  if(this.state.tick%12===0&&speed>.1)this.fx('drive',v,v.name)
 }
 private shove(m:Zombie,v:Vehicle,depth:number){
  const [w,front,rear]=hulls[v.name]??[1,1,1]
  const dx=m.x-v.x,dz=m.z-v.z,s=Math.sin(v.yaw),c=Math.cos(v.yaw)
  const side=dx*c+dz*s,ahead=dx*s-dz*c
  const d=depth+.02
  if(w-Math.abs(side)<(ahead>0?front-ahead:rear+ahead)){
   const k=Math.sign(side)||1
   m.y=this.move(m,c*d*k,s*d*k)
  }else{
   const k=ahead>0?1:-1
   m.y=this.move(m,s*d*k,-c*d*k)
  }
 }
 // Preserve the swimmer's layer without introducing a new save field.
 // A foot traveler on the same x,z continues to follow the deck instead.
 private swimming(a:Body){
  return a.y===swimY&&'vy' in a?this.water(a.x,a.z):this.wet(a.x,a.z)
 }
 // How far a walker at x,z would overlap the nearest parked or moving body.
 // A walker already caught inside one may still step out of it.
 private crowding(a:Pos,x:number,z:number){
  let worst=0
  for(const v of this.state.vehicles){
   if(Math.abs(x-v.x)>6.5||Math.abs(z-v.z)>6.5||!sameLevel(a,v))continue
   worst=Math.max(worst,walker-hullGap(v,x,z))
  }
  return worst
 }
 private move(a:Body,dx:number,dz:number){
  const room=this.rooms.get(a.inside||a.roof)
  const ramp=a.roof===countyGarage
  const span=!room&&(byPfluger(a.x,a.z)||byFirst(a.x,a.z)||byRiver(a.x,a.z)||underLamar(a.x,a.z))&&a.y>0
  const oldFloor=ramp?garageWalk(a.x,a.z):span?this.ground(a.x,a.z,a.jumpFloor??a.y):undefined
  const valid=(x:number,z:number)=>{
   if(room){
    if(a.inside)return Math.abs(x-room.x)<room.w/2-.38&&Math.abs(z-room.z)<room.d/2-.38
    if(ramp){
     const y=garageWalk(x,z)
     return y!==undefined&&(oldFloor===undefined||Math.abs(oldFloor-y)<.19)
    }
    if(room.id===frostId||room.id===austonian)return this.onRoof(x,z,room.id)
    if(room.name!=='Lobby')return Math.abs(x-room.roofX)<=4&&Math.abs(z-room.roofZ)<=4
    return this.onRoof(x,z,room.id)
   }
   if(span&&oldFloor!==undefined){
    const water=this.wet(x,z)
    if(water&&(this.river&&riverDeck(a.x,a.z,oldFloor)!==undefined||pflugerDeck(a.x,a.z,oldFloor)!==undefined||this.first&&firstDeck(a.x,a.z,oldFloor)!==undefined))return false
    if(!water&&Math.abs(this.ground(x,z,oldFloor)-oldFloor)>(this.river&&riverDeck(x,z,oldFloor)!==undefined?.36:.22))return false
   }
   return !latticeRail(x,z,oldFloor??a.y,.32)&&!(this.river&&riverBarrier(x,z,oldFloor??a.y,.32))&&!(this.first&&firstBarrier(x,z,oldFloor??a.y,.32))&&!this.blocked(x,z)&&this.crowding(a,x,z)<=this.crowding(a,a.x,a.z)
  }
  if(dx&&valid(a.x+dx,a.z))a.x+=dx
  if(dz&&valid(a.x,a.z+dz))a.z+=dz
  if(ramp||span){
   if(span&&this.swimming(a))return swimY
   const floor=span?this.ground(a.x,a.z,oldFloor):garageWalk(a.x,a.z)??room!.roofY
   if(a.y===oldFloor&&'vy' in a&&a.vy===0)a.y=floor
   return floor
  }
  return room?(a.roof?room.roofY:lobbyY(room,a.z)):this.swimming(a)?swimY:this.ground(a.x,a.z,a.y)+mallRise(a.x,a.z)
 }
 private shoot(p:Player,w:Weapon,name:string,assist:boolean){
  const s=this.state
  this.fx('shot',p,name)
  if(w.kind==='melee')this.swing(p,w)
  else{
   // Firearms launch along the line of sight; thrown stock is lobbed onto
   // whatever the reticle rests on. Both then fly under gravity, and
   // rounds lose speed to the air as they go.
   const from=eye(p),dir=look(p)
   const v=thrown(w)?lob(from,this.aimPoint(p,w),throwSpeed(w.range),p.yaw,p.pitch):{x:dir.x*w.speed,y:dir.y*w.speed,z:dir.z*w.speed}
   const shot:Shot={id:this.next(),owner:p.id,name,...from,vx:v.x,vy:v.y,vz:v.z,travel:0,age:0,inside:p.inside,roof:p.roof,hits:[],cone:w.kind==='spread'?.08:assist?.032:0}
   s.shots.push(shot)
   this.fly(shot)
  }
  const radius=w.kind==='melee'?8:w.kind==='bolt'?35:140
  for(const m of s.zombies){
   if(m.inside===p.inside&&dist(m,p)<radius){m.alert=14;m.tx=p.x;m.tz=p.z}
   else if(!p.inside&&m.inside&&dist(this.rooms.get(m.inside)!.door,p)<radius*.8){
    m.alert=30;m.tx=p.x;m.tz=p.z
   }
  }
 }
 // Melee lands at once along the line of sight, as before projectiles.
 private swing(p:Player,w:Weapon){
  const s=this.state
  const from={x:p.x,z:p.z,y:p.y+1.62}
  const x=Math.sin(p.yaw),z=-Math.cos(p.yaw)
  const candidates:{m:Zombie,d:number,part:string}[]=[]
  for(const m of s.zombies){
   if(m.hp<=0||m.inside!==p.inside)continue
   const dx=m.x-p.x,dz=m.z-p.z,d=dx*x+dz*z
   if(d<-.05||d>w.range)continue
   const side=Math.abs(dx*z-dz*x)
   const h=elevation[m.kind]
   const tolerance=.75*d
   const y=from.y+Math.tan(p.pitch)*d-m.y
   if(side>(m.kind==='heavy'?.59:.39)+tolerance)continue
   if(!p.inside&&!this.visible(from,{x:m.x,z:m.z,y:m.y+h*.8},p.roof))continue
   candidates.push({m,d,part:y<h*.34?'leg':'torso'})
  }
  candidates.sort((a,b)=>a.d-b.d)
  const vehicle=p.inside?undefined:s.vehicles.filter(v=>{
   const d=dist(v,p)
   return v.hp>0&&d<Math.min(w.range,candidates[0]?.d??Infinity)&&Math.abs(from.y+Math.tan(p.pitch)*d-v.y-.95)<1&&dist(offset(p,p.yaw,d),v)<vehicles[v.name].r&&this.visible(from,{...at(v),y:v.y+1},p.roof)
  }).sort((a,b)=>dist(p,a)-dist(p,b))[0]
  const pipe=p.inside?undefined:s.gas.find(a=>{
   const d=dist(a,p)
   return d<Math.min(w.range,candidates[0]?.d??Infinity,vehicle?dist(p,vehicle):Infinity)&&dist(offset(p,p.yaw,d),a)<.5&&Math.abs(from.y+Math.tan(p.pitch)*d-a.y-.8)<1&&this.visible(from,{...a,y:a.y+1},p.roof)
  })
  if(pipe){
   s.gas.splice(s.gas.indexOf(pipe),1)
   this.blast(p,pipe,'Gas line')
  }else if(vehicle)this.wreck(vehicle,p,w.damage*.42)
  else if(candidates.length)for(const {m,part} of candidates.slice(0,3)){
   this.damage(m,p,w.damage*(part==='leg'?.8:1),part)
  }else if(!p.inside){
   // Nothing alive in reach: the swing lands on a fixture.
   const from=eye(p),dir=look(p),to={x:from.x+dir.x*w.range,y:from.y+dir.y*w.range,z:from.z+dir.z*w.range}
   const hit=this.propStrike(from,to,.25)
   if(hit)this.wearProp(hit.prop!,w.damage)
  }
 }
 // The point under the reticle: the first body, fixture, wall or ground the
 // line of sight meets within reach of a throw, or the end of that line.
 private aimPoint(p:Player,w:Weapon){
  const from=eye(p),dir=look(p),reach=Math.min(70,w.range*1.6)
  const to={x:from.x+dir.x*reach,y:from.y+dir.y*reach,z:from.z+dir.z*reach}
  const hit=this.collide(from,to,{inside:p.inside,roof:p.roof,hits:[],cone:0,travel:0})
  return hit?lerp(from,to,hit.t):to
 }
 // The arc the held throwable would follow now, ending where it lands.
 predictThrow(id:string):Pos[]|undefined{
  const p=this.state.players[id],item=p?.gear[p.slot],w=item&&weapons[item.name]
  if(!p||p.hp<=0||p.vehicle||!w||!thrown(w)||!item.ammo)return
  const from=eye(p),v=lob(from,this.aimPoint(p,w),throwSpeed(w.range),p.yaw,p.pitch)
  const flight:Flight={inside:p.inside,roof:p.roof,hits:[],cone:0,travel:0}
  const path=[from],step=dt*3
  let a=from
  for(let t=0;t<8;t+=step){
   const b={x:a.x+v.x*step,y:a.y+v.y*step-.5*gravity*step*step,z:a.z+v.z*step}
   const hit=this.collide(a,b,flight)
   if(hit){path.push(lerp(a,b,hit.t));return path}
   v.y-=gravity*step
   path.push(a=b)
  }
  return path
 }
 private placeProps(list:Breakable[]){
  this.props=list
  this.propGrid.clear()
  for(const b of list){
   const k=cellOf(b.x,b.z)
   if(!this.propGrid.has(k))this.propGrid.set(k,[])
   this.propGrid.get(k)!.push(b)
  }
 }
 private propsNear(x:number,z:number,r:number){
  const out:Breakable[]=[]
  if(!this.props.length)return out
  for(let i=Math.floor((x-r-3)/10);i<=Math.floor((x+r+3)/10);i++)
   for(let j=Math.floor((z-r-3)/10);j<=Math.floor((z+r+3)/10);j++)
    for(const b of this.propGrid.get((i+2048)*4096+j+2048)??[])
     if(!this.brokenSet.has(b.id)&&dist(b,{x,z})<r+3)out.push(b)
  return out
 }
 private propStrike(a:Pos,b:Pos,grow=0):Strike|undefined{
  let best:Strike|undefined
  const mid={x:(a.x+b.x)/2,z:(a.z+b.z)/2},half=Math.hypot(b.x-a.x,b.z-a.z)/2
  for(const prop of this.propsNear(mid.x,mid.z,half)){
   const t=boxHit(a,b,prop.x,prop.y,prop.z,prop.ux,prop.uz,prop.vx,prop.vz,-prop.hu-grow,prop.hu+grow,-prop.hv-grow,prop.hv+grow,0,prop.h+grow)
   if(t!==undefined&&(!best||t<best.t))best={t,kind:'prop',prop}
  }
  return best
 }
 private wearProp(b:Breakable,amount:number){
  const s=this.state
  if(this.brokenSet.has(b.id))return
  s.wear[b.id]=(s.wear[b.id]??0)+amount
  if(s.wear[b.id]<durability[b.kind]!)return
  delete s.wear[b.id]
  s.broken.push(b.id)
  this.brokenSet.add(b.id)
  this.fx('break',{...at(b),id:b.id},b.kind)
 }
 // The first thing the segment a→b strikes, for a body flying with c.
 private collide(a:Pos,b:Pos,c:Flight):Strike|undefined{
  const s=this.state,len=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)
  let best:Strike|undefined
  const take=(hit:Strike)=>{if(!best||hit.t<best.t)best=hit}
  const x0=Math.min(a.x,b.x)-7,x1=Math.max(a.x,b.x)+7,z0=Math.min(a.z,b.z)-7,z1=Math.max(a.z,b.z)+7
  const slack=c.cone*(c.travel+len)
  for(const m of s.zombies){
   if(m.hp<=0||m.inside!==c.inside||m.x<x0||m.x>x1||m.z<z0||m.z>z1||c.hits.includes(m.id))continue
   const h=elevation[m.kind]
   const t=cylinderHit(a,b,m.x,m.z,(m.kind==='heavy'?.59:.39)+slack,m.y-.05-slack,m.y+h+.2+slack)
   if(t===undefined)continue
   const y=a.y+(b.y-a.y)*t-m.y
   take({t,kind:'zombie',zombie:m,part:y>h*.8?'head':y<h*.34?'leg':'torso'})
  }
  if(c.inside){
   // Rooms are open boxes from the stepped lobby floor to a 6 m ceiling.
   const room=this.rooms.get(c.inside)!
   const open=(q:Pos)=>{const f=lobbyY(room,q.z);return Math.abs(q.x-room.x)<room.w/2&&Math.abs(q.z-room.z)<room.d/2&&q.y>=f&&q.y<f+6}
   if(!open(b)){
    let lo=0,hi=1
    for(let i=0;i<10;i++){const mid=(lo+hi)/2;if(open(lerp(a,b,mid)))lo=mid;else hi=mid}
    take({t:hi,kind:'world'})
   }
   return best
  }
  for(const v of s.vehicles){
   if(v.x<x0||v.x>x1||v.z<z0||v.z>z1)continue
   const [w,front,rear,h]=hulls[v.name]??[1,1,1,1.5]
   const cy=Math.cos(v.yaw),sy=Math.sin(v.yaw)
   const t=boxHit(a,b,v.x,v.y,v.z,cy,sy,sy,-cy,-w,w,-rear,front,.12,h)
   if(t!==undefined)take({t,kind:'vehicle',vehicle:v})
  }
  for(const g of s.gas){
   const t=cylinderHit(a,b,g.x,g.z,.5,g.y-.2,g.y+1.8)
   if(t!==undefined)take({t,kind:'gas',gas:g})
  }
  const prop=this.propStrike(a,b)
  if(prop)take(prop)
  // Terrain and buildings. visible() samples inside the segment; solid()
  // covers its end, since a slow throw moves well under a sample a tick.
  if(!this.visible(a,b,c.roof)||this.solid(b.x,b.y,b.z,a,c.roof)){
   let lo=0,hi=1
   for(let i=0;i<10;i++){
    const mid=(lo+hi)/2,q=lerp(a,b,mid)
    if(this.visible(a,q,c.roof)&&!this.solid(q.x,q.y,q.z,a,c.roof))lo=mid;else hi=mid
   }
   take({t:hi,kind:'world'})
  }
  const roof=c.roof?this.rooms.get(c.roof):undefined
  if(roof&&a.y>=roof.roofY&&b.y<roof.roofY){
   const t=(a.y-roof.roofY)/(a.y-b.y),q=lerp(a,b,t)
   if(this.onRoof(q.x,q.z,roof.id))take({t,kind:'world'})
  }
  if(b.y<=0&&this.wet(b.x,b.z))take({t:a.y>0?a.y/(a.y-b.y):0,kind:'water'})
  return best
 }
 // Advance one tick under drag and gravity and resolve whatever the shot strikes.
 private fly(b:Shot){
  const s=this.state,w=weapons[b.name],p=s.players[b.owner]
  const blasting=w.kind==='blast'
  const done=()=>{const i=s.shots.indexOf(b);if(i>=0)s.shots.splice(i,1)}
  b.age+=dt
  const a=at(b),{end,v}=advance(a,{x:b.vx,y:b.vy,z:b.vz},w.drag,dt)
  const hit=p?this.collide(a,end,b):undefined
  if(!hit){
   b.travel+=Math.hypot(end.x-a.x,end.y-a.y,end.z-a.z)
   Object.assign(b,end,{vx:v.x,vy:v.y,vz:v.z})
   // Rounds are spent beyond their reach; a flare bursts there. Thrown
   // stock flies until it lands.
   const spent=!thrown(w)&&b.travel>w.range
   if(spent&&blasting&&p)this.blast(p,at(b),b.name)
   if(spent||b.age>12||b.y< -80||!p)done()
   return
  }
  const q=lerp(a,end,hit.t)
  // Explosives go off where they strike; the fireball sits on the ground
  // under a body or vehicle, or on the surface that stopped them.
  if(blasting){
   done()
   const y=hit.zombie?hit.zombie.y:hit.vehicle?hit.vehicle.y:hit.kind==='water'?0:q.y
   if(hit.gas){s.gas.splice(s.gas.indexOf(hit.gas),1);this.blast(p,hit.gas,'Gas line')}
   else this.blast(p,{x:q.x,y,z:q.z},b.name)
   return
  }
  const m=hit.zombie
  if(m){
   this.damage(m,p,w.damage*(hit.part==='head'?2:hit.part==='leg'?.8:1),hit.part)
   // A spread charge carries on through up to six bodies.
   if(w.kind==='spread'&&b.hits.length<5){
    b.hits.push(m.id)
    b.travel+=Math.hypot(q.x-a.x,q.y-a.y,q.z-a.z)
    Object.assign(b,q)
    return
   }
  }else if(hit.vehicle){
   if(hit.vehicle.hp>0)this.wreck(hit.vehicle,p,w.damage*.42)
  }else if(hit.gas){
   s.gas.splice(s.gas.indexOf(hit.gas),1)
   this.blast(p,hit.gas,'Gas line')
  }else if(hit.prop)this.wearProp(hit.prop,w.damage)
  if(!m&&!hit.gas)this.fx('impact',{...q,id:b.id},hit.kind==='water'?'water':hit.kind==='world'?b.name:hit.kind)
  done()
 }
 private input(p:Player,c:Command){
  const s=this.state
  p.cooldown=decay(p.cooldown);p.hurt=decay(p.hurt)
  if(p.hp<=0)return
  if(c.use){const interaction=this.interaction(p);if(interaction){interaction.run();return}}
  const v=s.vehicles.find(a=>a.id===p.vehicle)
  if(v){p.aim=false;this.drive(p,v,c);return}
  p.yaw=c.yaw??p.yaw;p.pitch=clamp(c.pitch??p.pitch,-1.49,1.49);p.aim=!!c.aim
  const f=clamp(c.forward??0),r=clamp(c.right??0)
  const wet=!p.inside&&!p.roof&&this.swimming(p)
  const top=wet?2.85:p.aim?2.3:c.sprint?(p.role==='runner'?9.1:7.2):4.6
  const d=top*dt/Math.max(1,Math.hypot(f,r))
  const a=offset(p,p.yaw,f*d,r*d)
  const x=p.x,z=p.z
  const y=this.move(p,a.x-x,a.z-z)
  p.speed=Math.hypot(p.x-x,p.z-z)/dt
  if(c.jump&&p.y<=y+.15&&!wet)p.vy=5.1
  p.vy-=dt*14
  p.y=Math.max(y,p.y+p.vy*dt)
  if(p.y<=y)p.vy=0
  // The landing directly below a descending jump can move beyond
  // the layer tolerance before the player returns to the ground.
  if(p.vy&&!p.inside&&!p.roof&&byPfluger(p.x,p.z))p.jumpFloor=y
  else if(p.jumpFloor!==undefined)delete p.jumpFloor
  if(p.speed>.2&&s.tick%(c.sprint?18:27)===0&&p.vy===0)this.fx('step',p,wet?'water':'street')
  if(!p.hurt&&s.tick%12===0)p.hp=Math.min(100,p.hp+1)
  if(c.cycle||c.slot!==undefined){
   const i=c.slot??(p.slot+(c.cycle??0)+p.gear.length)%p.gear.length
   if(i!==p.slot&&p.gear[i]){p.slot=i;p.reload=0;this.fx('pickup',p,p.gear[i].name)}
  }
  const loot=p.gear[p.slot],w=weapons[loot.name]
  p.idle=!p.speed&&!loot.ammo&&!loot.reserve?p.idle+dt:0
  if(p.idle>=5){
   p.idle=0
   Object.assign(loot,item(loot.name))
   this.fx('pickup',p,loot.name)
  }
  // A tube-fed weapon can fire whatever is already loaded.
  if(p.reload>0&&w.feed&&c.fire&&loot.ammo>0)p.reload=0
  if(p.reload>0){
   p.reload=decay(p.reload)
   if(!p.reload){
    const n=Math.min(w.feed?1:w.mag,w.mag-loot.ammo,loot.reserve);loot.reserve-=n;loot.ammo+=n
    if(w.feed&&loot.ammo<w.mag&&loot.reserve){p.reload=w.reload;this.fx('reload',p,loot.name)}
   }
  }else if((c.reload||!loot.ammo)&&loot.reserve&&loot.ammo<w.mag){
   p.reload=w.reload;this.fx('reload',p,loot.name)
  }else if(c.fire&&!p.cooldown&&loot.ammo>0){
   p.cooldown=w.delay
   loot.ammo--
   this.shoot(p,w,loot.name,!!c.assist)
   if(!loot.ammo&&!loot.reserve&&!w.reload&&p.gear.length>1){
    p.gear.splice(p.slot,1);p.slot%=p.gear.length
   }
  }
 }
 private think(m:Zombie,players:Player[],i:number){
  if(m.hp<=0){m.dead+=dt;return}
  const s=this.state
  if(m.climb>0){m.climb=decay(m.climb);m.speed=0;return}
  m.attack=decay(m.attack);m.hit=decay(m.hit);m.alert=decay(m.alert)
  let distance=Infinity,target:Player|undefined,contact=false
  for(const p of players){
   if(p.hp<=0||p.inside!==m.inside)continue
   const d=dist(p,m)
   // A closer player on another deck or behind a wall cannot block
   // contact with a reachable player. Preserve nearest pursuit otherwise.
   if(contact&&d>=distance)continue
   const car=p.vehicle&&d<8?s.vehicles.find(v=>v.id===p.vehicle):undefined
   const reach=(car?hullGap(car,m.x,m.z)<.9:!p.vehicle&&d<1.56)&&!p.roof&&(p.vehicle?sameLevel(p,m):Math.abs(p.y-m.y)<2.3)
   const touch=reach&&(!!m.inside||this.visible({...at(m),y:m.y+1},{...at(p),y:p.y+1}))
   if(touch||(!contact&&d<distance)){distance=d;target=p;contact=touch}
  }
  if(m.inside&&m.alert&&!target){
   const a=this.rooms.get(m.inside)!
   const d={x:a.x,z:a.z+a.d/2-.68}
   if(dist(d,m)<.55){
    Object.assign(m,a.door,{inside:'',climb:1+m.phase*.12})
    m.yaw=Math.atan2(m.tx-m.x,m.z-m.tz)
    this.fx('crash',m,'Breach')
   }else{
    m.yaw=Math.atan2(d.x-m.x,m.z-d.z);m.speed=2.35
    m.y=this.move(m,Math.sin(m.yaw)*dt*m.speed,-Math.cos(m.yaw)*dt*m.speed)
   }
   return
  }
  if(distance>180&&!m.alert&&(s.tick+i)%30!==0)return
  const elapsed=distance>180&&!m.alert?.5:dt
  const active=target&&(distance<(target.vehicle?89:target.speed>5?48:31)||m.alert)
  if(target&&active){
   if(distance<31||target.vehicle||target.speed>5){m.tx=target.x;m.tz=target.z}
   if(contact){
    m.speed=0
    m.yaw=Math.atan2(target.x-m.x,m.z-target.z)
    if(!m.attack&&!m.hit){
     m.attack=m.kind==='runner'?.86:1.26
     const v=s.vehicles.find(a=>a.id===target.vehicle)
     if(v)this.wreck(v,target,m.kind==='heavy'?14:4)
     else{
      target.hp=Math.max(0,target.hp-(m.kind==='heavy'?23:9))
      target.hurt=4
      this.fx('hurt',target,m.kind)
     }
    }
    return
   }
   if((s.tick+i*31)%411===0)this.fx('growl',m,m.kind)
  }else if((s.tick+i)%240<elapsed*60||dist(m,{x:m.tx,z:m.tz})<.2){
   m.tx=m.x+this.random()*12-6;m.tz=m.z+this.random()*12-6
  }
  const angle=Math.atan2(m.tx-m.x,m.z-m.tz)
  const turn=Math.atan2(Math.sin(angle-m.yaw),Math.cos(angle-m.yaw))
  m.yaw+=clamp(turn,-elapsed*5,elapsed*5)
  m.speed=(active?velocities[m.kind]:.54)*(.92+.17*Math.sin(m.phase))*(m.hit?.15:1)
  const d=m.speed*elapsed
  const x=m.x,z=m.z
  m.y=this.move(m,Math.sin(m.yaw)*d,-Math.cos(m.yaw)*d)
  if(m.x===x&&m.z===z){m.yaw+=Math.PI/2;m.tx=m.x;m.tz=m.z}
 }
 step(commands:Record<string,Command>={}):Sfx[]{
  this.events=[]
  const s=this.state
  if(s.won)return this.events
  const delta=dt/Math.max(.001,s.secondsPerHour)
  s.tick++;s.hours+=delta
  const players=Object.values(s.players)
  for(const b of [...s.shots])this.fly(b)
  for(const p of players)this.input(p,commands[p.id]??{})
  this.wave()
  for(let i=0;i<s.zombies.length;i++)this.think(s.zombies[i],players,i)
  s.zombies=s.zombies.filter(m=>m.dead<8)
  this.recount()
  s.streak=s.remaining?0:s.streak+delta
  if(s.streak>=24-1e-9){
   s.streak=24;s.won=true
   for(const p of players)this.fx('win',p)
  }
  return this.events
 }
}

