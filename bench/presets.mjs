// Exercise the actual settings listener without advancing the simulation.
// A direct render must clear both color and depth after leaving the composer.
import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
const host = '127.0.0.1',
  port = 4296
const server = await preview({ preview: { host, port, strictPort: true } })
const browser = await chromium.launch({
  executablePath:
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
    (!existsSync(chromium.executablePath()) && existsSync('/usr/bin/chromium')
      ? '/usr/bin/chromium'
      : undefined),
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 520, height: 320 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('request', (r) => {
    if (/^https?:/.test(r.url()) && new URL(r.url()).hostname !== host) errors.push('non-local request')
  })
  await page.goto('http://' + host + ':' + port + '/?debug=1&quality=Low')
  await page.waitForFunction(() => !!window.atx, undefined, { timeout: 150000 })
  await page.locator('#menu #settings').click()
  const levels = await page.evaluate(() => {
    const selector = document.querySelector('#quality')
    const canvas = document.querySelector('#world')
    const gl = canvas.getContext('webgl2')
    const clear = gl.clear.bind(gl)
    let direct = false
    const required = gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT
    gl.clear = function (mask) {
      if (!gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING) && (mask & required) === required) direct = true
      return clear(mask)
    }
    const site = atx.sim.state.sectors.find((s) => s.id === 's3')
    return [0, 2, 3, 1, 2, 0].map((value, i) => {
      selector.selectedIndex = value
      selector.dispatchEvent(new Event('change'))
      direct = false
      atx.view(site.x, site.y + 1.62, site.z, site.yaw + i * 0.25, 0, i % 2 ? 22 : 12)
      const pixels = new Uint8Array(4 * canvas.width * canvas.height)
      gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      let lit = 0
      for (let j = 1; j < pixels.length; j += 4) if (pixels[j] > 14) lit++
      return {
        preset: selector.selectedOptions[0].textContent,
        direct,
        lit: lit / (canvas.width * canvas.height),
        width: canvas.width,
        error: gl.getError(),
        calls: atx.stats().calls,
      }
    })
  })
  console.table(levels)
  assert.deepEqual(errors, [])
  assert.deepEqual(
    levels.map((s) => s.preset),
    ['Low', 'High', 'Ultra', 'Medium', 'High', 'Low']
  )
  for (const s of levels) {
    assert.equal(s.error, 0)
    assert.ok(s.lit > 0.08 && s.calls > 1)
    if (['Low', 'Medium'].includes(s.preset)) assert.ok(s.direct)
  }
  assert.equal(levels[0].width, levels.at(-1).width)
  assert.ok(levels[0].width < levels[1].width)
} finally {
  await browser.close()
  await server.close()
}
