import * as T from 'three'
import { Batch } from './mesh'

// Assign finishes before Batch applies corner shading. Dark rubber must
// stay matte next to a dark metal, and highlights should follow the paint.
const palette = new Map<number, number[]>()
function finish(colors: number[], rough: number, metal: number, wood = 0, relief = 0.3) {
  const values = [rough, metal, wood, relief].map((v) => Math.round(v * 255))
  for (const color of colors) palette.set(color, values)
}
finish(
  [
    0x191d22, 0x12191e, 0x151b19, 0x171d23, 0x191e20, 0x50585c, 0x383e43, 0x252b30, 0x414953, 0x43494d,
    0x3a4249, 0x363c40, 0x333a40,
  ],
  0.385,
  0.76,
  0,
  0.24
)
finish(
  [0x343336, 0x252425, 0x282e31, 0x2a3130, 0x262626, 0x1c292e, 0x2a2a26, 0x373636, 0x333738, 0x424849],
  0.76,
  0.025,
  0,
  0.87
)
finish(
  [
    0x88909a, 0xaeb5b9, 0xb3b29e, 0x959688, 0x848275, 0x606563, 0x9b835c, 0xc88947, 0xcca470, 0xced0bd,
    0xba753d, 0xf1c973, 0xbb9554, 0xbe823e, 0xe7b060, 0xb8b6a4,
  ],
  0.29,
  0.91,
  0,
  0.17
)
finish([0x855035, 0x59372a, 0x805136, 0x442b21, 0x6b3820], 0.41, 0.03, 1, 0.42)
finish(
  [
    0x95603e, 0xaa6439, 0xd18b4e, 0x412217, 0x231917, 0x512817, 0x853e1d, 0x491710, 0xbd5121, 0xf7af4b,
    0xffca74, 0xf3be74, 0x733d22,
  ],
  0.45,
  0.03,
  0.5,
  0.43
)
finish([0x9a9992, 0x878680], 0.94, 0, 0, 1)
finish([0x344c31, 0x36592d, 0x3d5332], 0.16, 0.07, 0, 0.05)
// The low blue channel designates polished smoke glass. Wood uses .5 or 1.
finish([0x315466], 0.18, 0.44, 0.125, 0.012)
finish([0x4c3028, 0x231e1b, 0x302622], 0.64, 0.018, 0, 0.85)
finish([0xb49a74], 0.88, 0, 0, 0.96)
const enamel = [135, 36, 0, 74]
export class Coated extends Batch {
  // Four distances to real trim edges, interpolated in local space. Leave
  // unmarked faces alone. No triangle diagonal or cylinder seam is a rim.
  private borders: number[] = []
  private distance(i: number, j: number) {
    const a = i * 3,
      b = j * 3
    return Math.min(
      65535,
      Math.round(
        65535 *
          Math.hypot(
            this.pos[a] - this.pos[b],
            this.pos[a + 1] - this.pos[b + 1],
            this.pos[a + 2] - this.pos[b + 2]
          )
      )
    )
  }
  band(first: number, count: number) {
    for (let i = first; i < first + count; i++) {
      const d = this.distance(i, i + count)
      this.borders[i * 4] = this.borders[(i + count) * 4 + 1] = 0
      this.borders[i * 4 + 1] = this.borders[(i + count) * 4] = d
    }
  }
  override box(...args: Parameters<Batch['box']>) {
    const start = this.pos.length / 3
    super.box(...args)
    // BoxGeometry emits four unique vertices per planar face in row order.
    for (let i = start; i < this.pos.length / 3; i += 4) {
      const w = this.distance(i, i + 1),
        h = this.distance(i, i + 2)
      for (let j = 0; j < 4; j++) {
        const k = 4 * (i + j)
        this.borders[k] = j & 1 ? w : 0
        this.borders[k + 1] = j & 1 ? 0 : w
        this.borders[k + 2] = j & 2 ? h : 0
        this.borders[k + 3] = j & 2 ? 0 : h
      }
    }
  }
  private finish: number[] = []
  override vertex(x: number, y: number, z: number, c: number, u = 0, w = 0, k = 1) {
    super.vertex(x, y, z, c, u, w, k)
    this.borders.push(65535, 65535, 65535, 65535)
    this.finish.push(...(palette.get(c) ?? enamel))
  }
  // The imported artwork contains split normals from Blender's weighted
  // normal modifier. Keep those planes flat at the edge of a bevel.
  private normals: number[] = []
  sculptedNormal(x: number, y: number, z: number) {
    const d = Math.hypot(x, y, z)
    if (d) this.normals.push(this.pos.length / 3 - 1, x / d, y / d, z / d)
  }
  override geo() {
    const g = super.geo()
    const a = this.normals
    for (let i = 0; i < a.length; i += 4) g.attributes.normal.setXYZ(a[i], a[i + 1], a[i + 2], a[i + 3])
    g.setAttribute('border', new T.Uint16BufferAttribute(this.borders, 4, true))
    g.setAttribute('coating', new T.Uint8BufferAttribute(this.finish, 4, true))
    return g
  }
}
