import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

// Worktrees can share installed packages while missing the generated public
// files. A preview server can then return index.html to the texture worker.
for (const path of ['basis/basis_transcoder.js', 'basis/basis_transcoder.wasm', 'credits.txt']) {
  const data = readFileSync(join('dist', path))
  if (!data.length || !data.equals(readFileSync(join('public', path))))
    throw new Error('Missing or stale release dependency ' + path + '. Run npm run postinstall and rebuild.')
}

// Count all dist files so a new eagerly fetched file can't escape the budget.
// Revisit this conservative gate when optional tile archives are deployed.
let raw = 0, compressed = 0
for (const entry of readdirSync('dist', { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue
  const data = readFileSync(join(entry.parentPath, entry.name))
  if (data.subarray(0, 43).toString().startsWith('version https://git-lfs.github.com/spec/v1')) {
    throw new Error('LFS pointer in static build: ' + entry.name)
  }
  raw += data.length
  compressed += Math.min(data.length, gzipSync(data).length)
}
console.log(JSON.stringify({ rawBytes: raw, gzipBytes: compressed }))
if (!raw || compressed >= 40_000_000) throw new Error('Expected a nonempty build below 40 MB compressed')
