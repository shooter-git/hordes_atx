// node pipeline/survivors/pack.mjs <dir with raw/ and the painted sheets> [public/models/survivors]
// Thins, quantizes and compresses the six people into one file, which
// src/survivors.ts reads, and encodes their sheets as KTX2. Needs `npm ci` in
// pipeline/ (meshoptimizer) and the game's own basisu.
import { execFile } from 'node:child_process'
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'

const [from, out = 'public/models/survivors'] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
await MeshoptEncoder.ready
await MeshoptSimplifier.ready
MeshoptSimplifier.useExperimentalFeatures = true
const people = JSON.parse(readFileSync(join(from, 'raw/index.json'), 'utf8'))
const read = (name, Type) => {
  const b = readFileSync(join(from, 'raw', name))
  return new Type(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))
}
const chunks = []
let offset = 0
const keep = (bytes) => {
  const at = [offset, bytes.length],
    pad = -bytes.length & 3
  chunks.push(bytes, new Uint8Array(pad))
  offset += bytes.length + pad
  return at
}
const STRIDE = 24,
  SCALE = 1 / 16000
const types = [['pos', Float32Array], ['nor', Float32Array], ['uv', Float32Array], ['part', Uint8Array], ['joint', Uint8Array], ['weight', Uint8Array], ['idx', Uint32Array]]

// Made of pieces that hang free: pruning would take the whole of them away.
const loose = new Set(['pack', 'straps', 'hair', 'hat', 'team'])

/** A hat without its lining, which would come through the crown once there is little left of both. */
function unlined({ pos, nor, idx }) {
  const low = [9, 9, 9],
    high = [-9, -9, -9]
  pos.forEach((q, i) => {
    low[i % 3] = Math.min(low[i % 3], q)
    high[i % 3] = Math.max(high[i % 3], q)
  })
  // Seen from the middle of the head, at the band.
  const middle = [0, low[1], high[2] - 0.1],
    // Caps are lower than a beanie, and the underside of their brims is seen.
    brim = high[1] - low[1] < 0.12 ? low[2] + 0.085 : -9
  const lining = (i) => {
    if (nor[i * 3 + 1] < -0.4 && pos[i * 3 + 2] < brim && pos[i * 3 + 1] < low[1] + 0.036) return false
    const d = [0, 1, 2].map((k) => pos[i * 3 + k] - middle[k])
    return d.reduce((t, q, k) => t + q * nor[i * 3 + k], 0) < -0.2 * Math.hypot(...d)
  }
  return idx.filter((_, i, all) => [0, 1, 2].filter((k) => lining(all[i - (i % 3) + k])).length < 2)
}

function level(pieces, want) {
  const index = []
  let count = 0,
    bare = 0
  const total = pieces.reduce((n, p) => n + p.vertices, 0)
  const data = new Uint8Array(total * STRIDE),
    v = new DataView(data.buffer)
  for (const p of pieces) {
    const { src } = p,
      n = p.vertices
    let idx = src.idx
    if (want === 'less' && p.kind === 'hat') idx = unlined(src)
    if (idx.length / 3 > p[want]) {
      // The sheet, the light and the bones all have a say in what may go.
      const a = new Float32Array(n * 8)
      const side = (i, bones) => bones.reduce((s, b) => s + [0, 1, 2, 3].reduce((q, k) => q + (src.joint[i * 4 + k] === b ? src.weight[i * 4 + k] : 0), 0), 0) / 255
      for (let i = 0; i < n; i++) {
        a.set(src.nor.subarray(i * 3, i * 3 + 3), i * 8)
        a.set(src.uv.subarray(i * 2, i * 2 + 2), i * 8 + 3)
        a[i * 8 + 5] = side(i, [4, 8, 6, 10])
        a[i * 8 + 6] = side(i, [22, 23, 13])
        a[i * 8 + 7] = side(i, [3, 7, 5, 9])
      }
      const lock = new Uint8Array(n)
      const w = p.kind === 'skin' ? [0.4, 0.4, 0.4, 2, 2, 0.2, 0.8, 0.2] : p.kind === 'hair' ? [0.1, 0.1, 0.1, 1.5, 1.5, 0, 0, 0] : [0.35, 0.35, 0.35, 2, 2, 0.3, 0, 0.3]
      idx = MeshoptSimplifier.simplifyWithAttributes(idx, src.pos, 3, a, 8, w, lock, p[want] * 3, 1, want === 'less' && !loose.has(p.kind) ? ['Prune'] : [])[0]
    }
    for (const i of idx) index.push(i + count)
    if (!p.back) bare = index.length
    for (let i = 0; i < n; i++) {
      const o = (count + i) * STRIDE
      for (let k = 0; k < 3; k++) v.setInt16(o + k * 2, Math.round(src.pos[i * 3 + k] / SCALE), true)
      v.setUint16(o + 6, src.part[i], true)
      for (let k = 0; k < 3; k++) v.setInt8(o + 8 + k, Math.round(src.nor[i * 3 + k] * 63) * 2)
      for (let k = 0; k < 2; k++) v.setUint16(o + 12 + k * 2, Math.round(src.uv[i * 2 + k] * 8191) * 8, true)
      data.set(src.joint.subarray(i * 4, i * 4 + 4), o + 16)
      data.set(src.weight.subarray(i * 4, i * 4 + 4), o + 20)
    }
    count += n
  }
  // What is on their back stays last: vehicles leave it out.
  const front = new Uint32Array(index.slice(0, bare)),
    back = new Uint32Array(index.slice(bare))
  const [r1] = MeshoptEncoder.reorderMesh(front, true, true)
  const undo = new Uint32Array(total)
  r1.forEach((to, i) => to !== 0xffffffff && (undo[to] = i))
  const [r2] = MeshoptEncoder.reorderMesh(back, true, true)
  const undo2 = new Uint32Array(total)
  r2.forEach((to, i) => to !== 0xffffffff && (undo2[to] = i))
  const all = new Uint32Array([...Array.from(front, (i) => undo[i]), ...Array.from(back, (i) => undo2[i])])
  const place = new Map(),
    order = []
  const list = Array.from(all, (i) => {
    if (!place.has(i)) place.set(i, order.push(i) - 1)
    return place.get(i)
  })
  const packed = new Uint8Array(order.length * STRIDE)
  order.forEach((i, to) => packed.set(data.subarray(i * STRIDE, (i + 1) * STRIDE), to * STRIDE))
  return {
    vertices: order.length,
    indices: list.length,
    bare,
    v: keep(MeshoptEncoder.encodeGltfBuffer(packed, order.length, STRIDE, 'ATTRIBUTES')),
    i: keep(MeshoptEncoder.encodeGltfBuffer(new Uint8Array(new Uint16Array(list).buffer), list.length, 2, 'TRIANGLES')),
  }
}
const entries = people.map(({ parts, bones, hands, feet, pieces }, k) => {
  for (const p of pieces) p.src = Object.fromEntries(types.map(([t, Type]) => [t, read(`${p.name}.${t}`, Type)]))
  // The boots' tops are inside the trousers, and come out through them when an
  // ankle bends: they end a little above the hem.
  const suit = pieces.find((p) => p.kind === 'suit').src.pos,
    boots = pieces.find((p) => p.kind === 'shoes').src
  let hem = 9
  for (let i = 1; i < suit.length; i += 3) hem = Math.min(hem, suit[i])
  if (hem < 0.12) {
    const low = (i) => boots.pos[i * 3 + 1] < hem + 0.045
    boots.idx = boots.idx.filter((_, i, all) => [0, 1, 2].some((k) => low(all[i - (i % 3) + k])))
  }
  const full = level(pieces, 'full'),
    less = level(pieces, 'less')
  console.log(k, full.vertices, 'corners', full.indices / 3, 'triangles, less', less.vertices, less.indices / 3, '-', full.v[1] + full.i[1], '+', less.v[1] + less.i[1], 'bytes')
  return { parts, bones, hands, feet, full, less }
})
const head = Buffer.from(JSON.stringify({ stride: STRIDE, scale: SCALE, people: entries }))
const pad = Buffer.alloc(-(head.length + 4) & 3, 32),
  size = Buffer.alloc(4)
size.writeUInt32LE(head.length + pad.length)
writeFileSync(join(out, 'survivors.bin'), Buffer.concat([size, head, pad, ...chunks]))
const weigh = (f) => console.log(f, statSync(join(out, f)).size)
weigh('survivors.bin')
if (!process.env.SKIP_SHEETS)
  await Promise.all(
    [
      ['color', ['-q', process.env.COLOR ?? '255']],
      ['skin', ['-q', process.env.SKIN ?? '190']],
      ['normal', ['-normal_map', '-q', process.env.RELIEF ?? '200']],
    ].map(async ([kind, flags]) => {
      await promisify(execFile)('node_modules/.bin/basisu-linux-x64', ['-file', join(from, `${kind}.png`), '-ktx2', '-mipmap', ...flags, '-output_file', join(out, `survivors-${kind}.ktx2`)])
      weigh(`survivors-${kind}.ktx2`)
    })
  )
