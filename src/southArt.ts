import type { Group } from 'three'
import type { Ground } from './brazosFacade'
import { Batch } from './mesh'
import { isSoco } from './socoPlan'
import { socoSigns } from './soco'
import { signMaterial } from './southSigns'
import { southPlan } from './southPlan'
import { southShop } from './southHouses'
import type { Building, World } from './world'

// Painted signs and murals of one streamed block, in a single draw.
export function southArt(buildings: Building[], group: Group, ground: Ground, night: { value: number }, world: World) {
  const signs = new Batch()
  const plans = southPlan(world)
  for (const b of buildings) {
    const plan = plans.get(b.id)
    if (isSoco(b.id)) socoSigns(b, signs, ground)
    else if (plan) southShop(b, plan, ground, { signs })
  }
  if (!signs.pos.length) return
  const mesh = signs.mesh(signMaterial(night))
  mesh.castShadow = false
  group.add(mesh)
}
