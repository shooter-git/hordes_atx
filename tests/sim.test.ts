import {balloonName} from '../src/balloon'
import { strict as assert } from 'node:assert'
import test from 'node:test'
import { ammoCrate, carryables, createSim, vehicles, weapons } from '../src/sim'
import { launcher } from '../src/launchers'
import config from '../src/data/districts.json'
import { imager } from '../src/thermal'
import type { World } from '../src/world'

const plaza:World={
  buildings:[{id:'hall',h:50,p:[[20,15],[40,15],[40,35],[20,35]]}],
  terrain:{x:-2200,z:-2200,step:5000,cols:2,rows:2,heights:[4,4,4,4]},
  water:[[[-1700,1250],[-1000,1250],[-1000,1400],[-1700,1400]]],
  roads:[{name:'Congress',p:[[0,1250],[0,-550]],w:20}],
}
async function setup(){
 const sim=await createSim(plaza,['one','two'])
 sim.state.zombies=[]
 sim.state.infiltration=false
 sim.state.players.two.z=230
 return sim
}
test('catalog and spawns cover all equipment categories',async()=>{
 const sim=await setup()
 assert.equal(Object.keys(weapons).length,29)
 assert.equal(Object.keys(vehicles).length,21)
 assert.deepEqual(new Set(sim.state.pickups.filter(w=>w.name!==ammoCrate&&!carryables.includes(w.name)).map(w=>w.name)),new Set(Object.keys(weapons).filter(name=>!launcher(name)&&name!==imager.name)),'the shoulder tubes lie in the real city only')
 assert.equal(sim.state.pickups.filter(w=>w.name===ammoCrate).length,config.drops.length)
 assert.equal(sim.state.caches.length,sim.state.sectors.length)
})
test('new encounters and commands replay identically from a snapshot',async()=>{
 const sim=await setup()
 sim.state.infiltration=true
 sim.state.secondsPerHour=.32
 const seed=sim.save()
 const run=()=>{
  for(let i=0;i<130;i++)sim.step({one:{forward:.67,yaw:i*.03,jump:i===3},two:{fire:i%13===0}})
  assert.ok(sim.state.waves<config.horde.initialWaves)
  return sim.save()
 }
 const first=run()
 sim.load(seed)
 assert.equal(run(),first)
})
test('gear emits events, observes cooldowns and depletes',async()=>{
 const sim=await setup()
 const p=sim.state.players.one
 const pos={x:p.x,y:p.y,z:p.z-1.4}
 sim.state.vehicles=[]
 for(const [name,w] of Object.entries(weapons)){
  // The one thing in the hands that is no weapon: tests/thermal.test.ts.
  if(name===imager.name)continue
  p.gear=[{name,ammo:w.mag,reserve:w.mag}]
  p.cooldown=p.reload=0
  p.hp=100
  sim.state.zombies=[]
  sim.state.shots=[]
  const m=sim.spawn(pos)
  const hp=m.hp
  const events=sim.step({one:{fire:true,assist:true,pitch:m.kind==='crawler'?-.65:-.25}})
  assert.ok(events.some(e=>e.type==='shot'&&e.name===name),name)
  assert.equal(p.gear[0].ammo,w.mag-1)
  assert.ok(!sim.step({one:{fire:true}}).some(e=>e.type==='shot'))
  // Slow bolts and thrown stock reach the target a few ticks later.
  for(let i=0;i<90&&m.hp>=hp;i++)sim.step({})
  assert.ok(m.hp<hp,name)
 }
})
test('moving circle casts hit a thin wall even when destination is clear',async()=>{
 const sim=await setup()
 assert.equal(sim.sweep({x:19,y:4,z:21},22,0,.5),true)
 assert.equal(sim.sweep({x:19,y:4,z:8},22,0,.5),false)
})
test('all transport accepts, moves and releases a driver',async()=>{
 const sim=await setup()
 const p=sim.state.players.one
 sim.state.pickups=[]
 for(const [name,k] of Object.entries(vehicles)){
  // It goes where the wind does: tests/balloon.test.ts.
  if(name===balloonName)continue
  const v=sim.state.vehicles[0]
  const pos=k.water?{x:-1400,y:0,z:1350}:{x:-200,y:4,z:1}
  Object.assign(p,pos)
  Object.assign(v,pos,{name,yaw:0,hp:100})
  sim.step({one:{use:true}})
  assert.equal(p.vehicle,v.id,name)
  for(let i=0;i<60;i++)sim.step({one:{forward:1}})
  assert.ok(p.z<pos.z-.6,name)
  sim.step({one:{use:true}})
  assert.equal(v.driver,'')
  assert.equal(p.vehicle,'')
 }
})

test('a wave due during an empty interval breaks the count immediately',async()=>{
 const sim=await setup()
 const s=sim.state
 assert.equal(s.hours,10)
 assert.equal(s.secondsPerHour,1800)
 assert.equal(s.nextWave,11.25)
 s.streak=23.9
 s.infiltration=true
 s.hours=s.nextWave
 sim.step({})
 assert.equal(s.waves,config.horde.initialWaves-1)
 assert.equal(s.remaining,4)
 assert.equal(s.streak,0)
 assert.equal(s.won,false)
})

// A search used to fill an empty gun while another still had rounds in it, in
// five seconds and beside anyone. It is the last resort now, and says so.
test('depleted improvised gear breaks, and with nothing left a search turns up one magazine',async()=>{
 const sim=await setup()
 const p=sim.state.players.one
 p.gear[1].ammo=1
 sim.step({one:{slot:1,fire:true}})
 assert.ok(!p.gear.some(item=>item.name==='Baseball bat'))
 p.gear.splice(1);p.slot=0
 p.gear[0].ammo=p.gear[0].reserve=0
 // Not with one of them near.
 const near=sim.spawn({x:p.x,y:p.y,z:p.z-10})
 for(let i=0;i<400;i++){near.x=p.x;near.z=p.z-10;near.stun=1;sim.step({one:{slot:0}})}
 assert.equal(p.gear[0].ammo,0)
 sim.state.zombies=[]
 for(let i=0;i<350;i++)sim.step({one:{slot:0}})
 assert.equal(p.gear[0].ammo,0)
 let said=''
 for(let i=0;i<20;i++)for(const e of sim.step({}))if(e.type==='pickup')said=e.name
 assert.equal(p.gear[0].ammo,weapons.Pistol.mag)
 assert.equal(p.gear[0].reserve,0)
 assert.equal(said,'Found:Pistol')
})

test('chain reaction consumes each gas prop once and wrecks a nearby vehicle',async()=>{
 const sim=await setup()
 const p=sim.state.players.one,s=sim.state
 const near=(d:number)=>({x:p.x,z:p.z-d,y:p.y})
 s.gas=[near(4),near(8)]
 const car=s.vehicles[0]
 s.vehicles=[car]
 Object.assign(car,near(10))
 const events=sim.step({one:{fire:true,yaw:0,pitch:-.19}})
 assert.equal(s.gas.length,0)
 assert.equal(car.hp,0)
 assert.equal(events.filter(e=>e.type==='blast').length,3)
})

test('noise draws an interior enemy out through its own entrance',async()=>{
 const sim=await setup()
 const room=sim.access[0]
 const p=sim.state.players.one
 Object.assign(p,room.door)
 const m=sim.spawn({x:room.x,y:room.y,z:room.z+room.d/2-.65},room.id)
 sim.step({one:{fire:true}})
 assert.equal(m.inside,'')
 assert.ok(m.climb>0)
 assert.equal(m.x,room.door.x)
 assert.equal(m.z,room.door.z)
})

test('boaters dismount locally and swim or reboard under a bridge after saving',async()=>{
 const world:World={...plaza,roads:[...plaza.roads,{
  p:[[-1400,1200],[-1400,1450]],bridge:10,w:18,
 }]}
 for(const x of [-1400,-1450]){
  const sim=await createSim(world,['one'])
  const s=sim.state
  s.infiltration=false
  s.zombies=[]
  s.pickups=[]
  const [boat,car]=s.vehicles
  s.vehicles=[boat,car]
  Object.assign(boat,{x,y:0,z:1320,name:'Kayak',yaw:0})
  Object.assign(car,{x:x-1.9,y:10,z:1320,name:'Sedan'})
  Object.assign(s.players.one,{x,y:0,z:1320,vehicle:boat.id})
  boat.driver='one'
  sim.step({one:{use:true}})
  const p=s.players.one
  assert.equal(p.vehicle,'')
  assert.equal(boat.driver,'')
  assert.equal(p.y,-.7)
  assert.ok(Math.abs(p.x-x)>vehicles.Kayak.r&&Math.abs(p.x-x)<3)
  assert.equal(p.z,boat.z)
  sim.load(sim.save())
  const swimmer=sim.state.players.one
  for(let i=0;i<20;i++)sim.step({one:{forward:1,jump:true}})
  assert.equal(swimmer.y,-.7)
  assert.ok(swimmer.z<1320&&swimmer.z>1319)
  assert.equal(sim.prompt('one'),'Drive Kayak')
  sim.step({one:{use:true}})
  assert.equal(swimmer.vehicle,boat.id)
  assert.equal(swimmer.y,0)
 }
})

test('a wall or water beside a car sends the driver out the other side',async()=>{
 const sim=await setup()
 const s=sim.state,p=s.players.one
 const car=s.vehicles[0]
 s.vehicles=[car]
 for(const [x,z] of [[41.5,25],[-998.5,1340]]){
  Object.assign(car,{name:'Sedan',x,y:4,z,yaw:0,driver:p.id})
  Object.assign(p,{x,y:4,z,vehicle:car.id})
  sim.step({one:{use:true}})
  assert.ok(p.x>x+vehicles.Sedan.r&&p.x<x+3)
  assert.equal(p.y,4)
  assert.equal(p.z,z)
  assert.equal(sim.wet(p.x,p.z),false)
  assert.equal(sim.blocked(p.x,p.z),false)
 }
})

test('a blast on the deck does not damage a boat or trigger props ten metres below',async()=>{
 const sim=await setup()
 const s=sim.state,p=s.players.one
 const boat=s.vehicles[0]
 s.vehicles=[boat]
 Object.assign(boat,{name:'Kayak',x:p.x,y:p.y-10,z:p.z-4})
 s.gas=[{x:p.x,y:p.y,z:p.z-4},{x:p.x,y:p.y-10,z:p.z-4}]
 const events=sim.step({one:{fire:true,yaw:0,pitch:-.19}})
 assert.equal(s.gas.length,1)
 assert.equal(boat.hp,100)
 assert.equal(events.filter(e=>e.type==='blast').length,1)
})

test('a lobby spanning a district boundary counts all its infected at the mapped entrance',async()=>{
 const sim=await setup()
 const s=sim.state,room=sim.access[0]
 // Put one anchor at the door and one directly across the building.
 const dx=room.x-room.door.x,dz=room.z-room.door.z
 const across={x:room.x+dx,y:room.y,z:room.z+dz}
 s.sectors=[{...s.sectors[0],...room.door},{...s.sectors[1],...across}]
 const m=sim.spawn({x:room.x+dx*.45,y:room.y,z:room.z+dz*.45},room.id)
 const counts=()=>{
  sim.step()
  return s.sectors.map(a=>[a.count,a.clear])
 }
 assert.deepEqual(counts(),[[1,false],[0,true]])
 Object.assign(m,{x:room.x-dx*.45,z:room.z-dz*.45})
 assert.deepEqual(counts(),[[1,false],[0,true]])
 Object.assign(m,across,{inside:''})
 assert.deepEqual(counts(),[[0,true],[1,false]])
 assert.equal(s.remaining,1)
})

test('a tube magazine loads one round at a time and firing interrupts it',async()=>{
 const sim=await setup()
 const p=sim.state.players.one,w=weapons['Lever-action']
 p.gear=[{name:'Lever-action',ammo:0,reserve:20}]
 p.slot=0
 sim.step({})
 assert.ok(Math.abs(p.reload-w.reload)<.05)
 const until=(test:()=>boolean)=>{for(let i=0;i<400&&!test();i++)sim.step({})}
 until(()=>p.gear[0].ammo===2)
 assert.equal(p.gear[0].reserve,18)
 assert.ok(p.reload>0)
 const events=sim.step({one:{fire:true}})
 assert.ok(events.some(e=>e.type==='shot'))
 assert.equal(p.gear[0].ammo,1)
})
test('blast reach follows the weapon',async()=>{
 const sim=await setup()
 const p=sim.state.players.one
 sim.state.vehicles=[]
 const reach=(name:string,d:number)=>{
  sim.state.zombies=[]
  const target=sim.spawn({x:p.x,y:p.y,z:p.z-12})
  const bystander=sim.spawn({x:p.x+d,y:p.y,z:p.z-12})
  // A pipe bomb lies there for a while first and draws them to it: hold these
  // where they stand, for the reach is what is being measured.
  const hold=()=>{for(const [m,x] of [[target,p.x],[bystander,p.x+d]] as const)Object.assign(m,{x,z:p.z-12,stun:1})}
  const hp=[target.hp,bystander.hp]
  p.gear=[{name,ammo:1,reserve:0}];p.slot=0;p.cooldown=p.reload=0
  sim.state.shots=[]
  sim.step({one:{fire:true,assist:true,pitch:-.12}})
  for(let i=0;i<400&&(sim.state.shots.length||p.strike);i++){hold();sim.step({})}
  assert.ok(target.hp<hp[0],name)
  return bystander.hp<hp[1]
 }
 assert.equal(reach('Flare gun',5),false)
 assert.equal(reach('Pipe bomb',5),true)
 assert.equal(reach('Pipe bomb',8),false)
 assert.equal(reach('Propane tank',8),true)
})
test('an ammo cache refills firearm reserves, then restocks after an hour',async()=>{
 const sim=await setup()
 const s=sim.state,p=s.players.one
 s.pickups=[]
 const cache=s.caches[0]
 Object.assign(p,{x:cache.x,y:cache.y,z:cache.z+1,inside:''})
 p.gear=[{name:'Revolver',ammo:2,reserve:3},{name:'Molotov',ammo:2,reserve:0},{name:'Compound bow',ammo:0,reserve:0}]
 assert.equal(sim.prompt('one'),'Restock ammo')
 sim.step({one:{use:true}})
 assert.deepEqual(p.gear.map(g=>g.reserve),[weapons.Revolver.mag*8,0,weapons['Compound bow'].mag*8])
 assert.equal(p.gear[1].ammo,2)
 p.gear[0].reserve=0
 assert.match(sim.prompt('one'),/^Ammo cache restocks in \d+ min$/)
 sim.step({one:{use:true}})
 assert.equal(p.gear[0].reserve,0)
 s.hours=cache.ready
 assert.equal(sim.prompt('one'),'Restock ammo')
 const restored=JSON.parse(sim.save())
 delete restored.state.caches
 sim.load(JSON.stringify(restored))
 assert.equal(sim.state.caches.length,s.sectors.length)
 assert.ok(sim.state.caches.every(a=>a.ready===0))
})
