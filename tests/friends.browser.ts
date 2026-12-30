import { expect, test, type Browser, type BrowserContext, type BrowserContextOptions, type Page } from '@playwright/test'
import { sayName } from '../src/friends/protocol'
import { unseen } from './unseen'

type Pos = { x: number; y: number; z: number }
declare const atx: {
  sound: { context: AudioContext; booth: AudioNode }
  local: string
  bind(id: string): void
  sim: { puppet: boolean; spawn(at: Pos, inside: string, kind: string): { id: string; hp: number; alert: number; tx: number; tz: number }; free(x: number, z: number): Pos; state: { tick: number; hours: number; zombies: (Pos & { id: string; kind: string; hp: number })[]; infiltration: boolean; pace?: object; remaining: number; waves: number; streak: number; won: boolean; players: { [id: string]: Pos & { role: string; hp: number; down?: number; help?: number; helping?: string; yaw: number; kills: number; vehicle: string; seat?: string; berth?: number; inside: string; roof: string; slot: number; gear: { name: string; ammo: number; reserve: number }[] } }; vehicles: (Pos & { id: string; name: string; yaw: number; hp: number; speed: number; driver: string })[] } }
}
const shots = process.env.ATX_SHOTS
const shoot = (page: Page, name: string) => (shots ? page.screenshot({ path: `${shots}/${name}.png` }) : undefined)

async function visit(browser: Browser, hash = '', options: BrowserContextOptions = {}, before?: (context: BrowserContext) => Promise<unknown>) {
  const context = await browser.newContext({ viewport: { width: 640, height: 480 }, ...options })
  if (!shots) await unseen(context)
  await before?.(context)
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
/** This page's own player looks at another. The controls hold the way they look, and take it from here. */
const face = (page: Page, id: string) => page.evaluate((id) => {
  const { players } = atx.sim.state,
    p = players[atx.local],
    q = players[id]
  p.yaw = Math.atan2(q.x - p.x, p.z - q.z)
  atx.bind(atx.local)
}, id)
// A quiet city: this is about the friends in it.
const calm = (page: Page) => page.evaluate(() => {
  const s = atx.sim.state
  s.infiltration = false
  s.zombies = []
  for (const p of Object.values(s.players)) p.hp = 100
})
// The city is there and drawn once. With four pages on a slow machine without
// a graphics card that has taken a phone over three minutes, and longer beside
// a host who is already playing. Who comes late is for the runs under way.
const loaded = (page: Page) => page.waitForFunction(() => 'atx' in window, undefined, { timeout: 270_000 })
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
  // With how many are in it beside the longest row, the menu keeps within a phone.
  const size = host.page.viewportSize()!
  await host.page.keyboard.press('Escape')
  await expect(host.page.locator('#menu #friends')).toContainText('2 of 4')
  for (const [width, height] of [[320, 568], [412, 915]]) {
    await host.page.setViewportSize({ width, height })
    expect(await host.page.locator('#menu button').evaluateAll((rows) => Math.max(...rows.map((e) => e.getBoundingClientRect().right)))).toBeLessThan(width)
  }
  await host.page.setViewportSize(size)
  await host.page.locator('#menu #friends').click()
  // The hour of the first picture the guest is drawn in the run.
  await guest.page.evaluate(() => {
    const seen = window as unknown as { first?: number },
      watch = new MutationObserver(() => {
        if (document.getElementById('hud')!.hidden) return
        watch.disconnect()
        const { game } = atx as unknown as { game: { draw: (...a: unknown[]) => void } },
          draw = game.draw.bind(game)
        game.draw = (...a) => {
          seen.first ??= atx.sim.state.hours
          draw(...a)
        }
      })
    watch.observe(document.getElementById('hud')!, { attributes: true })
  })
  // Night at the host's as soon as there is a run, before the guest can have heard of it.
  await host.page.evaluate(() => {
    const turn = setInterval(() => {
      if (!('atx' in window)) return
      if (atx.sim.state.hours < 21) atx.sim.state.hours = 21.5
      if (!document.getElementById('hud')!.hidden) clearInterval(turn)
    }, 5)
  })
  await host.page.locator('#play').click()
  await expect(host.page.locator('#hud')).toBeVisible({ timeout: 120_000 })
  await calm(host.page)
  await expect(guest.page.locator('#hud')).toBeVisible({ timeout: 120_000 })
  await guest.page.waitForFunction(() => 'first' in window)
  // The host's night, not the hour a new city starts at.
  expect(await guest.page.evaluate(() => (window as unknown as { first: number }).first)).toBeGreaterThan(21)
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

  // The clock is the host's to set: a guest is told so, and the run goes on.
  await guest.page.keyboard.press('Escape')
  await expect(guest.page.locator('#panel h2')).toHaveText('The run goes on')
  await guest.page.locator('#settings').click()
  await expect(guest.page.locator('#hour')).toBeDisabled()
  await expect(guest.page.locator('#hour-note')).toHaveText('The host sets the clock for this run.')
  await guest.page.locator('#back').click()
  await guest.page.locator('#resume').click()
  await expect(guest.page.locator('#hud')).toBeVisible()

  // The host answers a message: the guest carries the run on.
  await host.page.evaluate(() => (atx.sim.state.players.p1.kills = 5))
  await hide(host.page, true)
  await guest.page.waitForFunction(() => !atx.sim.puppet, undefined, { timeout: 30_000 })
  await expect(guest.page.locator('#toast')).toContainText('You’re running the game now')
  await calm(guest.page)
  const tick = await guest.page.evaluate(() => atx.sim.state.tick)
  await guest.page.waitForFunction((t) => atx.sim.state.tick > t + 20, tick)
  await hide(host.page, false)
  await host.page.waitForFunction(() => atx.sim.puppet)
  await guest.page.waitForFunction(() => atx.sim.state.players.p1?.kills === 5)
  await calm(guest.page)

  // The host still keeps the door.
  // Their menu says that the run goes on, and how they are while it does.
  await expect(host.page.locator('#panel h2')).toHaveText('The run goes on')
  await expect(host.page.locator('#behind')).toContainText('Your health is 100.')
  await guest.page.evaluate(() => (atx.sim.state.players.p1.hp = 61))
  // It comes back from there by itself, so any number short of a hundred is theirs.
  await expect(host.page.locator('#behind')).toContainText(/Your health is \d\d\./)
  // They can put a copy of it away themselves.
  await expect(host.page.locator('#panel #save')).toBeVisible()
  await expect(host.page.locator('#panel')).toContainText('is running the game')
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

test('go on another day: a run with friends is kept apart from one alone, and carries on from the room', async ({ browser }) => {
  const kept = (page: Page) => page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([k, v]) => /^atx-(solo|crew)/.test(k) && v)) as Record<string, string>)
  const host = await visit(browser)
  await host.page.locator('#play').click()
  await expect(host.page.locator('#hud')).toBeVisible({ timeout: 120_000 })
  await calm(host.page)
  await host.page.keyboard.press('Escape')
  await host.page.locator('#panel #save').click()
  await expect.poll(async () => Object.keys(await kept(host.page))).toEqual(['atx-solo-1'])
  const alone = (await kept(host.page))['atx-solo-1']

  // The same run, opened to a friend and saved with them in it.
  await host.page.locator('#panel #friends').click()
  await host.page.locator('[data-friends=invite]').click()
  const code = (await host.page.locator('.friends-invite strong').textContent())!.replace('-', '')
  const guest = await visit(browser, '#join=' + code)
  await guest.page.locator('[data-friends=join]').click()
  await expect(guest.page.locator('#hud')).toBeVisible({ timeout: 120_000 })
  await host.page.waitForFunction(() => Object.keys(atx.sim.state.players).length === 2)
  await calm(host.page)
  await host.page.evaluate(() => {
    atx.sim.state.players.p1.kills = 7
    atx.sim.state.players.p2.kills = 5
  })
  await host.page.locator('#panel #back').click()
  await host.page.locator('#panel #save').click()
  await expect.poll(async () => Object.keys(await kept(host.page)).sort()).toEqual(['atx-crew-1', 'atx-solo-1'])
  expect((await kept(host.page))['atx-solo-1'], 'the run alone is as it was').toBe(alone)
  // The friend is given a copy, once the whole of it has come.
  await expect.poll(async () => Object.keys(await kept(guest.page)), { timeout: 60_000 }).toEqual(['atx-crew-1'])
  await host.page.locator('#quit').click()
  // With every row there can be, the menu still fits a phone held either way.
  for (const [width, height] of [[844, 390], [667, 375], [375, 667], [640, 480]]) {
    await host.page.setViewportSize({ width, height })
    await shoot(host.page, `menu-${width}`)
    const cut = await host.page.evaluate(() =>
      [...document.querySelectorAll('#home nav button')].filter((b) => {
        const r = b.getBoundingClientRect()
        return r.height < 38 || r.top < 0 || r.left < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1
      }).map((b) => b.id))
    expect(cut, `${width} by ${height}`).toEqual([])
  }
  await host.page.locator('#friends').click()
  await host.page.locator('[data-friends=leave]').click()
  // The friend closes their tab, and with it goes the room it was in.
  await guest.page.evaluate(() => sessionStorage.clear())
  await guest.page.goto('about:blank')

  // Another evening: a new room, and the run from its list.
  await host.page.reload()
  await host.page.locator('#friends').click()
  await host.page.locator('[data-friends=invite]').click()
  const next = (await host.page.locator('.friends-invite strong').textContent())!.replace('-', '')
  await guest.page.goto('/?debug&quality=Low#join=' + next)
  await guest.page.locator('[data-friends=join]').click()
  await expect(host.page.locator('#panel')).toContainText('2 of 4 players')
  const again = host.page.locator('#panel [data-save="atx-crew-1"]')
  const name = await guest.page.evaluate(() => JSON.parse(localStorage.getItem('atx-name')!))
  await expect(again).toContainText('With ' + sayName(name))
  await shoot(host.page, 'carry-on')
  await again.click()
  await expect(host.page.locator('#hud')).toBeVisible({ timeout: 120_000 })
  await expect(guest.page.locator('#hud')).toBeVisible({ timeout: 120_000 })
  await host.page.waitForFunction(() => atx.sim.state.players.p1?.kills === 7 && atx.sim.state.players.p2?.kills === 5)
  // Saved again, it goes over itself and nothing else.
  await calm(host.page)
  const before = await kept(host.page)
  await host.page.keyboard.press('Escape')
  await host.page.locator('#panel #save').click()
  await expect.poll(async () => (await kept(host.page))['atx-crew-1'] !== before['atx-crew-1']).toBe(true)
  expect(Object.keys(await kept(host.page)).sort()).toEqual(['atx-crew-1', 'atx-solo-1'])
  expect((await kept(host.page))['atx-solo-1']).toBe(alone)
  expect([...host.errors, ...guest.errors]).toEqual([])

  // And without the host: the friend brings it back, and the host joins them.
  for (const { page } of [host, guest]) {
    await page.evaluate(() => sessionStorage.clear())
    await page.goto('about:blank')
  }
  await guest.page.goto('/?debug&quality=Low')
  await guest.page.locator('#friends').click()
  await guest.page.locator('[data-friends=invite]').click()
  const third = (await guest.page.locator('.friends-invite strong').textContent())!.replace('-', '')
  await host.page.goto('/?debug&quality=Low#join=' + third)
  await host.page.locator('[data-friends=join]').click()
  await expect(guest.page.locator('#panel')).toContainText('2 of 4 players')
  await guest.page.locator('#panel [data-save="atx-crew-1"]').click()
  await expect(guest.page.locator('#hud')).toBeVisible({ timeout: 120_000 })
  await expect(host.page.locator('#hud')).toBeVisible({ timeout: 120_000 })
  await guest.page.waitForFunction(() => atx.sim.state.players.p1?.kills === 5 && atx.sim.state.players.p2?.kills === 7)
  expect([...host.errors, ...guest.errors]).toEqual([])
  await Promise.all([host.context.close(), guest.context.close()])
})

/** A steady tone in place of a microphone, and what became of it. */
const microphone = (context: BrowserContext, hz: number) => context.addInitScript((hz) => {
  const tracks: MediaStreamTrack[] = []
  Object.assign(window, { microphones: tracks })
  // Voices are heard with the game's own sound off.
  localStorage.setItem('atx-prefs', localStorage.getItem('atx-prefs') ?? JSON.stringify({ quality: 0, horde: 'heavy', volume: false }))
  navigator.mediaDevices.getUserMedia = async () => {
    const c = new AudioContext(), tone = c.createOscillator(), level = c.createGain(), out = c.createMediaStreamDestination()
    tone.frequency.value = hz
    level.gain.value = 0.3
    tone.connect(level).connect(out)
    tone.start()
    tracks.push(...out.stream.getAudioTracks())
    return out.stream
  }
}, hz)
/** The loudest tone among what this page plays, over a moment, and how loud it is. */
const hears = (page: Page) => page.evaluate(async () => {
  const c = atx.sound.context, scope = c.createAnalyser()
  scope.fftSize = 4096
  scope.smoothingTimeConstant = 0
  atx.sound.booth.connect(scope)
  await new Promise((r) => setTimeout(r, 250))
  const bins = new Float32Array(scope.frequencyBinCount)
  scope.getFloatFrequencyData(bins)
  atx.sound.booth.disconnect(scope)
  const top = bins.indexOf(Math.max(...bins))
  return { hz: (top * c.sampleRate) / scope.fftSize, db: bins[top] }
})

test('voice chat: off until turned on, heard while the button is held, and muted for one alone', async ({ browser }) => {
  const host = await visit(browser, '', {}, (c) => microphone(c, 700))
  await host.page.locator('#friends').click()
  await host.page.locator('[data-friends=invite]').click()
  const code = (await host.page.locator('.friends-invite strong').textContent())!.replace('-', '')
  const phone = await visit(browser, '#join=' + code, { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }, (c) => microphone(c, 1100))
  await phone.page.locator('[data-friends=join]').tap()
  await Promise.all([loaded(host.page), loaded(phone.page)])
  const [mine, theirs] = await Promise.all([host, phone].map(({ page }) => page.evaluate(() => JSON.parse(localStorage.getItem('atx-name')!) as [number, number]))).then((all) => all.map(sayName))
  const said = (page: Page) => page.locator('#speaking')
  // Nobody is asked for a microphone who hasn't turned it on.
  expect(await host.page.evaluate(() => (window as unknown as { microphones: unknown[] }).microphones.length)).toBe(0)
  await expect(host.page.locator('[data-talk]')).toHaveCount(0)
  await host.page.locator('[data-friends=voice]').click()
  await expect(phone.page.locator('#toast')).toHaveText(mine + ' turned on voice chat')
  await phone.page.locator('[data-friends=voice]').tap()
  await expect(host.page.locator('#panel')).toContainText('voice on')
  await shoot(host.page, 'voice-room')
  await shoot(phone.page, 'voice-room-phone')

  // While they wait in the room, with the button in the panel.
  expect((await hears(phone.page)).db).toBeLessThan(-80)
  await host.page.locator('#panel [data-talk]').hover()
  await host.page.mouse.down()
  await expect(said(phone.page)).toHaveText(mine)
  await expect(said(host.page)).toHaveText('You')
  await expect.poll(async () => Math.abs((await hears(phone.page)).hz - 700)).toBeLessThan(15)
  expect((await hears(phone.page)).db).toBeGreaterThan(-40)
  await shoot(phone.page, 'voice-heard')
  await host.page.mouse.up()
  await expect(said(phone.page)).toHaveText('')
  expect((await hears(phone.page)).db).toBeLessThan(-60)

  // A call stops a phone's sound. The next word brings it back.
  const sound = (page: Page) => page.evaluate(() => (atx.sound as unknown as { context: AudioContext }).context.state)
  await host.page.evaluate(() => (atx.sound as unknown as { context: AudioContext }).context.suspend())
  expect(await sound(host.page)).toBe('suspended')
  await host.page.locator('#panel [data-talk]').hover()
  await host.page.mouse.down()
  await expect(said(phone.page)).toHaveText(mine)
  expect(await sound(host.page)).toBe('running')
  await host.page.mouse.up()
  await expect(said(phone.page)).toHaveText('')

  // In the run: the key, a name over a head, and a thumb's button clear of the rest.
  await host.page.locator('#play').click()
  await expect(host.page.locator('#hud')).toBeVisible({ timeout: 120_000 })
  await calm(host.page)
  await expect(phone.page.locator('#hud')).toBeVisible({ timeout: 120_000 })
  await host.page.waitForFunction(() => Object.keys(atx.sim.state.players).length === 2)
  await host.page.keyboard.down('b')
  await expect(phone.page.locator('.mate.talking')).toHaveCount(1)
  await expect.poll(async () => Math.abs((await hears(phone.page)).hz - 700)).toBeLessThan(15)
  await shoot(host.page, 'voice-play')
  const talk = phone.page.locator('#touch .talk')
  for (const [width, height] of [[844, 390], [667, 375], [390, 844], [360, 640]]) {
    await phone.page.setViewportSize({ width, height })
    await expect(talk).toBeVisible()
    await shoot(phone.page, `voice-touch-${width}`)
    // The button, and the name of the friend who is heard: on foot, at the
    // wheel of something with a horn and a kit, and under a balloon.
    const clash = await phone.page.evaluate(() => {
      const at = (e: Element) => e.getBoundingClientRect(),
        touch = document.querySelector<HTMLElement>('#touch')!,
        prompt = document.querySelector<HTMLElement>('#prompt')!,
        was = { ...touch.dataset },
        said = prompt.innerHTML,
        hidden = prompt.hidden,
        // Their name, as it is with them out of view to the left.
        mate = document.querySelector<HTMLElement>('.mate')!
      mate.className = 'mate west'
      Object.assign(mate.style, { left: '0', top: innerHeight * 0.4 + 'px' })
      prompt.innerHTML = 'Use: get into the police cruiser'
      prompt.hidden = false
      const found = [{}, { driving: 'true', horn: 'true', kit: 'foam' }, { driving: 'bag' }].flatMap((way) => {
        Object.assign(touch.dataset, { driving: 'false', horn: 'false', kit: '' }, way)
        const rest = [...document.querySelectorAll('#touch > *, #top, #health, #ammo, #heading, #bearing, #prompt, .mate')]
        return ['#touch .talk', '#speaking span'].flatMap((which) => {
          const own = document.querySelector(which)!,
            t = at(own)
          return [
            ...(t.width < 44 || t.left < 0 || t.top < 0 || t.right > innerWidth || t.bottom > innerHeight ? ['the edge'] : []),
            ...rest
              .filter((e) => e !== own && at(e).width && at(e).left < t.right && at(e).right > t.left && at(e).top < t.bottom && at(e).bottom > t.top)
              .map((e) => which + ' and ' + (e.id || e.className)),
          ].map((what) => what + ('driving' in way ? ', driving ' + way.driving : ''))
        })
      })
      for (const k of ['driving', 'horn', 'kit']) if (was[k] === undefined) delete touch.dataset[k]
      Object.assign(touch.dataset, was)
      prompt.innerHTML = said
      prompt.hidden = hidden
      return found
    })
    expect(clash, `${width} by ${height}`).toEqual([])
  }
  await host.page.keyboard.up('b')
  await expect(phone.page.locator('.mate.talking')).toHaveCount(0)
  // Muted, they are not heard here, and are not told so.
  await host.page.keyboard.press('Escape')
  await host.page.locator('#panel #friends').click()
  await host.page.locator('[data-friends=mute]').click()
  await expect(host.page.locator('[data-friends=mute]')).toHaveText('Unmute')
  const touch = async (type: string) => talk.dispatchEvent(type, { pointerId: 5, pointerType: 'touch', isPrimary: true, bubbles: true })
  await touch('pointerdown')
  await expect(said(phone.page)).toHaveText('You')
  await expect(talk).toHaveClass(/on/)
  await host.page.waitForTimeout(500)
  await expect(said(host.page)).toHaveText('')
  await host.page.locator('[data-friends=mute]').click()
  await expect(said(host.page)).toHaveText(theirs)
  await expect.poll(async () => Math.abs((await hears(host.page)).hz - 1100)).toBeLessThan(15)
  await shoot(host.page, 'voice-friend')
  // Out of the room, the microphone is given back.
  await touch('pointerup')
  await phone.page.locator('#touch .pause').tap()
  await phone.page.locator('#panel #friends').tap()
  await phone.page.locator('[data-friends=leave]').tap()
  await expect(phone.page.locator('#touch .talk')).toHaveCount(0)
  expect(await phone.page.evaluate(() => (window as unknown as { microphones: MediaStreamTrack[] }).microphones.map((t) => t.readyState))).toEqual(['ended'])
  expect([...host.errors, ...phone.errors]).toEqual([])
  await Promise.all([host.context.close(), phone.context.close()])
})

test('ride along: a friend takes the front seat, shoots from it, and takes the wheel', async ({ browser }) => {
  const host = await visit(browser)
  await host.page.locator('#friends').click()
  await host.page.locator('[data-friends=invite]').click()
  const code = (await host.page.locator('.friends-invite strong').textContent())!.replace('-', '')
  const guest = await visit(browser, '#join=' + code)
  await guest.page.locator('[data-friends=join]').click()
  await expect(host.page.locator('#panel')).toContainText('2 of 4 players')
  await host.page.locator('#play').click()
  await expect(host.page.locator('#hud')).toBeVisible({ timeout: 120_000 })
  await calm(host.page)
  await expect(guest.page.locator('#hud')).toBeVisible({ timeout: 120_000 })
  await guest.page.waitForFunction(() => Object.keys(atx.sim.state.players).length === 2)
  await calm(host.page)

  // One at each front door of a parked car.
  const car = await host.page.evaluate(() => {
    const s = atx.sim.state
    const v = s.vehicles.find((o) => o.name === 'Sedan' && !o.driver)!
    for (const [id, d] of [['p1', -2], ['p2', 2]] as const)
      Object.assign(s.players[id], { x: v.x + Math.cos(v.yaw) * d, y: v.y, z: v.z + Math.sin(v.yaw) * d, inside: '', roof: '' })
    Object.assign(s.players.p2, { gear: [{ name: 'Rifle', ammo: 30, reserve: 90 }], slot: 0 })
    return v.id
  })
  await host.page.keyboard.press('e', { delay: 150 })
  await host.page.waitForFunction((id) => atx.sim.state.players.p1.vehicle === id, car)
  await expect.poll(() => apart(host.page, guest.page, 'p2')).toBeLessThan(0.6)
  await expect(guest.page.locator('#prompt')).toContainText('Ride in the Sedan')
  await guest.page.keyboard.press('e', { delay: 150 })
  for (const { page } of [host, guest])
    await page.waitForFunction((id) => atx.sim.state.players.p2.seat === id && atx.sim.state.players.p2.berth === 0, car)

  // Under way, the passenger goes with the car on both screens, and their shots count.
  const from = (await place(host.page, 'p2'))!
  await host.page.keyboard.down('w')
  await host.page.waitForFunction((a) => {
    const p = atx.sim.state.players.p2
    return Math.hypot(p.x - a.x, p.z - a.z) > 3
  }, from)
  await guest.page.keyboard.press('f', { delay: 400 })
  await host.page.waitForFunction(() => atx.sim.state.players.p2.gear[0].ammo < 30)
  await host.page.keyboard.up('w')
  for (const { page } of [host, guest])
    expect(await page.evaluate((id) => {
      const s = atx.sim.state
      const v = s.vehicles.find((o) => o.id === id)!
      return Math.hypot(v.x - s.players.p2.x, v.z - s.players.p2.z)
    }, car)).toBeLessThan(1.5)
  await shoot(guest.page, 'riding')

  // The driver gets out; the passenger presses forward and drives.
  await host.page.keyboard.down('Space')
  await host.page.waitForFunction((id) => Math.abs(atx.sim.state.vehicles.find((o) => o.id === id)!.speed) < 2, car)
  await host.page.keyboard.up('Space')
  await host.page.keyboard.press('e', { delay: 150 })
  await host.page.waitForFunction(() => !atx.sim.state.players.p1.vehicle)
  await guest.page.keyboard.down('w')
  for (const { page } of [host, guest])
    await page.waitForFunction((id) => atx.sim.state.vehicles.find((o) => o.id === id)!.driver === 'p2', car)
  await guest.page.keyboard.up('w')

  // The friend holds the horn, and the infected in the host's city come for the car.
  const lone = await host.page.evaluate((id) => {
    const { sim } = atx,
      v = sim.state.vehicles.find((o) => o.id === id)!
    return sim.spawn({ ...sim.free(v.x + 90, v.z), y: v.y }, '', 'shambler').id
  }, car)
  const called = () => host.page.evaluate(([id, lone]) => {
    const s = atx.sim.state,
      v = s.vehicles.find((o) => o.id === id)!,
      m = s.zombies.find((o) => o.id === lone) as unknown as { alert: number; tx: number; tz: number }
    return m.alert > 0 && Math.hypot(m.tx - v.x, m.tz - v.z) < 6
  }, [car, lone])
  expect(await called()).toBe(false)
  await guest.page.keyboard.down('h')
  await expect.poll(called).toBe(true)
  await guest.page.keyboard.up('h')
  expect([...host.errors, ...guest.errors]).toEqual([])
  await Promise.all([host.context.close(), guest.context.close()])
})

// Two friends, side by side in a quiet city.
async function pair(browser: Browser, more = '') {
  const host = await visit(browser, more)
  await host.page.locator('#friends').click()
  await host.page.locator('[data-friends=invite]').click()
  const code = (await host.page.locator('.friends-invite strong').textContent())!.replace('-', '')
  const guest = await visit(browser, more + '#join=' + code)
  await guest.page.locator('[data-friends=join]').click()
  await expect(host.page.locator('#panel')).toContainText('2 of 4 players')
  await host.page.locator('#play').click()
  await expect(host.page.locator('#hud')).toBeVisible({ timeout: 120_000 })
  await calm(host.page)
  await expect(guest.page.locator('#hud')).toBeVisible({ timeout: 120_000 })
  await guest.page.waitForFunction(() => Object.keys(atx.sim.state.players).length === 2)
  await calm(host.page)
  return { host, guest }
}

test('a friend brings down what comes for them, and both see the victory', async ({ browser }) => {
  const { host, guest } = await pair(browser)
  // Without a graphics card a second may be one frame: nobody should die of that.
  await host.page.evaluate(() => {
    const heal = () => {
      for (const p of Object.values(atx.sim.state.players)) p.hp = 100
      requestAnimationFrame(heal)
    }
    heal()
  })
  for (const kind of ['runner', 'heavy']) {
    const id = await host.page.evaluate((kind) => {
      const s = atx.sim.state,
        p = s.players.p2
      Object.assign(p, { gear: [{ name: 'Rifle', ammo: 30, reserve: 300 }], slot: 0, hp: 100 })
      const m = atx.sim.spawn(atx.sim.free(p.x + Math.sin(p.yaw) * 14, p.z - Math.cos(p.yaw) * 14), '', kind)
      Object.assign(m, { alert: 60, tx: p.x, tz: p.z })
      return m.id
    }, kind)
    await guest.page.waitForFunction((id) => atx.sim.state.zombies.some((m) => m.id === id), id)
    // The friend turns to it as it comes and holds the trigger. Their own page
    // may take it for dead a moment before the host says otherwise: aim on.
    await guest.page.evaluate((id) => {
      const aim = window as unknown as { foe: string }
      aim.foe = id
      const turn = () => {
        if (aim.foe !== id) return
        requestAnimationFrame(turn)
        const s = atx.sim.state,
          p = s.players[atx.local] as (typeof s.players)[string] & { pitch: number },
          m = s.zombies.find((z) => z.id === id && z.hp > 0)
        if (!m) return
        p.yaw = Math.atan2(m.x - p.x, p.z - m.z)
        p.pitch = Math.atan2(m.y + 1.1 - p.y - 1.62, Math.hypot(m.x - p.x, m.z - p.z))
        // The view goes where they now look, the trigger still held.
        atx.bind(atx.local)
        dispatchEvent(new KeyboardEvent('keydown', { key: 'f', code: 'KeyF', bubbles: true }))
      }
      turn()
    }, id)
    await guest.page.keyboard.down('f')
    await host.page.waitForFunction((id) => !atx.sim.state.zombies.some((m) => m.id === id && m.hp > 0), id)
    await guest.page.evaluate(() => ((window as unknown as { foe: string }).foe = ''))
    await guest.page.keyboard.up('f')
    if (kind === 'runner') await shoot(guest.page, 'brought-down')
  }
  expect(await host.page.evaluate(() => atx.sim.state.players.p2.kills)).toBe(2)

  await host.page.evaluate(() => {
    const s = atx.sim.state
    s.zombies = []
    s.waves = 0
    s.streak = 24 - 1e-4
  })
  for (const { page } of [host, guest]) await expect(page.locator('#panel h2')).toHaveText('Austin is clear', { timeout: 60_000 })
  await shoot(guest.page, 'victory')
  expect([...host.errors, ...guest.errors]).toEqual([])
  await Promise.all([host.context.close(), guest.context.close()])
})

test('names over friends and on the map; down, helped up from a phone, and their things kept', async ({ browser }) => {
  test.setTimeout(540_000)
  const host = await visit(browser)
  await host.page.locator('#friends').click()
  await host.page.locator('[data-friends=invite]').click()
  const code = (await host.page.locator('.friends-invite strong').textContent())!.replace('-', '')
  const phone = await visit(browser, '#join=' + code, { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })
  await phone.page.locator('[data-friends=join]').tap()
  await expect(host.page.locator('#panel')).toContainText('2 of 4 players')
  await loaded(phone.page)
  await host.page.locator('#play').click()
  await expect(host.page.locator('#hud')).toBeVisible({ timeout: 120_000 })
  await calm(host.page)
  await expect(phone.page.locator('#hud')).toBeVisible({ timeout: 120_000 })
  await phone.page.waitForFunction(() => Object.keys(atx.sim.state.players).length === 2)
  const name = async (page: Page) => {
    const [a, b] = await page.evaluate(() => JSON.parse(localStorage.getItem('atx-name')!) as [number, number])
    return sayName([a, b])
  }
  const names = { host: await name(host.page), phone: await name(phone.page) }

  // A few steps apart, each looking at the other.
  await host.page.evaluate(() => {
    const s = atx.sim.state,
      { p1, p2 } = s.players
    s.zombies = []
    Object.assign(p2, atx.sim.free(p1.x + 1.3, p1.z), { inside: '', roof: '', hp: 100 })
  })
  await expect.poll(() => apart(host.page, phone.page, 'p2')).toBeLessThan(0.6)
  await face(host.page, 'p2')
  await face(phone.page, 'p1')
  await expect(host.page.locator('.mate')).toContainText(names.phone)
  await expect(phone.page.locator('.mate')).toContainText(names.host)
  await host.page.keyboard.press('m')
  await expect(host.page.locator('#map-mates')).toContainText(names.phone)
  await host.page.keyboard.press('m')

  // The host falls; the phone holds Help.
  await host.page.evaluate(() => Object.assign(atx.sim.state.players.p1, { hp: 0, kills: 8 }))
  await expect(host.page.locator('#fallen')).toContainText('You’re down')
  await expect(phone.page.locator('.mate.down')).toContainText(names.host)
  await expect(phone.page.locator('#prompt')).toContainText('Hold to help ' + names.host + ' up')
  const help = phone.page.locator('#touch .use')
  await expect(help).toHaveText('Help')
  await shoot(host.page, 'down')
  const finger = await phone.context.newCDPSession(phone.page),
    button = (await help.boundingBox())!
  await finger.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: button.x + button.width / 2, y: button.y + button.height / 2 }] })
  await expect(host.page.locator('#fallen')).toContainText(names.phone + ' is helping you up')
  await expect(phone.page.locator('#fallen')).toContainText('Helping ' + names.host + ' up')
  await shoot(phone.page, 'helping')
  await host.page.waitForFunction(() => atx.sim.state.players.p1.hp > 0, undefined, { timeout: 60_000 })
  await finger.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect(host.page.locator('#fallen')).toBeEmpty()
  expect(await host.page.evaluate(() => atx.sim.state.players.p1.kills)).toBe(8)

  // The phone leaves the room, comes back by the code, and has what it had.
  await host.page.evaluate(() => Object.assign(atx.sim.state.players.p2, { kills: 6, hp: 71 }))
  await phone.page.waitForFunction(() => atx.sim.state.players.p2.kills === 6)
  await phone.page.locator('#touch .pause').tap()
  await expect(phone.page.locator('.friends-keep:not(#behind)')).toContainText(names.host + ' is running the game')
  await shoot(phone.page, 'kept')
  await phone.page.locator('#panel #friends').tap()
  await phone.page.locator('[data-friends=leave]').tap()
  await host.page.waitForFunction(() => !atx.sim.state.players.p2)
  await phone.page.locator('#friends-code').fill(code)
  await phone.page.locator('[data-friends=join]').tap()
  await phone.page.waitForFunction(() => atx.sim.state.players[atx.local]?.kills === 6)
  expect([...host.errors, ...phone.errors]).toEqual([])
  await Promise.all([host.context.close(), phone.context.close()])
})

test('someone who has died sees the victory their friend wins', async ({ browser }) => {
  const { host, guest } = await pair(browser)
  // Past helping up.
  await host.page.evaluate(() => Object.assign(atx.sim.state.players.p2, { hp: 0, down: 0 }))
  await expect(guest.page.locator('#panel h2')).toHaveText('Overrun')
  await host.page.evaluate(() => Object.assign(atx.sim.state, { zombies: [], waves: 0, streak: 24 - 1e-4 }))
  for (const { page } of [host, guest]) await expect(page.locator('#panel h2')).toHaveText('Austin is clear', { timeout: 60_000 })
  await expect(guest.page.locator('#play')).toHaveText('New game')
  await shoot(guest.page, 'victory-dead')
  expect([...host.errors, ...guest.errors]).toEqual([])
  await Promise.all([host.context.close(), guest.context.close()])
})

// In one room, for the relay lets nobody open many in a row.
test('a host who quits leaves the whole city to their friend, and only then does the run keep a checkpoint', async ({ browser }) => {
  const { host, guest } = await pair(browser, '&seed=7')
  const auto = 'atx-auto-1',
    stored = (page: Page) => page.evaluate((k) => decodeURIComponent((localStorage.getItem(k) ?? '').split('|')[1] ?? ''), auto),
    later = (page: Page, minutes: number) =>
      page.evaluate((n) => {
        const s = atx.sim.state
        s.tick += n * 3600
        // A quiet moment, for that is when a run keeps itself.
        if (s.pace) Object.assign(s.pace, { phase: 'quiet', until: s.tick + 1800 })
      }, minutes)
  await later(host.page, 10)
  await host.page.waitForTimeout(5000)
  for (const { page } of [host, guest]) expect(await stored(page)).toBe('')
  // Whoever dies goes back to them.
  await host.page.evaluate(() => Object.assign(atx.sim.state.players.p2, { hp: 0, down: 0 }))
  await expect(guest.page.locator('#panel h2')).toHaveText('Overrun')
  await expect(guest.page.locator('#panel #play')).toHaveText('Back to your friends')
  await expect(guest.page.locator('#panel #checkpoint')).toHaveCount(0)
  await expect(guest.page.locator('#panel #play')).toBeEnabled()
  await guest.page.locator('#panel #play').click()
  await guest.page.waitForFunction(() => atx.sim.state.players.p2?.hp === 100)
  await expect(guest.page.locator('#hud')).toBeVisible()
  // The other goes home, and it is theirs to keep.
  const left = await host.page.evaluate(() => {
    const s = atx.sim.state,
      p = s.players.p1
    // A few far away, where the friend has never been, and a car moved there.
    for (let i = 0; i < 12; i++) atx.sim.spawn(atx.sim.free(p.x + 420 + i * 3, p.z), '', 'shambler')
    const v = s.vehicles.find((o) => Math.hypot(o.x - p.x, o.z - p.z) > 400)!
    v.x += 25
    return { id: v.id, x: v.x, zombies: s.zombies.length }
  })
  await host.page.keyboard.press('Escape')
  if (!(await host.page.locator('#quit').isVisible())) await host.page.keyboard.press('Escape')
  await host.page.locator('#quit').click()
  await guest.page.waitForFunction(() => !atx.sim.puppet, undefined, { timeout: 60_000 })
  // Nobody is left standing in it.
  await guest.page.waitForFunction(() => Object.keys(atx.sim.state.players).join() === 'p2', undefined, { timeout: 60_000 })
  const now = await guest.page.evaluate((id) => ({ x: atx.sim.state.vehicles.find((v) => v.id === id)!.x, zombies: atx.sim.state.zombies.length }), left.id)
  expect(Math.abs(now.x - left.x)).toBeLessThan(0.01)
  expect(now.zombies).toBe(left.zombies)
  await shoot(guest.page, 'left-alone')
  await calm(guest.page)
  await guest.page.waitForTimeout(1500)
  await later(guest.page, 1)
  await expect.poll(() => stored(guest.page)).toContain('"where":"crew"')
  // A save they make takes its place, until the run has kept itself again.
  await guest.page.keyboard.press('Escape')
  await guest.page.locator('#save').click()
  await expect.poll(() => stored(guest.page)).toBe('')
  await guest.page.locator('#resume').click()
  await expect(guest.page.locator('#overlay')).toBeHidden()
  // It has seen where it goes on from.
  await guest.page.waitForTimeout(1500)
  await later(guest.page, 2)
  await expect.poll(() => stored(guest.page)).toContain('"where":"crew"')
  await guest.page.evaluate(() => (atx.sim.state.players[atx.local].hp = 0))
  await expect(guest.page.locator('#panel #checkpoint')).toBeEnabled()
  await guest.page.locator('#panel #quit').click()
  await guest.page.locator('#menu #saves').click()
  await expect(guest.page.locator(`#panel [data-save="${auto}"] small`)).toContainText('With ')
  await guest.page.locator('#back').click()
  await expect(guest.page.locator('#menu #load')).toContainText('Checkpoint')
  await guest.page.locator('#menu #load').click()
  await expect(guest.page.locator('#toast')).toHaveText('On your own now. Your friends can still join.')
  expect(await stored(host.page)).toBe('')
  expect([...host.errors, ...guest.errors]).toEqual([])
  await Promise.all([host.context.close(), guest.context.close()])
})

test('classes picked with keys and by touch: a medic heals and a mechanic mends, on both pages', async ({ browser }) => {
  test.setTimeout(540_000)
  // Drawn without a graphics card on GitHub's machines: small pages, unless
  // there are pictures to take, and nothing here waits out a whole repair.
  const host = await visit(browser, '', shots ? { viewport: { width: 1280, height: 720 } } : {})
  await host.page.locator('#menu #roles').click()
  await expect(host.page.locator('#panel [data-role]')).toHaveCount(6)
  await shoot(host.page, 'classes')
  await host.page.locator('[data-role=mechanic]').focus()
  await host.page.keyboard.press('Enter')
  await expect(host.page.locator('#menu #roles')).toContainText('mechanic')
  await host.page.locator('#friends').click()
  await host.page.locator('[data-friends=invite]').click()
  const code = (await host.page.locator('.friends-invite strong').textContent())!
  const phone = await visit(browser, '', { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })
  await phone.page.locator('#menu #roles').tap()
  await shoot(phone.page, 'classes-phone')
  if (shots) {
    await phone.page.setViewportSize({ width: 390, height: 844 })
    await shoot(phone.page, 'classes-portrait')
    await phone.page.setViewportSize({ width: 844, height: 390 })
  }
  await phone.page.locator('[data-role=medic]').tap()
  await expect(phone.page.locator('#menu #roles')).toContainText('medic')
  await phone.page.locator('#friends').tap()
  await phone.page.locator('#friends-code').fill(code)
  await phone.page.locator('[data-friends=join]').tap()
  await expect(host.page.locator('#panel')).toContainText('2 of 4 players')
  await loaded(phone.page)
  await host.page.locator('#play').click()
  await expect(host.page.locator('#hud')).toBeVisible({ timeout: 120_000 })
  await calm(host.page)
  await expect(phone.page.locator('#hud')).toBeVisible({ timeout: 120_000 })
  // A page that stood still for long while loading drops out, and comes back.
  for (const { page } of [host, phone]) await expect.poll(() => page.evaluate(() => [atx.sim.state.players.p1?.role, atx.sim.state.players.p2?.role]), { timeout: 90_000 }).toEqual(['mechanic', 'medic'])

  // The host is hurt, and the phone holds Heal beside them.
  await host.page.evaluate(() => {
    const s = atx.sim.state,
      { p1, p2 } = s.players
    s.zombies = []
    Object.assign(p2, atx.sim.free(p1.x + Math.sin(p1.yaw) * 1.9, p1.z - Math.cos(p1.yaw) * 1.9), { inside: '', roof: '', hp: 100 })
    Object.assign(p1, { hp: 60, hurt: 4 })
  })
  // Beside a parked car as well, it is the friend if that is where the medic looks.
  await expect.poll(() => apart(host.page, phone.page, 'p2')).toBeLessThan(0.6)
  await face(phone.page, 'p1')
  const heal = phone.page.locator('#touch .use')
  await expect(heal).toHaveText('Heal')
  await expect(phone.page.locator('#prompt')).toContainText('Hold to patch up')
  const finger = await phone.context.newCDPSession(phone.page),
    button = (await heal.boundingBox())!
  await finger.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: button.x + button.width / 2, y: button.y + button.height / 2 }] })
  await expect(phone.page.locator('#fallen')).toContainText('Patching up')
  await shoot(phone.page, 'patching')
  await shoot(host.page, 'patched')
  await host.page.waitForFunction(() => atx.sim.state.players.p1.hp === 100, undefined, { timeout: 60_000 })
  await finger.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect(phone.page.locator('#fallen')).toBeEmpty()

  // The host stands by a wreck, most of the work done, until it runs again.
  const id = await host.page.evaluate(() => {
    const s = atx.sim.state,
      { p1 } = s.players,
      v = s.vehicles.find((c) => c.name === 'Sedan' && !c.driver)!
    Object.assign(v, atx.sim.free(p1.x + 4, p1.z), { yaw: 0, hp: 0, speed: 0, mend: 11 })
    Object.assign(p1, { x: v.x - 1.9, z: v.z, yaw: Math.PI / 2, pitch: -0.2 })
    return v.id
  })
  await expect(host.page.locator('#prompt')).toContainText('repairing the wreck')
  await shoot(host.page, 'raising')
  const runs = (page: Page) => page.waitForFunction((id) => atx.sim.state.vehicles.find((v) => v.id === id)!.hp >= 35, id, { timeout: 90_000 })
  await runs(host.page)
  await runs(phone.page)
  await expect(host.page.locator('#prompt')).toContainText('repairing')
  await shoot(host.page, 'mending')
  expect([...host.errors, ...phone.errors]).toEqual([])
  await Promise.all([host.context.close(), phone.context.close()])
})

test('a class is picked with a gamepad', async ({ browser }) => {
  const { page, context, errors } = await visit(browser)
  await page.evaluate(() => {
    const pad = { connected: true, mapping: 'standard', id: 'pad', index: 0, timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) }
    Object.assign(window, { pad })
    navigator.getGamepads = () => [pad as unknown as Gamepad]
  })
  const press = async (n: number) => {
    for (const down of [true, false]) {
      // The game looks at the pad once a frame, however long a frame takes.
      await page.evaluate(async ([n, down]) => {
        const { buttons } = (window as unknown as { pad: { buttons: { pressed: boolean; value: number }[] } }).pad
        Object.assign(buttons[n as number], { pressed: down, value: down ? 1 : 0 })
        for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame)
      }, [n, down] as const)
    }
  }
  const to = async (selector: string, way = 13) => {
    for (let i = 0; i < 12 && !(await page.locator(selector).evaluate((e) => e === document.activeElement)); i++) await press(way)
    await expect(page.locator(selector)).toBeFocused()
  }
  // The menu stands in two columns here: down to the row, and across.
  await to('#menu #friends')
  await to('#menu #roles', 15)
  await press(0)
  await expect(page.locator('#panel [data-role]')).toHaveCount(6)
  // The page opens on the class they are. The cards stand in rows of three:
  // down to the one under it, then along.
  await expect(page.locator('[data-role=runner]')).toBeFocused()
  await press(13)
  await expect(page.locator('[data-role=medic]')).toBeFocused()
  await to('[data-role=demolitionist]', 15)
  await press(0)
  await expect(page.locator('#menu #roles')).toContainText('demolitionist')
  expect(errors).toEqual([])
  await context.close()
})
