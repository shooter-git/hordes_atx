import { execSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { defineConfig } from 'vite'
import pkg from './package.json'
import { packedModule, packWorld } from './pipeline/pack-data.mjs'

// The splash shows major.minor from package.json and a build number from git:
// one per commit on main's first-parent line, so every merged PR advances it.
// A shallow or missing history falls back to package.json's own version.
function buildVersion() {
  try {
    const git = (args: string) => execSync('git ' + args, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
    if (git('rev-parse --is-shallow-repository') === 'true') return pkg.version
    const [major, minor] = pkg.version.split('.')
    return `${major}.${minor}.${git('rev-list --count --first-parent HEAD')} · ${git('rev-parse --short HEAD')}`
  } catch {
    return pkg.version
  }
}

// Read the final output, including Vite's copied public assets. Use explicit
// runtime formats so hidden files, source maps and extra HTML routes stay out.
const runtimeFiles = [
  /^(?:index\.html|credits\.txt|manifest\.webmanifest|data\/(?:world|zilker|ground)\.bin)$/,
  /^skyline\/(?:manifest\.json|[\w-][\w.-]*\.glb)$/,
  /^(?:assets|basis)\/[\w-][\w.-]*\.(?:js|css|wasm|woff2?)$/,
  /^models\/[\w-]+\/[\w-][\w.-]*\.(?:bin|gltf|jpg|ktx2)$/,
  // Decode support can differ for a media element and an AudioBuffer.
  // Include both formats so a failed decode can recover in airplane mode.
  /^sfx\/[\w-]+\.(?:webm|mp3)$/,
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

const packed = new Map<string, string>()

export default defineConfig({
  base: './',
  // All the Spaces builds the game with its own settings, so ATX_STANDALONE
  // is only true here and src/ats never enters this build.
  define: {
    'import.meta.env.VITE_BUILD': JSON.stringify(buildVersion()),
    'import.meta.env.ATX_STANDALONE': 'true',
  },
  plugins: [
    {
      name: 'packed-data',
      apply: 'build',
      enforce: 'pre',
      resolveId(source, importer) {
        if (!importer || !/\/data\/\w+\.json$/.test(source)) return
        const path = join(dirname(importer), source)
        const code = packedModule(path, join(import.meta.dirname, 'src/unpack.ts'))
        if (!code) return
        const id = '\0packed:' + path.replace(/json$/, 'js')
        packed.set(id, code)
        return id
      },
      load: (id) => packed.get(id),
    },
    {
      name: 'standalone-offline',
      apply: 'build',
      enforce: 'post',
      writeBundle({ dir }) {
        if (!dir) return
        packWorld(dir)
        writeWorker(dir)
      },
    },
  ],
  build: { chunkSizeWarningLimit: 2800 },
  server: { host: '127.0.0.1' },
})
