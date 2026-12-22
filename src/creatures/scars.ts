// Claw marks. The Spire leaves four gouges wherever it has climbed, and most of
// them round the place it sleeps: someone who looks up can tell whose wall it is.
import * as T from 'three'

const most = 220
let paint: T.DataTexture | undefined
/** Four ragged gouges, pale where they start and dark in the cut. */
function gouges() {
  if (paint) return paint
  const n = 64,
    d = new Uint8Array(n * n * 4)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const u = x / n,
        t = y / n
      let deep = 0,
        lip = 0
      for (let i = 0; i < 4; i++) {
        const start = [0.12, 0.03, 0.06, 0.2][i],
          end = [0.86, 0.97, 0.93, 0.74][i]
        const along = (t - start) / (end - start)
        if (along < 0 || along > 1) continue
        const cx = 0.17 + i * 0.22 + 0.05 * Math.sin(t * 5 + i) + 0.012 * Math.sin(t * 47 + i * 9),
          r = 0.05 * Math.sin(Math.PI * along ** 0.7) + 0.006
        const off = Math.abs(u - cx) / r
        deep = Math.max(deep, 1 - off)
        lip = Math.max(lip, 1 - Math.abs(off - 1.15) * 2.2)
      }
      const o = (y * n + x) * 4,
        c = deep > 0.05 ? 22 : 150
      d.set([c, c * 0.95, c * 0.88, 255 * Math.min(1, deep > 0.05 ? 0.35 + deep : Math.max(0, lip) * 0.45)], o)
    }
  paint = new T.DataTexture(d, n, n)
  paint.colorSpace = T.SRGBColorSpace
  paint.magFilter = T.LinearFilter
  paint.minFilter = T.LinearMipmapLinearFilter
  paint.generateMipmaps = true
  paint.needsUpdate = true
  return paint
}

export class Scars extends T.InstancedMesh<T.PlaneGeometry, T.MeshLambertMaterial> {
  private next = 0
  constructor() {
    super(new T.PlaneGeometry(1, 1), new T.MeshLambertMaterial({ map: gouges(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), most)
    this.count = 0
    this.frustumCulled = false
    this.receiveShadow = true
    this.visible = false
  }
  /** at: on the face. out: away from it. along: the way the claws went. */
  cut(at: T.Vector3, out: T.Vector3, along: T.Vector3, size: number) {
    const x = new T.Vector3().crossVectors(along, out).normalize(),
      y = new T.Vector3().crossVectors(out, x)
    const m = new T.Matrix4().makeBasis(x.multiplyScalar(size), y.multiplyScalar(size * 1.9), out)
    m.setPosition(at.clone().addScaledVector(out, 0.012))
    this.visible = true
    this.setMatrixAt(this.next, m)
    this.next = (this.next + 1) % most
    this.count = Math.max(this.count, this.next || most)
    this.instanceMatrix.needsUpdate = true
  }
}
const kept = new WeakMap<T.Object3D, Scars>()
/** The one set of marks in a world. */
export function scars(world: T.Object3D) {
  let s = kept.get(world)
  if (!s) {
    kept.set(world, (s = new Scars()))
    world.add(s)
  }
  return s
}
