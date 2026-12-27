import * as T from 'three'
import { paint } from './mesh'
import { level, sites, spot, stances, type FigureName, type SiteId, type Stance } from './monumentPlan'
import { download } from './sheets'

// The bronze figures on the Capitol's monuments (docs/monuments.md): one small
// file of sculpted people and animals, fetched once a run is drawn, and stood
// on the stonework of src/monuments.ts. Figures that stand together are one
// mesh, in two levels of detail; the finer one is only made on approach.

type Span = [offset: number, length: number]
type Level = { vertices: number; indices: number; v: Span; i: Span }
export type Foundry = { stride: number; scale: number; figures: Record<FigureName, { near: Level; far: Level }>; data: Uint8Array; decoder: Decoder }
type Decoder = {
  decodeGltfBuffer(target: Uint8Array, count: number, size: number, source: Uint8Array, mode: string, filter?: string): void
}
/** Open figures.bin (pipeline/monuments/pack.mjs). */
export function readBronzes(file: ArrayBuffer, decoder: Decoder): Foundry {
  const size = new DataView(file).getUint32(0, true)
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, size))) as Omit<Foundry, 'data' | 'decoder'>
  return { ...head, data: new Uint8Array(file, 4 + size), decoder }
}
let foundry: Foundry | undefined
let loading: Promise<void> | undefined
export function loadBronzes() {
  if (typeof document === 'undefined') return Promise.resolve()
  loading ??= (async () => {
    const [{ MeshoptDecoder }, bytes] = await Promise.all([
      import('three/addons/libs/meshopt_decoder.module.js'),
      download(new URL('models/monuments/figures.bin', new URL(import.meta.env.BASE_URL, document.baseURI)).href),
    ])
    await MeshoptDecoder.ready
    foundry = readBronzes(bytes, MeshoptDecoder)
  })().catch((e) => {
    console.warn('The bronze figures failed to load', e)
    // Asked for again every frame: wait before another try.
    setTimeout(() => (loading = undefined), 30000)
  })
  return loading
}
/** For benches and tests, which read the file themselves. */
export const useBronzes = (file?: Foundry) => void (foundry = file)

// The switches of `paint`, so the shader is one the city already has.
const bronze = paint.clone()
bronze.roughness = 0.5
bronze.metalness = 0.32

/** What stands close enough together to be one mesh. */
export const clusters: SiteId[][] = [
  ['firemen', 'confederate'],
  ['tejano'],
  ['alamo', 'rangers', 'hood'],
  ['history'],
  ['cowboy', 'hiker'],
  ['children', 'pioneer'],
  ['liberty', 'korea'],
  ['vietnam'],
  ['freedom', 'jones', 'houston'],
]
// Brown metal where hands and rain keep it bare, green in the folds; the old ones have gone darker.
const metals: Partial<Record<SiteId, number>> = { liberty: 0x76897c, firemen: 0x5a4a38, confederate: 0x4b4439, alamo: 0x55493a, hood: 0x4d4538, children: 0x6b5239, tejano: 0x6a4d33, freedom: 0x6b5239, history: 0x5f4630 }
const bare = 0x5c4a37,
  green = new T.Color(0x24332a)

function decoded({ stride, data, decoder }: Foundry, level: Level) {
  const v = new Uint8Array(level.vertices * stride),
    i = new Uint8Array(level.indices * 2)
  const from = ([offset, length]: Span) => data.subarray(offset, offset + length)
  decoder.decodeGltfBuffer(v, level.vertices, stride, from(level.v), 'ATTRIBUTES')
  decoder.decodeGltfBuffer(i, level.indices, 2, from(level.i), 'TRIANGLES')
  return { v: new DataView(v.buffer), i: new Uint16Array(i.buffer) }
}

type Placed = { site: SiteId; stance: Stance; at: T.Vector3 }
class Cluster {
  readonly group = new T.Group()
  readonly middle = new T.Vector3()
  private placed: Placed[]
  private far?: T.Mesh
  private near?: T.Mesh
  constructor(ids: SiteId[], ground: (x: number, z: number) => number) {
    this.placed = ids.flatMap((site) => stances[site]!.map((stance) => {
      const [x, z] = spot(sites[site], stance[1], stance[3])
      // Heights count from the ground at the monument's middle, as its stones do.
      return { site, stance, at: new T.Vector3(x, level(sites[site], ground) + stance[2], z) }
    }))
    for (const p of this.placed) this.middle.addScaledVector(p.at, 1 / this.placed.length)
    this.group.position.copy(this.middle)
  }
  distance(x: number, z: number) {
    let d = Infinity
    for (const { at } of this.placed) d = Math.min(d, Math.hypot(at.x - x, at.z - z))
    return d
  }
  private cast(file: Foundry, detail: 'near' | 'far') {
    const each = new Map<FigureName, ReturnType<typeof decoded>>()
    let vertices = 0,
      indices = 0
    for (const { stance } of this.placed) {
      const level = file.figures[stance[0]][detail]
      if (!each.has(stance[0])) each.set(stance[0], decoded(file, level))
      vertices += level.vertices
      indices += level.indices
    }
    const position = new Float32Array(vertices * 3),
      normal = new Int8Array(vertices * 4),
      color = new Uint16Array(vertices * 3),
      index = vertices > 65535 ? new Uint32Array(indices) : new Uint16Array(indices),
      metal = new T.Color(),
      tone = new T.Color(),
      p = new T.Vector3(),
      m = new T.Matrix4(),
      up = new T.Vector3(0, 1, 0)
    let at = 0,
      used = 0
    for (const { site, stance, at: foot } of this.placed) {
      const { v, i } = each.get(stance[0])!,
        count = v.byteLength / file.stride,
        size = stance[5]
      m.makeRotationAxis(up, (-(sites[site].face + stance[4]) * Math.PI) / 180)
      metal.setHex(metals[site] ?? bare)
      for (let q = 0; q < count; q++) {
        const o = q * file.stride
        p.set(v.getInt16(o, true), v.getInt16(o + 2, true), v.getInt16(o + 4, true)).multiplyScalar(file.scale * size).applyMatrix4(m).add(foot).sub(this.middle)
        p.toArray(position, (at + q) * 3)
        p.set(v.getInt8(o + 8), v.getInt8(o + 9), v.getInt8(o + 10)).transformDirection(m).multiplyScalar(127)
        p.round().toArray(normal, (at + q) * 4)
        const open = v.getUint8(o + 6) / 255
        tone.copy(green).lerp(metal, Math.min(1, open * 1.35)).multiplyScalar(0.35 + 0.8 * open)
        for (let k = 0; k < 3; k++) color[(at + q) * 3 + k] = Math.min(65535, Math.round([tone.r, tone.g, tone.b][k] * 65535))
      }
      for (let q = 0; q < i.length; q++) index[used + q] = i[q] + at
      at += count
      used += i.length
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(position, 3))
    g.setAttribute('normal', new T.BufferAttribute(normal, 4, true))
    g.setAttribute('color', new T.BufferAttribute(color, 3, true))
    g.setIndex(new T.BufferAttribute(index, 1))
    g.computeBoundingSphere()
    const mesh = new T.Mesh(g, bronze)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.name = 'bronze ' + detail
    this.group.add(mesh)
    return mesh
  }
  /** Shows what this distance asks for. True where something that casts a shadow came or went. */
  update(file: Foundry, d: number, close: number, reach: number) {
    const was = this.group.visible && !!this.far
    this.group.visible = d < reach
    if (this.group.visible) this.far ??= this.cast(file, 'far')
    if (d < close) this.near ??= this.cast(file, 'near')
    else if (d > close * 1.4 && this.near) {
      this.near.removeFromParent()
      this.near.geometry.dispose()
      this.near = undefined
    }
    if (this.far) this.far.visible = !this.near
    return was !== (this.group.visible && !!this.far)
  }
  drop() {
    for (const m of [this.near, this.far]) {
      m?.removeFromParent()
      m?.geometry.dispose()
    }
    this.near = this.far = undefined
  }
}

/** Every bronze figure of the Capitol grounds, as near and as fine as the player's place asks for. */
export class Bronzes extends T.Group {
  private clusters: Cluster[]
  constructor(ground: (x: number, z: number) => number) {
    super()
    this.name = 'bronze figures'
    this.clusters = clusters.map((ids) => new Cluster(ids, ground))
    for (const c of this.clusters) this.add(c.group)
  }
  /** `there`: whether the stones they stand on are drawn. True where the street's shadows have to be drawn again. */
  stream(x: number, z: number, quality: number, there: boolean) {
    const shown = this.visible
    this.visible = there && !!foundry
    if (!foundry) return false
    if (!there) {
      if (shown) for (const c of this.clusters) c.drop()
      return shown
    }
    let changed = !shown
    // At the far edge a figure is some five pixels high.
    for (const c of this.clusters) if (c.update(foundry, c.distance(x, z), [14, 22, 32, 45][quality], [170, 230, 310, 400][quality])) changed = true
    return changed
  }
}
