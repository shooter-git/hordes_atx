// Turn the models from build.py into the game's one file:
//   node pipeline/arsenal/pack.mjs <raw directory> [public/models/arsenal/arsenal.bin]
// Every part is thinned where its shape and shade are flat, quantized and
// compressed with meshoptimizer. src/arsenal.ts reads the result.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { MeshoptEncoder } from 'meshoptimizer/encoder'
import { MeshoptSimplifier } from 'meshoptimizer/simplifier'

await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready])
const [raw, out = 'public/models/arsenal/arsenal.bin'] = process.argv.slice(2)
const kinds = readFileSync(new URL('./kit.py', import.meta.url), 'utf8').match(/^finishes = \[([^\]]+)\]/m)[1].match(/\w+/g)
const layer = kinds.map((k) => (k === 'glass' || k === 'liquid' ? '/clear' : k === 'glow' ? '/glow' : ''))

// An .npz is a zip of .npy files; numpy.savez stores them uncompressed.
function readNpz(path) {
  const b = readFileSync(path)
  const files = {}
  let end = b.length - 22
  while (b.readUInt32LE(end) !== 0x06054b50) end--
  let at = b.readUInt32LE(end + 16)
  for (let i = b.readUInt16LE(end + 10); i--; ) {
    const [n, x, c] = [28, 30, 32].map((o) => b.readUInt16LE(at + o))
    const name = b.toString('utf8', at + 46, at + 46 + n)
    const local = b.readUInt32LE(at + 42)
    if (b.readUInt16LE(at + 10)) throw new Error('Compressed entry in ' + path)
    const start = local + 30 + b.readUInt16LE(local + 26) + b.readUInt16LE(local + 28)
    const wide = b[start + 6] > 1
    const body = start + (wide ? 12 : 10) + (wide ? b.readUInt32LE(start + 8) : b.readUInt16LE(start + 8))
    const text = b.toString('latin1', start, body)
    const type = { '<f4': Float32Array, '<u4': Uint32Array, '|u1': Uint8Array }[text.match(/'descr': '([^']+)'/)[1]]
    const count = text.match(/'shape': \(([^)]*)\)/)[1].match(/\d+/g).reduce((p, v) => p * +v, 1)
    const bytes = b.subarray(body, body + count * type.BYTES_PER_ELEMENT)
    files[name.replace('.npy', '')] = new type(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length))
    at += 46 + n + x + c
  }
  return files
}

const chunks = []
let offset = 0
function keep(bytes) {
  const at = [offset, bytes.length]
  chunks.push(bytes)
  offset += bytes.length
  const pad = -offset & 3
  if (pad) chunks.push(new Uint8Array(pad))
  offset += pad
  return at
}

// Columns of a corner as kit.bake() writes it.
const C = 17
const [, , , NX, , , RED, , , KIND, AXIS, LIFT, AO, EDGE, STAIN, GRIME, SEED] = Array.from({ length: C }, (_, i) => i)
const STRIDE = 24

function oct(x, y, z) {
  const k = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1
  let u = x / k,
    v = y / k
  if (z < 0) [u, v] = [(1 - Math.abs(v)) * (u >= 0 ? 1 : -1), (1 - Math.abs(u)) * (v >= 0 ? 1 : -1)]
  return [Math.round(u * 32767), Math.round(v * 32767)]
}

function thin(v, index, error) {
  const n = v.length / C,
    pos = new Float32Array(n * 3),
    att = new Float32Array(n * 9)
  for (let i = 0; i < n; i++) {
    const r = v.subarray(i * C, i * C + C)
    pos.set(r.subarray(0, 3), i * 3)
    att.set([r[NX], r[NX + 1], r[NX + 2], r[AO], r[EDGE], r[STAIN], r[RED] / 255, r[RED + 1] / 255, r[RED + 2] / 255], i * 9)
  }
  // A tenth of a shade weighs as much as a millimetre out of place.
  const w = 0.012
  return MeshoptSimplifier.simplifyWithAttributes(index, pos, 3, att, 9, [w * 0.5, w * 0.5, w * 0.5, w * 1.5, w * 2.5, w, w * 2, w * 2, w * 2], null, 3, error, ['ErrorAbsolute'])[0]
}

// Steps too small to see cost a fifth of the file: ten bits of a normal and six
// of a shade are plenty.
const coarse = (v, step, most) => Math.max(-most, Math.min(most, Math.round(v / step) * step))

function encode(v, index) {
  const [remap, n] = MeshoptEncoder.reorderMesh(index, true, true)
  let reach = 0.05
  for (let i = 0; i < v.length; i += C) for (let k = 0; k < 3; k++) reach = Math.max(reach, Math.abs(v[i + k]))
  // Never finer than three hundredths of a millimetre.
  const scale = +Math.max(0.00003, reach / 32700).toPrecision(6)
  const bytes = new Uint8Array(n * STRIDE),
    d = new DataView(bytes.buffer)
  const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
  remap.forEach((to, i) => {
    if (to === 0xffffffff) return
    const r = v.subarray(i * C, i * C + C),
      o = to * STRIDE
    for (let k = 0; k < 3; k++) {
      d.setInt16(o + k * 2, Math.round(r[k] / scale), true)
      box[k] = Math.min(box[k], r[k])
      box[k + 3] = Math.max(box[k + 3], r[k])
    }
    d.setInt16(o + 6, Math.round(r[LIFT] * 2500) * 16, true)
    oct(r[NX], r[NX + 1], r[NX + 2]).forEach((q, k) => d.setInt16(o + 8 + k * 2, coarse(q, 64, 32704), true))
    for (let k = 0; k < 3; k++) bytes[o + 12 + k] = Math.round(r[RED + k])
    bytes[o + 15] = r[KIND] + 32 * r[AXIS]
    ;[AO, EDGE, STAIN, GRIME].forEach((c, k) => (bytes[o + 16 + k] = k === 1 ? Math.round(r[c] * 255) : coarse(r[c] * 255, 4, 252) + (r[c] > 0.99 ? 3 : 0)))
    bytes[o + 20] = r[SEED]
  })
  const short = n < 65536
  const list = short ? new Uint16Array(index) : index
  return {
    n,
    m: index.length,
    scale,
    v: keep(MeshoptEncoder.encodeGltfBuffer(bytes, n, STRIDE, 'ATTRIBUTES')),
    i: keep(MeshoptEncoder.encodeIndexBuffer(new Uint8Array(list.buffer, 0, list.byteLength), index.length, short ? 2 : 4)),
  }
}

// In hand, and lying in the street.
const allowance = { full: 50000, low: 6000 }
// Never held, so never seen from nearer than a crouch.
const street = { full: 12000, low: 3000 }
// Big smooth things that need fewer triangles than a mechanism.
const plain = { full: 18000, low: 3500 }
const limits = { 'Ammo cache': street, 'Propane tank': plain, 'Road sign': plain, Guitar: plain }
const items = {}
for (const file of readdirSync(raw).filter((f) => f.endsWith('.npz')).sort()) {
  const data = readNpz(join(raw, file))
  const head = JSON.parse(Buffer.from(data.head).toString())
  const entry = (items[head.name] = { pivots: head.pivots, levels: {} })
  const before = offset,
    tally = {}
  for (const [level, parts] of Object.entries(head.levels)) {
    // Both copies keep to an allowance, coarser until they fit.
    for (let error = level === 'low' ? 0.0003 : 0.00003; ; error *= 1.4) {
      const thinned = []
      let total = 0
      for (const part of parts) {
        const v = data[`${level}.${part}.v`],
          idx = data[`${level}.${part}.i`]
        for (const sort of ['', '/clear', '/glow']) {
          const mine = []
          for (let t = 0; t < idx.length; t += 3) if (layer[v[idx[t] * C + KIND]] === sort) mine.push(idx[t], idx[t + 1], idx[t + 2])
          if (!mine.length) continue
          const less = thin(v, new Uint32Array(mine), error)
          total += less.length / 3
          thinned.push([part + sort, v, less])
        }
      }
      if (total > (limits[head.name] ?? allowance)[level]) continue
      entry.levels[level] = Object.fromEntries(thinned.map(([key, v, less]) => [key, encode(v, less.slice())]))
      tally[level] = total
      break
    }
  }
  console.log(head.name.padEnd(16), JSON.stringify(tally), ((offset - before) / 1024) | 0, 'KB')
}
const head = Buffer.from(JSON.stringify({ stride: STRIDE, kinds, items }))
const pad = Buffer.alloc(-(head.length + 4) & 3, 32)
const size = Buffer.alloc(4)
size.writeUInt32LE(head.length + pad.length)
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, Buffer.concat([size, head, pad, ...chunks]))
console.log(out, ((offset + head.length) / 1024) | 0, 'KB')
