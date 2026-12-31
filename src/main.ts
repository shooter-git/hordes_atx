import './style.css'
import { homeScreen } from './install'
import { SessionProfile } from './performance'
import { $, cfg, choose, key, keyIf, lend, qualityNames, Input, mobile, persist, defaults } from './input'
import { builtIn } from './graphics'
import { beginAt, easeIn, joinStart, sceneOf, setupOf, usualHour } from './opening'
import { again, newPace } from './pace'
import { createSim, wrap, type Simulation, type Role, type Sfx } from './sim'
import { doomed, Keeper } from './keeper'
import { Sound } from './audio'
import * as saves from './saves'
import * as ui from './ui'
import { mates, plain } from './mates'
import { apostrophe, dots } from './glyphs'
import { gunning } from './openCraft'
import type { GameView } from './render'
import { handheld, lean } from './device'
import { auto, store } from './store'
import { under } from './under'
import { mendGround } from './shoalSpans'
import { slices } from './slices'
import { nerves } from './nerves'
import { Loading } from './loading'
import { device, explain, lastRun, lostGraphics, meter, plainError, startLean, Trace } from './trace'
// Inside All the Spaces the game joins its host before it draws anything.
// The standalone build defines ATX_STANDALONE, which drops this branch.
const spaces = import.meta.env.ATX_STANDALONE ? undefined : await (await import('./ats/host')).join()
const address: string | undefined = import.meta.env.VITE_RELAY
const query = new URLSearchParams(location.search),
  debug = query.has('debug')
const profile = query.get('profile') === '1' ? new SessionProfile() : undefined
// Inside All the Spaces the local player is the person playing.
const ids = spaces
  ? [spaces.portal.me.id]
  : Array.from({ length: debug ? Math.max(1, Math.min(4, Number(query.get('players')) || 1)) : 1 }, (_, i) => 'p' + (i + 1))
// Medium is too much for graphics built into the processor.
if (!spaces && !mobile && !store.getItem('atx-prefs') && builtIn()) cfg.quality = 0
const quality = qualityNames.indexOf(query.get('quality') ?? '')
if (quality !== -1) lend('quality', quality)
const build = String(spaces?.portal.creation.version ?? import.meta.env.VITE_BUILD ?? '')
const shelf = spaces?.notes ?? device
const last = handheld ? lastRun(shelf) : undefined
if (last && startLean(last, build)) {
  // The browser closed the last run, most likely for its memory.
  lean.on = true
  lend('quality', 0)
  $('last-run').textContent = explain(last)
  $('last-run').hidden = false
}
const trace = handheld ? new Trace(shelf, build, lean.on, !!spaces) : undefined
trace?.write({ stage: 'opening', quality: qualityNames[cfg.quality] })
if (trace) {
  // Leaving, or putting the page away, is a clean end; coming back is not.
  addEventListener('pagehide', () => trace.write({ clean: true }))
  addEventListener('pageshow', () => trace.write({ clean: document.hidden }))
  document.addEventListener('visibilitychange', () => trace.write({ clean: document.hidden }))
  const failed = (e: unknown) => trace.write({ error: plainError(e, !!spaces) })
  addEventListener('error', (e) => e.message && failed(e.error ?? e.message))
  addEventListener('unhandledrejection', (e) => failed(e.reason))
  setInterval(() => {
    if (document.hidden) return
    trace.beat({ graphics: graphics?.megabytes() ?? 0, quality: qualityNames[cfg.quality], ...party()?.figures })
  }, 1000)
}
let local = ids[0],
  sim: Simulation,
  view: GameView,
  role: Role = ui.roleOf(cfg.role),
  screen = 'home',
  paused = false
const p = () => sim.state.players[local],
  sound = new Sound()
const input = new Input(menu, navigate)
input.moved = ui.moved
input.indoors = () => ui.indoors(p())
let graphics: ReturnType<typeof meter> | undefined
let time = 0,
  debt = 0,
  since = 0,
  loading = false,
  prepared = false,
  // The graphics are gone: every way into a run leads to the pause menu.
  blind = false
const installation = homeScreen(() => screen === 'play')
// On the public page, friends play together through a relay (src/friends). The
// game itself starts without it if that part doesn't arrive.
const company = import.meta.env.ATX_STANDALONE && address ? await import('./friends').catch(() => undefined) : undefined
const friends =
  company && address
    ? new company.Friends(address, build, {
        role: () => role,
        showing: () => screen === 'friends',
        open: () => menu('friends'),
        enter: () => void start('', true),
        idle: () => !paused && ['home', 'friends', 'saves', 'roles', 'starts', 'outbreak', 'settings', 'controls'].includes(screen),
        busy: () => loading,
        offer: () => void offer(),
        hands: () => (input.touch ? 'touch' : input.pad ? 'pad' : 'keys'),
        binding: () => !!input.remap,
        booth: { context: () => sound.context, voices: () => sound.booth, giveWay: (share) => sound.giveWay(share) },
      })
    : undefined
const party = () => spaces?.together ?? friends?.together
mates.name = (id) => party()?.name(id) ?? ''
mates.talks = (id) => !!friends?.voice.speaks(id)
installation.keepUp(() => screen === 'home' && !paused && !loading && !party(), ui.toast)
// Where keys and a pad can go on the page that is up, in order.
const places = () =>
  screen === 'home'
    ? [
        ...document.querySelectorAll<HTMLElement>('#menu button:not([disabled])'),
        ...document.querySelectorAll<HTMLElement>('.tools button:not([hidden])'),
      ]
    : Array.from(document.querySelectorAll<HTMLElement>('#panel :is(button, input, select, summary, details[open] p):not([disabled])'))
/** Shows whoever goes by keys or a pad where they are: at the way to the page they came `from`, on what is chosen, or on the first of a page of choices. Where a save would be written over, on the way back. */
function settle(from?: string) {
  if (!document.body.classList.contains('steered')) return
  const list = places()
  // The page itself has made its sound.
  pressed = performance.now()
  ;(list.find((a) => a.id === from) ?? list.find((a) => a.matches('.active')) ?? (screen === 'replace' ? list.at(-1) : careful.includes(screen) ? list[0] : undefined))?.focus()
}
/** Moves the focus, or presses what has it. False for a key the browser is to act on itself. */
function navigate(code: string, keys = false) {
  if (($('reconnect') as HTMLDialogElement).open) {
    if (code === 'Enter' || code === 'Space') $('try-again').click()
    return
  }
  if (installation.guide.open) {
    if (code === 'Enter' || code === 'Space') installation.guide.close()
    return
  }
  const list = places()
  const at = document.activeElement as HTMLElement,
    i = list.indexOf(at)
  if (!list.length) return
  const el = list[Math.max(i, 0)],
    press = code === 'Enter' || code === 'Space',
    side = code === 'ArrowLeft' || code === 'ArrowRight',
    sign = code === 'ArrowDown' || code === 'ArrowRight' ? 1 : -1,
    go = (n: number) => list[(n + list.length) % list.length].focus()
  // A link, which has no place in the list.
  if (press && i < 0 && at?.closest('#panel')) return false
  // The browser shows where a pad has gone only until the first click.
  document.body.classList.add('steered')
  // Nothing is chosen, and no key changed, that they can't see they are on.
  if (i < 0 && careful.includes(screen)) return settle()
  if (press) {
    // A list goes on to its next, as a switch does.
    if (el instanceof HTMLSelectElement) turnTo(el, (el.selectedIndex + 1) % el.length)
    else el.click()
    return
  }
  // Rows may stand side by side: sideways to the next, up and down to the one
  // over or under it, and past the last of them to what follows.
  const block = i < 0 ? undefined : el.closest('nav, .cards, .paused, .saves')
  if (block) {
    const rows = list.filter((a) => block.contains(a)),
      next = side
        ? rows[rows.indexOf(el) + sign]
        : rows
            .filter((a) => (a.offsetTop - el.offsetTop) * sign > 0)
            .sort((a, b) => (a.offsetTop - b.offsetTop) * sign || Math.abs(a.offsetLeft - el.offsetLeft) - Math.abs(b.offsetLeft - el.offsetLeft))[0]
    if (side) {
      if (next?.offsetTop === el.offsetTop) next.focus()
    } else if (next) next.focus()
    else go(list.indexOf(sign > 0 ? rows[rows.length - 1] : rows[0]) + sign)
  } else if (side) {
    // The browser does as much for a keyboard.
    if (keys) return false
    if (el instanceof HTMLSelectElement) turnTo(el, Math.max(0, Math.min(el.length - 1, el.selectedIndex + sign)))
    if (el instanceof HTMLInputElement) {
      el.stepUp(sign)
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }
  } else go(i < 0 && sign < 0 ? -1 : i + sign)
}
function turnTo(list: HTMLSelectElement, n: number) {
  if (n === list.selectedIndex) return
  list.selectedIndex = n
  list.dispatchEvent(new Event('change', { bubbles: true }))
}
function stop() {
  input.free()
  sound.pause(true)
}
function play() {
  if (blind) {
    screen = 'play'
    return menu('pause')
  }
  trace?.write({ stage: 'play' })
  profile?.resume()
  $('toast').hidden = true
  $('menu').innerHTML = $('panel').innerHTML = ''
  $('overlay').hidden = $('home').hidden = true
  $('hud').hidden = false
  $('hud').dataset.player = local
  screen = 'play'
  paused = false
  input.active = true
  input.reset(p())
  input.lock()
  sound.pause(false)
  sound.scene('play')
  time = performance.now()
  debt = since = 0
  party()?.resume()
}
// What a save keeps of a run with friends in it, and whose it is.
function kept() {
  const together = party()
  if (!together?.shared) return ''
  const { owner } = together,
    name = friends && !friends.known ? ' under the same name' : ''
  if (owner)
    return p().hp > 0
      ? `${plain(owner)} is running the game. Saving keeps a copy of it on your side too, so any of you can bring it back. Your health, gear and kills are also here if you leave and come back${name}.`
      : `You can${apostrophe}t save while you${apostrophe}re down.`
  return p().hp > 0
    ? `Saving keeps your friends${apostrophe} health, gear and kills too, for when they join you again${name}. Each of them gets a copy.`
    : `You can${apostrophe}t save while you${apostrophe}re down.`
}
// The save to go back to from this run: its own, or else the latest like it.
function lastSave() {
  const { saved, guests } = sim.state,
    crew = saves.list('crew')
  return (
    [...crew, ...saves.list('solo')].find((e) => e.run === saved) ??
    (party()?.shared || guests?.length ? crew : saves.kept('solo'))[0]
  )
}
// What the run keeps of itself. A friend's is theirs to keep, and one with
// friends in it is kept by no one. Under test it stands off, unless the address
// names a seed.
const keeper = new Keeper(!spaces),
  keeps = !debug || query.has('seed')
function keep(leaving = false) {
  const run = sim
  if (keeps && (paused || screen === 'play') && p() && !run.puppet && !party()?.shared)
    keeper.keep(run, local, () => party()?.save(run, local) ?? run.save(), leaving)
}
// The page is going, or may be: what is under way is finished at once.
function leaving() {
  if (sim) keep(true)
  return keeper.finish()
}
// There is something new to go on with while the menu or the list of them is already up.
function found() {
  if (loading) return
  const { id, dataset } = (document.activeElement ?? document.body) as HTMLElement,
    at = id ? '#' + id : dataset.save && `[data-save="${dataset.save}"]`
  if (screen === 'home') ui.home(role, input, friends?.label)
  else if (screen === 'saves') ui.saves()
  else return
  if (at) document.querySelector<HTMLElement>(at)?.focus()
}
let saving = false
/**
 * Puts the run away. Whoever is in a friend's keeps the whole of it too, so any
 * of them can bring it back. `over`: in place of that one. `copy`: it was the
 * one running it who saved, and this is the others' share, which asks nothing.
 */
async function save(over?: string, copy = false) {
  const together = party(),
    run = sim,
    s = together && run.puppet ? together.entire(run) : run.state
  if (saving) return
  if (!s) return ui.toast('Still fetching the run. Try again in a few seconds.')
  const others = together?.shared ? Object.keys(s.players).filter((id) => id !== local) : [],
    place = saves.home(s, others.length > 0),
    key = place.key ?? over
  if (copy) {
    // Never over one that is further along, played on without them.
    const own = saves.list('crew').find((e) => e.run === place.run)
    if (own && own.hours > s.hours) return
    if (!key) return ui.toast('Your friends saved. For a copy of your own, pause and choose Save game.')
  }
  if (!key) return menu('replace')
  saving = true
  try {
    // Whoever has played in it, those here first.
    const before = saves.list(place.where).find((e) => e.run === place.run)?.who ?? [],
      who = [...others.map((id) => together?.name(id) ?? ''), ...(s.guests ?? []).map((g) => g.name ?? (friends ? g.who : '')), ...before]
    const whole = () => {
      const live = run.state
      run.state = s
      try {
        return together?.save(run, local) ?? run.save()
      } finally {
        run.state = live
      }
    }
    await saves.put(key, s, whole, {
      run: place.run,
      at: Date.now(),
      hours: s.hours,
      left: s.remaining,
      kills: s.players[local]?.kills ?? 0,
      who: [...new Set(who.filter(Boolean))].slice(0, 3),
    })
    together?.put(run)
    // What it kept of itself is older, and only worth having if this was a bad moment to save.
    // By now they may be in another run, whose own is not to be let go of.
    if (!copy && run === sim && !doomed(run, local)) keeper.clear()
    ui.toast(copy ? 'Saved. You have a copy too.' : spaces ? 'Progress saved' : 'Progress saved on this device')
  } catch (e) {
    const full = e instanceof DOMException && /quota/i.test(e.name)
    ui.toast(full ? 'No room left to save. Delete a saved game from the main menu.' : 'No storage available')
  }
  saving = false
  if (screen === 'replace' && !copy) menu('back')
  else if (screen === 'pause') pausePanel()
  // They were at the main menu before it was.
  else found()
}
// Whose run the pause menu was drawn for: a friend may take it over meanwhile.
let runner = ''
function pausePanel() {
  runner = party()?.owner ?? ''
  ui.pause(friends?.label, kept(), p().hp > 0, ui.standing(sim, p()), lastSave())
  ui.behind(!!party()?.shared, p(), party()?.connection)
  if (blind) ui.reload($('panel'))
  profile?.button($('panel'))
}
// The rows that go on working while a run waits for the city.
const choosing = ['roles', 'starts', 'outbreak', 'settings', 'controls'],
  // Where a press does nothing until it can be seen what is pressed.
  careful = [...choosing, 'saves', 'replace']
function menu(s: string) {
  if (installation.guide.open) {
    if (s === 'back' || s === 'pause') installation.guide.close()
    return
  }
  if (loading && s !== screen && !(choosing.includes(s) && screen === 'home') && !(choosing.includes(screen) && (s === 'back' || s === 'pause'))) return
  const from = screen
  if (s !== 'controls') input.remap = ''
  if (s === 'pause' || s === 'back') {
    if (from === 'home') return
    // Whatever they were pressing as they fell is not for this page.
    if (from === 'result' && $('quit').matches(':disabled')) return
    if (from === 'result') s = 'quit'
    else if (from === 'pause' || from === 'map') {
      play()
      return
    } else if (from !== 'play') s = paused ? 'pause' : 'quit'
  }
  if (s === 'map') {
    if (from === 'map') {
      play()
      return
    }
    if (!['play', 'pause'].includes(from)) return
  }
  // Nothing to pause any more: past the last moments, to what came of them.
  if (from === 'play' && (s === 'pause' || s === 'map') && sim.lost(local) && !party()?.rejoining) s = 'result'
  if (from === 'play') {
    paused = true
    if (s !== 'result') keep(true)
  }
  if (s === 'pause' || s === 'map' || s === 'quit' || s === 'result') stop()
  screen = s
  if (from === 'play') trace?.write({ stage: s === 'result' ? 'showing the result' : 'paused' })
  switch (s) {
    case 'pause':
      pausePanel()
      break
    case 'map':
      ui.map(sim, p(), party()?.everyone(sim))
      break
    case 'settings':
      ui.settings(clock(), paused && !!sim.puppet)
      break
    case 'controls': {
      // A key changed: they are still where they were in the list.
      const at = from === 'controls' ? $('panel').scrollTop : 0,
        waited = document.querySelector<HTMLElement>('.waiting')?.dataset.bind
      ui.controls(input)
      $('panel').scrollTop = at
      if (waited) document.querySelector<HTMLElement>(`[data-bind=${waited}]`)?.focus({ preventScroll: true })
      break
    }
    case 'roles':
      ui.roles(role)
      break
    case 'starts':
      ui.startPicker(cfg.start)
      break
    case 'outbreak':
      ui.outbreakPicker(cfg.horde)
      break
    case 'saves':
      ui.saves()
      break
    case 'replace':
      ui.replace(saves.home(sim.state, !!party()?.shared).where)
      break
    case 'friends':
      // Its own way into a run stands in for the menu's.
      if (!paused) $('menu').innerHTML = ''
      friends?.panel()
      break
    case 'result': {
      victory = sim.state.won
      if (victory) keeper.clear()
      // With friends still in it they go back to them, not to a run of their own.
      const alone = !party()?.shared
      ui.result(sim, p(), victory, lastSave(), alone ? keeper.note : undefined, alone)
      if (party()?.shared && !sim.state.won) {
        $('play').lastChild!.textContent = 'Back to your friends'
        $('play').insertAdjacentHTML('afterend', `<p class="friends-keep">You${apostrophe}ll start again beside them, with new gear.</p>`)
      }
      sound.scene('result', sim.state.won)
      profile?.button($('panel'))
      ui.breath(!input.touch)
      break
    }
    default:
      $('panel').innerHTML = ''
      screen = 'home'
      paused = false
      sound.scene('home')
      spaces?.together?.leave()
      friends?.leaveRun()
      choose('hour')
      ui.home(role, input, friends?.label)
      if (loading) hold()
      // The run they leave may still be on its way to where Continue finds it.
      void keeper.finish()?.then(found)
  }
  // The page of controls is there to be read from its top.
  if (from !== s && s !== 'controls') settle(from)
}
// A run keeps the clock it was saved with. What is picked for new ones is in cfg.
const clock = () => (paused ? sim.state.secondsPerHour : cfg.hour)
let charted = 0,
  looked = 0,
  // Something is held down that could cut short the last moments of a run.
  pressing = false
// Whether the foot of the menu speaks of a pad.
let padded = false
// Whether the result on the screen is a victory.
let victory = false
// The Brightness the picture was last drawn with.
let bright = cfg.brightness
function frame(now: number) {
  requestAnimationFrame(frame)
  keeper.turn()
  input.axes = input.poll()
  friends?.voice.hold('pad', input.talk)
  if (screen === 'home' && input.pad !== padded) {
    padded = input.pad
    ui.hints(input)
  }
  if (!sim || !view) return
  // A run shared with others goes on behind the menus.
  if (!input.active) {
    const { hp } = p() ?? { hp: 0 }
    party()?.idle(sim, local, now)
    if (party()?.due(local)) void save(undefined, true)
    if (screen === 'pause' && (party()?.owner ?? '') !== runner) pausePanel()
    if (paused && p()) {
      if (screen === 'pause') ui.behind(!!party()?.shared, p(), party()?.connection)
      if (party()?.shared && p().hp < hp) sound.struck()
    }
    // The street behind the menu follows the slider.
    if (paused && bright !== cfg.brightness) {
      bright = cfg.brightness
      view.draw(sim, p(), 0, [])
    }
    // The friends of someone who has died can still win it, for them too.
    if (screen === 'result' && sim.state.won && !victory) menu('result')
    if (screen === 'map' && now - charted > 400) {
      charted = now
      ui.friendsOnMap?.()
    }
    return
  }
  // A browser drawing on its processor is let finish one picture first: what
  // comes in meanwhile waits for the next, as behind any slow frame.
  if (spaces?.drawing()) return
  const passed = Math.max(0, (now - time) / 1000)
  time = now
  since += passed
  // Preserve clock rate through slow frames while bounding catch-up after an OS stall.
  debt += Math.min(0.5, passed)
  // Nothing moves between steps, the view included: a 240 Hz screen would have
  // the graphics card draw every picture four times over. A step may come 2 ms
  // early, so that a 60 Hz screen gets one with every frame.
  const step = 1 / 60,
    early = 0.002
  if (debt < step - early) return
  const elapsed = since,
    dt = Math.min(0.1, elapsed)
  since = 0
  const events: Sfx[] = []
  // Bodies beyond the crowd range of this quality preset, plus a margin,
  // sleep in the simulation until a player comes near.
  sim.sight = [180, 300, 490, 780][cfg.quality] + 60
  while (debt >= step - early) {
    const craft = sim.state.vehicles.find((v) => v.id === (p().vehicle || p().seat)),
      heading = craft?.yaw ?? 0
    input.aboard(craft, gunning(p(), craft))
    const command = input.command(p())
    pressing = !!(command.fire || command.jump || command.use)
    events.push(...sim.step(party()?.commands(sim, local, command) ?? { [local]: command }))
    // A sight held on something stays on it as the craft turns underneath.
    if (input.open && p().vehicle && (command.aim || command.fire)) input.turned(wrap(craft!.yaw - heading))
    debt -= step
  }
  party()?.frame(sim, local, events, dt, elapsed)
  if (party()?.due(local)) void save(undefined, true)
  carry()
  view.draw(sim, p(), dt, events, input.zoomStep)
  input.zoomStep = 0
  slow(elapsed)
  input.canZoom = view.focus.adjustable
  if (profile) {
    const canvas = view.renderer.domElement
    const heap = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory
    profile.sample(
      qualityNames[cfg.quality],
      Math.abs(p().speed) > 0.05,
      elapsed * 1000,
      view.stats(),
      canvas.width * canvas.height,
      heap?.usedJSHeapSize
    )
  }
  input.magnification = view.focus.scale
  ui.hud(sim, p(), input, view.camera, events, dt, view.focus, { gloom: view.gloom, washed: view.washed })
  sound.update(sim, p(), events)
  if (now - looked > 500) {
    looked = now
    keep()
  }
  if (sim.state.won || (sim.lost(local) && !party()?.rejoining && nerves.passed(now, pressing, pressed))) menu('result')
}
// A passenger looks about from their seat, so a turn of the car turns their
// view too, unless they are holding it on something to shoot.
let riding = { id: '', yaw: 0 }
function carry() {
  const q = p(),
    v = q.seat ? sim.state.vehicles.find((a) => a.id === q.seat && !a.bag) : undefined
  if (v && v.id === riding.id && !input.holding) {
    const by = wrap(v.yaw - riding.yaw)
    input.carried(by)
    q.yaw += by
    sim.settle(local)
  }
  riding = { id: v?.id ?? '', yaw: v?.yaw ?? 0 }
}
// Ten seconds at under 18 frames a second: say what helps, once.
let watched = 0,
  drawn = 0
function slow(elapsed: number) {
  if (cfg.quality === 0 || watched < 0 || debug) return
  watched += Math.min(0.5, elapsed)
  drawn++
  if (watched < 10) return
  const poor = drawn / watched < 18
  watched = poor ? -1 : 0
  drawn = 0
  if (poor) ui.toast('Running slowly here. Low graphics, in Settings, will help.')
}
ui.init()
ui.home(role, input, friends?.label)
void friends?.arrive()
sound.mute(!cfg.volume)
sound.volumes(cfg.sfx, cfg.music)
sound.prefer(cfg.steady, cfg.speakers)
sound.prefetch()
// Moving through menus by mouse, keyboard or gamepad ticks.
const hover = (e: Event) => {
  const el = (e.target as Element | null)?.closest?.('button, input, select')
  if (el && !el.closest('#touch')) sound.ui('hover')
}
// A mouse press focuses its button too; only keyboard and gamepad focus ticks.
let pressed = 0
document.addEventListener(
  'pointerdown',
  () => {
    pressed = performance.now()
    document.body.classList.remove('steered')
  },
  true
)
document.addEventListener('focusin', (e) => {
  if (performance.now() - pressed > 300) hover(e)
})
document.addEventListener('mouseover', (e) => {
  const el = (e.target as Element | null)?.closest?.('button')
  if (el && el !== (e.relatedTarget as Element | null)?.closest?.('button')) hover(e)
})
const map = async (name: string) => {
  const r = await fetch(import.meta.env.BASE_URL + 'data/' + name)
  if (!r.ok) throw Error('City download failed')
  return r
}
// The first map, and Zilker Park beside it (src/zilker.ts).
const land = async () => {
  const [world, park, { joinZilker, unpackZilker }] = await Promise.all([
    // A build carries the map packed (pipeline/pack-data.mjs).
    import.meta.env.DEV
      ? map('world.json').then((r) => r.json())
      : map('world.bin').then((r) => new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).json()),
    map('zilker.bin').then((r) => r.arrayBuffer()),
    import('./zilker'),
  ])
  // Mended here, so nothing goes on holding the ground as it came.
  return joinZilker(mendGround(world), await unpackZilker(park))
}
const city = () => Promise.all([land(), import('./render')])
// How far it has come, on the button of a run waiting for it (`awaited`) and
// across the foot of the menu.
const wait = new Loading(mobile)
const way = (save: string) => (save ? `[data-save="${save}"]` : '#play')
let awaited = way('')
function hold() {
  for (const b of document.querySelectorAll('#play, #saves, #friends, .saves #back, [data-save], [data-drop]')) b.setAttribute('disabled', '')
  const button = document.querySelector(awaited)
  button?.classList.add('awaited')
  // The menu was drawn again: the words are back at once.
  if (button) button.textContent = spaces?.said || 'Loading downtown' + dots
  wait.show(input.touch ? 'touch' : input.pad ? 'pad' : 'keys', keyIf, (percent) => {
    const button = document.querySelector('.awaited')
    // The app writes its own there.
    if (button && !spaces) button.textContent = 'Loading downtown' + dots + ' ' + percent + '%'
  })
}
// A host is shown the menu first; the city then downloads behind it.
const ready = (spaces ? spaces.shown().then(city) : city())
  .then(async ([world, { GameView }]) => {
    spaces?.landed()
    trace?.write({ stage: 'building the city' })
    sim = await createSim(world, ids, role, fresh())
    // The city is built a slice at a time, so the page keeps answering. A
    // phone closes a page that holds too much: there, and in a host, the city
    // also lets go of what it no longer reads.
    const memory = await import('./memory'),
      phone = !spaces && mobile ? memory : undefined
    view = spaces ? await spaces.view(sim, GameView) : await memory.slicedView(sim, GameView)
    await view.ready
    if (trace) graphics = meter(view.renderer.getContext() as WebGL2RenderingContext)
    // Elsewhere the city keeps its own copies and comes back by itself.
    if (phone || spaces) view.renderer.domElement.addEventListener('webglcontextlost', graphicsLost)
    wait.at('city')
    if (spaces) await spaces.city(view, p())
    else if (phone) await phone.slicedCity(view, p().x, p().z, cfg.quality)
    else
      await slices(view.city.streaming(p().x, p().z, cfg.quality, true), undefined, () =>
        wait.at('city', view.city.streamed)
      )
    // The sculpted infected arrive behind the menu; plainer ones stand in.
    // A session after a crash does without them: their skins are 36 MB.
    if (spaces?.cpu) void view.horde.dress(view.renderer, mobile || cfg.quality < 2)
    else {
      trace?.write({ stage: 'making the shaders' })
      wait.at('graphics')
      await view.prepare(sim, p(), (share) => wait.at('graphics', share), lean.on)
    }
    prepared = true
    trace?.write({ stage: 'on the menu' })
    // Build the close-up infected skins in idle time on the menu, so a new
    // look walking into view mid-fight does not stall a frame. Play pauses it;
    // any look still missing is built on demand as before.
    const warm = () => {
      if (screen === 'play') return void setTimeout(warm, 1500)
      if (!view.horde.warm()) return
      if ('requestIdleCallback' in window) requestIdleCallback(warm, { timeout: 400 })
      else setTimeout(warm, 60)
    }
    setTimeout(warm, 500)
    // Likewise the outline grid the Grackle plans its called flights on.
    const courses = () => {
      if (screen === 'play') return void setTimeout(courses, 1500)
      if ('requestIdleCallback' in window) requestIdleCallback(() => sim.prepareCourses(), { timeout: 2000 })
      else sim.prepareCourses()
    }
    setTimeout(courses, 1000)
    window.dispatchEvent(new Event('atx-city-ready'))
    installation.cityReady()
    if (debug)
      Object.assign(window, {
        atx: {
          get sim() {
            return sim
          },
          get local() {
            return local
          },
          get game() {
            return view
          },
          get sound() {
            return sound
          },
          play,
          // The interface over a frame that a bench has drawn itself.
          hud: (from: Partial<Input>, events: Sfx[]) =>
            ui.hud(sim, p(), Object.assign(Object.create(input) as Input, from), view.camera, events, 1 / 60, view.focus, { gloom: view.gloom, washed: view.washed }),
          pause: () => menu('pause'),
          bind: (id: string) => {
            if (sim.state.players[id]) {
              local = id
              input.reset(p())
              $('hud').dataset.player = local
            }
          },
          view: (
            x: number,
            y: number,
            z: number,
            yaw: number,
            pitch: number,
            hour: number,
            fov?: number,
            hideWorks = false
          ) => {
            stop()
            screen = 'inspect'
            $('home').hidden = $('overlay').hidden = $('hud').hidden = true
            view.city.hideWorks = hideWorks
            view.view(x, y, z, yaw, pitch, hour, fov, sim.state.tick)
          },
          skyline: async () => {
            const status = await view.city.outskirts.settle(view.camera, cfg.quality)
            if (screen === 'inspect') view.render()
            return status
          },
          stats: () => view.stats(),
          projection: () => ({
            aspect: view.camera.aspect,
            fov: view.camera.fov,
            hands: view.hands.visible,
            scale: view.focus.scale,
          }),
        },
      })
    return world
  })
  .catch((e) => {
    const graphics = /WebGL|graphics context/i.test(String(e?.message))
    window.dispatchEvent(new CustomEvent('atx-load-failed', { detail: graphics }))
    return null
  })
// The one save from before there were lists, moved onto its own once the city
// is in and there is time for it.
const adopted = ready.then(async (world) => {
  const moved = world ? await saves.adopt(!spaces) : undefined
  if (moved && !loading) {
    if (screen === 'home') ui.home(role, input, friends?.label)
    else if (screen === 'saves') ui.saves()
  }
  return moved
})
// The browser took the graphics card away, usually for memory. The run itself
// is unharmed, so it can still be saved from the pause menu; only a new page
// can draw again, since a phone has let go of the city's own copies.
function graphicsLost() {
  trace?.write({ error: lostGraphics })
  blind = true
  if (screen === 'play' || screen === 'pause' || screen === 'map') play()
  else if (screen === 'home') ui.reload($('menu'))
}
// The run under way here, opened to a room just made from its pause menu.
async function offer() {
  const id = friends?.me
  if (!id || !paused || p().hp <= 0 || sim.state.won) return
  if (local !== id) {
    const next = await createSim(sim.world, [id], role)
    next.load(under(sim.save(), id))
    sim = next
    local = id
  }
  friends!.together?.own(sim)
}
// `entering`: only into a friend's run, never one of your own instead.
// Each run has its own order of skies. Under test it stays a clear day.
const newSkies = () => (debug || navigator.webdriver ? undefined : Math.floor(Math.random() * 1e6))
// And a city of its own (src/opening.ts). Under test it is the one it always
// was, unless the address names a deal.
const deal = () => (query.has('seed') ? Number(query.get('seed')) >>> 0 : debug || navigator.webdriver ? undefined : Math.floor(Math.random() * 2 ** 32))
const fresh = () => {
  let start = joinStart(cfg.start, deal())
  for (let i = 0; i < 9 && !query.has('seed') && cfg.opened && sceneOf(start) === cfg.opened; i++) start = joinStart(cfg.start, deal())
  return { start, horde: cfg.horde }
}
async function start(load = '', entering = false) {
  if (loading) return
  // After a death it is this run's checkpoint they were shown, wherever it lies.
  const ended = screen === 'result'
  if (load && friends?.together?.open()) return ui.toast('Leave the room first to play your own save')
  loading = true
  if (!prepared) {
    awaited = way(load)
    hold()
  }
  const world = await ready,
    moved = await adopted
  if (load === saves.former && moved) awaited = way((load = moved))
  // Someone still choosing begins once they are back on the menu.
  if (world && !entering && choosing.includes(screen)) wait.ready('Downtown is ready. Go back to begin.')
  while (world && !entering && choosing.includes(screen)) await new Promise((done) => setTimeout(done, 80))
  wait.hide()
  loading = false
  $('toast').hidden = true
  if (!world) {
    if (screen === 'saves') ui.saves()
    else ui.home(role, input, friends?.label)
    return
  }
  // A run someone else is playing is joined, not started, and after a death in
  // a shared run you come back beside the others.
  const together = party(),
    team = friends?.me ? [friends.me] : ids
  if (!load && !entering && together?.rejoin(local)) {
    play()
    return
  }
  const run = !load && together?.open()
  if (entering && !run) {
    if (screen === 'friends') friends?.panel()
    return
  }
  // The controls, for whoever has never played (src/goals.ts).
  const first = (!load || load === auto) && (query.has('teach') || (!debug && ui.first()))
  ui.teach(first, debug)
  if (together && run) {
    local = team[0]
    const setup = setupOf(sim.state)
    if (sim.state.tick || !p() || p().role !== role || setup.start !== run.setup.start || setup.horde !== run.setup.horde)
      sim = await createSim(world, team, role, run.setup)
    if (!debug) beginAt(sim.state, usualHour)
    keeper.begin()
    together.follow(sim, run)
    friends?.follow(run.id)
    ui.setTarget(sim, undefined)
    // What stands on the screen first is the run as it is, at its own hour. If
    // no word of it comes, they are let in all the same.
    loading = true
    for (const late = performance.now() + 2500; !together.heard && performance.now() < late; ) await new Promise((done) => setTimeout(done, 30))
    loading = false
    play()
    return
  }
  if (load) {
    try {
      const own = load === auto ? keeper.text(ended) : undefined,
        snapshot = own === undefined ? await saves.take(load) : await saves.open(own)
      if (!snapshot) throw new Error()
      const next = await createSim(world, team, role)
      const id = friends ? team[0] : local
      next.load(friends ? under(snapshot, id) : snapshot)
      local = next.state.players[id] ? id : Object.keys(next.state.players)[0]
      if (!next.state.players[local]) throw new Error()
      // Friends from the evening it was saved aren't in it any more. What they
      // had is, for when they join.
      if ((friends || next.state.saver) && !debug) for (const other of Object.keys(next.state.players)) if (other !== local) next.leave(other)
      delete next.state.saver
      sim = next
      keeper.begin(own)
      sim.state.skies ??= newSkies()
      // One from before runs had a pace gets one here. They all have the same
      // seed, so its number is its own.
      const number = Math.floor(Math.random() * 2 ** 32)
      if (!debug) sim.state.pace ??= newPace(number, sim.state.tick)
      if (load === auto && !debug) again(sim.state, number, ended)
      // The clock of that run, for as long as it is played.
      lend('hour', next.state.secondsPerHour)
    } catch {
      // A checkpoint that can't be read is not left standing before the saves.
      if (load === auto)
        try {
          saves.drop(auto)
        } catch {
          /* no storage */
        }
      // The menu as it was before the wait.
      if (screen === 'home') ui.home(role, input, friends?.label)
      else if (screen === 'saves') ui.saves()
      ui.toast(load === auto ? 'Could not read this checkpoint' : 'Could not read this save')
      return
    }
  } else {
    local = team[0]
    const { tick, saved, setup } = sim.state
    // One that was kept is over, even without a step: the next would go by its
    // name, and into its place.
    if (tick || saved || !p() || p().role !== role || setup?.start !== cfg.start || setup?.horde !== cfg.horde)
      sim = await createSim(world, team, role, fresh())
    keeper.begin()
    choose('hour')
    sim.state.secondsPerHour = cfg.hour
    sim.state.skies = newSkies()
    // At dusk. Under test it is morning, as it always was.
    if (!debug) beginAt(sim.state, usualHour)
    // Twenty seconds to find the controls before anyone turns round: once, and
    // not in a room, where someone else may know them well. A run left before
    // its first step, and not kept, is the one begun now.
    delete sim.state.truce
    if (sim.state.deal !== undefined && !debug) {
      cfg.opened = sceneOf(joinStart(cfg.start, sim.state.deal))
      persist()
    }
    if (first && !cfg.begun && !friends?.me && (together?.alone ?? true)) {
      easeIn(sim)
      if (!debug) {
        cfg.begun = true
        persist()
      }
    }
  }
  together?.own(sim)
  ui.setTarget(sim, undefined)
  play()
  // Continue leads here with a single press, and nobody else is in it.
  if (load === auto && sim.state.guests?.length) ui.toast('On your own now. Your friends can still join.')
}
document.addEventListener('click', (e) => {
  const at = e.target as Element,
    // The whole row of a key is there to be pressed.
    b = at.closest('button') ?? at.closest('.row')?.querySelector<HTMLButtonElement>('[data-bind]')
  if (!b || b.closest('#touch') || b.dataset.talk !== undefined) return
  sound.start()
  sound.ui(b.id === 'back' ? 'back' : b.id === 'play' || b.dataset.save ? 'start' : 'select')
  if (b.dataset.friends) {
    if (!loading) friends?.act(b.dataset.friends, b.dataset.id)
    return
  }
  if (b.dataset.save) {
    void start(b.dataset.save)
    return
  }
  if (loading && (b.dataset.over || b.dataset.drop)) return
  if (b.dataset.over) {
    void save(b.dataset.over)
    return
  }
  if (b.dataset.drop) {
    // Once to ask, and again to do it.
    if (b.dataset.sure === undefined) {
      b.dataset.sure = ''
      b.textContent = 'Sure?'
      return
    }
    try {
      saves.drop(b.dataset.drop)
    } catch {
      ui.toast('No storage available')
    }
    ui.saves()
    return
  }
  if (b.dataset.role) {
    role = b.dataset.role as Role
    cfg.role = role
    persist()
    menu('back')
    return
  }
  if (b.dataset.start || b.dataset.horde) {
    if (b.dataset.start) cfg.start = b.dataset.start
    if (b.dataset.horde) cfg.horde = b.dataset.horde
    persist()
    menu('back')
    return
  }
  if (b.dataset.bind) {
    // One waits at a time.
    for (const was of document.querySelectorAll<HTMLElement>('.waiting')) {
      was.textContent = key(was.dataset.bind!)
      was.classList.remove('waiting')
    }
    input.remap = b.dataset.bind
    b.classList.add('waiting')
    b.textContent = 'Press key'
    return
  }
  if (b.dataset.district) {
    ui.setTarget(sim, sim.state.sectors[+b.dataset.district])
    play()
    return
  }
  switch (b.id) {
    case 'mapNear':
    case 'mapFar':
      // These buttons adjust the current map in place.
      break
    case 'sound':
      cfg.volume = !cfg.volume
      persist()
      sound.mute(!cfg.volume)
      ui.soundShown()
      break
    case 'full':
      if (document.fullscreenElement) void document.exitFullscreen()
      else if (document.documentElement.requestFullscreen)
        document.documentElement.requestFullscreen().catch(() => ui.toast('Fullscreen unavailable'))
      else ui.toast('Fullscreen unavailable')
      break
    case 'play':
      void start()
      break
    case 'resume':
      play()
      break
    case 'save':
      void save()
      break
    case 'reset':
      cfg.keys = { ...defaults }
      input.remap = ''
      persist()
      menu('controls')
      $('reset').focus({ preventScroll: true })
      break
    default:
      if (b.id) menu(b.id)
  }
})
document.addEventListener('input', (e) => {
  const id = (e.target as HTMLElement).id
  if (id === 'sfx' || id === 'music') sound.volumes(cfg.sfx, cfg.music)
})
document.addEventListener('change', (e) => {
  const { id } = e.target as HTMLElement
  if (id === 'hour' && sim && !sim.puppet) sim.setClock(cfg.hour)
  if (id === 'mute') {
    sound.mute(!cfg.volume)
    ui.soundShown()
  }
  if (id === 'steady' || id === 'speakers') sound.prefer(cfg.steady, cfg.speakers)
})
// A hidden page stops, and a run shared from it with it: someone else takes it.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) void leaving()
  party()?.hidden(document.hidden)
  sound.hide(document.hidden)
})
addEventListener('pagehide', () => void leaving())
// A page that is loaded again may be up before the one it follows has written its last.
addEventListener('storage', (e) => {
  if (e.key === auto) found()
})
spaces?.wire({
  leaving,
  pause: () => {
    if (screen === 'play') menu('pause')
  },
  role: () => role,
  // Someone arriving while others play goes straight into their run.
  joinable: () => {
    if (screen === 'home' && prepared && !loading) void start()
  },
})
requestAnimationFrame(frame)
