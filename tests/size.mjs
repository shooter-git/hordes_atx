import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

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
