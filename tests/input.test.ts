import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import type { Player, Vehicle } from '../src/sim'

// Only the browser event surface used by Input. Exercise the actual key and
// stick handlers without a canvas, asset loading or a running render loop.
async function controls(t: TestContext) {
  const win = new EventTarget()
  const stick = {
    setPointerCapture() {},
    getBoundingClientRect: () => ({ left: 0, top: 0 }),
    onpointerdown: (_event: { pointerId: number; clientX: number; clientY: number }) => {},
    hasPointerCapture: () => true,
    onpointermove: (_event: { pointerId: number; clientX: number; clientY: number }) => {},
  }
  const elements: Record<string, unknown> = {
    '#world': new EventTarget(),
    '#touch': Object.assign(new EventTarget(), { appendChild() {} }),
    '#stick': stick,
    '#nub': { style: {} },
  }
  const doc = Object.assign(new EventTarget(), {
    querySelector: (s: string) => elements[s],
    createElement: () => ({ setAttribute() {} }),
  })
  for (const [key, value] of Object.entries({
    window: win,
    document: doc,
    navigator: { maxTouchPoints: 0 },
    matchMedia: () => ({ matches: false }),
    localStorage: { getItem: () => null, setItem: () => {} },
  })) {
    const before = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable: true, value })
    t.after(() => {
      if (before) Object.defineProperty(globalThis, key, before)
      else Reflect.deleteProperty(globalThis, key)
    })
  }
  const { Input, cfg, defaults } = await import('../src/input')
  const input = new Input(
    () => {},
    () => {}
  )
  t.after(() => {
    cfg.keys = { ...defaults }
  })
  const p = { yaw: 0.2, pitch: 0.05, vehicle: '', inside: '', roof: '' } as Player
  input.reset(p)
  input.active = true
  function key(code: string, down = true, repeat = false) {
    win.dispatchEvent(Object.assign(new Event(down ? 'keydown' : 'keyup'), { code, repeat }))
  }
  function wheel(timeStamp: number, deltaY: number) {
    const event = Object.assign(new Event('wheel'), { deltaY })
    Object.defineProperty(event, 'timeStamp', { value: timeStamp })
    win.dispatchEvent(event)
    const step = input.zoomStep
    input.zoomStep = 0
    return step
  }
  function press(action: string, pointerId = 4) {
    win.dispatchEvent(new Event('touchstart'))
    const surface = elements['#touch'] as HTMLElement
    surface.onpointerdown?.({
      target: { dataset: { action }, setPointerCapture() {} },
      pointerType: 'touch',
      pointerId,
      preventDefault() {},
    } as unknown as PointerEvent)
  }
  function release(pointerId: number, type = 'pointerup') {
    win.dispatchEvent(Object.assign(new Event(type), { pointerId }))
  }
  function tapAim() {
    press('aim')
    release(4)
  }
  const world = elements['#world'] as EventTarget
  return { p, input, key, stick, cfg, wheel, tapAim, press, release, win, doc, world }
}

test('explicit number bindings override quick slots and unbound digits still select gear', async (t) => {
  const { input, key, p, cfg } = await controls(t)
  input.active = false
  input.remap = 'use'
  key('Digit1')
  key('Digit1', false)
  assert.equal(cfg.keys.use, 'Digit1')
  input.active = true
  key('Digit1')
  const cmd = input.command(p)
  assert.ok(cmd.use)
  assert.equal(cmd.slot, undefined)
  assert.equal(input.command(p).use, undefined)
  key('Digit1', false)
  key('Digit2')
  assert.equal(input.command(p).slot, 1)
})

test('held movement survives lobby, roof and vehicle transitions until release', async (t) => {
  const { input, key, p } = await controls(t)
  key('KeyW')
  key('ShiftLeft')
  key('KeyA')
  key('KeyE')
  const start = input.command(p)
  assert.ok(start.use)
  for (const [inside, roof, vehicle] of [
    ['a', '', ''],
    ['', 'a', ''],
    ['a', '', ''],
    ['', '', ''],
    ['', '', 'car'],
    ['', '', ''],
  ]) {
    Object.assign(p, { inside, roof, vehicle, yaw: 1.7 })
    key('KeyW', true, true)
    const next = input.command(p)
    assert.equal(next.yaw, vehicle ? 0 : 1.7)
    assert.equal(next.forward, 1)
    assert.equal(next.sprint, true)
    assert.equal(next.right, -1)
    assert.equal(next.use, undefined)
  }
  key('KeyW', false)
  key('KeyA', false)
  key('ShiftLeft', false)
  assert.equal(input.command(p).forward, 0)
  assert.equal(input.command(p).right, 0)
  key('KeyS')
  input.reset(p)
  assert.equal(input.command(p).forward, 0)
})

test('an unmoved touch stick keeps working across a door but clears on release or pause', async (t) => {
  const { input, p, stick, release } = await controls(t)
  const press = () => stick.onpointerdown({ pointerId: 3, clientX: 73, clientY: 13 })
  press()
  assert.equal(input.command(p).forward, 1)
  p.inside = 'lobby'
  const crossed = input.command(p)
  assert.equal(crossed.forward, 1)
  assert.equal(crossed.right, 0.5)
  assert.equal(crossed.sprint, true)
  release(3, 'lostpointercapture')
  assert.equal(input.command(p).forward, 0)
  press()
  input.reset(p)
  assert.equal(input.command(p).right, 0)
})

test('a continuous wheel gesture keeps stepping zoom and resumes gear changes on release', async (t) => {
  const { input, p, wheel } = await controls(t)
  input.canZoom = true
  assert.deepEqual(
    [0, 80, 160, 240, 320].map((time) => wheel(time, -5)),
    [1, 0, 1, 0, 1]
  )
  assert.equal(wheel(500, 5), -1)
  assert.equal(input.command(p).cycle, undefined)
  input.canZoom = false
  assert.equal(wheel(510, 5), 0)
  assert.equal(input.command(p).cycle, 1)
})

test('Shift plus Equal can adjust touch zoom without cancelling the toggle', async (t) => {
  const { input, p, key, tapAim } = await controls(t)
  tapAim()
  input.canZoom = true
  key('ShiftLeft')
  key('Equal')
  key('Equal', false)
  key('ShiftLeft', false)
  assert.equal(input.command(p).aim, true)
  assert.equal(input.touch, true)
  assert.equal(input.zoomStep, 1)
  tapAim()
  assert.equal(input.command(p).aim, false)
})

test('interrupted touches drop queued taps and release only the owning pointer', async (t) => {
  const { input, p, stick, press, release } = await controls(t)
  const move = { pointerId: 3, clientX: 73, clientY: 13 }
  stick.onpointerdown(move)
  press('jump', 4)
  press('use', 5)
  release(4, 'pointercancel')
  release(5)
  release(5, 'lostpointercapture')
  const command = input.command(p)
  assert.equal(command.jump, undefined)
  assert.equal(command.brake, false)
  assert.equal(command.use, true)
  assert.equal(command.forward, 1)
  assert.equal(input.command(p).use, undefined)
  release(3, 'pointercancel')
  stick.onpointermove(move)
  assert.equal(input.command(p).forward, 0)
  press('cycle', 7)
  release(7, 'lostpointercapture')
  assert.equal(input.command(p).cycle, 1)
  for (const event of ['pointercancel', 'lostpointercapture']) {
    press('reload', 6)
    assert.ok(input.command(p).reload)
    release(6, event)
    assert.equal(input.command(p).reload, false)
  }
})

test('rotation, blur and hiding the document cancel pending input before the next frame', async (t) => {
  const { input, p, stick, press, win, doc, tapAim } = await controls(t)
  for (const event of ['orientationchange', 'blur', 'visibilitychange']) {
    const move = { pointerId: 2, clientX: 93, clientY: 53 }
    stick.onpointerdown(move)
    tapAim()
    press('use', 7)
    press('cycle', 8)
    input.canZoom = true
    win.dispatchEvent(Object.assign(new Event('wheel'), { deltaY: -1 }))
    assert.equal(input.zoomStep, 1)
    if (event === 'visibilitychange') Object.assign(doc, { hidden: true }).dispatchEvent(new Event(event))
    else win.dispatchEvent(new Event(event))
    stick.onpointermove(move)
    const c = input.command(p)
    assert.equal(c.right, 0)
    assert.equal(c.cycle, undefined)
    assert.equal(c.use, undefined)
    assert.equal(c.aim, false)
    assert.equal(input.zoomStep, 0)
  }
})

test('a mouse press fires, but not the one a phone synthesizes after a tap', async (t) => {
  const { input, p, world, win } = await controls(t)
  const mouse = (type: string) => Object.assign(new Event(type), { button: 0 })
  world.dispatchEvent(mouse('mousedown'))
  assert.equal(input.command(p).fire, true)
  win.dispatchEvent(mouse('mouseup'))
  input.command(p)
  // Safari follows a still tap with an unmarked compatibility mouse press.
  win.dispatchEvent(new Event('touchstart'))
  win.dispatchEvent(new Event('touchend'))
  world.dispatchEvent(mouse('mousedown'))
  assert.notEqual(input.command(p).fire, true)
  assert.equal(input.touch, true, 'stays in touch mode')
})

test('the Aim switch lets go when a pilot takes the controls again', async (t) => {
  const { input, p, press, release } = await controls(t)
  Object.assign(p, { vehicle: 'paramotor' })
  const { packedWing } = await import('../src/paramotor')
  const craft = { name: 'Paramotor', wing: { ...packedWing(), landed: false, gun: true, out: 1 } } as unknown as Vehicle
  input.aboard(craft)
  input.command(p)
  press('aim', 3)
  release(3)
  input.aboard(craft)
  assert.equal(input.command(p).aim, true)
  craft.wing!.gun = false
  input.aboard(craft)
  assert.equal(input.command(p).aim, false)
  // One tap asks for the gun again.
  press('aim', 4)
  release(4)
  input.aboard(craft)
  assert.equal(input.command(p).aim, true)
})

test('in an open craft the burner is a control of its own on touch and gamepad', async (t) => {
  const { input, p, press, release, win } = await controls(t)
  const { Input } = await import('../src/input')
  Object.assign(p, { vehicle: 'paramotor' })
  input.open = true
  input.command(p)
  // The left thumb holds Burn and slides to push sideways; the right one fires.
  press('power', 3)
  press('fire', 5)
  const slide = (clientX: number) => {
    const touch = document.querySelector('#touch') as HTMLElement
    touch.onpointermove?.({ pointerId: 3, clientX, clientY: 0, target: {} } as unknown as PointerEvent)
  }
  let c = input.command(p)
  assert.equal(c.power, true)
  assert.equal(c.fire, true)
  input['leverX'] = 100
  slide(122)
  c = input.command(p)
  assert.ok(Math.abs(c.right! - 0.5) < 1e-9)
  assert.equal(c.forward, 0)
  release(3)
  c = input.command(p)
  assert.equal(c.power, false)
  assert.equal(c.right, 0)
  assert.equal(c.fire, true)
  release(5)
  // RB is the throttle there, LB the next weapon; on foot both go round the gear.
  const pads = Input.gamepads
  t.after(() => (Input.gamepads = pads))
  const buttons = Array.from({ length: 16 }, () => ({ pressed: false, value: 0 }))
  Input.gamepads = () => [{ connected: true, axes: [0, 0, 0, 0], buttons } as unknown as Gamepad]
  buttons[5].pressed = true
  input.axes = input.poll()
  c = input.command(p)
  assert.equal(c.power, true)
  assert.equal(c.cycle, undefined)
  buttons[5].pressed = false
  input.poll()
  buttons[4].pressed = true
  input.poll()
  assert.equal(input.command(p).cycle, 1)
  buttons[4].pressed = false
  input.poll()
  input.open = false
  buttons[5].pressed = true
  input.poll()
  c = input.command(p)
  assert.equal(c.cycle, 1)
  assert.equal(c.power, false)
  void win
})

test('the view from an open craft stops at the shoulder and holds its target through a turn', async (t) => {
  const { input, p } = await controls(t)
  Object.assign(p, { vehicle: 'paramotor' })
  input.open = true
  input.command(p)
  input.look(9000, 0, 0.0021)
  const far = input.command(p).yaw!
  assert.ok(far > 2.5 && far < 2.7)
  input.look(-100, 0, 0.0021)
  assert.ok(input.command(p).yaw! < far, 'no slack to wind back')
  const yaw = input.yaw
  input.turned(0.1)
  assert.ok(Math.abs(input.yaw - yaw + 0.1) < 1e-9)
})
