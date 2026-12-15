import { expect, test } from '@playwright/test'

declare const atx: { projection(): { aspect: number } }

test.use({
  viewport: { width: 393, height: 852 },
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 3,
  serviceWorkers: 'block',
})

test('installed art, touch controls and projection share the full screen despite stale window metrics', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'standalone', { value: true })
    Object.defineProperty(window, 'innerHeight', { value: 793 })
  })
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 59, bottom: 34 } })
  await page.goto('/?debug=1')
  await page.waitForFunction(() => typeof atx !== 'undefined')
  // Model a short fixed containing block. The installed root needs to
  // establish its own height even if fixed positioning is unreliable.
  await page.addStyleTag({ content: ':where(body){transform:translateZ(0);height:793px}' })
  const full = { x: 0, y: 0, width: 393, height: 852 }
  expect(await page.locator('#home').boundingBox()).toEqual(full)
  const check = async (w: number, h: number) => {
    await expect.poll(() => page.evaluate(() => atx.projection().aspect)).toBeCloseTo(w / h, 6)
    const buffer = await page.locator('#world').evaluate((e: HTMLCanvasElement) => [e.width, e.height])
    expect(Math.abs(buffer[0] - (buffer[1] * w) / h)).toBeLessThan(3)
    expect(Math.min(...buffer)).toBeGreaterThan(415)
  }
  await check(393, 852)
  await page.locator('#play').tap()
  await expect(page.locator('#stick')).toBeVisible()
  for (const id of ['world', 'hud', 'blood'])
    expect(await page.locator('#' + id).boundingBox()).toEqual(full)
  const cross = (await page.locator('#cross').boundingBox())!
  expect(cross.y + cross.height / 2).toBeCloseTo(426)
  expect(await page.locator('#touch').boundingBox()).toEqual({ ...full, y: 59, height: 759 })
  // An OS layout adjustment can change the canvas without a window event.
  const split = await page.addStyleTag({ content: 'body {height:780px !important}' })
  await check(393, 780)
  await split.evaluate((e) => {
    e.parentNode!.removeChild(e)
  })
  await check(393, 852)
  await cdp.send('Emulation.setSafeAreaInsetsOverride', {
    insets: { top: 0, bottom: 21, left: 59, right: 59 },
  })
  await page.setViewportSize({ width: 852, height: 393 })
  await check(852, 393)
  expect(await page.locator('#touch').boundingBox()).toEqual({ x: 59, y: 0, width: 734, height: 372 })
  expect(errors).toEqual([])
})
