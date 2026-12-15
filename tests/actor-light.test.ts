import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { Horde } from '../src/horde'
import { shoulderRoom } from '../src/shoulderRoom'
import type { Simulation, Player, Zombie } from '../src/sim'

function program(material:T.Material) {
  const shader = { ...T.ShaderLib.lambert, uniforms: {} } as Parameters<typeof material.onBeforeCompile>[0]
  material.onBeforeCompile(shader, {} as T.WebGLRenderer)
  return shader
}

test('near and far actors share night lighting and the original two animation reads carry posed normals', () => {
  const horde = new Horde()
  const atlas = new T.DataTexture(new Uint8Array([100]),1,1,T.RedFormat)
  const viewer = { id:'viewer',x:0,y:0,z:-2 } as Player
  const zombies = [0,100].map((z,i)=>({id:String(i),x:0,y:0,z,yaw:0,kind:'shambler',speed:0,phase:0}))
  const sim = { state:{zombies,players:{viewer}}, ground:()=>0 } as unknown as Simulation
  horde.update(sim,viewer,2,1/60)
  const near = horde.children.find((o):o is T.SkinnedMesh => o instanceof T.SkinnedMesh)!
  const far = horde.children.find((o):o is T.InstancedMesh => o instanceof T.InstancedMesh)!
  assert.equal(far.count,1)
  const actor = program(near.material as T.Material)
  const batch = program(far.material as T.Material)
  assert.equal(actor.uniforms.actorNight,batch.uniforms.actorNight)
  horde.light(.85,atlas)
  for(const shader of [actor,batch]){
    assert.equal(shader.uniforms.actorNight.value,.85)
    assert.equal(shader.uniforms.actorLamps.value,atlas)
    assert.match(shader.fragmentShader,/texture2D\(actorLamps,atlasUV\)/)
    assert.match(shader.fragmentShader,/if \(actorNight > .001\)/)
  }
  horde.light(0,atlas)
  assert.equal(actor.uniforms.actorNight.value,0)
  horde.light(1,null)
  assert.equal(batch.uniforms.actorNight.value,0)

  const image = (batch.uniforms.anim.value as T.DataTexture).image
  assert.ok(image.data instanceof Float32Array)
  const normals = far.geometry.attributes.normal
  assert.equal(image.height,24*13)
  assert.equal(image.data.length,4*normals.count*image.height)
  assert.ok(image.data.byteLength<=780*120*16)
  assert.equal(batch.vertexShader.match(/texelFetch\(/g)?.length,2)
  assert.ok(batch.vertexShader.indexOf('objectNormal = mix') < batch.vertexShader.indexOf('#include <defaultnormal_vertex>'))
  const unposed = new T.Vector3(), posed = new T.Vector3()
  let crawlerRotation = 0, maxError = 0
  for(let frame=0;frame<image.height;frame++){
    for(let i=0;i<normals.count;i++){
      const bits=image.data[4*(frame*normals.count+i)+3]
      posed.set(bits%256,Math.floor(bits/256)%256,Math.floor(bits/65536))
      posed.multiplyScalar(1/127.5).subScalar(1)
      maxError = Math.max(maxError,Math.abs(posed.length()-1))
      if(frame===48) crawlerRotation += posed.angleTo(unposed.fromBufferAttribute(normals,i))
    }
  }
  assert.ok(maxError<.007)
  assert.ok(crawlerRotation/normals.count>.5)
})

test('shoulder reaction follows a tight approach through exact overlap and ignores separate levels', () => {
  const a={id:'a',x:-.01,y:0,z:0,kind:'shambler',yaw:0} as Zombie
  const b={...a,id:'m',x:.01}
  const state={left:0,right:0}
  for(let t=0;t<35;t++)shoulderRoom(a,state,[b,a],2,{...state},1/60)
  assert.ok(state.right>.98 && state.left===0)
  b.x=a.x
  shoulderRoom(a,state,[a,b],2,{...state},1/60)
  assert.ok(state.right>.98 && state.left===0)
  const left={left:0,right:0},right={left:0,right:0}
  shoulderRoom(a,left,[a,b],2,undefined,1/60)
  shoulderRoom(b,right,[b,a],2,undefined,1/60)
  assert.ok(left.left>0 && left.left===right.right)
  b.y=4
  shoulderRoom(a,state,[a,b],2,undefined,1/60)
  assert.deepEqual(state,{left:0,right:0})
})
