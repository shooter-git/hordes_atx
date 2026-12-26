import type { ZoomStep } from './focus'
import { bars } from './glyphs'
import { stops } from './balloonKits'
import { arc, openCraft, reachOf } from './openCraft'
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
  // In the aircraft: the next payload on the Fire trigger.
  arm: 'KeyX',
}
export const mobile = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0
export const qualityNames = ['Low', 'Medium', 'High', 'Ultra']
export const cfg = {
  keys: { ...defaults },
  sensitivity: 1,
  deadzone: 0.17,
  quality: mobile ? 0 : 1,
  volume: true,
  sfx: 0.8,
  music: 0.6,
  adaptive: true,
  hour: 1800,
  // New-game choices. Sleeping crowds beyond sight keep Outbreak affordable
  // on phones as well.
  start: 'congress',
  horde: 'outbreak',
}
export function loadPrefs() {
  try {
    Object.assign(cfg, JSON.parse(store.getItem('atx-prefs') || '{}'))
    // Saved bindings predate later actions; add those on their default keys
    // when the key is still free.
    for (const [k, code] of Object.entries(defaults))
      if (!(k in cfg.keys) && !Object.values(cfg.keys).includes(code)) cfg.keys[k] = code
  } catch {
    /* private storage */
  }
}
loadPrefs()
export function persist() {
  try {
    store.setItem('atx-prefs', JSON.stringify(cfg))
  } catch {
    /* ephemeral preferences */
  }
}
const movement = new Set(['forward', 'back', 'left', 'right', 'sprint'])
const name = (code: string) => code.replace(/^(Key|Digit)/, '').replace('ShiftLeft', 'Shift')
export const key = (s: string) => name(cfg.keys[s])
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
  remap = ''
  private held = new Set<string>()
  private edges: Command = {}
  private btn: boolean[] = []
  private sx = 0
  private sz = 0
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
  private vehicle = ''
  private room = ''
  private roof = ''
  constructor(
    private menu: (s: string) => void,
    private nav: (k: string) => void
  ) {
    const tap = (s: string) => {
      if (s === 'pause' || s === 'map') {
        this.menu(s)
        return
      }
      if (!this.active) return
      if (s === 'use' || s === 'jump' || s === 'fire' || s === 'shove') this.edges[s] = true
      if (s === 'cycle') this.edges.cycle = 1
      if (s === 'arm') {
        this.edges.arm = 1
        return
      }
      this.held.add(s)
    }
    const action = (code: string) => Object.keys(cfg.keys).find((k) => cfg.keys[k] === code) ?? ''
    window.addEventListener('keydown', (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      if (this.remap) {
        e.preventDefault()
        const old = action(e.code)
        if (old) cfg.keys[old] = cfg.keys[this.remap]
        cfg.keys[this.remap] = e.code
        this.remap = ''
        persist()
        this.menu('controls')
        return
      }
      if (!this.active) {
        if (e.code === 'Escape' || action(e.code) === 'pause' || action(e.code) === 'map') {
          this.menu(action(e.code) === 'map' ? 'map' : 'pause')
          return
        }
        if (['ArrowUp', 'ArrowDown', 'Enter', 'Space'].includes(e.code)) {
          e.preventDefault()
          this.nav(e.code)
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
    window.addEventListener('keyup', (e) => this.held.delete(action(e.code)))
    const interrupt = () => {
      this.cancelControls()
      if (this.active) this.menu('pause')
    }
    window.addEventListener('blur', interrupt)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) interrupt()
    })
    document.addEventListener('pointerlockchange', () => {
      if (!document.pointerLockElement && this.active && !this.touch && !this.pad) this.menu('pause')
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
    window.addEventListener('mouseup', (e) => this.held.delete(e.button === 2 ? 'aim' : 'fire'))
    window.addEventListener('touchend', () => (this.touched = performance.now()), { passive: true })
    window.addEventListener('mousemove', (e) => {
      if (this.active && (document.pointerLockElement || e.buttons) && !this.touch)
        this.look(e.movementX, e.movementY, 0.0021)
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
      const r = stick.getBoundingClientRect()
      this.sx = Math.min(1, Math.max(-1, (e.clientX - r.left - 53) / 40))
      this.sz = Math.min(1, Math.max(-1, (r.top + 53 - e.clientY) / 40))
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
        else tap(s)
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
      if (e.pointerId === this.drag) this.drag = -1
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
  lock() {
    if (Input.pointerLock && !this.touch && !this.pad && !document.pointerLockElement)
      try {
        $('world')
          .requestPointerLock?.()
          ?.catch(() => {})
      } catch {
        /* drag aiming */
      }
  }
  look(x: number, y: number, gain: number) {
    const focus = this.aim || this.held.has('aim') || this.btn[6]
    const k = gain * cfg.sensitivity * Math.min(focus ? 0.45 : 1, 1 / this.magnification)
    this.yaw += x * k
    this.pitch = Math.min(this.high, Math.max(this.low, this.pitch - y * k))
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
      this.pad = false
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
    if (press(9) || press(1)) this.menu('pause')
    else if (press(8)) this.menu('map')
    else if (this.active) {
      if (this.canZoom && (press(12) || press(13))) this.zoomStep = buttons[12] ? 1 : -1
      if (press(0)) this.edges.jump = true
      if (press(2)) this.edges.use = true
      if (press(11)) this.edges.shove = true
      // RB is the throttle in an open craft, so LB alone goes round the gear.
      if (press(4) || (press(5) && !this.open)) this.edges.cycle = press(4) && !this.open ? -1 : 1
      if (press(15)) this.edges.arm = 1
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
    this.look(u, v, 0.041)
    if (this.open) this.turned(0)
    const e = this.edges
    this.edges = {}
    return {
      yaw: this.yaw,
      pitch: this.pitch,
      forward: h('forward') - h('back') - z + this.sz,
      right: h('right') - h('left') + x + this.sx,
      sprint: !!h('sprint') || this.btn[10] || this.sz > 0.85,
      fire: !!h('fire') || !!this.btn[7],
      aim: this.aim || !!h('aim') || !!this.btn[6],
      reload: !!h('reload') || !!this.btn[3],
      assist: this.pad || this.touch,
      power: !!h('power') || (this.open && !!this.btn[5]),
      brake: !!h('jump') || !!this.btn[0],
      // Use held down: helping a friend up.
      hold: !!h('use') || !!this.btn[2],
      // Aircraft sink: Shift or Q, a held Swap button, LB or a pressed left stick.
      descend: !!h('sprint') || !!h('cycle') || !!this.btn[4] || !!this.btn[10],
      ...e,
    }
  }
}
