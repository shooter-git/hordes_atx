// Studio views of the modelled weapons, in seconds, without the game:
//   node bench/armoury.mjs <out.png> <views.json> [bundle directory]
// views.json: { columns, width, height, views: [...] } (see View in bench/armoury.ts)
// ATX_TURN_BUNDLE=<dir> only writes the page there, to draw on another machine.
import { createServer } from 'node:http'
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
let [out, spec, dir] = process.argv.slice(2)
if (!dir) {
  const { build } = await import('esbuild')
  dir = process.env.ATX_TURN_BUNDLE ?? '.cache/armoury'
  mkdirSync(dir, { recursive: true })
  await build({ entryPoints: ['bench/armoury.ts'], bundle: true, format: 'esm', outfile: join(dir, 'page.js'), logLevel: 'warning', define: { 'import.meta.env.BASE_URL': '"/"' } })
  for (const name of ['arsenal.bin', 'gear.bin']) cpSync('public/models/arsenal/' + name, join(dir, name))
  writeFileSync(join(dir, 'index.html'), '<!doctype html><body style="margin:0"><script type="module" src="page.js"></script>')
  if (process.env.ATX_TURN_BUNDLE) process.exit()
}
const { chromium } = await import('playwright')
const server = createServer((q, r) => {
  const path = new URL(q.url, 'http://x').pathname
  try {
    const data = readFileSync(join(dir, path === '/' ? 'index.html' : path))
    r.setHeader('content-type', path === '/' ? 'text/html' : path.endsWith('.js') ? 'text/javascript' : 'application/octet-stream')
    r.end(data)
  } catch {
    r.statusCode = 404
    r.end()
  }
}).listen(0, '127.0.0.1')
await new Promise((done) => server.once('listening', done))
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
  args: process.env.ATX_GPU
    ? ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist']
    : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } })
page.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 600)))
page.on('console', (m) => (m.type() === 'error' || /shader|WebGL/i.test(m.text())) && console.log(m.text().slice(0, 2500)))
await page.goto(`http://127.0.0.1:${server.address().port}/`)
await page.waitForFunction(() => window.shoot)
// A browser still finding its feet on a real card drops its first context.
await page.waitForTimeout(1500)
const { views, columns = 3, width = 640, height = 400 } = JSON.parse(readFileSync(spec, 'utf8'))
console.log(await page.evaluate((a) => window.shoot(...a), [views, columns, width, height]))
const url = await page.evaluate(() => document.querySelector('canvas').toDataURL('image/png'))
writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'))
await browser.close()
server.close()
