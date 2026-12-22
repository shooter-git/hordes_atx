// Hordes ATX inside All the Spaces. The platform runs the game in a sealed
// frame: no localStorage, sound through the app's groups, gamepads relayed by
// the app. This module connects to the app and points the game's hooks at it.
// Only the platform's build includes it (see ATX_STANDALONE in vite.config.ts).
import { connect } from '@allthespaces/portal'
import { dots } from '../glyphs'
import { Sound } from '../audio'
import { countyPoint } from '../civicGrade'
import { cfg, Input, loadPrefs } from '../input'
import type { GameView } from '../render'
import { starts, type Player, type Role, type Simulation } from '../sim'
import { handheld } from '../device'
import { store } from '../store'
import { Together } from './together'
import { watchDownloads } from './downloads'
import { distantShelf, traceSlot } from '../trace'

// What the game kept in localStorage, now in the person's own saved data.
const prefs = 'atx-prefs'
const slot = 'atx-save-1'
// A saved run is about 1.6 MB of JSON: it is stored gzipped, in parts below
// the app's 256 KB a value (about 500 KB in all, of 2 MB a person).
const part = 200_000
// A phone keeps settings of its own: saved data follows the person, and High
// picked on a computer would come along and end the run for want of memory.
const ownPrefs = handheld ? prefs + '-phone' : prefs
// The app's device tiers as the game's quality presets, away from phones: those
// start at Low as Hordes picks on its own, since the app calls a recent phone
// 'mid' and Medium holds nearly twice as much there. The rest stay a choice.
const quality = { low: 0, mid: 1, high: 1 } as const
// Saves are limited to about two a second; a slider drag writes far more.
const settle = 1000

export async function join() {
  const portal = await connect({ save: { version: 1 } })
  portal.progress(0.3, 'Opening downtown')

  const saved = portal.save.personal
  const cache = new Map<string, string>()
  let fresh = true
  const read = async () => {
    const own = await saved.get(ownPrefs)
    fresh = typeof own !== 'string'
    // A phone's first visit takes the rest of its settings from the person's others.
    const value = fresh && handheld ? await saved.get(prefs) : own
    if (typeof value === 'string') cache.set(prefs, value)
    const head = await saved.get<{ parts: number }>(slot)
    if (!head?.parts) return
    const parts = await Promise.all(Array.from({ length: head.parts }, (_, i) => saved.get<string>(slot + '.' + i)))
    if (parts.every((p) => typeof p === 'string')) cache.set(slot, await unpack(parts.join('')))
  }
  await read().catch(() => {
    /* saved by a newer version, or unreadable: start fresh */
  })
  // The note of how the last run ended (src/trace.ts). The frame has no storage
  // of its own, so it goes with the player's saved data, once every ten seconds.
  const notes = distantShelf(await saved.get<string>(traceSlot).catch(() => null), (value) =>
    saved.set(traceSlot, value).catch(() => saved.update(traceSlot, () => value))
  )
  const pending = new Map<string, number>()
  const write = async (key: string) => {
    pending.delete(key)
    const value = cache.get(key)
    if (value === undefined) return
    try {
      if (key !== slot) return void (await saved.update(ownPrefs, () => value))
      const packed = await pack(value)
      const count = Math.ceil(packed.length / part)
      for (let i = 0; i < count; i++) {
        const text = packed.slice(i * part, (i + 1) * part)
        await saved.update(slot + '.' + i, () => text)
      }
      await saved.update(slot, () => ({ parts: count }))
    } catch (e) {
      portal.ui.toast((e as Error).message || 'Could not save')
    }
  }
  store.getItem = (key) => cache.get(key) ?? null
  store.setItem = (key, value) => {
    cache.set(key, value)
    clearTimeout(pending.get(key))
    pending.set(key, window.setTimeout(() => void write(key), key === slot ? 0 : settle))
  }
  portal.onExit(() =>
    Promise.all([
      notes.leave(),
      ...[...pending.keys()].map((key) => {
        clearTimeout(pending.get(key))
        return write(key)
      }),
    ]).then(() => {})
  )

  loadPrefs()
  if (fresh) cfg.quality = handheld ? 0 : quality[portal.tier]
  // A browser drawing on its processor (no graphics card) resizes its canvas
  // and makes reflection maps so slowly that the page seems frozen: there,
  // the resolution stays as it starts and held gear goes without reflections.
  const cpu = drawsOnProcessor()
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
    // Only the run's owner saves it: everyone else's copy holds only what's near them.
    'html.atx-guest #save{display:none!important}' +
    // The app asks for 44 px touch targets; the sideways phone menu rows are 41.
    '#panel button,#menu button{min-height:44px}' +
    // Its menu button sits in the top-left 56 px.
    '#top{left:max(3vw,64px)!important}' +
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
    const button = document.querySelector<HTMLElement>('#play:disabled, #load:disabled')
    if (button) button.textContent = text
  }
  let downloads: (() => void) | undefined
  // Settles once the city has streamed in (and the menu can start a run).
  let streamed = () => {}
  const cityReady = new Promise<void>((resolve) => (streamed = resolve))
  const api = {
    portal,
    notes,
    together: undefined as Together | undefined,
    /** Lifts the app's veil over the menu; resolves once it can load behind it. */
    shown() {
      portal.progress(1)
      portal.ready()
      downloads = watchDownloads(() =>
        window.dispatchEvent(new CustomEvent('atx-load-failed', { detail: 'stalled' }))
      )
      return new Promise<void>((resolve) => setTimeout(resolve, 600))
    },
    /**
     * Builds the view, its city a slice at a time: the app takes a creation
     * that stops answering for a few seconds for a frozen one.
     */
    async view(sim: Simulation, View: typeof GameView) {
      // Imported here: the city's modules load after ready().
      const { slicedView } = await import('../memory')
      report('Building downtown' + dots)
      return slicedView(sim, View)
    },
    /**
     * Streams the city in around a point, a slice at a time, dropping each
     * block's copies as it goes, so the page never holds the whole city twice.
     */
    async city(view: GameView, player: Player) {
      downloads?.()
      const { slicedCity } = await import('../memory')
      let shown = -1
      await slicedCity(view, player.x, player.z, cfg.quality, () => {
        const done = Math.floor(view.city.streamed * 100)
        if (done !== shown) report(`Loading downtown${dots} ${(shown = done)}%`)
      })
      // And makes its shaders, one at a time, before the first frame needs them all.
      if (cpu) {
        const { plainGear, warm } = await import('./warm')
        plainGear(view)
        report('Preparing graphics' + dots)
        await warm(view, player)
      }
      streamed()
    },
    wire(game: { pause(): void; role(): Role; joinable(): void }) {
      portal.on('pause', game.pause)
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

async function pack(text: string) {
  const zipped = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))
  const bytes = new Uint8Array(await new Response(zipped).arrayBuffer())
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(binary)
}

async function unpack(base64: string) {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
}

// The renderer's own name: SwiftShader, llvmpipe and the like draw on the processor.
function drawsOnProcessor() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    if (!gl) return false
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return /swiftshader|llvmpipe|software|softpipe/i.test(name)
  } catch {
    return false
  }
}
