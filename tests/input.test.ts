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

test('a menu shut before the browser says the pointer is free leaves the run on, and Escape still pauses it', async (t) => {
  const { input, doc, world } = await controls(t),
    asked: string[] = [],
    pointer = doc as unknown as { pointerLockElement: unknown; exitPointerLock: () => void }
  let wanted = 0,
    freed = 0
  Object.assign(input, { menu: (s: string) => asked.push(s) })
  Object.assign(world, { requestPointerLock: () => void wanted++ })
  const says = (element: unknown) => {
    pointer.pointerLockElement = element
    doc.dispatchEvent(new Event('pointerlockchange'))
  }
  const shut = () => {
    input.active = true
    input.lock()
  }
  for (const atOnce of [true, false]) {
    // Chromium gives it up at once and says so later, twice at times; Safari when it says so.
    pointer.exitPointerLock = () => {
      freed++
      if (atOnce) pointer.pointerLockElement = null
    }
    says(world)
    wanted = 0
    input.free()
    assert.equal(input.active, false)
    shut()
    says(null)
    says(null)
    assert.deepEqual(asked, [])
    assert.equal(wanted, 1, 'the pointer is asked for once again')
    says(world)
    // Shut once it was free.
    input.free()
    says(null)
    shut()
    assert.equal(wanted, 2)
    // Opened again before it was given: a menu wants it free.
    input.free()
    freed = 0
    says(world)
    assert.equal(freed, 1)
    says(null)
    shut()
    says(world)
    assert.deepEqual(asked, [])
    // Let go of by the browser: they pressed Escape.
    says(null)
    assert.deepEqual(asked.splice(0), ['pause'])
  }
})

test('Escape leaves a key that is waiting as it was, and Pause alone can be given it', async (t) => {
  const { key, input, cfg } = await controls(t),
    { defaults } = await import('../src/input'),
    asked: string[] = []
  Object.assign(input, { menu: (s: string) => asked.push(s) })
  input.active = false
  input.remap = 'fire'
  key('Escape')
  assert.equal(input.remap, '')
  assert.deepEqual(cfg.keys, defaults)
  assert.deepEqual(asked, ['controls'])
  input.remap = 'pause'
  key('Escape')
  assert.equal(cfg.keys.pause, 'Escape')
})

test('an action that gives its key up is told of, and so is where a run has gone back to play', async (t) => {
  const { key, input, win } = await controls(t),
    told: string[] = []
  input.moved = (a) => void told.push(a)
  input.active = false
  for (const [action, code] of [['horn', 'KeyJ'], ['horn', 'KeyW'], ['horn', 'KeyW']]) {
    input.remap = action
    key(code)
  }
  // Only the one that lost it, and nobody by taking their own again.
  assert.deepEqual(told, ['forward'])
  // A key that closes the map is the game's; one that does nothing here is the browser's.
  const press = (code: string) => {
    const e = Object.assign(new Event('keydown', { cancelable: true }), { code, repeat: false })
    win.dispatchEvent(e)
    return e.defaultPrevented
  }
  input.remap = 'map'
  key('Tab')
  Object.assign(input, { menu: () => {} })
  assert.equal(press('Tab'), false)
  Object.assign(input, { menu: () => (input.active = true) })
  assert.equal(press('Tab'), true)
})

test('keys are called what is written on them', async (t) => {
  await controls(t)
  const { cfg, key: named, keyIf } = await import('../src/input')
  for (const [code, name] of [['KeyW', 'W'], ['Digit4', '4'], ['ArrowUp', 'Up'], ['ShiftLeft', 'Shift'], ['ShiftRight', 'Right Shift'], ['BracketLeft', '['], ['Numpad0', 'Num 0'], ['NumpadAdd', 'Num +'], ['Space', 'Space'], ['F5', 'F5']]) {
    cfg.keys = { ...cfg.keys, forward: code }
    assert.equal(named('forward'), name)
  }
  cfg.keys = { ...cfg.keys, forward: 'Not set' }
  assert.deepEqual([named('forward'), keyIf('forward')], ['Not set', undefined])
})

test('what one run sets for itself is not kept as the player\'s own choice', async (t) => {
  await controls(t)
  const { cfg, choose, learn, lend, persist } = await import('../src/input'),
    { quality, hour } = cfg
  let kept = ''
  localStorage.setItem = (_: string, value: string) => void (kept = value)
  t.after(() => Object.assign(cfg, { quality, hour, learnt: {} }))
  const saved = () => (({ quality, hour }) => [quality, hour])(JSON.parse(kept) as typeof cfg)
  Object.assign(cfg, { quality: 1, hour: 600 })
  // The lightest settings after a run was cut short, and the clock of a save.
  lend('quality', 0)
  lend('hour', 1800)
  assert.deepEqual([cfg.quality, cfg.hour], [0, 1800])
  // The game writes everything down as soon as it has told of something.
  learn('quiet')
  assert.deepEqual(saved(), [1, 600])
  // Lent twice, it is still theirs; and theirs again after the run.
  lend('hour', 30)
  choose('hour')
  assert.equal(cfg.hour, 600)
  // What they choose themselves is kept, whatever was lent.
  choose('quality', 2)
  persist()
  assert.deepEqual([cfg.quality, ...saved()], [2, 2, 600])
})

test('in a menu every arrow goes to it, and a key it has no use for stays the browser\'s', async (t) => {
  const { win, input } = await controls(t),
    went: string[] = []
  input.active = false
  assert.equal(input.desk, false)
  const press = (code: string, takes: boolean) => {
    Object.assign(input, { nav: (k: string, keys?: boolean) => (went.push(k + ' ' + keys), takes ? undefined : false) })
    const e = Object.assign(new Event('keydown', { cancelable: true }), { code, repeat: false })
    win.dispatchEvent(e)
    return e.defaultPrevented
  }
  assert.equal(press('ArrowRight', true), true)
  assert.equal(press('Enter', false), false)
  assert.equal(press('KeyQ', true), false)
  assert.deepEqual(went, ['ArrowRight true', 'Enter true'])
  // A key was pressed, so there are keys to tell of, touch screen or not.
  assert.equal(input.desk, true)
})

test('a key held down stays the game\'s: it does not walk the page out from under a run', async (t) => {
  const { win, input, p } = await controls(t),
    went: string[] = []
  Object.assign(input, { nav: (k: string) => (went.push(k), k === 'ArrowLeft' ? false : undefined) })
  const send = (code: string, repeat = false, more: object = {}) => {
    const e = Object.assign(new Event('keydown', { cancelable: true }), { code, repeat, ...more })
    win.dispatchEvent(e)
    return e.defaultPrevented
  }
  const up = (code: string) => win.dispatchEvent(Object.assign(new Event('keyup'), { code }))
  // Every key of the game, and those a browser has a use for.
  for (const code of [...Object.values((await import('../src/input')).defaults), 'Digit1', 'Enter', 'Slash', 'Quote', 'Backspace', 'F1', 'PageDown', 'ArrowDown', 'KeyJ']) {
    assert.equal(send(code), true, code)
    for (let i = 0; i < 40; i++) assert.equal(send(code, true), true, code + ' held')
    up(code)
  }
  send('Tab')
  assert.equal(input.status, true)
  send('Tab', true)
  assert.equal(input.status, true)
  up('Tab')
  assert.equal(input.status, false)
  // One press is one action, however long it is held.
  input.command(p)
  send('KeyE')
  assert.equal(input.command(p).use, true)
  send('KeyE', true)
  assert.equal(input.command(p).use, undefined)
  up('KeyE')
  assert.equal(send('AltLeft', false, { key: 'Alt', altKey: true }), true)
  assert.deepEqual(went, [])

  // In a menu Tab is the browser's to move by, unless it was pressed in play.
  send('Tab')
  input.active = false
  assert.equal(send('Tab', true), true)
  up('Tab')
  assert.equal(send('Tab'), false)
  assert.equal(send('Tab', true), false)
  // And one pressed there is the game's once play goes on.
  input.active = true
  assert.equal(send('Tab', true), true)
  up('Tab')
  // Enter presses once, and an arrow goes on for as long as it is held there.
  input.active = false
  assert.equal(send('Enter'), true)
  assert.equal(send('Enter', true), true)
  up('Enter')
  assert.equal(send('ArrowDown'), true)
  assert.equal(send('ArrowDown', true), true)
  up('ArrowDown')
  // A slider is moved by the browser itself.
  assert.equal(send('ArrowLeft'), false)
  assert.equal(send('ArrowLeft', true), false)
  up('ArrowLeft')
  assert.deepEqual(went, ['Enter', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowLeft'])
  // One held since the run was still on moves nothing in the menu.
  input.active = true
  send('ArrowUp')
  input.active = false
  assert.equal(send('ArrowUp', true), true)
  assert.equal(went.length, 5)
})

test('who made choices before the controls were taught is not new here, and storage may be refused', async (t) => {
  await controls(t)
  const { cfg, loadPrefs } = await import('../src/input')
  t.after(() => void (cfg.taught = false))
  loadPrefs()
  assert.equal(cfg.taught, false)
  localStorage.getItem = () => JSON.stringify({ quality: 1, taught: false })
  loadPrefs()
  assert.equal(cfg.taught, false)
  localStorage.getItem = () => JSON.stringify({ quality: 1 })
  loadPrefs()
  assert.equal(cfg.taught, true)
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw Error('denied') } })
  const { store } = await import('../src/store')
  assert.equal(store.getItem('atx-prefs'), null)
  assert.throws(() => store.setItem('atx-prefs', ''))
})

test('an action whose usual key was taken has none, says so, and can be given one', async (t) => {
  const { key, input } = await controls(t)
  const { bound, defaults, key: named, loadPrefs } = await import('../src/input')
  // Somebody had the map on V before there was a shove.
  const { shove: _, ...older }: Record<string, string> = { ...defaults, map: 'KeyV' }
  localStorage.getItem = () => JSON.stringify({ keys: older })
  loadPrefs()
  assert.equal(bound('shove'), false)
  assert.equal(named('shove'), 'Not set')
  // Given a key that is in use, it takes it, and the other is the one without.
  input.remap = 'shove'
  key('KeyR')
  assert.equal(named('shove'), 'R')
  assert.equal(named('reload'), 'Not set')
  assert.equal(bound('reload'), false)
  input.remap = 'reload'
  key('KeyJ')
  assert.equal(named('reload'), 'J')
  // Two that both have one change places, as ever.
  input.remap = 'reload'
  key('KeyR')
  assert.deepEqual([named('reload'), named('shove')], ['R', 'J'])
})

test('no key does two things to begin with, and whoever had one of the new ones on something else keeps it', async (t) => {
  await controls(t)
  const { bound, cfg, defaults, key: named, loadPrefs } = await import('../src/input')
  assert.equal(new Set(Object.values(defaults)).size, Object.keys(defaults).length)
  const { turn: _, horn: __, status: ___, talk: ____, lamp: _____, goggles: ______, ...older }: Record<string, string> = defaults
  for (const [action, code, newcomer] of [['reload', 'KeyT', 'turn'], ['map', 'KeyH', 'horn'], ['cycle', 'Tab', 'status'], ['use', 'KeyB', 'talk'], ['shove', 'KeyG', 'lamp'], ['reload', 'KeyN', 'goggles']]) {
    localStorage.getItem = () => JSON.stringify({ keys: { ...older, [action]: code } })
    loadPrefs()
    assert.equal(cfg.keys[action], code)
    assert.equal(named(newcomer), 'Not set')
    assert.deepEqual(Object.keys(defaults).filter((a) => !bound(a)), [newcomer])
    const set = Object.keys(cfg.keys).filter(bound).map((a) => cfg.keys[a])
    assert.equal(new Set(set).size, set.length)
  }
  // Damaged ones come to the usual ones.
  for (const keys of [null, 5, 'KeyW']) {
    localStorage.getItem = () => JSON.stringify({ keys })
    loadPrefs()
    assert.deepEqual(cfg.keys, defaults)
  }
  // Once the key is free again, the newcomer has it.
  localStorage.getItem = () => JSON.stringify({ keys: { ...cfg.keys, cycle: 'KeyQ' } })
  loadPrefs()
  assert.equal(cfg.keys.status, 'Tab')
})

test('what a player has learnt is read from every game that kept it, and the one before can read what this one keeps', async (t) => {
  await controls(t)
  const { cfg, defaults, learn, loadPrefs, persist } = await import('../src/input')
  let kept = ''
  localStorage.getItem = () => kept
  localStorage.setItem = (_: string, value: string) => void (kept = value)
  t.after(() => {
    Object.assign(cfg, { taught: false, learnt: {} })
  })
  const { status: _, ...liveKeys }: Record<string, string> = defaults
  // As the live game keeps them, which had only the turn and the horn to learn.
  const live = { keys: liveKeys, sensitivity: 1.2, invertPad: true, quality: 2, volume: true }
  const known = (prefs: object) => {
    Object.assign(cfg, { taught: false, learnt: {} })
    kept = JSON.stringify(prefs)
    loadPrefs()
    return Object.keys(cfg.learnt).filter((id) => cfg.learnt[id])
  }
  assert.deepEqual(known({ ...live, learnt: { turn: true, horn: false } }), ['turn'])
  assert.deepEqual([cfg.taught, cfg.invertPad, cfg.sensitivity], [true, true, 1.2])
  // From before there was anything to learn.
  assert.deepEqual(known({ sensitivity: 1, quality: 1 }), [])
  assert.equal(cfg.taught, true)
  // As a list, and as a list the live game has since written into.
  assert.deepEqual(known({ ...live, taught: false, learnt: ['move', 'run'] }), ['move', 'run'])
  assert.deepEqual(known({ ...live, taught: false, learnt: { 0: 'move', 1: 'run', horn: true } }), ['move', 'run', 'horn'])
  for (const nothing of [null, [], {}, false]) assert.deepEqual(known({ ...live, learnt: nothing }), [])
  // Its own, over again.
  learn('turn')
  learn('quiet')
  assert.deepEqual(known(JSON.parse(kept)), ['turn', 'quiet'])

  // The live game reads `learnt` by name, writes it back with one more, and
  // stops at an action that has no key at all.
  cfg.keys = { ...defaults, turn: 'Not set', reload: 'KeyT' }
  persist()
  const there = JSON.parse(kept) as typeof cfg
  assert.equal(there.learnt.turn, true)
  assert.ok(!there.learnt.horn && !Array.isArray(there.learnt))
  for (const action of Object.keys(liveKeys)) assert.equal(typeof there.keys[action], 'string', action)
  there.learnt = { ...there.learnt, horn: true }
  assert.deepEqual(known(there), ['turn', 'quiet', 'horn'])
})

test('the lamp and the goggles have a key, a pad button and one touch button, and each says how it should be', async (t) => {
  const { input, p, key, press, release } = await controls(t)
  const { Input } = await import('../src/input')
  let clock = 1000,
    told = 0
  const now = performance.now
  performance.now = () => clock
  t.after(() => (performance.now = now))
  input.indoors = () => told++
  const head = () => {
      const h = input.command(p).head
      // Said once.
      assert.equal(input.command(p).head, undefined)
      clock += 400
      return h
    },
    by = (code: string) => {
      key(code)
      key(code, false)
      return head()
    }
  assert.equal(by('KeyG'), 'out')
  // Nothing to lower yet.
  assert.equal(by('KeyN'), undefined)
  p.unlit = true
  assert.equal(by('KeyG'), 'lit')
  p.goggles = 'up'
  assert.equal(by('KeyN'), 'down')
  p.goggles = 'down'
  assert.equal(by('KeyN'), 'up')
  assert.equal(by('KeyG'), 'lit')
  // Where it always burns, the key says so.
  Object.assign(p, { goggles: undefined, inside: 'hall' })
  // Whatever was held at the door is let go there.
  input.command(p)
  assert.equal(told, 0)
  assert.equal(by('KeyG'), undefined)
  assert.equal(told, 1)
  Object.assign(p, { inside: '', unlit: undefined })
  input.command(p)
  // Held it is one press, and hammered it does not make the picture flicker.
  const second = (again: boolean) => {
    let count = 0
    for (let i = 0; i < 60; i++) {
      key('KeyG', true, again && i > 0)
      if (!again) key('KeyG', false)
      if (input.command(p).head) count++
      clock += 1000 / 60
    }
    key('KeyG', false)
    clock += 1000
    return count
  }
  assert.deepEqual([second(true), second(false)], [1, 3])

  // One button on glass: out, then the goggles for who has them, then light.
  const tap = () => {
    press('lamp', 4)
    release(4)
    return head()
  }
  assert.equal(tap(), 'out')
  p.unlit = true
  assert.equal(tap(), 'lit')
  p.goggles = 'up'
  assert.equal(tap(), 'down')
  p.goggles = 'down'
  assert.equal(tap(), 'lit')
  // A tap the phone takes away again asks for nothing.
  press('lamp', 4)
  release(4, 'pointercancel')
  assert.equal(head(), undefined)

  const pads = Input.gamepads
  t.after(() => (Input.gamepads = pads))
  const buttons = Array.from({ length: 16 }, () => ({ pressed: false, value: 0 }))
  Input.gamepads = () => [{ connected: true, axes: [0, 0, 0, 0], buttons } as unknown as Gamepad]
  const push = (n: number) => {
    buttons[n].pressed = true
    input.poll()
    const c = input.command(p)
    buttons[n].pressed = false
    input.poll()
    clock += 400
    return [c.head, c.arm]
  }
  Object.assign(p, { goggles: 'up', unlit: undefined, vehicle: '' })
  input.aboard(undefined)
  assert.deepEqual([push(12), push(15)], [['out', undefined], ['down', undefined]])
  // Zooming, up is the zoom.
  input.canZoom = true
  assert.deepEqual(push(12), [undefined, undefined])
  input.canZoom = false
  // Aboard, right goes round the kits, and up does what the touch button does.
  p.vehicle = 'car'
  input.aboard({ name: 'Sedan' } as Vehicle)
  input.command(p)
  assert.deepEqual([push(12), push(15)], [['out', undefined], [undefined, 1]])
  p.unlit = true
  assert.deepEqual(push(12), ['down', undefined])
  p.goggles = 'down'
  assert.deepEqual(push(12), ['lit', undefined])
})

test('the README names the keys the game begins with', async (t) => {
  await controls(t)
  const { defaults } = await import('../src/input')
  const { readFileSync } = await import('node:fs')
  const readme = readFileSync('README.md', 'utf8'),
    letter = (action: string) => defaults[action].replace('Key', '')
  for (const [row, action] of [['Headlamp on or off', 'lamp'], ['Night vision goggles, once found', 'goggles'], ['Shove', 'shove'], ['Reload', 'reload'], ['Turn right around', 'turn']])
    assert.ok(readme.includes('| ' + row + ' | ' + letter(action) + ' |'), row)
  assert.ok(readme.includes('**' + letter('lamp') + '** puts it out'))
})
