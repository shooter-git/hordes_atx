// Writes the All the Spaces creation project for Hordes ATX: the files the
// platform builds (index.html, src, public, vendor, package.json), with
// ats.json, qa/script.json and an assets.lock.json that names every asset's
// licence and source. Run `npm ci` first (it writes public/credits.txt and
// public/basis), then: node ats/pack.mjs [out]   (default .cache/ats/creation)
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { packedModule, packWorld } from '../pipeline/pack-data.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = process.argv[2] ?? join(root, '.cache/ats/creation')
const repo = 'https://github.com/shooter-git/hordes_atx/blob/main/'

for (const need of ['public/credits.txt', 'public/basis/basis_transcoder.js'])
  if (!existsSync(join(root, need))) throw new Error(need + ' is missing: run npm ci (or npm run postinstall) first')

rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })
for (const path of ['index.html', 'tsconfig.json', 'src', 'public', 'vendor']) cpSync(join(root, path), join(out, path), { recursive: true })
// The frame runs no inline scripts and serves no web app manifest. The inline
// handler only reloads a standalone page whose download dropped; inside the
// app, src/ats/host.ts reports a missing WebGL instead.
let page = readFileSync(join(root, 'index.html'), 'utf8')
const before = page.length
page = page.replace(/\n\s*<script>[\s\S]*?<\/script>/, '').replace(/\n\s*<link rel="manifest"[^>]*>/, '')
if (page.length === before || /<script>/.test(page) || /rel="manifest"/.test(page)) throw new Error('index.html changed: update the pack step')
writeFileSync(join(out, 'index.html'), page)
rmSync(join(out, 'public/manifest.webmanifest'))
// The frame forbids code made from strings, which three.js's transcoder uses.
for (const name of ['basis_transcoder.js', 'basis_transcoder.wasm'])
  cpSync(join(root, 'ats/basis', name), join(out, 'public/basis', name))
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const project = { name: pkg.name, private: true, type: 'module', version: pkg.version, dependencies: pkg.dependencies }
writeFileSync(join(out, 'package.json'), JSON.stringify(project, null, 2) + '\n')
cpSync(join(root, 'ats/ats.json'), join(out, 'ats.json'))
cpSync(join(root, 'ats/qa'), join(out, 'qa'), { recursive: true })

// All the Spaces builds with its own settings, so the city's data is packed here.
packWorld(join(out, 'public'))
const data = join(out, 'src/data')
const small = new Set()
for (const name of readdirSync(data)) {
  const code = name.endsWith('.json') && packedModule(join(data, name), '../unpack')
  if (!code) continue
  small.add(name)
  writeFileSync(join(data, name.replace(/json$/, 'ts')), code.replace(/\n$/, ' as any\n'))
  rmSync(join(data, name))
}
for (const e of readdirSync(join(out, 'src'), { recursive: true, withFileTypes: true })) {
  if (!e.isFile() || !e.name.endsWith('.ts')) continue
  const path = join(e.parentPath, e.name)
  const code = readFileSync(path, 'utf8')
  const next = code.replace(/(['"][./]+\/data\/)(\w+)\.json(?=['"])/g, (all, folder, name) => (small.has(name + '.json') ? folder + name : all))
  if (next !== code) writeFileSync(path, next)
}

const files = readdirSync(out, { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile())
  .map((e) => relative(out, join(e.parentPath, e.name)).split(sep).join('/'))
  .sort()
for (const path of files) {
  const head = readFileSync(join(out, path)).subarray(0, 43).toString()
  if (head.startsWith('version https://git-lfs.github.com/spec/v1')) throw new Error('LFS pointer, not the file: ' + path)
}

// Map data and everything the pipeline derives from it is credited as the
// Open Database License asks (CREDITS.md, public/credits.txt).
const map = {
  license: 'ODbL-1.0',
  source: repo + 'CREDITS.md',
  author: 'OpenStreetMap contributors, with City of Austin and USGS data; modelled for Hordes ATX',
}
const own = { license: 'own' }
// Songs that play the bitKlavier Grand, whose makers are named in the README and public/credits.txt.
const pianos = new Set(['curfew', 'hold-the-city'])
const sounds = [
  [/^shot-/, 'docs/shot-recordings.md'],
  [/^(mag-in|mag-out|rack|pump|shell|bolt)$/, 'docs/reload-recordings.md'],
  [/^car-alarm$/, 'docs/car-alarm-recordings.md'],
  [/^gorger-(roar|death|growl)$/, 'docs/gorger-recordings.md'],
  [/^wing-/, 'docs/paramotor-audio.md'],
  [/^ambience-/, 'docs/district-audio.md'],
  [/^(jingle|mariachi)$/, 'docs/music-recordings.md'],
]
function credit(path) {
  if (path === 'public/data/world.bin' || path === 'public/data/zilker.bin' || /^public\/skyline\//.test(path)) return { ...map, title: 'Downtown Austin' }
  if (/^public\/surfaces\/(pavement\.webp|(cover|skyline|lighting\d)\.png)$/.test(path)) return { ...map, title: 'Downtown Austin' }
  const clip = /^public\/sfx\/([\w-]+?)-\d+\.(webm|mp3)$/.exec(path)
  if (clip) {
    const doc = sounds.find(([pattern]) => pattern.test(clip[1]))?.[1] ?? 'docs/effect-sources.md'
    return { license: 'CC0-1.0', source: repo + doc, title: clip[1] }
  }
  // The soundtrack was composed and mixed for the game (docs/sound.md).
  const song = /^public\/music\/([\w-]+)\.(webm|mp3)$/.exec(path)
  if (song && pianos.has(song[1]))
    return { ...own, title: song[1], author: 'Hordes ATX, with the bitKlavier Grand piano samples by Princeton University (CC BY 4.0)', source: repo + 'README.md#credits' }
  if (song) return { ...own, title: song[1] }
  // The icon, the title illustration, the character sheet and the Gorger
  // and the street surfaces were made for the game (CREDITS.md,
  // docs/artwork.md, docs/gorger.md, docs/surfaces.md).
  if (/^public\/([\w-]+\.(png|svg|webp)|surfaces\/(cast|asphalt_\w+|turf_\w+|weather|leaves)\.ktx2|models\/)/.test(path)) return own
  return null
}
const assets = []
const unknown = []
const kinds = /\.(glb|gltf|bin|png|jpe?g|webp|avif|gif|svg|ktx2|hdr|exr|mp3|ogg|opus|wav|m4a|flac|mp4|webm|woff2?|ttf|otf)$/i
for (const path of files) {
  const entry = credit(path)
  if (entry) assets.push({ path, ...entry })
  else if (kinds.test(path)) unknown.push(path)
}
if (unknown.length) throw new Error('No licence known for:\n' + unknown.join('\n'))
writeFileSync(join(out, 'assets.lock.json'), JSON.stringify({ assets }, null, 2) + '\n')
console.log(JSON.stringify({ out, files: files.length + 1, assets: assets.length }))
