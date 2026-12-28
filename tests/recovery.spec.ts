import { expect, test } from '@playwright/test'

test('a dropped startup script retries once, then offers manual recovery without losing progress', async ({
  page,
}) => {
  let attempts = 0
  await page.route(/\/assets\/index-[^/]+\.js$/, (route) => {
    attempts++
    return attempts <= 2 ? route.abort('connectionreset') : route.continue()
  })
  await page.goto('/')
  const retry = page.locator('#try-again')
  await expect(retry).toBeVisible()
  await page.evaluate(() => localStorage.setItem('atx-save-1', 'saved-slot'))
  await expect.poll(() => attempts).toBe(2)
  await expect(page.locator('#load-note')).toContainText('Check your connection')
  // The automatic delay is 1.5 seconds. A persistent outage must not loop.
  await page.waitForTimeout(2000)
  expect(attempts).toBe(2)
  await retry.click()
  await expect(page.locator('#load')).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('atx-save-1'))).toBe('saved-slot')
  expect(attempts).toBe(3)
})

test('a lighting request lost during startup recovers into playable touch controls', async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({
    baseURL,
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  })
  try {
    let navigations = 0
    page.on('framenavigated', (frame) => {
      if (frame === page.mainFrame()) navigations++
    })
    let requests = 0
    await page.route('**/surfaces/lighting1.png', (route) => {
      requests++
      return requests === 1 ? route.abort('connectionreset') : route.continue()
    })
    await page.goto('/')
    await expect.poll(() => requests, { timeout: 90000 }).toBe(2)
    await page.locator('#play').tap()
    await expect(page.locator('#stick')).toBeVisible({ timeout: 90000 })
    // A new run begins at dusk.
    await expect(page.locator('#top')).toContainText(/17:[45]/)
    expect(await page.evaluate(() => sessionStorage.getItem('atx-retry:' + location.pathname))).toBeNull()
    expect(navigations).toBe(1)
    await expect(page.locator('#reconnect')).toBeHidden()
  } finally {
    await page.close()
  }
})
