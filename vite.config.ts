import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { defineConfig } from 'vite'

// Read the final output, including Vite's copied public assets. Use explicit
// runtime formats so hidden files, source maps and extra HTML routes stay out.
const runtimeFiles = [
  /^(?:index\.html|credits\.txt|manifest\.webmanifest|data\/world\.json)$/,
  /^skyline\/(?:manifest\.json|[\w-][\w.-]*\.glb)$/,
  /^(?:assets|basis)\/[\w-][\w.-]*\.(?:js|css|wasm|woff2?)$/,
  // Opus clips only: the MP3 fallback loads from the network when needed.
  /^sfx\/[\w-]+\.webm$/,
  /^(?:icons?\/|surfaces\/|assets\/)?[\w-][\w.-]*\.(?:ktx2|png|ico|svg|jpe?g|webp)$/,
]
export function writeWorker(dir: string) {
  const worker = readFileSync(new URL('./pipeline/worker.js', import.meta.url), 'utf8')
  const paths = readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(dir, join(entry.parentPath, entry.name)).split(sep).join('/'))
    .filter((path) => runtimeFiles.some((pattern) => pattern.test(path)))
    .sort()
  const resources = paths.map((path) => {
    const digest = createHash('sha256')
      .update(readFileSync(join(dir, path)))
      .digest('base64')
    return [path, 'sha256-' + digest]
  })
  const list = JSON.stringify(resources)
  const version = createHash('sha256').update(list).update(worker).digest('hex')
  writeFileSync(join(dir, 'sw.js'), `const version = '${version}'\nconst resources = ${list}\n${worker}`)
}

export default defineConfig({
  base: './',
  plugins: [
    {
      name: 'standalone-offline',
      apply: 'build',
      enforce: 'post',
      writeBundle({ dir }) {
        if (dir) writeWorker(dir)
      },
    },
  ],
  build: { chunkSizeWarningLimit: 2800 },
  server: { host: '127.0.0.1' },
})
