// Run node bench/ramp-edges.mjs [building IDs ...] from the project root.
// Looks along both edges of every garage ramp for daylight: where the paving
// beside it and the ramp differ in height, some face has to close the step.
import { readFileSync } from 'node:fs'
import { createServer } from 'vite'
import { MeshBVH } from 'three-mesh-bvh'
import * as T from 'three'
T.TextureLoader.prototype.loadAsync = async () => new T.Texture()
T.TextureLoader.prototype.load = () => new T.Texture()
const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
})
const load = (name) => server.ssrLoadModule('/src/' + name + '.ts')
const { Downtown } = await load('downtown')
const { createSim } = await load('sim')
const { parkingSites, parkingPoint } = await load('parkingSites')
const { parkingKey, returnGate } = await load('parkingPlan')
const { countyGarage, garagePoint, driveCuts, halfWidth, halfLength } = await load('garagePlan')
await server.close()
const stub = new Proxy({ measureText: () => ({ width: 1 }) }, { get: (o, k) => o[k] ?? (() => stub) })
globalThis.document = {
  fonts: { load: async () => [] },
  baseURI: 'http://localhost/',
  createElement: () => ({ getContext: () => stub }),
}

const raw = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const sim = await createSim(raw, ['visitor'])
const dt = new Downtown(sim)
const filter = process.argv.slice(2)
const gates = [
  ...parkingSites.map((p) => ({
    id: p.id,
    name: p.id,
    span: p.span,
    key: parkingKey(p),
    target: p.levels > 1 ? 4.6 : Math.max(5, (p.apron ?? 3) + 0.75),
    at: (u, v) => parkingPoint(p, p.gate + u, v),
  })),
  ...parkingSites.flatMap((p) => {
    const gate = returnGate(p)
    if (!gate) return []
    return [
      {
        id: p.id,
        name: p.id + '/return',
        span: gate.half * 2,
        key: parkingKey(p),
        target: 4.6,
        at: (u, v) =>
          gate.side
            ? parkingPoint(p, p.width / 2 - v, gate.center + u)
            : parkingPoint(p, gate.center + u, p.length - v),
      },
    ]
  }),
  ...driveCuts.map((c) => ({
    id: countyGarage,
    name: countyGarage + '/' + c.id,
    key: countyGarage,
    span: c.b - c.a,
    target: 5,
    at: (u, v) => {
      const t = (c.a + c.b) * 0.5 + u
      return c.north ? garagePoint(t, v - halfLength) : garagePoint(halfWidth - v, t)
    },
  })),
].filter((g) => !filter.length || filter.includes(g.id))

// The triangles near each gate.
const soup = gates.map(() => []),
  mid = gates.map((g) => g.at(0, -1.4))
const a = new T.Vector3(),
  b = new T.Vector3(),
  c = new T.Vector3()
function gather(obj) {
  if (!obj.isMesh || !obj.geometry.attributes.position || obj.geometry.isInstancedBufferGeometry) return
  const pos = obj.geometry.attributes.position,
    idx = obj.geometry.index,
    n = idx ? idx.count : pos.count
  obj.updateMatrixWorld(true)
  obj.geometry.computeBoundingBox()
  const box = obj.geometry.boundingBox.clone().applyMatrix4(obj.matrixWorld)
  const near = mid
    .map(([x, z], i) => [x, z, i])
    .filter(([x, z]) => x > box.min.x - 7 && x < box.max.x + 7 && z > box.min.z - 7 && z < box.max.z + 7)
  if (!near.length) return
  for (let i = 0; i < n; i += 3) {
    const v = [a, b, c].map((q, j) =>
      q.fromBufferAttribute(pos, idx ? idx.getX(i + j) : i + j).applyMatrix4(obj.matrixWorld)
    )
    const x0 = Math.min(a.x, b.x, c.x),
      x1 = Math.max(a.x, b.x, c.x),
      z0 = Math.min(a.z, b.z, c.z),
      z1 = Math.max(a.z, b.z, c.z)
    for (const [x, z, k] of near)
      if (x > x0 - 6 && x < x1 + 6 && z > z0 - 6 && z < z1 + 6)
        soup[k].push(...v.flatMap((q) => [q.x, q.y, q.z]))
  }
}
for (const mesh of dt.land.children) gather(mesh)
function whole(slices) {
  for (;;) {
    const step = slices.next()
    if (step.done) return step.value
  }
}
let cells = 0
for (const cell of dt.cells.values()) {
  if (!mid.some(([x, z]) => cell.extent.distance(x, z) < 175)) continue
  for (const group of [whole(dt.build(cell, true)), whole(dt.detail(cell))]) {
    group.traverseVisible((o) => gather(o))
    group.traverse((o) => o.isMesh && o.geometry.dispose())
  }
  cells++
}
let bad = 0,
  blind = 0
gates.forEach((gate, k) => {
  const geo = new T.BufferGeometry().setAttribute(
    'position',
    new T.BufferAttribute(new Float32Array(soup[k]), 3)
  )
  const tree = new MeshBVH(geo)
  const drop = (u, v) => {
    const [x, z] = gate.at(u, v),
      h = sim.ground(x, z)
    const hit = tree.raycastFirst(
      new T.Ray(new T.Vector3(x, h + 0.8, z), new T.Vector3(0, -1, 0)),
      T.DoubleSide,
      0,
      3
    )
    return hit ? hit.point.y : -99
  }
  let worst = 0,
    open = 0,
    total = 0,
    at = 0
  for (const s of [-1, 1])
    for (let v = -0.1; v > -2.18; v -= 0.13) {
      const e = (s * gate.span) / 2,
        out = drop(e + s * 0.02, v),
        inn = drop(e - s * 0.02, v),
        d = out - inn
      total++
      if (out < -50 || inn < -50) {
        blind++
        continue
      }
      if (Math.abs(d) < 0.006) continue
      // Look at the step from its low side.
      const low = d > 0 ? -s : s,
        [x, z] = gate.at(e + low * 0.25, v),
        [X, Z] = gate.at(e, v),
        l = Math.hypot(X - x, Z - z)
      let clear = 0
      for (const t of [0.15, 0.35, 0.5, 0.65, 0.85]) {
        const y = Math.min(out, inn) + Math.abs(d) * t
        const hit = tree.raycastFirst(
          new T.Ray(new T.Vector3(x, y, z), new T.Vector3((X - x) / l, 0, (Z - z) / l)),
          T.DoubleSide,
          0,
          l + 0.03
        )
        if (!hit) clear++
      }
      if (clear) {
        open++
        if ((Math.abs(d) * clear) / 5 > Math.abs(worst)) {
          worst = (d * clear) / 5
          at = s * 100 + v
        }
      }
    }
  if (open) bad++
  if (open)
    console.log(
      gate.name,
      'open',
      open + '/' + total,
      'worst',
      worst.toFixed(3),
      'side',
      at > 0 ? 'right' : 'left'
    )
})
console.log({ gates: gates.length, cells, bad, blind })
