import { mkdirSync, copyFileSync } from 'node:fs'
mkdirSync('public/basis', { recursive: true })
for (const ext of ['wasm', 'js']) {
  const name = 'basis_transcoder.' + ext
  copyFileSync('node_modules/three/examples/jsm/libs/basis/' + name, 'public/basis/' + name)
}
