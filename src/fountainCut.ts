import * as T from 'three'
import garden from './data/gardens.json'

// Key the grid triangles by their vertices. At both detail levels the
// campus retains its original 10 m lattice around the South Mall.
export function fountainCut(g: T.PlaneGeometry, coarse: ArrayLike<number>) {
  return cutGrade(g, coarse, garden.poolCut, garden.basin.slice(2), 40.82)
}
export function cutGrade(
  g: T.PlaneGeometry,
  coarse: ArrayLike<number>,
  pieces: typeof garden.poolCut,
  outline: number[][],
  base: number
) {
  const { position, normal, uv } = g.attributes
  const xyz = Array.from(position.array),
    normals = Array.from(normal.array),
    tex = Array.from(uv.array)
  const stride = g.parameters.widthSegments + 1
  const key = (a: number, b: number, c: number) => [a, b, c].sort((x, y) => x - y).join('/')
  const patches = new Map<string, number[]>()
  const shared = new Map<string, number>()
  for (const {
    corner: [x, z],
    step,
    faces,
  } of pieces) {
    const i = (x - position.getX(0)) / 10 + ((z - position.getZ(0)) / 10) * stride
    const j = i + step / 10,
      k = i + (step / 10) * stride
    const idx: number[] = []
    patches.set(key(i, j, k), idx)
    for (const face of faces)
      for (const [u, v] of face) {
        const id = u + '/' + v
        if (!shared.has(id)) {
          const a = (u - x) / step,
            b = (v - z) / step
          const blend = (p: number, q: number, r: number) => p * (1 - a - b) + q * a + r * b
          shared.set(id, xyz.length / 3)
          xyz.push(u, blend(position.getY(i), position.getY(j), position.getY(k)), v)
          tex.push(u / 8, v / 8)
          for (let axis = 0; axis < 3; axis++)
            normals.push(
              blend(
                normal.getComponent(i, axis),
                normal.getComponent(j, axis),
                normal.getComponent(k, axis)
              )
            )
        }
        idx.push(shared.get(id)!)
      }
  }
  // A recessed floor still covers the hole outside the gardens draw range.
  const floor = outline.map(([x, z]) => new T.Vector2(x, z))
  const offset = xyz.length / 3
  for (const { x, y: z } of floor) {
    xyz.push(x, base, z)
    normals.push(0, 1, 0)
    tex.push(x / 8, z / 8)
  }
  const bottom = T.ShapeUtils.triangulateShape(floor, []).flatMap(([a, b, c]) => [
    a + offset,
    c + offset,
    b + offset,
  ])
  const clip = (indices: ArrayLike<number>) => {
    const out = bottom.slice()
    let count = 0
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i],
        b = indices[i + 1],
        c = indices[i + 2]
      const patch = patches.get(key(a, b, c))
      if (patch) {
        out.push(...patch)
        count++
      } else out.push(a, b, c)
    }
    if (count !== patches.size) throw new Error('Terrain topology changed. Regenerate the inset mesh.')
    return out
  }
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
  g.setIndex(clip(g.index!.array))
  g.computeBoundingSphere()
  return clip(coarse)
}
