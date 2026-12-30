import * as T from 'three'
import { indoors } from './arsenalShade'

// The small screen on the back of the thermal imager while it is carried: cold
// roofs and streets that go by as its holder turns, and its charge. It is dim
// and far too coarse to find anybody in. The real picture is drawn once it is
// at the eye. Painted by the corner, so it needs no texture and no shader of
// its own.
const across = 32,
  down = 24,
  corner = Math.PI / 2,
  // Which way the streets downtown run.
  grid = 0.32
const share = (n: number) => {
  const v = Math.sin(n * 127.1) * 43758.5
  return v - Math.floor(v)
}

export class ImagerScreen {
  private readonly glass = new T.MeshBasicMaterial({ vertexColors: true })
  private readonly picture = new T.BufferGeometry()
  private since = 1
  private awake = 0
  private seed = 1
  /** afar: on somebody else's, seen from outside, the picture it was made with. */
  constructor(private afar: boolean) {}
  /** Put it in place of the model's own glass. */
  fit(part: T.Mesh) {
    part.material = this.glass
    this.awake = 0
    if (this.afar) return
    if (!this.picture.index) this.cut(part.geometry)
    part.geometry = this.picture
    this.since = 1
  }
  /** Into small squares, as large as the glass. */
  private cut(glass: T.BufferGeometry) {
    glass.computeBoundingBox()
    const { min, max } = glass.boundingBox!,
      wide = max.x - min.x,
      tall = max.y - min.y
    const at: number[] = [],
      index: number[] = []
    const patch = (x: number, y: number, z: number, w: number, h: number, nx: number, ny: number) => {
      const first = at.length / 3
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) at.push(x + (w * i) / nx, y + (h * j) / ny, z)
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const a = first + i + j * (nx + 1),
            b = a + nx + 1
          index.push(a, a + 1, b + 1, a, b + 1, b)
        }
    }
    patch(min.x, min.y, min.z, wide, tall, across, down)
    // Five marks for the charge at the foot, on the side the hood leaves in view.
    for (let i = 0; i < 5; i++) patch(min.x + wide * (0.652 + 0.062 * i), min.y + tall * 0.055, min.z + 0.0004, wide * 0.05, tall * 0.045, 1, 1)
    this.picture.setAttribute('position', new T.Float32BufferAttribute(at, 3))
    this.picture.setAttribute('color', new T.BufferAttribute(new Float32Array(at.length), 3).setUsage(T.DynamicDrawUsage))
    this.picture.setIndex(index)
  }
  /** charge: per cent. raised: 0 at the hip, 1 at the eye. black: what is hot is black. */
  update(dt: number, look: { yaw: number; pitch: number }, charge: number, raised: number, black: boolean) {
    // It wakes a moment after it is taken up, and goes out with its battery.
    this.awake = Math.min(1, Math.max(0, this.awake + (charge > 0 ? dt / 0.7 : -dt / 0.12)))
    const lit = this.awake < 0.5 ? this.awake * 0.5 : this.awake < 0.62 ? 0.12 : this.awake
    this.glass.color.setScalar(lit * (0.62 + 0.38 * raised))
    this.since += dt
    if (this.afar || this.since < 0.08) return
    this.since = 0
    const { array } = this.picture.attributes.color,
      closed = indoors.value > 0.5
    let k = 0
    const dot = (v: number, r = 0.74, g = 0.9, b = 1) => {
      array[k++] = v * r
      array[k++] = v * g
      array[k++] = v * b
    }
    for (let j = 0; j <= down; j++)
      for (let i = 0; i <= across; i++) {
        const a = look.yaw + (i / across - 0.5) * 0.8,
          e = look.pitch + (j / down - 0.5) * 0.6,
          // How far this is from looking down a street, and how near the ground is.
          off = closed ? 1 : Math.abs(a - grid - Math.round((a - grid) / corner) * corner),
          near = Math.min(1, -e * 2.2),
          house = Math.floor(a * 7.3),
          roof = closed ? 9 : off < 0.04 ? 0 : (0.05 + 0.14 * share(house)) * (0.7 + 2.4 * off)
        let v = e > roof ? 0.012 : e > -0.03 ? 0.045 + 0.075 * share(house + 0.5) : 0.055 + 0.07 * near + (off < 0.03 + 0.5 * near ? 0.06 : 0)
        if (black) v = 0.24 - 0.85 * v
        this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
        dot(Math.max(0.006, v + (this.seed / 4294967296 - 0.5) * 0.035))
      }
    const marks = Math.ceil(charge / 20)
    // Amber once there is one left.
    const [v, r, g, b] = marks === 1 ? [0.8, 1, 0.42, 0.1] : [0.6, 0.8, 1, 0.9]
    for (let i = 0; i < 20; i++) dot(i < 4 * marks ? v : 0.05, r, g, b)
    this.picture.attributes.color.needsUpdate = true
  }
}
