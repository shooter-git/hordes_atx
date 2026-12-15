import { dist } from './city'
import { thrown, weapons, type Player, type Sfx, type Simulation } from './sim'

type Bus=AudioNode
// Input trim for both startup and resuming the dynamic mix.
const mixGain=1.45
const pitch=(midi:number)=>440*2**((midi-69)/12)
const hash=(s:string)=>[...s].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7)
const variation=[1,.936,1.072,.977,1.038]

// Each source has a short scheduled envelope. A shared early reflection bus
// gives outdoor events the same acoustic space and keeps the voice budget small.
export class Sound {
 private context?:AudioContext
 private master!:GainNode
 private returns!:GainNode
 private noise!:AudioBuffer
 private muted=false
 private paused=false
 private serial=0
 private nextBeat=0
 private nextAmbient=0
 private nextMotor=0
 private beat=0
 private gain(value:number,out:Bus){
  const g=this.context!.createGain()
  g.gain.value=value;g.connect(out)
  return g
 }
 start(){
  if(!this.context){
   if(!globalThis.AudioContext)return
   const c=this.context=new AudioContext({latencyHint:'interactive'})
   const limit=c.createDynamicsCompressor()
   limit.threshold.value=-11.5
   limit.knee.value=5
   limit.ratio.value=18
   limit.attack.value=.001
   // Recover between transients so footfalls and movement stay audible.
   limit.release.value=.02
   limit.connect(c.destination)
   this.master=this.gain(this.muted||this.paused?0:mixGain,limit)
   const filter=c.createBiquadFilter()
   filter.type='lowpass';filter.frequency.value=2460
   this.returns=this.gain(.22,filter)
   for(const [time,pan,level] of [[.104,-.65,.7],[.183,.66,.56],[.29,-.42,.29],[.397,.36,.14]]){
    const delay=c.createDelay(.5),speaker=c.createStereoPanner()
    delay.delayTime.value=time;speaker.pan.value=pan
    filter.connect(delay).connect(speaker).connect(this.gain(level,this.master))
   }
   this.noise=c.createBuffer(1,c.sampleRate*2,c.sampleRate)
   const a=this.noise.getChannelData(0)
   for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
  }
  if(this.context.state==='suspended')void this.context.resume().catch(()=>{})
 }
 mute(muted:boolean){this.muted=muted;this.level()}
 pause(paused:boolean){this.paused=paused;this.level()}
 private level(){
  const c=this.context
  if(c)this.master.gain.setTargetAtTime(this.muted||this.paused?0:mixGain,c.currentTime,.022)
 }
 private envelope(out:Bus,t:number,d:number,v:number,attack=.005){
  const g=this.gain(0,out)
  g.gain.setValueAtTime(.0001,t)
  g.gain.linearRampToValueAtTime(v,t+Math.min(attack,d*.7))
  g.gain.exponentialRampToValueAtTime(.0001,t+d)
  return g
 }
 private tone(out:Bus,t:number,d:number,f:number,end:number,volume:number,type:OscillatorType='sine',attack=.003){
  const osc=this.context!.createOscillator()
  osc.type=type;osc.frequency.setValueAtTime(f,t)
  osc.frequency.exponentialRampToValueAtTime(end,t+d*.84)
  osc.connect(this.envelope(out,t,d,volume,attack))
  osc.start(t);osc.stop(t+d+.01)
 }
 private hiss(out:Bus,t:number,d:number,f:number,v:number,q=.7,attack=.002){
  const c=this.context!,src=c.createBufferSource(),b=c.createBiquadFilter()
  src.buffer=this.noise;src.loop=true;src.playbackRate.value=variation[this.serial%5]
  b.type='bandpass';b.frequency.value=f;b.Q.value=q
  src.connect(b).connect(this.envelope(out,t,d,v,attack))
  src.start(t,Math.random()*1.8);src.stop(t+d+.02)
 }
 private metal(out:Bus,t:number,k:number){
  this.hiss(out,t,.065,2340*k,.18)
  for(const ratio of [1,1.58,2.39])this.tone(out,t,.15,865*k*ratio,857*k*ratio,.025)
 }
 click(){
  if(!this.context||this.muted||this.paused)return
  const t=this.context.currentTime
  this.tone(this.master,t,.075,730*variation[this.serial++%5],450,.08)
  this.hiss(this.master,t,.048,3900,.043)
 }
 private event(sim:Simulation,p:Player,e:Sfx){
  if(e.type==='spawn')return
  const c=this.context!,d=Math.hypot(dist(p,e),p.y-e.y)
  if(d>190||(e.type==='step'&&d>40))return
  const k=variation[this.serial++%5]*(.89+hash(e.name)%23/100)
  const occluded=d>4&&!!(p.inside?!sim.state.zombies.some(z=>z.id===e.id&&z.inside===p.inside):
   !sim.visible({x:p.x,z:p.z,y:p.y+1.58},{x:e.x,z:e.z,y:e.y+1.25},p.roof))
  const t=c.currentTime+d/342
  const speaker=c.createPanner()
  speaker.panningModel='equalpower';speaker.distanceModel='inverse'
  speaker.refDistance=5;speaker.rolloffFactor=.76
  speaker.positionX.value=e.x;speaker.positionY.value=e.y+1.25;speaker.positionZ.value=e.z
  speaker.connect(this.master)
  if(e.type==='shot'||e.type==='blast'||e.type==='crash'||e.type==='growl')speaker.connect(this.returns)
  const bus=this.gain(occluded?.36:1,speaker)
  const b=c.createBiquadFilter()
  b.type='lowpass';b.frequency.value=occluded?580:Math.max(1400,17400-d*112)
  b.connect(bus)
  switch(e.type){
   case 'shot':{
    const w=weapons[e.name]
    if(!w)break
    if(w.kind==='melee'||thrown(w)){
     this.hiss(b,t,.26,420*k,.37,1,.084)
     if(e.name==='Chainsaw')this.tone(b,t,.14,92*k,168*k,.064,'sawtooth')
     else this.tone(b,t,.21,93*k,53*k,.095,'triangle',.036)
    }else if(w.kind==='blast'){
     // A flare cartridge: a hollow pop, then the burning star hissing away.
     this.tone(b,t,.18,240*k,70,.34,'triangle')
     this.hiss(b,t,.09,2100*k,.5)
     this.hiss(b,t+.05,1.1,1150*k,.16,.7,.05)
    }else if(w.kind==='bolt'){
     // A crossbow's prod slaps its stops; a bow string only twangs.
     if(e.name!=='Compound bow')this.metal(b,t,k*1.16)
     this.tone(b,t,.16,345*k,84*k,.18,'triangle')
     this.hiss(b,t,.15,713*k,.28)
    }else{
     const size=e.name==='Double-barrel'?1.3:e.name==='Revolver'?.97:e.name==='Lever-action'?1.06:w.kind==='scope'?1.34:w.kind==='spread'?1.15:e.name==='Pistol'?.74:.91
     this.hiss(b,t,.07,4240*k,.73)
     this.hiss(b,t+.005,.34*size,630*k/size,.91)
     this.hiss(b,t+.034,.49*size,251*k,.39)
     this.tone(b,t,.295*size,193*k/size,42,.52)
     this.metal(b,t+.195,k*1.76)
    }
    break
   }
   case 'drive':{
    if(t<this.nextMotor)break
    this.nextMotor=t+.16
    const f=(43+Math.abs(p.speed)*2.5)*(.87+hash(e.name)%40/100)
    if(['Bike','Kayak','Pedicab'].includes(e.name))this.hiss(b,t,.41,630*k,.096,.6,.075)
    else{
     this.tone(b,t,.49,f,f*1.06,.084,'triangle',.055)
     this.tone(b,t,.43,f*2,f*2.07,.044,'triangle',.06)
     this.hiss(b,t,.36,360*k,.066,.5,.044)
    }
    break
   }
   case 'reload':{
    const d=weapons[e.name]?.reload??1
    this.metal(b,t,k*.68);this.metal(b,t+d*.53,k*.5);this.metal(b,t+d*.87,k*.91)
    this.hiss(b,t+d*.21,d*.43,650*k,.14,.8,.04)
    break
   }
   case 'blast':
   case 'crash':{
    const scale=e.type==='blast'?1:.56
    this.tone(b,t,1.27*scale,114*k,29,.62*scale)
    this.hiss(b,t,.22,2480*k,.69*scale)
    this.hiss(b,t+.02,2.5*scale,189*k,1.48*scale)
    for(let i=0;i<3;i++)this.metal(b,t+(.13+i*.175)*scale,k*(1.1+i*.32))
    break
   }
   case 'growl':
   case 'death':
   case 'hurt':{
    const f=(e.name==='heavy'?62:e.type==='hurt'?145:101)*k
    const len=e.type==='death'?.84:e.type==='growl'?1.24:.36
    this.tone(b,t,len,f,f*.51,.126,'triangle',.075)
    this.tone(b,t+.03,len,f*1.53,f*.76,.047,'sawtooth',.068)
    this.hiss(b,t,len,f*4.01,.46,2.1,.11)
    break
   }
   case 'hit':
    this.hiss(b,t,.18,686*k,.48);this.tone(b,t,.13,139*k,47,.19)
    break
   case 'step':
    this.tone(b,t,.17,107*k,52,.101)
    this.hiss(b,t,.21,e.name==='water'?1530*k:665*k,e.name==='water'?.15:.083)
    break
   case 'enter':
   case 'exit':
    this.hiss(b,t,.38,390*k,.18,.81,.048)
    this.metal(b,t+.14,k*.53)
    this.tone(b,t+.18,.23,133*k,67,.16)
    break
   case 'pickup':
    this.metal(b,t,k);this.metal(b,t+.083,k*1.298)
    break
   case 'win':
    for(const [i,n] of [45,52,57,60,64,69,76].entries())this.tone(b,t+i*.2,3.5,pitch(n),pitch(n),.102,'triangle',.19)
  }
 }
 update(sim:Simulation,p:Player,events:Sfx[]){
  const c=this.context
  if(!c||this.paused||this.muted||c.state!=='running')return
  const l=c.listener,t=c.currentTime
  const fx=Math.sin(p.yaw),fz=-Math.cos(p.yaw)
  if(l.positionX){
   l.positionX.value=p.x;l.positionY.value=p.y+1.57;l.positionZ.value=p.z
   l.forwardX.value=fx;l.forwardY.value=0;l.forwardZ.value=fz
  }else{
   l.setPosition(p.x,p.y+1.57,p.z)
   l.setOrientation(fx,0,fz,0,1,0)
  }
  let voices=0
  for(const e of events){
   if(e.type==='spawn')continue
   if(++voices>18)break
   this.event(sim,p,e)
  }
  const s=sim.state
  if(t>=this.nextAmbient){
   const sec=s.sectors.reduce((a,b)=>dist(p,a)<dist(p,b)?a:b)
   const key=hash(sec.name)
   const night=s.hours%24<6||s.hours%24>19
   const f=(night?410:137)+(key%17)*9
   this.nextAmbient=t+2.3
   this.hiss(this.master,t,8.6,f,p.inside?.021:.067,1,1.72)
   this.hiss(this.master,t+.1,7,f*2.27,.024,.55,1.6)
   if(night&&!p.inside)for(let n=0;n<4;n++)this.tone(this.master,t+n*.174,.126,3310+key%555,3400+key%555,.003,'sine',.027)
   if(!night&&Math.random()<.34)this.tone(this.master,t+.44,4.3,162+key%110,128+key%110,.008,'triangle',1.36)
  }
  if(t<this.nextBeat)return
  let horde=0
  for(const z of s.zombies)if(z.hp>0&&p.inside===z.inside&&dist(z,p)<53)horde++
  const pressure=Math.min(1,horde/12)
  const n=this.beat++,root=[33,33,29,32,33,28,29,26][(n>>3)%8]
  const beat=30/(65+pressure*56)
  this.nextBeat=t+beat
  if(n%4===0){
   const f=pitch(root)
   this.tone(this.master,t,beat*9,f,f*.996,.074,'triangle',.24)
   this.tone(this.master,t+.03,beat*8,f*1.502,f*1.5,.039,'sine',.35)
  }
  if(horde&&n%2===0)this.tone(this.master,t,.31,103,39,.154*pressure)
  if(horde>=4){
   const f=pitch(root+[12,19,24,15,19,24,27,19][n%8])
   this.tone(this.master,t+.027,beat*1.5,f,f*.985,.044*pressure,'triangle',.039)
   this.hiss(this.master,t,.102,n%4===2?1917:4827,.038*pressure)
  }
 }
}

