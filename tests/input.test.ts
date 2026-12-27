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

test('inverting the controller or the mouse turns only its own up and down', async (t) => {
  const { input, p, cfg, win } = await controls(t)
  const { Input } = await import('../src/input')
  const pads = Input.gamepads
  t.after(() => {
    Input.gamepads = pads
    cfg.invertPad = cfg.invertMouse = false
  })
  const pad = { connected: true, axes: [0, 0, 0, 0], buttons: [] }
  Input.gamepads = () => [pad as unknown as Gamepad]
  // How far each moves the view right and up, pulled right and back.
  const turned = (move: () => void) => {
    const { yaw, pitch } = input
    move()
    return [input.yaw - yaw, input.pitch - pitch].map(Math.sign)
  }
  const stick = () =>
    turned(() => {
      pad.axes = [0, 0, 0.6, 0.6]
      input.axes = input.poll()
      input.command(p)
      pad.axes = [0, 0, 0, 0]
      input.axes = input.poll()
    })
  const mouse = () =>
    turned(() => win.dispatchEvent(Object.assign(new Event('mousemove'), { movementX: 9, movementY: 9, buttons: 1 })))
  const finger = () =>
    turned(() => {
      const touch = document.querySelector('#touch') as HTMLElement
      input['drag'] = 7
      input['dragX'] = input['dragY'] = 0
      touch.onpointermove?.({ pointerId: 7, clientX: 9, clientY: 9, target: touch } as unknown as PointerEvent)
      input['drag'] = -1
    })
  const down = [1, -1],
    up = [1, 1]
  assert.deepEqual([stick(), mouse(), finger()], [down, down, down])
  cfg.invertPad = true
  assert.deepEqual([stick(), mouse(), finger()], [up, down, down])
  cfg.invertMouse = true
  assert.deepEqual([stick(), mouse(), finger()], [up, up, down])
  cfg.invertPad = false
  assert.deepEqual([stick(), mouse(), finger()], [down, up, down])
})

test('a quick turn goes right around from a key, B or two taps, and only on foot', async (t) => {
  const { input, p, key, win, cfg } = await controls(t)
  const { Input } = await import('../src/input')
  const pads = Input.gamepads
  t.after(() => (Input.gamepads = pads))
  const buttons = Array.from({ length: 16 }, () => ({ pressed: false, value: 0 }))
  // How far the view has gone round, and how many steps it took.
  const go = () => {
    const from = input.yaw
    let steps = 0
    for (let was = NaN; input.yaw !== was && steps < 60; steps++) {
      was = input.yaw
      input.command(p)
    }
    return [Number(((input.yaw - from) / Math.PI).toFixed(6)), steps] as const
  }
  assert.equal(go()[0], 0)
  key('KeyT')
  key('KeyT', false)
  const [round, steps] = go()
  assert.equal(round, 1, 'half a circle to the right')
  assert.ok(steps > 8 && steps < 20, 'in about a quarter of a second')
  assert.equal(cfg.learnt.turn, true)
  // To the side they are moving, and pressing again on the way adds nothing.
  key('KeyA')
  key('KeyT')
  input.command(p)
  key('KeyT', false)
  key('KeyT')
  assert.ok(Math.abs(go()[0] + 1) < 0.02)
  key('KeyT', false)
  key('KeyA', false)
  const pad = { connected: true, axes: [0, 0, 0, 0], buttons }
  Input.gamepads = () => [pad as unknown as Gamepad]
  buttons[1].pressed = true
  input.poll()
  assert.equal(go()[0], 1, 'B')
  assert.equal(input.active, true, 'and it does not pause')
  buttons[1].pressed = false
  input.poll()
  Input.gamepads = pads
  // Two taps in one place; not one, not two swipes, not two far apart.
  const touch = document.querySelector('#touch') as HTMLElement
  const tap = (x: number, slide = 0) => {
    touch.onpointerdown?.({ target: touch, pointerType: 'touch', pointerId: 8, clientX: x, clientY: 90, preventDefault() {} } as unknown as PointerEvent)
    win.dispatchEvent(Object.assign(new Event('pointerup'), { pointerId: 8, clientX: x + slide, clientY: 90 }))
  }
  Object.assign(touch, { dataset: {}, setPointerCapture() {} })
  tap(400)
  assert.equal(go()[0], 0, 'one tap')
  tap(410)
  assert.equal(go()[0], 1, 'two taps')
  tap(400)
  assert.equal(go()[0], 0, 'a third is the first of the next two')
  tap(400, 60)
  tap(400, 60)
  assert.equal(go()[0], 0, 'swipes')
  tap(100)
  tap(400)
  assert.equal(go()[0], 0, 'far apart')
  // At the wheel the view is the car's; let go of the controls and it stops.
  Object.assign(p, { vehicle: 'sedan' })
  input.command(p)
  key('KeyT')
  assert.equal(go()[0], 0, 'driving')
  key('KeyT', false)
  Object.assign(p, { vehicle: '' })
  input.command(p)
  key('KeyT')
  input.command(p)
  input.command(p)
  win.dispatchEvent(new Event('blur'))
  assert.equal(go()[0], 0, 'cut short')
})

test('the horn is held on a key, B or its button, and only at the wheel', async (t) => {
  const { input, p, key, press, release } = await controls(t)
  const { Input } = await import('../src/input')
  const pads = Input.gamepads
  t.after(() => (Input.gamepads = pads))
  key('KeyH')
  assert.equal(input.command(p).horn, false, 'on foot')
  key('KeyH', false)
  Object.assign(p, { vehicle: 'sedan' })
  input.command(p)
  key('KeyH')
  assert.deepEqual([input.command(p).horn, input.command(p).horn], [true, true])
  key('KeyH', false)
  assert.equal(input.command(p).horn, false)
  press('horn', 6)
  assert.equal(input.command(p).horn, true)
  release(6)
  assert.equal(input.command(p).horn, false)
  const buttons = Array.from({ length: 16 }, () => ({ pressed: false, value: 0 }))
  Input.gamepads = () => [{ connected: true, axes: [0, 0, 0, 0], buttons } as unknown as Gamepad]
  buttons[1].pressed = true
  input.poll()
  assert.equal(input.command(p).horn, true)
  buttons[1].pressed = false
  input.poll()
  assert.equal(input.command(p).horn, false)
  // The B that closes a menu is not a call to every herd in earshot.
  input.active = false
  buttons[1].pressed = true
  input.poll()
  input.active = true
  input.poll()
  assert.equal(input.command(p).horn, false)
})

test('a thumb steers a car gently, and as far as ever at the edge', async (t) => {
  const { input, p, key } = await controls(t)
  const thumb = input as unknown as { sx: number; sz: number }
  const settle = () => {
    let c = input.command(p)
    for (let i = 0; i < 30; i++) c = input.command(p)
    return c
  }
  thumb.sx = 0.25
  assert.equal(settle().right, 0.25, 'on foot it goes straight through')
  Object.assign(p, { vehicle: 'sedan' })
  input.command(p)
  thumb.sx = 0.08
  thumb.sz = 0.08
  assert.deepEqual([settle().right, settle().forward], [0, 0], 'a thumb at rest')
  const at = (x: number) => ((thumb.sx = x), settle().right!)
  assert.ok(at(0.25) > 0 && at(0.25) < 0.1, 'a slip of the thumb hardly turns it')
  assert.ok(at(0.5) < 0.35 && at(0.75) > 0.5)
  assert.equal(at(-0.25), -at(0.25))
  assert.deepEqual([at(1), at(-1)], [1, -1], 'full lock is still there')
  // It comes round over a fifth of a second, and is back as soon.
  at(0)
  thumb.sx = 1
  assert.ok(input.command(p).right! < 0.1)
  let steps = 1
  while (input.command(p).right! < 1) steps++
  assert.ok(steps > 8 && steps < 16, String(steps))
  thumb.sz = 1
  assert.equal(settle().forward, 1)
  // Keys are as they were.
  thumb.sx = thumb.sz = 0
  settle()
  key('KeyD')
  assert.equal(input.command(p).right, 1)
  key('KeyD', false)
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
