import { expect, test, type Browser, type BrowserContextOptions, type Page } from '@playwright/test'

type Pos = { x: number; y: number; z: number }
declare const atx: {
  local: string
  sim: { puppet: boolean; state: { tick: number; hours: number; zombies: unknown[]; infiltration: boolean; players: { [id: string]: Pos & { hp: number; yaw: number; kills: number } } } }
}
const shots = process.env.ATX_SHOTS
const shoot = (page: Page, name: string) => (shots ? page.screenshot({ path: `${shots}/${name}.png` }) : undefined)

async function visit(browser: Browser, hash = '', options: BrowserContextOptions = {}) {
  const context = await browser.newContext({ viewport: { width: 640, height: 480 }, ...options })
  const page = await context.newPage()
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.goto('/?debug&quality=Low' + hash)
  return { page, context, errors }
}
const place = (page: Page, id: string) => page.evaluate((id) => {
  const p = atx.sim.state.players[id]
  return p && { x: p.x, z: p.z }
}, id)
const apart = async (a: Page, b: Page, id: string) => {
  const [p, q] = [await place(a, id), await place(b, id)]
  return p && q ? Math.hypot(p.x - q.x, p.z - q.z) : Infinity
}
// A quiet city: this is about the friends in it.
const calm = (page: Page) => page.evaluate(() => {
  const s = atx.sim.state
  s.infiltration = false
  s.zombies = []
  for (const p of Object.values(s.players)) p.hp = 100
})
const hide = (page: Page, hidden: boolean) => page.evaluate((hidden) => {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden })
  document.dispatchEvent(new Event('visibilitychange'))
}, hidden)

test('invite by link, walk together, step away and come back, take a friend out', async ({ browser }) => {
  const host = await visit(browser)
  await host.page.locator('#friends').click()
  await expect(host.page.locator('#panel h2')).toHaveText('Play with friends')
  await shoot(host.page, 'friends')
  await host.page.locator('[data-friends=invite]').click()
  await expect(host.page.locator('.friends-qr')).toBeVisible()
  const code = (await host.page.locator('.friends-invite strong').textContent())!.replace('-', '')
  await shoot(host.page, 'invite')
  // The friend opens the link before the run has begun, and waits.
  const guest = await visit(browser, '#join=' + code)
  await expect(guest.page.locator('#panel h2')).toHaveText('You’re invited')
  await shoot(guest.page, 'invited')
  await guest.page.locator('[data-friends=join]').click()
  await expect(guest.page.locator('#panel')).toContainText('Waiting for')
  await expect(host.page.locator('#panel')).toContainText('2 of 4 players')
  await shoot(guest.page, 'waiting')
  expect(guest.page.url()).not.toContain('join')
  await host.page.locator('#play').click()
  await expect(host.page.locator('#hud')).toBeVisible({ timeout: 120_000 })
  await calm(host.page)
  await expect(guest.page.locator('#hud')).toBeVisible({ timeout: 120_000 })
  await guest.page.waitForFunction(() => Object.keys(atx.sim.state.players).length === 2)
  expect(await guest.page.evaluate(() => [atx.local, atx.sim.puppet])).toEqual(['p2', true])
  await calm(host.page)

  // The guest walks; the host's city has them walk too.
  const from = (await place(host.page, 'p2'))!
  await guest.page.keyboard.down('w')
  await host.page.waitForFunction((a) => {
    const p = atx.sim.state.players.p2
    return Math.hypot(p.x - a.x, p.z - a.z) > 2
  }, from)
  await guest.page.keyboard.up('w')
  await expect.poll(() => apart(host.page, guest.page, 'p2')).toBeLessThan(0.6)
  await expect.poll(() => apart(host.page, guest.page, 'p1')).toBeLessThan(0.6)
  await shoot(guest.page, 'together')

  // The host answers a message: the guest carries the run on.
  await host.page.evaluate(() => (atx.sim.state.players.p1.kills = 5))
  await hide(host.page, true)
  await guest.page.waitForFunction(() => !atx.sim.puppet, undefined, { timeout: 30_000 })
  await expect(guest.page.locator('#toast')).toHaveText('You’re running the game now')
  await calm(guest.page)
  const tick = await guest.page.evaluate(() => atx.sim.state.tick)
  await guest.page.waitForFunction((t) => atx.sim.state.tick > t + 20, tick)
  await hide(host.page, false)
  await host.page.waitForFunction(() => atx.sim.puppet)
  await guest.page.waitForFunction(() => atx.sim.state.players.p1?.kills === 5)
  await calm(guest.page)

  // The host still keeps the door.
  await expect(host.page.locator('#panel h2')).toHaveText('Paused')
  await expect(host.page.locator('#panel #save')).toBeHidden()
  await shoot(host.page, 'paused')
  await host.page.locator('#panel #friends').click()
  await shoot(host.page, 'room')
  await host.page.locator('[data-friends=remove]').click()
  await expect(guest.page.locator('#toast')).toHaveText('The host took you out of the room.')
  await expect(host.page.locator('#panel')).toContainText('1 of 4 players')
  expect(await host.page.locator('.friends-invite strong').textContent()).not.toBe(code)
  // Both go on, each alone.
  await host.page.waitForFunction(() => !atx.sim.puppet)
  expect(await guest.page.evaluate(() => atx.sim.puppet)).toBe(false)
  expect([...host.errors, ...guest.errors]).toEqual([])
  await Promise.all([host.context.close(), guest.context.close()])
})

test('open a run under way to a friend on a phone, who types the code', async ({ browser }) => {
  const host = await visit(browser)
  await host.page.locator('#play').click()
  await expect(host.page.locator('#hud')).toBeVisible({ timeout: 120_000 })
  await calm(host.page)
  const before = (await place(host.page, 'p1'))!
  await host.page.evaluate(() => (atx.sim.state.players.p1.kills = 3))
  await host.page.keyboard.press('Escape')
  await host.page.locator('#panel #friends').click()
  await host.page.locator('[data-friends=invite]').click()
  const code = (await host.page.locator('.friends-invite strong').textContent())!
  const phone = await visit(browser, '', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  await shoot(phone.page, 'phone-home')
  await phone.page.locator('#friends').tap()
  await phone.page.locator('#friends-code').fill('ABCD-EFGH')
  await phone.page.locator('[data-friends=join]').tap()
  await expect(phone.page.locator('.friends-note')).toContainText('No room has that code')
  await shoot(phone.page, 'phone-code')
  await phone.page.locator('#friends-code').fill(code.toLowerCase())
  await phone.page.locator('[data-friends=join]').tap()
  await expect(phone.page.locator('#hud')).toBeVisible({ timeout: 120_000 })
  await phone.page.waitForFunction(() => atx.sim.state.players.p1?.kills === 3)
  const after = (await place(host.page, 'p1'))!
  expect(Math.hypot(after.x - before.x, after.z - before.z)).toBeLessThan(1)
  await calm(host.page)
  await shoot(phone.page, 'phone-together')
  // The phone's browser loads the page again: back to the room it was in.
  await phone.page.reload()
  await expect(phone.page.locator('#panel')).toContainText('2 of 4 players')
  await shoot(phone.page, 'phone-room')
  await phone.page.locator('#play').tap()
  await expect(phone.page.locator('#hud')).toBeVisible({ timeout: 120_000 })
  expect([...host.errors, ...phone.errors]).toEqual([])
  await Promise.all([host.context.close(), phone.context.close()])
})
