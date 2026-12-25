// The ground that the game has along the creeks, before the beds are cut, for
// pipeline/creek_beds.py to hold against the lidar.
//
//   node bench/creek-ground.mjs [out]    writes .cache/creek-ground.json
import { build } from 'esbuild'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const out = resolve(process.argv[2] ?? '.cache/creek-ground.json')
mkdirSync(dirname(out), { recursive: true })
const file = out + '.city.mjs'
await build({
  stdin: {
    contents: `
      export { Simulation } from './src/sim'
      export { joinZilker, unpackZilker } from './src/zilker'; export { inLane } from './src/clearance'
      export { freewayGround } from './src/freeway'; export { isRefined } from './src/eastAvenueLevel'; export { inPond } from './src/waterlooPlan'; export { byViaduct, creekStreets } from './src/creekStreets'
      export { latticeGround } from './src/lattice'; export { parkingSites, parkingLocal } from './src/parkingSites'`,
    resolveDir: '.',
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  external: ['@dimforge/rapier3d-compat'],
  define: { 'import.meta.env.BASE_URL': "'/'" },
  outfile: file,
  logLevel: 'error',
  plugins: [
    {
      name: 'uncut',
      setup(b) {
        // The beds themselves are what is to be made.
        b.onLoad({ filter: /creekBeds\.json$/ }, () => ({
          contents: '{"cells":[],"cuts":[],"water":[]}',
          loader: 'json',
        }))
      },
    },
  ],
})
const {
  Simulation,
  joinZilker,
  unpackZilker,
  inLane,
  byViaduct,
  creekStreets,
  freewayGround,
  isRefined,
  inPond,
  latticeGround,
  parkingSites,
  parkingLocal,
} = await import(pathToFileURL(file).href)
const bin = readFileSync('public/data/zilker.bin')
const park = await unpackZilker(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length))
const world = joinZilker(JSON.parse(await readFile('public/data/world.json', 'utf8')), park)
const sim = new Simulation(world, ['p1'], 'runner')
// West Bouldin Creek is not on the game's map: © OpenStreetMap contributors (ODbL).
const extra = JSON.parse(await readFile('pipeline/west_bouldin.json', 'utf8'))
const lines = [...world.creeks, ...extra]
// West Fifteenth runs up to its viaduct on two banks of earth. The line ends so
// that the last of them fades where the ground was right already.
const banks = [
  [
    [-1140, -595.4],
    [-979.5, -580.2],
    [-929, -568],
  ],
]
const cells = new Set()
for (const c of [...lines, ...banks]) {
  const reach = banks.includes(c) ? 52 : 34
  for (let k = 1; k < c.length; k++) {
    const [a, b] = c[k - 1],
      [x, z] = c[k],
      n = Math.max(1, Math.ceil(Math.hypot(x - a, z - b) / 4))
    for (let i = 0; i <= n; i++) {
      const u = a + ((x - a) * i) / n,
        v = b + ((z - b) * i) / n
      for (let p = Math.floor((u - reach) / 10); p <= Math.floor((u + reach) / 10); p++)
        for (let q = Math.floor((v - reach) / 10); q <= Math.floor((v + reach) / 10); q++)
          cells.add(p + ',' + q)
    }
  }
}
// Beside a bridge nothing is a lane: the creek is open there, and between twin
// roadways too.
const besideBridge = (x, z) =>
  creekStreets.some((c) => {
    if (c.row.piers || !c.near(x, z)) return false
    const s = c.along(x, z),
      d = c.across(x, z)
    return d > c.left - 4.5 && d < c.right + 4.5 && c.over(s - 0.5, d) && c.over(s + 0.5, d)
  })
// Fitted to the ground as it is, with the post beyond that slopes into it: the
// landings of the crossings at the lattice bridge, the mouths of garages,
// doorsteps and the rim of Waterloo Park's pond.
const doors = [...(sim.access ?? [])].map((a) => a.door)
const fitted = (x, z) =>
  latticeGround(x, z, -99) !== -99 ||
  parkingSites.some((p) => {
    const [u, v] = parkingLocal(p, x, z)
    return Math.abs(u - p.gate) < p.span / 2 + 2.5 && v > -9 && v < 2.5
  }) ||
  doors.some((d) => Math.hypot(d.x - x, d.z - z) < 3) ||
  [-2.5, 0, 2.5].some((i) => [-2.5, 0, 2.5].some((j) => inPond(x + i, z + j)))
const round = (v) => Math.round(v * 1000) / 1000
const rows = []
const lanes = { ...world, roads: world.roads.filter((r) => !r.foot) }
const bridge = sim.bridge
// Walls only: beyond the edge of play the beds are dug as well.
sim.boundary = [
  [-1e5, -1e5],
  [1e5, -1e5],
  [1e5, 1e5],
  [-1e5, 1e5],
]
// A post belongs to four squares.
const fine = (x, z) => [-1, 1].some((i) => [-1, 1].some((j) => isRefined(x + i, z + j)))
for (const k of [...cells].sort()) {
  const [p, q] = k.split(',').map(Number)
  const soil = [],
    kind = []
  for (let j = 0; j <= 4; j++)
    for (let i = 0; i <= 4; i++) {
      const x = 10 * p + 2.5 * i,
        z = 10 * q + 2.5 * j
      // The bare ground, as if there were no bridge anywhere.
      sim.bridge = () => undefined
      soil.push(round(sim.ground(x, z)))
      sim.bridge = bridge
      // A viaduct leaves the ground beneath it free, and its own ends are not walls to it.
      // 1 a lane, 2 a bridge above or close beside, 4 beside a wall, 8 the lake, 16 the freeway, Zilker Park or something fitted to the ground, 32 the finer sheet beside the freeway
      kind.push(
        (inLane(lanes, x, z) ? 1 : 0) +
          ((sim.bridge(x, z) !== undefined && !byViaduct(x, z)) || besideBridge(x, z) ? 2 : 0) +
          (sim.blocked(x, z, 1.5) && !byViaduct(x, z, 2.5) ? 4 : 0) +
          (sim.water(x, z) ? 8 : 0) +
          (freewayGround(x, z) !== undefined || fitted(x, z) || world.zilker?.has(x, z) ? 16 : 0) +
          (fine(x, z) ? 32 : 0)
      )
    }
  rows.push([p, q, soil, kind])
}
writeFileSync(out, JSON.stringify({ lines, banks, rows }))
console.log(rows.length, 'squares')
process.exit(0)
