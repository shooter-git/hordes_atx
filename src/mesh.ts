import * as T from 'three'
import type { Point } from './world'
export type V = [number, number, number]
const tint = new T.Color(),
  v = new T.Vector3()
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
function staticColors(rgb: number[]) {
  const data = new Uint16Array(rgb.length)
  for (let i = 0; i < rgb.length; i++) {
    const c = rgb[i]
    if (c !== 0 && !(c >= 1 / 65535 && c <= 1)) return new T.Float32BufferAttribute(rgb, 3)
    data[i] = Math.round(c * 65535)
  }
  return new T.BufferAttribute(data, 3, true)
}

function staticNormals(src: ArrayLike<number>) {
  const data = new Int16Array(src.length)
  for (let i = 0; i < src.length; i++) data[i] = Math.round(src[i] * 32767)
  return new T.BufferAttribute(data, 3, true)
}

export class Batch {
  pos: number[] = []
  rgb: number[] = []
  uv: number[] = []
  idx: number[] = []
  transform = new T.Matrix4()
  vertex(x: number, y: number, z: number, c: number, u = 0, w = 0, k = 1) {
    tint.setHex(c)
    this.rgb.push(tint.r * k, tint.g * k, tint.b * k)
    this.pos.push(x, y, z)
    this.uv.push(u, w)
  }
  quad(a: V, b: V, c: V, d: V, col: number, u = 1, w = 1, ao = 1, off = 0) {
    const i = this.pos.length / 3
    this.vertex(...a, col, 0, off, ao)
    this.vertex(...b, col, u, off, ao)
    this.vertex(...c, col, u, w + off)
    this.vertex(...d, col, 0, w + off)
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  cap(p: Point[], y: number, color: number, holes: Point[][] = []) {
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
      .makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ'))
      .scale(v.set(w, h, d))
      .setPosition(x, y, z)
    for (let j = 0; j < pos.count; j++) {
      v.fromBufferAttribute(pos, j).applyMatrix4(m)
      this.vertex(v.x, v.y, v.z, c, 0, 0, 0.83 + Math.min(0.17, pos.getY(j) * 0.32))
    }
    for (let j = 0; j < (idx?.count ?? pos.count); j++) this.idx.push(n + (idx ? idx.getX(j) : j))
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
    const compact = material !== undefined && this.constructor === Batch
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('color', compact ? staticColors(this.rgb) : new T.Float32BufferAttribute(this.rgb, 3))
    // Other materials, including clones, can use UVs for shader tags and CPU
    // picking even when they have no texture assigned at construction time.
    if (
      !compact ||
      (material !== paint && material !== lit) ||
      material.onBeforeCompile !== T.Material.prototype.onBeforeCompile ||
      Object.values(material).some((value) => value?.isTexture)
    )
      g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    g.setIndex(this.idx)
    // Accumulate area-weighted faces in floats before reducing to unit vectors.
    g.computeVertexNormals()
    if (compact) g.setAttribute('normal', staticNormals(g.attributes.normal.array))
    g.computeBoundingSphere()
    return g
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
