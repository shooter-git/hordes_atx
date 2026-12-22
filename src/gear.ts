import { form } from './form'
import { supportFits, supportOffset } from './fit'
import { contactShade, movingShade } from './contactShade'
import { loads, palmX } from './carry'
import { Coated } from './coatings'
import { acoustic } from './strings'
import propShade from './data/propShade.json'
import { weather } from './patina'
import { armoury } from './arsenalShade'
import { arsenalReady, assemble, loadArsenal, type Level } from './arsenal'
import {livery,studio} from './propArt'
import { glove, finish } from './gloves'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Batch, hash } from './mesh'
import { thrown, weapons, type Player, type Sfx } from './sim'

const dark=0x191d22, slate=0x414953, edge=0x88909a, tan=0x95603e, orange=0xdf6727, ivory=0xdfdac3
const phi=Math.PI/2
const armor=new T.MeshStandardMaterial({vertexColors:true,metalness:.55,roughness:.51,emissive:0x070706})
armor.envMap=studio()
armor.envMapIntensity=.38
finish(armor,false)
weather(armor)
const glow=new T.MeshBasicMaterial({vertexColors:true})
const rounded=new RoundedBoxGeometry(1,1,1,1,.086)
const box=(b:Batch,c:number,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0)=>b.add(rounded,c,x,y,z,w,h,d,rx,ry,rz)
const models=new Map<string,T.Group>()
// Handguns share the short palm hold. Long guns extend toward the support hand.
const compacts=new Set(['Pistol','Revolver','Flare gun'])
const shorts=new Set([...compacts,'Nail gun'])
const longs=new Set(['Rifle','Shotgun','Scoped rifle','Lever-action','Double-barrel'])
// A revolver keeps its brass and a break-action is emptied when reopened.
const ejects=new Set(['Pistol','Rifle','Shotgun','Scoped rifle','Lever-action'])
// These guns move only an exposed hammer, which stays put under recoil.
const hammers=new Set(['Revolver','Flare gun','Lever-action','Double-barrel'])

// The modelled weapons (src/arsenal.ts) take over once their file is here.
const sculpted=new Map<string,T.Group>()
function modelled(name:string,level:Level){
 const key=name+'/'+level
 let g=sculpted.get(key)
 if(!g){
  g=assemble(name,level)
  if(!g)return
  sculpted.set(key,g)
 }
 return g.clone()
}
function model(name:string,level:Level='full'){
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
 }else if(!form(name,hull,motion,load)){
  // The two salvage items retain their hand-authored painted casings.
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
  // A model reserves UV.x for baked light loss and UV.y for the
  // finish offset. Clones share the buffer without sharing animation.
  if(material===armor){
   const key=name+'/'+label
   const bytes=(propShade as Record<string,string>)[key]
   const ao=bytes?atob(bytes):''
   const uv=mesh.geometry.attributes.uv
   const offset=(hash(name)*.61803398875)%1
   if(ao.length===uv.count){
    for(let j=0;j<uv.count;j++)uv.setXY(j,1-ao.charCodeAt(j)/255,offset)
   }
  }
  obj.add(mesh)
 }
 models.set(name,obj)
 return obj.clone()
}
// A street ammo cache: a stencilled crate with two steel ammo cans on the lid.
// Once emptied the cans are gone and the lid rests open until it restocks.
export function ammoCache(full:boolean){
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
 const g=new T.Group(),mesh=b.mesh(armor)
 mesh.castShadow=mesh.receiveShadow=false
 g.add(mesh)
 g.userData.footprint=[.62,.42]
 return g
}
const waiting:[T.Group,string][]=[]
/** Fetch the modelled weapons and give them to whatever is already lying about. */
export async function loadGear(){
 if(!await loadArsenal())return false
 for(const [group,name] of waiting.splice(0)){group.clear();lay(group,name)}
 return true
}
export function pickup(name:string){
 const group=new T.Group()
 lay(group,name)
 if(!arsenalReady())waiting.push([group,name])
 return group
}
function lay(group:T.Group,name:string){
 const prop=model(name,'low')
 // Rest the prop on its broad side. Keep the original mesh dimensions,
 // then center the footprint on the simulation point at local floor height.
 const w=weapons[name],kind=w.kind
 if(kind==='melee'&&name!=='Chainsaw')prop.rotation.x=-phi
 else if(!thrown(w)&&name!=='Crossbow')prop.rotation.z=phi
 const bounds=new T.Box3().setFromObject(prop,true)
 const center=bounds.getCenter(new T.Vector3())
 prop.position.set(-center.x,-bounds.min.y,-center.z)
 const size=bounds.getSize(new T.Vector3())
 group.userData.footprint=[size.x,size.z]
 group.add(prop)
}
export class Hands extends T.Group{
 private held=new T.Group()
 private primaryFit?: T.BufferGeometry
 private main=glove(1)
 private support=glove(-1)
 private shaded=new Map<string,T.MeshStandardMaterial>()
 private gloves=new Map([['standard',[this.main.geometry,this.support.geometry]]])
 private nameHeld=''
 private ready=false
 private phase=0
 private time=0
 private last=0
 private yawLag=0
 private kick=0
 private lift=0
 private aim=0
 private swing=0
 private draw=0
 private tube=0
 private flash=new T.Mesh(new T.IcosahedronGeometry(.035,0),new T.MeshBasicMaterial({color:0xffdc83,blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
 private light=new T.PointLight(0xffbd73,0,1.1)
 private shells:T.Mesh[]=[]
 private index=0
 constructor(){
  super()
  this.add(this.main,this.support,this.flash,this.light)
  this.flash.visible=false
  const spent=new Coated()
  spent.cyl(0xbb9554,0,0,0,.006,.027)
  spent.cyl(0xf1c973,0,-.013,0,.007,.003)
  spent.cyl(dark,0,.014,0,.005,.002)
  const mesh=spent.mesh(armor)
  mesh.castShadow=mesh.receiveShadow=mesh.visible=false
  for(let i=0;i<5;i++)this.shells.push(mesh.clone())
  this.add(...this.shells)
 }
 update(p:Player,dt:number,events:Sfx[]){
  const name=p.gear[p.slot].name,w=weapons[name]
  const melee=w.kind==='melee'&&name!=='Chainsaw',throwing=thrown(w)
  const short=shorts.has(name)
  this.visible=!p.vehicle&&p.hp>0
  if(!this.visible)return
  const pose=loads.get(name),saw=name==='Chainsaw'
  const fit=supportFits.get(name)??(saw?'palm':undefined)
  if(name!==this.nameHeld||this.ready!==arsenalReady()){
   const redraw=name!==this.nameHeld
   this.ready=arsenalReady()
   const key=fit??(pose?name:'standard')
   let pair=this.gloves.get(key)
   if(!pair&&fit){
    this.primaryFit??=glove(1,undefined,'palm').geometry
    pair=[this.primaryFit,fit==='palm'?this.gloves.get('standard')![1]:glove(-1,undefined,fit).geometry]
    this.gloves.set(key,pair)
   }
   if(!pair&&pose){
    pair=[glove(1,pose).geometry,pose.paired?glove(-1,pose).geometry:this.gloves.get('standard')![1]]
    this.gloves.set(name,pair)
   }
   pair??=this.gloves.get('standard')!
   this.main.geometry=pair[0]
   this.support.geometry=pair[1]
   this.remove(this.held)
   this.held=model(name)
   if(pose||fit){
    // The code-built and the modelled items each have a finish of their own.
    for(const [plain,tag] of [[armor,''],[armoury,'*']] as const){
     const parts=this.held.children.filter((m):m is T.Mesh=>m instanceof T.Mesh&&m.material===plain)
     if(!parts.length)continue
     let shade=this.shaded.get(key+tag)
     if(!shade){
      shade=pose?contactShade(plain,pose,pose.paired?pair:[pair[0]]):movingShade(plain,this.main,fit==='palm'?undefined:this.support)
      this.shaded.set(key+tag,shade)
     }
     for(const m of parts)m.material=shade
    }
   }
   this.add(this.held)
   this.nameHeld=name
   if(redraw)this.draw=1;this.swing=this.lift=this.kick=this.yawLag=this.aim=0
   this.last=p.yaw
  }
  const delta=Math.min(.06,dt)
  // In the air there is no stride: a jumper's speed is the wind's, not legs'.
  const rig=p.rig?.phase,flying=rig==='freefall'||rig==='deploy'||rig==='canopy'
  if(!flying)this.phase+=Math.abs(p.speed)*delta*2.06
  this.time+=delta
  const impulse=Math.min(1,delta*15)
  this.yawLag+=(T.MathUtils.clamp(this.last-p.yaw,-.05,.05)-this.yawLag)*impulse
  this.last=p.yaw
  this.aim+=((p.aim&&!melee&&!throwing&&!p.reload?1:0)-this.aim)*impulse
  this.draw=Math.max(0,this.draw-delta*4.4)
  this.swing=Math.max(0,this.swing-delta/(w.delay*.98))
  this.kick*=Math.exp(-delta*17)
  this.lift*=Math.exp(-delta*11)
  this.flash.visible=false
  this.light.intensity*=Math.exp(-delta*43)
  const fired=events.some(e=>e.type==='shot'&&e.id===p.id&&e.name===name)
  if(fired){
   if(melee||throwing)this.swing=1
   else{
    const strength=(.77+hash(name)%51/100)*(w.kind==='spread'||w.kind==='scope'?1.56:name==='Chainsaw'?.18:.91)
    this.kick=strength
    this.lift=Math.min(1.7,this.lift+strength*.82)
    if(['spread','shot','scope'].includes(w.kind)||name==='Flare gun'){
     this.flash.visible=true
     this.flash.scale.set(1.24,.83,2.15)
     this.flash.rotation.z=this.phase+this.time*9
     this.light.intensity=.68
     if(ejects.has(name)){
      const shell=this.shells[this.index++%this.shells.length]
      shell.visible=true
      shell.userData.born=this.time
     }
    }
   }
  }
  const a=this.aim,s=.5-.5*Math.cos(this.draw*Math.PI)
  const walking=flying?0:Math.min(1,Math.abs(p.speed)/5)*(1-a*.9)
  let rx=walking*Math.sin(this.phase)*.017+Math.sin(this.time*1.3)*.002
  let ry=walking*Math.cos(this.phase*2)*.011+Math.cos(this.time*1.9)*.003
  if(rig==='canopy'){
   // Hanging in the harness: a slow pendulum, leaning into the turns.
   rx+=Math.sin(this.time*.9)*.006
   ry+=Math.sin(this.time*.6)*.008+(p.rig!.bank??0)*.05
  }else if(flying){
   // Freefall: a light, quick buffet from the wind.
   rx+=Math.sin(this.time*17)*.0025+Math.sin(this.time*29)*.0015
   ry+=Math.cos(this.time*23)*.002
  }
  const progress=w.reload?1-p.reload/w.reload:0
  let reload=Math.sin(progress*Math.PI)
  if(w.feed){
   // Topping up a tube round by round holds the gun at the loading gate,
   // with a small push for each round rather than a full dip.
   this.tube+=((p.reload>0?.42:0)-this.tube)*Math.min(1,delta*9)
   reload=this.tube+(p.reload>0?.12*reload:0)
  }
  // A bow only dips while an arrow is nocked; a full tilt sweeps the limbs across the view.
  if(name==='Compound bow')reload*=.3
  const arc=1-this.swing
  const swipe=Math.sin(arc*Math.PI)**2
  const strike=Math.sin(Math.max(0,arc-.17)*Math.PI/.83)**2
  const aimHeight=name==='Chainsaw'?.162:name==='Compound bow'?.072:w.kind==='bolt'?.104:.081
  const compact=compacts.has(name)
  const extended=longs.has(name)
  this.position.set(
   (melee?.24:throwing?.207:compact?.115:short?.147:extended?.158:.181)*(1-a)+rx+reload*.041-this.yawLag*.36-strike*(melee?.5:.14),
   (melee?-.181:throwing?-.155:compact?-.107:extended?-.136:-.117)*(1-a)-a*aimHeight+ry-.24*s-reload*.035+swipe*.14-this.kick*.004,
   (compact?-.323:extended?-.365:short?-.377:melee||throwing?-.433:-.416)-a*.037+.034*this.kick-.055*swipe
  )
  this.rotation.set(
   (melee?-.83:throwing?-.22:compact?.156:extended?.138:short?.135:.094)*(1-a)+.122*this.lift-reload*.34-s*.64-swipe*.76,
   (melee?-.3:compact?.28:extended?.212:short?.26:.192)*(1-a)+this.yawLag*2-reload*.63+swipe*.47,
   (melee?-.34:throwing?-.1:compact?.065:extended?-.103:-.052)*(1-a)+rx*.86+reload*.67-.25*s+strike*1.2,'YXZ'
  )
  if(name==='Compound bow'){
   // Hold the riser out at arm's length, canted so both cams frame the view.
   this.position.x-=.03*(1-a)
   this.position.y-=.03*(1-a)
   this.position.z-=.16+a*.08
   this.rotation.y+=.2*(1-a)
   this.rotation.z+=.2*(1-a)
  }
  this.main.position.set(0,0,0)
  this.main.rotation.set(melee?.41:0,0,0)
  if(saw){
   // Turned in and tipped up, so the guide bar crosses the view clear of the
   // engine; still a little so when both hands bring it up to cut.
   const k=1-a*.45
   this.position.x+=.05*(1-a);this.position.y-=.06*(1-a)
   this.rotation.x+=.2*k;this.rotation.y+=.65*k;this.rotation.z+=.12*k
   // The left fist closes over the front handle, its arm coming up from below.
   this.support.position.set(.04,.137,-.217)
   this.support.rotation.set(1.46,0,-1.571)
  }
  if(name==='Guitar'){
   this.main.position.set(-.004,0,.019)
   this.main.rotation.x=-.08
  }
  this.support.visible=saw||fit!=='palm'&&!melee&&(!throwing||!!pose?.paired)
  if(pose){
   const width=palmX(pose)
   this.main.position.set(width,pose.y,pose.z)
   this.support.position.set(-width,pose.y,pose.z)
   this.support.rotation.set(0,0,0)
  }else if(fit){
   const lower=Math.sin(Math.PI*T.MathUtils.clamp((progress-.13)*1.5,0,1))
   const away=T.MathUtils.smoothstep(lower,.45,1)
   if(fit!=='palm'){
    this.support.position.set(...supportOffset(fit,lower,away))
    this.support.rotation.set(away*.22,0,0)
   }
   const load=this.held.getObjectByName('load')
   // A new arrow comes from the quiver; it is nocked once the draw is clear.
   if(load&&name==='Compound bow')load.visible=progress<=0||progress>=1||lower<=0
   else if(load)load.position.y=-lower*.24
  }
  const motion=this.held.getObjectByName('motion')
  if(motion)motion.position.z=hammers.has(name)?0:this.kick*(short?.026:.016)
  this.flash.position.set(0,.025,short?-.247:w.kind==='scope'?-.73:-.598)
  this.light.position.copy(this.flash.position)
  for(const shell of this.shells){
   if(!shell.visible)continue
   const t=this.time-shell.userData.born
   shell.visible=t<.42
   shell.position.set(.038+1.22*t,.057+1.44*t-5.3*t*t,-.115+t*.35)
   shell.rotation.set(t*19,t*24,1+t*31)
  }
 }
}

