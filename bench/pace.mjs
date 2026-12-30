// How a run is paced, headless, second by second: how hard-pressed the player
// is, how many are near, what is sent and whether it gets there. bench/pace.py
// draws it. The player has human limits: sees 45 m ahead in view, reacts in a
// third of a second, turns at a hand's speed, misses a little; walks to the
// nearest infected of the district it is clearing, opens lobbies by firing at
// their doors, takes ammo from the street caches.
//   npx esbuild bench/pace.mjs --bundle --platform=node --format=esm --outfile=.cache/pace.out.mjs
//   node .cache/pace.out.mjs --seed=7 --role=clearer --minutes=15 --out=.cache/pace-7.json
// Without --seed there is no director, as before it was made. It begins at dusk
// with the usual clock; --hour=10 --clock=1800 for a morning by the slow one.
// After a death the player stands up again on the spot.
import { readFileSync, writeFileSync } from 'node:fs'
import { createSim } from '../src/sim.ts'
import { press } from '../src/pace.ts'
import { beginAt, joinStart, usualClock, usualHour } from '../src/opening.ts'
import { joinZilker, unpackZilker } from '../src/zilker.ts'
const o = Object.fromEntries(process.argv.slice(2).map(f=>f.replace(/^--/,'').split('=')).map(([k,v])=>[k,v??true]))
const role=o.role??'clearer',minutes=+(o.minutes??30),name=o.name??role
async function theWorld(){
 const world=JSON.parse(readFileSync('public/data/world.json','utf8'))
 return joinZilker(world,await unpackZilker(new Uint8Array(readFileSync('public/data/zilker.bin')).buffer))
}
const world=await theWorld()
const sim=await createSim(world,['p'],role,{start:joinStart(o.start??'congress',o.seed===undefined?undefined:+o.seed),horde:o.horde??'outbreak'})
const s=sim.state,P=s.players.p
beginAt(s,+(o.hour??usualHour))
s.secondsPerHour=+(o.clock??usualClock)
sim.sight=o.sight?+o.sight:300
let rs=+(o.rand??1);const rnd=()=>(rs=(rs*16807)%2147483647)/2147483647
const D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),W=a=>Math.atan2(Math.sin(a),Math.cos(a))
const eye=()=>({x:P.x,y:P.y+1.62,z:P.z}),mid=m=>({x:m.x,y:m.y+(m.kind==='crawler'?.4:m.kind==='brood'?1:1.25),z:m.z})
const doors=new Map(sim.access.map(a=>[a.id,a.door]))
function route(to){
 const step=2,R=v=>Math.round(v/step),key=(a,b)=>(a+4000)*8192+b+4000
 // binary heap
 const h=[];const push=n=>{h.push(n);let i=h.length-1;while(i){const q=(i-1)>>1;if(h[q][0]<=h[i][0])break;[h[q],h[i]]=[h[i],h[q]];i=q}}
 const pop=()=>{const t=h[0],e=h.pop();if(h.length){h[0]=e;let i=0;for(;;){let l=2*i+1;if(l>=h.length)break;if(l+1<h.length&&h[l+1][0]<h[l][0])l++;if(h[i][0]<=h[l][0])break;[h[i],h[l]]=[h[l],h[i]];i=l}}return t}
 push([0,R(P.x),R(P.z),undefined,0]);const done=new Set();let best,bd=Infinity
 while(h.length&&done.size<14000){
  const n=pop(),id=key(n[1],n[2]);if(done.has(id))continue;done.add(id)
  const d=Math.hypot(n[1]*step-to.x,n[2]*step-to.z);if(d<bd){bd=d;best=n}
  if(d<2.5)break
  for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
   const x=n[1]+i,z=n[2]+j
   if(done.has(key(x,z))||sim.blocked(x*step,z*step,.75)||sim.wet(x*step,z*step))continue
   const c=n[4]+Math.hypot(i,j)*step;push([c+1.4*Math.hypot(x*step-to.x,z*step-to.z),x,z,n,c])}}
 const list=[];for(let n=best;n?.[3];n=n[3])list.push({x:n[1]*step,z:n[2]*step});return list
}
const tour=[];let sector
const nextSector=()=>{const live=s.sectors.map((a,i)=>({a,i})).filter(q=>q.a.count>0&&!skip.has(q.i));if(!live.length)return;live.sort((q,r)=>D(q.a,P)-D(r.a,P));sector=live[0].i;tour.push({name:s.sectors[sector].name,start:t(),count:s.sectors[sector].count,kills:P.kills});}
const skip=new Set()
let n=0;const t=()=>+(n/60).toFixed(1)
let seen=new Map(),target,path=[],stuck=0,last={x:P.x,z:P.z},aimOff=[0,0],goal,goalAt=0,shots=0,deaths=0,bored=new Map()
const melee=/bat|Machete|Crowbar|axe|Shovel|Sledge|Golf|Guitar|sign|Chainsaw/i
const log=[],firsts={},events=[];let hurtBy=[],dmg=0,hpWas=P.hp
const first=(k)=>{if(!(k in firsts)){firsts[k]=t();events.push([t(),k])}}
function bestGun(){const usable=P.gear.map((g,i)=>[g,i]).filter(([g])=>!melee.test(g.name)&&(g.ammo||g.reserve)&&!/Fireworks|bomb|tank|Molotov|Cinder|Flare/.test(g.name));const pref=['Rifle','Shotgun','Lever-action','Double-barrel','Pistol','Revolver','Nail gun','Crossbow','Compound bow','Scoped rifle'];usable.sort((a,b)=>pref.indexOf(a[0].name)-pref.indexOf(b[0].name));if(usable.length)return usable[0][1];const m=P.gear.findIndex(g=>melee.test(g.name)&&g.ammo);return m<0?0:m}
function bot(){
 if(n%6===0){
  const was=seen;seen=new Map()
  for(const m of sim.active){if(m.hp<=0||m.inside!==P.inside||m.kind==='drowned')continue;const d=D(m,P);if(d>45)continue
   const off=Math.abs(W(Math.atan2(m.x-P.x,P.z-m.z)-P.yaw))
   if((off<.75||d<2.2)&&sim.visible(eye(),mid(m)))seen.set(m,was.get(m)??n)}
  const ripe=[...seen].filter(([,a])=>n-a>20).map(([m])=>m)
  const nx=ripe.sort((a,b)=>D(a,P)-(a.kind==='runner'?6:0)-D(b,P)+(b.kind==='runner'?6:0))[0]
  if(nx!==target){target=nx;aimOff=[(rnd()-.5)*.09,(rnd()-.5)*.07]}
 }
 if(target&&(target.hp<=0||target.inside!==P.inside))target=undefined
 const c={yaw:P.yaw,pitch:P.pitch};let gun=P.gear[P.slot]
 const want=n%30===0?bestGun():P.slot
 if(want!==P.slot&&!P.reload){c.slot=want;return c}
 const close=target?D(target,P):Infinity
 if(!target&&P.hurt>3.7)c.yaw=P.yaw+.09
 const club=melee.test(gun.name)
 if(target){
  const q=mid(target),e=eye(),yaw=Math.atan2(q.x-e.x,e.z-q.z)+aimOff[0],pitch=Math.atan2(q.y-e.y,D(q,e))+aimOff[1],dy=W(yaw-P.yaw),dp=pitch-P.pitch,rate=.075
  c.yaw=P.yaw+Math.max(-rate,Math.min(rate,dy*.22));c.pitch=P.pitch+Math.max(-rate,Math.min(rate,dp*.22));aimOff[0]*=.97;aimOff[1]*=.97
  const range=club?2.2:/Shotgun|Double/.test(gun.name)?17:38
  if(Math.abs(dy)<.04+.35/Math.max(1,close)&&close<range&&!P.reload&&!P.cooldown){if(n%3===0){c.fire=true;shots++}}
  if(close<4.5&&!club)c.forward=-1;else if(close>range*.7)c.forward=1
  if(P.hp<40&&close<8){c.forward=-1;c.sprint=true}
 }
 if(gun.ammo===0&&!P.reload&&gun.reserve)c.reload=true
 if(!target||close>20){
  if(sector===undefined||!s.sectors[sector].count){if(sector!==undefined){const w=tour.at(-1);w.end=t();w.killed=P.kills-w.kills;events.push([t(),'cleared '+w.name]);console.log(name,'CLEARED',JSON.stringify(w))}nextSector();path=[];goal=undefined}
  if(sector===undefined)return c
  const low=P.gear.filter(g=>!melee.test(g.name)&&g.reserve<30).length&&P.gear.every(g=>melee.test(g.name)||g.reserve<40)
  if(n%180===0||!path.length&&(n%30===0)){
   let near,nd=Infinity
   if(low){for(const a of s.caches)if(!a.inside&&a.ready<=s.hours){const d=D(a,P);if(d<nd&&d<450){nd=d;near={x:a.x,z:a.z,id:'cache',cache:a}}}}
   if(!near)for(const m of s.zombies)if(m.hp>0&&m.kind!=='drowned'&&!m.roof&&(bored.get(m.id)??0)<=n){const at=m.inside?doors.get(m.inside):m,d=D(at,P);if(sim.district(m)===sector||d<40){const k=d+(m.inside?25:0);if(k<nd){nd=k;near={x:at.x,z:at.z,id:m.inside||m.id,inside:m.inside,m}}}}
   if(!near){ // what is left cannot be reached on foot: skip
     if(!low){const w=tour.at(-1);w.end=t();w.killed=P.kills-w.kills;w.left=s.sectors[sector].count;console.log(name,'LEFT',JSON.stringify(w));skip.add(sector);sector=undefined}}
   else{if(goal?.id!==near.id){goalAt=n;goal=near}else Object.assign(goal,near)
    path=D(near,P)>2?route(near):[]
    if(near.m&&D(near,P)>3&&(!path.length||D(path[0],near)>6)&&D(near,P)<120){for(const m of s.zombies)if(m===near.m||near.inside&&m.inside===near.inside)bored.set(m.id,n+60*600);path=[]}
    if(n-goalAt>60*40&&near.m){for(const m of s.zombies)if(m===near.m||near.inside&&m.inside===near.inside)bored.set(m.id,n+60*600);path=[]}}
  }
  if(goal?.cache&&D(goal,P)<2.3){c.use=n%20===0;if(n%20===10)goal=undefined;return c}
  if(goal?.inside&&D(goal,P)<16&&!target){ // draw them out through the door
   const yaw=Math.atan2(goal.x-P.x,P.z-goal.z);c.yaw=P.yaw+Math.max(-.05,Math.min(.05,W(yaw-P.yaw)*.12));c.pitch=P.pitch+(-.02-P.pitch)*.1
   if(n%150===0&&!P.reload&&!club){c.fire=true;shots++}
   if(!club){if(D(goal,P)<9)c.forward=-1;return c}
  }
  const node=path.at(-1)
  if(node){if(D(node,P)<1.2)path.pop();const yaw=Math.atan2(node.x-P.x,P.z-node.z),dy=W(yaw-P.yaw)
   if(!target){c.yaw=P.yaw+Math.max(-.08,Math.min(.08,dy*.16));c.pitch=P.pitch+(-.04-P.pitch)*.05}
   if(Math.abs(dy)<.8){c.forward=1;c.sprint=!target}}
  if(n%60===0){if(D(last,P)<.6){stuck++;path=[];c.jump=true}else stuck=0;last={x:P.x,z:P.z}}
  if(stuck>1)c.right=n%240<120?1:-1
 }
 return c
}
let heat=0,killsWas=0,heldWas=false,closeBy=0,mobs=[],mobNow,phaseWas,rares={},stepMs=0,worst=0
const costs=[]
if(s.pace){const d=sim.director(),step=d.step.bind(d);d.step=q=>{const a=performance.now();step(q);costs.push(performance.now()-a)}}
if(o.parts&&s.pace){const d=sim.director();globalThis.parts={};for(const k of ['look','march','scout','gather','pass','move','feel','count','event','creatures','fetch','herd','lay','front','space','build','high','fade']){const f=d[k].bind(d);const c=parts[k]=[];d[k]=(...a)=>{const t=performance.now(),r=f(...a);c.push(performance.now()-t);return r}}}
const tell=(k)=>events.push([t(),k])
const reals=60*60*minutes,special=['gorger','howler','spire','brood']
const T0=Date.now()
for(;n<reals;n++){
 const wavesWas=s.waves
 const c=bot(),t0=performance.now(),e=sim.step({p:c}),took=performance.now()-t0;stepMs+=took;worst=Math.max(worst,took)
 for(const x of e){if(x.type==='hurt'&&x.id==='p')hurtBy.push(x.name);if(x.type==='howl')first('howl heard');if(x.type==='pickup'&&x.id==='herd')events.push([t(),x.name]);if(x.id==='news')tell('news: '+x.name);if(x.type==='beast'&&/^(crowd-cry|door-give|pack-call)$/.test(x.name))tell(x.name);if(x.type==='lure'&&x.name==='car'&&!rares[x.id]){rares[x.id]=1;tell('alarm')}if(x.type==='spawn'&&!x.quiet)first('breach')}
 heat=press(heat,{damage:Math.max(0,hpWas-P.hp),kills:P.kills-killsWas,held:!!P.held&&!heldWas,down:P.hp<=0&&hpWas>0,close:closeBy});killsWas=P.kills;heldWas=!!P.held
 const pc=s.pace
 if(pc){
  if(pc.phase!==phaseWas){if(pc.phase==='peak'){mobNow={t:t(),plan:pc.last,size:pc.size,ids:[],met:new Set(),first:undefined};mobs.push(mobNow);tell('peak '+pc.last+' '+pc.size)}phaseWas=pc.phase}
  if(pc.phase==='peak'&&mobNow)for(const id of pc.mob)if(!mobNow.ids.includes(id))mobNow.ids.push(id)
  if(pc.guest&&!rares[pc.guest.id]){rares[pc.guest.id]=1;tell('brought '+pc.guest.kind)}
  for(const k in pc.met)if(!rares['met'+k]){rares['met'+k]=1;tell('met '+k)}
  if(pc.herd&&!rares[pc.herd.until]){rares[pc.herd.until]=1;tell('herd')}
  if(pc.did.relief&&!rares['r'+pc.did.relief]){rares['r'+pc.did.relief]=1;tell('relief')}
 }
 if(P.hp<hpWas)dmg+=hpWas-P.hp
 if(P.hp<=0){deaths++;events.push([t(),'death by '+hurtBy.at(-1)]);P.hp=100;P.hurt=0;if(o.end)break}
 hpWas=P.hp
 if(s.waves<wavesWas){const m=s.zombies.at(-1);events.push([t(),'breach '+Math.round(D(m,P))+' m away'])}
 if(n%30===0){closeBy=0;for(const m of sim.active)if(m.hp>0&&m.alert&&!m.inside&&D(m,P)<20)closeBy++}
 if(n%60===0){
  if(mobNow&&t()-mobNow.t<75)for(const m of sim.active)if(D(m,P)<14&&mobNow.ids.includes(m.id)){mobNow.first??=t()-mobNow.t;mobNow.met.add(m.id);if(mobNow.met.size>=mobNow.ids.length/2)mobNow.half??=t()-mobNow.t}
  let near=[0,0,0,0],hunting=0,spec=[]
  for(const m of sim.active)if(m.hp>0&&m.kind!=='drowned'){const d=D(m,P);if(m.inside===P.inside){[10,20,31,60].forEach((r,i)=>{if(d<r)near[i]++});if(m.alert&&d<60)hunting++;if(d<60)first(m.kind+' within 60 m')}
   if(special.includes(m.kind)&&d<150)spec.push(m.kind)}
  for(const k of spec)first(k+' within 150 m')
  first('gun '+P.gear[P.slot].name)
  log.push({t:n/60,at:[Math.round(P.x),Math.round(P.z)],hp:Math.round(P.hp),kills:P.kills,shots,dmg:Math.round(dmg),near,hunting,spec:spec.length,rem:s.remaining,d:sector===undefined?'':s.sectors[sector].name,h:+s.hours.toFixed(2),gun:P.gear[P.slot].name,waves:s.waves,inside:P.inside?1:0,lobby:goal?.inside?1:0,phase:s.pace?.phase,heat:+heat.toFixed(3),power:s.pace&&+s.pace.power.toFixed(2),mob:s.pace?.mob.length})
 }
 if(n%3600===0)console.log(name,'min',n/3600,'kills',P.kills,'dmg',Math.round(dmg),'deaths',deaths,'rem',s.remaining,s.sectors[sector]?.name,s.sectors[sector]?.count,'at',Math.round(P.x),Math.round(P.z),'wall',((Date.now()-T0)/1000).toFixed(0)+'s')
 if(n%18000===0&&n)save()
}
function save(){writeFileSync(o.out??`.cache/pace-${name}.json`,JSON.stringify({role,seed:o.seed,log,events,firsts,tour,deaths,dmg:Math.round(dmg),kills:P.kills,shots,step:stepMs/n,worst,mobs:mobs.map(m=>({...m,met:m.met.size,ids:m.ids.length}))}))}
save()
// What each tick of it took, in order: the least of several like runs is without what else the machine was at.
if(o.costs)writeFileSync(o.costs,JSON.stringify({all:costs,parts:globalThis.parts}))
console.log(name,'DONE',JSON.stringify({kills:P.kills,dmg:Math.round(dmg),deaths,shots,step:+(stepMs/n).toFixed(3),worst:+worst.toFixed(1),director:costs.length?(costs.sort((a,b)=>a-b),[.5,.95,.99].map(q=>+costs[Math.floor(costs.length*q)].toFixed(3))):undefined}))
for(const e of events)console.log(...e)
for(const m of mobs)console.log('peak',m.t,m.plan,'sent',m.size,'joined',m.ids.length,'got there',m.met.size,'first after',m.first?.toFixed(0),'half after',m.half?.toFixed(0))
if(o.parts)for(const [k,c] of Object.entries(parts)){c.sort((a,b)=>a-b);console.log(k.padEnd(10),'calls',c.length,'sum ms',c.reduce((a,b)=>a+b,0).toFixed(0),'p50',c[c.length>>1]?.toFixed(3),'p95',c[Math.floor(c.length*.95)]?.toFixed(3),'p99',c[Math.floor(c.length*.99)]?.toFixed(3),'max',c.at(-1)?.toFixed(1))}
