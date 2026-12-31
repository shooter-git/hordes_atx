import { balloonName } from './balloon'
import { bomb, rocket } from './balloonKits'
import {blowAt,period,strike,styleOf} from './attacks'
import {cues} from './creatures/cues'
import { howlerTune } from './creatures/howlerMind'
import { dist } from './city'
import { arms, electric, fitted, thermite, thrown, vehicles, type Player, type Pos, type Sfx, type Simulation, type Zombie } from './sim'
import { cycles, horns, stretch } from './horns'
import { audible, bazooka, launcher, stays } from './launchers'
import { kinds, letGo, racked } from './reloads'
import { feelOf } from './recoil'
import { follow, layers, takes, voices, type Motor } from './motors'
import bank from './data/sfx.json'
import { clipRate, decodeAudio, handheld } from './device'
import { Ambience, soundscape } from './ambience'
import { nerves } from './nerves'
import { Pulse } from './pulse'
import { Fall } from './fall'
import { grounded, layGround, soft, tread, underfoot, wet, type Footfall, type Sole } from './footing'
import { lakeside, waterAt } from './waterside'
import { Director, Soundtrack, cleared, enabled as soundtrackOn, lakeLeft } from './soundtrack'
import { behind, dulled, softer } from './bearings'
import { reachOf } from './hunting'
import { airAt } from './skyMood'
import { reaches, start, Throng, type Call, type How } from './throng'
import { bangs, failing, outageHour } from './gridPower'
import { airborne } from './falls'
import { Rain, thunder, transformer, weather, type Cover } from './weatherSound'

type Bus=AudioNode
type Loop={src:AudioBufferSourceNode,gain:GainNode,tone:BiquadFilterNode,speaker:PannerNode,seen:number,key:string,lasts?:number}
// The filter and panner a sound goes through, kept while it plays so that it
// follows whoever makes it and dulls as the player turns away.
type Group={speaker:PannerNode,pending:number,until?:number}
type Heard={at:Pos,x:number,z:number,hz:number,level:number,firm:boolean,back:number,tone:BiquadFilterNode,gain:GainNode,group:Group,ears:boolean}
// Input trim into the limiter. The two buses below it carry the player's
// separate effects and music levels.
const mixGain=2.2
// What a run is heard through. The quiet sounds between shots count toward the
// average, so this is a little more: it keeps a fight as loud as it was
// (docs/sound.md, "Checking the mix").
const runGain=mixGain*1.12
// What is left of it before the last stage, which bends only what goes over.
const outletGain=.875
// The soundtrack keeps playing under the pause menu, this much quieter (about -10 dB).
const pauseDuck=.32
const pitch=(midi:number)=>440*2**((midi-69)/12)
const hash=(s:string)=>[...s].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7)
// A slider position maps to gain on a squared curve so the lower half stays usable.
const taper=(v:number)=>Math.max(0,Math.min(1,v))**2
type Layer=[key:string,gain:number,rate:number,after?:number,how?:How]
// A rocket leaving a tube on the shoulder, and arriving: made of what is here
// already, each part [clip, gain, rate, seconds after]. The crack, high enough for
// the speaker of a phone, a gun slowed down for the weight of it, the roll, and the
// gas tearing out of the back. The old one is deeper, rings hollow and burns longer.
// Blocks off, only a thump comes over the roofs.
const tubeSound:Record<'fired'|'old'|'struck'|'far',Layer[]>={
 fired:[['shot-lever',2,1.2],['breach',6,1.1,.002],['shot-shotgun',7,.62,.004],['explosion',1.3,1.1],['beast-rush',4,1.1,.006],['boom',2,1,.03],['air-brake',3.6,1.1,.01,{take:1,bend:.55}]],
 old:[['shot-lever',2,.85],['breach',6.5,.7,.002],['shot-shotgun',7,.45,.004],['explosion',1.3,.8],['beast-rush',4,.7,.008],['fireworks',1.2,.55,.01],['boom',2,.75,.03],['air-brake',3,.75,.015,{take:1,bend:.6}]],
 struck:[['explosion',1,1],['explosion',.8,.6,.012],['breach',2.4,.75,.002],['shot-shotgun',1.6,.5,.004],['boom',1.2,.88,.02],['boom',.55,1.3,.09]],
 far:[['boom',.21,.68],['shot-shotgun',.19,.34,.015]],
}
// In metres: how far they are heard, from where on they are only that thump, and
// how slowly each falls off.
const tubeRange={heard:audible,far:110,near:5,thump:90}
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
// On a computer this many voices near the player are placed as a head hears them,
// front from back and not only left from right (HRTF). It comes out louder.
const headVoices=8,headRange=25,headTrim=.66
const common=new Set(['shambler','runner','crawler','heavy'])
// Events the infected make themselves.
const theirs=new Set(['growl','death','blow','beast','step','howl','brood','saw'])
// One who saw a headlamp from far down the street calls out, at most this often (seconds).
const sawEvery=4
const blades=new Set(['Machete','Fire axe','Chainsaw'])
const rainLevel=.5,thunderLevel=1,gridLevel=.8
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
 /** The player's own breath and heart, and the ears of someone close to death. */
 private pulse!:Pulse
 private hushed=0
 private nextCry=0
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
 private away=false
 private outlet?:GainNode
 // What is left of the game while a friend speaks.
 private give?:GainNode
 private given=1
 private levels={sfx:.8,music:.6}
 private readonly voices:{from:number,end:number}[]=[]
 private readonly groups=new WeakMap<Bus,Group>()
 private heard:Heard[]=[]
 private readonly throng=new Throng()
 private nextLook=0
 private streets?:AudioNode
 // Where the song gives way for a moment under a cry (`dip`).
 private under?:GainNode
 private shower?:{rain?:Rain,src?:AudioBufferSourceNode[],gain:GainNode,tone:BiquadFilterNode,dry:number,since:number}
 private over:Cover=''
 private nextThunder=0
 // How far into the failing of the grid it was last looked at (`grid`).
 private failed?:number
 // How quiet the music is, 0 to 1, eased over a few seconds: the wind rises into it.
 private hush=0
 private me?:Player
 // The player's own choices in Settings.
 private steady=false
 private speakers=false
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
 private nextSaw=0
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
   this.outlet=this.gain(outletGain,safety)
   this.give=this.gain(1,this.outlet)
   limit.connect(this.give)
   this.master=this.gain(this.muted||this.paused?0:runGain,limit)
   this.ears=c.createBiquadFilter()
   this.ears.type='highshelf';this.ears.frequency.value=700;this.ears.gain.value=0
   this.pulse=new Pulse(c,this.master,taper(this.levels.sfx),(from,end)=>this.voices.push({from,end}))
   this.ears.connect(this.pulse.street)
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
    this.under=this.gain(1,this.songs)
    this.soundtrack=new Soundtrack(c,this.under,(import.meta.env?.BASE_URL??'./')+'music/',this.ext)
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
   // A head's hearing is a table the browser loads when first asked for, and
   // until it is there such a voice is silent.
   if(!handheld)c.createPanner().panningModel='HRTF'
   this.loaded=this.load(c)
  }
  // Not started yet, or on an iPhone stopped by a call: there it says "interrupted".
  if(this.context.state!=='running'&&!this.away)void this.context.resume().catch(()=>{})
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
 /** A page out of sight is silent, its song too, and works at nothing. A host's sound isn't ours to stop. */
 hide(hidden:boolean){
  this.away=hidden
  const c=this.context,out=this.outlet?.gain
  if(!c||!out||Sound.host)return
  if(!hidden)void c.resume().catch(()=>{})
  out.setTargetAtTime(hidden?0:outletGain,c.currentTime,.04)
  if(hidden)setTimeout(()=>{if(this.away)void c.suspend().catch(()=>{})},220)
 }
 /** Where friends' voices go in (src/friends/voice.ts): heard with the game paused, or its sound off. */
 get booth(){return this.outlet}
 /** How much of the game is to be heard, 0 to 1, while someone speaks: down at once, and back in its own time. */
 giveWay(share:number){
  const c=this.context
  if(!c||!this.give||share===this.given)return
  this.give.gain.setTargetAtTime(share,c.currentTime,share<this.given?.05:.3)
  this.given=share
 }
 mute(muted:boolean){this.muted=muted;this.level()}
 pause(paused:boolean){this.paused=paused;this.level()}
 volumes(sfx:number,music:number){
  this.levels={sfx,music}
  const c=this.context
  if(!c)return
  this.effects.gain.setTargetAtTime(taper(sfx),c.currentTime,.03)
  this.pulse.level(taper(sfx))
  if(!this.muted)this.interface.gain.setTargetAtTime(taper(sfx)*mixGain,c.currentTime,.03)
  this.music.gain.setTargetAtTime(taper(music),c.currentTime,.03)
  this.songs?.gain.setTargetAtTime(this.songLevel(),c.currentTime,.03)
 }
 /** Songs one after another instead of at moments, and loudspeakers instead of headphones. */
 prefer(steady:boolean,speakers:boolean){
  this.steady=this.director.always=steady
  this.speakers=speakers
 }
 /** Tells the soundtrack where the player is: the home menus, a run, or its result. */
 scene(where:'home'|'play'|'result',won=false){
  this.where=where;this.won=won
  this.level()
  this.cue()
 }
 private cue(){
  // During a run update() picks the cue from the game.
  if(this.where!=='play'){this.director=new Director();this.director.always=this.steady}
  if(this.where==='home')this.soundtrack?.want('menu')
  if(this.where==='result')this.soundtrack?.want(this.won?'won':'lost')
 }
 /** How much of a song is to be heard, 0 to 1: none with the music turned down. */
 private get song(){return (this.soundtrack?.level??0)*Math.min(1,this.levels.music*4)}
 private songLevel(){
  return this.muted?0:taper(this.levels.music)*mixGain*(this.where!=='play'?1:(this.paused?pauseDuck:1)*(1-this.hushed))
 }
 private level(){
  const c=this.context
  if(!c)return
  const silent=this.muted||this.paused
  this.master.gain.setTargetAtTime(silent?0:runGain,c.currentTime,.022)
  this.interface.gain.setTargetAtTime(this.muted?0:taper(this.levels.sfx)*mixGain,c.currentTime,.022)
  this.songs?.gain.setTargetAtTime(this.songLevel(),c.currentTime,.15)
  this.wind?.silence(silent)
  this.creek?.silence(silent)
 }
 private ready(key:string){if((key.includes('#')||handheld&&rare.has(key))&&!this.clips.has(key))void this.late(key)}
 private pick(key:string,take?:number){
  const set=this.clips.get(key)
  if(!set)this.ready(key)
  if(!set?.length)return
  if(take!==undefined)return set[take%set.length]
  // Round-robin with a random start so repeats never come back to back.
  const n=((this.last.get(key)??Math.floor(Math.random()*set.length))+1)%set.length
  this.last.set(key,n)
  return set[n]
 }
 /** Plays one clip. Returns false when the clip is missing or the voice budget is spent. */
 private play(key:string,out:Bus,t:number,volume=1,rate=1,important=false,how?:How){
  // Use the audio clock. A suspended tab can delay onended callbacks,
  // and offline rendering schedules the whole scene before playing it.
  const now=this.context!.currentTime
  // One that is only due later takes no voice until then.
  const start=Math.max(t,now)
  let busy=0
  for(let i=this.voices.length-1;i>=0;i--){
   const {from,end}=this.voices[i]
   if(end<=now)this.voices.splice(i,1)
   else if(from<=start&&end>start)busy++
  }
  if(busy>=voiceBudget&&!important)return false
  const buffer=this.pick(key,how?.take)
  if(!buffer)return false
  const c=this.context!,src=c.createBufferSource(),g=c.createGain()
  src.buffer=buffer
  src.playbackRate.value=rate*(.95+Math.random()*.1)
  g.gain.value=volume
  src.connect(g).connect(out)
  const group=this.groups.get(out)
  const from=Math.min(how?.from??0,buffer.duration*.8),part=Math.min(how?.length??Infinity,buffer.duration-from)
  // A pitch that slides is over a little sooner or later: it averages the two.
  const speed=src.playbackRate.value,end=start+part/(speed*(1+(how?.bend??1))/2)
  if(how?.bend){
   src.playbackRate.setValueAtTime(speed,start)
   src.playbackRate.linearRampToValueAtTime(speed*how.bend,end)
  }
  if(part<buffer.duration){
   // A stretch out of the middle needs ends of its own.
   const edge=Math.min(.06,(end-start)/4)
   g.gain.setValueAtTime(0,start);g.gain.linearRampToValueAtTime(volume,start+edge)
   g.gain.setValueAtTime(volume,end-edge*1.5);g.gain.linearRampToValueAtTime(0,end)
  }
  if(group){group.pending++;group.until=Math.max(group.until??0,end)}
  this.voices.push({from:start,end})
  src.onended=()=>{
   g.disconnect()
   if(group&&--group.pending===0)group.speaker.disconnect()
  }
  if(part<buffer.duration)src.start(start,from,part);else src.start(start)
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
 /** Struck behind a menu, where the city is not heard: with friends in it a run goes on. */
 struck(){
  const c=this.context
  if(!c||this.muted||c.currentTime<this.nextCry)return
  this.nextCry=c.currentTime+.45
  this.play('hit-blunt',this.interface,c.currentTime,.5,.9,true)
  this.play('player-hurt',this.interface,c.currentTime,.4,1,true)
 }
 private speaker(e:Pos,reflect:boolean,ears=false,ref=5){
  const c=this.context!,speaker=c.createPanner()
  speaker.panningModel=ears?'HRTF':'equalpower';speaker.distanceModel='inverse'
  speaker.refDistance=ref;speaker.rolloffFactor=.8
  speaker.positionX.value=e.x;speaker.positionY.value=e.y+1.25;speaker.positionZ.value=e.z
  speaker.connect(this.effects)
  if(reflect)speaker.connect(this.returns)
  return speaker
 }
 /**
  * Somewhere for a sound to play from: a filter, a level and a panner, followed
  * while it plays. `ears` asks for a head's own hearing, `firm` keeps a warning
  * as loud from behind as from ahead.
  */
 private place(p:Player,e:Pos,hz:number,level:number,o:{reflect?:boolean,ears?:boolean,firm?:boolean,ref?:number}={}){
  const c=this.context!,ears=!!o.ears&&!handheld&&!this.speakers&&this.heard.reduce((n,h)=>n+ +h.ears,0)<headVoices
  const speaker=this.speaker(e,!!o.reflect,ears,o.ref),tone=c.createBiquadFilter(),b=behind(p,e)
  const firm=!!o.firm
  level*=ears?headTrim:1
  const gain=this.gain(level*(firm?1:softer(b)),speaker)
  tone.type='lowpass';tone.frequency.value=dulled(hz,b)
  tone.connect(gain)
  // Several staggered layers may share this filter and panner. They are let go
  // after the last scheduled sample, even across a pause.
  const group:Group={speaker,pending:0}
  this.groups.set(tone,group)
  this.heard.push({at:e,x:e.x,z:e.z,hz,level,firm,back:b,tone,gain,group,ears})
  return {tone,group}
 }
 /** Moves every sound still playing with its maker, and turns it as the player turns. */
 private follow(p:Player,t:number){
  this.heard=this.heard.filter(h=>h.group.pending>0&&(h.group.until??0)>t)
  for(const h of this.heard){
   const b=behind(p,h.at)
   if(Math.abs(b-h.back)>.03){
    h.back=b
    h.tone.frequency.setTargetAtTime(dulled(h.hz,b),t,.05)
    if(!h.firm)h.gain.gain.setTargetAtTime(h.level*softer(b),t,.05)
   }
   if(Math.abs(h.at.x-h.x)+Math.abs(h.at.z-h.z)>.1){
    h.x=h.at.x;h.z=h.at.z
    h.group.speaker.positionX.setTargetAtTime(h.x,t,.05)
    h.group.speaker.positionZ.setTargetAtTime(h.z,t,.05)
   }
  }
 }
 /** The song gives way for a moment. */
 private dip(t:number,hold=.6){
  const g=this.under?.gain
  if(!g)return
  g.cancelScheduledValues(t)
  g.setTargetAtTime(.56,t,.03)
  g.setTargetAtTime(1,t+hold,.25)
 }
 // What a street gives back of something far off: four long echoes that feed one
 // another, each duller than the last, until they run together.
 private distance(){
  if(this.streets)return this.streets
  const c=this.context!,input=c.createGain(),into:DelayNode[]=[],back:GainNode[]=[]
  for(const [i,time] of [.113,.197,.283,.401].entries()){
   const delay=c.createDelay(1),tone=c.createBiquadFilter(),side=c.createStereoPanner()
   delay.delayTime.value=time;tone.type='lowpass';tone.frequency.value=1500;side.pan.value=i%2?.7:-.7
   input.connect(delay).connect(tone)
   // Half of them upside down: all four come round together a second later, and would be heard as one more shot.
   tone.connect(side).connect(this.gain(i<2?.5:-.5,this.effects))
   const g=c.createGain();g.gain.value=.62
   tone.connect(g);into.push(delay);back.push(g)
  }
  back.forEach((g,i)=>g.connect(into[(i+1)%into.length]))
  return this.streets=input
 }
 // One thing one of the infected is heard to do (src/throng.ts).
 private say(sim:Simulation,p:Player,call:Call,t:number){
  const e=call.at,d=Math.hypot(dist(p,e),p.y-e.y),door=call.what==='shop'||call.what==='pound'||call.what==='door'
  const shut=!call.far&&!door&&d>4&&!sim.visible({x:p.x,z:p.z,y:p.y+1.58},{x:e.x,z:e.z,y:e.y+1.25},p.roof)
  const hz=shut?Math.min(call.hz,650):p.inside&&(call.far||door)?Math.min(call.hz,600):call.hz
  const {tone,group}=this.place(p,e,hz,(shut?.5:1)*(call.far?.5:1),{ref:call.ref,reflect:call.what==='notice'||call.what==='growl',ears:!door&&!call.far&&d<headRange,firm:call.what==='breath'})
  if(call.far)group.speaker.connect(this.distance())
  // Their feet sound of the ground they fall on, as everyone's do.
  let sole:Sole|undefined
  if(call.what==='step'){const now=tread(sim,e,this.feet.get(call.id));this.feet.set(call.id,{t,...now});sole=now.sole==='paddle'?'step-water':now.sole}
  for(const [key,gain,rate,after=0,how] of call.layers){
   const [on,level,speed]=!sole?[key,1,1]:key==='step'?[sole,1,1]:grounded(sim,key,e)
   this.play(on,tone,t+call.after+after+d/342,gain*level,rate*speed,!!call.sure,how)
  }
  if(!group.pending)group.speaker.disconnect()
  else if(call.dip)this.dip(t)
  // Its breath is made of the same recordings as the player's own.
  if(call.what==='breath')this.pulse.hold(t+1.8)
 }
 private event(sim:Simulation,p:Player,e:Sfx,mine:boolean){
  // Which of the common ones growls is chosen by who matters (src/throng.ts),
  // but one hauling itself over the edge of your roof always does.
  if(e.type==='growl'&&common.has(e.name)&&!sim.state.zombies.some(m=>m.id===e.id&&m.climb>0))return
  const c=this.context!,d=Math.hypot(dist(p,e),p.y-e.y)
  const tube=(e.type==='shot'||e.type==='blast')&&launcher(e.name),blocks=tube&&d>tubeRange.far
  // Bells carry a long way, and a rocket further than anything else in the city.
  if(d>(tube?tubeRange.heard:e.type==='lure'&&e.name==='bells'?560:e.type==='howl'?320:220)||(e.type==='step'&&d>40)||(e.type==='growl'&&d>growlRange))return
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
  const loud=tube||e.type==='shot'&&!['melee','throw','blast'].includes(arms(e.name)?.kind??'')||e.type==='blast'||e.type==='crash'
  const cue=e.type==='beast'?cues[e.name]:undefined
  const {tone:b,group}=this.place(p,e,blocks?700:occluded?cue?.clear??650:tube?Math.max(700,19000*Math.exp(-d/40)):Math.max(2200,19000-d*95),blocks?1:occluded?cue?.clear||tube?.8:.4:1,{reflect:loud||e.type==='growl',ears:theirs.has(e.type)&&!mine&&d>1&&d<headRange,ref:tube?blocks?tubeRange.thump:tubeRange.near:e.type==='saw'?14:undefined})
  const {speaker}=group
  if(tube&&d>tubeRange.far/2)speaker.connect(this.distance())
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
    }else if(tube){
     this.rocket(b,t,blocks?'far':e.name===bazooka?'old':'fired',mine||blocks?1:.45)
     if(mine&&p.inside)nerves.ring=1
     // A spent one on its way off the shoulder, unless the next is to be heard as well.
     if(w.single&&d<40&&!sim.state.players?.[e.id]?.gear.find(a=>a.name===e.name)?.reserve)this.play('swing',b,t+letGo-.16,.2,.6,mine)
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
    // The switch of a headlamp, and goggles on their hinge.
    if(e.name==='Lamp on'||e.name==='Lamp out'){this.play('ui-click',b,t,.4,e.name==='Lamp on'?1.9:1.7,mine);break}
    if(e.name==='Goggles down'||e.name==='Goggles up'){
     this.play('bolt',b,t,.28,1.25,mine)
     if(e.name==='Goggles down'){
      this.play('bolt',b,t+.26,.3,1.7,mine)
      // Their tubes come up to strength: too faint for anybody but the wearer.
      if(mine){this.synthesize();this.play('tube',b,t+.26,.04,1,true)}
     }
     break
    }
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
    else if(kind==='toss'){
     // One tube away, the next one up, and its sights out.
     this.play('swing',b,t+letGo-stays-.16,.2,.6,mine)
     this.play('swing',b,t+r*.5,.18,.75)
     this.play('hit-blunt',b,t+r*.77,.16,.62)
     this.play('bolt',b,t+r*.86,.5,1.15,mine)
    }else if(kind==='rear'){
     // Off the shoulder, a rocket out of the bag, its nose in at the back, home,
     // the latch over its tail, and up again.
     this.play('swing',b,t+r*.04,.16,.6,mine)
     this.play('pickup',b,t+r*.14,.28,.8)
     this.play('hit-blunt',b,t+r*.34,.2,1.5)
     this.play('mag-out',b,t+r*.37,.4,.5)
     this.play('mag-in',b,t+r*.605,.8,.6,mine)
     this.play('bolt',b,t+r*.7,.6,.9,mine)
     this.play('swing',b,t+r*.84,.16,.65)
     this.play('hit-blunt',b,t+r*.94,.18,.6)
    }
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
    // A spent tube on the ground: hollow, and light for its size.
    else if(e.name==='tube'){this.land(sim,'step-wood',at,b,t,.8*g,1.35*k);this.play('crash-scrap',b,t,.22*g,1.6*k)}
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
    if(tube){
     this.rocket(b,t,blocks?'far':'struck')
     if(blocks)break
     const pool=waterAt(sim,e.x,e.z)
     if(pool&&e.y<pool.y+.4)this.play('step-water',b,t+.1,1,.42,true)
     else{
      this.play('debris',b,t+.2,.8,.85)
      this.play('debris',b,t+.55,.5,1.1)
      this.play('glass',b,t+.24,.35,.9)
     }
    }else if(e.name==='Molotov'){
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
    // The first through a shop's door brings it down; the rest come over what is left of it.
    if(e.name==='Breach'){
     if(this.throng.burst(e.id,e,t)){this.play('breach',b,t,1,.9,true);this.play('glass',b,t+.04,.5,.85,true);this.play('debris',b,t+.2,.4)}
     else{this.play('breach',b,t,.26,1.25);this.play('glass',b,t+.08,.2,1.3)}
    }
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
    // One a bomb has thrown comes down later than one that drops.
    const fell=sim.state.zombies.find(m=>m.id===e.id)?.fell
    this.land(sim,'body-fall',at,b,t+Math.max(.55,fell?airborne(fell):0),.45,rate)
    break
   }
   case 'hurt':
    // The player is the target; the attacker is beside them.
    // In a mauling one cry runs into the next: there is breath for two a second.
    if(e.id===p.id&&c.currentTime>this.nextCry){this.nextCry=c.currentTime+.45;this.play('player-hurt',this.effects,c.currentTime,.5,nerves.blow&&nerves.blow.power>1.5?.9:1,true)}
    // An ordinary blow is heard as it lands (below), a fall as the ground.
    if(common.has(e.name)||!e.name)break
    if(e.name==='Landing'||e.name==='Wall'||e.name==='Fall'){if(e.name==='Wall')this.play('body-fall',b,t,.6,.9,true);else this.land(sim,'body-fall',at,b,t,.6,.9,true);break}
    // The street goes dull after one: a rocket too close, or fired in a room.
    if(e.name==='Blast'){if(e.id===p.id)nerves.ring=1;break}
    if(e.name==='drowning')break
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
    // The front has given way with this: no more beating on it from inside, and nobody after it breaks it again.
    if(e.name==='door-give')this.throng.burst(e.id,e,t)
    for(const [key,gain,rate,after=0] of cue?.sounds??[]){
     if(cue!.loose&&after&&Math.random()<.18)continue
     this.land(sim,key,at,b,t+after*(cue!.loose?.75+.6*Math.random():1),gain,rate*(.97+Math.random()*.06),true)
    }
    if(cue?.over)this.dip(t,cue.over)
    // A Howler's shriek close to: the street goes dull, then comes back. Quieter, never louder.
    if(e.name==='howler-shriek'&&Math.hypot(e.x-p.x,e.z-p.z)<howlerTune.shriek.reach&&!p.vehicle&&!p.inside){
     const g=this.ears.gain
     g.cancelScheduledValues(t);g.setValueAtTime(g.value,t)
     g.linearRampToValueAtTime(-24,t+.35)
     g.setValueAtTime(-24,t+howlerTune.shriek.seconds*.4)
     g.linearRampToValueAtTime(0,t+howlerTune.shriek.seconds)
    }
    break
   case 'saw':{
    // Nearer ones give their own voice already (src/throng.ts).
    const m=d>reaches.notice&&t>=this.nextSaw&&sim.state.zombies.find(z=>z.id===e.id)
    if(!m)break
    this.nextSaw=t+sawEvery
    for(const [key,gain,rate,after=0,how] of start(m,.5))this.play(key,b,t+after,gain,rate,true,how)
    break
   }
   case 'howl':
    this.play('howl',b,t,1,.92+hash(e.id)%10/100,true)
    this.throng.rouse(t);this.dip(t)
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
    // A line of news is read, not heard.
    if(e.id==='news'||e.id==='herd')break
    // Switching weapons racks the action; loose items rattle.
    if(arms(e.name)&&!['melee','imager'].includes(arms(e.name)!.kind))this.play('rack',b,t,.4,1.1,mine)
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
 private rocket(out:Bus,t:number,part:keyof typeof tubeSound,loud=1){
  for(const [key,gain,rate,after=0,how] of tubeSound[part])this.play(key,out,t+after,gain*loud,rate,true,how)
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
   const {tone:out,group}=this.place(p,z,19000,1,{ears:true,firm:true})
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
   if(!group.pending)group.speaker.disconnect()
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
  // What a pair of goggles gives off as it comes on: a thin note that climbs, once.
  const long=Math.round(n*.9),rise=c.createBuffer(1,long,n),r=rise.getChannelData(0)
  for(let i=0,turn=0;i<long;i++){
   const k=i/long
   turn+=2*Math.PI*(1800+2700*k*(2-k))/n
   r[i]=Math.sin(turn)*Math.min(1,k*12)*Math.min(1,(1-k)*2.5)
  }
  this.clips.set('tube',[rise])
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
   const speaker=this.speaker(e,false),tone=c.createBiquadFilter()
   tone.type='lowpass';tone.frequency.value=19000;tone.connect(speaker)
   const made=this.loop(key,tone,0,take)
   if(!made){speaker.disconnect();return}
   l={...made,tone,speaker,seen:0,key}
   this.loops.set(id,l)
  }
  l.seen=t;l.lasts=take?.3:.5
  l.speaker.positionX.setTargetAtTime(e.x,t,.05)
  l.speaker.positionY.setTargetAtTime(e.y+1,t,.05)
  l.speaker.positionZ.setTargetAtTime(e.z,t,.05)
  // Not what you sit in yourself: a bus has its engine behind the driver.
  const own=!!this.me&&'id' in e&&(e.id===this.me.vehicle||e.id===this.me.seat)
  l.tone.frequency.setTargetAtTime(dulled(19000,this.me&&!own?behind(this.me,e):0),t,.06)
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
   const {tone,group}=this.place(p,a,19000,1)
   this.touchdown(sim,a,tone,t,Math.min(1,speed*.16))
   if(!group.pending)group.speaker.disconnect()
  }
 }
 private ambient(sim:Simulation,p:Player){
  const c=this.context!,t=c.currentTime
  // Offline combat diagnostics render event sounds and the adaptive score.
  if(t<this.nextAmbient||!('createMediaElementSource' in c)||!globalThis.Audio)return
  this.nextAmbient=t+.2
  const mix=soundscape(sim,p),s=sim.state,air=weather(airAt(s.skies,s.tick,s.hours),t,p.inside?'walls':'')
  // With no song playing the wind comes up by 10 dB, over a few seconds.
  this.hush+=((this.soundtrack?.ready?1-this.song:0)-this.hush)*.06
  this.wind??=new Ambience(c,'ambience-wind',this.base,this.ext,this.effects)
  // By the lake it stays still, song or none.
  this.wind.update(mix.wind*air.wind*(1+2.2*this.hush*(1-.7*air.rain)*(1-mix.still)),mix.cutoff*air.bright)
  if(mix.creek>0)this.creek??=new Ambience(c,'ambience-creek',this.base,this.ext,this.effects)
  this.creek?.update(mix.creek,mix.clear)
 }
 /** What keeps the rain off a player: nothing, a deck or a roof overhead, a closed car, or walls all round. */
 private cover(sim:Simulation,p:Player):Cover{
  if(p.inside)return 'walls'
  const ride=p.vehicle||p.seat,v=ride?sim.state.vehicles.find(a=>a.id===ride):undefined
  if(v&&cars.has(v.name)&&v.name!=='Golf cart')return 'cabin'
  return sim.support(p.x,p.z,Infinity).y>p.y+2?'deck':''
 }
 /** Whether they sit over a running motor, or under a burner. */
 private motored(sim:Simulation,p:Player){
  const ride=p.vehicle||p.seat,v=ride?sim.state.vehicles.find(a=>a.id===ride):undefined
  if(!v)return false
  if(v.bag)return v.bag.flame>.05||(v.bag.fans?.spin??0)>.1
  if(v.wing)return v.wing.throttle>.1
  return (!!voices[v.name]||!!v.air)&&!fitted(v,'silencer')
 }
 // Rain and far thunder, made when a storm comes and let go some time after it.
 private skies(sim:Simulation,p:Player,t:number){
  const c=this.context!,s=sim.state,air=weather(airAt(s.skies,s.tick,s.hours),t,this.over)
  let w=this.shower
  if(air.rain<.01&&!w)return
  if(!w){
   const tone=c.createBiquadFilter(),gain=this.gain(0,this.effects)
   tone.type='lowpass';tone.frequency.value=air.cut;tone.connect(gain)
   this.shower=w={rain:new Rain(handheld?clipRate:32000,!handheld),gain,tone,dry:0,since:0}
   this.nextThunder=t+8+16*Math.random()
  }
  // Coming into a storm that is already on, it is made sooner.
  for(let i=air.rain>.3?3:1;w.rain&&i>0;i--)if(w.rain.step()){
   const {channels}=w.rain,b=c.createBuffer(channels.length,channels[0].length,handheld?clipRate:32000),{tone}=w
   channels.forEach((d,i)=>b.getChannelData(i).set(d))
   // Twice over at two speeds, so that no ear finds the place where it comes round.
   w.src=[1,.86].map((rate,i)=>{
    const src=c.createBufferSource()
    src.buffer=b;src.loop=true;src.playbackRate.value=rate;src.connect(tone);src.start(t,i*2.3)
    return src
   })
   w.since=t
   w.rain=undefined
  }
  if(w.src)w.gain.gain.setTargetAtTime(air.rain*rainLevel,t,t-w.since<6?2:.8)
  w.tone.frequency.setTargetAtTime(air.cut,t,.3)
  if(air.rain>=.01)w.dry=t
  else if(t-w.dry>12){w.src?.forEach(src=>src.stop(t));w.gain.disconnect();this.shower=undefined;return}
  if(air.rain<.4){this.nextThunder=t+12+20*Math.random();return}
  if(t<this.nextThunder)return
  this.nextThunder=t+28+45*Math.random()
  // Blocks away and overhead: it comes from no doorway.
  const shut=this.over==='walls'
  const from=Math.random()*2*Math.PI,e={x:p.x+Math.sin(from)*300,y:p.y+90,z:p.z-Math.cos(from)*300,yaw:0}
  const {tone,group}=this.place(p,e,shut?200:420,(shut?.55:1)*thunderLevel*(.6+.4*Math.random()),{ref:300})
  group.speaker.connect(this.distance())
  for(const [key,gain,rate,after] of thunder(Math.random))this.play(key,tone,t+after,gain,rate,true)
  if(!group.pending)group.speaker.disconnect()
 }
 // The grid going: transformers out at the edges of the city, from where the sky
 // flashes, each heard a moment after it is seen. The run's own clock brings
 // them on, so a pause holds them as it holds the sky.
 private grid(s:Simulation['state'],p:Player,t:number){
  const since=(s.hours-(s.outage??outageHour))*s.secondsPerHour,was=this.failed??since-.3
  this.failed=since>=0&&since<failing.over?Math.max(since,was):undefined
  if(this.failed===undefined)return
  const shut=!!p.inside
  for(const [at,x,z] of bangs){
   if(at<=was||at>since)continue
   const e={x:p.x+x*300,y:p.y+20,z:p.z+z*300,yaw:0}
   const {tone,group}=this.place(p,e,shut?240:900,(shut?.5:1)*gridLevel,{ref:300})
   group.speaker.connect(this.distance())
   for(const [key,gain,rate,after] of transformer(Math.random))this.play(key,tone,t+.8+after,gain,rate,true)
   if(!group.pending)group.speaker.disconnect()
  }
 }
 update(sim:Simulation,p:Player,events:Sfx[]){
  const c=this.context
  if(!c||this.paused||this.muted||c.state!=='running')return
  const l=c.listener,t=c.currentTime
  this.me=p
  const fx=Math.sin(p.yaw),fz=-Math.cos(p.yaw)
  if(l.positionX){
   l.positionX.value=p.x;l.positionY.value=p.y+1.57;l.positionZ.value=p.z
   l.forwardX.value=fx;l.forwardY.value=0;l.forwardZ.value=fz
  }else{
   l.setPosition(p.x,p.y+1.57,p.z)
   l.setOrientation(fx,0,fz,0,1,0)
  }
  // Heard all over the city, however much else is going on.
  this.grid(sim.state,p,t)
  let count=0
  for(const e of events){
   if(e.type==='spawn')continue
   if(++count>24)break
   this.event(sim,p,e,e.id===p.id)
  }
  this.friends(sim,p,t)
  this.menace(sim,p,t)
  if(t>=this.nextLook){
   this.nextLook=t+.1
   const s=sim.state,air=airAt(s.skies,s.tick,s.hours)
   this.over=p.inside?'walls':air.wet>.01||this.shower?this.cover(sim,p):''
   // Everybody met on the street has left a footprint here.
   if(this.feet.size>80)for(const [id,f] of this.feet)if(t-f.t>5)this.feet.delete(id)
   for(const call of this.throng.look(sim,p,t,{fight:this.director.cue==='horde'||this.director.cue==='gorger',song:this.song,wet:this.over?0:air.wet,motor:this.motored(sim,p)}))this.say(sim,p,call,t)
   this.skies(sim,p,t)
  }
  this.follow(p,t)
  this.traffic(sim,p,t)
  this.inner(sim,p,t)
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
  // A rocket on its way: its rush drops as it goes by, and stops where it does.
  for(const s of sim.state.shots??[])if(launcher(s.name)&&s.inside===p.inside){
   const x=s.x-p.x,y=s.y-p.y,z=s.z-p.z,leaving=(x*s.vx+y*s.vy+z*s.vz)/Math.max(1,Math.hypot(x,y,z)),id='rocket:'+s.id
   this.hold(s,'fire-loop',id,2.4,1.9*342/(342+leaving),false)
   const l=this.loops.get(id)
   if(l)l.lasts=.12
  }
  // The nearest burning ground roars while it lasts.
  let blaze:Pos|undefined,near=70
  if(!p.inside)for(const f of sim.state.fires??[]){const d=Math.hypot(dist(f,p),f.y-p.y);if(d<near){near=d;blaze=f}}
  if(blaze)this.hold(blaze,'fire-loop','blaze',Math.min(.9,4/Math.max(1,near))+.15,.85,false)
  for(const [id,loop] of this.loops)if(t-loop.seen>(loop.lasts??.5))this.stop(id)
  const s=sim.state
  this.ambient(sim,p)
  if(!this.soundtrack?.ready){
   this.score(s,p,t)
   // Whether this is a fight still decides who is heard.
   if(t>=this.nextCue){this.nextCue=t+.25;this.director.pick(s,p,t,Infinity,undefined,undefined,reachOf(p,s))}
  }else if(t>=this.nextCue){
   // Four looks a second are plenty: a change waits for a bar line anyway.
   this.nextCue=t+.25
   const shore=lakeside(sim,p,lakeLeft)
   const {soundtrack,director}=this
   soundtrack.want(director.pick(s,p,t,shore,soundtrack.has,soundtrack.length,reachOf(p,s)))
   soundtrack.thin(director.level)
   soundtrack.prepare(director.soon?'horde':undefined)
   if(director.clears(s,p)){void soundtrack.over(cleared);director.praise(t,13)}
  }
 }
 // What the player's own body adds (src/nerves.ts), and the last of it.
 private inner(sim:Simulation,p:Player,t:number){
  this.pulse.update(t,key=>this.clips.get(key))
  if(nerves.landed){nerves.landed=false;this.land(sim,'body-fall',p,this.effects,t,1,.8,true)}
  if(nerves.bitten){nerves.bitten=false;this.play('zombie-maul',this.effects,t,1,.8,true);this.play('gorger-crunch',this.effects,t+.06,.8,.9,true)}
  const hushed=Math.max(nerves.hush,.45*nerves.pound*nerves.weak)
  if(Math.abs(hushed-this.hushed)>.04||hushed===0&&this.hushed){this.hushed=hushed;this.songs?.gain.setTargetAtTime(this.songLevel(),t,.12)}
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
