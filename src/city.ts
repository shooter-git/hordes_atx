import {isFitted, fittedTop, westSixthHillWestWalk} from './westSixthHillWestPlan'
import {westSixthHillEastWalk} from './westSixthHillEastPlan'
import { isWestSeventhHillNorth, westSeventhHillNorthWalk, hillRoof, buildings as hillHouses } from './westSeventhHillNorthPlan'
import { westSeventhHillSouthWalk } from './westSeventhHillSouthPlan'
import { isWestEighthNorth, westEighthNorthWalk, eighthRoof, buildings as eighthHouses } from './westEighthNorthPlan'
import { westEighthSouthWalk } from './westEighthSouthPlan'
import { westEighthLane } from './westEighthRoad'
import { westNinthSouthWalk } from './westNinthSouthPlan'
import { isWestNinthNorth, westNinthNorthWalk, westNinthEave, westNinthTop, pedimentTop, cottage as westCottage, carport as westCanopy } from './westNinthNorthPlan'
import { ninthSouthWalk } from './ninthSouthPlan'
import { isNinthNorth, ninthNorthWalk, ninthTop, eave } from './ninthNorthPlan'
import { sampsonHouseWalk } from './sampsonHousePlan'
import { poolOutline } from './regencyPlan'
import { westTenthNorthWalk } from './westTenthNorthPlan'
import { isWestTenthSouth, southTop, southWalk, fronts } from './westTenthSouthPlan'
import { peaseBarriers } from './peaseBarriers'
import { peaseWalk } from './peaseCampusPlan'
import { antonioGround, courtBank } from './antonioWestPlan'
import { ParkingIndex, secondMouth, atGate, bottomSill, gateFloor, parkingRoom, parkingSolid, slabThickness } from './parkingPlan'
import { parkingLocal, parkingPoint } from './parkingSites'
import {nuecesWalk} from './nuecesPlan'
import {rioWalk} from './rioPlan'
import {memorialGrade,memorialFixtures} from './woodmanseePlan'
import {courtFixtures,bayVolumes,courtGround} from './justiceCourtPlan'
import {crossing,sweattFoot,spanHeight as skywalkHeight,returnHeight} from './skywalkPlan'
import {westWalk} from './bremondPlan'
import {plazaGrade as countyPlazaGrade} from './plazaGrade'
import {plazaFixtures,plazaRoof} from './justicePlan'
import {cathedralWalk} from './cathedralSteps'
import {byFront,frontWalk,frontWalls} from './frontSteps'
import {museumFloor} from './blantonPlan'
import {byMonument,monumentSolids} from './monumentPlan'
import {onPark,parkShut,waterlooDeck} from './waterlooPlan'
import {streetSheet,updateStreetHeights} from './streetSheets'
import {byCourts,byPolice,guardedGround,hasGuarded} from './guardedGround'
import {avenueLevel} from './eastAvenueLevel'
import {lowerTurnCut,westSeventhLane} from './sideStreets'
import {streetDecks} from './streetDecks'
import { roost,roostVolumes } from './roost'
import {fits,uptownDeck} from './uptownPlan'
import {changedRings,isAdded,isGone,registered} from './nowPlan'
import {yard} from './substationPlan'
import {civicWalk,civicFixtures} from './guadalupeEastPlan'
import { isBrazosSixth } from './brazosSixthPlan'
import { isBrazosEighth } from './brazosEighthPlan'
import { isBrazosTenth } from './brazosTenthPlan'
import { isLavacaSixth, sixthFixtures, sixthWalk } from './lavacaSixthPlan'
import { isLavacaEighth, eighthWalk } from './lavacaEighthPlan'
import { isLavacaTenth } from './lavacaTenthPlan'
import {fourthPlinths} from './fourthMarker'
import {fourthSouth,cedarWalk,isLavacaMid} from './lavacaMidPlan'
import {lavacaFixtures,isLavacaEast} from './lavacaEastPlan'
import {isBrazosPair} from './brazosPairPlan'
import {isBrazosNorth} from './brazosNorthPlan'
import {isTrailBridge,spanPolygon,spanHeight,atTrailBridge} from './butlerPlan'
import {firstRampGround,firstRampObstacles,firstRampBlocks} from './firstRampPlan'
import {firstEastWalk} from './firstEastSurface'
import {isFirstEast} from './firstEastPlan'
import {isFirstWest} from './firstWestPlan'
import {austonian,austonianDoor,austonianLanding,austonianDeckY,isSecondWest} from './secondWestPlan'
import {isSecondEast} from './secondEastPlan'
import {trailerBody,koppelRow,isThirdWest} from './thirdWestPlan'
import {thirdEastId} from './thirdEastPlan'
import {frostLanding,frostDeckY,frostDoor,frostId} from './fourthEastPlan'
import { northRoof, westGreenhouse } from './westYardPlan'
import { atOnce } from './slices'
import { northPlan,northVolumes,type Volume } from './northPlan'
import { rioVillaWalk } from './rioVillasPlan'
import { rioNorthWalk } from './rioNorthPlan'
import {nuecesStoops} from './nuecesEastPlan'
import {avenueGrade,byFifthWest} from './avenueGrade'
import {ninthPlates,ninthWest} from './ninthPlan'
import {bakery,offices,tenthObstacles} from './tenthPlan'
import {resolveBikeway} from './bikeway'
import {mendGround,shoalDeck} from './shoalSpans'
import {byLamar,lamarGrade} from './lamarPlan'
import {byLattice,latticeDeck,replacesLattice} from './lattice'
import {onConfluence} from './confluencePlan'
import {bodyWalls,library as lbjLibrary,onTerrace,overhang,roof as lbjRoof,terraceVolumes} from './lbjPlan'
import {riverDeck,byRiver} from './riverGrade'
import {riverFor} from './riverPlan'
import {creekDeck,creekRoad,isCreekSpan} from './creekSpans'
import {bedCut,inBed} from './creekBeds'
import {firstDeck} from './firstGrade'
import {isFirst} from './firstPlan'
import {freewayDecks,freewayFloor,freewayGround,hasFreeway} from './freeway'
import {freewayCrosses} from './freewayWalk'
import {ashore,bySprings,inSprings,springsVolumes} from './springsWalls'
import {bySite,convention,isSitePart,siteShut,siteVolumes,yard as site} from './siteYard'
import {byUnion,isUnionPart,unionShut,unionVolumes,yard as union} from './unionYard'
import {byCorner,corner} from './worksPlan'
import {bowl,byStadium,inStadium,southEnd,stadiumShut,stadiumVolumes,yard as stands} from './stadiumPlan'
import {nearCreek,byPfluger,byFirst,underLamar,pflugerDeck,lowerGrade,replacedSpan} from './bridgeGrade'
import {bedWalls} from './sanAntonioPlan'
import {countyGarage,garageWalk,garageTop,garageSolid,garageInterior,byGarage,westY,landing,garageAccess,garageGrade} from './garagePlan'
import {sixth,sixthWall,centerId,entryWalls,clockFoot,townClock} from './sixthPlan'
import {byCivic,civicBlock, civicGrade, civicObstacles, justiceTop, inCounty,countyPoint} from './civicGrade'
import {atPlaza,stacks,plazaGrade,inLibrary,topOfStack,lightWell,piers} from './libraryPlan'
import {capitol,capitolPoint,frontGrade,facadeWalls,cheeks,capitolHeight} from './capitolPlan'
import {atCourt,courtyard} from './courtGrade'
import {shelter,porches,churchTop,churchId} from './churchPlan'
import {bankLevel,onBank,landings,bridgeWidth,pierLevel} from './landingPlan'
import {plant,plantDeck,setbacks} from './roofPlan'
import {catholicCenter,chapelWalls,chapelTop} from './chapelPlan'
import {dobieGarage,mulvaTop,mulvaVolumes} from './mulvaPlan'
import {artsBlock,inAvenue,westTop,westWall,avenue,podium,towerDepth,sampson,sampsonTop,clockPost,stonePiers} from './avenuePlan'
import {theatreObstacles,takeoutObstacles,patioObstacles} from './theatrePlan'
import {openWalk,passageHeight,solidWings} from './hallsPlan'
import {arcade} from './universityPlan'
import {houses,pavilionTop,obstacles as northCourt} from './extensionPlan'
import {pool,chains,fountainTop,fountainWalls} from './fountainPlan'
import type { World, Point, Building, Road } from './world'
import { Rows } from './rows'
import type { Pos, Access } from './sim'
import { hang, plainDoor, strides, type Front } from './entrances'
import { hotelId } from './jacintoWaterfrontPlan'
import { terraceFixtures, poolGrade, nearPool } from './hotelDeckPlan'
import {inSite,longCenterId,palmerId,palmerRoof,siteGround} from './longCenterPlan'
import districts from './data/districts.json'
import { Ball, Segment } from '@dimforge/rapier3d-compat'

export const clamp = (x:number,a=-1,b=1)=>Math.min(b,Math.max(a,x))
type Flat={x:number,z:number}
export const dist=(a:Flat,b:Flat)=>Math.hypot(b.x-a.x,b.z-a.z)
const edgeDist=(x:number,z:number,[a,b]:Point,[c,d]:Point)=>{
 const dx=c-a,dz=d-b
 const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1),0)
 return Math.hypot(x-a-t*dx,z-b-t*dz)
}
export function within(x:number,z:number,p:Point[],r=0){
 let inside=false
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const a=p[i][0],b=p[i][1],c=p[j][0],d=p[j][1]
  if(r>0 && x>=Math.min(a,c)-r&&x<=Math.max(a,c)+r&&z>=Math.min(b,d)-r&&z<=Math.max(b,d)+r&&edgeDist(x,z,p[i],p[j])<r) return true
  if((b>z)!=(d>z)&&x<(c-a)*(z-b)/(d-b)+a) inside=!inside
 }
 return inside
}
// Plan distance from the segment a-b to the polygon p, zero where they touch.
function segmentGap(a:Point,b:Point,p:Point[]){
 if(within(a[0],a[1],p))return 0
 const cross=(o:Point,u:Point,w:Point)=>(u[0]-o[0])*(w[1]-o[1])-(u[1]-o[1])*(w[0]-o[0])
 let gap=Infinity
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const c=p[j],d=p[i]
  if(cross(a,b,c)*cross(a,b,d)<=0&&cross(c,d,a)*cross(c,d,b)<=0)return 0
  gap=Math.min(gap,edgeDist(a[0],a[1],c,d),edgeDist(b[0],b[1],c,d),edgeDist(c[0],c[1],a,b),edgeDist(d[0],d[1],a,b))
 }
 return gap
}
/** Takes over a job's steps to run them a few at a time (src/slices.ts). */
export type Defer=(steps:Generator<void,void>)=>void
const key=(x:number,z:number)=>Math.floor(x/48)*4096+Math.floor(z/48)
export type SkyGrid={x:number,z:number,cell:number,cols:number,rows:number,top:Float32Array}
const zero={x:0,y:0,z:0}, identity={...zero,w:1}
const xyz=([x,z]:Point)=>({x,y:0,z})
type MapRoad=Road & {foot?:boolean,bridge?:number}
const bounds:Point[]=[[-1200,-1680],[1350,-1200],[300,2600],[-2050,1540]]
// The ground the upper floors of a building stand over: west, east, north, south.
const floors=new Map(Object.entries(setbacks).map(([id,plates])=>{
 const at=plates.flatMap(s=>s.p??[]),xs=at.map(a=>a[0]),zs=at.map(a=>a[1])
 return [id,[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)]]
}))
export class City {
 private index=new Map<number,{b:Volume,x0:number,x1:number,z0:number,z1:number}[]>()
 private passageFloor?:number
 private roads!:MapRoad[]
 private bridges=new Map<number,MapRoad[]>()
 private shore=new Map<number,[Point,Point][]>()
 private lake!:Rows
 private edge!:Rows
 parking!:ParkingIndex
 private hasGarage!:boolean
 private hasCivic!:boolean
 private hasLibrary!:boolean
 private hasBasin!:boolean
 private hasCapitol!:boolean
 private campusCourt!:boolean
 private waterfront!:boolean
 private hotelPool!:boolean
 private longCenter!:boolean
 private guarded!:boolean
 protected freeway!:boolean
 protected first!:boolean
 protected river!:boolean
 protected creeks!:boolean
 private roofs=new Map<string,Building>()
 private outline!:Point[]
 // Where the city ends. The rows walls are asked in follow it.
 get boundary(){return this.outline}
 set boundary(p:Point[]){this.outline=p;this.edge=new Rows([p])}
 access:Access[]=[]
 /** How many rooms come before Zilker Park's, where the world has it. */
 protected firstRooms?:number
 world!:World
 constructor(world:World & {boundary?:Point[]},defer:Defer=atOnce){
  defer(this.founding(world))
 }
 // The indices that walls, roads and water are looked up in.
 protected *founding(world:World & {boundary?:Point[]}):Generator<void,void>{
  world=updateStreetHeights(world)
   yield
   this.world=mendGround(resolveBikeway(world))
  this.hasCapitol=world.buildings.some(b=>b.id===capitol)
  yield
  this.parking=new ParkingIndex(new Set(world.buildings.filter(b=>!isGone(b.id)).map(b=>b.id)))
  yield
  this.hasGarage=world.buildings.some(b=>b.id===countyGarage)
  this.hasCivic=world.buildings.some(b=>b.id===civicBlock)
  this.hasLibrary=world.buildings.some(b=>b.id===stacks)
  this.hasBasin=world.buildings.some(b=>b.landmark==='ut')
  this.campusCourt=world.buildings.some(b=>b.id===churchId)
  this.first=world.roads.some(isFirst)
  this.river=world.roads.some(riverFor)
  this.creeks=world.roads.some(isCreekSpan)
  this.waterfront=world.buildings.some(b=>b.id===plant)
  this.hotelPool=world.buildings.some(b=>b.id===hotelId)
  this.longCenter=world.buildings.some(b=>b.id===longCenterId)
  this.guarded=hasGuarded(world)
  this.freeway=hasFreeway(world)
  this.boundary=world.boundary??bounds
  this.lake=new Rows(world.water)
  this.roads=[...world.roads as MapRoad[],...world.zilker?.roads??[]].filter(r=>!r.foot)
  for (const p of world.water) for(let i=0,j=p.length-1;i<p.length;j=i++){
    const a=p[i],b=p[j]
    for(let k=Math.floor(Math.min(a[1],b[1])/48);k<=Math.floor(Math.max(a[1],b[1])/48);k++){
     if(!this.shore.has(k))this.shore.set(k,[])
     this.shore.get(k)!.push([a,b])
    }
  }
  for(const road of world.roads as MapRoad[])if(road.bridge!==undefined&&!replacesLattice(road)&&!isFirst(road)&&!riverFor(road)&&!replacedSpan(road)&&!isTrailBridge(road)&&!(this.freeway&&/\b35\b/.test(road.name??'')))for(let i=1;i<road.p.length;i++){
   const [ax,az]=road.p[i-1],[bx,bz]=road.p[i],r=bridgeWidth(road)/2
   const segment={...road,w:r*2,p:[road.p[i-1],road.p[i]]}
   for(let x=Math.min(ax,bx)-r;x<=Math.max(ax,bx)+r+48;x+=48)for(let z=Math.min(az,bz)-r;z<=Math.max(az,bz)+r+48;z+=48){
    const k=key(x,z)
    if(!this.bridges.has(k))this.bridges.set(k,[])
    this.bridges.get(k)!.push(segment)
   }
  }
  yield
  // The raised fountain wall blocks walkers and vehicles. It is not an
  // occupiable building and is excluded from the source building register.
  const obstacles:Volume[]=this.hasBasin?[...world.buildings,...fountainWalls,...chains,...arcade]:[...world.buildings]
  if(world.buildings.some(b=>b.id==='502964'))obstacles.push({id:'regency-pool',p:poolOutline,h:23.05})
  // The covered garage slab extends beyond the two recessed apartment corners.
  for(const p of this.parking.active)if(p.id==='502964'){
   const w=p.width/2
   obstacles.push({id:'regency-deck',h:p.base+p.rise,p:[
    parkingPoint(p,-w,0),parkingPoint(p,-w,p.length),parkingPoint(p,w,p.length),parkingPoint(p,w,0)
   ]})
  }
  if(this.hotelPool)obstacles.push(...terraceFixtures())
  if(world.buildings.some(b=>b.id===koppelRow))obstacles.push(trailerBody)
  if(world.buildings.some(b=>b.id===northRoof))obstacles.push(westGreenhouse)
  if(this.hasCivic){
   const index=obstacles.findIndex(b=>b.id===civicBlock)
   const b=obstacles[index],p=b.p
   if(p.length===52){
    obstacles.splice(index,1,{...b,p:[...p.slice(42),...p.slice(0,18)]},
     {...b,p:sweattFoot(p)},...crossing)
    const canopy=obstacles.findIndex(b=>b.id==='677392')
    if(canopy>=0)obstacles.splice(canopy,1,...plazaRoof())
    obstacles.push(...plazaFixtures,...memorialFixtures,...courtFixtures,...bayVolumes)
   }
   obstacles.push(...civicObstacles)
  }
  if(this.hasGarage)obstacles.push(...bedWalls)
  if(world.terrain.step===10&&world.buildings.some(b=>b.id==='487353'))obstacles.push(...frontWalls)
  if(this.hasLibrary)obstacles.push(lightWell,...piers)
  if(this.campusCourt)obstacles.push(shelter,...porches)
  if(world.buildings.some(b=>b.landmark==='capitol')){
   obstacles.push(...northCourt,...monumentSolids)
   const index=obstacles.findIndex(b=>b.id===capitol)
   if(index>=0)obstacles.splice(index,1,facadeWalls(obstacles[index]),...cheeks)
  }
  // The public Welch walk continues beneath the southwest link. Keep
  // the full City outline in the register and index the ground walls.
  const hall=obstacles.findIndex(b=>b.id==='507353')
  if(hall!==-1){
   const xs=obstacles[hall].p.map(p=>p[0]), zs=obstacles[hall].p.map(p=>p[1])
   this.passageFloor=this.ground((Math.min(...xs)+Math.max(...xs))/2,(Math.min(...zs)+Math.max(...zs))/2)
   obstacles.splice(hall,1,...solidWings)
  }
  // The current worksite extends east of the former garage.
  const chapel=obstacles.findIndex(b=>b.id===catholicCenter)
  if(chapel!==-1)obstacles[chapel]={id:catholicCenter,h:10.6,p:chapelWalls}
  const garage=obstacles.findIndex(b=>b.id===dobieGarage)
  if(garage!==-1)obstacles.splice(garage,1,...mulvaVolumes)
  // City capture includes the marquees and the South Congress order window.
  // Index the same recessed walls used by the renderer.
  if(obstacles.some(b=>b.id===centerId))obstacles.push(...entryWalls)
  const corner=obstacles.findIndex(b=>b.id===sixth)
  if(corner!==-1){
   obstacles[corner]={...obstacles[corner],p:sixthWall}
   obstacles.push(clockFoot)
  }
  if(obstacles.some(b=>b.id===fourthSouth))obstacles.push(...fourthPlinths)
  // The low shop roofs must not obscure the upper stories across the street.
  yield
  for(let i=obstacles.length-1;i>=0;i--){
    const b=obstacles[i]
    if(i%200===0)yield
    if(northPlan(b.id))obstacles.splice(i,1,...northVolumes(b),...firstRampObstacles(b.id),...lavacaFixtures(b.id),...sixthFixtures(b.id),...civicFixtures(b.id))
  }
  // The LBJ Library's walls stand well inside the storey that overhangs them,
  // on a plaza held up by walls of its own.
  const lbj=obstacles.findIndex(b=>b.id===lbjLibrary)
  if(lbj!==-1&&this.creeks)obstacles.splice(lbj,1,{...obstacles[lbj],h:lbjRoof,underside:overhang},bodyWalls,...terraceVolumes)
  // The stadium is open to walk in: floors, walls and rails of its own, and closed masses between them.
  const stadium=obstacles.findIndex(b=>b.id===bowl)
  if(stadium!==-1&&this.creeks){
   for(let i=obstacles.length-1;i>=0;i--)if(obstacles[i].id===bowl||obstacles[i].id===southEnd)obstacles.splice(i,1)
   obstacles.push(...stadiumVolumes)
  }
  // The old convention center has gone: its dig and the station beside it are walked in.
  const hallGone=obstacles.findIndex(b=>b.id===convention)
  if(hallGone!==-1&&this.creeks)obstacles.splice(hallGone,1,...siteVolumes)
  // The Union Pacific's bridges over the lake and Barton Springs Road.
  if(this.creeks)obstacles.push(...unionVolumes)
  // The bathhouse at Barton Springs has walls with doors to go through.
  if(world.zilker&&this.creeks)obstacles.push(...springsVolumes)
  if(this.world.buildings.some(b=>b.id==='622559'))obstacles.push(...peaseBarriers())
  if(this.world.buildings.some(b=>b.id==='596897'))obstacles.push(...courtBank)
  const west=obstacles.findIndex(b=>b.id===ninthWest)
  if(west!==-1)obstacles.splice(west,1,...ninthPlates(obstacles[west]).map(([p,,h])=>({id:ninthWest,p,h})))
  for(const id of [offices,bakery]){
   const index=obstacles.findIndex(b=>b.id===id)
   if(index!==-1)obstacles.splice(index,1,...tenthObstacles(obstacles[index]))
  }
  const arts=obstacles.findIndex(b=>b.id===artsBlock)
  if(arts!==-1){
   const b=obstacles[arts]
   obstacles[arts]={...b,p:westWall(b.p)}
   obstacles.push(...stonePiers())
   obstacles.push({id:'eighth-corner-post',h:3.05,p:[avenue(-51.63,577.45),avenue(-51.18,577.45),avenue(-51.18,577.9),avenue(-51.63,577.9)]})
  }
  const theatre=obstacles.findIndex(b=>b.id==='651841')
  if(theatre!==-1)obstacles.splice(theatre,1,...theatreObstacles(obstacles[theatre]))
  const takeout=obstacles.findIndex(b=>b.id==='507047')
  if(takeout!==-1)obstacles.splice(takeout,1,...takeoutObstacles(obstacles[takeout]))
  const patio=obstacles.find(b=>b.id==='484073')
  if(patio)obstacles.push(...patioObstacles(patio))
  // The Grackle's pad has a stairhouse, a charger and its cells on the roof.
  const perch=streetDecks.get(roost.id)
  if(perch&&world.buildings.some(b=>b.id===roost.id))obstacles.push(...roostVolumes(perch.y))
  for(const [i,b] of obstacles.entries()){
   if(i%500===0)yield
   let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
   for (const [x,z] of b.p){ x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z) }
   const entry={b,x0,x1,z0,z1}
   for(let x=x0-4;x<=x1+52;x+=48)for(let z=z0-4;z<=z1+52;z+=48){
    const k=key(x,z)
    if(!this.index.has(k)) this.index.set(k,[])
    this.index.get(k)!.push(entry)
   }
  }
  yield
 }
 dock(x:number,z:number,r=0){
  if(!this.waterfront||x< -270-r||x> -161+r||z<1550-r||z>1653+r)return
  return landings.docks.find(d=>within(x,z,d.p,r))
 }
 protected previousSpan(x:number,z:number,height:number){
  return this.world.roads.find(r=>r.bridge===height&&replacedSpan(r)&&
   r.p.some((p,i)=>i>0&&edgeDist(x,z,r.p[i-1],p)<=r.w/2))
 }
 bridge(x:number,z:number,level?:number){
  // A pedestrian can be under a road. Select the nearest deck in height
  // for a moving actor. Initial road placements keep their road priority.
  const creek=this.world.zilker?.deck(x,z,level)
  if(creek!==undefined)return creek
  if(this.river&&byRiver(x,z)){
   const y=riverDeck(x,z,level)
   if(y!==undefined)return y
   if(atTrailBridge(x,z)&&within(x,z,spanPolygon,.025))return spanHeight
  }
  if(this.creeks){
   const y=creekDeck(x,z,level)??creekRoad(x,z,level)??shoalDeck(x,z,level)
   if(y!==undefined){
    // The Corgan crossing runs above the lower path of the Confluence.
    const above=this.waterfront?latticeDeck(x,z,level):undefined
    return above!==undefined&&above>y&&(level===undefined||level>above-1.45)?above:y
   }
  }
  if(this.hasCapitol){
   const y=waterlooDeck(x,z,level)
   if(y!==undefined)return y
  }
  if(this.first&&byFirst(x,z)){
   const y=firstDeck(x,z,level)
   if(y!==undefined)return y
  }
  if(this.waterfront){
   if(byPfluger(x,z)){
    const deck=pflugerDeck(x,z,level)
    if(deck!==undefined)return deck
   }
   const dock=this.dock(x,z)
   if(dock)return pierLevel(dock.id,x,z)
   const walk=latticeDeck(x,z,level)
   if(walk!==undefined&&(level===undefined||level>walk-1.45))return walk
  }
  if(this.freeway){
   const y=freewayDecks(x,z).find(d=>level===undefined||d.y<=level+.6)?.y
   if(y!==undefined)return y
  }
  let best:number|undefined
  for(const road of this.bridges.get(key(x,z))??[]) for(let i=1;i<road.p.length;i++){
    if(edgeDist(x,z,road.p[i-1],road.p[i])>road.w/2)continue
    if(level===undefined)return road.bridge
    if(best===undefined||Math.abs(road.bridge!-level)<Math.abs(best-level))best=road.bridge
  }
  return best
 }
 /** The lake trail where it runs above I-35's south bank. */
 private boardwalk(x:number,z:number,floor:number,level=Infinity){
  if(z<2650||floor>2)return
  for(const road of this.bridges.get(key(x,z))??[]) if(road.foot&&road.bridge!>floor&&road.bridge!<=level+.6)
   for(let i=1;i<road.p.length;i++)if(edgeDist(x,z,road.p[i-1],road.p[i])<=road.w/2)return road.bridge
 }
 /** Stepping along the boardwalk, whatever the bank below it does. */
 protected afloat(y:number,x:number,z:number){
  const h=this.boardwalk(x,z,freewayFloor(x,z)??2,y)
  return h!==undefined&&Math.abs(y-h)<.6
 }
 ground=(x:number,z:number,level?:number)=>{
  const h=this.streetHeight(x,z,level)
  return this.parking.approach(x,z,h,this.streetHeight)
 }
 private streetHeight=(x:number,z:number,level?:number)=>{
  const h=this.landHeight(x,z,level)
  // The creeks' beds, which the terrain smooths over.
  const y=this.creeks&&inBed(x,z)&&this.bridge(x,z,level)===undefined?h+bedCut(x,z):h
  // Beside the convention center's dig the ground came down with the old hall.
  if(this.creeks&&byCorner(x,z)&&this.bridge(x,z,level)===undefined)return corner(x,z,y)
  return this.creeks?frontWalk(x,z,museumFloor(x,z,y)):y
 }
 private landHeight(x:number,z:number,level?:number){
  // I-35's own surveyed sheet, its bridges and the streets beneath them.
  if(this.freeway){
   const h=freewayGround(x,z,level)
   if(h!==undefined)return this.guarded&&byPolice(x,z)?guardedGround(x,z,h):this.boardwalk(x,z,h,level)??h
  }
  // Zilker Park stands on a finer sheet of its own.
  const lawn=this.world.zilker?.level(x,z,level)
  if(lawn!==undefined)return lawn
  const t=this.world.terrain
  const u=clamp((x-t.x)/t.step,0,t.cols-1.00001),v=clamp((z-t.z)/t.step,0,t.rows-1.00001)
  const i=Math.floor(v)*t.cols+Math.floor(u),s=u%1,q=v%1
  const a=t.heights
  const deck=this.bridge(x,z,level)
  const surface=deck??(((a[i]*(1-s)+a[i+1]*s)*(1-q)+(a[i+t.cols]*(1-s)+a[i+t.cols+1]*s)*q)||0)+(this.freeway?avenueLevel(x,z):0)
  if(this.creeks&&deck===undefined&&byLamar(x,z))return lamarGrade(x,z,surface)
  if(this.guarded&&deck===undefined&&(byCourts(x,z)||byPolice(x,z)))return guardedGround(x,z,surface)
  if(this.hasCapitol&&deck===undefined){
   if(x> -1020&&x< -878&&z>395&&z<520){
    const [u,v]=inAvenue(x,z)
    if(u> -818&&u< -718&&v>674&&v<770){
     const h=avenueGrade(x,z,surface)
     return u< -791&&v<685?westSixthHillWestWalk(u,v,h):westSixthHillEastWalk(x,z,h)
    }
   }
   if(x> -987&&x< -850&&z>289&&z<420){
    const [u,v]=inAvenue(x,z)
    if(u> -818&&u< -718&&v>565&&v<664){
     const h=avenueGrade(x,z,surface)
     return u> -754&&v>586?westSeventhHillSouthWalk(x,z,h):westSeventhHillNorthWalk(u,v,h)
    }
   }
   if(x> -955&&x< -817&&z>185&&z<328){
    const [u,v]=inAvenue(x,z)
    if(u> -818&&u< -718&&v>458&&v<555){
     const h=avenueGrade(x,z,surface)
     return v<508.16?westEighthNorthWalk(u,v,h):westEighthSouthWalk(x,z,h)
    }
   }
   if(x> -924&&x< -778&&z>79&&z<214){
    const [u,v]=inAvenue(x,z)
    if(u> -818&&u< -718&&v>351&&v<444){
     const h=avenueGrade(x,z,surface)
     return v<397.2?westNinthNorthWalk(u,v,h):westNinthSouthWalk(x,z,h)
    }
   }
   if(x> -810 && x< -677 && z>113 && z<245){
    const [u,v]=inAvenue(x,z)
    if(u> -702&&u< -608&&v>351&&v<444){
     const h=avenueGrade(x,z,surface)
     return v<400?ninthNorthWalk(u,v,h):ninthSouthWalk(x,z,h)
    }
   }
   if(x> -777 && x< -710 && z>55 && z<118){
    const [u,v]=inAvenue(x,z)
    if(u> -703&&u< -655&&v>284&&v<336)return sampsonHouseWalk(x,z,avenueGrade(x,z,surface))
   }
   if(x> -883 && x< -754 && z> -25 && z< 112){
    const h=avenueGrade(x,z,surface)
    return inAvenue(x,z)[1]<289 ? westTenthNorthWalk(x,z,h) : southWalk(x,z,h)
   }
   if(x> -807 && x< -741 && z> -107 && z< -30)return peaseWalk(x,z,avenueGrade(x,z,surface))
   if(x> -750&&x< -589&&z> -100&&z<34) {
     const h = avenueGrade(x,z,surface)
     if(z< -63)return rioNorthWalk(x,z,h)
     return rioVillaWalk(x,z,nuecesStoops(x,z,h))
   }
   if(x>=-546&&x<=-523&&z>=-44&&z<=35)return antonioGround(x,z,avenueGrade(x,z,surface))
   if(x> -430&&x< -415&&z> -187&&z< -170)return avenueGrade(x,z,surface)
   if(x>=-6&&x<=22&&z>=373&&z<=390)return cathedralWalk(x,z,avenueGrade(x,z,surface))
   if(x>=-770&&x<=-599&&z>=978&&z<=1172)return civicWalk(x,z,lowerGrade(x,z,avenueGrade(x,z,surface)))
   if(x>=-524&&x<=-416&&z>=565&&z<=747)return sixthWalk(x,z,avenueGrade(x,z,surface))
   if(x>=-390&&x<=-363&&z>=443&&z<=464)return eighthWalk(x,z,avenueGrade(x,z,surface))
  }
  if(this.hasCapitol&&deck===undefined&&x>=-520&&x<=-490&&z>=830&&z<=890)return cedarWalk(x,z,avenueGrade(x,z,surface))
  // The garden courts and Colorado drive sit below street level.
  // Keep the bridge deck separate from the terrain underneath it.
  if(deck===undefined&&this.hasCapitol&&x> -696&&x<44&&z>1158&&z<1360){
   const h=lowerGrade(x,z,avenueGrade(x,z,surface))
   return firstEastWalk(x,z,firstRampGround(x,z,h))
  }
  // The Long Center terrace, its retaining walls, the upper lawn and Palmer Pond.
  if(deck===undefined&&this.hotelPool&&nearPool(x,z))return poolGrade(x,z,surface)
  if(deck===undefined&&this.longCenter&&inSite(x,z))return siteGround(x,z,surface)
  if(deck===undefined&&this.waterfront&&(byPfluger(x,z)||byFirst(x,z)||underLamar(x,z)||byRiver(x,z)||byLattice(x,z)||this.creeks&&nearCreek(x,z)))return lowerGrade(x,z,this.hasCapitol?avenueGrade(x,z,surface):surface)
  // Fade the street correction into the independent park and forecourt survey.
  if(this.hasCivic&&x> -640&&x< -517&&z>64&&z<180){
   const [u,v]=inCounty(x,z)
   if(u> -60&&u<38&&v> -39&&(v<25||u>1&&u<28&&v<51)){
    const base=this.hasCapitol&&deck===undefined?avenueGrade(x,z,surface):surface
    return courtGround(u,v,memorialGrade(u,v,countyPlazaGrade(u,v,base)))
   }
  }
  if(this.hasCapitol&&deck===undefined&&((x> -825&&x< -719&&z>225&&z<313)||(x> -798&&x< -580&&z>456&&z<512)||(x> -607&&x< -576&&z>529&&z<552)||(x> -725&&x< -702&&z>482&&z<583))){
   const [u,v]=inAvenue(x,z)
   if((u> -700&&u< -628&&v>462&&v<538)||(u> -597&&u< -573&&v>676&&v<714)||(u> -403&&u< -397&&v>691&&v<698)||(u> -542&&u< -502&&v>678&&v<771))
    return nuecesWalk(u,v,avenueGrade(x,z,surface))
  }
  if(this.hasCapitol&&deck===undefined&&x> -863&&x< -762&&z>330&&z<442){
   const [u,v]=inAvenue(x,z)
   if(u> -697&&u< -625&&v>573&&v<658)return rioWalk(u,v,avenueGrade(x,z,surface))
  }
  if(this.hasCapitol&&deck===undefined&&x> -709&&x< -542&&z>295&&z<515){
   const [u,v]=inAvenue(x,z)
   if((v>460.3&&v<475.4&&Math.abs(u+440.21)<5.39)||(v>576&&v<650&&u> -530&&u< -400))
    return westWalk(u,v,avenueGrade(x,z,surface))
  }
  if(this.hasCivic&&byCivic(x,z)){
   const street=this.hasCapitol&&deck===undefined?avenueGrade(x,z,surface):surface
   const [east,south]=inCounty(x,z)
   const weight=clamp(Math.min((x+610)/8,(-456-x)/8,(z-130)/8,(330-z)/8,(119-east)/4,(east-16)/3,(161-south)/3,Math.abs(south-57)/3-2),0,1)
   return garageGrade(x,z,civicGrade(x,z,street+(surface-street)*weight))
  }
  if(this.hasCapitol&&deck===undefined&&(z>68||x< -400&&z>4||x> -922&&x< -263&&z> -192)&&z<1416&&x> -1134&&x<276)return avenueGrade(x,z,surface)
  if(this.hasCapitol&&((x> -55&&x< -38&&z>34&&z<50)||(x> -31&&x< -4&&z< -38&&z> -57)))return frontGrade(x,z,surface)
  if(this.hasLibrary&&atPlaza(x,z))return plazaGrade(x,z,surface)
  if(this.campusCourt&&atCourt(x,z))return courtyard(x,z,surface)
  return this.waterfront&&surface<bankLevel&&onBank(x,z)&&!this.water(x,z)?bankLevel:surface
 }
 pos(x:number,z:number){return {x,y:this.ground(x,z),z}}
 // Shortest horizontal distance to the mapped lake edge, capped at range.
 shoreDistance(x:number,z:number,range:number){
  let nearest=range
  for(let k=Math.floor((z-range)/48);k<=Math.floor((z+range)/48);k++){
   for(const [a,b] of this.shore.get(k)??[]){
    if(x<Math.min(a[0],b[0])-nearest||x>Math.max(a[0],b[0])+nearest)continue
    nearest=Math.min(nearest,edgeDist(x,z,a,b))
   }
  }
  return nearest
 }
 water(x:number,z:number){
  if(this.dock(x,z))return false
  return this.lake.has(x,z)
 }
 wet(x:number,z:number){return this.water(x,z)&&this.bridge(x,z)===undefined&&!ashore(x,z)}
 onRoof(x:number,z:number,id:string){
  const site=parkingRoom(id)
  if(site){
   const [u,v]=parkingLocal(site,x,z)
   return Math.abs(u)<=site.width/2&&v>=0&&v<=site.length
  }
  const deck=streetDecks.get(id)
  if(deck){
   const [p,,h]=deck.plate
   return within(x,z,p)&&!p.some((a,i)=>edgeDist(x,z,a,p[(i+1)%p.length])<.38)&&
      !deck.volumes.some(([ring,base,top])=>top>h && (base??0)<h+1.9 && within(x,z,ring,.38))
  }
  if(id===countyGarage)return garageWalk(x,z)!==undefined
  if(id===austonian)return Math.hypot(x-austonianLanding[0],z-austonianLanding[1])<=districts.austonian.radius
  if(id===frostId)return Math.hypot(x-frostLanding[0],z-frostLanding[1])<=districts.frost.radius
  if(id!==plant)return within(x,z,this.roofs.get(id)!.p)
  const rim=plantDeck.p!
  // Keep feet inside this deck and away from the raised press hall.
  return within(x,z,rim)&&!rim.some((a,i)=>edgeDist(x,z,a,rim[(i+1)%rim.length])<.36)&&
   !setbacks[plant].some(s=>s.top>plantDeck.top&&within(x,z,s.p!,.36))
 }
 blocked(x:number,z:number,r=.35) {
  const p=r<.85&&this.parking.at(x,z,true)
  if(p){
   const [u,v]=parkingLocal(p,x,z)
   if((v<.01&&atGate(p,u,r))||secondMouth(p,u,v,r))return false
  }
  if(!this.edge.has(x,z))return true
  const near=this.index.get(key(x,z))
  if(near)for(const a of near)if(x>=a.x0-r&&x<=a.x1+r&&z>=a.z0-r&&z<=a.z1+r&&a.b.underside===undefined&&within(x,z,a.b.p,r))return true
  return false
 }
 // A version-one save can predate the campus works, porch posts and patio tables.
 // Only relocate bodies actually intersecting these new fixtures.
 protected recoverTrailer(x:number,z:number,r:number){
  if(!within(x,z,trailerBody.p,r))return
  // The south side contains folding furniture. Recover on the open
  // parking aisle north of the fence, preserving the east-west offset.
  const [u]=inAvenue(x,z)
  const [a,b]=avenue(u,1088.1)
  if(!this.blocked(a,b,r)&&!this.wet(a,b))return this.pos(a,b)
 }
 /** In a wall or a rail of the stadium, or on its stands with something that has wheels. */
 protected inStands(x:number,z:number,y:number,r:number){
  return this.creeks&&(byStadium(x,z)&&stadiumShut(x,z,y,r)||siteShut(x,z,y,r)||unionShut(x,z,y,r))
 }
 // Whether a building at this place has gone, come or been measured anew, or
 // the substation's wall and frames, the LBJ Library's terrace, Waterloo Park's, the stadium's stands, Barton Springs Pool, the convention center's dig, the railway's bridges, the steps of a front, the Capitol's monuments or the new ground at Fifth and West are here.
 protected rebuilt(x:number,z:number,r=0){
  return this.world.terrain.step===10&&(within(x,z,yard,1+r)||onTerrace(x,z,1+r)||onPark(x,z)||byStadium(x,z)||bySprings(x,z)||bySite(x,z)||byUnion(x,z)||byFront(x,z)||byMonument(x,z)||byFifthWest(x,z)||changedRings().some(a=>x>a.x-r&&x<a.X+r&&z>a.z-r&&z<a.Z+r&&within(x,z,a.p,r)))
 }
 protected recoverWalker(x:number,z:number){
  const aisle=this.recoverTrailer(x,z,.35)
  if(aisle)return aisle
  const [u,v]=inAvenue(x,z)
  if(v>=768&&v<773.1&&u>-17.5&&u<32.2){
   const [a,b]=avenue(u,773.9+Math.max(0,u+19.6)*.008)
   if(!this.blocked(a,b,.35)&&!this.wet(a,b))return this.pos(a,b)
  }
  return this.free(x,z,.35)
 }
 // A wide vehicle fits between the garden misters or behind the
 // garage wall but cannot exit. Exclude those isolated pockets from
 // placement and recovery while keeping both footpaths accessible.
 private strandedVehicle(x:number,z:number,r:number){
  if(r<.8||!this.hasCapitol||x< -530||x> -367||z<1175||z>1262)return false
  const [u,v]=inAvenue(x,z)
  return (u> -123.4&&u< -121.3&&v>1282&&v<1314)||Math.hypot(u-14.166,v-1297.138)<1.6
 }
 protected insideNewFixture(x:number,z:number,r:number){
  if(this.strandedVehicle(x,z,r))return true
  return this.index.get(key(x,z))?.some(({b})=>(b.id===sixth||b.id==='sixth-portal'||b.id===clockFoot.id||b.id===artsBlock||b.id==='eighth-corner-post'||b.id.startsWith('civic-')||b.id==='woodmansee-return'||b.id==='allan-wall'||b.id==='library-retaining-wall'||b.id==='link-pier'||b.id==='capitol-stone'||(b.id.startsWith('monument-')&&b.underside===undefined)||b.id==='mall-fixture'||b.id==='littlefield-edge'||b.id===catholicCenter||b.id===dobieGarage||b.id==='651841'||b.id==='484073'||b.id==='507047'||((streetSheet(b.id)||isBrazosSixth(b.id)||isBrazosEighth(b.id)||isBrazosTenth(b.id)||isLavacaSixth(b.id)||isLavacaEighth(b.id)||isLavacaTenth(b.id)||b.id.startsWith('sixth-bed-')||isBrazosPair(b.id)||isBrazosNorth(b.id)||isLavacaMid(b.id)||isLavacaEast(b.id)||b.id.startsWith('lavaca-bed-')||isFirstEast(b.id)||isFirstWest(b.id)||b.id.startsWith('first-ramp-')||isSecondWest(b.id)||isSecondEast(b.id)||b.id===frostId||b.id===thirdEastId||isThirdWest(b.id)||b.id===trailerBody.id)&&b.underside===undefined))&&within(x,z,b.p,r))
 }
 // Ground-plane continuous collision against wall segments for fast bodies.
 sweep(a:Pos,dx:number,dz:number,r:number){
  const ball=new Ball(r)
  for(const {b} of this.index.get(key(a.x,a.z))??[]){
   if(b.underside!==undefined)continue
   for(let j=0,i=b.p.length-1;j<b.p.length;i=j++){
    if(edgeDist(a.x,a.z,b.p[i],b.p[j])>r+Math.hypot(dx,dz)) continue
    const wall=new Segment(xyz(b.p[i]),xyz(b.p[j]))
    if(ball.castShape({x:a.x,y:0,z:a.z},identity,{x:dx,y:0,z:dz},wall,zero,identity,zero,0,1,false)) return true
   }
  }
  return false
 }
 visible(from:Pos,to:Pos,ignore=''){
  if(this.freeway&&freewayCrosses(from,to)||this.hasCapitol&&parkShut(from,to)||this.creeks&&(stands.crosses(from,to)||site.crosses(from,to)||union.crosses(from,to)))return false
  // The pool and sub-metre wing walls need finer visibility samples.
  const garden=this.hasBasin&&Math.max(from.x,to.x)>16&&Math.min(from.x,to.x)<58&&Math.max(from.z,to.z)> -1043&&Math.min(from.z,to.z)< -1000
  const civic=this.hasCivic&&Math.max(from.x,to.x)>-610&&Math.min(from.x,to.x)<-455&&Math.max(from.z,to.z)>130&&Math.min(from.z,to.z)<330&&dist(from,to)<38
  const byPost=([x,z]:Point)=>Math.min(from.x,to.x)<x+.45&&Math.max(from.x,to.x)>x-.45&&Math.min(from.z,to.z)<z+.45&&Math.max(from.z,to.z)>z-.45
  const post=(byPost(clockPost)&&edgeDist(...clockPost,[from.x,from.z],[to.x,to.z])<.4)||(byPost(townClock)&&edgeDist(...townClock,[from.x,from.z],[to.x,to.z])<.4)
  const portal=Math.max(from.x,to.x)>-277&&Math.min(from.x,to.x)<-269&&Math.max(from.z,to.z)>676&&Math.min(from.z,to.z)<691&&edgeDist(...avenue(-53.51,734.5),[from.x,from.z],[to.x,to.z])<5
  const piers=Math.max(from.x,to.x)>-242&&Math.min(from.x,to.x)<-234&&Math.max(from.z,to.z)>568&&Math.min(from.z,to.z)<585&&dist(from,to)<40
  const byGarage=this.parking.crosses(from.x,from.z,to.x,to.z)||Math.max(from.x,to.x)>-663&&Math.min(from.x,to.x)<-588&&Math.max(from.z,to.z)>166&&Math.min(from.z,to.z)<227&&Math.max(from.y,to.y)>22
  const n=Math.ceil(Math.hypot(from.y-to.y,dist(from,to))/(byGarage ? .12 : post||piers||portal ? .18 : civic ? .216 : garden ? .27 : 1.25))
  for(let i=1;i<n;i++){
   const t=i/n,x=from.x+(to.x-from.x)*t,z=from.z+(to.z-from.z)*t
   const y=from.y+(to.y-from.y)*t
   if(this.solid(x,y,z,from,ignore,garden))return false
  }
  return true
 }
 // Whether a point lies inside terrain or a building, exactly as visible()
 // samples its line. Thrown bodies test the end of each short step with it.
 solid(x:number,y:number,z:number,from:Pos={x,y,z},ignore='',garden=this.hasBasin&&x>16&&x<58&&z> -1043&&z< -1000){
  // These openings cut the building and, for underground decks, grade.
  // Above the final slab use the original surveyed roof volumes.
  const p=this.parking.at(x,z)
  if(p){
   const [u,v]=parkingLocal(p,x,z),entry=gateFloor(p,this.ground)
   if((u>p.width/2||v>p.length)&&secondMouth(p,u,v)){
    if(y>=this.ground(x,z)&&y<p.base+p.rise*p.levels-slabThickness)return false
   }else if(v<0){
    if(y>=this.ground(x,z)&&y<entry+p.rise-slabThickness)return false
   }else if(y<=p.base+(bottomSill(p,entry)-p.base)*Math.max(0,1-v/(p.apron??3))+p.rise*p.levels)return parkingSolid(p,u,v,y,entry)
  }
  if(this.creeks&&(stands.solid(x,y,z)||site.solid(x,y,z)||union.solid(x,y,z)))return true
  const ground=this.ground(x,z,y)
  if(this.passageFloor!==undefined&&ignore!=='507353'&&y>=this.passageFloor+passageHeight&&y<this.passageFloor+16&&z< -1280&&within(x,z,openWalk))return true
  if((ground>y&&!(garden&&within(x,z,pool))&&!(this.hasGarage&&byGarage(x,z)&&garageInterior(x,z)))||this.index.get(key(x,z))?.some(({b,x0,x1,z0,z1})=>{
   // Most of them are nowhere near it, nor are the upper floors of those that have some.
   if(x<x0||x>x1||z<z0||z>z1){
    const w=floors.get(b.id)
    if(!w||x<w[0]||x>w[1]||z<w[2]||z>w[3])return false
   }
   // An external camera may target this building. A visitor standing
   // on the east landing still has the drum between them and the west.
   if(b.id!==countyGarage&&b.id!==civicBlock&&b.id===ignore&&b.id!==plant&&(b.id!==capitol||!within(from.x,from.z,b.p)))return false
   return this.volumeSolid(b,x,z,y,ground)
  }))return true
  return false
 }
 // Whether one mapped volume occupies the point. Shared by sight lines,
 // projectiles and flight.
 private volumeSolid(b:Volume,x:number,z:number,y:number,ground:number):boolean{
  // The Palmer Events Center roof is a surface rising to a raised rim.
  if(b.id===palmerId&&this.longCenter)return within(x,z,b.p)&&palmerRoof(x,z)>y
   if(b.id===countyGarage)return within(x,z,b.p)&&garageSolid(x,y,z,this.ground)
   if(b.id===civicBlock)return within(x,z,b.p)&&justiceTop(...inCounty(x,z))>y
   if(b.id.startsWith('civic-bench')){
    if(!within(x,z,b.p))return false
    const [u]=inCounty(x,z)
    return y<(Math.abs(u-71.12)<.31||Math.abs(u-78.1)<.31?32.29:29.32)
   }
   if(b.id==='civic-court-north'||b.id==='civic-court-south')return y<38.71&&within(x,z,b.p)
   if(b.id.startsWith('first-ramp-'))return within(x,z,b.p)&&firstRampBlocks(b.id,x,z,y,this.ground(x,z),b.h)
   // The bridge is open below. The block it lands on stands on the ground.
   if(b.id==='woodmansee-span')return y>=35&&within(x,z,b.p)&&y<skywalkHeight(inCounty(x,z)[0])
   if(b.id==='woodmansee-return')return within(x,z,b.p)&&y<returnHeight(...inCounty(x,z))
   if(b.id===westCottage&&b.underside!==undefined)return y>=b.underside&&within(x,z,b.p)&&y<pedimentTop(inAvenue(x,z)[0])
   if(b.underside===undefined&&isFitted(b.id,b.h))return within(x,z,b.p)&&y<fittedTop(b.id,inAvenue(x,z)[1])
   if(isWestSeventhHillNorth(b.id)&&b.h===hillHouses[b.id].eave)return (b.underside===undefined||y>=b.underside)&&within(x,z,b.p)&&y<hillRoof(b.id,...inAvenue(x,z))
   if(isWestEighthNorth(b.id)&&b.h===eighthHouses[b.id].eave)return within(x,z,b.p)&&y<eighthRoof(b.id,...inAvenue(x,z))
   if(isWestNinthNorth(b.id)&&b.id!==westCanopy&&b.h===westNinthEave(b.id))return within(x,z,b.p)&&y<westNinthTop(b.id,...inAvenue(x,z))
   if(isNinthNorth(b.id)&&b.h===eave(b.id))return within(x,z,b.p)&&y<ninthTop(b.id,...inAvenue(x,z))
   if(isWestTenthSouth(b.id)){
    const roof=b.h===fronts[b.id].eave
    return (b.underside===undefined||y>=b.underside) && within(x,z,b.p) && y<(roof?southTop(b.id,...inAvenue(x,z)):b.h)
   }
   if(b.underside!==undefined)return y>=b.underside&&y<b.h&&within(x,z,b.p)
   if(northPlan(b.id)||b.id===offices||b.id===bakery||b.id===ninthWest)return y<b.h&&within(x,z,b.p)
   if(b.id===artsBlock)return within(x,z,b.p)&&westTop(...inAvenue(x,z),y)>y
   if(b.id===sampson)return within(x,z,b.p)&&y<sampsonTop(...inAvenue(x,z))
   if(b.id==='651841'&&b.h===105.461){
    if(!within(x,z,b.p))return false
    const [a,c]=b.p
    const base=(this.ground(...a)+this.ground(...c))/2
    const depth=((x-a[0])*(c[1]-a[1])-(z-a[1])*(c[0]-a[0]))/Math.hypot(c[1]-a[1],c[0]-a[0])
    return y<base+(depth<towerDepth?podium:b.h)
   }
   if(b.id.startsWith('lbj-')||inStadium(b.id)||inSprings(b.id)||isSitePart(b.id)||isUnionPart(b.id))return b.h>y&&within(x,z,b.p)
   if(b.id===stacks)return topOfStack(...inLibrary(x,z))>y&&within(x,z,b.p)
   if(houses.has(b.id))return pavilionTop(b.id)>y&&within(x,z,b.p)
   if(b.id===capitol)return capitolHeight(x,z)>y&&within(x,z,b.p)
   if(b.id==='regency-pool'||b.id==='regency-deck'||b.id==='littlefield-edge'||b.id==='allan-wall')return b.h>y&&within(x,z,b.p)
   if(b.id==='littlefield')return fountainTop(x,z)>y&&within(x,z,b.p)
   if(b.id===churchId)return churchTop(x,z)>y&&within(x,z,b.p)
   const plates=setbacks[b.id]
   if(plates)return plates.some(s=>s.top>y&&s.finish!=='spire'&&within(x,z,s.p??b.p))
   const high=b.id===dobieGarage?mulvaTop(b,ground):b.id===catholicCenter?chapelTop(x,z):ground+b.h
   return high>y&&within(x,z,b.p)
 }
 // The highest building, canopy or fixture surface at or below y. Aircraft
 // settle on it and a pilot who steps out walks it. A point inside a volume
 // returns itself with inside set, which the caller treats as a wall.
 // Height of the highest roof anywhere, an upper bound for safe transit.
 private tallest?:number
 get skyline(){
  if(this.tallest===undefined){
   let top=0
   for(const b of this.world.buildings){
    const [x,z]=b.p[0],plates=setbacks[b.id]
    top=Math.max(top,b.h,this.ground(x,z)+b.h,...(plates?plates.map(s=>s.top):[]))
   }
   this.tallest=top
  }
  return this.tallest
 }
 // An upper bound on the top of a volume, as skyline takes it, over the
 // highest terrain corner beside its first point.
 private tops=new WeakMap<Volume,number>()
 private volumeTop(b:Volume){
  let h=this.tops.get(b)
  if(h===undefined){
   const plates=setbacks[b.id],[x,z]=b.p[0],t=this.world.terrain
   const u=clamp((x-t.x)/t.step,0,t.cols-1.00001),v=clamp((z-t.z)/t.step,0,t.rows-1.00001),i=Math.floor(v)*t.cols+Math.floor(u)
   const park=this.world.zilker
   const ground=park?.has(x,z)?park.bare(x,z)+1:Math.max(t.heights[i]||0,t.heights[i+1]||0,t.heights[i+t.cols]||0,t.heights[i+t.cols+1]||0)
   h=inStadium(b.id)||inSprings(b.id)?b.h:Math.max(b.h,ground+b.h,...(plates?plates.map(s=>s.top):[]))
   this.tops.set(b,h)
  }
  return h
 }
 // The highest roof or ground within half of the straight line from a to
 // b, for each step-long stretch of it: what an aircraft flying that line
 // has to clear along the way.
 routeProfile(ax:number,az:number,bx:number,bz:number,half:number,step:number){
  const dx=bx-ax,dz=bz-az,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/step))
  const out:number[]=[],top=(b:Volume)=>this.volumeTop(b)
  let floor=this.ground(ax,az)
  for(let i=0;i<n;i++){
   const p:Point=[ax+dx*i/n,az+dz*i/n],q:Point=[ax+dx*(i+1)/n,az+dz*(i+1)/n]
   const seen=new Set<Volume>(),next=this.ground(...q)
   let high=Math.max(floor,next)
   floor=next
   for(const [x,z] of [p,q])for(const ox of [-half,half])for(const oz of [-half,half])
    for(const {b,x0,x1,z0,z1} of this.index.get(key(x+ox,z+oz))??[]){
     if(seen.has(b))continue
     seen.add(b)
     if(top(b)<=high||x0-half>Math.max(p[0],q[0])||x1+half<Math.min(p[0],q[0])||z0-half>Math.max(p[1],q[1])||z1+half<Math.min(p[1],q[1]))continue
     if(segmentGap(p,q,b.p)<=half)high=top(b)
    }
   out.push(high)
  }
  return out
 }
 // Every outline in the city marked on a plan grid over the terrain: each
 // cell its edges cross or its inside covers takes the volume's top. Built
 // once per cell size, the first time a course is planned.
 private outlines=new Map<number,SkyGrid>()
 protected outlineGrid(cell:number){
  let g=this.outlines.get(cell)
  if(g)return g
  // Zilker lies west of the terrain; the cells keep their places.
  const t=this.world.terrain,west=this.world.zilker?Math.ceil((t.x-this.world.zilker.grid.x)/cell):0
  const x0=t.x-west*cell,z0=t.z
  const cols=west+Math.ceil((t.cols-1)*t.step/cell),rows=Math.ceil((t.rows-1)*t.step/cell),top=new Float32Array(cols*rows)
  const mark=(c:number,r:number,h:number)=>{
   if(c<0||r<0||c>=cols||r>=rows)return
   const i=r*cols+c
   if(top[i]<h)top[i]=h
  }
  const seen=new Set<Volume>(),cross:number[]=[]
  for(const list of this.index.values())for(const e of list){
   const b=e.b
   if(seen.has(b))continue
   seen.add(b)
   const h=this.volumeTop(b),p=b.p
   for(let i=0,j=p.length-1;i<p.length;j=i++){
    const ax=p[j][0],az=p[j][1],bx=p[i][0],bz=p[i][1],n=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)/(cell/2)))
    for(let k=0;k<=n;k++)mark(Math.floor((ax+(bx-ax)*k/n-x0)/cell),Math.floor((az+(bz-az)*k/n-z0)/cell),h)
   }
   for(let r=Math.max(0,Math.floor((e.z0-z0)/cell)),r1=Math.min(rows-1,Math.floor((e.z1-z0)/cell));r<=r1;r++){
    const zc=z0+(r+.5)*cell
    cross.length=0
    for(let i=0,j=p.length-1;i<p.length;j=i++){
     const az=p[j][1],bz=p[i][1]
     if((az>zc)!==(bz>zc))cross.push(p[j][0]+(p[i][0]-p[j][0])*(zc-az)/(bz-az))
    }
    cross.sort((u,v)=>u-v)
    for(let k=0;k+1<cross.length;k+=2)
     for(let c=Math.max(0,Math.ceil((cross[k]-x0)/cell-.5)),c1=Math.min(cols-1,Math.floor((cross[k+1]-x0)/cell-.5));c<=c1;c++)mark(c,r,h)
   }
  }
  g={x:x0,z:z0,cell,cols,rows,top}
  this.outlines.set(cell,g)
  return g
 }
 // A plan-view grid over a box, on the outline grid's cells: in each cell
 // the highest roof within half of any point in it, or the terrain where
 // that is higher. Coarser than routeProfile (no bridge decks or parking
 // ramps), for choosing a course.
 skyGrid(x0:number,z0:number,x1:number,z1:number,cell:number,half:number):SkyGrid{
  const o=this.outlineGrid(cell),t=this.world.terrain,a=t.heights
  const c0=clamp(Math.floor((x0-o.x)/cell),0,o.cols-1),r0=clamp(Math.floor((z0-o.z)/cell),0,o.rows-1)
  const cols=clamp(Math.ceil((x1-o.x)/cell),c0+1,o.cols)-c0,rows=clamp(Math.ceil((z1-o.z)/cell),r0+1,o.rows)-r0
  // Each cell takes the highest mark in the square of cells around it that
  // reaches half past its centre: along rows first, over a band k rows
  // deeper than the box each side. A course is only chosen on this grid;
  // the height it holds comes from routeProfile.
  const k=Math.ceil(half/cell),band=rows+2*k,line=new Float32Array(cols*band),top=new Float32Array(cols*rows)
  for(let r=0;r<band;r++){
   const or=r0+r-k
   if(or<0||or>=o.rows)continue
   for(let c=0;c<cols;c++){
    let m=0
    for(let d=-k;d<=k;d++){
     const oc=c0+c+d
     if(oc>=0&&oc<o.cols&&o.top[or*o.cols+oc]>m)m=o.top[or*o.cols+oc]
    }
    line[r*cols+c]=m
   }
  }
  const park=this.world.zilker
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
   let m=0
   for(let d=0;d<=2*k;d++)if(line[(r+d)*cols+c]>m)m=line[(r+d)*cols+c]
   if(park){
    const x=o.x+(c0+c+.5)*cell,z=o.z+(r0+r+.5)*cell
    if(park.has(x,z)){
     for(const e of [-.5,.5])for(const f of [-.5,.5])m=Math.max(m,park.bare(x+e*cell,z+f*cell))
     top[r*cols+c]=m
     continue
    }
   }
   const u=clamp((o.x+(c0+c+.5)*cell-t.x)/t.step,0,t.cols-1.00001),v=clamp((o.z+(r0+r+.5)*cell-t.z)/t.step,0,t.rows-1.00001)
   const i=Math.floor(v)*t.cols+Math.floor(u)
   top[r*cols+c]=Math.max(m,a[i]||0,a[i+1]||0,a[i+t.cols]||0,a[i+t.cols+1]||0)
  }
  return {x:o.x+c0*cell,z:o.z+r0*cell,cell,cols,rows,top}
 }
 roofTop(x:number,z:number,y:number):{y:number,id:string,inside:boolean}|undefined{
  let best:{y:number,id:string,inside:boolean}|undefined
  const ground=this.ground(x,z)
  for(const {b,x0,x1,z0,z1} of this.index.get(key(x,z))??[]){
   if(x<x0||x>x1||z<z0||z>z1||!within(x,z,b.p))continue
   const plates=setbacks[b.id]
   const ceiling=Math.max(b.h,ground+b.h,...(plates?plates.map(s=>s.top):[]))+3
   if(best&&best.y>=Math.min(y,ceiling))continue
   const test=(h:number)=>this.volumeSolid(b,x,z,h,ground)
   // A ramp is thinner than the generic vertical probe interval.
   if(b.id===countyGarage){
    const top=garageTop(x,z)
    if(y>=top){
     if(!best||best.y<top)best={y:top,id:b.id,inside:false}
     continue
    }
   }
   // Thin canopies and porch slabs fit between two 45 cm samples.
   if(b.underside!==undefined){
    const top=isWestSeventhHillNorth(b.id)&&b.h===hillHouses[b.id].eave?hillRoof(b.id,...inAvenue(x,z)):b.id===westCottage?pedimentTop(inAvenue(x,z)[0]):isWestTenthSouth(b.id)&&b.h===fronts[b.id].eave?southTop(b.id,...inAvenue(x,z)):b.h
    if(y>=b.underside&&(!best||best.y<Math.min(y,top)))best={y:Math.min(top,y),id:b.id,inside:y<top}
    continue
   }
   let h=Math.min(y,ceiling)
   if(h===y&&test(h)){
    best={y,id:b.id,inside:true}
    continue
   }
   const floor=Math.max(ground-1,best?.y??-Infinity)
   let empty=h
   while(h>floor&&!test(h)){empty=h;h-=.45}
   // The rows of a stand rise by less than one such step.
   if(h<=floor&&(!best||!test(h=floor+.02)))continue
   for(let i=0;i<9;i++){
    const mid=(h+empty)/2
    if(test(mid))h=mid
    else empty=mid
   }
   if(!best||h>best.y)best={y:h,id:b.id,inside:false}
  }
  return best
 }
 free(x:number,z:number,r=.5,wet=false){
  for(let i=0;i<900;i++){
   const a=i*2.399963,d=Math.sqrt(i)*(wet?7:3)
   const u=x+Math.cos(a)*d,v=z+Math.sin(a)*d
   if(!this.strandedVehicle(u,v,r)&&!this.blocked(u,v,r)&&!this.inStands(u,v,this.ground(u,v),r)&&this.wet(u,v)===wet&&(!wet||!this.dock(u,v,r)))return this.pos(u,v)
  }
  return this.pos(x,z)
 }
 road(x:number,z:number,name=''){
  let best=Infinity,goal: (Pos & {yaw:number}) | undefined
  for(const road of this.roads){
   if(name&&!road.name?.toLowerCase().includes(name.toLowerCase()))continue
   const lane=westSeventhLane(road)??westEighthLane(road),path=lane??road.p,cut=lowerTurnCut(road)
   for(let i=1;i<path.length;i++){
    const [ax,az]=path[i-1],[bx,bz]=path[i],dx=bx-ax,dz=bz-az
    const t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,cut?1-cut/Math.hypot(dx,dz):1)
    const u=ax+t*dx,v=az+t*dz,d=Math.hypot(u-x,v-z)
    if(d<best && !this.blocked(u,v,2)&&!this.wet(u,v)&&!onConfluence(u,v,2)){
     const dir=!lane&&dz>0?-1:1
     best=d; goal={...this.pos(u,v),yaw:Math.atan2(dx*dir,-dz*dir)}
    }
   }
  }
  return goal??{...this.free(x,z,2),yaw:0}
 }
 addAccess(){
  const spec=districts.access
  // Rooms chosen before Zilker Park joined the map keep their places; its own
  // come after them.
  const park=this.world.zilker
  // Nor do buildings newer than the register take the place of an older room.
  const list=this.world.buildings.filter(b=>!isAdded(b.id)&&!isGone(b.id)).sort((a,b)=>Number(!!b.landmark)-Number(!!a.landmark))
  for(const [b,edge] of [...list.map(b=>[b,park?.first?.boundary??this.boundary] as const),...park?list.filter(b=>!b.landmark).map(b=>[b,this.boundary] as const):[]]){
   if(park&&edge===this.boundary){
    if(!park.has(...b.p[0])||this.access.some(a=>a.id===b.id))continue
    this.firstRooms??=this.access.length
   }
   const xs=b.p.map(p=>p[0]),zs=b.p.map(p=>p[1])
   const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs)
   const x=(x0+x1)/2,z=(z0+z1)/2
   if(!b.landmark && (!within(x,z,b.p)||Math.min(x1-x0,z1-z0)<spec.minimum || b.h<4 || !within(x,z,edge)||this.access.some(a=>dist(a,{x,z})<spec.distance)))continue
   let door:Pos|undefined,front:Front|undefined,best=-1
   const plain=plainDoor({id:b.id,name:b.landmark??''})
   for(let i=0,j=b.p.length-1;i<b.p.length;j=i++){
    const [ax,az]=b.p[i],[bx,bz]=b.p[j],l=Math.hypot(ax-bx,az-bz)
    if(l<=best) continue
    for(const s of [1.4,-1.4]){
     const u=(ax+bx)/2+(bz-az)*s/l,v=(az+bz)/2-(bx-ax)*s/l
     if(this.blocked(u,v,.6)||this.wet(u,v))continue
     door=this.pos(u,v);best=l
     if(plain)front={x:(ax+bx)/2,y:0,z:(az+bz)/2,yaw:Math.atan2((bz-az)*s,(ax-bx)*s)}
     break
    }
   }
   if(front){
    front={...hang(b.id,front),y:0}
    const nx=Math.sin(front.yaw),nz=Math.cos(front.yaw),before=(n:number)=>[front!.x+nx*n,front!.z+nz*n] as const
    front.y=this.ground(...before(.4))
    const n=strides.find(n=>!this.blocked(...before(n),.6)&&!this.wet(...before(n)))
    if(n)door=this.pos(...before(n))
   }
   if(b.id==='466199')door=this.pos(...avenue(-806.14,581.925))
   if(b.id===austonian)door=this.pos(...austonianDoor)
   if(b.id===frostId)door=this.pos(...frostDoor)
   if(b.id===countyGarage)door=this.pos(...garageAccess)
   if(b.id===civicBlock)door=this.pos(...countyPoint(97,6.35))
   if(b.id===capitol)door=this.pos(...capitolPoint(0,40.4))
   if(!door&&!b.landmark)continue
   const y=this.ground(x,z)
   const decks:Record<string,{x:number,z:number,rise?:number,factor?:number,offset?:number}>=districts.decks
   const deck=decks[b.landmark??'']
   if(fits[b.id])streetDecks.set(b.id,uptownDeck(b,y+(registered(b.id)??b).h))
   const landingSheet=streetDecks.get(b.id)
   const roofX=landingSheet?landingSheet.point[0]:b.id===austonian?austonianLanding[0]:b.id===frostId?frostLanding[0]:b.id===countyGarage?landing[0]:x+(deck?.x??0),roofZ=landingSheet?landingSheet.point[1]:b.id===austonian?austonianLanding[1]:b.id===frostId?frostLanding[1]:b.id===countyGarage?landing[1]:z+(deck?.z??0)
   const roofY=landingSheet?landingSheet.y:b.id===austonian?austonianDeckY:b.id===frostId?frostDeckY:b.id===countyGarage?westY:b.id===plant?plantDeck.top:y+(deck?.rise??(b.h*(deck?.factor??1)+(deck?.offset??0)))
   this.roofs.set(b.id,b)
   this.access.push({x,y,z,id:b.id,name:b.landmark??'Lobby',door:door??this.free(x,z),...front?{front}:{},roofX,roofY,roofZ,w:Math.min(spec.width,x1-x0),d:Math.min(b.landmark==='garage'?spec.garageDepth:spec.depth,z1-z0)})
  }
 }
}

