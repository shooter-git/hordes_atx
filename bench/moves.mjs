// How the infected move, react and die: the real simulation and crowd on a flat
// field, staged and drawn as strips of moments from any side:
//   node bench/moves.mjs <scenes.json> <out dir> [source root]
// scenes.json: [{ name, label, setup, tick, from, at, ticks, columns, width, height }] (Scene
// is in bench/moves.ts). The source root is another checkout, for a picture of before.
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
const [spec, out, root = '.'] = process.argv.slice(2)
const dir = '.cache/moves'
mkdirSync(join(dir, 'models'), { recursive: true })
mkdirSync(out, { recursive: true })
await build({
  entryPoints: ['bench/moves.ts'], bundle: true, format: 'esm', outfile: join(dir, 'page.js'), logLevel: 'error',
  define: { 'import.meta.env.BASE_URL': '"/"', 'import.meta.env.DEV': 'false' },
  plugins: [{ name: 'root', setup: (b) => b.onResolve({ filter: /^\.\.\/src\// }, (a) => (a.importer.endsWith('moves.ts') ? { path: resolve(root, a.path.slice(3) + '.ts') } : undefined)) }],
})
if (!existsSync(join(dir, 'basis'))) {
  cpSync('public/models/infected', join(dir, 'models/infected'), { recursive: true })
  cpSync('public/basis', join(dir, 'basis'), { recursive: true })
}
writeFileSync(join(dir, 'index.html'), '<!doctype html><script type="module" src="page.js"></script>')
const types = { js: 'text/javascript', html: 'text/html', wasm: 'application/wasm' }
const srv = createServer((q, r) => {
  const p = new URL(q.url, 'http://x').pathname
  try {
    const d = readFileSync(join(dir, p === '/' ? 'index.html' : p))
    r.setHeader('content-type', types[p === '/' ? 'html' : p.split('.').pop()] ?? 'application/octet-stream')
    r.end(d)
  } catch { r.statusCode = 404; r.end() }
}).listen(0, '127.0.0.1')
await new Promise((d) => srv.once('listening', d))
const b = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
  args: process.env.ATX_GPU ? ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'] : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
const page = await b.newPage()
page.setDefaultTimeout(300000)
page.on('pageerror', (e) => console.log('ERR', e.stack.slice(0, 900)))
page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|404/.test(m.text()) && console.log(m.text().slice(0, 400)))
await page.goto(`http://127.0.0.1:${srv.address().port}/`)
await page.waitForFunction(() => window.film)
for (const { name, columns = 6, width = 260, height = 300, ...scene } of JSON.parse(readFileSync(spec, 'utf8'))) {
  const url = await page.evaluate((a) => window.film(...a), [scene, width, height, columns])
  writeFileSync(join(out, name + '.jpg'), Buffer.from(url.split(',')[1], 'base64'))
  console.log(name)
}
await b.close()
srv.close()
