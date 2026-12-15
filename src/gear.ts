import { form } from './form'
import { supportFits, supportOffset } from './fit'
import { contactShade, movingShade } from './contactShade'
import { loads, palmX } from './carry'
import { Coated } from './coatings'
import { acoustic } from './strings'
import propShade from './data/propShade.json'
import { weather } from './patina'
import {livery,studio} from './propArt'
import { glove, finish } from './gloves'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Batch, hash } from './mesh'
import { weapons, type Player, type Sfx } from './sim'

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

function model(name:string){
 const cached=models.get(name)
 if(cached)return cached.clone()
 const obj=new T.Group()
 const hull=new Coated(),motion=new Coated(),accent=new Batch(),load=new Coated()
 const kind=weapons[name].kind
 const melee=kind==='melee'&&name!=='Chainsaw'
 const short=name==='Pistol'||name==='Nail gun'
 const metal=0xaeb5b9,wood=0xaa6439,grip=0x343336
 if(melee){
  const bat=name==='Baseball bat',golf=name==='Golf club'
  const axe=name==='Fire axe',sign=name==='Road sign',guitar=name==='Guitar'
  const stick=bat||golf||axe||sign
  const len=bat?.58:sign?.49:golf?.64:.47
  const color=axe||bat?wood:sign||golf?metal:slate
  if(guitar){
   acoustic(hull)
  }else if(stick){
   hull.cyl(color,0,(len-.16)/2,0,golf?.009:.017,len+.16,0,0,16)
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
  }else if(name==='Machete'){
   box(hull,slate,0,.278,0,.072,.37,.012)
   box(hull,metal,-.034,.285,0,.013,.354,.008)
   box(hull,dark,.013,.114,0,.124,.021,.034)
   box(hull,slate,-.01,.468,0,.065,.061,.012,0,0,-.44)
  }
 }else if(kind==='blast'||kind==='throw'){
  if(name==='Propane tank'){
   hull.cyl(ivory,0,.05,0,.123,.244,0,0,24)
   for(const y of [-.072,.172])hull.oval(ivory,0,y,0,.123,.057,.123)
   hull.cyl(0xbb4021,0,.075,0,.124,.061,0,0,24)
   hull.cyl(slate,0,-.136,0,.09,.052)
   hull.cyl(tan,0,.226,0,.023,.09)
   hull.cyl(orange,0,.265,0,.044,.015)
   for(const x of [-1,1])box(hull,ivory,.065*x,.231,0,.018,.1,.048)
   box(hull,ivory,0,.286,0,.145,.018,.044)
  }else if(name==='Cinder block'){
   for(const z of [-1,1])box(hull,0x9a9992,0,.02,z*.058,.281,.111,.029)
   for(const x of [-1,0,1])box(hull,0x878680,x*.125,.02,0,.028,.111,.121)
  }else if(name==='Molotov'){
   hull.cyl(0x3d5332,0,.066,0,.048,.176)
   hull.oval(0x344c31,0,.151,0,.047,.039,.047)
   hull.cyl(0x36592d,0,.204,0,.022,.093)
   hull.cyl(0x999373,0,.073,0,.049,.08)
   hull.cyl(0xb3b29e,0,.24,0,.024,.015)
   for(let i=0;i<4;i++)box(hull,ivory,.008*i,.265+i*.017,0,.022,.032,.016,0,.3*i,-.34)
   accent.oval(orange,.033,.34,0,.011,.031,.011)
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
export function pickup(name:string){
 const group=new T.Group(),prop=model(name)
 // Rest the prop on its broad side. Keep the original mesh dimensions,
 // then center the footprint on the simulation point at local floor height.
 const kind=weapons[name].kind
 if(kind==='melee'&&name!=='Chainsaw')prop.rotation.x=-phi
 else if(kind!=='throw'&&kind!=='blast'&&name!=='Crossbow')prop.rotation.z=phi
 const bounds=new T.Box3().setFromObject(prop,true)
 const center=bounds.getCenter(new T.Vector3())
 prop.position.set(-center.x,-bounds.min.y,-center.z)
 const size=bounds.getSize(new T.Vector3())
 group.userData.footprint=[size.x,size.z]
 group.add(prop)
 return group
}
export class Hands extends T.Group{
 private held=new T.Group()
 private primaryFit?: T.BufferGeometry
 private main=glove(1)
 private support=glove(-1)
 private shaded=new Map<string,T.MeshStandardMaterial>()
 private gloves=new Map([['standard',[this.main.geometry,this.support.geometry]]])
 private nameHeld=''
 private phase=0
 private time=0
 private last=0
 private yawLag=0
 private kick=0
 private lift=0
 private aim=0
 private swing=0
 private draw=0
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
  const melee=w.kind==='melee'&&name!=='Chainsaw',throwing=['throw','blast'].includes(w.kind)
  const short=name==='Pistol'||name==='Nail gun'
  this.visible=!p.vehicle&&p.hp>0
  if(!this.visible)return
  const pose=loads.get(name)
  const fit=supportFits.get(name)
  if(name!==this.nameHeld){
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
    let shade=this.shaded.get(key)
    if(!shade){
     shade=pose?contactShade(armor,pose,pose.paired?pair:[pair[0]]):movingShade(armor,this.main,fit==='palm'?undefined:this.support)
     this.shaded.set(key,shade)
    }
    for(const m of this.held.children)if(m instanceof T.Mesh&&m.material===armor)m.material=shade
   }
   this.add(this.held)
   this.nameHeld=name
   this.draw=1;this.swing=this.lift=this.kick=this.yawLag=this.aim=0
   this.last=p.yaw
  }
  const delta=Math.min(.06,dt)
  this.phase+=Math.abs(p.speed)*delta*2.06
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
    if(['spread','shot','scope'].includes(w.kind)){
     this.flash.visible=true
     this.flash.scale.set(1.24,.83,2.15)
     this.flash.rotation.z=this.phase+this.time*9
     this.light.intensity=.68
     const shell=this.shells[this.index++%this.shells.length]
     shell.visible=true
     shell.userData.born=this.time
    }
   }
  }
  const a=this.aim,s=.5-.5*Math.cos(this.draw*Math.PI)
  const walking=Math.min(1,Math.abs(p.speed)/5)*(1-a*.9)
  const rx=walking*Math.sin(this.phase)*.017+Math.sin(this.time*1.3)*.002
  const ry=walking*Math.cos(this.phase*2)*.011+Math.cos(this.time*1.9)*.003
  const progress=w.reload?1-p.reload/w.reload:0
  const reload=Math.sin(progress*Math.PI)
  const arc=1-this.swing
  const swipe=Math.sin(arc*Math.PI)**2
  const strike=Math.sin(Math.max(0,arc-.17)*Math.PI/.83)**2
  const aimHeight=name==='Chainsaw'?.162:w.kind==='bolt'?.104:.081
  const compact=name==='Pistol'
  const extended=name==='Rifle'||name==='Shotgun'||name==='Scoped rifle'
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
  this.main.position.set(0,0,0)
  this.main.rotation.set(melee?.41:0,0,0)
  if(name==='Guitar'){
   this.main.position.set(-.004,0,.019)
   this.main.rotation.x=-.08
  }
  this.support.visible=fit!=='palm'&&!melee&&(!throwing||!!pose?.paired)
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
   if(load)load.position.y=-lower*.24
  }
  const motion=this.held.getObjectByName('motion')
  if(motion)motion.position.z=this.kick*(short?.026:.016)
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

