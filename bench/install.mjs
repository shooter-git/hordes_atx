// Run after building with node bench/install.mjs or set ATX_BUILD_DIR.
// Chromium reads the real game at a nested URL. OS prompts and installed
// launch flags are simulated in ephemeral pages. Nothing is installed.
import { existsSync, readFileSync } from 'node:fs'
import { chromium, devices } from 'playwright'
import { preview } from 'vite'

const host = '127.0.0.1',
  port = 4297,
  base = '/qa/atx/'
const root = 'http://' + host + ':' + port + base
const version = 'v' + JSON.parse(readFileSync('package.json', 'utf8')).version
const portrait = { width: 390, height: 844, insets: { top: 47, bottom: 34, left: 0, right: 0 } }
const landscape = { width: 844, height: 390, insets: { top: 0, bottom: 21, left: 47, right: 47 } }
const compact = { width: 320, height: 568, insets: { top: 0, bottom: 0, left: 0, right: 0 } }
const report = { version, layouts: [], failures: [] }
let stage = 'preview'
function check(ok, what) {
  if (!ok) report.failures.push(stage + ' ' + what)
}
async function resize(page, cdp, { width, height, insets }) {
  await page.setViewportSize({ width, height })
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets })
  const actual = await page.evaluate(async () => {
    await document.fonts.ready
    await new Promise(requestAnimationFrame)
    const node = document.createElement('div')
    node.style.padding =
      'env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'
    document.body.appendChild(node)
    const { paddingTop, paddingBottom, paddingLeft, paddingRight } = getComputedStyle(node)
    node.remove()
    return [
      innerWidth,
      innerHeight,
      ...[paddingTop, paddingBottom, paddingLeft, paddingRight].map(parseFloat),
    ]
  })
  check(
    [width, height, insets.top, insets.bottom, insets.left, insets.right].every(
      (v, i) => v === actual[i]
    ),
    'safe-area emulation'
  )
}

async function bounds(page, insets, selectors) {
  const issues = await page.evaluate(
    ({ insets, selectors }) => {
      const issues = [],
        seen = []
      for (const selector of selectors) {
        const el = document.querySelector(selector)
        if (!el?.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) {
          issues.push(selector + ' missing')
          continue
        }
        const box = el.getBoundingClientRect()
        if (
          !box.width ||
          !box.height ||
          box.left < insets.left - 0.5 ||
          box.right > innerWidth - insets.right + 0.5 ||
          box.top < insets.top - 0.5 ||
          box.bottom > innerHeight - insets.bottom + 0.5
        )
          issues.push(selector + ' clipped')
        if (
          el.matches('button') &&
          !el.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2))
        )
          issues.push(selector + ' obscured')
        for (const [other, r] of seen)
          if (box.left < r.right && box.right > r.left && box.top < r.bottom && box.bottom > r.top)
            issues.push(selector + ' overlaps ' + other)
        seen.push([selector, box])
      }
      return issues
    },
    { insets, selectors }
  )
  for (const issue of issues) check(false, issue)
}
async function checkHome(page, cdp, size, installed = false) {
  await resize(page, cdp, size)
  check((await page.locator('#version').innerText()).trim() === version, 'release version')
  const button = page.locator('#install')
  check((await button.isVisible()) === !installed, 'install visibility')
  const selectors = ['#version', '#play', '#sound']
  if (await page.locator('#full').isVisible()) selectors.push('#full')
  if (await page.locator('#offline').isVisible()) selectors.push('#offline')
  if (!installed) {
    selectors.push('#install')
    check(
      (await page.getByRole('button', { name: /install|home screen/i }).count()) === 1,
      'accessible install label'
    )
  }
  await bounds(page, size.insets, selectors)
  report.layouts.push(stage)
}

async function inspect(page, cdp) {
  stage = 'manifest'
  const { url, manifest, errors, data } = await cdp.send('Page.getAppManifest')
  check(url === root + 'manifest.webmanifest', 'relative manifest link')
  check(errors.length === 0, 'browser manifest parsing')
  const app = JSON.parse(data)
  check(app.name && app.short_name && manifest.name === app.name, 'app names')
  check(
    app.display === 'standalone' && ['standalone', 'kStandalone'].includes(manifest.display),
    'launch mode'
  )
  check(manifest.scope === root && manifest.startUrl?.startsWith(root), 'nested launch and scope')
  check(manifest.id?.startsWith(root), 'nested identity')
  const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors')
  report.installability = installabilityErrors.map((e) => e.errorId)
  check(!report.installability.length, 'Chromium installability')
  const links = await page.evaluate(() => ({
    apple: document.querySelector('link[rel~="apple-touch-icon"]')?.href,
    favicon: document.querySelector('link[rel~="icon"][type="image/png"]')?.href,
    vector: document.querySelector('link[rel~="icon"][type="image/svg+xml"]')?.href,
    capable: document.querySelector('meta[name="apple-mobile-web-app-capable"]')?.content === 'yes',
    secure: isSecureContext,
    cover: document.querySelector('meta[name="viewport"]')?.content.includes('viewport-fit=cover'),
  }))
  check(links.secure && links.cover && links.capable, 'secure context, mobile capability and viewport')
  check(links.apple === root + 'apple-touch-icon.png', 'Apple touch icon')
  const icons = [
    { label: 'apple', src: links.apple, size: 180 },
    { label: 'favicon', src: links.favicon, size: 32 },
    { label: 'vector', src: links.vector },
  ]
  for (const [purpose, size] of [
    ['any', 192],
    ['any', 512],
    ['maskable', 512],
  ]) {
    const icon = app.icons.find(
      (i) =>
        (i.purpose || 'any').split(/\s+/).includes(purpose) &&
        i.sizes?.split(/\s+/).includes(size + 'x' + size)
    )
    check(icon?.type === 'image/png', purpose + ' ' + size + ' declaration')
    if (icon) icons.push({ label: purpose + size, src: new URL(icon.src, url).href, size })
  }
  report.icons = {}
  for (const { label, src, size } of icons) {
    stage = label
    if (!src?.startsWith(root)) {
      check(false, 'nested icon URL')
      continue
    }
    const result = await page.evaluate(async (src) => {
      const res = await fetch(src)
      const blob = await res.blob()
      const image = new Image()
      image.src = URL.createObjectURL(blob)
      await image.decode()
      URL.revokeObjectURL(image.src)
      const header = new Uint8Array(await blob.slice(0, 8).arrayBuffer())
      return {
        width: image.naturalWidth,
        height: image.naturalHeight,
        png:
          blob.type === 'image/png' && [137, 80, 78, 71, 13, 10, 26, 10].every((n, i) => n === header[i]),
      }
    }, src)
    report.icons[label] = [result.width, result.height]
    check(
      result.width &&
        result.height &&
        (!size || (result.png && result.width === size && result.height === size)),
      'decoded image and dimensions'
    )
  }
  return manifest.startUrl
}

async function guide(page, size, apple = false) {
  const dialog = page.locator('#install-guide')
  await page.locator('#install').tap()
  await dialog.waitFor({ state: 'visible' })
  check(
    await dialog.evaluate(
      (el) => el.matches(':modal') && /home screen|install/i.test(el.querySelector('ol')?.innerText)
    ),
    'manual instructions'
  )
  if (apple)
    check(
      /safari/i.test(await dialog.innerText()) && /share/i.test(await dialog.innerText()),
      'Safari instructions'
    )
  await bounds(page, size.insets, ['#install-close'])
  await bounds(page, size.insets, ['#install-guide'])
  await page.locator('#install-close').tap()
  await dialog.waitFor({ state: 'hidden' })
}
async function offer(page, outcome) {
  stage = 'prompt ' + outcome
  const deferred = await page.evaluate((outcome) => {
    const e = new Event('beforeinstallprompt', { cancelable: true })
    const state = (window.offer = { calls: 0 })
    let resolve
    e.userChoice = new Promise((r) => (resolve = r))
    e.prompt = () => {
      state.calls++
      state.active = navigator.userActivation.isActive
      resolve({ outcome, platform: 'web' })
      return e.userChoice
    }
    return !dispatchEvent(e)
  }, outcome)
  check(deferred, 'deferred browser offer')
  await page.locator('#install').tap()
  const state = await page.evaluate(() => window.offer)
  check(state.calls === 1 && state.active, 'one native prompt during activation')
  check(await page.locator('#install-guide').isHidden(), 'manual guide suppressed')
}

async function offlineReady(page) {
  await page.waitForFunction(
    () => ['Offline ready', 'Online only'].includes(document.querySelector('#offline')?.textContent),
    null,
    { timeout: 120000 }
  )
  return (await page.locator('#offline').textContent()) === 'Offline ready'
}

async function offlineWalk(page, cdp) {
  stage = 'offline launch'
  const state = await page.evaluate(() => ({
    offline: !navigator.onLine,
    controlled: !!navigator.serviceWorker.controller,
  }))
  check(state.offline, 'network state')
  check(state.controlled, 'worker controller')
  if (process.env.ATX_TRACE) console.error(stage, state)
  check(await offlineReady(page), 'cached status')
  await page.locator('#play').tap()
  await page.waitForFunction(() => window.atx?.stats().frames > 0, null, { timeout: 120000 })
  const position = () =>
    page.evaluate(() => {
      const { x, z } = atx.sim.state.players[atx.local]
      return { x, z, frame: atx.stats().frames }
    })
  stage = 'offline movement'
  const start = await position()
  const { x, y, width, height } = await page.locator('#stick').boundingBox()
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: x + width / 2, y: y + height * 0.15, id: 1 }],
  })
  await page.waitForFunction((start) => {
    const { x, z } = atx.sim.state.players[atx.local]
    return atx.stats().frames > start.frame && Math.hypot(x - start.x, z - start.z) > 0.5
  }, start)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  const end = await position()
  report.offline = {
    ...state,
    frames: end.frame - start.frame,
    metres: Math.round(Math.hypot(end.x - start.x, end.z - start.z) * 100) / 100,
  }
}

async function run() {
  let server, context
  try {
    server = await preview({
      configFile: false,
      logLevel: 'silent',
      base,
      build: { outDir: process.env.ATX_BUILD_DIR || 'dist' },
      preview: { host, port, strictPort: true },
    })
    // Incognito always fails Chromium's installation check. An empty profile
    // path gives Playwright a fresh temporary directory removed on close.
    context = await chromium.launchPersistentContext('', {
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
      viewport: { width: 390, height: 844 },
      executablePath:
        process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
        (!existsSync(chromium.executablePath()) && existsSync('/usr/bin/chromium')
          ? '/usr/bin/chromium'
          : undefined),
      args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
    })
    let start = root,
      ready = false
    for (const mode of ['browser', 'apple', 'ios', 'standalone']) {
      stage = mode
      if (mode === 'standalone' && ready) {
        // The worker must supply navigation, code and world assets. Stopping
        // the preview also prevents a worker network fallback masking holes.
        await context.setOffline(true)
        await server.close()
        server = null
      }
      if (process.env.ATX_TRACE) console.error(stage, report.failures)
      const page = await context.newPage()
      page.setDefaultTimeout(25000)
      const cdp = await page.context().newCDPSession(page)
      // Playwright's request throttling and navigator.onLine are separate
      // in Chromium. Set both for the fresh offline tab.
      if (mode === 'standalone' && ready)
        await cdp.send('Network.overrideNetworkState', {
          offline: true,
          latency: 0,
          downloadThroughput: -1,
          uploadThroughput: -1,
          connectionType: 'none',
        })
      if (mode === 'apple' || mode === 'ios')
        await cdp.send('Network.setUserAgentOverride', { userAgent: devices['iPhone 13'].userAgent })
      await page.route(/^https?:/, (route) => {
        if (route.request().url().startsWith(root)) return route.continue()
        check(false, 'outside project subpath')
        return route.abort()
      })
      page.on('pageerror', () => check(false, 'page exception'))
      page.on('response', (res) => check(res.status() < 400, 'HTTP failure'))
      await page.addInitScript((mode) => {
        // Never trigger an actual install prompt on this machine.
        addEventListener(
          'beforeinstallprompt',
          (e) => {
            if (e.isTrusted) {
              e.preventDefault()
              e.stopImmediatePropagation()
            }
          },
          true
        )
        if (mode === 'ios') Object.defineProperty(navigator, 'standalone', { value: true })
        if (mode === 'standalone') {
          // Expose the game's diagnostics for reading position. Leave the
          // launch URL and every request referrer unchanged for the worker.
          const has = URLSearchParams.prototype.has
          URLSearchParams.prototype.has = function (...args) {
            if (args[0] === 'debug' && this.toString() === location.search.slice(1)) {
              URLSearchParams.prototype.has = has
              return true
            }
            return has.apply(this, args)
          }
          // CDP media emulation does not expose the installed display mode.
          const media = window.matchMedia.bind(window)
          window.matchMedia = (q) =>
            media(
              q.replace(/\(display-mode:\s*([\w-]+)\)/g, (_, v) =>
                v === 'standalone' ? '(min-width: 0px)' : '(max-width: 0px)'
              )
            )
        }
      }, mode)
      const response = await page.goto(start, { waitUntil: 'domcontentloaded', timeout: 120000 })
      if (mode === 'standalone' && ready) check(response.fromServiceWorker(), 'cached navigation')
      await page.locator('#play').waitFor()
      if (mode === 'browser') {
        const launch = await inspect(page, cdp)
        if (launch?.startsWith(root)) start = launch
        for (const size of [portrait, landscape]) {
          stage = 'browser ' + size.width
          await checkHome(page, cdp, size)
          await guide(page, size)
        }
        await offer(page, 'dismissed')
        await guide(page, landscape)
        check(
          await page.evaluate(async () => !(await navigator.serviceWorker.getRegistration())),
          'worker registered before installation'
        )
        await offer(page, 'accepted')
        stage = 'appinstalled'
        await page.evaluate(() => dispatchEvent(new Event('appinstalled')))
        check(await page.locator('#install').isHidden(), 'offer removed')
        stage = 'offline preparation'
        if (process.env.ATX_TRACE) console.error(stage, report.failures)
        ready = await offlineReady(page)
        check(ready, 'offline cache unavailable')
        if (ready) {
          const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope)
          check(scope === root, 'worker outside project scope')
          report.cache = await page.evaluate(async (scope) => {
            let files = 0,
              bytes = 0,
              outside = 0
            const keys = await caches.keys()
            for (const name of keys) {
              const cache = await caches.open(name)
              for (const req of await cache.keys()) {
                if (!req.url.startsWith(scope)) outside++
                const response = await cache.match(req)
                bytes += (await response.blob()).size
                files++
              }
            }
            return { files, bytes, outside }
          }, root)
          check(
            report.cache.files > 0 && report.cache.bytes > 0 && !report.cache.outside,
            'cache contents'
          )
        }
      } else if (mode === 'apple') {
        await checkHome(page, cdp, compact)
        await guide(page, compact, true)
      } else {
        await checkHome(page, cdp, mode === 'ios' ? portrait : landscape, true)
        if (mode === 'standalone' && ready) await offlineWalk(page, cdp)
      }
      await page.close()
    }
  } finally {
    await context?.close()
    await server?.close()
  }
}
try {
  await run()
} catch (error) {
  check(false, error.name)
}
console.log(JSON.stringify(report, null, 2))
if (report.failures.length) process.exitCode = 1
