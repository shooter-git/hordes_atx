import { Coated } from './coatings'
import { acoustic } from './strings'
import { weather } from './patina'
import { assemble, loadArsenal, type Level } from './arsenal'
import { fill, modelled, refill } from './filling'
import {livery,studio} from './propArt'
import { finish } from './gloves'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { bazooka, launcher } from './launchers'
import { Batch, hash } from './mesh'
import { thrown, weapons } from './sim'

const dark=0x191d22, slate=0x414953, edge=0x88909a, tan=0x95603e, orange=0xdf6727, ivory=0xdfdac3
const phi=Math.PI/2
export const armor=new T.MeshStandardMaterial({vertexColors:true,metalness:.55,roughness:.51,emissive:0x070706})
armor.envMap=studio()
armor.envMapIntensity=.38
finish(armor,false)
weather(armor)
const glow=new T.MeshBasicMaterial({vertexColors:true})
const rounded=new RoundedBoxGeometry(1,1,1,1,.086)
const box=(b:Batch,c:number,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0)=>b.add(rounded,c,x,y,z,w,h,d,rx,ry,rz)
const models=new Map<string,T.Group>()
// Handguns share the short palm hold. Long guns extend toward the support hand.
const shorts=new Set(['Pistol','Revolver','Flare gun','Nail gun'])

// The modelled weapons (src/arsenal.ts) take over once their file is here.
export function model(name:string,level:Level='full'){
 const better=modelled(name,level)
 if(better)return better
 const cached=models.get(name)
 if(cached)return cached.clone()
 const obj=new T.Group()
 const hull=new Coated(),motion=new Coated(),accent=new Batch(),load=new Coated()
 const kind=weapons[name].kind
 const melee=kind==='melee'&&name!=='Chainsaw'
 const short=shorts.has(name)
 const metal=0xaeb5b9,wood=0xaa6439,grip=0x343336
 const steel=0x5c6166
 // The fitted gloves are sculpted around this grip, so every handgun and long
 // gun shares its volume and only its finish changes.
 const handle=(c:number,rib:number)=>{
  box(hull,rib,0,-.06,0,.049,.135,.071,-.18)
  box(hull,c,0,-.06,.009,.055,.091,.062,-.18)
  for(let i=0;i<8;i++)box(hull,rib,0,-.027-i*.011,.01,.056,.004,.065,-.18)
 }
 if(melee){
  const bat=name==='Baseball bat',golf=name==='Golf club'
  const axe=name==='Fire axe',sign=name==='Road sign',guitar=name==='Guitar'
  const sledge=name==='Sledgehammer',shovel=name==='Shovel'
  const stick=bat||golf||axe||sign||sledge||shovel
  const len=bat?.58:sign?.49:golf?.64:sledge?.6:shovel?.5:.47
  // Fiberglass sledge handles are safety yellow; shovels keep an ash shaft.
  const color=axe||bat?wood:shovel?0xb98a55:sledge?0xd9a62b:sign||golf?metal:slate
  if(guitar){
   acoustic(hull)
  }else if(stick){
   hull.cyl(color,0,(len-.16)/2,0,golf?.009:sledge?.019:.017,len+.16,0,0,16)
  }
  if(!guitar){
   hull.cyl(grip,0,-.02,0,.021,.25)
   for(let i=0;i<15;i++)hull.cyl(i%4?dark:slate,0,-.139+i*.016,0,.022,.011,0,.05)
   hull.cyl(orange,0,.104,0,.022,.008)
   hull.cyl(edge,0,-.15,0,.024,.022)
  }
  if(bat){
   hull.add(new T.CylinderGeometry(.038,.017,.24,16),wood,0,len-.29,0)
   hull.cyl(wood,0,len-.085,0,.038,.18,0,0,16)
   hull.oval(0xd18b4e,0,len,0,.038,.016,.038)
   for(let i=0;i<3;i++)hull.cyl(i===2?dark:ivory,0,len-.18+i*.021,0,.039,.009)
  }else if(sign){
   hull.cyl(metal,0,len,.026,.185,.018,phi,0,8)
   hull.cyl(0xb62c24,0,len,.04,.171,.016,phi,0,8)
   box(hull,ivory,0,len,.053,.22,.048,.011)
  }else if(axe){
   box(hull,0xa72d22,0,len,0,.236,.112,.055,0,.3,.08)
   box(hull,edge,-.119,len,.038,.05,.15,.049,0,.3,.08)
   box(hull,slate,.103,len,-.034,.046,.075,.066,0,.3)
  }else if(golf){
   box(hull,metal,-.052,len,.01,.154,.052,.04,.23,.24,-.21)
   for(let i=0;i<4;i++)hull.box(slate,-.052,len-.012+.007*i,.037,.1,.002,.002,.24,.23,-.21)
  }else if(name==='Crowbar'){
   hull.cyl(0x9e382c,0,.253,0,.016,.34)
   for(let i=0;i<8;i++){
    const a=i*.35
    hull.cyl(i<5?0x9e382c:edge,.042*Math.cos(a)-.042,.425+.042*Math.sin(a),0,.016,.021,0,a)
   }
  }else if(sledge){
   // Eight-pound double-faced head, wedge collar and an overmoulded neck.
   box(hull,steel,0,len,0,.168,.066,.066)
   for(const x of [-1,1]){
    hull.cyl(0x9aa0a4,x*.088,len,0,.031,.012,0,phi,16)
    hull.cyl(steel,x*.079,len,0,.035,.008,0,phi,16)
   }
   box(hull,dark,0,len-.055,0,.05,.05,.044)
   hull.cyl(dark,0,len-.1,0,.024,.04,0,0,16)
   box(hull,0xb73224,0,len,.034,.07,.024,.004)
  }else if(shovel){
   // Round-point digging shovel: tubular socket, rolled step and a dished blade.
   const blade=0x3f5a3c,y=len+.12
   hull.cyl(metal,0,len-.02,0,.021,.1,0,0,16)
   box(hull,metal,0,len+.03,.004,.05,.08,.012)
   box(hull,blade,0,y,.006,.21,.17,.007)
   for(const x of [-1,1])box(hull,blade,x*.098,y,-.004,.03,.17,.007,0,x*.5)
   box(hull,blade,0,y+.093,.006,.15,.15,.007,0,0,Math.PI/4)
   box(hull,0x9ea4a7,0,y+.168,.006,.05,.05,.0075,0,0,Math.PI/4)
   box(hull,blade,0,len+.035,.003,.22,.016,.026)
  }else if(name==='Machete'){
   box(hull,slate,0,.278,0,.072,.37,.012)
   box(hull,metal,-.034,.285,0,.013,.354,.008)
   box(hull,dark,.013,.114,0,.124,.021,.034)
   box(hull,slate,-.01,.468,0,.065,.061,.012,0,0,-.44)
  }
 }else if(thrown(weapons[name])){
  if(name==='Propane tank'){
   hull.cyl(ivory,0,.05,0,.123,.244,0,0,24)
   for(const y of [-.072,.172])hull.oval(ivory,0,y,0,.123,.057,.123)
   hull.cyl(0xbb4021,0,.075,0,.124,.061,0,0,24)
   hull.cyl(slate,0,-.136,0,.09,.052)
   hull.cyl(tan,0,.226,0,.023,.09)
   hull.cyl(orange,0,.265,0,.044,.015)
   for(const x of [-1,1])box(hull,ivory,.065*x,.231,0,.018,.1,.048)
   box(hull,ivory,0,.286,0,.145,.018,.044)
  }else if(name==='Pipe bomb'){
   // Galvanised nipple between two threaded caps, taped, with a cannon fuse.
   hull.cyl(0x8e9494,0,.06,0,.0236,.17,0,0,20)
   for(const y of [-.017,.137]){
    hull.cyl(0x878d8f,0,y,0,.032,.03,0,0,8)
    hull.cyl(0x6f7578,0,y+(y<.1?-.016:.016),0,.027,.004,0,0,8)
   }
   for(let i=0;i<5;i++)hull.cyl(0x7b8082,0,.004+i*.003,0,.024,.0015,0,0,20)
   hull.cyl(0x8d8d86,0,.06,0,.0243,.075,0,0,20)
   hull.cyl(0x2e4a2b,0,.168,0,.0032,.035)
   hull.cyl(0x2e4a2b,.008,.193,0,.0032,.022,0,-.6)
   accent.oval(orange,.016,.206,0,.005,.008,.005)
  }else if(name==='Cinder block'){
   for(const z of [-1,1])box(hull,0x9a9992,0,.02,z*.058,.281,.111,.029)
   for(const x of [-1,0,1])box(hull,0x878680,x*.125,.02,0,.028,.111,.121)
  }else if(name==='Molotov'){
   hull.cyl(0x3d5332,0,.04,0,.0366,.142)
   hull.oval(0x344c31,0,.111,0,.036,.034,.036)
   hull.cyl(0x36592d,0,.18,0,.0154,.093)
   hull.cyl(0x999373,0,.038,0,.0372,.068)
   hull.cyl(0xb3b29e,0,.222,0,.0166,.015)
   for(let i=0;i<4;i++)box(hull,ivory,.008*i,.247+i*.017,0,.02,.032,.015,0,.3*i,-.34)
   accent.oval(orange,.033,.322,0,.011,.031,.011)
  }else{
   for(let i=0;i<5;i++){
    const a=i*1.257
    hull.cyl(i%2?0xd04835:0x375c81,.026*Math.sin(a),.07,.026*Math.cos(a),.018,.244)
    hull.cyl(orange,.026*Math.sin(a),.182,.026*Math.cos(a),.019,.021)
   }
   hull.cyl(dark,0,.097,0,.046,.048)
  }
 }else if(name==='Chainsaw'){
  box(hull,orange,0,.015,-.162,.166,.137,.238)
  box(hull,dark,0,.05,-.15,.12,.104,.164)
  box(hull,metal,.048,.007,-.44,.02,.101,.393)
  for(let i=0;i<20;i++)for(const sign of [-1,1])motion.box(slate,.048,.007+sign*.052,-.258-i*.02,.025,.012,.015)
  for(let i=0;i<9;i++)hull.box(grip,-.085,.049-i*.01,-.152,.008,.005,.106)
  for(const x of [-1,1])hull.cyl(dark,x*.09,.054,-.207,.014,.163)
  hull.cyl(grip,0,.128,-.207,.015,.202,0,phi)
  box(hull,grip,0,-.022,-.03,.04,.05,.145)
 }else if(name==='Compound bow'){
  // Machined riser held at the grip, parallel limbs, twin cams and a nocked broadhead.
  const riser=0x34372f,limb=0x23251f
  const bar=(b:Batch,c:number,[y0,z0]:number[],[y1,z1]:number[],w:number,d:number,x=0)=>
   box(b,c,x,(y0+y1)/2,(z0+z1)/2,w,Math.hypot(y1-y0,z1-z0),d,Math.atan2(z1-z0,y1-y0))
  handle(0x1c1d1a,riser)
  const spine=[[-.34,.0],[-.24,-.04],[-.14,-.01],[.0,.0],[.08,-.035],[.2,-.055],[.34,.0]]
  for(let i=1;i<spine.length;i++)if(i!==3)bar(hull,riser,spine[i-1],spine[i],.028,.034)
  box(hull,riser,0,.02,-.006,.034,.03,.06)
  for(const y of [-1,1]){
   box(hull,riser,0,y*.345,.004,.04,.03,.05)
   for(const x of [-1,1])bar(hull,limb,[y*.34,.0],[y*.405,.15],.009,.018,x*.012)
   hull.cyl(0x8b8e88,0,y*.41,.155,.038,.012,0,phi,20)
   hull.cyl(dark,0,y*.41,.155,.014,.026,0,phi,10)
  }
  box(hull,0xe7e1cf,0,0,.193,.003,.82,.003)
  for(const x of [-1,1])bar(hull,0x6b6f66,[-.4,.14+.004*x],[.4,.17-.004*x],.002,.002)
  hull.cyl(dark,.022,-.05,.06,.004,.16,phi)
  box(hull,dark,0,.03,.193,.012,.01,.004)
  box(hull,0x2f6f9a,-.02,.1,-.05,.008,.012,.07)
  hull.cyl(dark,-.026,.1,-.09,.02,.006,phi,0,16)
  for(let i=0;i<3;i++)accent.oval([0x9cff6a,0xffd35c,0xff6a5c][i],-.026,.108-i*.008,-.09,.0016,.0016,.001)
  box(hull,metal,.004,.026,-.03,.004,.012,.004)
  load.cyl(0x2b2d2a,0,.03,-.16,.004,.68,phi,0,8)
  for(let i=0;i<3;i++){
   const a=i*2.09
   load.box(i?0xe7e1cf:0xe2572a,.007*Math.cos(a),.03+.007*Math.sin(a),.14,.0015,.012,.05,0,0,a)
  }
  load.cyl(0xe2572a,0,.03,.188,.0045,.012,phi,0,8)
  load.box(metal,0,.03,-.515,.024,.002,.03)
  load.box(metal,0,.03,-.515,.002,.024,.03)
  load.cyl(metal,0,.03,-.535,.006,.012,phi,0,8)
 }else if(launcher(name)){
  // A plain tube on a grip, for the moment before the models arrive.
  const [front,back,wide]=name===bazooka?[-.738,.69,.034]:[-.476,.431,.041]
  handle(grip,dark)
  hull.cyl(0x4f5a3a,0,.075,(front+back)/2,wide,back-front,phi,0,20)
  for(const z of [front+.015,back-.015])hull.cyl(dark,0,.075,z,wide+.008,.03,phi,0,20)
  box(hull,dark,0,.015,-.045,.034,.05,.16)
  box(hull,grip,0,.013,-.3,.05,.05,.15)
 }else if(name==='Thermal imager'){
  const shell=0xd0b41c
  handle(0x202224,0x2b2d2f)
  box(hull,shell,0,.046,-.024,.116,.096,.13)
  box(hull,dark,0,.046,-.1,.121,.1,.052)
  box(hull,slate,0,.046,-.125,.062,.062,.012)
  box(hull,dark,0,.049,.052,.112,.088,.04)
  accent.box(0x46555d,0,.05,.0725,.088,.066,.002)
 }else{
  // A plain gun of the right size, for the moment before the models arrive.
  const bow=name==='Crossbow',nail=name==='Nail gun'
  const main=nail?0xe5aa35:0x4d6260
  const len=short?.211:.48
  const w=short?.049:.068
  box(hull,dark,0,-.06,0,.049,.135,.071,-.18)
  box(hull,grip,0,-.06,.009,.055,.091,.062,-.18)
  for(let i=0;i<8;i++)box(hull,dark,0,-.027-i*.011,.01,.056,.004,.065,-.18)
  box(hull,dark,0,-.009,-.063,w,.049,.205)
  box(motion,main,0,.028,-.07,w+.004,.057,.223)
  box(motion,slate,0,.054,-.067,w-.007,.009,.212)
  box(motion,dark,0,.029,.04,w-.01,.04,.012)
  box(motion,edge,0,.013,.047,w-.017,.003,.002)
  for(let i=0;i<5;i++)box(motion,slate,0,.023+i*.005,.0465,w*.55,.0017,.002)
  motion.box(orange,0,.044,.046,.008,.002,.002)
  for(let i=0;i<9;i++)motion.box(dark,0,.032,.018-i*.006,w+.01,.029,.0028,0,-.28)
  for(const sign of [-1,1]){
   box(motion,dark,sign*.018,.063,.02,.015,.013,.028)
   accent.oval(0xb6fff6,sign*.018,.064,.034,.0024,.0024,.001)
   motion.cyl(edge,sign*w*.51,.019,-.086,.006,.004,0,phi)
   box(motion,edge,sign*.46*w,.053,-.077,.002,.002,.142)
  }
  hull.cyl(slate,0,.025,-len*.5,.019,len-.04,phi)
  hull.cyl(dark,0,.025,-len+.005,.022,.026,phi)
  box(hull,dark,0,.063,short?-.166:-len+.048,.011,.027,.016)
  accent.oval(0xff8f46,0,.069,short?-.155:-len+.039,.003,.004,.002)
  if(!short){
   box(hull,main,0,.006,-.245,w,.078,.246)
   box(hull,dark,0,.054,-.197,.04,.018,.27)
   for(let i=0;i<19;i++)hull.box(slate,0,.063,-.081-i*.013,.047,.009,.007)
   for(let i=0;i<12;i++)box(hull,dark,0,.013,-.203-i*.013,.069,.027,.008)
   box(load,dark,0,-.088,-.131,.047,.154,.075,.18)
   for(let i=0;i<4;i++)box(load,slate,0,-.091,-.119-i*.014,.049,.117,.005,.18)
   if(bow){
    for(const sign of [-1,1]){
     box(hull,main,sign*.185,.027,-.391,.398,.025,.044,0,-sign*.38)
     hull.cyl(slate,sign*.363,.027,-.319,.047,.022)
     hull.box(ivory,sign*.182,.033,-.228,.42,.003,.003,-sign*.48)
    }
   }
  }else{
   box(load,dark,0,-.13,.012,.058,.028,.077)
   if(nail){
    box(hull,main,0,.027,-.084,.095,.109,.157)
    box(load,slate,0,-.068,-.133,.058,.133,.065)
   }
  }
  livery(name,hull,motion,accent,short)
 }
 for(const [label,b,material] of [['shell',hull,armor],['motion',motion,armor],['load',load,armor],['accent',accent,glow]] as const){
  if(!b.idx.length)continue
  const mesh=b.mesh(material);mesh.name=label;mesh.castShadow=false;mesh.receiveShadow=false
  // UV.x is light lost in corners, UV.y where the finish's pattern starts.
  // Clones share the buffer without sharing animation.
  if(material===armor){
   const uv=mesh.geometry.attributes.uv
   const offset=(hash(name)*.61803398875)%1
   for(let j=0;j<uv.count;j++)uv.setXY(j,0,offset)
  }
  obj.add(mesh)
 }
 models.set(name,obj)
 return obj.clone()
}
// A street ammo cache: a stencilled crate with two steel ammo cans on the lid.
// Once emptied the cans are gone and the lid rests open until it restocks.
export function ammoCache(full:boolean){
 const group=new T.Group()
 group.userData.footprint=[.62,.42]
 fill(group,()=>{
  const crate=assemble('Ammo cache','full')
  if(!crate)return group.add(cacheStandIn(full))
  // The lid lies shut under the cans, or thrown back once they are gone.
  for(const part of [...crate.children])if(part.name.startsWith(full?'open':'load'))crate.remove(part)
  group.add(crate)
 })
 return group
}
function cacheStandIn(full:boolean){
 const b=new Coated(),drab=0x4c5534,batten=0x3a4128,can=0x56603b
 box(b,drab,0,.17,0,.62,.32,.42)
 for(const x of [-1,1])for(const z of [-1,1])box(b,batten,x*.29,.17,z*.19,.05,.34,.05)
 for(const y of [.03,.31])for(const z of [-1,1])box(b,batten,0,y,z*.2,.6,.045,.03)
 box(b,0xd0b247,0,.2,.212,.3,.05,.004)
 box(b,0x1d1f17,0,.2,.214,.22,.012,.004)
 for(const x of [-1,1])b.cyl(0x8b7a55,x*.315,.24,0,.012,.12,phi,0,8)
 if(full){
  box(b,batten,0,.345,0,.62,.03,.42)
  for(const x of [-1,1]){
   box(b,can,x*.155,.455,0,.15,.19,.3)
   box(b,0x474f31,x*.155,.555,0,.155,.02,.305)
   box(b,0x2b2f22,x*.155,.575,0,.02,.012,.14)
   box(b,0xb9a65a,x*.155+.077,.47,0,.002,.03,.09)
   box(b,0x6a6f63,x*.155,.53,.15,.06,.04,.012)
  }
 }else{
  box(b,0x16170f,0,.33,0,.54,.012,.34)
  box(b,batten,0,.48,-.33,.62,.03,.42,1.15)
 }
 const mesh=b.mesh(armor)
 mesh.castShadow=mesh.receiveShadow=false
 return mesh
}
/** Fetch the modelled weapons and give them to whatever is already lying about. */
export async function loadGear(){
 if(!await loadArsenal())return false
 refill()
 return true
}
export function pickup(name:string){
 const group=new T.Group()
 fill(group,()=>lay(group,name))
 return group
}
function lay(group:T.Group,name:string){
 const prop=model(name,'low')
 // Rest the prop on its broad side. Keep the original mesh dimensions,
 // then center the footprint on the simulation point at local floor height.
 const w=weapons[name],kind=w.kind
 if(kind==='melee'&&name!=='Chainsaw')prop.rotation.x=-phi
 // A shoulder tube has its sights on the left, and would stand on them as on legs.
 else if(!thrown(w)&&name!=='Crossbow')prop.rotation.z=launcher(name)?-phi:phi
 const bounds=new T.Box3().setFromObject(prop,true)
 const center=bounds.getCenter(new T.Vector3())
 prop.position.set(-center.x,-bounds.min.y,-center.z)
 const size=bounds.getSize(new T.Vector3())
 group.userData.footprint=[size.x,size.z]
 group.add(prop)
}
export { Hands } from './hands'
