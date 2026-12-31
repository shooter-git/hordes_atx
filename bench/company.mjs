// The other players in a plain studio, without the game, to look at a pose:
//   node bench/company.mjs <out.png> <acts.json> [models directory]
// acts.json: { columns, width, height, acts: [...] }, or { act, moments: [...] }
// for one act at several moments (see Act in bench/company.ts).
import { createServer } from 'node:http'
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { build } from 'esbuild'
import { chromium } from 'playwright'
const [out, spec, models = 'public/models/survivors'] = process.argv.slice(2)
const dir = '.cache/company-' + process.pid
mkdirSync(dir, { recursive: true })
await build({ entryPoints: ['bench/company.ts'], bundle: true, format: 'esm', outfile: join(dir, 'page.js'), logLevel: 'warning', define: { 'import.meta.env.BASE_URL': '"/"' } })
for (const f of ['survivors.bin', 'survivors-color.ktx2', 'survivors-skin.ktx2', 'survivors-normal.ktx2']) cpSync(join(models, f), join(dir, f))
for (const f of ['arsenal.bin', 'gear.bin']) cpSync('public/models/arsenal/' + f, join(dir, f))
cpSync('node_modules/three/examples/jsm/libs/basis', join(dir, 'basis'), { recursive: true })
writeFileSync(join(dir, 'index.html'), '<!doctype html><body style="margin:0"><script type="module" src="page.js"></script>')
const types = { js: 'text/javascript', html: 'text/html', wasm: 'application/wasm' }
const server = createServer((q, r) => {
  const path = new URL(q.url, 'http://x').pathname
  try {
    const data = readFileSync(join(dir, path === '/' ? 'index.html' : path))
    r.setHeader('content-type', types[path === '/' ? 'html' : path.split('.').pop()] ?? 'application/octet-stream')
    r.end(data)
  } catch {
    r.statusCode = 404
    r.end()
  }
}).listen(0, '127.0.0.1')
await new Promise((done) => server.once('listening', done))
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
  args: process.env.ATX_GPU ? ['--use-angle=vulkan', '--ignore-gpu-blocklist'] : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } })
page.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 600)))
page.on('console', (m) => (m.type() === 'error' || /shader|WebGL/i.test(m.text())) && console.log(m.text().slice(0, 2500)))
await page.goto(`http://127.0.0.1:${server.address().port}/`)
await page.waitForFunction(() => window.sheet)
const jobs = [].concat(JSON.parse(readFileSync(spec, 'utf8')))
for (const [i, { acts, act, moments, columns = 4, width = 400, height = 500 }] of jobs.entries()) {
  if (act) await page.evaluate((a) => window.strip(...a), [act, moments, width, height, columns])
  else console.log(await page.evaluate((a) => window.sheet(...a), [acts, columns, width, height]))
  const url = await page.evaluate(() => document.querySelector('canvas').toDataURL('image/png'))
  writeFileSync(jobs.length > 1 ? out.replace(/(\.\w+)$/, `-${i}$1`) : out, Buffer.from(url.split(',')[1], 'base64'))
}
await browser.close()
server.close()
rmSync(dir, { recursive: true })
