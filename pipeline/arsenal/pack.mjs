// Turn the models from build.py into the game's files, the weapons and the gear:
//   node pipeline/arsenal/pack.mjs <raw directory> [public/models/arsenal/arsenal.bin]
//   node pipeline/arsenal/pack.mjs <raw directory>/gear public/models/arsenal/gear.bin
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

// Lettering and other flat prints: every piece of surface that faces one way
// throughout. The rest comes first.
function prints(v, index) {
  const ids = new Map(),
    root = [],
    at = new Uint32Array(v.length / C)
  for (let i = 0; i < at.length; i++) {
    const r = i * C,
      key = `${Math.round(v[r] * 1e6)},${Math.round(v[r + 1] * 1e6)},${Math.round(v[r + 2] * 1e6)}`
    if (!ids.has(key)) {
      root.push(ids.size)
      ids.set(key, ids.size)
    }
    at[i] = ids.get(key)
  }
  const top = (i) => {
    while (root[i] !== i) i = root[i] = root[root[i]]
    return i
  }
  for (let t = 0; t < index.length; t += 3) for (const k of [1, 2]) root[top(at[index[t + k]])] = top(at[index[t]])
  const faces = new Map(),
    solid = new Set()
  for (const i of index) {
    const k = top(at[i]),
      n = v.subarray(i * C + NX, i * C + NX + 3),
      first = faces.get(k)
    if (!first) faces.set(k, n)
    else if (first[0] * n[0] + first[1] * n[1] + first[2] * n[2] < 0.9999) solid.add(k)
  }
  const sorts = [[], []]
  for (let t = 0; t < index.length; t += 3) sorts[solid.has(top(at[index[t]])) ? 0 : 1].push(index[t], index[t + 1], index[t + 2])
  return sorts.map((list) => new Uint32Array(list))
}

function thin(v, index, error, prune, print) {
  const n = v.length / C,
    pos = new Float32Array(n * 3),
    att = new Float32Array(n * 9)
  for (let i = 0; i < n; i++) {
    const r = v.subarray(i * C, i * C + C)
    pos.set(r.subarray(0, 3), i * 3)
    att.set([r[NX], r[NX + 1], r[NX + 2], r[AO], r[EDGE], r[STAIN], r[RED] / 255, r[RED + 1] / 255, r[RED + 2] / 255], i * 9)
  }
  // A tenth of a shade weighs as much as a millimetre out of place.
  const w = print ? 0.0004 : 0.012
  return MeshoptSimplifier.simplifyWithAttributes(index, pos, 3, att, 9, [w * 0.5, w * 0.5, w * 0.5, w * 1.5, w * 2.5, w, w * 2, w * 2, w * 2], null, 3, error, prune ? ['ErrorAbsolute', 'Prune'] : ['ErrorAbsolute'])[0]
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
// An upgrade case, whole: there are forty, and one is always in sight of a street.
const crate = { full: 9000, low: 1800 }
// Bolted to an aircraft, or in the arms.
const fitted = { full: 7000, low: 1500 }
// Long smooth tubes: what is left of arsenal.bin's allowance holds two of these.
const launcher = { full: 21000, low: 3800 }
const limits = {
  'Rocket launcher': launcher, Bazooka: launcher, 'Bazooka+loader': { full: 2500, low: 500 },
  'Ammo cache': street, 'Propane tank': plain, 'Road sign': plain, Guitar: plain,
  M249: plain, Grackle: { full: 60000, low: 9000 }, Paramotor: { full: 34000, low: 6000 },
  'Supply crate': street, 'Mariachi speaker': fitted, 'Charging pad': { full: 16000, low: 1800 }, 'Thermal imager': { full: 24000, low: 3400 }, 'Street entrance': { full: 16000, low: 1400 },
  // Their open case, and the pair as it is worn: an item of its own until add.mjs joins the two.
  'Night vision goggles': { full: 6900, low: 1300 }, 'Night vision goggles+tubes': { full: 5100, low: 900 },
}
for (const name of ['Flamethrower', 'Searchlight', 'Siren', 'Thermite rack', 'Thermite grenade', 'Cargo winch', 'Flight battery', 'Thermal camera', 'Loudspeaker', 'Flare rack', 'Fuel can', 'Spray boom', 'Grackle prop', 'Paramotor prop']) limits[name] = fitted
const files = readdirSync(raw).filter((f) => f.endsWith('.npz')).sort()

// The finest thinning that keeps one copy of a model to its allowance.
function thinned(data, level, parts, most) {
  const pieces = []
  for (const part of parts) {
    const v = data[`${level}.${part}.v`],
      idx = data[`${level}.${part}.i`]
    for (const sort of ['', '/clear', '/glow']) {
      const mine = []
      for (let t = 0; t < idx.length; t += 3) if (layer[v[idx[t] * C + KIND]] === sort) mine.push(idx[t], idx[t + 1], idx[t + 2])
      if (!mine.length) continue
      // Letters would lose their shape long before a door does: they keep to a
      // tenth of a millimetre whatever the rest comes to.
      const [body, print] = prints(v, new Uint32Array(mine))
      pieces.push([part + sort, v, body, print.length ? thin(v, print, 0.0001, false, true) : print])
    }
  }
  // Loose bits, such as raised letters, only ever thin to a box each. Where that
  // is still too many, the smallest go.
  let prune = false
  const at = (step) => {
    const list = pieces.map(([key, v, body, print]) => {
      const less = body.length ? thin(v, body, (level === 'low' ? 0.0003 : 0.00003) * 1.4 ** step, prune) : body
      return [key, v, Uint32Array.from([...less, ...print])]
    })
    return { list, total: list.reduce((n, [, , less]) => n + less.length / 3, 0) }
  }
  let coarse = 0,
    fits = at(0),
    fine = -1
  while (fits.total > most) {
    if (coarse >= 32) {
      if (prune) throw new Error(`${level} stays at ${fits.total} triangles, over ${most}`)
      prune = true
      coarse = 0
    }
    fine = coarse
    coarse = coarse * 2 || 4
    fits = at(coarse)
  }
  while (coarse - fine > 1) {
    const mid = (coarse + fine) >> 1,
      tried = at(mid)
    if (tried.total > most) fine = mid
    else [coarse, fits] = [mid, tried]
  }
  return fits
}

// Each model is thinned in a process of its own; a few at a time. What came of
// it is kept beside the bakes, and used again until a bake or this file changes.
if (process.env.PACK_ITEM) {
  const data = readNpz(join(raw, process.env.PACK_ITEM))
  const head = JSON.parse(Buffer.from(data.head).toString())
  const most = limits[head.name] ?? (head.name.startsWith('Kit ') ? crate : allowance)
  const entry = { pivots: head.pivots, levels: {} },
    tally = {}
  for (const [level, parts] of Object.entries(head.levels)) {
    const { list, total } = thinned(data, level, parts, most[level])
    entry.levels[level] = Object.fromEntries(list.map(([key, v, less]) => [key, encode(v, less.slice())]))
    tally[level] = total
  }
  writeFileSync(process.env.PACK_TO, Buffer.concat([Buffer.from(JSON.stringify({ name: head.name, entry, tally }) + '\n'), ...chunks]))
  process.exit()
}
const { spawn } = await import('node:child_process')
const { availableParallelism } = await import('node:os')
const { statSync } = await import('node:fs')
const { fileURLToPath } = await import('node:url')
const temp = join(raw, 'packed')
mkdirSync(temp, { recursive: true })
const age = (path) => statSync(path, { throwIfNoEntry: false })?.mtimeMs ?? 0
const queue = files.filter((f) => age(join(temp, f)) < Math.max(age(join(raw, f)), age(fileURLToPath(import.meta.url))))
await Promise.all(
  Array.from({ length: Math.max(1, availableParallelism() >> 1) }, async () => {
    for (let file; (file = queue.shift()); )
      await new Promise((done, fail) =>
        spawn(process.execPath, [fileURLToPath(import.meta.url), raw], { stdio: 'inherit', env: { ...process.env, PACK_ITEM: file, PACK_TO: join(temp, file) } })
          .on('exit', (code) => (code ? fail(new Error(file + ' failed')) : done()))
      )
  })
)
const items = {}
for (const file of files) {
  const bytes = readFileSync(join(temp, file)),
    cut = bytes.indexOf(10)
  const { name, entry, tally } = JSON.parse(bytes.subarray(0, cut).toString())
  for (const parts of Object.values(entry.levels)) for (const block of Object.values(parts)) for (const k of ['v', 'i']) block[k][0] += offset
  const body = bytes.subarray(cut + 1)
  chunks.push(body)
  offset += body.length
  items[name] = entry
  console.log(name.padEnd(16), JSON.stringify(tally), (body.length / 1024) | 0, 'KB')
}
const head = Buffer.from(JSON.stringify({ stride: STRIDE, kinds, items }))
const pad = Buffer.alloc(-(head.length + 4) & 3, 32)
const size = Buffer.alloc(4)
size.writeUInt32LE(head.length + pad.length)
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, Buffer.concat([size, head, pad, ...chunks]))
console.log(out, ((offset + head.length) / 1024) | 0, 'KB')
