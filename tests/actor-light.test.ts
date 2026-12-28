import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { clips } from '../src/crowd'
import { ActorLight, crowdLooks, deadLooks, forces, packPose, poseSpan } from '../src/actorLight'
import { drawEmblems, emblemCells, emblems, emblemSheet } from '../src/emblems'
import { drawInsignia, insignia, insigniaCells, insigniaSheet } from '../src/insignia'
import { Horde, styles } from '../src/horde'
import { people } from '../src/people'
import { shoulderRoom } from '../src/shoulderRoom'
import type { Simulation, Player, Zombie } from '../src/sim'
import { drawn, nobodys } from './drawn'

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
  // With the grid down it is still night, and no street lamp is lit.
  horde.light(1,null)
  assert.equal(batch.uniforms.actorNight.value,1)
  assert.deepEqual([...batch.uniforms.actorLamps.value.image.data],[0,0,0,255])

  const image = (batch.uniforms.anim.value as T.DataTexture).image
  assert.ok(image.data instanceof Uint32Array)
  const normals = far.geometry.attributes.normal
  assert.equal(image.height,24*clips.length)
  assert.equal(image.data.length,2*normals.count*image.height)
  assert.ok(image.data.byteLength<=780*120*16)
  // Two reads a corner, and two more only for the sixteen of an officer's hat.
  const [every,hatted] = batch.vertexShader.split('if (hatted) {')
  assert.equal(every.match(/texelFetch\(/g)?.length,2)
  assert.equal(hatted.match(/texelFetch\(/g)?.length,2)
  assert.ok(batch.vertexShader.indexOf('objectNormal = mix') < batch.vertexShader.indexOf('#include <defaultnormal_vertex>'))
  const unposed = new T.Vector3(), posed = new T.Vector3()
  let crawlerRotation = 0, widest = 0
  for(let frame=0;frame<image.height;frame++){
    for(let i=0;i<normals.count;i++){
      const [at,normal]=unpack(image.data,2*(frame*normals.count+i))
      posed.copy(normal)
      widest = Math.max(widest,Math.abs(at.x),Math.abs(at.y),Math.abs(at.z))
      if(frame===48) crawlerRotation += posed.angleTo(unposed.fromBufferAttribute(normals,i))
    }
  }
  // No pose reaches the edge of what the sheet can hold.
  assert.ok(widest<poseSpan/2-.5,String(widest))
  assert.ok(crawlerRotation/normals.count>.5)
})

test('the living keep their own rows after the last look of the dead', () => {
  const horde = new Horde()
  const far = horde.children.find((o):o is T.InstancedMesh => o instanceof T.InstancedMesh)!
  const batch = program(far.material as T.Material)
  assert.equal(styles,deadLooks)
  assert.equal(crowdLooks,deadLooks+people.length)
  for(const name of ['skinTones','hairTones','denim']) assert.equal((batch.uniforms[name].value as T.Color[]).length,crowdLooks)
  // Below 64, above which the shader reads what a body has lost.
  assert.ok(crowdLooks<=64)
})

// What the shader does with the two numbers.
function unpack(data:Uint32Array,i:number) {
  const [a,b]=[data[i],data[i+1]],low=65535
  const at=new T.Vector3(a&low,a>>>16,b&low).multiplyScalar(1/low).subScalar(.5).multiplyScalar(poseSpan)
  const n=new T.Vector3(((b>>>16)&255)/127-1,(b>>>24)/127-1,0)
  n.z=1-Math.abs(n.x)-Math.abs(n.y)
  const t=Math.max(-n.z,0)
  n.x+=n.x<0?t:-t
  n.y+=n.y<0?t:-t
  return [at,n.normalize()]
}

test('a packed pose comes back within a tenth of a millimetre and a degree and a half', () => {
  const out=new Uint32Array(2),p=new T.Vector3(),n=new T.Vector3()
  for(let i=0;i<4000;i++){
    n.setFromSphericalCoords(1,Math.acos(1-2*(i+.5)/4000),i*2.399963)
    p.set(Math.sin(i)*3.4,Math.cos(i*1.7)*3.4,Math.sin(i*.3)*3.4)
    packPose(p,n,out,0)
    const [at,normal]=unpack(out,0)
    assert.ok(at.distanceTo(p)<.00012,String(at.distanceTo(p)))
    assert.ok(normal.angleTo(n)<.026,String(normal.angleTo(n)))
  }
  for(const e of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]] as const){
    packPose(p.set(0,0,0),n.fromArray(e),out,0)
    assert.ok(unpack(out,0)[1].angleTo(n)<1e-6)
  }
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

function sculpted() {
  const mat=new T.MeshStandardMaterial(), bare={...T.ShaderLib.standard,uniforms:{}} as Parameters<typeof mat.onBeforeCompile>[0]
  new ActorLight().sculpt(mat)
  mat.onBeforeCompile(bare,{} as T.WebGLRenderer)
  return bare
}

test('nobody out of uniform is painted as an officer, however a part comes out between its corners', () => {
  const sum=sculpted().fragmentShader.match(/int force = part < \d+ \? (.+) : 0;/)![1]
  const force=new Function('a','part','return '+sum.replace(/vDye\.a/g,'a').replace(/\bint\(/g,'Math.trunc(').replace(/\bfloat\(/g,'Number(')) as (a:number,part:number)=>number
  for(let part=0;part<9;part++)for(const [own,want] of [[0,0],...Object.values(forces).map((f,i)=>[f,i+1])])for(const off of [-1e-4,-1e-6,0,1e-6,1e-4]){
    const a=part+own+off
    assert.equal(force(a,Math.trunc(a+.5))+0,want,`${a}`)
  }
})

test('the campus police patch and badge are one small sheet, drawn once and read only by the sculpted bodies', async () => {
  const {sheets,words}=await drawn(drawEmblems)
  assert.equal(sheets,1)
  assert.deepEqual(words,['POLICE','UNIVERSITY','UNIVERSITY','POLICE'])
  nobodys(words)
  const map=emblems.value!
  assert.equal(map.format,T.RGFormat)
  assert.ok(map.generateMipmaps)
  assert.ok(emblemSheet.wide*emblemSheet.tall*2*4/3<100_000)
  // Neither runs into the other, or off the sheet.
  const {patch,badge}=emblemCells
  assert.ok(patch.y-.0504*patch.down>=0&&patch.y+.0524*patch.down<badge.y-.032*badge.down)
  assert.ok(badge.y+.032*badge.down<=emblemSheet.tall&&.025*badge.across<=emblemSheet.wide/2)

  const bare=sculpted()
  assert.equal(bare.uniforms.emblems,emblems)
  // Read under a test for the uniform, so nobody else pays for it, and at the
  // level its size on the screen asks for, which that test hides from the chip.
  assert.equal(bare.fragmentShader.split('if (campus && cloth && vRest.y > 1.2) {')[0].match(/\(emblems/g),null)
  assert.equal(bare.fragmentShader.match(/textureGrad\(emblems/g)?.length,2)
  // A badge close before the headlamp: less than its own colour is added to it, however hard it shines.
  const kept = bare.fragmentShader.match(/outgoingLight = plain \+ shine \/ \((1\. \+ [\d.]+ \* metal) \* max\(shine/)!,
    glint = (shine: number) => shine / (1 + +kept[1].match(/\+ ([\d.]+)/)![1] * shine)
  assert.ok(glint(5)<.25&&glint(.05)>.035,`${glint(5)} ${glint(.05)}`)
  for(const chunk of ['beginnormal_vertex','begin_vertex','skinning_vertex'])assert.equal(bare.vertexShader.match(new RegExp('#include <'+chunk+'>','g'))?.length,1,chunk)
  assert.match(bare.vertexShader,/transformed = firm;/)
  assert.match(bare.fragmentShader,/unwrinkled/)
})

test("the city's, the county's and the state's patches and badges share one sheet, and the two sheets stay under 400 kB", async () => {
  const {sheets,words}=await drawn(drawInsignia)
  assert.equal(sheets,1)
  // Nothing but these, whichever way they are put together.
  const plain=['CITY','COUNTY','DEPUTY','OFFICER','POLICE','SHERIFF','STATE TROOPER','TEXAS']
  for(const word of plain)assert.ok(words.some(w=>w.includes(word)),word)
  assert.equal(words.join('').replace(new RegExp(plain.join('|'),'g'),''),'')
  nobodys(words)
  // Nobody's number is on any of them.
  assert.doesNotMatch(words.join(),/\d/)
  const map=insignia.value!
  assert.equal(map.type,T.UnsignedShort5551Type)
  // Every smaller level is made here, down to a single texel: a card asked for them does it by hand.
  assert.ok(!map.generateMipmaps)
  const small=map.mipmaps as {data:Uint16Array,width:number,height:number}[]
  assert.equal(small[0].data,(map.image as {data:unknown}).data)
  small.forEach((m,i)=>assert.deepEqual([m.width,m.height,m.data.length],[Math.max(1,insigniaSheet.wide>>i),Math.max(1,insigniaSheet.tall>>i),m.width*m.height]))
  assert.deepEqual([small.at(-1)!.width,small.at(-1)!.height],[1,1])
  assert.ok((insigniaSheet.wide*insigniaSheet.tall+emblemSheet.wide*emblemSheet.tall)*2*4/3<400_000)
  // None runs off the sheet or into another.
  const boxes=Object.values(insigniaCells).map(c=>({l:c.x-c.wide*c.across/2000,r:c.x+c.wide*c.across/2000,t:c.y-c.tall*c.down/2000,b:c.y+c.tall*c.down/2000}))
  boxes.forEach((a,i)=>{
    assert.ok(a.l>=0&&a.t>=0&&a.r<=insigniaSheet.wide&&a.b<=insigniaSheet.tall,Object.keys(insigniaCells)[i])
    for(const b of boxes.slice(i+1))assert.ok(a.r<=b.l||b.r<=a.l||a.b<=b.t||b.b<=a.t,Object.keys(insigniaCells)[i])
  })

  // Read once, for a force only, and never for the campus police.
  const bare=sculpted(),[before,after]=bare.fragmentShader.split('if (force > 0 && !campus) {')
  assert.equal(bare.uniforms.insignia,insignia)
  assert.equal(before.match(/\(insignia/g),null)
  assert.equal(after.match(/textureGrad\(insignia/g)?.length,1)
  // Each force's own patch and badge, and not another's: the middle of the cell it reads.
  const middle=(k:keyof typeof insigniaCells)=>[insigniaCells[k].x/insigniaSheet.wide,insigniaCells[k].y/insigniaSheet.tall].map(v=>v.toFixed(5)).join(', ')
  const cells=(pick:RegExp)=>[...after.match(pick)![0].matchAll(/vec4\((\S+ \S+),/g)].map(m=>m[1])
  assert.deepEqual(cells(/cell = force == 1 \? .* : force == 2 \? .* : .*;/),[middle('cityPatch'),middle('countyPatch'),middle('statePatch')])
  assert.deepEqual(cells(/cell = force == 2 \? .* : .*;/),[middle('countyBadge'),middle('stateBadge')])
  assert.ok(after.split('if (force == 1) {')[1].includes(middle('cityBadge')))
  // Each force is told from the rest, and from nobody, by what it adds to a part.
  const read=Object.values(forces).map(f=>Math.trunc(10*((7+f)%1)+.5))
  assert.deepEqual(read,[1,2,3,4])
  for(const f of Object.values(forces))assert.equal(Math.trunc(7+f+.5),7)
})
