import * as T from 'three'

// Solid scraps that fly, bounce and come to rest: chips and splinters, and
// the brass and hulls a gun throws out.

export const chipCaps = [24, 48, 110, 170]
export const caseCaps = [10, 20, 36, 60]
export type Bit = {
  p: T.Vector3
  v: T.Vector3
  q: T.Quaternion
  // Turning, in radians a second about each axis.
  w: T.Vector3
  size: T.Vector3
  color: number
  floor: number
  age: number
  life: number
  bounce: number
  rest: boolean
  struck: number
}
const turnBy = new T.Quaternion(), axis = new T.Vector3(), flat = new T.Vector3(), z = new T.Vector3(0, 0, 1), scale = new T.Vector3(), m = new T.Matrix4()

export class Litter extends T.InstancedMesh<T.BufferGeometry, T.Material> {
  private pool: Bit[] = []
  private next = 0
  private limit: number
  private rgb = new T.Color()
  // lying: what comes to rest on its side, its length along z.
  constructor(geometry: T.BufferGeometry, material: T.Material, private caps: number[], private lying = false, private landed?: (b: Bit) => void) {
    super(geometry, material, caps[3])
    this.limit = caps[2]
    this.count = 0
    this.visible = false
    this.frustumCulled = false
    this.setColorAt(0, this.rgb.setHex(0xffffff))
  }
  get live() {
    return this.pool.filter((b) => b.age < b.life).length
  }
  setQuality(q: number) {
    this.limit = this.caps[Math.max(0, Math.min(3, q))]
    this.pool.length = Math.min(this.pool.length, this.limit)
    if (this.next >= this.limit) this.next = 0
  }
  empty() {
    for (const b of this.pool) b.life = 0
  }
  toss(at: T.Vector3, v: T.Vector3, color: number, size: T.Vector3 | number, floor: number, life: number, bounce = 0.35) {
    const b = (this.pool[this.next] ??= { p: new T.Vector3(), v: new T.Vector3(), q: new T.Quaternion(), w: new T.Vector3(), size: new T.Vector3(), color, floor, age: 0, life, bounce, rest: false, struck: 0 })
    this.next = (this.next + 1) % this.limit
    b.p.copy(at)
    b.v.copy(v)
    b.q.random()
    b.w.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(34)
    if (typeof size === 'number') b.size.setScalar(size)
    else b.size.copy(size)
    Object.assign(b, { color, floor, age: 0, life, bounce, rest: false, struck: 0 })
    return b
  }
  update(dt: number) {
    let n = 0
    for (const b of this.pool) {
      if (b.age >= b.life) continue
      b.age += dt
      if (b.age >= b.life) continue
      if (!b.rest) {
        b.v.y -= 9.81 * dt
        b.p.addScaledVector(b.v, dt)
        const speed = b.w.length()
        if (speed > 0.01) b.q.premultiply(turnBy.setFromAxisAngle(axis.copy(b.w).divideScalar(speed), speed * dt))
        const low = b.floor + (this.lying ? b.size.x * 0.5 : Math.min(b.size.x, b.size.y, b.size.z) * 0.4)
        if (b.p.y < low && b.v.y < 0) {
          b.p.y = low
          const hard = -b.v.y
          if (!b.struck++) this.landed?.(b)
          b.v.y = hard * b.bounce
          b.v.x *= 0.62
          b.v.z *= 0.62
          b.w.multiplyScalar(0.55)
          if (hard < 0.7) {
            b.rest = true
            if (this.lying) {
              // Lies down along whichever way it was pointing.
              flat.copy(z).applyQuaternion(b.q).setY(0)
              if (flat.lengthSq() < 1e-4) flat.set(1, 0, 0)
              b.q.setFromUnitVectors(z, flat.normalize())
            }
          }
        }
      }
      // Shrinks away in its last half second rather than vanishing.
      const s = Math.min(1, (b.life - b.age) * 2)
      this.setMatrixAt(n, m.compose(b.p, b.q, scale.copy(b.size).multiplyScalar(s)))
      this.setColorAt(n++, this.rgb.setHex(b.color))
    }
    this.count = n
    this.visible = n > 0
    if (!n) return
    this.instanceMatrix.needsUpdate = true
    this.instanceColor!.needsUpdate = true
  }
}

// A broken chip: a box with its corners knocked about, a metre across.
export function chip() {
  const g = new T.BoxGeometry(1, 1, 1).toNonIndexed(), p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), h = p.getZ(i), k = Math.sin(x * 12.9 + y * 78.2 + h * 37.7) * 0.5
    p.setXYZ(i, x * (0.8 + 0.4 * Math.abs(k)), y * (0.65 + 0.5 * Math.abs(k * 1.7 % 1)), h * (0.75 + 0.35 * k))
  }
  g.computeVertexNormals()
  g.deleteAttribute('uv')
  return g
}
// A spent case, mouth towards -z, one long and one across; hulls have a brass foot.
export function spent(hull: boolean) {
  const at: [number, number][] = hull
    ? [[0.0, 0.5], [0.54, 0.5], [0.54, 0.44], [0.5, 0.43], [0.5, 0.18], [0.485, 0.17], [0.485, -0.5], [0.4, -0.5], [0.4, 0.1]]
    : [[0.0, 0.5], [0.5, 0.5], [0.5, 0.45], [0.42, 0.43], [0.42, 0.39], [0.49, 0.36], [0.47, -0.2], [0.36, -0.3], [0.36, -0.5], [0.3, -0.5], [0.3, 0.1]]
  const g = new T.LatheGeometry(at.map(([x, y]) => new T.Vector2(x, y)), 9)
  const p = g.getAttribute('position'), c = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) {
    const foot = p.getY(i) > 0.175, inner = i % at.length >= at.length - 1
    const tone = inner ? [0.05, 0.05, 0.05] : hull && !foot ? [0.42, 0.045, 0.03] : [0.72, 0.5, 0.2]
    c.set(tone, i * 3)
  }
  g.setAttribute('color', new T.BufferAttribute(c, 3))
  g.deleteAttribute('uv')
  return g.rotateX(Math.PI / 2)
}
