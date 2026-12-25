import * as T from 'three'
import { arsenalReady, assemble, type Level } from './arsenal'

// One of each modelled item, to be copied: the copies share its geometry.
const sculpted = new Map<string, T.Group>()
/** A copy of a modelled item, or nothing while its file is still on the way. */
export function modelled(name: string, level: Level = 'full') {
  const key = name + '/' + level
  let g = sculpted.get(key)
  if (!g) {
    g = assemble(name, level)
    if (!g) return
    sculpted.set(key, g)
  }
  return g.clone()
}

/** The whole item near by and its light copy from `far` metres on. */
export function twofold(name: string, far: number, shadow = true) {
  const near = modelled(name),
    light = modelled(name, 'low')
  if (!near || !light) return
  const lod = new T.LOD()
  lod.addLevel(near, 0)
  lod.addLevel(light, far, 0.1)
  lod.traverse((m) => (m.castShadow = shadow && m instanceof T.Mesh && m.material instanceof T.MeshStandardMaterial))
  return lod
}

// What was made before the models came, and how to make it again.
const waiting: [T.Group, () => void][] = []
export function fill(group: T.Group, make: () => void) {
  make()
  if (!arsenalReady()) waiting.push([group, make])
  return group
}
export function refill() {
  for (const [group, make] of waiting.splice(0)) {
    group.clear()
    // Parts noted by name belonged to the stand-in.
    for (const k of ['fitted', 'kits', 'gun', 'line']) delete group.userData[k]
    make()
  }
}
