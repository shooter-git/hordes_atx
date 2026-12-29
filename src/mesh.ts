import * as T from 'three'
import { free } from './free'
import { normals, sphere } from './meshMath'
import { packed, unpacked, type Packed } from './packed'
import type { Point } from './world'
export type V = [number, number, number]
// Linear channels of every colour used so far. Converting one from sRGB costs
// more than everything else about a vertex, and the city has a few thousand.
const tints = new Map<number, ArrayLike<number>>()
let tinted = NaN,
  tone: ArrayLike<number> = [0, 0, 0]
export function shade(c: number) {
  if (c === tinted) return tone
  let found = tints.get(c)
  if (!found) {
    const { r, g, b } = new T.Color().setHex(c)
    tints.set(c, (found = Float64Array.of(r, g, b)))
  }
  tinted = c
  return (tone = found)
}
const turn = new T.Euler(),
  size = new T.Vector3()
const cube = new T.BoxGeometry(),
  ball = new T.SphereGeometry(1, 10, 7),
  gem = new T.IcosahedronGeometry(1, 0)
const cylinders = new Map<number, T.CylinderGeometry>()
export function random(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export function hash(s: string) {
  let h = 27
  for (const c of s) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0
  return h >>> 0
}
// Vertex colors are already linear. Eight bits would erase dark sRGB shades.
// A single HDR, negative or very dim channel keeps the whole attribute in floats.
function staticColors(rgb: ArrayLike<number>) {
  const data = new Uint16Array(rgb.length)
  for (let i = 0; i < rgb.length; i++) {
    const c = rgb[i]
    if (c !== 0 && !(c >= 1 / 65535 && c <= 1)) return new T.BufferAttribute(new Float32Array(rgb), 3)
    data[i] = Math.round(c * 65535)
  }
  return new T.BufferAttribute(data, 3, true)
}

// Four bytes a vertex: a graphics card wants each one to start on a multiple of
// four, so the last is spare. The direction is off by less than half a degree.
// The two faces of a leaf on the same corners cancel out. A direction of nothing
// lights to no number at all, and the glow at Ultra spreads one such pixel over
// the whole picture: those look up.
function staticNormals(src: ArrayLike<number>) {
  const count = src.length / 3,
    data = new Int8Array(count * 4)
  for (let i = 0; i < count; i++) {
    data[i * 4] = Math.round(src[i * 3] * 127)
    data[i * 4 + 1] = Math.round(src[i * 3 + 1] * 127)
    data[i * 4 + 2] = Math.round(src[i * 3 + 2] * 127)
    if (!data[i * 4] && !data[i * 4 + 1] && !data[i * 4 + 2]) data[i * 4 + 1] = 127
  }
  return new T.BufferAttribute(data, 4, true)
}

export class Batch {
  pos: number[] = []
  rgb: number[] = []
  uv: number[] = []
  idx: number[] = []
  transform = new T.Matrix4()
  vertex(x: number, y: number, z: number, c: number, u = 0, w = 0, k = 1) {
    const t = shade(c)
    this.rgb.push(t[0] * k, t[1] * k, t[2] * k)
    this.pos.push(x, y, z)
    this.uv.push(u, w)
  }
  triangle(a: number, b: number, c: number) {
    this.idx.push(a, b, c)
  }
  quad(a: V, b: V, c: V, d: V, col: number, u = 1, w = 1, ao = 1, off = 0) {
    const i = this.pos.length / 3
    this.vertex(a[0], a[1], a[2], col, 0, off, ao)
    this.vertex(b[0], b[1], b[2], col, u, off, ao)
    this.vertex(c[0], c[1], c[2], col, u, w + off)
    this.vertex(d[0], d[1], d[2], col, 0, w + off)
    this.triangle(i, i + 1, i + 2)
    this.triangle(i, i + 2, i + 3)
  }
  /** While set, chooses the colour of each flat top. */
  topping?: (p: Point[], y: number, color: number) => number
  cap(p: Point[], y: number, color: number, holes: Point[][] = []) {
    if (this.topping) color = this.topping(p, y, color)
    const i = this.pos.length / 3
    for (const [x, z] of p) this.vertex(x, y, z, color, x / 6, z / 6)
    for (const ring of holes) for (const [x, z] of ring) this.vertex(x, y, z, color, x / 6, z / 6)
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(
      p.map(([x, z]) => new T.Vector2(x, z)),
      holes.map((r) => r.map(([x, z]) => new T.Vector2(x, z)))
    ))
      this.idx.push(i + a, i + c, i + b)
  }
  add(
    g: T.BufferGeometry,
    c: number,
    x: number,
    y: number,
    z: number,
    w = 1,
    h = 1,
    d = 1,
    rx = 0,
    ry = 0,
    rz = 0
  ) {
    const pos = g.attributes.position,
      idx = g.index,
      n = this.pos.length / 3
    const m = this.transform
      .makeRotationFromEuler(turn.set(rx, ry, rz, 'YXZ'))
      .scale(size.set(w, h, d))
      .setPosition(x, y, z).elements
    const plain = pos instanceof T.BufferAttribute && pos.itemSize === 3 && !pos.normalized
    const src = plain
      ? pos.array
      : Float64Array.from({ length: pos.count * 3 }, (_, i) => pos.getComponent((i / 3) | 0, i % 3))
    for (let j = 0; j < pos.count * 3; j += 3) {
      const a = src[j],
        b = src[j + 1],
        e = src[j + 2]
      this.vertex(
        m[0] * a + m[4] * b + m[8] * e + m[12],
        m[1] * a + m[5] * b + m[9] * e + m[13],
        m[2] * a + m[6] * b + m[10] * e + m[14],
        c,
        0,
        0,
        0.83 + Math.min(0.17, b * 0.32)
      )
    }
    const list = idx?.array,
      count = list ? list.length : pos.count
    if (list)
      for (let j = 0; j < count; j += 3) this.triangle(n + list[j], n + list[j + 1], n + list[j + 2])
    else for (let j = 0; j < count; j += 3) this.triangle(n + j, n + j + 1, n + j + 2)
  }
  box(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    ry = 0,
    rx = 0,
    rz = 0
  ) {
    this.add(cube, c, x, y, z, w, h, d, rx, ry, rz)
  }
  oval(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
    low = false
  ) {
    this.add(low ? gem : ball, c, x, y, z, w, h, d, rx, ry, rz)
  }
  cyl(c: number, x: number, y: number, z: number, r: number, h: number, rx = 0, rz = 0, n = 12) {
    if (!cylinders.has(n)) cylinders.set(n, new T.CylinderGeometry(1, 1, 1, n))
    this.add(cylinders.get(n)!, c, x, y, z, r, h, r, rx, 0, rz)
  }
  geo(material?: T.Material) {
    // Direct geo() callers edit raw arrays for morph targets. Subclasses may
    // slice attributes into separate moving parts or override vertex normals.
    const compact = material !== undefined && this.compact
    const { pos, rgb, uv, idx } = this.lists()
    const g = new T.BufferGeometry()
    const position = new Float32Array(pos)
    g.setAttribute('position', new T.BufferAttribute(position, 3))
    g.setAttribute('color', compact ? staticColors(rgb) : new T.BufferAttribute(new Float32Array(rgb), 3))
    // Other materials, including clones, can use UVs for shader tags and CPU
    // picking even when they have no texture assigned at construction time.
    if (
      !compact ||
      (material !== paint && material !== lit) ||
      material.onBeforeCompile !== T.Material.prototype.onBeforeCompile ||
      Object.values(material).some((value) => value?.isTexture)
    )
      g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2))
    let wide = false
    for (let i = idx.length - 1; i >= 0 && !wide; i--) wide = idx[i] >= 65535
    g.setIndex(new T.BufferAttribute(wide ? new Uint32Array(idx) : new Uint16Array(idx), 1))
    // Accumulate area-weighted faces in floats before reducing to unit vectors.
    const normal = normals(position, g.index!.array)
    g.setAttribute('normal', compact ? staticNormals(normal) : new T.BufferAttribute(normal, 3))
    if (compact) free(normal)
    // Unpacked for this geometry alone.
    if (this.parts.length) free(pos, rgb, uv, idx)
    g.boundingSphere = sphere(position)
    return g
  }
  protected get compact() {
    return this.constructor === Batch
  }
  protected lists(): Record<'pos' | 'rgb' | 'uv' | 'idx', ArrayLike<number>> {
    if (!this.parts.length) return this
    this.pack()
    return unpacked(this.parts)
  }
  private parts: Packed[] = []
  /**
   * Puts by what the lists hold, in far fewer bytes, and empties them. What is
   * added later comes after it. The geometry is the same as without.
   */
  pack() {
    if (!this.pos.length) return
    this.parts.push(packed(this))
    this.pos = []
    this.rgb = []
    this.uv = []
    this.idx = []
  }
  /** Moves another batch's contents to the end of this one's. */
  take(from: Batch) {
    this.pack()
    from.pack()
    this.parts.push(...from.parts)
    from.parts = []
  }
  /** Vertices and indices, those put by included. */
  get size() {
    let vertices = this.pos.length / 3,
      indices = this.idx.length
    for (const p of this.parts) {
      vertices += p.tone.length
      indices += p.idx.length
    }
    return { vertices, indices }
  }
  mesh(mat: T.Material = paint) {
    const m = new T.Mesh(this.geo(mat), mat)
    m.castShadow = m.receiveShadow = true
    return m
  }
}
export const paint = new T.MeshStandardMaterial({
  vertexColors: true,
  side: T.DoubleSide,
  roughness: 0.67,
  metalness: 0.17,
})
export const lit = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
