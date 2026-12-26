import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, SkinnedMesh, Vector3 } from 'three'
import { City } from '../src/city'
import { build, createSim, lobbyY } from '../src/sim'
import { Horde } from '../src/horde'
import { interior } from '../src/rooms'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))

test('all private lobby representations follow collision surfaces at stairs, ramp and landing', () => {
  const city = new City(world)
  city.addAccess()
  const styles = new Set()
  const ray = new Raycaster(new Vector3(), new Vector3(0,-1,0), 0, 3.5)
  for (const room of city.access) {
    const mesh = interior(room)
    mesh.updateMatrixWorld(true)
    styles.add(mesh.userData.style)
    assert.ok(mesh.geometry.boundingSphere?.radius)
    const front = room.z-room.d*.1, run = room.d*.4-1
    for(const fraction of [-.55,.017,.09,.151,.31,.54,.799,.938,.99,1.04]){
      const z=front-run*fraction
      for(const x of [-1.2,.34,1.26]){
        ray.ray.origin.set(room.x+x,room.y+3,z)
        const hit=ray.intersectObject(mesh,false)[0]
        assert.ok(hit&&Math.abs(hit.point.y-lobbyY(room,z))<.039,room.id+' at '+fraction)
      }
    }
    mesh.geometry.dispose()
  }
  assert.ok(styles.size>=8)
})

test('stance feet remain planted through a forward stride and death animation settles', async () => {
  const sim=await createSim(world,['observer'])
  const p=sim.state.players.observer
  const room=sim.access.find(a=>a.name==='ut')!
  Object.assign(p,{x:room.x,y:room.y,z:room.z+7,inside:room.id})
  sim.state.zombies=[]
  const z=sim.spawn({x:room.x,y:room.y,z:room.z+4},room.id)
  Object.assign(z,{kind:'shambler',speed:1,yaw:0,phase:.03})
  const horde = new Horde()
  const pose=()=>{
    horde.update(sim,p,1,1/60)
    horde.updateMatrixWorld(true)
    return horde.children.find(o=>o.visible&&o instanceof SkinnedMesh) as SkinnedMesh
  }
  const first=pose().skeleton.bones[11].getWorldPosition(new Vector3())
  for(let tick=0;tick<18;tick++){
    z.z-=1/60
    const foot=pose().skeleton.bones[11].getWorldPosition(new Vector3())
    // The ankle is as high as the body is tall (src/wreck.ts).
    assert.ok(Math.abs(foot.y-z.y-.076*build(z).scale)<.003)
    assert.ok(foot.distanceTo(first)<.003)
  }
  z.hp=0
  let last=Infinity
  for(let tick=1;tick<=180;tick++){
    z.dead=tick/60
    const actor=pose()
    const head=actor.skeleton.bones[2].getWorldPosition(new Vector3())
    assert.ok(Number.isFinite(head.y)&&head.y>z.y)
    if(tick>160)assert.ok(Math.abs(head.y-last)<.001)
    last=head.y
  }
  assert.ok(last<z.y+.42)
})

