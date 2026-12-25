// Lists every tree the game draws, with who planted it, for pipeline/woods.py
// to hold against the aerials. It leaves out what woods.py itself has made.
//
//   node bench/crowns.mjs [out]    writes .cache/crowns.json: [x, z, height, spread, source]
import { build } from 'esbuild'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const out = resolve(process.argv[2] ?? '.cache/crowns.json')
mkdirSync(dirname(out), { recursive: true })
const file = out + '.city.mjs'
const grove =
  'export function grove(points:TreePoint[],ground:(x:number,z:number)=>number,distant=false):T.Group {'
await build({
  stdin: {
    contents: `
      export { Downtown } from './src/downtown'; export { createSim } from './src/sim'
      export { joinZilker, unpackZilker } from './src/zilker'; export { laying } from './src/grounds'
      export { bridges } from './src/bridges'; export { squareTrees } from './src/wooldridge'
      export { uptownTrees } from './src/uptownTrees'; export { southTrees } from './src/southTrees'
      export { mappedCrowns } from './src/mappedCrowns'; export { Group, MeshBasicMaterial } from 'three'`,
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
      name: 'listen',
      setup(b) {
        b.onLoad({ filter: /src\/trees\.ts$/ }, async ({ path }) => {
          const code = await readFile(path, 'utf8')
          if (!code.includes(grove)) throw new Error('grove() has a new heading')
          return {
            contents: code.replace(grove, grove + ';(globalThis as any).planting?.(points)\n'),
            loader: 'ts',
          }
        })
        b.onLoad({ filter: /src\/data\/woods\.json$/ }, () => ({
          contents: JSON.stringify({ gone: [], near: [], far: [] }),
          loader: 'json',
        }))
      },
    },
  ],
})
const context = new Proxy({}, { get: () => () => ({ addColorStop() {} }) })
Object.assign(globalThis, {
  matchMedia: () => ({ matches: false }),
  document: {
    baseURI: 'file:///',
    fonts: { load: () => new Promise(() => {}) },
    createElement: () => ({ getContext: () => context }),
    createElementNS: () => ({ addEventListener() {}, removeEventListener() {} }),
  },
  fetch: () => new Promise(() => {}),
})
const g = await import(pathToFileURL(file).href)
await (await import('@dimforge/rapier3d-compat')).init()
const park = readFileSync('public/data/zilker.bin')
const world = g.joinZilker(
  JSON.parse(readFileSync('public/data/world.json', 'utf8')),
  await g.unpackZilker(park.buffer.slice(park.byteOffset, park.byteOffset + park.length))
)
const sim = await g.createSim(world, ['p1'], 'runner', { start: 'plaza' })
const city = new g.Downtown(sim)

const at = ([x, z]) => x.toFixed(2) + ',' + z.toFixed(2)
const crown = g.mappedCrowns((sim.world.zilker?.first ?? sim.world).trees)
const sources = new Map([
  ...city.world.trees.map((p) => [at(crown(p)), 'city']),
  ...[...city.cells.values()].flatMap((c) => c.planted.map((p) => [at(p), 'row'])),
  ...g.uptownTrees.map((p) => [at(p), 'uptown']),
  ...g.southTrees(city.world, sim).map((p) => [at(p), 'south']),
])
const rows = []
const add = (source) => (p) =>
  rows.push([...p.slice(0, 2), p[2] ?? 0, p[3] ?? 0].map((n) => +n.toFixed(2)).concat(source))
for (const c of city.cells.values()) for (const p of c.trees) add(sources.get(at(p)) ?? 'hand')(p)
for (const p of sim.world.zilker.crowns()) add('park')(p)
for (const p of g.squareTrees) add('hand')(p)
globalThis.planting = (points) => points.forEach(add('shore'))
const flat = new g.MeshBasicMaterial()
for (const step of [g.laying(city.ground), g.bridges(new g.Group(), sim.world, flat, city.ground, flat)])
  while (!step.next().done);
const count = {}
for (const r of rows) count[r[4]] = (count[r[4]] ?? 0) + 1
console.log(rows.length, 'trees', count)
writeFileSync(out, JSON.stringify(rows))
process.exit(0)
