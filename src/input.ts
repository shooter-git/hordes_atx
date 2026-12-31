import type { ZoomStep } from './focus'
import { bars } from './glyphs'
import { asked, offered } from './lamp'
import { stops } from './balloonKits'
import { arc, openCraft, reachOf } from './openCraft'
import { slowClock, usualClock } from './opening'
import type { Command, Player, Vehicle } from './sim'
import { store } from './store'
export const $ = (s: string) => document.querySelector<HTMLElement>('#' + s)!
export const defaults: Record<string, string> = {
  forward: 'KeyW',
  back: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  use: 'KeyE',
  reload: 'KeyR',
  sprint: 'ShiftLeft',
  jump: 'Space',
  cycle: 'KeyQ',
  map: 'KeyM',
  pause: 'Escape',
  fire: 'KeyF',
  aim: 'KeyC',
  shove: 'KeyV',
  turn: 'KeyT',
  horn: 'KeyH',
  lamp: 'KeyG',
  goggles: 'KeyN',
  // In the aircraft: the next payload on the Fire trigger.
  arm: 'KeyX',
  // Held: everything the quiet interface leaves out.
  status: 'Tab',
  // Held, with voice chat on (src/friends).
  talk: 'KeyB',
}
export const mobile = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0
export const qualityNames = ['Low', 'Medium', 'High', 'Ultra']
export const cfg = {
  keys: { ...defaults },
  sensitivity: 1,
  deadzone: 0.17,
  // Pulling back looks up, as an aircraft's stick does. A finger dragging the
  // view is neither, and always takes the street along with it.
  invertPad: false,
  invertMouse: false,
  quality: mobile ? 0 : 1,
  volume: true,
  sfx: 0.8,
  music: 0.6,
  voices: 0.8,
  // Songs one after another, and sound for loudspeakers (Sound.prefer).
  steady: false,
  speakers: false,
  adaptive: true,
  // How much light the night and dark rooms keep, and a little of the rest.
  brightness: 1,
  // Seconds of play to a game hour (src/opening.ts).
  hour: usualClock,
  // Saved by a game with that clock. Without this, half an hour may only be
  // what everyone had: any choice saved them all.
  quickened: true,
  // The camera's own movement: full, reduced or none (src/nerves.ts).
  shake: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.4 : 1,
  // New-game choices. Sleeping crowds beyond sight keep Outbreak affordable
  // on phones as well.
  start: 'congress',
  horde: 'outbreak',
  role: 'runner',
  // Panels only while they matter (src/quiet.ts); whether the controls have
  // been taught; and whether a first run has begun, for no other opens as
  // quietly.
  quiet: true,
  taught: false,
  begun: false,
  // What the last run opened on (src/opening.ts). The next opens on something else.
  opened: '',
  // What is not to be pointed out again: every lesson and hint (src/goals.ts)
  // they have had, or did by themselves, true by its name. The game before the
  // lessons kept `turn` and `horn` here in the same way, and opens this one too.
  learnt: {} as Record<string, boolean>,
}
// What an action without a key has for one. It is saved like any other: the
// game before this one stops at an action with nothing there.
const unset = 'Not set'
/** Whether an action has a key. A later one has none where its own was already taken. */
export const bound = (action: string) => !!cfg.keys[action] && cfg.keys[action] !== unset
export function loadPrefs() {
  try {
    const kept = JSON.parse(store.getItem('atx-prefs') || '{}') as Partial<typeof cfg>
    Object.assign(cfg, kept)
    // Once: whatever is saved from now on is saved with `quickened`.
    if (kept.hour === slowClock && !kept.quickened) cfg.hour = usualClock
    // Damaged: the usual ones.
    if (!cfg.keys || typeof cfg.keys !== 'object') cfg.keys = {}
    // A list of names, as a trial of the lessons kept it, comes to the same.
    if ('learnt' in kept)
      cfg.learnt = Object.fromEntries(
        Object.entries((kept.learnt ?? {}) as Record<string, unknown>).flatMap(([k, v]) => (v === true ? [[k, v]] : typeof v === 'string' ? [[v, true]] : []))
      )
    // Choices from before the controls were taught: whoever made them has played.
    if (Object.keys(kept).length && !('taught' in kept)) cfg.taught = true
    // Saved bindings predate later actions; add those on their default keys
    // when the key is still free.
    for (const [k, code] of Object.entries(defaults))
      if (!bound(k)) cfg.keys[k] = Object.values(cfg.keys).includes(code) ? unset : code
  } catch {
    /* private storage */
  }
}
loadPrefs()
// What one run has changed for itself, a phone's lightest settings after a run
// was cut short or the clock of a save, with the player's own choice, which is
// the one that is kept.
type Lent = 'quality' | 'hour'
const own: Partial<Record<Lent, number>> = {}
/** Sets one for now, without choosing it for them. */
export function lend(what: Lent, value: number) {
  own[what] ??= cfg[what]
  cfg[what] = value
}
/** The one they choose, or their own again. */
export function choose(what: Lent, value = own[what] ?? cfg[what]) {
  delete own[what]
  cfg[what] = value
}
export function persist() {
  try {
    store.setItem('atx-prefs', JSON.stringify({ ...cfg, ...own }))
  } catch {
    /* ephemeral preferences */
  }
}
// A turn-around takes a quarter of a second: long enough to see which way it
// went. For someone who asked their device for less movement it is one step.
const turnSteps = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 14
const eased = (step: number) => (1 - Math.cos((Math.PI * step) / turnSteps)) / 2
const swept = (step: number) => Math.PI * (eased(step + 1) - eased(step))
// A thumb's stick at the wheel: nothing within a tenth of the middle, and for
// steering a gentle start. `turnIn` is the most it moves in one step.
const rested = (a: number) => (Math.sign(a) * Math.max(0, Math.abs(a) - 0.1)) / 0.9
const thumbed = (a: number) => Math.sign(a) * Math.abs(rested(a)) ** 1.5
const turnIn = 1 / 12
/** What a player has been told or has done once is not pointed out to them again. */
export function learn(what: string) {
  if (cfg.learnt[what]) return
  cfg.learnt = { ...cfg.learnt, [what]: true }
  persist()
}
const movement = new Set(['forward', 'back', 'left', 'right', 'sprint'])
// What stands on the keys whose code says something else.
const caps: Record<string, string> = {
  ShiftLeft: 'Shift', ShiftRight: 'Right Shift', CapsLock: 'Caps Lock', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'", Comma: ',', Period: '.',
  Slash: '/', Backslash: '\\', Minus: '-', Equal: '=', Backquote: '`', NumpadAdd: 'Num +', NumpadSubtract: 'Num -', NumpadMultiply: 'Num *', NumpadDivide: 'Num /', NumpadDecimal: 'Num .',
  NumpadEnter: 'Num Enter', PageUp: 'Page Up', PageDown: 'Page Down',
}
const name = (code: string) => caps[code] ?? code.replace(/^(Key|Digit|Arrow)/, '').replace(/^Numpad(?=\d)/, 'Num ')
/** The key an action is on, or the words for none. */
export const key = (s: string) => name(cfg.keys[s] ?? unset)
/** The key it is on, if any. */
export const keyIf = (s: string) => (bound(s) ? key(s) : undefined)
export class Input {
  // A host frame can relay gamepads and turn pointer lock off.
  static gamepads = (): readonly (Gamepad | null)[] => navigator.getGamepads?.() ?? []
  static pointerLock = true
  magnification = 1
  canZoom = false
  zoomStep: ZoomStep = 0
  private lastScroll = -Infinity
  yaw = 0
  pitch = 0
  private low = -1.47
  private high = 1.47
  active = false
  touch = mobile
  pad = false
  /** There is a mouse or a keyboard, whatever else there is: the keys are worth showing. */
  desk = matchMedia('(any-pointer:fine)').matches
  remap = ''
  /** Told of the action that gave its key up to another: it has the other's now, or none. */
  moved = (_action: string) => {}
  private held = new Set<string>()
  // Keys whose press was the game's own, not the browser's, and the arrow held
  // since it was pressed in a menu.
  private taken = new Set<string>()
  private going = ''
  private edges: Command = {}
  /** The pad's own button to talk to friends: down on its D-pad, when that isn't the zoom. */
  talk = false
  private btn: boolean[] = []
  private sx = 0
  private sz = 0
  // How far a thumb has the wheel round, on its way to where it asks for.
  private wheel = 0
  private stickPointer = -1
  private presses = new Map<number, string>()
  // When a finger last touched or left the screen.
  private touched = -Infinity
  // A thumb held on Fire also steers as it slides, so a phone player can
  // turn onto a target while shooting with only two thumbs.
  private fireDrag = new Map<number, { x: number; y: number }>()
  private drag = -1
  private dragX = 0
  private dragY = 0
  private aim = false
  // Strapped into an open craft: power has a control of its own, and the
  // view keeps to what a turned head and shoulders can see.
  open = false
  // A pilot under a wing has the controls in hand, the gun holstered.
  private flying = false
  // How far they can turn their head and shoulders, and where a craft whose
  // view does not start straight ahead now points.
  reach = arc
  heading?: number
  // A thumb on Power also banks as it slides to either side.
  private lever = -1
  private leverX = 0
  // The lamp or the goggles, or whichever of the two the one button of a touch
  // screen now offers; and when the last such press was, or the picture could
  // be made to flicker.
  private wish?: 'lamp' | 'goggles' | 'offered'
  private wished = -Infinity
  /** Told of a press on the lamp where it always burns. */
  indoors = () => {}
  // A quick turn-around asked for, and one under way: how many steps of it
  // are done, and to which side.
  private about = false
  private spin = { step: 0, side: 0 }
  // B held since it was pressed in play, not since it closed a menu.
  private blow = false
  // The last quick tap on the view: two of them turn a player around.
  private tapped = { t: -Infinity, x: 0, y: 0 }
  private touchdown = { t: 0, x: 0, y: 0 }
  private vehicle = ''
  private room = ''
  private roof = ''
  /** The pointer is the game's: it was given, and the game has not let go of it since. */
  private grip = false
  /** Wanted back while the browser was still letting go of it. */
  private again = false
  constructor(
    private menu: (s: string) => void,
    /** False for a key that is the browser's own to act on. `keys`: from a keyboard. */
    private nav: (k: string, keys?: boolean) => boolean | void
  ) {
    const tap = (s: string) => {
      if (s === 'pause' || s === 'map') {
        this.menu(s)
        return
      }
      if (!this.active) return
      if (s === 'use' || s === 'jump' || s === 'fire' || s === 'shove') this.edges[s] = true
      if (s === 'cycle') this.edges.cycle = 1
      if (s === 'turn') {
        this.about = true
        return
      }
      if (s === 'arm') {
        this.edges.arm = 1
        return
      }
      if (s === 'lamp' || s === 'goggles' || s === 'offered') {
        this.want(s)
        return
      }
      this.held.add(s)
    }
    const action = (code: string) => Object.keys(cfg.keys).find((k) => cfg.keys[k] === code) ?? ''
    window.addEventListener('keydown', (e) => {
      // Alt by itself would open the browser's own menu on Windows, and pause.
      if (this.active && e.key === 'Alt') e.preventDefault()
      if (e.ctrlKey || e.metaKey || e.altKey) return
      // A key held down is sent again and again, and the browser would act on
      // each: Tab goes from one thing to the next and at last out of the page,
      // which pauses. It gets what its press got, and an arrow goes on in a menu.
      if (e.repeat) {
        const on = !this.active && this.going === e.code
        if (on ? this.nav(e.code, true) !== false : this.active || this.taken.has(e.code)) e.preventDefault()
        return
      }
      if (e.code) this.desk = true
      if (this.remap) {
        e.preventDefault()
        // Out of it again. Pause alone can have Escape.
        if (e.code === 'Escape' && this.remap !== 'pause') {
          this.remap = ''
          this.menu('controls')
          return
        }
        const old = action(e.code)
        // The two change places; one that had no key leaves the other without.
        if (old) cfg.keys[old] = cfg.keys[this.remap] ?? unset
        cfg.keys[this.remap] = e.code
        const gave = old !== this.remap && old
        this.remap = ''
        persist()
        this.menu('controls')
        if (gave) this.moved(gave)
        return
      }
      if (!this.active) {
        if (e.code === 'Escape' || action(e.code) === 'pause' || action(e.code) === 'map') {
          this.menu(action(e.code) === 'map' ? 'map' : 'pause')
          // Back in play: a map on Tab would also take the focus out of the page, which pauses.
          if (this.active) e.preventDefault()
          return
        }
        if (/^(Arrow(Up|Down|Left|Right)|Enter|Space)$/.test(e.code)) {
          if (e.code.startsWith('Arrow')) this.going = e.code
          if (this.nav(e.code, true) !== false) e.preventDefault()
        }
        return
      }
      e.preventDefault()
      const bound = action(e.code)
      // A physical + key may send Shift before Equal. Keep the touch
      // toggle latched until the chord resolves.
      if (this.aim && this.canZoom && bound === 'sprint' && e.code.startsWith('Shift')) {
        tap(bound)
        return
      }
      if (!bound && this.canZoom) {
        if (e.code === 'Equal' || e.code === 'NumpadAdd') {
          this.zoomStep = 1
          return
        }
        if (e.code === 'Minus' || e.code === 'NumpadSubtract') {
          this.zoomStep = -1
          return
        }
      }
      if (this.touch) this.aim = false
      this.touch = this.pad = false
      if (bound) tap(bound)
      else if (/^Digit[1-9]$/.test(e.code)) this.edges.slot = Number(e.code.at(-1)) - 1
    })
    window.addEventListener('keydown', (e) => {
      if (e.defaultPrevented) this.taken.add(e.code)
      else if (!e.repeat) this.taken.delete(e.code)
    })
    window.addEventListener('keyup', (e) => {
      if (this.active && e.key === 'Alt') e.preventDefault()
      this.held.delete(action(e.code))
      this.taken.delete(e.code)
      if (this.going === e.code) this.going = ''
    })
    const interrupt = () => {
      this.cancelControls()
      if (this.active) this.menu('pause')
    }
    window.addEventListener('blur', interrupt)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) interrupt()
    })
    document.addEventListener('pointerlockchange', () => {
      const { grip, again } = this
      this.grip = this.again = false
      if (document.pointerLockElement) {
        // Given after a menu has opened: a menu wants it free.
        if (this.active) this.grip = true
        else document.exitPointerLock?.()
        return
      }
      if (!this.active || this.touch || this.pad) return
      // The word of it comes late, once or twice. What the game let go of for a
      // menu that is shut again already is no wish to pause.
      if (grip) this.menu('pause')
      else if (again) this.lock()
    })
    document.addEventListener('contextmenu', (e) => e.preventDefault())
    const touch = $('touch')
    const mouseDown = (e: MouseEvent) => {
      if (this.active) {
        // Mobile browsers synthesize a compatibility mouse click after a
        // still tap. Chromium marks it; Safari does not, so also ignore any
        // mouse press that follows a touch within a second.
        if (
          (e as MouseEvent & { sourceCapabilities?: { firesTouchEvents: boolean } }).sourceCapabilities
            ?.firesTouchEvents ||
          performance.now() - this.touched < 1000
        )
          return
        if (this.touch) this.cancelControls()
        this.pad = this.touch = false
        this.lock()
        tap(e.button === 2 ? 'aim' : 'fire')
      }
    }
    $('world').addEventListener('mousedown', mouseDown)
    touch.addEventListener('mousedown', (e) => {
      if (e.target === touch) mouseDown(e)
    })
    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') this.desk = true
    })
    window.addEventListener('mouseup', (e) => this.held.delete(e.button === 2 ? 'aim' : 'fire'))
    window.addEventListener('touchend', () => (this.touched = performance.now()), { passive: true })
    window.addEventListener('mousemove', (e) => {
      if (this.active && (document.pointerLockElement || e.buttons) && !this.touch)
        this.look(e.movementX, cfg.invertMouse ? -e.movementY : e.movementY, 0.0021)
    })
    window.addEventListener('wheel', (e) => {
      if (!this.active || !e.deltaY) return
      if (this.canZoom) {
        if (e.timeStamp - this.lastScroll > 110) {
          this.zoomStep = e.deltaY < 0 ? 1 : -1
          this.lastScroll = e.timeStamp
        }
      } else this.edges.cycle = Math.sign(e.deltaY)
    })
    touch.innerHTML =
      '<div id="stick"><div id="nub"></div></div>' +
      [
        ['fire', 'Fire', '5%', '27%'],
        ['aim', 'Aim', '16%', '16%'],
        ['use', 'Use', '5%', '49%'],
        ['reload', 'Reload', '14%', '43%'],
        ['shove', 'Shove', '24%', '44%'],
        ['cycle', 'Swap', '23%', '28%'],
        ['power', 'Burn', '70%', '40%'],
        ['jump', 'Jump', '25%', '9%'],
        ['horn', 'Horn', '18%', '26%'],
        ['lamp', 'Lamp', '21%', '82%'],
        ['map', 'Map', '12%', '82%'],
        ['pause', bars, '3%', '82%'],
      ]
        .map(
          ([id, label, x, y]) =>
            '<button class="' +
            id +
            '" style="right:' +
            x +
            ';bottom:' +
            y +
            '" data-action="' +
            id +
            '">' +
            label +
            '</button>'
        )
        .join('')
    const step = document.createElement('button')
    step.id = 'zoom-step'
    step.type = 'button'
    step.hidden = true
    step.setAttribute('aria-label', 'Change zoom')
    step.textContent = 'Zoom'
    step.onpointerdown = (e) => {
      e.preventDefault()
      if (this.active && this.canZoom) {
        this.presses.set(e.pointerId, 'zoom-step')
        this.zoomStep = 'cycle'
      }
    }
    touch.querySelector?.('.pause')?.setAttribute('aria-label', 'Pause')
    touch.appendChild(step)
    const stick = $('stick')
    const move = (e: PointerEvent) => {
      const r = stick.getBoundingClientRect(),
        reach = touch.dataset?.driving === 'true' ? 52 : 40
      this.sx = Math.min(1, Math.max(-1, (e.clientX - r.left - 53) / reach))
      this.sz = Math.min(1, Math.max(-1, (r.top + 53 - e.clientY) / reach))
      $('nub').style.transform = 'translate(' + this.sx * 34 + 'px,' + -this.sz * 34 + 'px)'
    }
    stick.onpointerdown = (e) => {
      if (!this.active || this.stickPointer !== -1) return
      stick.setPointerCapture(e.pointerId)
      this.stickPointer = e.pointerId
      move(e)
    }
    stick.onpointermove = (e) => {
      if (this.active && this.stickPointer === e.pointerId && stick.hasPointerCapture(e.pointerId))
        move(e)
    }
    touch.onpointerdown = (e) => {
      if (!this.active || (e.target === touch && e.pointerType === 'mouse')) return
      if (e.pointerType === 'touch') e.preventDefault()
      const el = e.target as HTMLElement,
        s = el.dataset.action
      // A tap on the weapon panel switches: the next weapon on foot, the next
      // payload in the aircraft.
      const panel = $('ammo')?.getBoundingClientRect?.()
      if (el === touch && panel && e.clientX >= panel.left && e.clientX <= panel.right && e.clientY >= panel.top && e.clientY <= panel.bottom) {
        if (touch.dataset.driving === 'flying' || touch.dataset.driving === 'true' || touch.dataset.kits === 'true') this.edges.arm = 1
        else this.edges.cycle = 1
        return
      }
      if (el === touch) {
        this.drag = e.pointerId
        this.dragX = e.clientX
        this.dragY = e.clientY
        this.touchdown = { t: performance.now(), x: e.clientX, y: e.clientY }
        touch.setPointerCapture(e.pointerId)
      }
      if (s) {
        el.setPointerCapture(e.pointerId)
        this.presses.set(e.pointerId, s)
        if (s === 'fire') this.fireDrag.set(e.pointerId, { x: e.clientX, y: e.clientY })
        if (s === 'power') {
          this.lever = e.pointerId
          this.leverX = e.clientX
        }
        if (s === 'aim') this.aim = !this.aim
        else tap(s === 'lamp' ? 'offered' : s)
      }
    }
    // A held finger, on Fire or dragging to look, otherwise brings up iOS's
    // text magnifier over the game. Claiming the touch stops it; pointer
    // events still arrive.
    touch.addEventListener('touchstart', (e) => e.cancelable && e.preventDefault(), { passive: false })
    touch.onpointermove = (e) => {
      const held = this.fireDrag.get(e.pointerId)
      if (held && this.active) {
        this.look(e.clientX - held.x, e.clientY - held.y, 0.005)
        held.x = e.clientX
        held.y = e.clientY
        return
      }
      if (e.pointerId === this.lever && this.active) {
        this.sx = Math.min(1, Math.max(-1, (e.clientX - this.leverX) / 44))
        ;(e.target as HTMLElement).style?.setProperty('--slide', this.sx.toFixed(2))
        return
      }
      if (this.drag !== e.pointerId || !this.active) return
      // Touch pointers can report zero movementX/Y while crossing the screen.
      this.look(e.clientX - this.dragX, e.clientY - this.dragY, 0.005)
      this.dragX = e.clientX
      this.dragY = e.clientY
    }
    // Capture can be lost before a button receives pointerup. Match by ID
    // even when the OS retargets the event to the document during rotation.
    const release = (e: PointerEvent) => {
      if (e.pointerId === this.stickPointer) this.centerStick()
      if (e.pointerId === this.drag) {
        this.drag = -1
        if (e.type === 'pointerup') this.doubleTap(e.clientX, e.clientY)
      }
      this.fireDrag.delete(e.pointerId)
      if (e.pointerId === this.lever) this.dropLever()
      const s = this.presses.get(e.pointerId)
      if (!s) return
      this.presses.delete(e.pointerId)
      for (const pressed of this.presses.values()) if (pressed === s) return
      this.held.delete(s)
      // Capture can also end on a completed quick tap. Only an explicit
      // cancellation discards the pending action before its simulation tick.
      if (e.type !== 'pointercancel') return
      if (s === 'aim') this.aim = false
      if (s === 'zoom-step') this.zoomStep = 0
      if (s === 'lamp') this.wish = undefined
      if (s === 'jump' || s === 'fire' || s === 'use' || s === 'cycle' || s === 'shove') delete this.edges[s]
    }
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
      window.addEventListener(name, release, true)
    window.addEventListener('orientationchange', () => this.cancelControls())
    window.addEventListener(
      'touchstart',
      () => {
        this.touched = performance.now()
        this.touch = true
        if (document.pointerLockElement) document.exitPointerLock?.()
        this.pad = false
      },
      { passive: true }
    )
  }
  /** Lets go of the pointer for a menu. */
  free() {
    this.active = false
    this.grip = this.again = false
    document.exitPointerLock?.()
  }
  lock() {
    if (!Input.pointerLock || this.touch || this.pad) return
    if (document.pointerLockElement) {
      this.again = !this.grip
      return
    }
    try {
      $('world')
        .requestPointerLock?.()
        ?.catch(() => {})
    } catch {
      /* drag aiming */
    }
  }
  private want(what: 'lamp' | 'goggles' | 'offered') {
    const now = performance.now()
    if (now - this.wished < 350) return
    this.wished = now
    this.wish = what
  }
  look(x: number, y: number, gain: number) {
    const focus = this.aim || this.held.has('aim') || this.btn[6]
    const k = gain * cfg.sensitivity * Math.min(focus ? 0.45 : 1, 1 / this.magnification)
    this.yaw += x * k
    this.pitch = Math.min(this.high, Math.max(this.low, this.pitch - y * k))
  }
  // Two quick taps on the view, where nothing is, turn a player around. A
  // swipe, or a finger resting there, is neither of them.
  private doubleTap(x: number, y: number) {
    const now = performance.now(),
      near = (a: { x: number; y: number }, r: number) => Math.hypot(a.x - x, a.y - y) < r
    if (now - this.touchdown.t > 220 || !near(this.touchdown, 14)) {
      this.tapped.t = -Infinity
      return
    }
    const second = now - this.tapped.t < 380 && near(this.tapped, 70)
    this.tapped = { t: second ? -Infinity : now, x, y }
    if (second) this.about = true
  }
  private dropLever() {
    this.lever = -1
    // The stick keeps what a second thumb holds on it.
    if (this.stickPointer === -1) this.sx = 0
    $('touch').querySelector?.<HTMLElement>('.power')?.style?.setProperty('--slide', '0')
  }
  /** Before each command: the craft the player rides, if any. */
  aboard(v?: Vehicle, gun = false) {
    // The gun on a balloon's rim has stops: the view meets them with it.
    this.low = gun ? stops.down : -1.47
    this.high = gun ? stops.up : 1.47
    this.pitch = Math.min(this.high, Math.max(this.low, this.pitch))
    this.open = openCraft(v)
    // Aim is a switch on touch: put it back as the gun goes away, or the next
    // tap would only turn it off.
    const flying = !!v?.wing && !v.wing.gun
    if (flying && !this.flying) this.aim = false
    this.flying = flying
    this.reach = reachOf(v)
    this.heading = v?.bag ? v.yaw : undefined
  }
  /** The craft came round by this much under a held sight: stay on the target. */
  turned(by: number) {
    this.yaw = Math.max(-this.reach, Math.min(this.reach, this.yaw - by))
  }
  /** Held to see the whole interface: Tab, or D-pad left. */
  get status() {
    return this.held.has('status') || !!this.btn[14]
  }
  /** Keeping their sight on something. */
  get holding() {
    return this.aim || this.held.has('aim') || this.held.has('fire') || !!this.btn[6] || !!this.btn[7]
  }
  /** The vehicle a passenger sits in came round: their view goes with it. */
  carried(by: number) {
    this.yaw += by
  }
  private centerStick() {
    this.stickPointer = -1
    this.sx = this.sz = 0
    $('nub').style.transform = ''
  }
  private cancelControls(keepMovement = false) {
    if (keepMovement) {
      for (const action of this.held) if (!movement.has(action)) this.held.delete(action)
    } else {
      this.centerStick()
      this.dropLever()
      this.drag = -1
      this.held.clear()
    }
    this.presses.clear()
    this.fireDrag.clear()
    this.edges = {}
    this.about = false
    this.wish = undefined
    this.spin.side = 0
    this.aim = false
    this.zoomStep = 0
    this.lastScroll = -Infinity
  }
  reset(p: Player, keepMovement = false) {
    // Door and seat transitions realign the view. A held key or stationary
    // stick may not send another event until the player releases it.
    this.cancelControls(keepMovement)
    this.magnification = 1
    this.canZoom = false
    this.vehicle = p.vehicle || p.seat || ''
    this.room = p.inside
    this.roof = p.roof
    this.yaw = !p.vehicle ? p.yaw : this.heading === undefined ? 0 : p.yaw - this.heading
    this.pitch = p.pitch
  }
  poll() {
    const gp = Array.from(Input.gamepads()).find((g) => g?.connected)
    if (!gp) {
      this.pad = this.blow = this.talk = false
      this.btn = []
      return [0, 0, 0, 0]
    }
    const buttons = gp.buttons.map((b) => b.pressed || b.value > 0.4)
    const axes = gp.axes.map(
      (a) => (Math.sign(a) * Math.max(0, Math.abs(a) - cfg.deadzone)) / (1 - cfg.deadzone)
    )
    // Keep the touch toggle available during stick drift or a D-pad adjustment.
    const takeover = !this.aim || buttons.some((down, i) => down && i !== 12 && i !== 13)
    if (takeover && (axes.some(Boolean) || buttons.some(Boolean))) {
      this.pad = true
      this.aim = false
      this.touch = false
    }
    const press = (i: number) => buttons[i] && !this.btn[i]
    this.blow = buttons[1] && (this.blow || (this.active && press(1)))
    this.talk = !!buttons[13] && (this.talk || (this.active && !this.canZoom && press(13)))
    // B goes back in a menu. In play it turns a player around and is a driver's
    // horn, and Start alone pauses.
    if (press(9) || (press(1) && !this.active)) this.menu('pause')
    else if (press(8)) this.menu('map')
    else if (this.active) {
      if (this.canZoom && (press(12) || press(13))) this.zoomStep = buttons[12] ? 1 : -1
      if (press(0)) this.edges.jump = true
      if (press(2)) this.edges.use = true
      if (press(11)) this.edges.shove = true
      // RB is the throttle in an open craft, so LB alone goes round the gear.
      if (press(4) || (press(5) && !this.open)) this.edges.cycle = press(4) && !this.open ? -1 : 1
      // Aboard, right goes round the kits, so up does what the touch button does.
      if (press(15)) {
        if (this.vehicle) this.edges.arm = 1
        else this.want('goggles')
      }
      if (press(12) && !this.canZoom) this.want(this.vehicle ? 'offered' : 'lamp')
      if (press(1)) this.about = true
    } else {
      if (press(12) || press(13)) this.nav(press(12) ? 'ArrowUp' : 'ArrowDown')
      if (press(0)) this.nav('Enter')
      if (press(14) || press(15)) this.nav(press(14) ? 'ArrowLeft' : 'ArrowRight')
    }
    this.btn = buttons
    return axes
  }
  axes = [0, 0, 0, 0]
  command(p: Player): Command {
    if (this.vehicle !== (p.vehicle || p.seat || '') || this.room !== p.inside || this.roof !== p.roof) this.reset(p, true)
    const h = (s: string) => Number(this.held.has(s)),
      [x = 0, z = 0, u = 0, v = 0] = this.axes
    this.look(u, cfg.invertPad ? -v : v, 0.041)
    // At the wheel or in a harness the view belongs to the vehicle.
    if (this.about && !this.spin.side && !p.vehicle && !this.open) {
      this.spin = { step: 0, side: Math.sign(u || h('right') - h('left') + x + this.sx) || 1 }
      learn('turn')
    }
    this.about = false
    if (this.spin.side) this.yaw += this.spin.side * swept(this.spin.step++)
    if (this.spin.step >= turnSteps) this.spin.side = 0
    if (this.open) this.turned(0)
    // Six millimetres of thumb were full lock at once, and the view goes round
    // with the car. At the wheel a thumb has a centre to rest in, little to
    // begin with and all of it at the edge, a fifth of a second away.
    const driving = !!p.vehicle && !this.open,
      steer = driving ? thumbed(this.sx) : this.sx
    this.wheel = driving ? this.wheel + Math.min(turnIn, Math.max(-turnIn, steer - this.wheel)) : 0
    const e = this.edges
    this.edges = {}
    if (this.wish) {
      e.head = this.wish === 'offered' ? offered(p) : asked(p, this.wish)
      if (!e.head && this.wish === 'lamp') this.indoors()
      this.wish = undefined
    }
    return {
      yaw: this.yaw,
      pitch: this.pitch,
      forward: h('forward') - h('back') - z + (driving ? rested(this.sz) : this.sz),
      right: h('right') - h('left') + x + (driving ? this.wheel : this.sx),
      sprint: !!h('sprint') || this.btn[10] || this.sz > 0.85,
      fire: !!h('fire') || !!this.btn[7],
      aim: this.aim || !!h('aim') || !!this.btn[6],
      reload: !!h('reload') || !!this.btn[3],
      assist: this.pad || this.touch,
      power: !!h('power') || (this.open && !!this.btn[5]),
      brake: !!h('jump') || !!this.btn[0],
      // Use held down: helping a friend up.
      hold: !!h('use') || !!this.btn[2],
      horn: !!p.vehicle && (!!h('horn') || this.blow),
      // Aircraft sink: Shift or Q, a held Swap button, LB or a pressed left stick.
      descend: !!h('sprint') || !!h('cycle') || !!this.btn[4] || !!this.btn[10],
      ...e,
    }
  }
}
