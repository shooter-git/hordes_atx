// Offline cosine-weighted occlusion for the gloves, one bake to a pose.
// Run node --import tsx pipeline/propShade.ts after reshaping a glove.
import { writeFileSync } from 'node:fs'
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { loads } from '../src/carry'
import { supportFits, type Fit } from '../src/fit'
import { glove } from '../src/gloves'

const ray = new T.Ray(),
  n = new T.Vector3(),
  tangent = new T.Vector3(),
  bitangent = new T.Vector3()
const y = new T.Vector3(0, 1, 0),
  x = new T.Vector3(1, 0, 0)
const samples = 48,
  reach = 0.049
const dirs = Array.from({ length: samples }, (_, i) => {
  const r = Math.sqrt((i + 0.5) / samples),
    angle = i * 2.399963
  return [r * Math.cos(angle), r * Math.sin(angle), Math.sqrt(1 - r * r)]
})
// One bake per distinct pose. Mirroring preserves the vertex order.
const poses = new Map([['glove', glove(1)]])
for (const [name, pose] of loads) poses.set(name, glove(1, pose))
for (const fit of new Set<Fit>(['palm', ...supportFits.values()]))
  poses.set(fit, glove(1, undefined, fit))
const fitted: Record<string, string> = {}
for (const [name, hand] of poses) {
  const tree = new MeshBVH(mergeGeometries([hand.geometry]))
  const { position, normal } = hand.geometry.attributes
  const shade = Buffer.alloc(position.count)
  for (let i = 0; i < position.count; i++) {
    n.fromBufferAttribute(normal, i)
    if (n.lengthSq() < 0.5) {
      shade[i] = 255
      continue
    }
    ray.origin.fromBufferAttribute(position, i).addScaledVector(n, 0.00025)
    tangent.crossVectors(n, Math.abs(n.y) > 0.8 ? x : y).normalize()
    bitangent.crossVectors(n, tangent)
    let shadow = 0
    for (const [a, b, c] of dirs) {
      ray.direction.copy(n).multiplyScalar(c).addScaledVector(tangent, a).addScaledVector(bitangent, b)
      const hit = tree.raycastFirst(ray, T.DoubleSide, 0.0001, reach)
      if (hit) shadow += (1 - hit.distance / reach) ** 2
    }
    shade[i] = Math.round(255 * (1 - (0.77 * shadow) / samples))
  }
  if (name === 'glove')
    writeFileSync('src/data/gloveShade.json', JSON.stringify(shade.toString('base64')) + '\n')
  else fitted[name] = shade.toString('base64')
  console.log(name, hand.geometry.index!.count / 3)
}
writeFileSync('src/data/fitShade.json', JSON.stringify(fitted, null, 2) + '\n')
