// node pipeline/infected/pack.mjs <exported arrays> <painted sheets> [public/models/infected]
// Quantizes, reduces and compresses the bodies into one file and encodes each
// painted sheet as KTX2. Needs `npm ci` in pipeline/ (meshoptimizer) and the
// game's own basisu.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { materials, outfit, packed } from './gear.mjs'
import { inside, under } from './under.mjs'

const [arrays, sheets, out = 'public/models/infected'] = process.argv.slice(2)
const basisu = 'node_modules/.bin/basisu-linux-x64'
mkdirSync(out, { recursive: true })
await MeshoptEncoder.ready
await MeshoptDecoder.ready
await MeshoptSimplifier.ready
MeshoptSimplifier.useExperimentalFeatures = true
const index = JSON.parse(readFileSync(join(arrays, 'index.json'), 'utf8'))
const chunks = []
let offset = 0
const keep = (bytes) => {
  const at = [offset, bytes.length]
  chunks.push(bytes)
  offset += bytes.length
  const pad = -offset & 3
  if (pad) {
    chunks.push(new Uint8Array(pad))
    offset += pad
  }
  return at
}
const STRIDE = 24
// A reducer can leave the odd corner far off the body, or a triangle with no
// area: neither may reach the game.
function sound(src, idx) {
  const out = []
  for (let i = 0; i < idx.length; i += 3) {
    const t = [idx[i], idx[i + 1], idx[i + 2]]
    if (new Set(t).size < 3) continue
    if (t.some((v) => Math.abs(src.pos[v * 3]) > 0.45 || Math.abs(src.pos[v * 3 + 2]) > 0.4 || src.pos[v * 3 + 1] < 0 || src.pos[v * 3 + 1] > 1.9)) continue
    const edge = Math.max(...[[0, 1], [1, 2], [2, 0]].map(([a, b]) => Math.hypot(...[0, 1, 2].map((k) => src.pos[t[a] * 3 + k] - src.pos[t[b] * 3 + k]))))
    if (edge > 0.3) continue
    out.push(...t)
  }
  return new Uint32Array(out)
}
function encode(n, src, idx) {
  const [remap, unique] = MeshoptEncoder.reorderMesh(idx, true, true)
  const data = new ArrayBuffer(unique * STRIDE)
  const v = new DataView(data)
  for (let i = 0; i < n; i++) {
    const j = remap[i]
    if (j === undefined || j === 0xffffffff) continue
    const o = j * STRIDE
    for (let a = 0; a < 3; a++) v.setInt16(o + a * 2, Math.round(src.pos[i * 3 + a] * 16000), true)
    v.setUint16(o + 6, src.part[i], true)
    for (let a = 0; a < 3; a++) v.setInt8(o + 8 + a, Math.round(src.nor[i * 3 + a] * 127))
    for (let a = 0; a < 2; a++) v.setUint16(o + 12 + a * 2, Math.round(Math.min(1, Math.max(0, a ? 1 - src.uv[i * 2 + 1] : src.uv[i * 2])) * 65535), true) // sheets start at the top
    for (let a = 0; a < 4; a++) v.setUint8(o + 16 + a, src.joint[i * 4 + a])
    for (let a = 0; a < 4; a++) v.setUint8(o + 20 + a, src.weight[i * 4 + a])
  }
  const short = unique < 65536 ? new Uint16Array(idx) : idx
  // Encode, then read back with the decoder the game uses.
  const bytes = new Uint8Array(data)
  const packed = MeshoptEncoder.encodeGltfBuffer(bytes, unique, STRIDE, 'ATTRIBUTES')
  const back = new Uint8Array(bytes.length)
  MeshoptDecoder.decodeGltfBuffer(back, unique, STRIDE, packed, 'ATTRIBUTES')
  const wrong = back.findIndex((x, i) => x !== bytes[i])
  if (wrong >= 0) throw new Error('Vertex ' + Math.floor(wrong / STRIDE) + ' of ' + unique + ' came back changed at byte ' + (wrong % STRIDE))
  return {
    vertices: unique,
    indices: idx.length,
    v: keep(packed),
    i: keep(MeshoptEncoder.encodeIndexBuffer(new Uint8Array(short.buffer), idx.length, short.BYTES_PER_ELEMENT)),
  }
}
const read = (name, ext, Type) => {
  const b = readFileSync(join(arrays, name + '.' + ext))
  return new Type(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))
}
const bodies = {}
// The finished bodies of those who carry anything, at each level.
const wearers = { full: {}, less: {} }
for (const [name, info] of Object.entries(index)) {
  const n = info.vertices
  const src = {
    pos: read(name, 'pos', Float32Array),
    nor: read(name, 'nor', Float32Array),
    uv: read(name, 'uv', Float32Array),
    joint: read(name, 'joint', Uint8Array),
    weight: read(name, 'weight', Uint8Array),
    part: read(name, 'part', Uint8Array),
  }
  const idx = sound(src, read(name, 'idx', Uint32Array))
  for (let i = 0; i < n; i++) {
    const [x, y, z] = src.nor.subarray(i * 3, i * 3 + 3)
    if (!(Math.hypot(x, y, z) > 0.9)) src.nor.set([0, 0, -1], i * 3)
  }
  const attributes = new Float32Array(n * 5)
  for (let i = 0; i < n; i++) {
    attributes.set(src.nor.subarray(i * 3, i * 3 + 3), i * 5)
    attributes.set(src.uv.subarray(i * 2, i * 2 + 2), i * 5 + 3)
  }
  const [small, error] = MeshoptSimplifier.simplifyWithAttributes(idx, src.pos, 3, attributes, 5, [0.25, 0.25, 0.25, 4, 4], null, Math.floor((idx.length * Number(process.env.KEEP ?? 0.45)) / 3) * 3, Number(process.env.ERR ?? 0.02), [])
  const parts = [...info.parts]
  const level = (at, idx) => {
    if (['officer', 'deputy', 'trooper'].includes(name)) wearers[at][name] = { ...src, idx: idx.slice(), parts: info.parts }
    const { done, ...whole } = under(src, idx, info.parts, at === 'full')
    if (done.length) {
      if (!parts.includes(inside)) parts.push(inside)
      console.log('  ', at, name, done.join('; '))
    }
    return encode(whole.src.part.length, whole.src, whole.idx)
  }
  const full = level('full', idx.slice())
  const less = level('less', sound(src, small))
  bodies[name] = { shoulder: info.shoulder, parts, full, less }
  console.log(name, 'full', full.vertices, full.indices / 3, 'less', less.vertices, less.indices / 3, 'error', error.toFixed(4))
  if (process.env.SKIP_SHEETS || (process.env.ONLY && !process.env.ONLY.split(',').includes(name))) continue
  for (const [kind, flags] of [
    ['color', ['-q', '150']],
    ['normal', ['-normal_map', '-q', '210']],
  ]) {
    execFileSync(basisu, ['-file', join(sheets, `${name}_${kind}.png`), '-ktx2', '-mipmap', ...flags, '-output_file', join(out, `${name}-${kind}.ktx2`)], { stdio: 'ignore' })
    console.log('  ', kind, (statSync(join(out, `${name}-${kind}.ktx2`)).size / 1024) | 0, 'KB')
  }
}
// What the four forces carry is laid on last, so that no reducer touches it and
// every body is what it was. What is alike is in the file once, and the game puts
// it on each (readBodies in src/infected.ts).
const things = {}
for (const at of ['full', 'less']) {
  const { things: made, wears } = outfit(wearers[at], at === 'full')
  for (const [name, thing] of Object.entries(made)) {
    const src = packed(thing)
    const l = ((things[name] ??= {})[at] = encode(src.count, src, new Uint32Array(thing.idx)))
    console.log('  ', at, name, l.vertices, l.indices / 3, 'faces', l.v[1] + l.i[1], 'bytes')
  }
  const short = (_, x) => (typeof x === 'number' ? +x.toFixed(6) : x)
  for (const [name, list] of Object.entries(wears)) bodies[name][at].wears = JSON.parse(JSON.stringify(list, short))
}
const head = Buffer.from(JSON.stringify({ stride: STRIDE, scale: 1 / 16000, materials, things, bodies }))
const pad = Buffer.alloc(-(head.length + 4) & 3, 32)
const size = Buffer.alloc(4)
size.writeUInt32LE(head.length + pad.length)
writeFileSync(join(out, 'infected.bin'), Buffer.concat([size, head, pad, ...chunks]))
console.log('infected.bin', (statSync(join(out, 'infected.bin')).size / 1024) | 0, 'KB')
