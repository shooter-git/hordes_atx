// node pipeline/monuments/pack.mjs <dir with the raw casts> [public/models/monuments/figures.bin]
// Thins every figure to two levels, quantizes and compresses them into the one
// file src/bronzeFigures.ts reads. Needs `npm ci` in pipeline/ (meshoptimizer).
import { existsSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { MeshoptEncoder } from 'meshoptimizer'
import { thin } from './thin.mjs'

const [from, out = 'public/models/monuments/figures.bin'] = process.argv.slice(2)
await MeshoptEncoder.ready
const STRIDE = 12,
  SCALE = 1 / 8000
// Groups with a horse or a second person in them, and small plain things.
const near = { ranger: 4600, cowboy: 5000, vaquero: 4200, longhorn: 2600, fireman: 3200, goat: 1300, eagle: 2200, boy: 1700, girl: 1700, runner: 1700 }
const chunks = []
let offset = 0
const keep = (bytes) => {
  const at = [offset, bytes.length],
    pad = -bytes.length & 3
  chunks.push(bytes, new Uint8Array(pad))
  offset += bytes.length + pad
  return at
}
function level(path, want) {
  const g = thin(path, want),
    count = g.ao.length,
    data = new Uint8Array(count * STRIDE),
    v = new DataView(data.buffer)
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 3; k++) {
      v.setInt16(i * STRIDE + k * 2, Math.round(g.v[i * 3 + k] / SCALE), true)
      v.setInt8(i * STRIDE + 8 + k, Math.round(g.n[i * 3 + k] * 127))
    }
    v.setUint8(i * STRIDE + 6, Math.round(Math.min(1, Math.max(0, g.ao[i])) * 255))
  }
  // Neighbours next to each other, in the order the triangles meet them.
  const [remap, unique] = MeshoptEncoder.reorderMesh(g.t, true, true),
    sorted = new Uint8Array(unique * STRIDE)
  for (let i = 0; i < count; i++) if (remap[i] !== 0xffffffff) sorted.set(data.subarray(i * STRIDE, (i + 1) * STRIDE), remap[i] * STRIDE)
  const index = new Uint8Array(new Uint16Array(g.t).buffer)
  return { vertices: unique, indices: g.t.length, v: keep(MeshoptEncoder.encodeVertexBuffer(sorted, unique, STRIDE)), i: keep(MeshoptEncoder.encodeIndexBuffer(index, g.t.length, 2)) }
}
const figures = {}
for (const name of readdirSync(from).filter((f) => f.endsWith('.ao')).map((f) => f.slice(0, -3)).sort()) {
  if (!existsSync(`${from}/${name}.foci`)) throw Error(name + ' was not finished')
  const want = near[name] ?? 2400
  figures[name] = { near: level(`${from}/${name}`, want), far: level(`${from}/${name}`, Math.round(want * 0.21)) }
  console.log(name, figures[name].near.indices / 3, figures[name].far.indices / 3)
}
const head = Buffer.from(JSON.stringify({ stride: STRIDE, scale: SCALE, figures })),
  pad = Buffer.alloc(-head.length & 3, ' '),
  size = Buffer.alloc(4)
size.writeUInt32LE(head.length + pad.length)
writeFileSync(out, Buffer.concat([size, head, pad, ...chunks]))
console.log(out, statSync(out).size, 'bytes')
