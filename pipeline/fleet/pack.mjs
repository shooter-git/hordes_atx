// Turn the fine meshes from the Python scripts into the game's files:
//   node pipeline/fleet/pack.mjs <raw directory> <output directory> [name...]
// Each part is welded, simplified to three levels of detail that share one
// set of vertices, shaded for ambient light, quantized and compressed with
// meshoptimizer. src/fleetModel.ts reads the result.
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { MeshoptEncoder } from 'meshoptimizer/encoder'
import { MeshoptSimplifier } from 'meshoptimizer/simplifier'

await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready])
const [from, to, ...only] = process.argv.slice(2)
mkdirSync(to, { recursive: true })
const table = JSON.parse(readFileSync(new URL('../../src/data/finish.json', import.meta.url), 'utf8'))
const glassId = table.findIndex((r) => r[0] === 'glass')

function weld(rows, mats, tris) {
  const key = new Map(),
    index = new Uint32Array(tris * 3),
    v = []
  let count = 0,
    kept = 0
  for (let t = 0; t < tris; t++) {
    const at = [0, 1, 2].map((c) => (t * 3 + c) * 9)
    const [a, b, c] = at.map((o) => rows.subarray(o, o + 9))
    // Winding follows the normals the modeller gave.
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]
    if (Math.hypot(...n) < 1e-9) continue
    let facing = 0
    for (let k = 0; k < 3; k++) facing += n[k] * (a[3 + k] + b[3 + k] + c[3 + k])
    const tri = [a, facing < 0 ? c : b, facing < 0 ? b : c].map((r) => {
      const l = Math.hypot(r[3], r[4], r[5]) || 1
      const q = [
        Math.round(r[0] * 2e4), Math.round(r[1] * 2e4), Math.round(r[2] * 2e4),
        Math.round((r[3] / l) * 200), Math.round((r[4] / l) * 200), Math.round((r[5] / l) * 200),
        Math.round(r[6] * 255), Math.round(r[7] * 255), Math.round(r[8] * 255), mats[t],
      ]
      const id = q.join()
      let i = key.get(id)
      if (i === undefined) {
        key.set(id, (i = count++))
        v.push(r[0], r[1], r[2], r[3] / l, r[4] / l, r[5] / l, r[6], r[7], r[8], mats[t])
      }
      return i
    })
    if (tri[0] === tri[1] || tri[1] === tri[2] || tri[0] === tri[2]) continue
    index.set(tri, kept)
    kept += 3
  }
  return { v: new Float32Array(v), index: index.slice(0, kept) }
}

const S = 10
function reduce({ v, index }, err, level) {
  if (!err || !index.length) return index
  const n = v.length / S,
    pos = new Float32Array(n * 3),
    att = new Float32Array(n * 4)
  for (let i = 0; i < n; i++) {
    pos.set(v.subarray(i * S, i * S + 3), i * 3)
    att.set(v.subarray(i * S + 3, i * S + 7), i * 4)
  }
  // Panel gaps keep their exact course near by and may go far away.
  const w = [0.022, 0.016, 0.01][level]
  const gap = [0.3, 0.05, 0][level]
  const [out] = MeshoptSimplifier.simplifyWithAttributes(index, pos, 3, att, 4, [w, w, w, gap], null, 3, err, ['ErrorAbsolute', 'Prune'])
  return out
}

function compact({ v }, index) {
  const [remap, n] = MeshoptEncoder.reorderMesh(new Uint32Array(index), true, true)
  const out = new Float32Array(n * S)
  remap.forEach((to, i) => to !== 0xffffffff && out.set(v.subarray(i * S, i * S + S), to * S))
  return { v: out, map: remap }
}

// Ambient light by depth maps from many directions: a vertex is lit from a
// direction when nothing sampled from the model lies in front of it.
function shade(parts, wheels) {
  let P = new Float32Array(3e6), size = 0
  const put = (x, y, z) => {
    if (size + 3 > P.length) {
      const more = new Float32Array(P.length * 2)
      more.set(P)
      P = more
    }
    P[size++] = x
    P[size++] = y
    P[size++] = z
  }
  const add = (p, dx = 0, dy = 0, dz = 0, sx = 1) => {
    const { v, index } = p
    for (let i = 0; i < index.length; i += 3) {
      const a = index[i] * S, b = index[i + 1] * S, c = index[i + 2] * S
      if (v[a + 9] === glassId) continue
      // Rows along the longest side, as many as the triangle is high.
      const q = [a, b, c], far = (m, n) => Math.hypot(v[m] - v[n], v[m + 1] - v[n + 1], v[m + 2] - v[n + 2])
      const sides = [far(a, b), far(b, c), far(c, a)], k = sides.indexOf(Math.max(...sides))
      const [A, B, C] = [q[k], q[(k + 1) % 3], q[(k + 2) % 3]]
      const s = (sides[0] + sides[1] + sides[2]) / 2
      const high = (2 * Math.sqrt(Math.max(0, s * (s - sides[0]) * (s - sides[1]) * (s - sides[2])))) / Math.max(sides[k], 1e-9)
      const rows = Math.max(1, Math.ceil(high / 0.012))
      for (let r = 0; r <= rows; r++) {
        const g = r / rows, n = Math.max(1, Math.ceil((sides[k] * (1 - g)) / 0.012))
        for (let t = 0; t <= n; t++) {
          const f = (t / n) * (1 - g), h = 1 - f - g
          put(sx * (v[A] * h + v[B] * f + v[C] * g) + dx, v[A + 1] * h + v[B + 1] * f + v[C + 1] * g + dy, v[A + 2] * h + v[B + 2] * f + v[C + 2] * g + dz)
        }
      }
    }
  }
  for (const p of parts) {
    if (p.head.kind === 'glass') continue
    if (p.head.kind === 'wheel') for (const [x, y, z] of p.head.at ?? wheels ?? []) add(p, x, y, z, x < 0 ? -1 : 1)
    else {
      add(p)
      if (p.head.mirror) add(p, 0, 0, 0, -1)
    }
  }
  const D = 160, cell = 0.014, N = 2048, buf = new Float32Array(N * N)
  const dirs = Array.from({ length: D }, (_, i) => {
    const y = 1 - (2 * i + 1) / D, r = Math.sqrt(1 - y * y), a = i * 2.399963
    return [r * Math.cos(a), y, r * Math.sin(a)]
  })
  const targets = parts.map((p) => {
    const hub = p.head.kind === 'wheel' ? (p.head.at ?? wheels ?? [[0, 0, 0]]).at(-1) : [0, 0, 0]
    return { p, hub, sum: new Float32Array(p.v.length / S), max: new Float32Array(p.v.length / S) }
  })
  for (const d of dirs) {
    const u0 = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]
    let u = [u0[1] * d[2] - u0[2] * d[1], u0[2] * d[0] - u0[0] * d[2], u0[0] * d[1] - u0[1] * d[0]]
    const l = Math.hypot(...u)
    u = u.map((k) => k / l)
    const w = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]]
    buf.fill(-1e9)
    for (let i = 0; i < size; i += 3) {
      const x = P[i], y = P[i + 1], z = P[i + 2]
      const a = (((x * u[0] + y * u[1] + z * u[2]) / cell + N / 2) | 0) + N * (((x * w[0] + y * w[1] + z * w[2]) / cell + N / 2) | 0)
      const k = x * d[0] + y * d[1] + z * d[2]
      if (k > buf[a]) buf[a] = k
    }
    // Light from below is what the road returns.
    const power = d[1] > 0 ? 1 : 0.3
    for (const { p, hub, sum, max } of targets) {
      // Broad panels have few corners: look out past the thin gaps there.
      const lift = p.head.lift ?? 0.03
      for (let i = 0, j = 0; i < p.v.length; i += S, j++) {
        const c = p.v[i + 3] * d[0] + p.v[i + 4] * d[1] + p.v[i + 5] * d[2]
        if (c <= 0.02) continue
        max[j] += c * power
        const x = p.v[i] + p.v[i + 3] * lift + hub[0], y = p.v[i + 1] + p.v[i + 4] * lift + hub[1], z = p.v[i + 2] + p.v[i + 5] * lift + hub[2]
        const a = (((x * u[0] + y * u[1] + z * u[2]) / cell + N / 2) | 0) + N * (((x * w[0] + y * w[1] + z * w[2]) / cell + N / 2) | 0)
        const k = x * d[0] + y * d[1] + z * d[2]
        // Half light a little behind an occluder keeps the steps soft.
        const behind = buf[a] - k
        sum[j] += c * power * (behind < 0.014 ? 1 : behind < 0.03 ? 0.5 : 0)
      }
    }
  }
  for (const t of targets) t.p.ao = t.sum.map((s, i) => (t.max[i] ? s / t.max[i] : 1))
}

const oct = (x, y, z) => {
  const l = Math.abs(x) + Math.abs(y) + Math.abs(z)
  let a = x / l, b = y / l
  if (z < 0) [a, b] = [(1 - Math.abs(b)) * (a < 0 ? -1 : 1), (1 - Math.abs(a)) * (b < 0 ? -1 : 1)]
  return [Math.round(a * 2047), Math.round(b * 2047)]
}

let total = 0
for (const file of readdirSync(from).filter((f) => f.endsWith('.json') && (!only.length || only.includes(f.slice(0, -5))))) {
  const head = JSON.parse(readFileSync(join(from, file), 'utf8'))
  const raw = readFileSync(join(from, head.name + '.raw'))
  const data = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)
  let at = 0
  const parts = head.parts.map((h) => {
    const rows = new Float32Array(data, at, h.triangles * 27)
    at += h.triangles * 108
    const mats = new Uint32Array(data, at, h.triangles)
    at += h.triangles * 4
    const fine = weld(rows, mats, h.triangles)
    // A cabin is looked at from arm's length, a body from across a lane.
    const near = reduce(fine, h.err[0] * (head.name.endsWith('-cab') ? 1 : 1.5), 0)
    const packed = compact(fine, near)
    const levels = [new Uint32Array(near).map((i) => packed.map[i])]
    const own = { v: packed.v, index: levels[0], head: h }
    for (let k = 1; k <= 2; k++) levels.push(h.far >= k ? reduce({ v: packed.v, index: levels[k - 1] }, h.err[k] * [1, 2, 1.7][k], k) : new Uint32Array())
    // Far levels keep the near vertices, so only their order can improve.
    return Object.assign(own, { levels })
  })
  // Kits are never all worn together: each is shaded by itself.
  if (head.name === 'kits') for (const p of parts) shade([p])
  else shade(parts, head.wheels)
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]
  for (const p of parts)
    for (let i = 0; i < p.v.length; i += S)
      for (let k = 0; k < 3; k++) {
        lo[k] = Math.min(lo[k], p.v[i + k])
        hi[k] = Math.max(hi[k], p.v[i + k])
      }
  const unit = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 32767
  const count = parts.reduce((n, p) => n + p.v.length / S, 0)
  const bytes = new ArrayBuffer(count * 16), u16 = new Uint16Array(bytes), i16 = new Int16Array(bytes), u8 = new Uint8Array(bytes)
  const out = { name: head.name, count, lo: lo.map((x) => +x.toFixed(6)), unit, wheels: head.wheels, ...head, parts: [] }
  const blobs = []
  let first = 0, offset = 0
  const push = (blob) => {
    const r = [offset, blob.length]
    blobs.push(blob, new Uint8Array((4 - (blob.length % 4)) % 4))
    offset += Math.ceil(blob.length / 4) * 4
    return r
  }
  for (const p of parts) {
    const n = p.v.length / S
    for (let i = 0; i < n; i++) {
      const o = i * S, j = first + i
      for (let k = 0; k < 3; k++) u16[j * 8 + k] = Math.round((p.v[o + k] - lo[k]) / unit)
      u8[j * 16 + 6] = p.v[o + 9]
      u8[j * 16 + 7] = Math.round(p.ao[i] * 63) * 4
      const [a, b] = oct(p.v[o + 3], p.v[o + 4], p.v[o + 5])
      i16[j * 8 + 4] = a
      i16[j * 8 + 5] = b
      u8[j * 16 + 12] = Math.round(p.v[o + 6] * 255)
      u8[j * 16 + 14] = Math.round(p.v[o + 7] * 255)
      u8[j * 16 + 15] = Math.round(p.v[o + 8] * 255)
    }
    const { name, mirror, kind } = p.head
    out.parts.push({
      name, mirror, kind, at: p.head.at, tilt: p.head.tilt, first, count: n,
      levels: p.levels.map((l) => [...push(l.length ? MeshoptEncoder.encodeGltfBuffer(new Uint8Array(l.buffer, l.byteOffset, l.byteLength), l.length, 4, 'TRIANGLES') : new Uint8Array()), l.length]),
    })
    first += n
  }
  out.vertices = push(MeshoptEncoder.encodeVertexBufferLevel(u8, count, 16, 3, 1))
  const text = Buffer.from(JSON.stringify(out))
  const lead = Buffer.alloc(8 + Math.ceil(text.length / 4) * 4, 32)
  lead.write('FLT1', 0, 'latin1')
  lead.writeUInt32LE(lead.length, 4)
  text.copy(lead, 8)
  const done = Buffer.concat([lead, ...blobs])
  writeFileSync(join(to, head.name + '.bin'), done)
  total += done.length
  const level = (k) => parts.reduce((n, p) => n + (p.levels[k].length / 3) * (p.head.mirror ? 2 : 1) * (p.head.kind === 'wheel' ? (p.head.at ?? head.wheels).length : 1), 0)
  console.log(head.name, done.length, 'bytes', count, 'vertices', 'triangles', level(0), level(1), level(2))
  if (process.env.PARTS) for (const p of parts) console.log('  ', p.head.name, p.head.triangles, p.levels.map((l) => l.length / 3).join(' '))
}
console.log('total', total)
