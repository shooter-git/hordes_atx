// Hordes ATX inside All the Spaces. The platform runs the game in a sealed
// frame: no localStorage, sound through the app's groups, gamepads relayed by
// the app. This module connects to the app and points the game's hooks at it.
// Only the platform's build includes it (see ATX_STANDALONE in vite.config.ts).
import { connect } from '@allthespaces/portal'
import { dots } from '../glyphs'
import { Sound } from '../audio'
import { countyPoint } from '../civicGrade'
import { builtIn, onProcessor } from '../graphics'
import { cfg, Input, loadPrefs } from '../input'
import type { GameView } from '../render'
import { starts, type Player, type Role, type Simulation } from '../sim'
import { handheld } from '../device'
import { store } from '../store'
import { Pending } from './pending'
import { shelf } from './shelf'
import { Together } from './together'
import { watchDownloads } from './downloads'
import { distantShelf, traceSlot } from '../trace'

// The app's device tiers as the game's quality presets, away from phones: those
// start at Low as Hordes picks on its own, since the app calls a recent phone
// 'mid' and Medium holds nearly twice as much there. The rest stay a choice.
const quality = { low: 0, mid: 1, high: 1 } as const

export async function join() {
  // On an iPhone's home screen the picture runs up behind the clock, as it does
  // when the game is installed on its own. Words and buttons start below it
  // (--safe-t in style.css).
  const portal = await connect({ save: { version: 1 }, underStatusBar: true })
  portal.progress(0.3, 'Opening downtown')

  const saved = portal.save.personal
  const kept = shelf(saved, handheld, (e) => portal.ui.toast(e.message || 'Could not save'))
  await kept.read().catch(() => {
    /* saved by a newer version, or unreadable: start fresh */
  })
  // The note of how the last run ended (src/trace.ts). The frame has no storage
  // of its own, so it goes with the player's saved data, once every ten seconds.
  const notes = distantShelf(await saved.get<string>(traceSlot).catch(() => null), (value) =>
    saved.set(traceSlot, value).catch(() => saved.update(traceSlot, () => value))
  )
  store.getItem = kept.getItem
  store.setItem = kept.setItem
  // The run puts itself away first, if there is one.
  portal.onExit(() => Promise.all([notes.leave(), Promise.resolve(api.leaving()).then(kept.leave)]).then(() => {}))

  loadPrefs()
  if (kept.fresh) cfg.quality = handheld || builtIn() ? 0 : quality[portal.tier]
  // A browser drawing on its processor (no graphics card) resizes its canvas
  // and makes reflection maps so slowly that the page seems frozen: there,
  // the resolution stays as it starts and held gear goes without reflections.
  const cpu = onProcessor()
  if (cpu) cfg.adaptive = false
  // Every run here begins under the long canopy of the Blackwell-Thurman
  // Criminal Justice Center, facing San Antonio Street (src/justicePlan.ts:
  // 4.3 m east of the middle bay, 1.5 m north of the ridge).
  starts.push({
    id: 'plaza',
    name: 'Criminal Justice Center',
    at: countyPoint(-4.3, 5.6),
    yaw: 1.876,
    perk: '',
    gear: [],
    vehicle: '',
    advantage: 'Under the long canopy of the Criminal Justice Center on San Antonio Street.',
  } as (typeof starts)[number])
  cfg.start = 'plaza'

  Sound.host = { context: portal.audio.context, output: portal.audio.bus('sfx') }
  Input.gamepads = () =>
    portal.input.gamepads().map(
      (pad) =>
        ({
          index: pad.index,
          connected: true,
          axes: pad.axes,
          buttons: pad.buttons.map((value) => ({ pressed: value > 0.5, touched: value > 0, value })),
        }) as unknown as Gamepad
    )
  // Automated checks run without a pointer to capture; a locked pointer
  // there makes the headless browser grow and slow down.
  Input.pointerLock = !navigator.webdriver

  // The app draws its own menu, fullscreen and install offers.
  const style = document.createElement('style')
  style.textContent =
    '#install,#full,#starts{display:none!important}' +
    // The app asks for 44 px touch targets; the sideways phone menu rows are 41.
    '#panel button,#menu button{min-height:44px}' +
    // Its menu button sits in the top-left 56 px, clear of the notch.
    '#top,#hud.quiet:has(#touch) #heading{left:max(3vw,var(--safe-l) + 64px)!important}' +
    '@media(max-height:500px) and (orientation:landscape){#panel:is(.map,.classes)>:is(.eyebrow,h2){margin-left:30px}#home .eyebrow{margin-left:56px}}' +
    '#credits-panel{box-sizing:border-box;margin:auto;width:min(620px,92vw);max-height:84vh;padding:20px 22px;color:#eeeade;background:#101718;border:none;border-top:3px solid #ff622a}' +
    '#credits-panel::backdrop{background:#050909cf}' +
    '#credits-panel pre{white-space:pre-wrap;font:13px/1.45 "IBM Plex Mono",monospace;max-height:62vh;overflow:auto;margin:0 0 16px}' +
    '#credits-panel button{width:100%;min-height:44px}'
  document.head.append(style)
  // Without WebGL the city can't be drawn (standalone, an inline handler in
  // index.html says so; the frame runs no inline scripts).
  window.addEventListener('atx-load-failed', (e) => {
    const panel = document.getElementById('reconnect') as HTMLDialogElement | null
    const note = document.getElementById('load-note')
    if (!panel || !note) return
    const { detail } = e as CustomEvent<boolean | 'stalled'>
    note.textContent =
      detail === 'stalled'
        ? 'A download stopped part-way.'
        : detail
          ? 'Enable WebGL 2 and hardware acceleration, then try again.'
          : 'The city could not be loaded.'
    const again = document.getElementById('try-again')
    if (again) again.onclick = () => location.reload()
    panel.showModal()
  })
  // The frame opens no new tabs: the credits open over the game instead.
  document.addEventListener(
    'click',
    (e) => {
      const link = (e.target as Element | null)?.closest?.('a[href$="credits.txt"]')
      if (!link) return
      e.preventDefault()
      e.stopPropagation()
      void credits()
    },
    true
  )

  // How far the city has come, on the button of a run waiting for it.
  const report = (text: string) => {
    api.said = text
    const button = document.querySelector<HTMLElement>('.awaited')
    if (button) button.textContent = text
  }
  let downloads: (() => void) | undefined
  const watch = () => {
    downloads = watchDownloads(() =>
      window.dispatchEvent(new CustomEvent('atx-load-failed', { detail: 'stalled' }))
    )
  }
  // What the processor has yet to draw.
  let pending: Pending | undefined
  // Settles once the menu can start a run.
  const cityReady = new Promise<void>((resolve) =>
    window.addEventListener('atx-city-ready', () => resolve(), { once: true })
  )
  // The menu's embers have the whole screen drawn again sixty times a second,
  // which on the processor takes most of it from the city. They hang where they
  // are until it is in.
  if (cpu) {
    const still = document.createElement('style')
    still.textContent = '#ashes b{animation-play-state:paused}'
    document.head.append(still)
    void cityReady.then(() => still.remove())
  }
  const api = {
    portal,
    /** Drawing on the processor: city() has made the shaders its own way. */
    cpu,
    notes,
    /** What was last said there, for a menu drawn again. */
    said: '',
    leaving: (): void | Promise<void> => {},
    together: undefined as Together | undefined,
    /** Lifts the app's veil over the menu; resolves once it can load behind it. */
    shown() {
      portal.progress(1)
      portal.ready()
      watch()
      return new Promise<void>((resolve) => setTimeout(resolve, 600))
    },
    /** The map and the modules are here: what follows is building, however long it takes. */
    landed: () => downloads?.(),
    /** Whether the last picture is still being drawn, where the processor does it. */
    drawing: () => !!pending?.busy,
    /**
     * Builds the view, its city a slice at a time: the app takes a creation
     * that stops answering for a few seconds for a frozen one.
     */
    async view(sim: Simulation, View: typeof GameView) {
      // Imported here: the city's modules load after ready().
      const { slicedView } = await import('../memory')
      report('Building downtown' + dots)
      const view = await slicedView(sim, View)
      // The view is still waiting for its pictures.
      watch()
      return view
    },
    /**
     * Streams the city in around a point, a slice at a time, dropping each
     * block's copies as it goes, so the page never holds the whole city twice.
     */
    async city(view: GameView, player: Player) {
      downloads?.()
      const { slicedCity } = await import('../memory')
      let shown = -1
      const queue = cpu ? new Pending(view.renderer.getContext() as WebGL2RenderingContext) : undefined
      await slicedCity(view, player.x, player.z, cfg.quality, () => {
        const done = Math.floor(view.city.streamed * 100)
        if (done !== shown) report(`Loading downtown${dots} ${(shown = done)}%`)
        return queue?.done()
      })
      // And makes its shaders, one at a time, before the first frame needs them all.
      if (queue) {
        const { plainGear, warm } = await import('./warm')
        const strip = plainGear(view)
        report('Preparing graphics' + dots)
        await queue.done()
        await warm(view, player, queue, strip)
        // From here on each picture of a run is waited for before the next.
        const draw = view.draw
        view.draw = (...now) => {
          draw.apply(view, now)
          queue.mark()
        }
        pending = queue
      }
    },
    wire(game: { pause(): void; role(): Role; joinable(): void; leaving(): void | Promise<void> }) {
      portal.on('pause', game.pause)
      api.leaving = game.leaving
      const together = (api.together = new Together(portal, game.role))
      // A run already going, or one that starts while you're on the menu.
      const check = () => {
        if (together.open()) game.joinable()
      }
      portal.session.onChange('run', check)
      // After main.ts has marked the city prepared.
      void cityReady.then(() => setTimeout(check))
      // The app numbers each published version.
      const label = document.getElementById('version')
      if (label) label.textContent = 'v' + portal.creation.version
    },
  }
  return api
}

async function credits() {
  let panel = document.getElementById('credits-panel') as HTMLDialogElement | null
  if (!panel) {
    panel = document.createElement('dialog')
    panel.id = 'credits-panel'
    const text = document.createElement('pre')
    text.textContent = await fetch('./credits.txt').then(
      (r) => r.text(),
      () => 'Map © OpenStreetMap contributors (ODbL 1.0), City of Austin and USGS.'
    )
    const close = document.createElement('button')
    close.type = 'button'
    close.textContent = 'Close'
    close.onclick = () => panel?.close()
    panel.append(text, close)
    document.body.append(panel)
  }
  panel.showModal()
}
