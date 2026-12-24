// A built game carries src/data/*.json deflated, at under half the size, and
// unpacks each file where it is read (src/unpack.ts). The source, the tests and
// a development server keep the plain files. vite.config.ts and ats/pack.mjs
// both write their modules with this.
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { deflateSync, gzipSync } from 'node:zlib'

/** The module that stands for a JSON file, or nothing for one too small to be worth it. */
export function packedModule(path, unpack = './unpack') {
  const plain = JSON.stringify(JSON.parse(readFileSync(path, 'utf8')))
  const text = deflateSync(plain, { level: 9 }).toString('base64')
  if (text.length + 100 > plain.length * 0.8) return undefined
  return `import { unpack } from ${JSON.stringify(unpack)}\nexport default /* @__PURE__ */ unpack('${text}')\n`
}

/** The map in a folder of public files, for src/main.ts to unpack as it arrives. */
export function packWorld(folder) {
  const plain = join(folder, 'data/world.json')
  writeFileSync(join(folder, 'data/world.bin'), gzipSync(readFileSync(plain), { level: 9 }))
  rmSync(plain)
}
