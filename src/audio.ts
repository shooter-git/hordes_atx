import { balloonName } from './balloon'
import { bomb, rocket } from './balloonKits'
import {blowAt,period,strike,styleOf} from './attacks'
import {cues} from './creatures/cues'
import { howlerTune } from './creatures/howlerMind'
import { dist } from './city'
import { arms, electric, fitted, thermite, thrown, vehicles, type Player, type Pos, type Sfx, type Simulation, type Zombie } from './sim'
import { cycles, horns, stretch } from './horns'
import { kinds, racked } from './reloads'
import { feelOf } from './recoil'
import { follow, layers, takes, voices, type Motor } from './motors'
import bank from './data/sfx.json'
import { clipRate, decodeAudio, handheld } from './device'
import { Ambience, soundscape, gust } from './ambience'
import { Fall } from './fall'
import { grounded, layGround, soft, tread, underfoot, wet, type Footfall } from './footing'
import { lakeside, waterAt } from './waterside'
import { Director, Soundtrack, cleared, enabled as soundtrackOn, lakeLeft } from './soundtrack'

type Bus=AudioNode
type Loop={src:AudioBufferSourceNode,gain:GainNode,speaker:PannerNode,seen:number,key:string,lasts?:number}
// Input trim into the limiter. The two buses below it carry the player's
// separate effects and music levels.
const mixGain=2.2
// The soundtrack keeps playing under the pause menu, this much quieter (about -10 dB).
const pauseDuck=.32
const pitch=(midi:number)=>440*2**((midi-69)/12)
const hash=(s:string)=>[...s].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7)
// A slider position maps to gain on a squared curve so the lower half stays usable.
const taper=(v:number)=>Math.max(0,Math.min(1,v))**2
// More simultaneous clips than this are dropped, quiet events first.
const voiceBudget=28
// Clips the menus use, decoded ahead of the rest.
const menuClips=['ui-click','mag-in','mag-out','pump','shell']
// Long loops most runs never play: 12 MB decoded. A phone decodes them when one
// first starts, a band that comes in a moment later, or a flying machine's motor
// as its pilot walks up.
const rare=new Set(['mariachi','jingle','wing-motor','wing-prop','bells','car-alarm'])
// Recordings that each belong to one vehicle. None is decoded until one that
// needs it is this near (metres), and each is fetched on its own.
const perVehicle=new Set(['motor-idle','motor-run','motor-start'])
const motorRange=70
// Metres within which a zombie's idle growl can be heard.
const growlRange=30
// Metres within which one attacking is heard, and how many may snarl at once.
const attackRange=22,chorus=3
const common=new Set(['shambler','runner','crawler','heavy'])
const blades=new Set(['Machete','Fire axe','Chainsaw'])
const heavySwings=new Set(['Fire axe','Road sign','Sledgehammer','Shovel'])
const pedal=new Set(['Bike','Pedicab','E-scooter'])
const boats=new Set(['Kayak','Pontoon boat'])
const cars=new Set(['Sedan','Pickup','City bus','Police cruiser','State trooper SUV','Fire truck','Golf cart',...electric])
const shotClip:Record<string,string>={
 Pistol:'shot-pistol',Rifle:'shot-rifle',Shotgun:'shot-shotgun','Scoped rifle':'shot-sniper',
 Crossbow:'shot-crossbow','Nail gun':'shot-nail',Revolver:'shot-revolver','Lever-action':'shot-lever',
 'Double-barrel':'shot-shotgun','Compound bow':'shot-crossbow',
}

// Recorded clips (public/sfx, listed in src/data/sfx.json) are decoded once
// after the first click and replayed from memory. Every event costs one
// buffer source, a gain and a panner; engines and ambience are long-lived loops.
export class Sound {
 /** A host's audio context and the node the mix ends at, in place of the speakers. */
 static host?:{context:AudioContext,output:AudioNode}
 context?:AudioContext
 /** Resolves once every clip has been fetched and decoded (or has failed). */
 loaded:Promise<void>=Promise.resolve()
 private master!:GainNode
 private interface!:GainNode
 private uiReady:Promise<void>=Promise.resolve()
 private prefetched=new Map<string,Promise<ArrayBuffer>>()
 private lastHover=0
 private lastSelect=0
 private effects!:GainNode
 /** Flat, and so not there, until something shrieks in your face. */
 private ears!:BiquadFilterNode
 private music!:GainNode
 private returns!:GainNode
 private clips=new Map<string,AudioBuffer[]>()
 private last=new Map<string,number>()
 private loops=new Map<string,Loop>()
 private motors=new Map<string,Motor&{seen:number,since:number,skid:number,top:number,shut:boolean,look:number}>()
 /** Vehicles last seen standing with nobody at the wheel. */
 private parked=new Set<string>()
 private fleet?:Simulation
 private nextFleet=0
 private wind?:Ambience
 private creek?:Ambience
 private ext='.webm'
 private base='./sfx/'
 private muted=false
 private paused=false
 private levels={sfx:.8,music:.6}
 private readonly voices:number[]=[]
 private readonly groups=new WeakMap<Bus,{speaker:PannerNode,pending:number}>()
 private serial=0
 private nextBeat=0
 // When each Gorger may roar again.
 private roared=new Map<string,number>()
 private nextGrowl=0
 // How far into its attack each of the infected was last heard, and when the
 // latest snarls end.
 private attacks=new Map<string,{into:number,seen:number}>()
 private snarls:number[]=[]
 // How each friend is falling, and everybody's last footfall or stroke.
 private falls=new Map<string,Fall>()
 private feet=new Map<string,Footfall>()
 private heardAt=0
 private pass=0
 private nextAmbient=0
 private melee={name:'',t:-9}
 private told={head:-9,kill:-9}
 private beat=0
 // The recorded soundtrack, when it is switched on (src/soundtrack.ts), and its bus.
 private soundtrack?:Soundtrack
 private songs?:GainNode
 private director=new Director()
 private where:'home'|'play'|'result'='home'
 // When the soundtrack next looks at the game for its cue.
 private nextCue=0
 private won=false
 private gain(value:number,out:Bus){
  const g=this.context!.createGain()
  g.gain.value=value;g.connect(out)
  return g
 }
 start(){
  if(!this.context){
   if(!globalThis.AudioContext)return
   const c=this.context=Sound.host?.context??new AudioContext({latencyHint:'interactive'})
   const limit=c.createDynamicsCompressor()
   // A safety ceiling: the clips are already limited, so this only catches pile-ups.
   limit.threshold.value=-4
   limit.knee.value=2
   limit.ratio.value=20
   limit.attack.value=.001
   limit.release.value=.12
   // Coincident blasts can overshoot even during the compressor's 1 ms
   // attack. A stereo output stage bends only peaks above -3.35 dBFS.
   const safety=c.createWaveShaper(),curve=new Float32Array(2049)
   for(let i=0;i<curve.length;i++){
    const x=i/1024-1,a=Math.abs(x)
    curve[i]=a<=.68?x:Math.sign(x)*(.68+.15*Math.tanh((a-.68)/.15))
   }
   safety.curve=curve
   safety.oversample='2x'
   safety.connect(Sound.host?.output??c.destination)
   limit.connect(this.gain(.875,safety))
   this.master=this.gain(this.muted||this.paused?0:mixGain,limit)
   this.ears=c.createBiquadFilter()
   this.ears.type='highshelf';this.ears.frequency.value=700;this.ears.gain.value=0
   this.ears.connect(this.master)
   this.effects=this.gain(taper(this.levels.sfx),this.ears)
   // Menu sounds bypass the pause mute (the pause menu needs them) but follow
   // the Sound switch and the effects level.
   this.interface=this.gain(this.muted?0:taper(this.levels.sfx)*mixGain,limit)
   this.music=this.gain(taper(this.levels.music),this.master)
   // The soundtrack bypasses the pause mute, so the menus and the end of a run
   // have their music; pausing a run ducks it instead.
   if(soundtrackOn()&&'createMediaElementSource' in c){
    if(!this.prefetched.size)this.locate()
    this.songs=this.gain(this.songLevel(),limit)
    this.soundtrack=new Soundtrack(c,this.songs,(import.meta.env?.BASE_URL??'./')+'music/',this.ext)
    this.cue()
   }
   // A few early reflections give gunfire and explosions an outdoor street.
   const filter=c.createBiquadFilter()
   filter.type='lowpass';filter.frequency.value=3200
   this.returns=this.gain(.2,filter)
   for(const [time,pan,level] of [[.104,-.65,.62],[.183,.66,.5],[.29,-.42,.3],[.397,.36,.17],[.61,0,.09]]){
    const delay=c.createDelay(1),speaker=c.createStereoPanner()
    delay.delayTime.value=time;speaker.pan.value=pan
    filter.connect(delay).connect(speaker).connect(this.gain(level,this.effects))
   }
   this.loaded=this.load(c)
  }
  if(this.context.state==='suspended')void this.context.resume().catch(()=>{})
 }
 private locate(){
  const probe=globalThis.Audio?new Audio():undefined
  // Prefer the smaller Opus bank; a browser that cannot decode it switches to MP3.
  this.ext=probe?.canPlayType('audio/webm; codecs="opus"')?'.webm':'.mp3'
  this.base=(import.meta.env?.BASE_URL??'./')+'sfx/'
 }
 /** Downloads the menu clips before the first click, so that click is heard. */
 prefetch(){
  this.locate()
  for(const [key,count] of Object.entries(bank as Record<string,number>)){
   if(!menuClips.includes(key))continue
   for(let i=1;i<=count;i++){
    const name=key+(count>1?'-'+i:'')
    const bytes=fetch(this.base+name+this.ext).then(r=>r.ok?r.arrayBuffer():Promise.reject(Error(r.statusText)))
    bytes.catch(()=>{})
    this.prefetched.set(name,bytes)
   }
  }
 }
 private async load(c:AudioContext){
  if(!this.prefetched.size)this.locate()
  const prefetchedExt=this.ext
  this.get=async(name:string)=>{
   const early=this.ext===prefetchedExt&&this.prefetched.get(name)
   this.prefetched.delete(name)
   const bytes=early?await early.catch(()=>fetch(this.base+name+this.ext).then(r=>r.arrayBuffer())):
    await fetch(this.base+name+this.ext).then(r=>r.ok?r.arrayBuffer():Promise.reject(Error(r.statusText)))
   return decodeAudio(c,bytes,clipRate)
  }
  // What there is to walk on. Without it every step is on pavement.
  void fetch((import.meta.env?.BASE_URL??'./')+'data/ground.bin').then(r=>r.ok?r.arrayBuffer():Promise.reject(Error(r.statusText))).then(layGround).catch(()=>{})
  // Long beds stream from their files instead of sitting decoded in memory.
  // Menu clips decode first so the click that started sound can be heard.
  const all=Object.keys(bank).filter(key=>!key.startsWith('ambience-')&&!perVehicle.has(key)&&!(handheld&&rare.has(key)))
  const fill=async(key:string)=>{this.clips.set(key,[]);await this.fill(key,this.clips.get(key)!)}
  this.uiReady=Promise.all(all.filter(key=>menuClips.includes(key)).map(fill)).then(()=>{})
  await this.uiReady
  await Promise.all(all.filter(key=>!menuClips.includes(key)).map(fill))
 }
 private get?:(name:string)=>Promise<AudioBuffer>
 private async fill(key:string,set:AudioBuffer[]){
  const get=this.get!,count=(bank as Record<string,number>)[key]??1
  for(let i=1;i<=count;i++){
   // One take of a group is named with a hash: motor-run#3.
   const name=key.includes('#')?key.replace('#','-'):key+(count>1?'-'+i:'')
   // Several parallel Opus requests may fail in the same decode batch.
   // Each must retry its own MP3 even if another has changed the default.
   const requested=this.ext
   try{set.push(await get(name))}
   catch{
    if(requested==='.mp3')continue
    this.ext='.mp3'
    try{set.push(await get(name))}catch{/* a missing clip leaves that event quieter, never broken */}
   }
  }
 }
 /** Decodes a phone's rare clips, all of a kind before the first is heard, or one vehicle's take. */
 private fetching=new Set<string>()
 private async late(key:string){
  if(!this.get||this.fetching.has(key))return
  this.fetching.add(key)
  const set:AudioBuffer[]=[]
  await this.fill(key,set)
  if(set.length)this.clips.set(key,set)
  // Out of reach for now: ask again in a while.
  else setTimeout(()=>this.fetching.delete(key),5000)
 }
 mute(muted:boolean){this.muted=muted;this.level()}
 pause(paused:boolean){this.paused=paused;this.level()}
 volumes(sfx:number,music:number){
  this.levels={sfx,music}
  const c=this.context
  if(!c)return
  this.effects.gain.setTargetAtTime(taper(sfx),c.currentTime,.03)
  if(!this.muted)this.interface.gain.setTargetAtTime(taper(sfx)*mixGain,c.currentTime,.03)
  this.music.gain.setTargetAtTime(taper(music),c.currentTime,.03)
  this.songs?.gain.setTargetAtTime(this.songLevel(),c.currentTime,.03)
 }
 /** Tells the soundtrack where the player is: the home menus, a run, or its result. */
 scene(where:'home'|'play'|'result',won=false){
  this.where=where;this.won=won
  this.level()
  this.cue()
 }
 private cue(){
  // During a run update() picks the cue from the game.
  if(this.where==='home')this.soundtrack?.want('menu')
  if(this.where==='result')this.soundtrack?.want(this.won?'won':'lost')
 }
 private songLevel(){
  return this.muted?0:taper(this.levels.music)*mixGain*(this.paused&&this.where==='play'?pauseDuck:1)
 }
 private level(){
  const c=this.context
  if(!c)return
  const silent=this.muted||this.paused
  this.master.gain.setTargetAtTime(silent?0:mixGain,c.currentTime,.022)
  this.interface.gain.setTargetAtTime(this.muted?0:taper(this.levels.sfx)*mixGain,c.currentTime,.022)
  this.songs?.gain.setTargetAtTime(this.songLevel(),c.currentTime,.15)
  this.wind?.silence(silent)
  this.creek?.silence(silent)
 }
 private ready(key:string){if((key.includes('#')||handheld&&rare.has(key))&&!this.clips.has(key))void this.late(key)}
 private pick(key:string){
  const set=this.clips.get(key)
  if(!set)this.ready(key)
  if(!set?.length)return
  // Round-robin with a random start so repeats never come back to back.
  const n=((this.last.get(key)??Math.floor(Math.random()*set.length))+1)%set.length
  this.last.set(key,n)
  return set[n]
 }
 /** Plays one clip. Returns false when the clip is missing or the voice budget is spent. */
 private play(key:string,out:Bus,t:number,volume=1,rate=1,important=false){
  // Use the audio clock. A suspended tab can delay onended callbacks,
  // and offline rendering schedules the whole scene before playing it.
  const now=this.context!.currentTime
  for(let i=this.voices.length-1;i>=0;i--)if(this.voices[i]<=now)this.voices.splice(i,1)
  if(this.voices.length>=voiceBudget&&!important)return false
  const buffer=this.pick(key)
  if(!buffer)return false
  const c=this.context!,src=c.createBufferSource(),g=c.createGain()
  src.buffer=buffer
  src.playbackRate.value=rate*(.95+Math.random()*.1)
  g.gain.value=volume
  src.connect(g).connect(out)
  const start=Math.max(t,now),group=this.groups.get(out)
  if(group)group.pending++
  this.voices.push(start+buffer.duration/src.playbackRate.value)
  src.onended=()=>{
   g.disconnect()
   if(group&&--group.pending===0)group.speaker.disconnect()
  }
  src.start(start)
  return true
 }
 /** As play(), for what is heard through the ground it falls on (src/footing.ts). */
 private land(sim:Simulation,key:string,at:Pos,out:Bus,t:number,volume:number,rate=1,important=false){
  const [on,gain,speed]=grounded(sim,key,at)
  return gain>0&&this.play(on,out,t,volume*gain,rate*speed,important)
 }
 private tread(sim:Simulation,e:Sfx,out:Bus,t:number,volume:number){
  const last=this.feet.get(e.id),now=tread(sim,e,last),swims=now.sole==='paddle'
  // A swimmer strokes; the run still counts their steps. And nobody steps as they land.
  if(t-(last?.t??-9)<(swims?.85:.12))return false
  this.feet.set(e.id,{t,...now})
  return this.play(now.sole,out,t,volume*(swims?1.1:1),swims?.92:1)
 }
 private touchdown(sim:Simulation,at:Player,out:Bus,t:number,g:number){
  const sole=underfoot(sim,at)
  this.feet.set(at.id,{t,sole})
  if(wet(sole)){this.play('step-water',out,t,sole==='step-wet'?.5*g:g,.72);return}
  this.play(sole,out,t,.5*g,sole==='step'?.8:.86)
  this.play('body-fall',out,t,(soft(sole)?.15:.22)*g,1.3)
 }
 // `take`: this recording of the group, and round what stretch of it (seconds).
 private loop(key:string,out:Bus,volume:number,take?:{n:number,cycle:number}){
  const buffer=take?this.clips.get(key)?.[take.n-1]:this.pick(key)
  if(!buffer)return
  const c=this.context!,src=c.createBufferSource(),gain=this.gain(0,out)
  src.buffer=buffer;src.loop=true
  if(take)[src.loopStart,src.loopEnd]=stretch(buffer.duration,take.cycle)
  src.connect(gain)
  src.start(c.currentTime,take?src.loopStart:Math.random()*buffer.duration)
  gain.gain.setTargetAtTime(volume,c.currentTime,.15)
  return {src,gain}
 }
 /**
  * Menu feedback: a light tick when focus moves, and the gun's own action for
  * choices. Selecting a game racks the shotgun; going back drops the magazine.
  */
 ui(kind:'hover'|'select'|'back'|'start'){
  const c=this.context
  if(!c||this.muted)return
  const now=performance.now()
  if(kind==='hover'){
   // A click also focuses its button; that focus should not tick.
   if(now-this.lastHover<70||now-this.lastSelect<200)return
   this.lastHover=now
  }else this.lastSelect=now
  void this.uiReady.then(()=>{
   const t=c.currentTime,out=this.interface
   if(kind==='hover')this.play('ui-click',out,t,.28,1.3,true)
   else if(kind==='select'){
    this.play('ui-click',out,t,.45,1,true)
    this.play('mag-in',out,t+.01,.3,1.15,true)
   }else if(kind==='back')this.play('mag-out',out,t,.4,1.1,true)
   else{
    this.play('pump',out,t,.55,1,true)
    this.play('shell',out,t+.05,.2,1.2,true)
   }
  })
 }
 private speaker(e:Pos,reflect:boolean){
  const c=this.context!,speaker=c.createPanner()
  speaker.panningModel='equalpower';speaker.distanceModel='inverse'
  speaker.refDistance=5;speaker.rolloffFactor=.8
  speaker.positionX.value=e.x;speaker.positionY.value=e.y+1.25;speaker.positionZ.value=e.z
  speaker.connect(this.effects)
  if(reflect)speaker.connect(this.returns)
  return speaker
 }
 private event(sim:Simulation,p:Player,e:Sfx,mine:boolean){
  const c=this.context!,d=Math.hypot(dist(p,e),p.y-e.y)
  // Bells carry further than anything else in the city.
  if(d>(e.type==='lure'&&e.name==='bells'?560:e.type==='howl'?320:220)||(e.type==='step'&&d>40)||(e.type==='growl'&&d>growlRange))return
  const occluded=d>4&&!!(p.inside?!sim.state.zombies.some(z=>z.id===e.id&&z.inside===p.inside):
   !sim.visible({x:p.x,z:p.z,y:p.y+1.58},{x:e.x,z:e.z,y:e.y+1.25},p.roof))
  const t=c.currentTime+d/342
  // With somebody in a room, or beside them there, is a floor.
  const at=sim.state.players?.[e.id]?.inside??(occluded?'':p.inside)?{...e,inside:'room'}:e
  if(e.type==='drive'){
   // The pilot's engine and slipstream follow the controls each frame.
   if(e.id!=='paramotor'||e.id!==p.vehicle)this.drive(sim,e,occluded)
   return
  }
  const loud=e.type==='shot'&&!['melee','throw','blast'].includes(arms(e.name)?.kind??'')||e.type==='blast'||e.type==='crash'
  const speaker=this.speaker(e,loud||e.type==='growl')
  const b=c.createBiquadFilter()
  b.type='lowpass';b.frequency.value=occluded?650:Math.max(2200,19000-d*95)
  b.connect(this.gain(occluded?.4:1,speaker))
  // Several staggered layers may share this event's filter and panner.
  // Release it after the last scheduled sample, even across a pause.
  const group={speaker,pending:0}
  this.groups.set(b,group)
  switch(e.type){
   case 'shot':{
    const w=arms(e.name)
    if(!w)break
    if(w.kind==='melee'){
     this.melee={name:e.name,t}
     if(e.name==='Chainsaw'){this.hold(e,'chainsaw','saw:'+e.id,.5,1,occluded)}
     // The air moves as the head comes round, a little before it lands.
     else this.play('swing',b,t+feelOf(e.name).contact*.55,.7,heavySwings.has(e.name)?.85:1,mine)
    }else if(thrown(w)){
     this.play('swing',b,t+feelOf(e.name).contact*.6,.5,.72,mine)
    }else if(w.kind==='blast'){
     // A flare cartridge: a hollow pop, then the burning star.
     this.play('fireworks',b,t,.6,.7,true)
     this.play('fire',b,t+.05,.35,1.3)
    }else{
     this.play(shotClip[e.name]??'shot-rifle',b,t,1,e.name==='Double-barrel'?.9:1,true)
     // Pump, bolt and lever weapons cycle their action after each shot.
     if(e.name==='Shotgun')this.play('pump',b,t+.24,1,1,mine)
     if(e.name==='Scoped rifle')this.play('bolt',b,t+.36,.55,1,mine)
     if(e.name==='Lever-action')this.play('rack',b,t+.2,.55,.85,mine)
    }
    break
   }
   case 'reload':{
    // A payload selector click, and a grenade leaving the rack.
    if(e.name==='Payload'){this.play('bolt',b,t,.3,1.45,mine);break}
    // A pilot's brake toggles, one after the other, onto their keepers and off,
    // with the gun's holster before or after.
    if(e.name==='Unclip'||e.name==='Clip'){
     const out=e.name==='Unclip'
     this.play('swing',b,t+(out?.45:0),.1,.55)
     for(const at of out?[.27,.36]:[.46,.54])this.play('bolt',b,t+at,.16,1.9)
     break
    }
    if(e.name===thermite||e.name===bomb){this.play('bolt',b,t,.55,.75,mine);break}
    // Each sound falls on the beat the hands play it (see reloads.ts). An
    // empty gun also has its action worked; one with a round left does not.
    const r=arms(e.name)?.reload??1
    const item=sim.state.players[e.id]?.gear.find(a=>a.name===e.name),empty=!item?.ammo
    const kind=kinds[e.name]
    if(e.name==='Ammo')this.play('pickup',b,t,.55,.9,mine)
    else if(kind==='gate')this.play('shell',b,t+r*.52,.5,1.05)
    else if(kind==='break'||kind==='single'){
     this.play('bolt',b,t+r*.1,.5,.75)
     for(const at of kind==='break'?[.37,.56]:[.45])this.play('shell',b,t+r*at,.5,kind==='break'?1:.9)
     this.play('bolt',b,t+r*.85,.6,.7)
    }else if(kind==='cylinder'){
     this.play('bolt',b,t+r*.11,.35,1.3)
     this.play('shell',b,t+r*.54,.5,1.25)
     this.play('rack',b,t+r*.86,.45,1.2)
    }else if(kind==='tube'){
     const n=Math.max(1,Math.min(4,Math.min((arms(e.name)?.mag??4)-(item?.ammo??0),item?.reserve??4)))
     for(let i=0;i<n;i++)this.play('shell',b,t+r*(.1+.68/n*(i+.55)),.5)
     if(empty)this.play('pump',b,t+r*.89,1)
    }else if(kind==='span'||kind==='nock')this.play('bolt',b,t+r*(kind==='span'?.46:.7),kind==='span'?.5:.28,kind==='span'?.8:1.2)
    else{
     this.play('mag-out',b,t+r*.09,.55)
     this.play('mag-in',b,t+r*.545,.6)
     if(kind!=='mag'||empty&&racked(e.name))this.play('rack',b,t+r*.76,.6)
    }
    break
   }
   case 'foley':{
    // The quiet things: sleeves, boots, brass on the street, grit off a wall.
    const g=e.gain??.5,k=e.rate??1
    if(e.name==='cloth')this.play('swing',b,t,.14*g,.55*k)
    else if(e.name==='land')this.touchdown(sim,p,b,t,g)
    else if(e.name==='casing')this.land(sim,'casing',at,b,t,g)
    else if(e.name==='hull')this.land(sim,'casing',at,b,t,g*.7,.6)
    else if(e.name==='crackle')this.play('fireworks',b,t,g,1.12)
    else if(e.name==='strike-glass')this.play('glass',b,t,.4*g,1.3)
    else if(e.name==='strike-metal')this.play('hit-blunt',b,t,.4*g,1.7)
    else if(e.name==='strike-wood')this.play('hit-blunt',b,t,.32*g,1.2)
    else if(e.name==='strike-grass')this.play('step-grass',b,t,.5*g,.7)
    else if(e.name==='strike-water')this.play('step-wet',b,t,.6*g,.8)
    else if(e.name.startsWith('strike-'))this.play('debris',b,t,.26*g,1.5)
    break
   }
   case 'ignite':
    this.play('fire',b,t,e.name==='thermite'?1:.45,e.name==='thermite'?.8:1.25,true)
    break
   case 'flame':
    this.hold(e,'fire-loop','flame:'+e.id,.85,1.6,occluded)
    break
   case 'siren':
    this.hold(e,'siren','siren:'+e.id,.9,1,occluded)
    break
   case 'lure':
    // Recorded loops: an electric fire alarm bell, a church peal, a car alarm.
    // The loudspeaker's tone uses the siren; a road flare hisses.
    // A show in the sky makes its own noise.
    if(e.name==='show')break
    // A bomb on the ground ticks and spits; the rest of a box of fireworks pops.
    if(e.name==='bomb'){this.play('ui-click',b,t,.9,2.4,true);this.hold(e,'fire-loop','lure:'+e.id,.35,2.2,occluded);break}
    if(e.name==='crackers'){if(Math.random()<.6)this.play('fireworks',b,t+Math.random()*.2,.3+.25*Math.random(),1.3+.6*Math.random());break}
    if(e.name==='flare')this.hold(e,'fire-loop','lure:'+e.id,.3,1.9,occluded)
    else this.hold(e,e.name==='car'?'car-alarm':e.name==='speaker'?'siren':e.name,'lure:'+e.id,e.name==='bells'?1:e.name==='alarm'?.8:.7,e.name==='speaker'?.8:1,occluded)
    break
   case 'horn':{
    // One held note, or an air horn's two. It stops soon after it is let go.
    const own=horns[e.name]
    own?.notes.forEach(([n,rate],i)=>this.hold(e,'horn','horn:'+e.id+':'+i,(own.volume??.9)/Math.sqrt(own.notes.length),rate,occluded,{n,cycle:cycles[n-1]}))
    break
   }
   case 'music':
    // Recorded loops: an ice cream truck's Entertainer and a street mariachi band.
    this.hold(e,e.name,'music:'+e.id,e.name==='jingle'?.8:.9,1,occluded)
    break
   case 'water':
   case 'foam':
    // The monitor's rush: the fire loop, sped up into a hiss of spray.
    this.hold(e,'fire-loop','hose:'+e.id,.55,e.type==='water'?2.3:1.8,occluded)
    break
   case 'blast':
    if(e.name==='Molotov'){
     this.play('glass',b,t,.8,1,true)
     this.play('fire',b,t+.05,.9,1,true)
    }else if(e.name==='Fireworks')this.play('fireworks',b,t,1,1,true)
    // A shell bursting: the bang, a duller one under it, then its crackle.
    else if(e.name===rocket){this.play('fireworks',b,t,.9,.8+Math.random()*.25,true);this.play('boom',b,t+.01,.55,1.5)}
    else if(e.name==='Flare gun'){
     this.play('fireworks',b,t,.7,.85,true)
     this.play('fire',b,t+.05,.6,1.2)
    }
    else{
     // A close bang for the crack, a slowed shotgun blast for the body and a
     // far explosion for the rolling tail, all above the range small speakers lose.
     this.play('explosion',b,t,1,1,true)
     this.play('shot-shotgun',b,t+.005,.95,.45,true)
     this.play('boom',b,t+.02,1,.85,true)
     // What comes down after it: the street, or a column of water.
     const under=waterAt(sim,e.x,e.z)
     if(under&&e.y<under.y+2)this.play('step-water',b,t+.12,1,.5,true)
     else{
      this.play('debris',b,t+.3,.6)
      this.play('glass',b,t+.22,.3,.9)
     }
    }
    break
   case 'break':
    // Bins, booths and signs knocked flat; shelters shed glass.
    this.play('crash-scrap',b,t,.42,e.name==='bin'||e.name==='stop'?1.1:.95)
    if(e.name==='shelter')this.play('glass',b,t+.03,.7)
    break
   case 'crash':
    if(e.name==='Breach')this.play('breach',b,t,.8,1,true)
    // Cloth dragged along something, or wicker set down hard.
    else if(e.name==='Cloth'){this.play('swing',b,t,.7,.4);this.play('debris',b,t+.05,.3,.7)}
    else if(e.name===balloonName){this.play('hit-blunt',b,t,.6,.5,true);this.play('debris',b,t+.03,.4,.8)}
    // A canoe rolling over is water and a knock, not bodywork.
    else if(e.name==='Capsized'){this.play('step-water',b,t,1,.6,true);this.play('hit-blunt',b,t,.5,.6)}
    else{
     // How hard, 0 to 1: a scrape along a wall, a dented wing, a wreck. A bus
     // is heavier than a cart and sounds it; what has no bodywork only knocks.
     const hard=e.gain??.7,size=vehicles[e.name]?.r??2,light=size<1.2
     const rate=Math.min(1.25,Math.max(.8,1.24-size*.12))
     if(light||hard<.42)this.play('crash-bump',b,t,.35+hard*.75,rate,true)
     else{
      this.play('crash',b,t,.4+hard*.6,rate,true)
      this.play('crash-bump',b,t,hard*.6,rate*.9)
     }
    }
    break
   case 'growl':{
    // A Gorger's roar and its feeding are heard over the crowd's growling.
    if(e.name==='gorger-roar'){
     // Layer a short tiger snarl over a lower lion call.
     // Limit each Gorger to one call every three seconds.
     if(t<(this.roared.get(e.id)??0))break
     this.roared.set(e.id,t+3)
     this.play('gorger-roar',b,t,1,.8+hash(e.id)%6/100,true)
     this.play('gorger-growl',b,t,.8,.85,true)
     break
    }
    if(e.name==='gorger-eat'){
     this.play('gorger-eat',b,t,.8,.8,true)
     if(Math.random()<.5)this.play('gorger-crunch',b,t+.12+Math.random()*.25,.7,.75)
     break
    }
    // Every zombie growls on a timer wherever it is. Only those close enough
    // to matter are heard, and walls shorten that range further.
    if(t<this.nextGrowl||(occluded&&d>growlRange*.45))break
    this.nextGrowl=t+.8
    // A Gorger has its own guttural voice; the others pitch the common growls.
    if(e.name==='gorger'){this.play('gorger',b,t,.75,.85,true);break}
    const rate=e.name==='heavy'?.78:e.name==='runner'?1.1:e.name==='crawler'?1.05:e.name==='spire'?1.28:e.name==='howler'?1.18:e.name==='brood'?.5:e.name==='drowned'?.85:.95
    this.play('zombie-growl',b,t,.38,rate*(.94+hash(e.id)%12/100))
    break
   }
   case 'death':{
    if(e.name==='gorger'){
     // A deep bellow, slowed, dying away; then its weight hits the street.
     this.play('gorger-death',b,t,1,.6,true)
     this.play('gorger-growl',b,t+.2,.5,.6)
     this.land(sim,'body-fall',at,b,t+1.1,1,.4,true)
     this.land(sim,'body-fall',at,b,t+1.45,.7,.5)
     break
    }
    const rate=e.name==='heavy'?.8:1
    this.play('zombie-death',b,t,.55,rate,d<25)
    this.land(sim,'body-fall',at,b,t+.55,.45,rate)
    break
   }
   case 'hurt':
    // The player is the target; the attacker is beside them.
    if(e.id===p.id)this.play('player-hurt',this.effects,c.currentTime,.5,1,true)
    // An ordinary blow is heard as it lands (below), a fall as the ground.
    if(common.has(e.name)||!e.name)break
    if(e.name==='Landing'||e.name==='Wall'||e.name==='Fall'){if(e.name==='Wall')this.play('body-fall',b,t,.6,.9,true);else this.land(sim,'body-fall',at,b,t,.6,.9,true);break}
    if(e.name==='Blast'||e.name==='drowning')break
    // A Gorger's blow lands with a snap of bone.
    if(e.name==='gorger'){this.play('gorger-crunch',b,t,.9,.7,true);this.play('body-fall',b,t,.7,.6,true);break}
    this.play('zombie-attack',b,t,.45,e.name==='heavy'?.82:1,true)
    break
   case 'blow':{
    // Claws and teeth arriving: in flesh, on bodywork, or on nothing.
    const m=sim.state.zombies.find(z=>z.id===e.id),heavy=m?.kind==='heavy'
    if(d>attackRange)break
    if(e.name==='hit'){
     this.play('zombie-maul',b,t,heavy?.9:.75,heavy?.78:1,true)
     this.play('hit-blunt',b,t,heavy?.8:.35,heavy?.62:.9,true)
     if(!heavy)this.play('zombie-attack',b,t+.05,.3)
    }else if(e.name==='car')this.play('crash-bump',b,t,heavy?.65:.35,heavy?.8:1.15,d<8)
    else{
     // Its jaws shut on the air.
     this.play('zombie-snap',b,t+.02,.6,heavy?.75:1,d<4)
     if(heavy)this.play('body-fall',b,t+.04,.35,.8)
    }
    break
   }
   case 'hit':{
    if(e.name==='blast')break
    const swung=t-this.melee.t<.6
    const key=e.name==='ram'?'hit-blunt':swung?(blades.has(this.melee.name)?'hit-blade':'hit-blunt'):'hit-flesh'
    this.play(key,b,t,swung||e.name==='ram'?.7:.45,1,d<25)
    // The player's own: bone for a head, and a short dry crack for a kill,
    // once however many a shell brings down.
    if(e.by===p.id&&e.name!=='ram'){
     if(e.name==='head'&&t-this.told.head>.06){this.told.head=t;this.play('gorger-crunch',b,t,.36,1.5)}
     if(e.kill&&t-this.told.kill>.06){this.told.kill=t;this.play('beast-crack',b,t+.015,.34,1.3)}
    }
    break
   }
   case 'shove':{
    // Breath and cloth, and the thump of whoever is in the way.
    this.play('swing',b,t,.45,.7,mine)
    if(e.name!=='miss'){
     this.play('hit-blunt',b,t+.07,e.name==='heavy'?.5:.32,e.name==='heavy'?.55:.75,mine)
     this.play('step',b,t+.16,.4,.7)
    }
    break
   }
   case 'step':
    // A Gorger's tread lands like a dropped body.
    if(e.name==='gorger'){this.land(sim,'body-fall',at,b,t,.8,.55,true);break}
    this.tread(sim,at,b,t,mine?.26:.34)
    break
   case 'brood':
    // A wet tearing as a crawler slides out of its caul.
    this.play('hit-flesh',b,t,.8,.55,true)
    this.play('body-fall',b,t+.25,.6,.7)
    break
   case 'beast':
    // A creature's own noises: recordings already here, layered in src/creatures/cues.ts.
    for(const [key,gain,rate,after=0] of cues[e.name]?.sounds??[])this.land(sim,key,at,b,t+after,gain,rate*(.97+Math.random()*.06),true)
    // A Howler's shriek close to: the street goes dull, then comes back. Quieter, never louder.
    if(e.name==='howler-shriek'&&Math.hypot(e.x-p.x,e.z-p.z)<howlerTune.shriek.reach&&!p.vehicle&&!p.inside){
     const g=this.ears.gain
     g.cancelScheduledValues(t);g.setValueAtTime(g.value,t)
     g.linearRampToValueAtTime(-24,t+.35)
     g.setValueAtTime(-24,t+howlerTune.shriek.seconds*.4)
     g.linearRampToValueAtTime(0,t+howlerTune.shriek.seconds)
    }
    break
   case 'howl':
    this.play('howl',b,t,1,.92+hash(e.id)%10/100,true)
    break
   case 'enter':
   case 'exit':{
    if(e.name==='Paramotor')this.play('pickup',b,t,.3,.95)
    else if(e.name===balloonName){this.land(sim,'step',e,b,t,.45,.8);this.play('hit-blunt',b,t+.12,.14,.6)}
    // A hull knocks under whoever steps aboard.
    else if(boats.has(e.name)&&e.type==='enter')this.play('step-wood',b,t,.45,.7)
    else if(pedal.has(e.name)||boats.has(e.name))this.land(sim,'step',at,b,t,.4)
    else if(cars.has(e.name))this.play('car-door',b,t+(e.type==='exit'?.15:.3),.6)
    else this.play('door',b,t,.6)
    break
   }
   case 'pickup':
    // Switching weapons racks the action; loose items rattle.
    if(arms(e.name)&&arms(e.name)!.kind!=='melee')this.play('rack',b,t,.4,1.1,mine)
    else this.play('pickup',b,t,.5,1,mine)
    break
   case 'win':{
    if(this.soundtrack?.ready)break
    const m=this.music
    for(const [i,n] of [45,52,57,60,64,69,76].entries())this.tone(m,t+i*.2,3.5,pitch(n),.1)
   }
  }
  if(!group.pending)speaker.disconnect()
 }
 // The snarl as one of them winds up and the rush of its arm as it strikes. Both
 // come from how far along its attack is, not from an event, so a friend's page
 // makes them at the moment it shows them.
 private menace(sim:Simulation,p:Player,t:number){
  const pass=++this.pass,from:{z:Zombie,d:number,warn:boolean}[]=[]
  for(const z of sim.active??sim.state.zombies){
   if(!z.attack||z.hp<=0||z.climb||z.meal||z.inside!==p.inside||!common.has(z.kind))continue
   const d=Math.hypot(z.x-p.x,z.y-p.y,z.z-p.z)
   if(d>attackRange)continue
   const into=period(z.kind)-z.attack,swings=blowAt(z)-strike[styleOf(z)]-.03
   let was=this.attacks.get(z.id)
   if(!was||into<was.into-.05){
    if(into<.3)from.push({z,d,warn:true})
    this.attacks.set(z.id,was={into:-1,seen:pass})
   }
   if(was.into<swings&&into>=swings&&into<swings+.25)from.push({z,d,warn:false})
   was.into=into;was.seen=pass
  }
  for(const [id,a] of this.attacks)if(a.seen!==pass)this.attacks.delete(id)
  if(!from.length)return
  // The nearest first: a crowd is a few voices, not a wall of noise.
  from.sort((a,b)=>a.d-b.d)
  this.snarls=this.snarls.filter(end=>end>t)
  for(const {z,d,warn} of from){
   if(warn&&this.snarls.length>=chorus)continue
   const out=this.speaker(z,false),group={speaker:out,pending:0}
   this.groups.set(out,group)
   // Loudest from where the player isn't looking.
   const ahead=((z.x-p.x)*Math.sin(p.yaw)-(z.z-p.z)*Math.cos(p.yaw))/Math.max(d,.1)
   const near=d<3.5,loud=ahead<.35?1.35:1,own=.93+hash(z.id)%15/100
   if(!warn)this.play('swing',out,t,.6*loud,z.kind==='heavy'?.66:z.kind==='runner'?1.2:z.kind==='crawler'?1.05:.92,near)
   else{
    this.snarls.push(t+.45)
    if(z.kind==='heavy'){
     this.play('zombie-heave',out,t,.95*loud,.8*own,near)
     this.play('zombie-snarl',out,t+.12,.3*loud,.66*own)
    }else this.play('zombie-snarl',out,t,.62*loud,own*(z.mother?1.45:z.kind==='runner'?1.22:z.kind==='crawler'?1.08:.96),near)
   }
   if(!group.pending)out.disconnect()
  }
 }
 private drive(sim:Simulation,e:Sfx,occluded:boolean){
  const v=sim.state.vehicles.find(a=>a.id===e.id)
  if(e.name==='Kayak'){
   if(this.serial++%3===0)this.play('paddle',this.speaker(e,false),this.context!.currentTime,.4)
   return
  }
  if(v?.wing)this.propulsion(e,e.id,v.wing.throttle,occluded)
 }
 // Engines follow the vehicles themselves rather than events, so one idles
 // while its driver waits, and everyone in a shared game hears the same.
 private traffic(sim:Simulation,p:Player,t:number){
  if(this.fleet!==sim){this.fleet=sim;this.motors.clear();this.parked.clear();this.nextFleet=0}
  const look=t>=this.nextFleet
  if(look)this.nextFleet=t+.5
  for(const v of sim.state.vehicles){
   const voice=voices[v.name]
   if(!voice)continue
   const on=v.hp>0&&(v.air?!v.air.landed:!!v.driver||v.runaway!==undefined)&&!fitted(v,'silencer')
   if(!on&&!look)continue
   const d=dist(v,p)
   if(d>(on?220:motorRange))continue
   if(look)for(const key of takes(voice))this.ready(key)
   if(on)this.motor(sim,p,v,d,t)
   else this.parked.add(v.id)
  }
  for(const [id,m] of this.motors)if(t-m.seen>.5)this.motors.delete(id)
 }
 private motor(sim:Simulation,p:Player,v:Simulation['state']['vehicles'][number],d:number,t:number){
  const voice=voices[v.name],spec=vehicles[v.name],speed=Math.abs(v.speed)
  let m=this.motors.get(v.id)
  const once=(key:string,volume:number,rate:number,occluded:boolean)=>{
   const out=this.speaker(v,false),group={speaker:out,pending:0}
   this.groups.set(out,group)
   if(!this.play(key,out,t,volume*(occluded?.45:1),rate,v.id===p.vehicle))out.disconnect()
  }
  if(!m){
   // Only one seen parked is being started: another has merely come into earshot.
   m={speed,load:0,gear:0,seen:t,since:this.parked.delete(v.id)?t:-1,skid:0,top:0,shut:false,look:0}
   this.motors.set(v.id,m)
   if(voice.start&&m.since>=0)once('motor-start#'+voice.start[0],.42,voice.start[1],false)
  }
  if(t>=m.look){
   m.look=t+.2
   m.shut=d>4&&(!!p.inside||!sim.visible({x:p.x,z:p.z,y:p.y+1.58},{x:v.x,z:v.z,y:v.y+1.25},p.roof))
  }
  const was=m.speed,dt=Math.min(.25,t-m.seen)
  if(dt>0){
   follow(m,voice,speed,spec.speed,spec.accel,dt)
   m.seen=t
   m.top=Math.max(speed,m.top-dt*4)
   // The brake sheds several times a car's speed each second. Letting off never
   // sheds even one and a half, however fast it goes, and a wall takes most of
   // it at once. A friend's speed arrives in tenths of a second.
   const shed=(was-speed)/dt
   if(voice.skid&&was>9&&shed>was*2.5&&speed>was*.4&&dt<.2&&t>m.skid){
    m.skid=t+1.6
    // Tyres howl on a street. Off it they plough.
    const off=soft(underfoot(sim,v))
    once(off?'step-gravel':'skid',Math.min(.5,.16+was/90),off?.55:1,m.shut)
   }
   if(speed<.4&&m.top>3){m.top=0;if(voice.air)once('air-brake',.34,voice.air,m.shut)}
  }
  // The starter turns before the engine catches.
  const woken=voice.start&&m.since>=0?Math.min(1,Math.max(0,(t-m.since-.7)/.9)):1
  const {idle,run}=layers(m,voice,spec.speed)
  for(const [part,layer] of [['idle',idle],['run',run]] as const){
   const id=part+':'+v.id
   if(layer&&this.clips.get(layer.key)?.length)this.hold(v,layer.key,id,layer.volume*woken,layer.rate,m.shut)
   else if(!layer)this.stop(id)
  }
 }
 // A second of electric drive, made rather than recorded: a few whole-number
 // partials of the motor, so the loop closes, over filtered tyre noise.
 private synthesize(){
  if(this.clips.has('whine'))return
  const c=this.context!,n=c.sampleRate,b=c.createBuffer(1,n,n),d=b.getChannelData(0)
  let low=0,seed=7
  for(let i=0;i<n;i++){
   const t=i/n*2*Math.PI
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   low+=(seed/2147483648-1-low)*.12
   // Fade the noise's ends together, or it would tick once a turn.
   const fade=Math.min(1,i/2000,(n-i)/2000)
   d[i]=(.30*Math.sin(t*312)+.16*Math.sin(t*624+.6)+.10*Math.sin(t*1248)+.05*Math.sin(t*2496))*(1+.12*Math.sin(t*7))*.5+low*.55*fade
  }
  this.clips.set('whine',[b])
 }
 private propulsion(e:Pos,id:string,power:number,occluded:boolean){
  const prop='prop:'+id
  if(power<=0){this.stop(id);this.stop(prop);return}
  // Thrust rises roughly as shaft speed squared. The field recordings
  // already contain the small pitch movements of a loaded engine.
  const spin=Math.sqrt(power),rate=.44+.56*spin
  this.hold(e,'wing-motor',id,.55*spin,rate,occluded)
  this.hold(e,'wing-prop',prop,.44*power,rate,occluded)
 }
 /** Starts or refreshes a positioned loop that fades out once its events stop arriving. */
 private hold(e:Pos,key:string,id:string,volume:number,rate:number,occluded:boolean,take?:{n:number,cycle:number}){
  const c=this.context!,t=c.currentTime
  let l=this.loops.get(id)
  if(!l||l.key!==key){
   if(l)this.stop(id)
   const speaker=this.speaker(e,false),made=this.loop(key,speaker,0,take)
   if(!made){speaker.disconnect();return}
   l={...made,speaker,seen:0,key}
   this.loops.set(id,l)
  }
  l.seen=t;l.lasts=take?.3:.5
  l.speaker.positionX.setTargetAtTime(e.x,t,.05)
  l.speaker.positionY.setTargetAtTime(e.y+1,t,.05)
  l.speaker.positionZ.setTargetAtTime(e.z,t,.05)
  l.src.playbackRate.setTargetAtTime(rate,t,.12)
  l.gain.gain.setTargetAtTime(volume*(occluded?.45:1),t,.08)
 }
 private stop(id:string){
  const l=this.loops.get(id)
  if(!l)return
  const t=this.context!.currentTime
  l.gain.gain.setTargetAtTime(0,t,.12)
  l.src.stop(t+.6)
  l.src.onended=()=>{l.gain.disconnect();l.speaker.disconnect()}
  this.loops.delete(id)
 }
 private tone(out:Bus,t:number,d:number,f:number,volume:number){
  const c=this.context!,osc=c.createOscillator(),g=this.gain(0,out)
  osc.type='triangle';osc.frequency.value=f
  g.gain.setValueAtTime(.0001,t)
  g.gain.linearRampToValueAtTime(volume,t+.19)
  g.gain.exponentialRampToValueAtTime(.0001,t+d)
  osc.connect(g);osc.start(t);osc.stop(t+d+.01)
  osc.onended=()=>g.disconnect()
 }
 // A friend's page hears its own knees give; here their fall is seen, not told.
 private friends(sim:Simulation,p:Player,t:number){
  // The clock of the sound moves in lumps, and between two of them nobody has moved.
  const dt=t-this.heardAt
  if(dt<.03)return
  this.heardAt=t
  for(const [id,a] of Object.entries(sim.state.players??{})){
   if(id===p.id||a.vehicle||a.seat||a.rig||a.hp<=0||dist(a,p)>40){this.falls.delete(id);continue}
   let fall=this.falls.get(id)
   if(!fall)this.falls.set(id,fall=new Fall())
   const speed=fall.land(a,dt)
   if(!speed)continue
   const out=this.speaker(a,false),group={speaker:out,pending:0}
   this.groups.set(out,group)
   this.touchdown(sim,a,out,t,Math.min(1,speed*.16))
   if(!group.pending)out.disconnect()
  }
 }
 private ambient(sim:Simulation,p:Player){
  const c=this.context!,t=c.currentTime
  // Offline combat diagnostics render event sounds and the adaptive score.
  if(t<this.nextAmbient||!('createMediaElementSource' in c)||!globalThis.Audio)return
  this.nextAmbient=t+.2
  const mix=soundscape(sim,p)
  this.wind??=new Ambience(c,'ambience-wind',this.base,this.ext,this.effects)
  const blow=gust(c.currentTime)
  this.wind.update(mix.wind*blow.level,mix.cutoff*blow.hz)
  if(mix.creek>0)this.creek??=new Ambience(c,'ambience-creek',this.base,this.ext,this.effects)
  this.creek?.update(mix.creek,mix.clear)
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
  let count=0
  for(const e of events){
   if(e.type==='spawn')continue
   if(++count>24)break
   this.event(sim,p,e,e.id===p.id)
  }
  this.friends(sim,p,t)
  this.menace(sim,p,t)
  this.traffic(sim,p,t)
  // The motor someone may be about to start, or already sits behind.
  for(const v of sim.state.vehicles)if((v.wing||v.bag?.fans)&&(!p.vehicle||p.vehicle===v.id)&&dist(v,p)<40){this.ready('wing-motor');this.ready('wing-prop')}
  if(p.vehicle==='paramotor'){
   const v=sim.state.vehicles.find(v=>v.id===p.vehicle)
   if(v?.wing){
    this.propulsion(p,v.id,v.wing.throttle,false)
    // Unlike drive events, air over the rig continues during an unpowered glide.
    const flow=Math.min(1,Math.abs(v.speed)/12)
    if(flow>.1)this.hold(p,'wing-wind','slipstream',.35*flow*flow,.74+.37*flow,false)
    else this.stop('slipstream')
   }
  }
  // A balloon's burner: the fire itself, over a deeper rush of gas. Between
  // burns there is only the air.
  for(const v of sim.state.vehicles)if(v.bag&&v.bag.flame>.05&&dist(v,p)<260){
   const at={x:v.x,y:v.y+1.6,z:v.z},f=v.bag.flame,shut=!!p.inside
   this.hold(at,'fire-loop','burner:'+v.id,.95*f,1.05+.4*f,shut)
   this.hold(at,'fire-loop','gas:'+v.id,.75*f,2.5,shut)
  }
  // Its steering fans, and the drum of its anchor line running out or in.
  for(const v of sim.state.vehicles)if(v.bag&&dist(v,p)<260){
   const spin=v.bag.fans?.spin??0,a=v.bag.anchor,at={x:v.x,y:v.y+2.6,z:v.z},shut=!!p.inside
   if(spin>.03){
    this.hold(at,'wing-prop','fans:'+v.id,.34*spin,.7+.75*spin,shut)
    this.hold(at,'wing-motor','fan-motor:'+v.id,.2*spin,1.1+.6*spin,shut)
   }
   if(a&&!a.on){this.synthesize();this.hold(at,'whine','drum:'+v.id,.12,a.up?.8:1.35,shut)}
  }
  // The nearest burning ground roars while it lasts.
  let blaze:Pos|undefined,near=70
  if(!p.inside)for(const f of sim.state.fires??[]){const d=Math.hypot(dist(f,p),f.y-p.y);if(d<near){near=d;blaze=f}}
  if(blaze)this.hold(blaze,'fire-loop','blaze',Math.min(.9,4/Math.max(1,near))+.15,.85,false)
  for(const [id,loop] of this.loops)if(t-loop.seen>(loop.lasts??.5))this.stop(id)
  const s=sim.state
  this.ambient(sim,p)
  if(!this.soundtrack?.ready)this.score(s,p,t)
  else if(t>=this.nextCue){
   // Four looks a second are plenty: a change waits for a bar line anyway.
   this.nextCue=t+.25
   const shore=lakeside(sim,p,lakeLeft)
   this.soundtrack.want(this.director.pick(s,p,t,shore,this.soundtrack.has))
   if(this.director.clears(s,p))void this.soundtrack.over(cleared)
  }
 }
 // Generated horde pulse on the music bus while the soundtrack is off.
 private score(s:Simulation['state'],p:Player,t:number){
  if(t<this.nextBeat)return
  let horde=0
  for(const z of s.zombies)if(z.hp>0&&p.inside===z.inside&&dist(z,p)<53)horde++
  const pressure=Math.min(1,horde/12)
  const n=this.beat++,root=[33,33,29,32,33,28,29,26][(n>>3)%8]
  const beat=30/(65+pressure*56)
  this.nextBeat=t+beat
  if(n%4===0)this.tone(this.music,t,beat*9,pitch(root),.07)
  if(horde>=4&&n%2===0)this.tone(this.music,t+.027,beat*1.5,pitch(root+[12,19,24,15,19,24,27,19][n%8]),.04*pressure)
 }
}
