// Offline cosine-weighted occlusion for hand-authored, non-emissive surfaces.
// Run node --import tsx pipeline/propShade.ts after reshaping an item.
import { writeFileSync } from 'node:fs'
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { loads } from '../src/carry'
import { supportFits, type Fit } from '../src/fit'
import { glove } from '../src/gloves'
import { pickup } from '../src/gear'
import { weapons } from '../src/sim'

const data: Record<string, string> = {}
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
const props = process.argv.includes('--glove') ? [] : Object.keys(weapons)
for (const [name, hand] of [...poses.entries(), ...props.map((name) => [name, undefined] as const)]) {
  const models = hand
    ? [hand]
    : (pickup(name).children[0].children as T.Mesh<T.BufferGeometry, T.Material>[])
  const solid = models.filter((m) => m.material instanceof T.MeshStandardMaterial)
  const tree = new MeshBVH(mergeGeometries(solid.map((m) => m.geometry)))
  for (const model of solid) {
    const { position, normal } = model.geometry.attributes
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
    else if (hand) fitted[name] = shade.toString('base64')
    else data[name + '/' + model.name] = shade.toString('base64')
  }
  console.log(
    name,
    models.reduce((a, m) => a + m.geometry.index!.count / 3, 0)
  )
}
if (Object.keys(data).length)
  writeFileSync('src/data/propShade.json', JSON.stringify(data, null, 2) + '\n')
writeFileSync('src/data/fitShade.json', JSON.stringify(fitted, null, 2) + '\n')
