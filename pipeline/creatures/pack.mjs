// node pipeline/creatures/pack.mjs <arrays dir> <sheets dir> <creature> <form>[,form...] [public/models/creatures]
// Packs what ship.py wrote into <creature>.bin at three levels of detail, and
// encodes <creature>-<form>_color.png and _normal.png as KTX2.
// Needs `npm ci` in pipeline/ (meshoptimizer) and the game's own basisu.
//   NEAR, MID, FAR   triangles at each level (60000, 22000, 7000)
//   COLOR_Q, NORMAL_Q   sheet quality (128, 180); SKIP_SHEETS=1 leaves the sheets alone
//   TIGHT=1   the lower levels draw from the first one's vertices, and weights keep four bits: about a third smaller
//   SHEET, RELIEF   the sheets' sizes in the file, when smaller than they were painted
//   GRAIN   bits dropped from every position and place on the sheet (0); 3 is a millimetre on five metres
//   RDO     how far a sheet may stray to pack smaller (basisu's own default when unset)
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'

const [arrays, sheets, creature, list, out = 'public/models/creatures'] = process.argv.slice(2)
const env = process.env
const budgets = [env.NEAR ?? 60000, env.MID ?? 22000, env.FAR ?? 7000].map(Number)
const grain = 1 << Number(env.GRAIN ?? 0)
// Kept small in the file, so they pack small; model.ts multiplies them back.
const coarse = (x) => Math.round(x / grain)
const rdo = env.RDO ? ['-endpoint_rdo_thresh', env.RDO, '-selector_rdo_thresh', env.RDO] : []
const sized = (n) => (n ? ['-resample', n, n] : [])
mkdirSync(out, { recursive: true })
await MeshoptEncoder.ready
await MeshoptSimplifier.ready
MeshoptSimplifier.useExperimentalFeatures = true
const STRIDE = 24
const chunks = []
let offset = 0
const keep = (bytes) => {
  const at = [offset, bytes.length]
  const pad = -bytes.length & 3
  chunks.push(bytes, new Uint8Array(pad))
  offset += bytes.length + pad
  return at
}
const forms = {}
for (const form of list.split(',')) {
  const stem = join(arrays, `${creature}-${form}`)
  const head = JSON.parse(readFileSync(stem + '.json', 'utf8'))
  const read = (ext, Type) => {
    const b = readFileSync(stem + '.' + ext)
    return new Type(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))
  }
  const n = head.vertices
  const src = { pos: read('pos', Float32Array), nor: read('nor', Float32Array), uv: read('uv', Float32Array), joint: read('joint', Uint8Array), weight: read('weight', Uint8Array), part: read('part', Uint8Array) }
  let scale = 0
  for (const x of src.pos) scale = Math.max(scale, Math.abs(x))
  // Triangles whose corners belong to different tearable parts would stretch across the wound.
  const idx = read('idx', Uint32Array)
  const solid = []
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = idx.subarray(i, i + 3)
    if (a !== b && b !== c && a !== c) solid.push(a, b, c)
  }
  const attributes = new Float32Array(n * 6)
  for (let i = 0; i < n; i++) {
    if (!(Math.hypot(...src.nor.subarray(i * 3, i * 3 + 3)) > 0.9)) src.nor.set([0, 1, 0], i * 3)
    attributes.set(src.nor.subarray(i * 3, i * 3 + 3), i * 6)
    attributes.set(src.uv.subarray(i * 2, i * 2 + 2), i * 6 + 3)
    attributes[i * 6 + 5] = src.part[i * 2]
  }
  if (env.TIGHT)
    for (let i = 0; i < n; i++) {
      const four = [0, 1, 2, 3].map((a) => [src.joint[i * 4 + a], Math.round(src.weight[i * 4 + a] / 17)])
      four[four.reduce((best, w, a) => (w[1] > four[best][1] ? a : best), 0)][1] += 15 - four.reduce((t, w) => t + w[1], 0)
      four.sort((a, b) => b[1] - a[1])
      four.forEach(([j, w], a) => {
        src.joint[i * 4 + a] = w ? j : 0
        src.weight[i * 4 + a] = w * 17
      })
    }
  let first
  const encode = (list) => {
    if (env.TIGHT && first) {
      const own = Uint32Array.from(list, (i) => first.remap[i])
      const short = first.vertices < 65536 ? new Uint16Array(own) : own
      return { vertices: first.vertices, indices: own.length, v: first.v, i: keep(MeshoptEncoder.encodeIndexBuffer(new Uint8Array(short.buffer), own.length, short.BYTES_PER_ELEMENT)) }
    }
    const [remap, unique] = MeshoptEncoder.reorderMesh(list, true, true)
    const data = new ArrayBuffer(unique * STRIDE), v = new DataView(data)
    for (let i = 0; i < n; i++) {
      const j = remap[i]
      if (j === undefined || j === 0xffffffff) continue
      const o = j * STRIDE
      for (let a = 0; a < 3; a++) v.setInt16(o + a * 2, coarse((src.pos[i * 3 + a] / scale) * 32760), true)
      v.setUint8(o + 6, src.part[i * 2])
      v.setUint8(o + 7, src.part[i * 2 + 1])
      for (let a = 0; a < 3; a++) v.setInt8(o + 8 + a, Math.round(src.nor[i * 3 + a] * 127))
      for (let a = 0; a < 2; a++) v.setUint16(o + 12 + a * 2, coarse(Math.min(1, Math.max(0, a ? 1 - src.uv[i * 2 + 1] : src.uv[i * 2])) * 65528), true) // sheets start at the top
      for (let a = 0; a < 4; a++) v.setUint8(o + 16 + a, src.joint[i * 4 + a])
      for (let a = 0; a < 4; a++) v.setUint8(o + 20 + a, src.weight[i * 4 + a])
    }
    const short = unique < 65536 ? new Uint16Array(list) : list
    const level = {
      vertices: unique,
      indices: list.length,
      v: keep(MeshoptEncoder.encodeGltfBuffer(new Uint8Array(data), unique, STRIDE, 'ATTRIBUTES')),
      i: keep(MeshoptEncoder.encodeIndexBuffer(new Uint8Array(short.buffer), list.length, short.BYTES_PER_ELEMENT)),
    }
    first ??= { ...level, remap: Uint32Array.from(remap) }
    return level
  }
  let from = new Uint32Array(solid)
  const levels = budgets.map((tris, level) => {
    const all = env.TIGHT ? from : new Uint32Array(solid)
    if (all.length <= tris * 3) return encode(new Uint32Array(all))
    const [less] = MeshoptSimplifier.simplifyWithAttributes(all, src.pos, 3, attributes, 6, [0.3, 0.3, 0.3, level ? 1 : 3, level ? 1 : 3, 6], null, tris * 3, 1, level === 2 || (level && env.TIGHT) ? ['Permissive'] : [])
    from = new Uint32Array(less)
    return encode(less)
  })
  forms[form] = { scale, height: head.height, pores: head.pores, bones: head.bones, levels }
  console.log(creature, form, levels.map((l) => l.indices / 3).join(' / '), 'triangles,', head.bones.length, 'bones')
  if (env.SKIP_SHEETS) continue
  for (const [kind, flags] of [
    ['color', ['-q', env.COLOR_Q ?? '128', ...sized(env.SHEET)]],
    ['normal', ['-normal_map', '-q', env.NORMAL_Q ?? '180', ...sized(env.RELIEF)]],
  ]) {
    const file = join(out, `${creature}-${form}-${kind}.ktx2`)
    execFileSync('node_modules/.bin/basisu-linux-x64', ['-file', join(sheets, `${creature}-${form}_${kind}.png`), '-ktx2', '-mipmap', ...flags, ...rdo, '-output_file', file], { stdio: 'ignore' })
    console.log('  ', kind, Math.round(statSync(file).size / 1024), 'KB')
  }
}
const head = Buffer.from(JSON.stringify({ stride: STRIDE, grain, forms }))
const pad = Buffer.alloc(-(head.length + 4) & 3, 32)
const size = Buffer.alloc(4)
size.writeUInt32LE(head.length + pad.length)
writeFileSync(join(out, creature + '.bin'), Buffer.concat([size, head, pad, ...chunks]))
console.log(creature + '.bin', Math.round(statSync(join(out, creature + '.bin')).size / 1024), 'KB')
