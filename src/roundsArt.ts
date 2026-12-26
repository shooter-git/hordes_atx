import * as T from 'three'
import { Batch, hash } from './mesh'
import { finds } from './scavenge'
import type { Pickup, Player } from './sim'

// Boxes of loose rounds beside the dead (src/scavenge.ts): a printed card carton
// with its lid torn back and the heads of the cartridges showing, all of them in
// one draw. The last seconds of one are spent sinking into the street.
const sides = 9, foot = 0.026
const tip = new T.CylinderGeometry(0.42, 1, 1, 7, 1)
// The head of a cartridge standing nose down: rim, base and primer.
function head(b: Batch, x: number, y: number, z: number, tone: number) {
  const r = 0.0096
  const ring = (inner: number, outer: number, y0: number, y1: number, c: number) => {
    const n = b.pos.length / 3
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * Math.PI * 2, sin = Math.sin(a), cos = Math.cos(a)
      b.vertex(x + cos * r * inner, y + y0, z + sin * r * inner, c)
      b.vertex(x + cos * r * outer, y + y1, z + sin * r * outer, c)
      if (!i) continue
      b.triangle(n + i * 2 - 1, n + i * 2, n + i * 2 + 1)
      if (inner) b.triangle(n + i * 2 - 2, n + i * 2, n + i * 2 - 1)
    }
  }
  ring(0.86, 1, 0.0006, -0.0042, 0x4d4025)
  ring(0.44, 0.86, 0.0004, 0.0004, tone)
  ring(0, 0.44, 0.0002, 0, 0x57503d)
}
function loose(b: Batch, x: number, z: number, way: number, y = 0.0066) {
  const r = 0.0064, long = 0.03, dx = -Math.sin(way), dz = Math.cos(way)
  b.cyl(0x66552f, x, y, z, r, long, Math.PI / 2, way, 7)
  b.cyl(0x40361f, x - (dx * long) / 2, y, z - (dz * long) / 2, r * 1.08, 0.003, Math.PI / 2, way, 7)
  b.add(tip, 0x553a26, x + dx * (long / 2 + 0.006), y, z + dz * (long / 2 + 0.006), r * 0.9, 0.012, r * 0.9, Math.PI / 2, 0, way)
}
export function carton() {
  const b = new Batch(), print = 0x6b6554, raw = 0x4f4534, ink = 0x232c27, ochre = 0x74481a, w = 0.168, d = 0.108, h = 0.062, t = 0.0024
  b.box(0x14130f, 0, -foot / 2, 0, w - 0.006, foot, d - 0.006)
  // The tray: four thin walls, dark between.
  b.box(0x0d0b08, 0, h * 0.4, 0, w - t, h * 0.8, d - t)
  for (const s of [-1, 1]) {
    b.box(print, 0, h / 2, (s * (d - t)) / 2, w, h, t)
    b.box(print, (s * (w - t)) / 2, h / 2, 0, t, h, d - t * 2)
    // A broad band of ink round it, a thin one over that, and some lettering.
    b.box(ink, 0, h * 0.36, (s * d) / 2, w + 0.0012, h * 0.5, 0.0012)
    b.box(ink, (s * w) / 2, h * 0.36, 0, 0.0012, h * 0.5, d + 0.0012)
    b.box(ochre, 0, h * 0.68, (s * d) / 2, w + 0.0014, 0.004, 0.0014)
    b.box(ochre, (s * w) / 2, h * 0.68, 0, 0.0014, 0.004, d + 0.0014)
    for (const [x, y, long, high] of [[-0.03, 0.42, 0.07, 0.009], [-0.043, 0.24, 0.044, 0.004], [0.045, 0.33, 0.026, 0.014]])
      b.box(0x8f8a78, x * -s, h * y, (s * d) / 2, long, high, 0.0032)
  }
  // The lid, folded back off the long side and torn along its edge.
  const strips = [0.071, 0.083, 0.08, 0.088, 0.066, 0.049, 0.036], wide = w / strips.length
  for (const [i, long] of strips.entries()) {
    const lean = -0.92 + 0.05 * Math.sin(i * 2.3), x = -w / 2 + wide * (i + 0.5), y = Math.cos(lean), z = Math.sin(lean)
    // Bare card inside, print outside.
    for (const [c, off] of [[raw, 0.0009], [print, -0.0009]])
      b.box(c, x, h + (y * long) / 2 - z * off, -d / 2 + (z * long) / 2 + y * off, wide + 0.0004, long, 0.0018, 0, lean)
  }
  // What came off it, and the flap at the front hanging down.
  b.box(raw, 0.118, 0.003, -0.05, 0.034, 0.002, 0.042, 0.7, 0.06, 0.05)
  b.box(raw, -0.012, h - 0.011, d / 2 + 0.0085, 0.088, 0.024, 0.0018, 0.03, -0.62)
  // Row on row of them, bases up and all but flush; a corner has been spilt.
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 4; j++) {
      if (i + j > 7 || (i === 2 && j === 3)) continue
      head(b, -0.0702 + i * 0.0234, h - 0.0045 - 0.0015 * ((i * 5 + j * 3) % 3), -0.0366 + j * 0.0244, [0x6d5b33, 0x75633a, 0x5f4f2c][(i * 3 + j * 5) % 3])
    }
  loose(b, 0.066, 0.034, 0.6, h * 0.8 + 0.0068)
  loose(b, 0.125, 0.045, 2.1)
  loose(b, 0.112, 0.088, 0.9)
  loose(b, 0.02, 0.1, 4.4)
  loose(b, -0.075, 0.093, 5.6)
  // The paint of a crossing is laid a few centimetres over the road: it all
  // stands that much higher, on a dark foot which the paint hides.
  const g = b.geo()
  return g.translate(0, foot, 0)
}
export class Rounds extends T.InstancedMesh<T.BufferGeometry, T.Material> {
  private m = new T.Matrix4()
  private q = new T.Quaternion()
  private at = new T.Vector3()
  private size = new T.Vector3()
  private axis = new T.Vector3(0, 1, 0)
  private floors = new WeakMap<Pickup, number>()
  // In the material of the spent brass, with a colour for each as that has, so
  // that the first box dropped has no shader to wait for.
  constructor(material: T.Material) {
    super(carton(), material, finds.cap)
    this.instanceColor = new T.InstancedBufferAttribute(new Float32Array(finds.cap * 3).fill(1), 3)
    this.count = 0
    this.visible = this.frustumCulled = false
    this.name = 'rounds'
  }
  // `floor`: the road as it is drawn, which its paint raises over the run's own.
  show(pickups: readonly Pickup[], p: Player, tick: number, floor: (x: number, z: number, y: number) => number) {
    let n = 0
    for (const a of pickups) {
      if (!a.until || n >= finds.cap || a.inside !== p.inside || Math.abs(a.x - p.x) > 45 || Math.abs(a.z - p.z) > 45) continue
      const left = Math.min(1, Math.max(0, (a.until - tick) / 180))
      // A little over life size: it has to be seen among the dead.
      this.size.setScalar(1.2)
      let y = this.floors.get(a)
      if (y === undefined) this.floors.set(a, (y = a.inside ? a.y : floor(a.x, a.z, a.y)))
      this.at.set(a.x, y + 0.004 - 0.2 * (1 - left), a.z)
      this.setMatrixAt(n++, this.m.compose(this.at, this.q.setFromAxisAngle(this.axis, hash(a.id) % 7), this.size))
    }
    this.count = n
    this.visible = n > 0
    if (n) this.instanceMatrix.needsUpdate = true
  }
}
