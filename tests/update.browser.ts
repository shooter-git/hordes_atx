// An installed game picks up a new release by itself: npm run smoke:friends.
// Two releases that differ in their page alone are served from one address.
import { execFileSync } from 'node:child_process'
import { createServer, type Server } from 'node:http'
import { cpSync, createReadStream, existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { extname, join } from 'node:path'
import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import { unseen } from './unseen'

const types: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' }
let dir = '',
  server: Server,
  address = '',
  asked: string[] = []

test.beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'atx-update-'))
  cpSync(process.env.ATX_BUILD_DIR ?? '.cache/friends', dir, { recursive: true })
  server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url!, 'http://a').pathname).slice(1) || 'index.html',
      file = join(dir, path)
    asked.push(path)
    if (path.includes('..') || !existsSync(file) || !statSync(file).isFile()) return void res.writeHead(404).end()
    res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'max-age=600' })
    createReadStream(file).pipe(res)
  })
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
  const a = server.address()
  address = `http://127.0.0.1:${typeof a === 'object' && a ? a.port : 0}/`
})
test.afterAll(() => {
  server?.closeAllConnections()
  server?.close()
  if (dir) rmSync(dir, { recursive: true, force: true })
})

// The page says which release it is; nothing else changes.
function release(name: string) {
  const file = join(dir, 'index.html')
  writeFileSync(file, readFileSync(file, 'utf8').replace(/<html( data-release="[^"]*")?/, `<html data-release="${name}"`))
  // In a process of its own: Playwright cannot load the build's settings.
  const code = "import { writeWorker } from './vite.config.ts'; writeWorker(process.argv[1])"
  execFileSync(process.execPath, ['--import', 'tsx', '--input-type=module', '-e', code, dir])
}
const shown = (page: Page) => page.evaluate(() => document.documentElement.dataset.release).catch(() => '')
async function installed(context: BrowserContext) {
  // Out of reach on the tower: nobody plays here, and down in the street a run
  // is over within fifteen seconds. The game may then change over, as it should.
  await unseen(context, { start: 'tower' })
  await context.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
  const page = await context.newPage()
  await page.goto(address)
  await expect(page.locator('#offline')).toHaveText('Offline ready', { timeout: 240_000 })
  // The worker looks after the page from its next start on, as on a phone.
  await page.reload()
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  return page
}
// A file asked for just as the new release takes over keeps the old one's
// worker awake. Chromium puts it to sleep half a minute after the last file,
// but never with a testing tool attached: past that time, this does.
async function sleep(page: Page) {
  const browser = await page.context().newCDPSession(page)
  await browser.send('ServiceWorker.enable')
  await browser.send('ServiceWorker.stopAllWorkers')
  await browser.detach()
}
async function changed(page: Page, name: string) {
  let late = Date.now() + 40_000
  await expect.poll(async () => {
    if (Date.now() > late) {
      late = Date.now() + 40_000
      // The page may be changing over at this very moment.
      await sleep(page).catch(() => {})
    }
    return shown(page)
  }, { timeout: 120_000 }).toBe(name)
}
const resume = (page: Page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))

test('an installed game changes over to a new release on its menu, and never during a run', async ({ browser }) => {
  release('one')
  const context = await browser.newContext({ viewport: { width: 640, height: 480 } })
  const page = await installed(context)
  expect(await shown(page)).toBe('one')

  // Published while the game lies in the background; it is picked up again.
  release('two')
  asked = []
  await page.evaluate(() => (performance.now = ((now) => () => now() + 120_000)(performance.now.bind(performance))))
  // The page asks for files all through the change, as it does while the city
  // loads. From when the new release arrives: sooner would hold that back.
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.getRegistration()
    registration!.addEventListener('updatefound', () => {
      const until = Date.now() + 8000
      const ask = () => void (Date.now() < until && fetch('./favicon.svg').finally(() => setTimeout(ask, 20)))
      for (let i = 0; i < 4; i++) ask()
    })
  })
  await resume(page)
  await changed(page, 'two')
  await expect(page.locator('#offline')).toHaveText('Offline ready', { timeout: 240_000 })
  // The other 100 MB were here already.
  expect([...new Set(asked)].filter((path) => !['sw.js', 'index.html'].includes(path))).toEqual([])

  // Another one comes out during a run: that goes on, and the menu brings it.
  await page.goto(address + '#')
  await page.locator('#play').click()
  await expect(page.locator('#hud')).toBeVisible({ timeout: 120_000 })
  release('three')
  await page.evaluate(() => (performance.now = ((now) => () => now() + 120_000)(performance.now.bind(performance))))
  await resume(page)
  await page.waitForFunction(async () => !!(await navigator.serviceWorker.getRegistration())?.waiting, undefined, { timeout: 60_000 })
  await page.waitForTimeout(6000)
  expect(await shown(page)).toBe('two')
  await page.keyboard.press('Escape')
  await expect(page.locator('#toast')).toContainText('A new version is ready', { timeout: 30_000 })
  await page.locator('#quit').click()
  await changed(page, 'three')
  await context.close()
})

test('a new release waits while somebody plays in another page', async ({ browser }) => {
  release('one')
  const context = await browser.newContext({ viewport: { width: 640, height: 480 } })
  const page = await installed(context)
  const other = await context.newPage()
  await other.goto(address)
  await other.waitForFunction(() => !!navigator.serviceWorker.controller)
  // In front of the first, which a real browser counts as hidden then and the
  // one GitHub tests with does not. On its menu it could let the release in
  // itself. Paused, for during a run GitHub's never looks for a release.
  await other.locator('#play').click()
  await expect(other.locator('#hud')).toBeVisible({ timeout: 120_000 })
  await other.keyboard.press('Escape')
  await expect(other.locator('#overlay')).toBeVisible()
  release('two')
  await page.evaluate(() => (performance.now = ((now) => () => now() + 120_000)(performance.now.bind(performance))))
  await resume(page)
  await expect(page.locator('#offline')).toHaveText('Update ready: close other tabs', { timeout: 120_000 })
  await page.waitForTimeout(6000)
  expect([await shown(page), await shown(other)]).toEqual(['one', 'one'])
  await other.close()
  await changed(page, 'two')
  await context.close()
})
