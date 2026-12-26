import { wingModel, wingEye } from './wingModel'
import { balloonCockpit, balloonModel } from './balloonModel'
import { balloonName } from './balloon'
import { roadGlass } from './vehicleGlass'
import * as T from 'three'
import { modelled, modelledCabin } from './fleetModel'
import { Batch, lit, type V } from './mesh'
import { cockpitFrame, grackleModel, pilotEye } from './grackle'

const black = 0x17191b, rubber = 0x282825, silver = 0xb8bdbc, gunmetal = 0x41484e
const ivory = 0xe8e2d3, yellow = 0xedb332, red = 0xad231b, glass = 0x23393f
const pi = Math.PI, half = pi / 2
const shell = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, metalness: .34, roughness: .37 })
roadGlass(shell)
const rod = new T.CylinderGeometry(1,1,1,8)
const up = new T.Vector3(0,1,0)
const rim = new T.TorusGeometry(1,.08,6,24)
const tire = new T.TorusGeometry(1,.12,8,24)
const steering = new T.TorusGeometry(1,.105,8,32)

function bar(g: Batch,c:number,a:V,b:V,r=.02) {
  const dir = new T.Vector3(...b).sub(new T.Vector3(...a))
  const len = dir.length()
  const mid = dir.clone().multiplyScalar(.5).add(new T.Vector3(...a))
  const q = new T.Quaternion().setFromUnitVectors(up,dir.normalize())
  const {x,y,z} = new T.Euler().setFromQuaternion(q,'YXZ')
  g.add(rod,c,mid.x,mid.y,mid.z,r,len,r,x,y,z)
}

// Rounded belt sections avoid a hard box silhouette around the hood and trunk.
type Section = [y:number,halfWidth:number,front:number,rear:number,bevel:number]
function body(g:Batch,c:number,sections:Section[],lid=c) {
  let last:V[] = []
  for(const [y,w,f,b,k] of sections) {
    const ring:V[] = [[-w+k,y,f],[w-k,y,f],[w,y,f+k],[w,y,b-k],
                      [w-k,y,b],[-w+k,y,b],[-w,y,b-k],[-w,y,f+k]]
    if(last.length) for(let i=0;i<8;i++) {
      const j=(i+1)%8
      g.quad(last[i],ring[i],ring[j],last[j],c)
    }
    last=ring
  }
  g.cap(last.map(([x,,z])=>[x,z]),last[0][1],lid)
}

// Keep parked models in one opaque batch. Index ranges let a moving model
// share its frame vertices with the parked one and rotate just the wheels.
type WheelRange = { first:number, end:number, hub:T.Vector3 }
const wheelRanges = new Map<string,WheelRange[]>()
const rollingModels = new Map<string,T.Group>()
class RoadBody extends Batch {
  wheels:WheelRange[]=[]
  pane=-31
  paintColor=0
  override vertex(x:number,y:number,z:number,c:number,u=0,v=0,k=1) {
    super.vertex(x,y,z,c,c===glass?this.pane:this.paintColor&&(c===this.paintColor||c===0xe8e7df)?-28:u,v,k)
  }
  markWheel(first:number,x:number,r:number,z:number) {
    this.wheels.push({first,end:this.idx.length,hub:new T.Vector3(x,r,z)})
  }
}

export function rollingFrame(model:T.Group) {
  const cached = rollingModels.get(model.name)
  if(cached) return cached.clone()
  const parts = wheelRanges.get(model.name)
  if(!parts) return
  const source=(model.children[0] as T.Mesh).geometry
  const index=source.index!.array
  const group=new T.Group()
  const frame=new T.BufferGeometry(), body:number[]=[]
  for (const key in source.attributes) frame.setAttribute(key,source.attributes[key])
  const piece=(geometry:T.BufferGeometry,name:string)=>{
    const mesh=new T.Mesh(geometry,shell)
    mesh.name=name
    mesh.castShadow=mesh.receiveShadow=true
    group.add(mesh)
    return mesh
  }
  piece(frame,'frame')
  let cursor=0
  for(const {first,end,hub} of parts){
    while(cursor<first)body.push(index[cursor++])
    const corners=index.slice(first,end)
    // Every primitive in Batch appends its own contiguous vertex block.
    const lo=Math.min(...corners),hi=Math.max(...corners)+1
    const wheel=new T.BufferGeometry()
    for(const key in source.attributes){
      const attr=source.attributes[key], size=attr.itemSize
      wheel.setAttribute(key,new T.BufferAttribute(attr.array.slice(lo*size,hi*size),size))
    }
    for(let i=0;i<corners.length;i++)corners[i]-=lo
    wheel.setIndex(new T.BufferAttribute(corners,1))
    wheel.translate(-hub.x,-hub.y,-hub.z)
    piece(wheel,'wheel').position.copy(hub)
    cursor=end
  }
  while(cursor<index.length)body.push(index[cursor++])
  frame.setIndex(body)
  rollingModels.set(model.name,group)
  return group.clone()
}

function axle(g:RoadBody,w:number,z:number,r:number,width:number) {
  g.cyl(black,0,r,z,r*.33,2*w,0,half)
  for(const s of [-1,1]) {
    const x=(w-width*.37)*s, first=g.idx.length
    g.cyl(black,x,r,z,r,width,0,half,24)
    const x0=x+width*.5*s
    g.cyl(rubber,x0,r,z,r*.91,.024,0,half,24)
    g.cyl(silver,x0+.008*s,r,z,r*.67,.026,0,half,24)
    g.cyl(gunmetal,x0+.022*s,r,z,r*.56,.02,0,half,20)
    for(let k=0;k<7;k++) {
      const a=2*pi*k/7
      g.box(silver,x0+.033*s,r+r*.34*Math.cos(a),z+r*.34*Math.sin(a),.015,r*.53,r*.12,0,a)
    }
    g.cyl(silver,x0+.038*s,r,z,r*.22,.022,0,half)
    g.cyl(black,x0+.055*s,r,z,r*.13,.018,0,half)
    g.markWheel(first,x,r,z)
  }
}

// The same hub centres and contact radii drive the parked and rolling batches.
// A turned profile replaces stacked cylinders. Share angular vertices within
// each band for smooth sidewalls but keep the machined lip edges hard.
function roadWheel(g:RoadBody,s:number,z:number){
  const hub=(.91-.248*.37)*s, first=g.idx.length
  function point(d:number,r:number,a:number):V{
    return [hub+s*d,.33+r*Math.cos(a),z+r*Math.sin(a)]
  }
  const rings=[
    [-.109,.001,black],[-.109,.302,black],[-.083,.33,0x26292c],
    [.075,.33,0x35383a],[.103,.308,0x434649],[.114,.267,0x303135],
    [.107,.221,0x1f2024],[.114,.215,0xe2e5e5],[.112,.202,0x737b82],
    [.053,.188,0x363d44],[.052,.001,black],
  ]
  const count=20
  for(let j=1;j<rings.length;j++){
    const [d,r,c]=rings[j], [D,R]=rings[j-1], base=g.pos.length/3
    for(let i=0;i<count;i++){
      const a=i*2*pi/count
      g.vertex(...point(D,R,a),c)
      g.vertex(...point(d,r,a),c)
      const k=base+2*i,n=base+2*((i+1)%count)
      g.idx.push(k,k+1,n+1,k,n+1,n)
    }
  }
  // Dished alloy faces with a recessed brake disc behind the open spokes.
  for(let i=0;i<5;i++){
    const a=i*2*pi/5
    for(const t of [-1,1]){
      const A=point(.12,.052,a), B=point(.109,.056,a+.52*t)
      const C=point(.089,.205,a+.29*t), D=point(.111,.205,a+.15*t)
      g.quad(A,B,C,D,t===1?0xc3c8cb:0x8d969d)
      g.quad(B,point(.064,.055,a+.52*t),point(.063,.20,a+.29*t),C,0x515861)
      g.quad(A,D,point(.068,.199,a+.15*t),point(.065,.05,a),0x444c56)
    }
  }
  g.cyl(0xb9c2c7,hub+s*.098,.33,z,.061,.057,0,half,10)
  g.cyl(0x434951,hub+s*.128,.33,z,.032,.008,0,half,10)
  g.markWheel(first,hub,.33,z)
}

function sedan(g:RoadBody,l:Batch,police:boolean){
  const c=police?0x303842:0x476a73,door=police?0xe8e7df:c
  g.paintColor=c
  for(const z of [-1.43,1.42])for(const s of [-1,1])roadWheel(g,s,z)
  // Cut the arches out of the lower body and wrap the lips into the wells.
  for(const s of [-1,1]){
    function p(x:number,y:number,z:number):V{return [s*x,y,z]}
    const lower=(z:number,y=.263)=>p(.876+.041*Math.min(1,(y-.263)*4),y,z)
    const waist=(z:number)=>p(.921,.775,z)
    for(const z of [-1.43,1.42]){
      g.quad(p(.686,.254,z-.39),p(.686,.254,z+.39),p(.686,.761,z+.39),p(.686,.761,z-.39),black)
      let prev=lower(z-.367),inner=p(.919,.263,z-.349)
      for(let i=1;i<=12;i++){
        const a=i*pi/12
        const Z=z-(i===12?.367:.379)*Math.cos(a),Y=i===12?.263:.33+.381*Math.sin(a)
        const next=lower(Z,Y),lip=i===12?p(.919,.263,z+.349):p(.936,.33+.36*Math.sin(a),z-.36*Math.cos(a))
        g.quad(prev,next,waist(Z),waist(prev[2]),c,1,1,.59)
        g.quad(prev,inner,lip,next,c)
        g.quad(inner,p(.686,inner[1],inner[2]),p(.686,lip[1],lip[2]),lip,black)
        prev=next;inner=lip
      }
    }
    // Sill, undercut, door skins and the curled shoulder below the windows.
    const path=[[.876,.263],[.904,.329],[.896,.379],[.923,.687],[.921,.775]]
    // Close the sill ends where the side stamping meets each arch.
    for(const z of [-1.797,-1.063,1.053,1.787]){
      const start=g.pos.length/3
      for(const [x,y] of path)g.vertex(...p(x,y,z),black)
      for(let i=1;i<path.length-1;i++)g.idx.push(start,start+i,start+i+1)
    }
    for(const [a,b,color] of [[-2.06,-1.797,c],[-1.063,-.965,c],[-.965,.11,door],[.11,.995,door],[.995,1.053,c],[1.787,2.06,c]]){
      for(let i=1;i<path.length;i++){
        const [x,y]=path[i-1], [X,Y]=path[i]
        g.quad(p(x,y,a),p(x,y,b),p(X,Y,b),p(X,Y,a),i===1?black:color,1,1,i===3?.56:.81)
      }
    }
    for(const [a,b,color] of [[-2.06,-.965,c],[-.965,.11,door],[.11,.995,door],[.995,2.06,c]]){
      g.quad(waist(a),waist(b),p(.917,.818,b),p(.917,.818,a),color,1,1,.65)
      g.quad(p(.917,.818,a),p(.917,.818,b),p(.866,.91,b),p(.866,.91,a),color)
    }
    for(const z of [-.965,.11,.995]){
      for(const [x,y,X,Y] of [[.907,.33,.899,.379],[.899,.379,.926,.687],[.926,.687,.92,.818],[.92,.818,.869,.91]]){
        g.quad(p(x,y,z-.006),p(x,y,z+.006),p(X,Y,z+.006),p(X,Y,z-.006),0x303337)
      }
    }
    for(const z of [-.038,.846]){
      g.box(police?door:0x646769,s*.926,.733,z,.008,.047,.172)
      g.box(police?black:silver,s*.938,.744,z,.03,.028,.157)
    }
    if(police)for(const z of [.611,.712,.813]){
      g.quad(p(.903,.425,z-.182),p(.903,.425,z-.124),p(.925,.682,z+.058),p(.925,.682,z),0x505964)
    }
    g.box(gunmetal,s*.909,.385,.009,.023,.039,1.933)
    g.box(silver,s*.923,.405,.009,.014,.009,1.93)
    // Side windows follow the roof arc and taper inward above the belt.
    const panes=[[-1.04,-.47,-.959,-.375,c],[-.959,-.375,.056,.063,glass],
      [.056,.063,.168,.187,black],[.168,.187,.948,.768,glass],
      [.948,.768,.991,.814,black],[.991,.814,1.234,.884,glass],[1.234,.884,1.544,.967,c]]
    for(const [a,b,A,B,color] of panes){
      const base=(z:number)=>p(.854,.91,z),top=(z:number)=>p(.706,1.425,z)
      const mid=(z:number,Z:number)=>p(.809,1.14,z*.55+Z*.45)
      g.quad(base(a),base(A),mid(A,B),mid(a,b),color)
      g.quad(mid(a,b),mid(A,B),top(B),top(b),color)
      g.quad(top(b),top(B),p(.705,1.461,B),p(.705,1.461,b),c)
    }
    g.box(black,.861*s,.922,.246,.018,.041,2.532)
    g.box(silver,.874*s,.913,.151,.013,.018,2.273)
    g.box(black,s*.879,1.003,-.766,.208,.048,.095)
    g.oval(c,s*.994,1.047,-.786,.134,.068,.092)
    g.box(silver,s*.992,1.046,-.708,.152,.048,.012)
    g.quad(p(.656,.915,-2.06),p(.59,.921,-1.073),p(.524,.921,-1.073),p(.62,.915,-2.06),c)
    g.box(black,s*.355,.951,-1.087,.58,.013,.029,-.052*s,0,-.016)
  }
  g.box(black,0,.262,0,1.378,.061,4.145)
  // Raked screens. The outer facet wraps back toward the pillars.
  for(const side of [-1,1]){
    const rear=side===1, z=rear?1.544:-1.04, Z=rear?.967:-.47
    for(const [a,b] of [[-1,-.82],[-.82,.82],[.82,1]]){
      const base=(k:number):V=>[.854*k,.91,z+(Math.abs(k)===1?0:side*.082)]
      const top=(k:number):V=>[.706*k,1.425,Z+(Math.abs(k)===1?0:side*.042)]
      g.quad(base(a),base(b),top(b),top(a),glass)
      if(a===-1||b===1){
        const k=a===-1?-1:1
        g.quad([k*.79,.911,z+side*.047],[k*.857,.911,z],[k*.71,1.431,Z],[k*.636,1.431,Z+.04*side],c)
      }
      g.quad(top(a),top(b),[b*.705,1.461,Z],[a*.705,1.461,Z],c)
    }
    const deck=side*2.06
    g.quad([-.866,.91,z],[.866,.91,z],[.866,.91,deck],[-.866,.91,deck],c)
    const end=[[.876,.263,.714,2.175],[.904,.329,.782,2.25],[.896,.379,.8,2.27],
      [.923,.687,.761,2.235],[.921,.775,.735,2.21],[.917,.818,.701,2.158],[.866,.91,.691,2.09]]
    for(let j=1;j<end.length;j++){
      const strip=(i:number):V[]=>{
        const [x,y,w,d]=end[i]
        return [[-x,y,deck],[-w,y,side*d],[w,y,side*d],[x,y,deck]]
      }
      const a=strip(j-1),b=strip(j)
      for(let i=0;i<3;i++)g.quad(a[i],a[i+1],b[i+1],b[i],j===1?black:c)
    }
    g.quad([-.866,.91,deck],[.866,.91,deck],[.691,.91,side*2.09],[-.691,.91,side*2.09],c)
    const x=side*.584
    g.box(black,x,.713,-2.223,.353,.154,.076)
    l.box(0xffebcc,x,.719,-2.262,.288,.085,.012)
    l.box(0xd98229,x+.142*side,.719,-2.266,.034,.094,.012)
    l.box(0xb32222,x,.711,2.226,.32,.127,.079)
    g.box(black,x,.71,2.27,.324,.023,.008)
    if(police){
      g.box(black,.5*side,1.507,.05,.062,.05,.25)
      for(let i=0;i<4;i++)l.box(side>0?0x4796ff:0xff3527,side*(.08+i*.136),1.556,.05,.126,.034,.28)
      g.box(black,.35*side,.505,-2.365,.043,.61,.2)
    }
  }
  // The cruiser's roof is white behind a black front edge.
  const roof:Section[]=[[1.455,.706,-.472,.97,.009],[1.499,.577,-.341,.798,.109]]
  body(g,c,police?[...roof,[1.501,.566,-.235,.788,.03]]:roof,door)
  g.box(black,0,.679,-2.237,.812,.201,.092)
  for(let i=0;i<4;i++)g.box(0x89919b,0,.75-i*.047,-2.286,.777,.012,.014)
  g.box(black,0,.445,-2.257,1.261,.107,.053)
  g.box(ivory,0,.637,2.233,.302,.144,.077)
  if(police){
    g.box(silver,0,1.534,.05,1.16,.01,.29)
    g.box(silver,0,1.579,.05,1.16,.013,.29)
    g.box(black,0,.49,-2.385,.7,.04,.1)
    g.box(black,0,.757,-2.3,.7,.043,.043)
  }
}

function pickup(g:RoadBody,l:Batch) {
  g.pane=-32
  const w=.99, end=2.64, h=1.12, c=0xb65730
  const r=.395, roof=h+.58, nose=-.9, tail=.59
  body(g,c,[[.26,w-.08,-end+.12,end-.13,.17],[.45,w,-end,end,.12],
    [h-.11,w,-end+.04,end-.04,.14],[h,w-.055,-end+.22,end-.18,.1]])
  body(g,glass,[[h,w-.06,nose,tail,.105],[roof,w-.18,-.47,tail-.08,.115]])
  body(g,c,[[roof-.022,w-.163,-.52,tail-.04,.09],[roof+.048,w-.24,-.39,tail-.15,.11]])
  // Shaded windshield visor and parked wipers follow the slope of the glass.
  bar(g,0x526469,[-w+.29,roof-.046,-.525],[w-.29,roof-.046,-.525],.022)
  for (const side of [-1,1]){
    bar(g,black,[side*.32,h-.015,nose-.008],[side*.32+.14,h+.07,nose+.032],.014)
    bar(g,black,[side*.32-.16,h+.07,nose+.032],[side*.32+.39,h+.07,nose+.032],.01)
    bar(g,gunmetal,[side*(w-.29),h+.006,-end+.26],[side*(w-.37),h+.006,nose-.013],.009)
  }
  axle(g,w,-1.67,r,.248)
  axle(g,w,1.65,r,.248)
  // Painted fenders leave the lower half of each tire exposed.
  for(const s of [-1,1]) {
    for(const z of [-1.67,1.65]) {
      for(let j=0;j<10;j++) {
        const a=(j+.5)*pi/10
        g.box(gunmetal,s*(w+.016),r+Math.sin(a)*(r+.04),z+Math.cos(a)*(r+.04),.078,.057,.37*r,0,a)
      }
    }
    for(const [z,Z] of [[nose+.08,-.43],[.14,.14],[tail-.08,tail-.13]])
      bar(g,z===.14?black:c,[s*(w-.061),h,z],[s*(w-.17),roof,Z],.047)
    g.box(black,s*w,.32,0,.035,.085,2.07)
    g.box(silver,s*(w-.048),h+.001,(tail+nose)/2,.024,.032,tail-nose-.14)
    for(const z of [.01]) {
      g.box(silver,s*(w+.02),h-.158,z,.034,.043,.176)
      g.box(black,s*(w+.011),h-.37,z+.134,.008,.441,.012)
    }
    g.box(black,s*(w+.04),h+.11,nose+.2,.256,.104,.154)
    g.box(silver,s*(w+.06),h+.11,nose+.277,.186,.076,.014)
    const lightX=(w-.29)*s
    g.box(black,lightX,h-.232,-end+.026,.403,.197,.09)
    l.box(0xffe7bd,lightX,h-.225,-end-.025,.338,.126,.026)
    l.box(0xe38225,lightX+.14*s,h-.225,-end-.042,.045,.126,.012)
    l.box(0xcd2822,lightX,h-.23,end-.014,.335,.162,.096)
    g.cyl(gunmetal,s*.68,.247,end-.026,.056,.159,half)
    g.box(silver,s*(w+.034),.303,0,.157,.064,2.115)
  }
  g.box(black,0,h-.288,-end+.016,w-.086,.25,.115)
  for(let i=0;i<5;i++)g.box(silver,0,h-.19-i*.05,-end-.047,w-.14,.014,.021)
  for(const s of [-1,1])g.box(silver,0,.391,s*(end-.012),1.65,.146,.17)
  g.box(ivory,0,.63,end-.013,.302,.144,.083)
  g.box(black,0,h+.014,1.505,1.68,.032,1.728)
  for(let i=-6;i<=6;i++)g.box(gunmetal,i*.121,h+.037,1.514,.055,.018,1.7)
  for(const s of [-1,1])g.box(c,s*.874,h+.095,1.533,.127,.211,1.882)
  g.box(c,0,h+.081,2.431,1.719,.18,.124)
}

function heavy(g:RoadBody,l:Batch,fire:boolean) {
  g.pane=-33
  const w=1.23, end=fire?4.47:5.76, c=fire?red:0xe1dcca
  const top=fire?2.94:3.13
  body(g,c,[[.36,1.16,-end+.14,end-.13,.11],[.62,w,-end,end,.106],
    [top-.14,w,-end,end,.106],[top,1.175,-end+.11,end-.11,.11]])
  axle(g,w,-end+1.81,.497,.3)
  axle(g,w,end-1.86,.497,.33)
  if(fire)axle(g,w,end-3.04,.497,.33)
  g.box(glass,0,top-.81,-end-.012,2.185,1.206,.059)
  g.box(black,0,top-.81,-end-.048,.05,1.24,.035)
  g.box(gunmetal,0,.48,-end-.071,2.38,.21,.194)
  g.box(black,0,1.01,-end-.021,1.24,.663,.054)
  for(let i=-4;i<=4;i++)g.box(silver,0,1.014+i*.064,-end-.054,1.15,.023,.022)
  for(const s of [-1,1]){
    bar(g,black,[.54*s,top-1.36,-end-.086],[.21*s,top-.81,-end-.086],.021)
    bar(g,silver,[w*s,top-.45,-end+.164],[(w+.184)*s,top-.45,-end-.26],.028)
    g.box(black,(w+.176)*s,top-.824,-end-.245,.19,.596,.145)
    l.box(0xffe9c7,.912*s,.968,-end-.044,.366,.212,.107)
    l.box(0xd52921,.943*s,.88,end+.039,.231,.48,.096)
    g.box(fire?ivory:0x137282,w*s,1.33,0,.025,.191,2*end-.22)
    for(let i=0;i<(fire?2:9);i++){
      const z=-end+.717+1.237*i
      g.box(black,w*s,top-.827,z,.035,1.29,1.208)
      g.box(glass,(w+.02)*s,top-.827,z,.023,1.143,1.08)
      g.box(gunmetal,(w+.036)*s,top-.551,z,.012,.025,1.074)
    }
    if(fire){
      for(let j=0;j<4;j++){
        const z=-1.25+j*1.424
        g.box(gunmetal,w*s,1.98,z,.042,1.525,1.355)
        for(let i=0;i<13;i++)g.box(silver,(w+.025)*s,1.362+i*.104,z,.041,.098,1.268)
        g.box(black,(w+.057)*s,1.513,z,.044,.077,.362)
      }
      g.box(silver,s*.39,top+.132,.73,.09,.193,6.938)
      l.box(0xff3021,s*.821,top+.071,-end+.396,.469,.154,.267)
    }else{
      g.box(0x367c8b,s*w,.779,-.354,.025,.331,4.867)
      if(s===1)for(const z of [-end+.768,.911]) {
        g.box(black,w+.044,1.573,z,.041,2.257,1.178)
        for(const a of [-1,1])g.box(glass,w+.077,1.58,z+.279*a,.021,2.133,.464)
      }
    }
  }
  if(fire)for(let i=0;i<21;i++)g.box(silver,0,top+.135,-2.48+i*.324,.76,.057,.07)
  else{
    g.box(gunmetal,0,top+.14,1.14,1.772,.28,5.26)
    g.box(black,0,top-.184,-end-.029,1.92,.29,.049)
    for(let i=0;i<9;i++)l.box(0xffac43,-.66+.155*i,top-.184,-end-.066,.077,.048,.033)
  }
}

function handles(g:Batch,l:Batch,y:number,z:number,scooter:boolean) {
  bar(g,silver,[-.314,y,z],[.314,y,z],.018)
  for(const s of [-1,1]){
    bar(g,rubber,[s*.205,y,z],[s*.351,y,z],.027)
    bar(g,silver,[s*.17,y,z],[s*.295,y-.024,z-.061],.009)
    bar(g,black,[s*.19,y,z],[s*.095,y-.216,z+.042],.006)
  }
  g.box(black,0,y+.017,z,.126,.059,.113,0,.46)
  l.box(scooter?0x2fdfce:yellow,0,y+.045,z+.022,.084,.011,.056,0,.46)
}

function cycle(g:RoadBody,l:Batch,name:string) {
  const cab=name==='Pedicab', scooter=name==='E-scooter'
  const r=scooter?.127:.324, f=scooter?-.464:-.544, b=scooter?.464:.544
  const c=cab?yellow:scooter?0x3ab897:0xb44431
  function wheel(x:number,z:number){
    const first=g.idx.length
    g.add(tire,black,x,r,z,r/1.12,r/1.12,r/1.12,0,half)
    g.add(rim,silver,x,r,z,r*.76,r*.76,r*.76,0,half)
    if(scooter)g.cyl(gunmetal,x,r,z,r*.73,.067,0,half)
    else for(let i=0;i<12;i++){
      const a=i*pi/6
      bar(g,silver,[x,r,z],[x,r+r*.75*Math.cos(a),z+r*.75*Math.sin(a)],.004)
    }
    g.cyl(gunmetal,x,r,z,.039,.139,0,half)
    g.markWheel(first,x,r,z)
  }
  wheel(0,f)
  if(cab){
    for(const s of [-1,1]){
      wheel(s*.578,.884)
      bar(g,silver,[s*.521,.42,.365],[s*.521,1.78,1.241],.023)
      bar(g,c,[s*.521,.42,1.315],[s*.521,1.78,1.241],.024)
      g.box(c,s*.515,.627,.869,.051,.534,1.059)
      l.box(0xe74b25,s*.438,.599,1.476,.101,.14,.028)
    }
    g.box(gunmetal,0,.412,.919,1.118,.106,1.079)
    g.box(c,0,.739,1.416,1.095,.715,.107)
    g.box(rubber,0,.74,1.026,1,.112,.546)
    g.box(rubber,0,.94,1.294,1,.403,.118)
    g.box(c,0,1.79,.917,1.293,.069,1.301)
    bar(g,gunmetal,[0,.26,.39],[0,.436,.631],.038)
    g.cyl(black,0,.32,.884,.048,1.14,0,half)
  }else wheel(0,b)
  if(scooter)g.box(rubber,0,.161,.03,.184,.08,.846)
  else{
    const loop:V[]=[[0,r,b],[0,.872,.218],[0,.852,-.387],[0,.278,.033],[0,r,b]]
    for(let i=1;i<loop.length;i++)bar(g,c,loop[i-1],loop[i],.025)
    bar(g,c,[0,.278,.033],[0,.951,.236],.027)
    g.oval(black,0,.963,.252,.117,.045,.177)
    g.cyl(gunmetal,0,.278,.033,.097,.042,0,half)
    for(const s of [-1,1])g.box(rubber,s*.127,.278,.033+s*.128,.131,.037,.079)
  }
  bar(g,c,[0,r,f],[0,1.09,-.346],scooter?.044:.028)
  if(scooter){
    bar(g,gunmetal,[0,.161,-.327],[0,.255,-.448],.037)
    g.box(0x3ab897,0,.164,.04,.19,.039,.775)
    l.box(0xe43b25,0,.191,.481,.082,.044,.05)
  }
  handles(g,l,1.095,-.346,scooter)
  l.cyl(0xfff2d2,0,1.011,-.398,.042,.052,half)
}
function cart(g:RoadBody,l:Batch){
  for(const z of [-.91,.83])axle(g,.632,z,.218,.156)
  body(g,ivory,[[.22,.62,-1.16,1.15,.08],[.442,.648,-1.22,1.2,.116]])
  g.box(0x4d634e,0,.621,-.883,1.247,.366,.615)
  g.box(ivory,0,.636,.48,1.188,.419,.544)
  g.box(black,0,.856,.461,1.181,.145,.543)
  for(const side of [-1,1]){
    bar(g,black,[side*.533,.766,.218],[side*.533,1.09,.218],.028)
    bar(g,black,[side*.533,1.09,.218],[side*.533,1.09,.674],.028)
    g.box(black,side*.638,.306,-.113,.11,.07,.864)
  }
  g.box(black,0,1.127,.672,1.181,.408,.142)
  for(const s of [-1,1]){
    for(const z of [-.853,.761])bar(g,gunmetal,[s*.57,.421,z],[s*.57,1.824,z*.813],.025)
    l.box(0xffe3b7,s*.457,.681,-1.197,.247,.107,.027)
    g.cyl(gunmetal,s*.314,.714,.971,.171,.537)
  }
  g.box(ivory,0,1.827,0,1.391,.105,2.024)
  bar(g,black,[-.29,.5,-.74],[-.29,.998,-.376],.027)
  g.add(steering,black,-.29,.998,-.376,.18,.18,.18,-1)
}
function kayak(g:Batch){
  const c=0xe88726
  // Hull profile narrows toward the ends, leaving a seated well.
  for(let j=0;j<24;j++){
    const point=(i:number,y:number,r:number):V=>[.399*r*Math.sin(i*pi/12),y+.138*Math.pow(Math.cos(i*pi/12),6),1.871*r*Math.cos(i*pi/12)]
    g.quad(point(j,0,.77),point(j+1,0,.77),point(j+1,.302,1),point(j,.302,1),c)
    g.quad(point(j,.302,1),point(j+1,.302,1),point(j+1,.313,.455),point(j,.313,.455),c)
  }
  g.oval(rubber,0,.295,0,.204,.035,.89)
  g.box(black,0,.407,.524,.413,.237,.044,0,.26)
  for(const s of [-1,1])for(let j=0;j<3;j++)bar(g,black,[-.226,.385,(1+j*.11)*s],[.226,.385,(1.172+j*.11)*s],.008)
}
function pontoon(g:Batch,l:Batch){
  for(const s of [-1,1]){
    g.cyl(silver,s*.896,.21,0,.275,5.248,half,0,16)
    g.oval(silver,s*.896,.207,-2.626,.274,.273,.526)
    g.box(0x295063,s*1.113,.891,.11,.062,.647,4.4)
    g.box(ivory,s*1.113,.81,.11,.07,.071,4.4)
    for(let i=0;i<6;i++)bar(g,silver,[s*1.154,.558,i*.874-2.08],[s*1.154,1.279,i*.874-2.08])
    bar(g,silver,[s*1.115,1.27,-2.132],[s*1.115,1.27,2.32],.028)
    for(const z of [-.7,2])bar(g,silver,[s*1.082,1.226,.661],[s*1.082,2.401,z],.029)
    for(const z of [-1.193,1.526]){
      g.box(ivory,s*.816,.801,z,.505,.457,1.347)
      g.box(0xbeb6a4,s*.993,1.167,z,.129,.368,1.347)
    }
    l.oval(s>0?0x39deb0:red,s*.991,1.317,-2.044,.062,.059,.071)
  }
  g.box(0xa7866a,0,.537,0,2.416,.159,5.202)
  g.box(0x295063,0,2.422,.668,2.391,.104,2.904)
  g.box(gunmetal,0,.56,2.693,.443,.859,.527)
  g.box(ivory,.502,1.031,-.21,.695,.918,.553)
  g.add(steering,black,.537,1.465,.146,.189,.189,.189,-.793)
  for(let i=0;i<7;i++)g.box(0x725b43,-.894+.298*i,.619,-.005,.016,.005,5.134)
}

// Thin tinted glazing for the driver's own cabin. The street stays readable
// through it while the panes still mark where the body closes around the eye.
const pane=new T.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.2,roughness:.06,metalness:.45,side:T.DoubleSide,depthWrite:false})
const trim=0x45484c,liner=0xb9b4a8,carpet=0x2c2d2e,seat=0x404349,screen=0xc4dade,tint=0x4f6e76

// Camera-space cabin around the eye at the origin, facing -z. Each side
// strip runs from the belt line to the roof; a segment is either a glass
// pane or a pillar, given by its z at the belt and at the glass head.
type Cab={w:number,top:number,belt:number,roof:number,head:number,floor:number,front:number,brow:number,
  sides:[number,number,number,number,boolean][],rear:number,rearTop:number,inset:number,
  paint:number,hood?:number,deck?:'trunk'|'bed',bench?:boolean,rows?:number,cage?:boolean,ledge?:boolean}
const cabs:Record<string,Cab>={}
const car=(paint:number,more:Partial<Cab>={}):Cab=>({w:.873,top:.704,belt:-.36,roof:.5,head:.5,floor:-1.1,front:-1.04,brow:-.6,
  sides:[[-1,-.56,.02,.02,true],[.02,.02,.15,.15,false],[.15,.15,.98,.8,true],[.98,.8,1.5,.9,false]],
  rear:1.5,rearTop:.9,inset:0,paint,hood:-2.15,deck:'trunk',bench:true,ledge:true,...more})
cabs['Sedan']=car(0x476a73)
cabs['Police cruiser']=car(0x303842,{cage:true})
cabs['Pickup']=car(0xb65730,{sides:[[-1,-.56,.38,.38,true],[.38,.38,.52,.52,false]],rear:.52,rearTop:.52,inset:.2,hood:-2.75,deck:'bed',bench:false})
// Bus and fire truck windows repeat the exterior's 1.237 m bays from the
// driver's seat just behind the windshield.
const bays=(count:number,end:number):Cab['sides']=>{
  const out:Cab['sides']=[]
  let z=-1
  for(let i=0;i<count;i++){
    const c=-.32+1.237*i,a=c-.54,b=c+.54
    if(a>z)out.push([z,z,a,a,false])
    out.push([Math.max(a,z),Math.max(a,z),b,b,true])
    z=b
  }
  out.push([z,z,end,end,false])
  return out
}
cabs['City bus']={w:1.2,top:1.18,belt:-.57,roof:.78,head:.57,floor:-1.4,front:-1.02,brow:-.98,sides:bays(9,10.45),
  rear:10.45,rearTop:10.45,inset:.25,paint:0xe1dcca,rows:11}
cabs['Fire truck']={w:1.2,top:1.18,belt:-.56,roof:.84,head:.58,floor:-1.3,front:-1.02,brow:-.98,sides:bays(2,1.6),
  rear:1.6,rearTop:1.6,inset:.3,paint:red,hood:-1.12,bench:true}
// Driver's seat ahead of the vehicle centre and eye height above its ground.
// Third, how far right of the centre line the driver sits: to the left, as
// American cars have it.
export const seats:Record<string,[forward:number,eye:number,right?:number]>={'City bus':[4.72,2.3,-.55],'Fire truck':[3.43,2.1,-.55],'Grackle':pilotEye,'Paramotor':[0,wingEye],
  Sedan:[0,1.46,-.37],'Police cruiser':[0,1.46,-.37],Pickup:[0,1.5,-.42],'Golf cart':[0,1.46,-.29],'Pontoon boat':[0,1.46,-.52],
  'Tesla Model 3':[0,1.44,-.37],'Tesla Model Y':[0,1.62,-.37],Cybertruck:[0,1.62,-.42],Cybercab:[0,1.4,-.37],Waymo:[0,1.5,-.37],Zoox:[.72,1.42,0],'State trooper SUV':[0,1.78,-.44]}

function cabin(g:Batch,gl:Batch,c:Cab){
  const {w,top,belt,roof,head,floor,front,brow}=c
  // A point on the tapered side wall at height y, given its belt and head z.
  const at=(s:number,y:number,zb:number,zt:number):V=>{
    const f=(y-belt)/(roof-belt)
    return [s*(w+(top-w)*f),y,zb+(zt-zb)*Math.min(1,(y-belt)/(head-belt))]
  }
  for(const s of [-1,1]){
    for(const [b0,t0,b1,t1,clear] of c.sides){
      const lo0=at(s,belt,b0,t0),lo1=at(s,belt,b1,t1),hi0=at(s,head,b0,t0),hi1=at(s,head,b1,t1)
      if(clear)gl.quad(lo0,lo1,hi1,hi0,tint)
      else g.quad(lo0,lo1,hi1,hi0,trim)
      if(head<roof)g.quad(hi0,hi1,at(s,roof,t1,t1),at(s,roof,t0,t0),trim)
    }
    // Door card, sill ledge, armrest and pull handle below the glass.
    g.quad([s*w,floor,front],[s*w,floor,c.rear],[s*w,belt,c.rear],[s*w,belt,front],trim)
    g.quad([s*w,belt,front],[s*w,belt,c.rear],[s*(w-.07),belt-.02,c.rear],[s*(w-.07),belt-.02,front],0x1f2123)
    if(c.ledge){
      g.box(0x3a3d40,s*(w-.06),belt-.25,-.35,.1,.06,.7)
      g.box(silver,s*(w-.015),belt-.12,-.78,.02,.03,.14)
    }
    // Exterior mirror on a short arm ahead of the door glass.
    const mz=front+.24,mx=s*(w+.17)
    bar(g,black,[s*w,belt+.03,mz],[mx,belt+.07,mz],.018)
    g.box(black,mx,belt+.08,mz,.22,.13,.09)
    g.box(0x9db1b8,mx,belt+.08,mz-.047,.19,.105,.006)
  }
  // Headliner, floor and the closed front below the dash.
  g.quad([-top,roof,brow],[top,roof,brow],[top,roof,c.rearTop],[-top,roof,c.rearTop],liner)
  g.quad([-w,floor,front],[w,floor,front],[w,floor,c.rear],[-w,floor,c.rear],carpet)
  g.quad([-w,floor,front],[w,floor,front],[w,belt,front],[-w,belt,front],trim)
  // Windshield, then the back glass inset between its pillars.
  gl.quad([-w,belt,front],[w,belt,front],[top,roof,brow],[-top,roof,brow],screen)
  const k=c.inset
  const back=(x:number,y:number):V=>{const f=(y-belt)/(roof-belt);return [x*(w+(top-w)*f),y,c.rear+(c.rearTop-c.rear)*f]}
  const glassTop=c.rear===c.rearTop?head:roof
  gl.quad(back(-1+k,belt),back(1-k,belt),back(1-k,glassTop),back(-1+k,glassTop),tint)
  for(const sx of [-1,1]){
    const [a,b]=sx<0?[-1,-1+k]:[1-k,1]
    if(k)g.quad(back(a,belt),back(b,belt),back(b,glassTop),back(a,glassTop),trim)
  }
  if(glassTop<roof)g.quad(back(-1,glassTop),back(1,glassTop),back(1,roof),back(-1,roof),trim)
  g.quad([-w,floor,c.rear],[w,floor,c.rear],[w,belt,c.rear],[-w,belt,c.rear],trim)
  // Driver and passenger seats sit just behind the eye.
  g.box(seat,0,-.88,.02,.54,.13,.5)
  g.box(seat,0,-.6,.33,.54,.56,.13,0,-.14)
  if(c.ledge){
    const x=.62
    g.box(seat,x,-.88,.02,.44,.13,.5)
    g.box(seat,x,-.58,.33,.44,.6,.13,0,-.14)
    g.box(seat,x,-.15,.38,.28,.2,.12,0,-.1)
  }
  if(c.bench){
    const z=c.rear-.42
    g.box(seat,0,-.84,z-.2,2*w-.12,.14,.5)
    g.box(seat,0,-.52,z+.06,2*w-.12,.56,.13,0,-.18)
    for(const x of [-.45,.45])g.box(seat,x,-.15,z+.1,.26,.18,.1,0,-.1)
  }
  if(c.cage){
    for(let i=-5;i<=5;i++)bar(g,gunmetal,[i*.14,belt-.15,.56],[i*.14,roof-.02,.56],.008)
    for(const y of [belt-.15,.1,roof-.03])bar(g,gunmetal,[-w+.04,y,.56],[w-.04,y,.56],.012)
  }
  if(c.rows){
    // Paired transverse seats along both walls with grab poles at the aisle.
    for(let i=0;i<c.rows;i++){
      const z=1.25+i*.8
      for(const s of [-1,1])for(const x of [w-.3,w-.76]){
        g.box(0x2f4c63,s*x,floor+.45,z,.42,.1,.42)
        g.box(0x2f4c63,s*x,floor+.78,z+.2,.42,.6,.08,0,-.1)
      }
      if(i%3===1)for(const s of [-1,1])bar(g,yellow,[s*.32,floor,z+.4],[s*.32,roof,z+.4],.019)
    }
    bar(g,silver,[-w+.05,belt-.05,.6],[-.3,belt-.05,.6],.02)
    for(const s of [-1,1])bar(g,silver,[s*.55,roof-.06,1],[s*.55,roof-.06,c.rear-.3],.014)
  }
  // Painted hood ahead of the screen and the trunk or bed behind the cab.
  if(c.hood!==undefined){
    const h=c.hood,p=c.paint
    g.quad([-w+.04,belt-.02,front-.02],[w-.04,belt-.02,front-.02],[w-.14,belt-.16,h],[-w+.14,belt-.16,h],p)
    for(const s of [-1,1])g.quad([s*(w-.04),belt-.02,front-.02],[s*(w-.14),belt-.16,h],[s*(w-.1),belt-.7,h],[s*w,belt-.7,front-.02],p)
  }
  if(c.deck==='trunk'){
    g.quad([-w,belt-.01,c.rear],[w,belt-.01,c.rear],[w-.12,belt-.09,2.05],[-w+.12,belt-.09,2.05],c.paint)
  }else if(c.deck==='bed'){
    const end=2.7
    for(const s of [-1,1])g.box(c.paint,s*(w-.03),belt-.07,(c.rear+end)/2,.07,.12,end-c.rear)
    g.quad([-w,belt-.6,c.rear],[w,belt-.6,c.rear],[w,belt-.6,end],[-w,belt-.6,end],0x2a2b2c)
    g.quad([-w,belt-.6,end],[w,belt-.6,end],[w,belt-.02,end],[-w,belt-.02,end],c.paint)
  }
}

const models=new Map<string,T.Group>()
function finish(g:Batch,l:Batch,name:string,gl?:Batch) {
  const group=new T.Group()
  group.name=name
  group.add(g.mesh(shell))
  if(l.pos.length)group.add(l.mesh(lit))
  if(gl?.pos.length){
    const glazing=new T.Mesh(gl.geo(),pane)
    glazing.renderOrder=1
    group.add(glazing)
  }
  models.set(name,group)
  return group.clone()
}

// The bodies below stand in until the modelled ones arrive (src/fleetModel.ts)
// and wherever they can't be had. id picks the paint and wear of one vehicle.
export function vehicle(name:string,id=''):T.Group {
  const better=modelled(name,id)
  if(better)return better
  const existing=models.get(name)
  if(existing)return existing.clone()
  if(name==='Paramotor')return wingModel(false)
  if(name===balloonName)return balloonModel()
  if(name==='Grackle')return grackleModel()
  const g=new RoadBody(),l=new Batch()
  if(name==='City bus'||name==='Fire truck')heavy(g,l,name==='Fire truck')
  else if(['Bike','E-scooter','Pedicab'].includes(name))cycle(g,l,name)
  else if(name==='Golf cart')cart(g,l)
  else if(name==='Kayak')kayak(g)
  else if(name==='Pontoon boat')pontoon(g,l)
  else if(name==='Pickup')pickup(g,l)
  else sedan(g,l,name==='Police cruiser')
  if(g.wheels.length) wheelRanges.set(name,g.wheels)
  return finish(g,l,name)
}

export function cockpit(name:string,id=''):T.Group {
  const better=modelledCabin(name,id)
  if(better){
    // Where the eye is in the vehicle, for the bonnet to bend as it does outside.
    const [ahead,eye,aside=0]=seats[name]??[0,1.46]
    better.userData.cabin.wear.softEye.value.set(aside,eye,-ahead)
    return better
  }
  const key='cockpit '+name,existing=models.get(key)
  if(existing)return existing.clone()
  if(name==='Paramotor')return wingModel(true)
  if(name===balloonName)return balloonCockpit()
  if(name==='Grackle'){
    // An open cockpit: the airframe itself around the eye, nose ahead. The
    // tilt group pivots at the eye, so a nose-down attitude drops the nose
    // away in front instead of swinging the seat and hoops past the face.
    const group=new T.Group(),tilt=new T.Group(),frame=cockpitFrame()
    frame.position.set(0,-pilotEye[1],pilotEye[0])
    tilt.name='tilt'
    tilt.add(frame)
    group.add(tilt)
    group.name=key
    return group
  }
  const g=new Batch(),l=new Batch(),gl=new Batch()
  if(name==='Kayak'){
    for(const s of [-1,1]){
      bar(g,0xe88726,[s*.311,-.49,-.41],[0,-.451,-1.875],.058)
      g.quad([0,-.451,-1.875],[s*.074,-.46,-1.56],[s*.251,-.49,-.782],[0,-.487,-.791],0xe88726)
    }
    bar(g,gunmetal,[-.832,-.207,-.67],[.794,-.369,-.67],.021)
  }else if(['Bike','E-scooter','Pedicab'].includes(name)){
    const scooter=name==='E-scooter'
    handles(g,l,-.283,-.572,scooter)
    if(name==='Pedicab'){
      for(const s of [-1,1]){
        bar(g,black,[s*.314,-.278,-.568],[s*.392,-.16,-.641],.008)
        g.oval(black,s*.392,-.153,-.641,.062,.045,.016)
        g.oval(0x718492,s*.392,-.153,-.63,.056,.039,.008)
      }
      g.box(yellow,0,-.301,-.551,.171,.061,.102)
    }else if(scooter){
      g.box(black,.141,-.273,-.551,.048,.057,.052)
      l.box(0xf15323,.141,-.262,-.523,.029,.026,.017)
      for(let j=0;j<4;j++)l.box(0x63efdf,-.036+.024*j,-.217,-.571,.016,.012,.006)
    }else{
      g.cyl(gunmetal,-.154,-.263,-.574,.034,.049)
      g.oval(silver,-.154,-.238,-.574,.036,.018,.036)
      bar(g,black,[.193,-.298,-.574],[.074,-.169,-.737],.004)
      bar(g,black,[.074,-.169,-.737],[-.015,-.295,-.584],.004)
    }
    bar(g,name==='Bike'?red:0x3ab897,[0,-.286,-.572],[0,-.877,-.701],.027)
  }else {
    const tall=name==='City bus'||name==='Fire truck'
    const open=name==='Golf cart'||name==='Pontoon boat'
    const panel=open?ivory:gunmetal
    const cab=cabs[name]??cabs['Sedan']
    if(open)g.box(panel,.181,-.545,-.888,.951,.361,.582)
    else{
      g.box(panel,0,-.545,-.888,2*cab.w,.361,.582)
      cabin(g,gl,cab)
    }
    g.box(black,0,-.355,-.809,.481,.216,.214)
    if(!open){
      for(const s of [-1,1]){
        bar(g,black,[s*.355,-.349,-1.109],[s*.354+.18,-.313,-1.121],.008)
        bar(g,black,[s*.355-.072,-.313,-1.121],[s*.355+.326,-.313,-1.121],.009)
      }
    }
    if(name==='Police cruiser'){
      // Instrument console with a tilted radio rack.
      g.box(black,.415,-.331,-.786,.236,.144,.097,0,-.28)
      l.box(0x236b78,.401,-.306,-.721,.121,.046,.009,0,-.28)
      for(let i=0;i<4;i++)l.box(i===1?red:yellow,.362+.034*i,-.349,-.719,.014,.012,.013)
      g.cyl(gunmetal,.49,-.308,-.728,.023,.031,half)
    }else if(name==='Pickup'){
      g.box(0x734d32,0,-.358,-.634,2*cabs['Pickup'].w-.1,.054,.094)
      bar(g,gunmetal,[.398,-.32,-.69],[.679,-.32,-.69],.018)
    }else if(name==='City bus'){
      g.box(black,.472,-.289,-.783,.199,.236,.138,0,-.174)
      l.box(0x95dce2,.472,-.238,-.697,.161,.068,.014,0,-.174)
      for(let i=0;i<6;i++)g.box(silver,.399+.029*i,-.316,-.707,.014,.014,.016)
    }else if(name==='Fire truck'){
      g.box(red,.512,-.356,-.753,.618,.084,.399)
      for(let i=0;i<5;i++){
        g.cyl(black,.321+i*.085,-.319,-.723,.036,.04)
        g.cyl(i===0?red:yellow,.321+i*.085,-.285,-.723,.024,.035)
      }
    }else if(name==='Golf cart'){
      for(const s of [-1,1]){
        bar(g,gunmetal,[s*.548,-.411,-.777],[s*.548,.474,-.71],.023)
        bar(g,gunmetal,[s*.57,-.9,1.05],[s*.57,.49,.86],.023)
        g.box(0x4d634e,s*.3,-.88,.05,.55,.12,.5)
      }
      g.box(ivory,0,.474,-.668,1.292,.058,.339)
      // Canopy over the bench, matching the exterior roof.
      g.box(ivory,0,.52,.15,1.39,.05,1.95)
      g.box(0x4d634e,0,-.55,.34,1.25,.5,.12,0,-.12)
    }else if(name==='Pontoon boat'){
      for(const s of [-1,1]){
        bar(g,silver,[s*.471,-.464,-1.486],[s*.471,-.215,-1.486],.017)
        bar(g,silver,[s*.471,-.215,-1.486],[s*1.217,-.215,-1.486],.017)
      }
      bar(g,black,[.294,-.402,-.632],[.326,-.261,-.668],.019)
      g.box(gunmetal,.326,-.263,-.668,.083,.047,.084)
      // Bimini top and the side fence panels of the deck.
      g.box(0x295063,0,.96,.668,2.391,.06,2.904)
      for(const s of [-1,1]){
        for(const z of [-.7,2])bar(g,silver,[s*1.08,-.9,z],[s*1.08,.95,z],.022)
        g.box(0x295063,s*1.113,-.57,.11,.062,.647,4.4)
        g.box(ivory,s*1.113,-.65,.11,.07,.071,4.4)
        bar(g,silver,[s*1.115,-.19,-2.13],[s*1.115,-.19,2.32],.028)
      }
      g.box(0xa7866a,0,-.92,0,2.416,.05,5.2)
    }
    for(const s of [-1,1]){
      const x=.111*s
      g.cyl(silver,x,-.343,-.701,.093,.023,half,0,32)
      g.cyl(black,x,-.343,-.685,.083,.016,half,0,32)
      for(let i=0;i<17;i++) {
        const a=i*pi/12-2*pi/3
        l.box(i>13?0xff522c:ivory,x+.069*Math.sin(a),-.343+.069*Math.cos(a),-.673,.003,i%4?.008:.016,.004,0,0,-a)
      }
      bar(l,0xe96f47,[x,-.343,-.666],[x-.041,-.301,-.666],.004)
      if(!open){
        const c=cabs[name]??cabs['Sedan']
        bar(g,black,[s*c.w,c.belt,c.front],[s*c.top,c.roof+.03,c.brow],.04)
      }
    }
    if(!open){
      const c=cabs[name]??cabs['Sedan']
      g.box(black,0,c.roof-.05,c.brow-.12,2*c.top+.15,.091,.154)
    }
    if(!open&&!tall){
      g.box(black,.364,.298,-.754,.237,.078,.064)
      g.box(0x697376,.364,.298,-.719,.214,.063,.01)
      g.box(gunmetal,.364,.371,-.769,.028,.109,.045)
    }
    g.add(steering,black,0,-.414,-.54,.178,.178,.178,tall?-.821:-.32)
    for(const x of [-.142,.142])bar(g,silver,[0,-.401,-.525],[x,-.382,-.557],.016)
    g.cyl(black,0,-.416,-.525,.068,.065,half)
    for(let i=0;i<4;i++)g.box(black,.408,-.391-i*.021,-.58,.167,.01,.038)
  }
  return finish(g,l,key,gl)
}
