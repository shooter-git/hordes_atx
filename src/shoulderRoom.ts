import type { Player, Zombie } from './sim'
import type { Bone } from 'three'

type Neighbour = Zombie | Player
export type Pressure = {left:number, right:number}

function upright(a:Neighbour): a is Zombie {
  return 'kind' in a && !a.dead && !a.climb && a.kind !== 'crawler'
}

// Only compare actors already admitted to the near set (at most 40).
// Independently compress the two shoulders. In a narrow gap the torso stays
// centered while both forearms draw in. Never translate a root or foot.
export function shoulderRoom(a:Neighbour, next:Pressure, near:Neighbour[], count:number,
  previous:Pressure|undefined, dt:number) {
  if(!upright(a))return
  const c=Math.cos(a.yaw), s=Math.sin(a.yaw)
  let left=0,right=0
  for(let i=0;i<count;i++){
    const b=near[i]
    if(a===b || !upright(b) || Math.abs(a.y-b.y)>.43)continue
    const dx=b.x-a.x,dz=b.z-a.z,d2=dx*dx+dz*dz
    const range=.87+(a.kind==='heavy'?.095:0)+(b.kind==='heavy'?.095:0)
    if(d2>=range*range)continue
    const distance=Math.sqrt(d2)
    const side=(dx*c+dz*s)/Math.max(.001,distance)
    const amount=Math.min(1,(range-distance)/.56)
    // On an exact tie keep the approach side, falling back to stable
    // identity for actors spawned on top of each other. A nonzero physical
    // separation always takes priority outside the 1 mm precision margin.
    let pressure=amount*side
    if(distance<.001){
      const approach=previous?previous.right-previous.left:0
      pressure=Math.abs(approach)>.04?Math.sign(approach):a.id>b.id?1:-1
    }
    right=Math.max(right,pressure)
    left=Math.max(left,-pressure)
  }
  const ease=Math.exp(-Math.max(0,dt)*13)
  next.left=left+((previous?.left??0)-left)*ease
  next.right=right+((previous?.right??0)-right)*ease
}

export function yieldShoulder(b:Bone[], pressure:Pressure) {
  const {left,right}=pressure
  const lean=right-left
  b[1].rotation.z+=lean*.223
  b[1].rotation.y+=lean*.22
  b[2].rotation.z-=lean*.13
  b[2].rotation.y-=lean*.18
  b[3].rotation.z+=left*.26
  b[7].rotation.z-=right*.26
  b[3].rotation.x+=left*.26
  b[7].rotation.x+=right*.26
  b[4].rotation.x+=left*.52
  b[8].rotation.x+=right*.52
}
