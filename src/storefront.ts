import { southPlan } from './southPlan'
import { southShop } from './southHouses'
import { streetModel } from './streetModels'
import { isBrazosSixth } from './brazosSixthPlan'
import { isBrazosEighth } from './brazosEighthPlan'
import { isBrazosTenth } from './brazosTenthPlan'
import { isLavacaSixth } from './lavacaSixthPlan'
import { isLavacaEighth } from './lavacaEighthPlan'
import { isLavacaTenth } from './lavacaTenthPlan'
import { brazosSixthDisplays } from './brazosSixth'
import { brazosEighthDisplays } from './brazosEighth'
import { brazosTenthDisplays } from './brazosTenth'
import { lavacaSixthDisplays } from './lavacaSixth'
import { lavacaEighthDisplays } from './lavacaEighth'
import { lavacaTenthDisplays } from './lavacaTenth'
import {isFirstWest} from './firstWestPlan'
import {isSecondWest} from './secondWestPlan'
import {isThirdWest} from './thirdWestPlan'
import {isFourthWest} from './fourthWestPlan'
import {firstWestDisplays} from './firstWest'
import {secondWestDisplays} from './secondWest'
import {thirdWestDisplays} from './thirdWest'
import {fourthWestDisplays} from './fourthWest'
import {isBrazosPair} from './brazosPairPlan'
import {isBrazosNorth} from './brazosNorthPlan'
import {isLavacaEast} from './lavacaEastPlan'
import {isLavacaMid} from './lavacaMidPlan'
import {isFirstEast} from './firstEastPlan'
import {isSecondEast} from './secondEastPlan'
import {isThirdEast} from './thirdEastPlan'
import {isFourthEast} from './fourthEastPlan'
import {brazosPairDisplays} from './brazosPair'
import {brazosNorthDisplays} from './brazosNorth'
import {lavacaEastDisplays} from './lavacaEast'
import {lavacaMidDisplays} from './lavacaMid'
import {firstEastDisplays} from './firstEast'
import {secondEastDisplays} from './secondEast'
import {thirdEastDisplays} from './thirdEast'
import {fourthEastDisplays} from './fourthEast'
import {isFifthWest} from './fifthWestPlan'
import {fifthWestDisplays} from './fifthWest'
import {isEighth} from './eighthPlan'
import {eighthDisplays} from './eighth'
import {northPlan} from './northPlan'
import { ninthDisplays, ninthWest } from './ninthWest'
import { offices, bakery } from './tenthPlan'
import {sixth as sixthBlock} from './sixthPlan'
import {eastDisplays} from './sixth'
import {churchId} from './churchPlan'
import {plant} from './roofPlan'
import {catholicCenter} from './chapelPlan'
import {dobieGarage} from './mulvaPlan'
import { convention } from './works'
import {isHall} from './hallsPlan'
import { hasCorridor, corridorDetail } from './corridor'
import { inLane } from './clearance'
import { display } from './shopGlass'
export { shopPaint } from './shopGlass'
import { customFront } from './historicRow'
export { historicRow } from './historicRow'
import sixth from './data/sixth.json'
import {hash,random,type Batch,type V} from './mesh'
import type { Building, World } from './world'
import frontage from './data/frontage.json'

// Indices in each building ring and the distance to the modeled curb.
const edges:Record<string,number[][]>=frontage
const metal=0x343b3c, bronze=0x75614a, sill=0xb8ada0, pale=0xe9ddbf
const canvas=[0x75302d,0x476057,0x344964,0xc38a35,0x754b34,0x274942]
const panes=[0x425459,0x2e4449,0x303a3d,0x546568,0x313536]
type Frame=(along:number,height:number,out:number)=>V

// Ground-level cues from the historic district. Asset colors are artistic
// choices. No tenant signs, commercial marks or copies of protected murals.
const fronts:Record<string,number[]>=sixth
const brick=[0xb7a086,0xc7b286,0x754f43,0x423e3c,0x978468,0xc8b997]
function sixthBay(g:Batch,at:Frame,yaw:number,w:number,h:number,id:string,i:number,seed:number) {
  const block505=id==='655340'
  const block600=id==='464572'
  const surface=block505?[0x9b9771,0xd8c4a0,0xbd8272][i%3]
    :block600?[0xb89d71,0xcab387,0xaf976c][i%3]:brick[seed%brick.length]
  const arch=block505||block600||seed%3!==1
  const surround=block600?0x345245:seed%2?0x3c4242:0xe0c9a8
  const top=Math.min(h-.55,4.57)
  const n=Math.max(2,Math.round(w*.82))
  const step=(2*w-.44)/n,r=Math.min(1.34,step*.417)
  const panel=(a:number,b:number,c:number,d:number,z:number,col:number)=>{
    g.quad(at(a,c,z),at(b,c,z),at(b,d,z),at(a,d,z),col)
  }
  panel(-w-.076,w+.076,-.78,top,.062,surface)
  panel(-w,w,-.24,.386,.078,bronze)
  // Tall divided lights and a pressed-metal cornice above the shopfront.
  // Align to the common roof across the grade change between adjacent bays.
  const eave=h-.35
  if(eave>top+.13){
    const body=surface
    panel(-w-.076,w+.076,top,eave+.17,.068,body)
    const levels=Math.max(0,Math.round((eave-top-.72)/4.12))
    const pitch=(eave-top-.72)/Math.max(1,levels)
    for(let k=0;k<levels;k++){
      const low=top+.16+pitch*(k+.124),high=top+.16+pitch*(k+.863)
      for(let j=0;j<n;j++){
        const x=-w+.22+(j+.5)*step
        const half=Math.min(.817,.27*step)
        panel(x-half-.121,x+half+.121,low-.113,high+.124,.108,bronze)
        panel(x-half,x+half,low,high,.129,0x263036)
        panel(x-half,x+half,high-.38*(high-low),high,.144,0x525759)
        panel(x-.036,x+.036,low,high,.158,surround)
        const rail=high-.38*(high-low)
        panel(x-half,x+half,rail-.051,rail+.051,.159,surround)
        panel(x-half-.218,x+half+.218,low-.17,low,.178,pale)
        panel(x-half-.166,x+half+.166,high,high+.16,.179,sill)
        if(seed%2===1){
          panel(x-half-.199,x+half+.199,high+.16,high+.244,.187,pale)
          panel(x-.126,x+.126,high+.044,high+.3,.196,pale)
        }
      }
    }
    g.box(surround,...at(0,eave,.166),2*w+.153,.183,.521,yaw)
    panel(-w-.069,w+.069,eave-.51,eave-.436,.179,surround)
    for(let j=0;j<2*n+1;j++){
      const dx=(j/n-1)*(w-.135)
      panel(dx-.09,dx+.09,eave-.39,eave-.07,.199,pale)
    }
    panel(-w-.05,-w+.119,top,eave,.123,sill)
  }
  const spring=top-.54-(arch?r*.86:0)
  for(let j=0;j<n;j++){
    const x=-w+.22+(j+.5)*step
    const pane=j%2?0x243033:0x293238
    panel(x-r,x+r,.182,spring,.092,pane)
    for(const a of [-1,1])
      panel(x+a*r-.069,x+a*r+.069,.19,spring,.128,surround)
    if(arch){
      for(let k=0;k<10;k++){
        const curve=(t:number,depth:number,dr=0)=>at(x+(r+dr)*Math.cos(t*Math.PI/10),
          spring+(r+dr)*.86*Math.sin(t*Math.PI/10),depth)
        const a=x+r*Math.cos((k+1)*Math.PI/10),b=x+r*Math.cos(k*Math.PI/10)
        g.quad(at(a,spring,.092),at(b,spring,.092),curve(k,.092),curve(k+1,.092),pane)
        g.quad(curve(k,.128,-.068),curve(k,.128,.068),curve(k+1,.128,.068),curve(k+1,.128,-.068),surround)
      }
      panel(x-.097,x+.097,spring+r*.86-.147,spring+r*.86+.163,.149,pale)
    }
    panel(x-.038,x+.038,.19,spring,.117,metal)
    panel(x-r,x+r,spring-.083,spring+.018,.118,metal)
    panel(x-r+.064,x-.077,spring-.464,spring-.097,.108,0x69685e)
    if(j===1||j===0&&seed%3===0)
      panel(x-r+.221,x+r-.182,.684,1.61,.145,seed%2?0x423525:0x643c34)
  }
  g.box(surround,...at(0,top,.17),2*w+.142,.168,.385,yaw)
  g.box(0x655c4e,...at(0,top-.296,.141),2*w+.09,.076,.26,yaw)
  g.box(sill,...at(-w+.047,top*.5,.121),.249,top,.26,yaw)
  if(seed%3!==0){
    const x=w-.55
    g.box(metal,...at(x,top-.133,.738),.071,.064,1.409,yaw)
    g.box(surround,...at(x,top-.869,.944),.181,1.28,.964,yaw)
    g.box(canvas[seed%canvas.length],...at(x,top-.869,.944),.202,1.122,.803,yaw)
    for(const s of [-1,1])
      g.box(pale,...at(x,top-.869+s*.373,.944),.221,.043,.694,yaw)
  }
  if(seed%4===0){
    g.quad(at(-w,top-.246,.183),at(-w,top-.912,1.613),at(w,top-.912,1.613),at(w,top-.246,.183),canvas[(seed+2)%6])
    panel(-w,w,top-1.079,top-.912,1.612,canvas[(seed+2)%6])
  }
}

function streetSeat(extra:Batch,at:Frame,yaw:number,variant:number) {
  const timber=0x966241
  if(variant<.34){
    for(let j=0;j<3;j++)extra.box(timber,...at(0,.485,.53+.143*j),1.86,.054,.126,yaw)
    for(const s of [-.694,.694]){
      extra.box(metal,...at(s,.247,.665),.099,.452,.376,yaw)
      extra.box(metal,...at(s,.662,.472),.061,.506,.065,yaw,-.14)
    }
    for(let j=0;j<2;j++)extra.box(timber,...at(0,.748+j*.133,.506),1.872,.119,.048,yaw,-.14)
  }else if(variant<.66){
    extra.box(0x8e8a7e,...at(0,.34,.661),1.43,.577,.684,yaw)
    extra.box(0x483c30,...at(0,.631,.661),1.35,.035,.598,yaw)
    for(let i=-1;i<=1;i++){
      extra.oval(i===0?0x546336:0x6c753f,...at(.394*i,.854,.658),.46,.376,.39,0,yaw+i,0,true)
    }
  }else{
    extra.cyl(0x43514c,...at(0,.48,.705),.308,.851,0,0,10)
    extra.cyl(metal,...at(0,.922,.705),.35,.107,0,0,10)
    extra.cyl(0x15191a,...at(0,.987,.705),.24,.027,0,0,10)
  }
}

/** Ground-floor details share the existing cell batch and are decorative. */
export function shops(buildings:Building[],ground:(x:number,z:number)=>number,extra:Batch,world?:World):void {
  for(const building of buildings){
    const {id,h,p}=building
    if(id===ninthWest){ninthDisplays(building,extra,ground);continue}
    if(isFirstWest(id)){firstWestDisplays(building,extra,ground);continue}
    if(isSecondWest(id)){secondWestDisplays(building,extra,ground);continue}
    if(isThirdWest(id)){thirdWestDisplays(building,extra,ground);continue}
    if(isFourthWest(id)){fourthWestDisplays(building,extra,ground);continue}
    const model=streetModel(id)
    if(model){model.displays(building,extra,ground);continue}
    if(isBrazosSixth(id)){brazosSixthDisplays(building,extra,ground);continue}
    if(isBrazosEighth(id)){brazosEighthDisplays(building,extra,ground);continue}
    if(isBrazosTenth(id)){brazosTenthDisplays(building,extra,ground);continue}
    if(isLavacaSixth(id)){lavacaSixthDisplays(building,extra,ground);continue}
    if(isLavacaEighth(id)){lavacaEighthDisplays(building,extra,ground);continue}
    if(isLavacaTenth(id)){lavacaTenthDisplays(building,extra,ground);continue}
    if(isBrazosPair(id)){brazosPairDisplays(building,extra,ground);continue}
    if(isBrazosNorth(id)){brazosNorthDisplays(building,extra,ground);continue}
    if(isLavacaEast(id)){lavacaEastDisplays(building,extra,ground);continue}
    if(isLavacaMid(id)){lavacaMidDisplays(building,extra,ground);continue}
    if(isFirstEast(id)){firstEastDisplays(building,extra,ground);continue}
    if(isSecondEast(id)){secondEastDisplays(building,extra,ground);continue}
    if(isThirdEast(id)){thirdEastDisplays(building,extra,ground);continue}
    if(isFourthEast(id)){fourthEastDisplays(building,extra,ground);continue}
    if(isFifthWest(id)){fifthWestDisplays(building,extra,ground);continue}
    if(isEighth(id)){eighthDisplays(building,extra,ground);continue}
    if(northPlan(id)||id===offices||id===bakery||id==='505265')continue
    if(id===sixthBlock){eastDisplays(extra,ground);continue}
    if(id==='466764'||id==='505907'||id===plant||isHall(id)||id===convention||id===dobieGarage||id===catholicCenter||id===churchId)continue
    civicEdge(building,ground,extra)
    if(hasCorridor(id)){corridorDetail(building,extra,ground,world);continue}
    const south=world&&southPlan(world).get(id)
    if(south){southShop(building,south,ground,{shops:extra});continue}
    if(!edges[id]||customFront(id))continue
    // Positive winding runs in the opposite direction from the local facade basis.
    const reverse=p.reduce((s,[x,z],i)=>{
      const [a,b]=p[(i+1)%p.length]
      return s+x*b-z*a
    },0)>0
    let roof=0
    if(fronts[id]){
      const xs=p.map(([x])=>x),zs=p.map(([,z])=>z)
      roof=h+ground((Math.min(...xs)+Math.max(...xs))/2,(Math.min(...zs)+Math.max(...zs))/2)
    }
    const tower=h>38
    const seed=hash(id)
    const trim=tower?metal:seed%2?sill:bronze
    for(const [edge,setback] of edges[id]){
      const j=(edge+1)%p.length
      const [x,z]=p[reverse?j:edge],[X,Z]=p[reverse?edge:j]
      const length=Math.hypot(X-x,Z-z)
      const u=(X-x)/length,v=(Z-z)/length,yaw=-Math.atan2(v,u)
      const rng=random(hash(id+'-'+edge))
      const retail=!tower||rng()<.43
      const count=Math.min(6,Math.max(1,Math.round(length/(retail?7.8:10.2))))
      const span=length/count
      // The polynomial hash advances by one between adjacent bays. Give
      // each frontage its own starting room and a separate dimmer sequence.
      const first=hash(edge+'@'+id)%6
      const layouts=tower?[3,1,5,2,0,4]:[1,0,4,3,2,5]
      for(let i=0;i<count;i++){
        const mid=(i+.5)*span, mx=x+u*mid,mz=z+v*mid
        const y=ground(mx,mz),w=span*.5-.074
        const at:Frame=(a,b,d)=>[mx+u*a-v*d,y+b,mz+v*a+u*d]
        if(fronts[id]?.includes(edge)){
          sixthBay(extra,at,yaw,w,roof-y,id,i,hash(id+'-'+edge+'-'+i))
          if(Math.abs(mid-length*.5)>3&&setback>2.9&&rng()<.34)streetSeat(extra,at,yaw,rng())
          continue
        }
        const panel=(a:number,b:number,left:number,right:number,out:number,c:number,ao=1)=>{
          extra.quad(at(left,a,out),at(right,a,out),at(right,b,out),at(left,b,out),c,1,1,ao)
        }
        const high=Math.min(h-.47,tower?4.16:3.51)
        // The downtown Congress frontage follows the road's 18° alignment.
        // Reserve its commercial bays for entrances and display windows.
        const congress = mz>214 && mz<1300 && Math.abs(mx+.315*mz+36)<32 &&
          Math.abs(v)>.82 && h>6 && setback>2.34 && w>2.25
        const shutter=!congress&&!tower&&rng()<.148
        // Limit uninterrupted rows of service doors, especially on South First.
        const industrial=shutter&&(i===0||i%3===0)
        const tint=hash(id+'/'+edge+'/'+i)
        const use=layouts[(first+i)%6]
        const lighting=Math.imul(tint,0x9e3779b1)>>>0
        const color=canvas[Math.floor(rng()*canvas.length)]
        const glass=panes[Math.floor(rng()*panes.length)]
        panel(-.89,high,-w,w,.051,metal,.39)
        if(industrial){
          panel(.085,high-.48,-w+.215,w-.215,.084,0x68696a)
          for(let k=.361;k<high-.56;k+=.307)panel(k,k+.036,-w+.215,w-.215,.104,gunmetal)
          panel(1.32,2.16,-w+.46,w-.46,.122,glass)
          display(extra,6+tint%2,2*w-.92,tint)
          panel(.23,.48,-w+.215,w-.215,.11,0x40464a)
        }else{
          panel(.314,high-.511,-w+.212,w-.212,.095,glass,.58)
          display(extra,use,2*w-.424,lighting)
          panel(high-.813,high-.76,-w+.212,w-.212,.124,trim)
          if(tint%3!==0){
            const width=Math.min(2.17,w*.57)
            panel(high-.636,high-.565,-width,width,.131,pale)
            display(extra,8,2*width,tint)
          }
          panel(.315,.404,-w+.201,w-.201,.145,sill)
          panel(.063,high-.46,-.532,.532,.14,0x273334)
          panel(.244,high-.824,-.453,.453,.151,glass)
          display(extra,use,1,lighting)
          panel(1.18,1.81,.31,.359,.169,pale)
          const n=Math.min(9,Math.max(2,Math.round(span/1.7)))
          for(let k=1;k<n;k++){
            const a=(k/n-.5)*span
            panel(.311,high-.51,a-.042,a+.042,.173,trim)
          }
          if(world&&i===Math.floor(count/2)&&setback>3.5){
            // Flush paving follows local grade. Remain below the mapped
            // sidewalk surface and omit sites with an abrupt grade break.
            const half=Math.min(1.72,w-.24)
            const corner=(a:number,out:number):V=>{
              const [px,,pz]=at(a,0,out)
              return [px,ground(px,pz)+.027,pz]
            }
            const left=corner(-half,1.87),right=corner(half,1.87)
            const backL=corner(-half,.069),backR=corner(half,.069)
            const level=(a:V,b:V)=>Math.abs((a[1]+b[1])*.5-.027-
              ground((a[0]+b[0])*.5,(a[2]+b[2])*.5))<.014
            if(level(left,backR)&&level(left,right)&&level(right,backR)&&
              level(backR,backL)&&level(backL,left)&&
              ![left,right,backL,backR].some(([x,,z])=>inLane(world,x,z))){
              extra.quad(left,right,backR,backL,0xa19889)
              display(extra,9,half*2,tint)
            }
          }
          if(retail&&rng()<.64&&setback>1.8){
            const canopy=high-.347
            const drape=Math.min(1.46,setback-.43)
            extra.quad(at(-w,canopy,.151),at(-w,canopy-.43,drape),
              at(w,canopy-.43,drape),at(w,canopy,.151),color)
            panel(canopy-.635,canopy-.43,-w,w,drape,color)
            panel(canopy-.611,canopy-.564,-w,w,drape+.016,pale)
          }else if(tower){
            extra.box(trim,...at(0,high-.432,.668),span-.12,.118,1.318,yaw)
            for(const side of [-1,1])
              extra.box(0x909797,...at(side*(w-.23),high-.262,.712),.048,.045,1.204,yaw,.27)
          }
        }
        const nearDoor=Math.abs(mid-length*.5)<2.68
        if(congress){
          const stone=tower?0xbab7ab:0xd5b995
          const inset=tower?0x343f43:0x694432
          const mainBay=i===Math.floor(count/2)
          const side=w-.257
          for(const sign of [-1,1]){
            extra.box(stone,...at(sign*side,high*.49,.228),.431,high,.533,yaw)
            extra.box(inset,...at(sign*side,.304,.286),.566,.695,.641,yaw)
            extra.box(stone,...at(sign*side,high-.294,.296),.574,.243,.687,yaw)
            if(mainBay){
              extra.box(inset,...at(sign*side,2.17,.521),.211,.95,.199,yaw)
              extra.box(0xeedbbb,...at(sign*side,2.17,.653),.149,.684,.143,yaw)
              extra.box(inset,...at(sign*side,2.55,.623),.303,.112,.324,yaw)
            }
          }
          if(mainBay){
            extra.box(inset,...at(0,high-.172,1.104),2*w+.346,.213,2.314,yaw)
            extra.box(0xb89767,...at(0,high-.28,2.238),2*w+.38,.078,.191,yaw)
            for(let j=-3;j<=3;j++)
              extra.box(0xc4a77b,...at(j*w*.293,high-.34,1.41),.068,.088,1.56,yaw)
          }else{
            const edge=w*.52
            for(let j=0;j<3;j++){
              const a=edge-.229+j*.155
              panel(.8,1.414,a,a+.118,.198,[0xa67c5d,0x958056,0x5e6764][j])
            }
            panel(.739,.813,edge-.378,edge+.321,.207,pale)
          }
        }
        if(!nearDoor&&setback>2.75&&rng()<.231)streetSeat(extra,at,yaw,rng())
        if(retail&&rng()<.22){
          // A plain perpendicular blade to catch the sun along the street.
          const bx=w-.48
          extra.box(metal,...at(bx,high-.048,.573),.053,.073,1.087,yaw)
          extra.box(color,...at(bx,high-.489,.722),.127,.794,.668,yaw)
          extra.box(pale,...at(bx,high-.797,.722),.136,.056,.651,yaw)
        }
        panel(high-.487,high,-w,w,.145,tower?gunmetal:trim,.68)
        if(rng()<.56)panel(high-.142,high-.093,-w,w,.153,pale)
        // The pilaster backs into the opaque wall. Leave the concealed
        // back and underside open to offset the extra glazing geometry.
        const a=-w-.0795,b=-w+.1795
        panel(-.22,high,a,b,.2335,trim)
        extra.quad(at(a,-.22,0),at(a,-.22,.2335),at(a,high,.2335),at(a,high,0),trim,1,1,.84)
        extra.quad(at(b,-.22,.2335),at(b,-.22,0),at(b,high,0),at(b,high,.2335),trim,1,1,.84)
        extra.quad(at(a,high,.2335),at(b,high,.2335),at(b,high,0),at(a,high,0),trim)
        if(!tower&&h>6.1&&rng()<.413){
          extra.box(sill,...at(0,high+.228,.151),span-.08,.227,.316,yaw)
          for(const s of [-1,1])
            panel(high+.41,high+1.23,s*(w-.338)-.049,s*(w-.338)+.049,.113,bronze)
        }
      }
    }
  }
}
const gunmetal=0x495056

// Two long walls outside the regular retail coverage. The first City edge
// faces the street on both, and the DEM controls the exposed plinth height.
function civicEdge(b:Building,ground:(x:number,z:number)=>number,g:Batch){
 const deck=b.id==='573761'
 if(!deck&&b.id!=='677681')return
 const [[x,z],[X,Z]]=b.p
 const length=Math.hypot(X-x,Z-z)
 if(Math.abs(length-(deck?91.37:83.9))>.1)return
 const u=(X-x)/length,v=(Z-z)/length
 const xs=b.p.map(p=>p[0]),zs=b.p.map(p=>p[1])
 const base=ground((Math.min(...xs)+Math.max(...xs))/2,(Math.min(...zs)+Math.max(...zs))/2)
 const n=deck?10:16,pitch=length/n
 const point:Frame=(t,y,d)=>[x+u*t-v*d,y,z+v*t+u*d]
 const strip=(a:number,c:number,lo:number,hi:number,d:number,col:number)=>{
   g.quad(point(a,lo,d),point(c,lo,d),point(c,hi,d),point(a,hi,d),col)
 }
 for(let i=0;i<n;i++){
    const t=(i+.5)*pitch
    const grade=ground(x+u*t,z+v*t)
    if(deck){
      // Align exactly with the existing six slab edges and ten open bays.
      const half=(pitch-.87)*.5
      const floor=b.h/6
      for(let j=0;j<6;j++){
        const lo=Math.max(grade+.72,base+j*floor+.27)
        const hi=base+(j+1)*floor-.72
        if(hi-lo<.32)continue
        strip(t-half,t+half,lo,hi,.108,0x3a474c)
        display(g,6+(i+j)%2,2*half,hash(b.id+'-'+i+'-'+j))
        // Keep the existing guard courses in front of the new panels.
        strip(t-1.12,t+1.12,hi-.196,hi-.128,.119,0x9aa7a5)
        display(g,8,2.24,i)
      }
      continue
    }
    const left=t-pitch*.5,right=t+pitch*.5
    // The roadway runs 7–8m below this structure's center elevation.
    // Break up its exposed base with coursed stone and shaded reveals.
    strip(left,right,grade-.26,base,.022,0x695f52)
    for(let j=0;j<12;j++){
      const hi=base-.64*j
      const offset=j%2?.69:.36
      const shade=[0xcbb99e,0xd7c7b3,0xbba995,0xc8b49b]
      const cut=left+pitch*offset
      strip(left+.032,cut-.022,hi-.617,hi,.038,shade[(i+j)%4])
      strip(cut+.021,right-.032,hi-.617,hi,.038,shade[(3+i+j)%4])
    }
    const yaw=-Math.atan2(v,u)
    g.box(0x827063,...point(left,base-3.74,.049),.28,7.55,.218,yaw)
    g.box(0x9d8977,...point(t,base-.172,.082),pitch,.34,.277,yaw)
    if(i%2===0){
      g.box(0x383739,...point(t,grade+2.69,.121),.38,1.14,.159,yaw)
      strip(t-.102,t+.102,grade+2.27,grade+3.11,.207,0xf8d6a2)
      display(g,8,.204,i)
    }
 }
}
