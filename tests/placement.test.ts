import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3 } from 'three'
import { createSim } from '../src/sim'
import { dist } from '../src/city'
import { clearRoads, inLane } from '../src/clearance'
import { vehicle } from '../src/fleet'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json','utf8'))

test('street equipment and utility props stay clear of traffic, vehicles and entrances', async()=>{
  const sim=await createSim(world,['one'])
  const {sectors,pickups,gas,vehicles}=sim.state
  const outdoor=pickups.filter(p=>!p.inside)
  const trees=clearRoads(world).trees??[]
  const offsets=new Set<string>()
  assert.equal(outdoor.length,sectors.length)
  assert.equal(gas.length,sectors.length)
  for(const [i,a] of sectors.entries()){
    for(const p of [outdoor[i],gas[i]]){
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
    assert.ok(dist(gas[i],outdoor[i])>9,a.name)
  }
  assert.equal(offsets.size,2*sectors.length)
  const coop=await createSim(world,['one','two','three','four'],'marksman')
  assert.deepEqual(coop.state.pickups,pickups)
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
  const street=s.pickups.filter(item=>!item.inside)
  for(const [i,sector] of s.sectors.entries()){
    const item=street[i]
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
    assert.equal(sim.prompt('scout'),'Take '+item.name)
    sim.step({scout:{use:true}})
    assert.equal(p.gear[p.slot].name,item.name)
  }
})

