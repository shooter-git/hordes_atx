// node pipeline/survivors/pack.mjs <parts.npz unpacked> <painted sheets> [public/models/survivors]
// Quantizes and compresses the living's clothes and heads into one file, which
// src/infected.ts reads, and encodes their one sheet as KTX2. Needs `npm ci` in
// pipeline/ (meshoptimizer) and the game's own basisu.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'

const [arrays, sheets, out = 'public/models/survivors'] = process.argv.slice(2)
const basisu = 'node_modules/.bin/basisu-linux-x64'
mkdirSync(out, { recursive: true })
await MeshoptEncoder.ready
await MeshoptSimplifier.ready
MeshoptSimplifier.useExperimentalFeatures = true
const info = JSON.parse(readFileSync(join(arrays, 'index.json'), 'utf8'))
const read = (name, Type) => {
  const b = readFileSync(join(arrays, name))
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
const bodies = {}
let faces
for (const [name, { vertices: n, shoulder }] of Object.entries(info)) {
  const src = Object.fromEntries([['pos', Float32Array], ['nor', Float32Array], ['uv', Float32Array], ['joint', Uint8Array], ['weight', Uint8Array], ['idx', Uint32Array]].map(([k, Type]) => [k, read(`${name}.${k}`, Type)]))
  const attributes = new Float32Array(n * 5)
  for (let i = 0; i < n; i++) {
    attributes.set(src.nor.subarray(i * 3, i * 3 + 3), i * 5)
    attributes.set(src.uv.subarray(i * 2, i * 2 + 2), i * 5 + 3)
  }
  const idx = src.idx.slice()
  // The seam down the middle of the trousers must stay where its mirror image is.
  const lock = new Uint8Array(n)
  if (name === 'bottom_lower') for (let i = 0; i < n; i++) lock[i] = Number(Math.abs(src.pos[i * 3]) < 1e-4)
  // Further off, and on a phone: the same corners, fewer of them.
  const [small] = MeshoptSimplifier.simplifyWithAttributes(idx, src.pos, 3, attributes, 5, [0.3, 0.3, 0.3, 2, 2], lock, Math.floor((idx.length * 0.4) / 3) * 3, 0.03, [])
  const [remap, unique] = MeshoptEncoder.reorderMesh(idx, true, true)
  const data = new Uint8Array(unique * STRIDE),
    v = new DataView(data.buffer)
  for (let i = 0; i < n; i++) {
    const j = remap[i]
    if (j === 0xffffffff) continue
    const o = j * STRIDE
    for (let a = 0; a < 3; a++) v.setInt16(o + a * 2, Math.round(src.pos[i * 3 + a] / SCALE), true)
    // Seven bits hold a normal the relief sheet corrects anyway.
    for (let a = 0; a < 3; a++) v.setInt8(o + 8 + a, Math.round(src.nor[i * 3 + a] * 63) * 2)
    for (let a = 0; a < 2; a++) v.setUint16(o + 12 + a * 2, Math.round(Math.min(1, Math.max(0, a ? 1 - src.uv[i * 2 + 1] : src.uv[i * 2])) * 8191) * 8, true)
    data.set(src.joint.subarray(i * 4, i * 4 + 4), o + 16)
    data.set(src.weight.subarray(i * 4, i * 4 + 4), o + 20)
  }
  const vertices = keep(MeshoptEncoder.encodeGltfBuffer(data, unique, STRIDE, 'ATTRIBUTES'))
  const level = (list) => ({ vertices: unique, indices: list.length, v: vertices, i: keep(MeshoptEncoder.encodeGltfBuffer(new Uint8Array(new Uint16Array(list).buffer), list.length, 2, 'TRIANGLES')) })
  const less = small.map((i) => remap[i])
  bodies[name] = { shoulder, parts: [name.split('_')[0]], full: level(idx), less: level(less) }
  if (name === 'head_head') {
    // Six people's heads: how far each corner lies from the first shape, and how
    // much of it is hair and how much the photograph of the face.
    const at = read('heads', Float32Array),
      hair = read('hairy', Uint8Array),
      seen = read('seen', Uint8Array),
      count = at.length / 3 / n
    faces = { count, stride: 8, vertices: unique, at: [] }
    for (let k = 0; k < count; k++) {
      const rows = new Uint8Array(unique * 8),
        w = new DataView(rows.buffer)
      for (let i = 0; i < n; i++) {
        const j = remap[i]
        if (j === 0xffffffff) continue
        // Quarter millimetres do for a face.
        for (let a = 0; a < 3; a++) w.setInt16(j * 8 + a * 2, Math.round((at[(k * n + i) * 3 + a] - src.pos[i * 3 + a]) * 4000), true)
        rows[j * 8 + 6] = hair[k * n + i] & 0xf8
        rows[j * 8 + 7] = seen[k * n + i] & 0xf8
      }
      faces.at.push(keep(MeshoptEncoder.encodeGltfBuffer(rows, unique, 8, 'ATTRIBUTES')))
    }
  }
  console.log(name, unique, 'corners', idx.length / 3, 'triangles, less', less.length / 3, '-', vertices[1], 'bytes')
}
const head = Buffer.from(JSON.stringify({ stride: STRIDE, scale: SCALE, bodies, faces }))
const pad = Buffer.alloc(-(head.length + 4) & 3, 32),
  size = Buffer.alloc(4)
size.writeUInt32LE(head.length + pad.length)
writeFileSync(join(out, 'survivors.bin'), Buffer.concat([size, head, pad, ...chunks]))
const weigh = (f) => console.log(f, statSync(join(out, f)).size)
weigh('survivors.bin')
for (const [kind, flags] of [
  ['color', ['-q', process.env.COLOR ?? '150']],
  ['normal', ['-normal_map', '-q', process.env.RELIEF ?? '150']],
]) {
  if (process.env.SKIP_SHEETS) break
  execFileSync(basisu, ['-file', join(sheets, `${kind}.png`), '-ktx2', '-mipmap', ...flags, '-output_file', join(out, `survivors-${kind}.ktx2`)], { stdio: 'ignore' })
  weigh(`survivors-${kind}.ktx2`)
}
