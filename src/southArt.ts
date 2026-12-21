import type { Group } from 'three'
import type { Ground } from './brazosFacade'
import { Batch } from './mesh'
import { isSoco } from './socoPlan'
import { socoSigns } from './soco'
import { signMaterial } from './southSigns'
import type { Building } from './world'

// Painted signs and murals of one streamed block, in a single draw.
export function southArt(buildings: Building[], group: Group, ground: Ground, night: { value: number }) {
  const signs = new Batch()
  for (const b of buildings) if (isSoco(b.id)) socoSigns(b, signs, ground)
  if (!signs.pos.length) return
  const mesh = signs.mesh(signMaterial(night))
  mesh.castShadow = false
  group.add(mesh)
}
