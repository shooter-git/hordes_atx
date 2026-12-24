// The infected's attacks in a plain studio, without the game:
//   node bench/attacks.mjs <out.jpg|out.mp4> <acts.json> [page directory]
// acts.json: { acts: [...], columns, width, height, moments: [...] } for a
// sheet with a row for each act, or { ..., seconds } for a film (Act is in
// bench/attacks.ts). ATX_BUNDLE=<dir> only writes the page there, to run on
// another machine with that directory as the third argument.
import { createServer } from 'node:http'
import { spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
let [out, spec, dir] = process.argv.slice(2)
if (!dir) {
  const { build } = await import('esbuild')
  dir = process.env.ATX_BUNDLE ?? '.cache/attacks'
  mkdirSync(join(dir, 'models'), { recursive: true })
  await build({ entryPoints: ['bench/attacks.ts'], bundle: true, format: 'esm', outfile: join(dir, 'page.js'), logLevel: 'error', define: { 'import.meta.env.BASE_URL': '"/"', 'import.meta.env.DEV': 'false' } })
  cpSync('public/models/infected', join(dir, 'models/infected'), { recursive: true })
  cpSync('public/basis', join(dir, 'basis'), { recursive: true })
  writeFileSync(join(dir, 'index.html'), '<!doctype html><body style="margin:0"><script type="module" src="page.js"></script>')
  if (process.env.ATX_BUNDLE) process.exit()
}
const { chromium } = await import('playwright')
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
  args: process.env.ATX_GPU ? ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'] : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } })
page.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 600)))
page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|404/.test(m.text()) && console.log(m.text().slice(0, 600)))
await page.goto(`http://127.0.0.1:${server.address().port}/`)
await page.waitForFunction(() => window.open_)
const jobs = [].concat(JSON.parse(readFileSync(spec, 'utf8')))
const bytes = (url) => Buffer.from(url.split(',')[1], 'base64')
for (const [i, { acts, columns = 3, width = 400, height = 400, moments, seconds = 3.6 }] of jobs.entries()) {
  const name = jobs.length > 1 ? out.replace(/(\.\w+)$/, `-${i}$1`) : out
  await page.evaluate((a) => window.open_(...a), [acts, moments ? moments.length : columns, width, height])
  if (moments) writeFileSync(name, bytes(await page.evaluate((a) => window.strip(...a), [moments, width, height])))
  else {
    // Without ffmpeg here the frames are left in one .mjpeg to encode elsewhere.
    const frames = []
    for (let f = 0; f < seconds * 30; f++) frames.push(bytes(await page.evaluate((a) => window.frame(...a), [columns, width, height, 1 / 30])))
    const raw = name.replace(/\w+$/, 'mjpeg')
    writeFileSync(raw, Buffer.concat(frames))
    const { error } = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'mjpeg', '-r', '30', '-i', raw, '-c:v', 'libx264', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', name], { stdio: 'inherit' })
    if (!error) unlinkSync(raw)
  }
  console.log(name)
}
await browser.close()
server.close()
