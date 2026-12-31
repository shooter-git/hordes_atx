import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3 } from 'three'
import { ammoCrate, carryables, createSim } from '../src/sim'
import { dist } from '../src/city'
import { clearRoads, inLane } from '../src/clearance'
import { vehicle } from '../src/fleet'
import { imager } from '../src/thermal'
import type { World } from '../src/world'
import { joinZilker, unpackZilker } from '../src/zilker'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
// With Zilker Park, where the balloon's kits wait.
const whole = joinZilker(structuredClone(world), await unpackZilker(new Uint8Array(readFileSync('public/data/zilker.bin')).buffer))

test('street equipment and utility props stay clear of traffic, vehicles and entrances', async()=>{
  const sim=await createSim(world,['one'])
  const {sectors,pickups,gas,vehicles}=sim.state
  const caches=sim.state.caches.filter(c=>!/^(dkr|moody|site|rail):/.test(c.id))
  const kits=carryables
  // What lies in the stadium, at the amphitheater, in the convention center's dig and on the railway has fixed places on their floors (tests/stadium.test.ts, tests/waterloo.test.ts, tests/convention-site.test.ts, tests/union-pacific.test.ts). So have the shoulder tubes.
  const outdoor=pickups.filter(p=>!p.inside&&p.name!==ammoCrate&&p.name!==imager.name&&!kits.includes(p.name)&&!/^(dkr|moody|site|rail|arms):/.test(p.id))
  // The Grackle's two upgrade kits lie at their sites on open ground too.
  const all=await createSim(whole,['one'])
  for(const kit of all.state.pickups.filter(p=>kits.includes(p.name))){
    assert.ok(Math.abs(kit.y-all.ground(kit.x,kit.z))<.001,kit.name)
    assert.ok(!all.wet(kit.x,kit.z)&&!all.blocked(kit.x,kit.z,.6),kit.name)
    assert.ok(!inLane(whole,kit.x,kit.z),kit.name)
  }
  const trees=clearRoads(world).trees??[]
  // Nor do the shoulder tubes lie in anybody's way (tests/launchers.test.ts has the rest).
  for(const p of pickups.filter(p=>p.id.startsWith('arms:')&&!p.inside)){
    assert.ok(!inLane(world,p.x,p.z)&&trees.every(([x,z])=>dist({x,z},p)>1)&&sim.access.every(b=>dist(b.door,p)>4)&&gas.every(g=>dist(g,p)>9),p.id)
  }
  const offsets=new Set<string>()
  const n=sectors.length
  // The original street pickup per district, then the later street arsenal.
  const [legacy,extra]=[outdoor.slice(0,n),outdoor.slice(n)]
  assert.equal(outdoor.length,2*n)
  assert.equal(gas.length,n)
  assert.equal(caches.length,n)
  for(const [i,a] of sectors.entries()){
    const props=[legacy[i],gas[i],extra[i],caches[i]]
    for(const p of props){
      assert.ok(Math.abs(p.y-sim.ground(p.x,p.z))<.001,a.name)
      assert.ok(!sim.wet(p.x,p.z)&&!sim.blocked(p.x,p.z,1.5),a.name)
      assert.ok(sim.access.every(b=>dist(b.door,p)>4),a.name)
      assert.ok(vehicles.every(v=>dist(v,p)>7),a.name)
      assert.ok(trees.every(([x,z])=>dist({x,z},p)>1.5),a.name)
      for(let k=0;k<12;k++){
        const angle=k*Math.PI/6
        assert.ok(!inLane(world,p.x+1.4*Math.cos(angle),p.z+1.4*Math.sin(angle)),a.name)
      }
      const dx=p.x-a.x,dz=p.z-a.z
      const local=[dx*Math.sin(a.yaw)-dz*Math.cos(a.yaw),dx*Math.cos(a.yaw)+dz*Math.sin(a.yaw)]
      offsets.add(local.map(x=>x.toFixed(1)).join(','))
    }
    // Keep loot apart and out of a gas line's chain reaction.
    for(const p of [legacy[i],extra[i],caches[i]])assert.ok(dist(gas[i],p)>9,a.name)
    for(const [j,p] of props.entries())for(const q of props.slice(j+1))assert.ok(dist(p,q)>4,a.name)
    assert.ok(dist(a,caches[i])<15,a.name+' cache within reach of the district start')
  }
  assert.equal(offsets.size,4*n)
  const coop=await createSim(world,['one','two','three','four'],'marksman')
  assert.deepEqual(coop.state.pickups,pickups)
  assert.deepEqual(coop.state.caches,sim.state.caches)
  assert.deepEqual(coop.state.gas,gas)
  assert.deepEqual(coop.state.vehicles,vehicles)
  assert.deepEqual(coop.state.zombies,sim.state.zombies)
})

test('each outdoor pickup can be reached on foot from its district road anchor',async()=>{
  const sim=await createSim(world,['scout'])
  const s=sim.state,p=s.players.scout
  s.infiltration=false
  s.zombies=[]
  const cars=s.vehicles.map(v=>({v,box:new Box3().setFromObject(vehicle(v.name)).expandByScalar(.42)}))
  const street=s.pickups.filter(item=>!item.inside),n=s.sectors.length
  const walk=(sector:typeof s.sectors[number],item:{x:number,z:number})=>{
    const yaw=Math.atan2(item.x-sector.x,sector.z-item.z)
    Object.assign(p,{x:sector.x,y:sector.y,z:sector.z})
    for(let step=0;step<500&&dist(item,p)>.5;step++){
      sim.step({scout:{forward:1,yaw}})
      for(const {v,box} of cars){
        const dx=p.x-v.x,dz=p.z-v.z
        const x=dx*Math.cos(v.yaw)+dz*Math.sin(v.yaw),z=-dx*Math.sin(v.yaw)+dz*Math.cos(v.yaw)
        assert.ok(x<box.min.x||x>box.max.x||z<box.min.z||z>box.max.z,sector.name+' / '+v.name)
      }
    }
    assert.ok(dist(item,p)<.5,sector.name)
  }
  for(const [i,sector] of s.sectors.entries()){
    for(const item of [street[i],street[n+i]]){
      walk(sector,item)
      assert.equal(sim.prompt('scout'),'Take '+item.name)
      sim.step({scout:{use:true}})
      assert.equal(p.gear[p.slot].name,item.name)
    }
    // Walking in with a spent revolver, the cache restocks it.
    p.gear=[{name:'Revolver',ammo:0,reserve:0}];p.slot=0;p.reload=0
    walk(sector,s.caches[i])
    assert.equal(sim.prompt('scout'),'Restock ammo',sector.name)
    sim.step({scout:{use:true}})
    assert.equal(p.gear[0].reserve,48,sector.name)
  }
})

