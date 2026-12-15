import { roadGlass } from './vehicleGlass'
import * as T from 'three'
import { Batch, lit, type V } from './mesh'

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
function body(g:Batch,c:number,sections:Section[]) {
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
  g.cap(last.map(([x,,z])=>[x,z]),last[0][1],c)
}

// Keep parked models in one opaque batch. Index ranges let a moving model
// share its frame vertices with the parked one and rotate just the wheels.
type WheelRange = { first:number, end:number, hub:T.Vector3 }
const wheelRanges = new Map<string,WheelRange[]>()
const rollingModels = new Map<string,T.Group>()
class RoadBody extends Batch {
  wheels:WheelRange[]=[]
  pane=-31
  override vertex(x:number,y:number,z:number,c:number,u=0,v=0,k=1) {
    super.vertex(x,y,z,c,c===glass?this.pane:u,v,k)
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

function car(g:RoadBody,l:Batch,name:string) {
  const police=name==='Police cruiser', truck=name==='Pickup'
  g.pane=truck?-32:-31
  const w=truck?.99:.91, end=truck?2.64:2.27, h=truck?1.12:.91
  const c=truck?0xb65730:police?0x242b32:0x476a73
  const r=truck?.395:.33, roof=h+.58, nose=truck?-.9:-.96, tail=truck?.59:1.5
  body(g,c,[[.26,w-.08,-end+.12,end-.13,.17],[.45,w,-end,end,.12],
    [h-.11,w,-end+.04,end-.04,.14],[h,w-.055,-end+.22,end-.18,.1]])
  body(g,glass,[[h,w-.06,nose,tail,.105],[roof,w-.18,-.47,tail-(truck?.08:.55),.115]])
  body(g,c,[[roof-.022,w-.163,-.52,tail-(truck?.04:.5),.09],[roof+.048,w-.24,-.39,tail-(truck?.15:.61),.11]])
  // Shaded windshield visor and parked wipers follow the slope of the glass.
  bar(g,0x526469,[-w+.29,roof-.046,-.525],[w-.29,roof-.046,-.525],.022)
  for (const side of [-1,1]){
    bar(g,black,[side*.32,h-.015,nose-.008],[side*.32+.14,h+.07,nose+.032],.014)
    bar(g,black,[side*.32-.16,h+.07,nose+.032],[side*.32+.39,h+.07,nose+.032],.01)
    bar(g,gunmetal,[side*(w-.29),h+.006,-end+.26],[side*(w-.37),h+.006,nose-.013],.009)
  }
  axle(g,w,truck?-1.67:-1.43,r,.248)
  axle(g,w,truck?1.65:1.42,r,.248)
  // Painted fenders leave the lower half of each tire exposed.
  for(const s of [-1,1]) {
    for(const z of truck?[-1.67,1.65]:[-1.43,1.42]) {
      for(let j=0;j<10;j++) {
        const a=(j+.5)*pi/10
        g.box(truck?gunmetal:c,s*(w+.016),r+Math.sin(a)*(r+.04),z+Math.cos(a)*(r+.04),.078,.057,.37*r,0,a)
      }
    }
    for(const [z,Z] of [[nose+.08,-.43],[.14,.14],[tail-.08,tail-(truck?.13:.61)]])
      bar(g,z===.14?black:c,[s*(w-.061),h,z],[s*(w-.17),roof,Z],.047)
    g.box(black,s*w,.32,0,.035,.085,2.07)
    g.box(silver,s*(w-.048),h+.001,(tail+nose)/2,.024,.032,tail-nose-.14)
    if(police) g.box(ivory,s*(w+.003),.63,.04,.01,.51,1.81)
    if(police){
      for(let j=0;j<4;j++)
        g.box(gunmetal,s*(w+.011),.65,-.674+j*.089,.016,.338,.042,0,-.3)
    }
    for(const z of truck?[.01]:[.012,.87]) {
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
    if(truck)g.box(silver,s*(w+.034),.303,0,.157,.064,2.115)
    if(police){
      l.box(s>0?0x4796ff:0xff3527,s*.27,roof+.145,.018,.52,.095,.173)
      g.cyl(black,s*.32,.494,-end-.111,.041,.48)
    }
  }
  g.box(black,0,h-.288,-end+.016,w-.086,.25,.115)
  for(let i=0;i<5;i++)g.box(silver,0,h-.19-i*.05,-end-.047,w-.14,.014,.021)
  for(const s of [-1,1])g.box(truck?silver:gunmetal,0,.391,s*(end-.012),1.65,.146,.17)
  g.box(ivory,0,.63,end-.013,.302,.144,.083)
  if(police) {
    g.box(gunmetal,0,roof+.078,.018,1.21,.066,.231)
    g.box(black,0,.53,-end-.11,1.09,.06,.08)
  }
  if(truck){
    g.box(black,0,h+.014,1.505,1.68,.032,1.728)
    for(let i=-6;i<=6;i++)g.box(gunmetal,i*.121,h+.037,1.514,.055,.018,1.7)
    for(const s of [-1,1])g.box(c,s*.874,h+.095,1.533,.127,.211,1.882)
    g.box(c,0,h+.081,2.431,1.719,.18,.124)
  }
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

const models=new Map<string,T.Group>()
function finish(g:Batch,l:Batch,name:string) {
  const group=new T.Group()
  group.name=name
  group.add(g.mesh(shell))
  if(l.pos.length)group.add(l.mesh(lit))
  models.set(name,group)
  return group.clone()
}

export function vehicle(name:string):T.Group {
  const existing=models.get(name)
  if(existing)return existing.clone()
  const g=new RoadBody(),l=new Batch()
  if(name==='City bus'||name==='Fire truck')heavy(g,l,name==='Fire truck')
  else if(['Bike','E-scooter','Pedicab'].includes(name))cycle(g,l,name)
  else if(name==='Golf cart')cart(g,l)
  else if(name==='Kayak')kayak(g)
  else if(name==='Pontoon boat')pontoon(g,l)
  else car(g,l,name)
  if(g.wheels.length) wheelRanges.set(name,g.wheels)
  return finish(g,l,name)
}

export function cockpit(name:string):T.Group {
  const key='cockpit '+name,existing=models.get(key)
  if(existing)return existing.clone()
  const g=new Batch(),l=new Batch()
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
    g.box(panel,.181,-.545,-.888,open?.951:2.495,.361,.582)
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
      g.box(0x734d32,.292,-.358,-.634,1.957,.054,.094)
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
      for(const s of [-1,1])bar(g,gunmetal,[s*.548,-.411,-.777],[s*.548,.474,-.71],.023)
      g.box(ivory,0,.474,-.668,1.292,.058,.339)
    }else if(name==='Pontoon boat'){
      for(const s of [-1,1]){
        bar(g,silver,[s*.471,-.464,-1.486],[s*.471,-.215,-1.486],.017)
        bar(g,silver,[s*.471,-.215,-1.486],[s*1.217,-.215,-1.486],.017)
      }
      bar(g,black,[.294,-.402,-.632],[.326,-.261,-.668],.019)
      g.box(gunmetal,.326,-.263,-.668,.083,.047,.084)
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
      if(!open)bar(g,black,[s*.873,-.358,-1.038],[s*.704,.529,-.598],.04)
    }
    if(!open)g.box(black,0,.45,-.722,1.55,.091,.154)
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
  return finish(g,l,key)
}
