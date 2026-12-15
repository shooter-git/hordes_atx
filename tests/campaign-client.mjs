import { Input, cfg } from '../src/input.ts'
import { createSim } from '../src/sim.ts'
import { sweep } from './sweep-bot.mjs'

// Runs only in the isolated Playwright page. Synthetic pointer IDs have no
// browser-owned capture target, so provide capture bookkeeping for them.
function driver(mode, input, player) {
  const mouse = mode === 'mouse',
    touch = mode === 'touch',
    gamepad = mode === 'gamepad'
  const pad = {
    connected: true,
    buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0 })),
    axes: [0, 0, 0, 0],
  }
  const world = document.getElementById('world')
  const controls = document.getElementById('touch')
  const stick = document.getElementById('stick')
  const { left, top } = stick.getBoundingClientRect()
  const capture = new Map()
  if (gamepad) Object.defineProperty(navigator, 'getGamepads', { value: () => [pad] })
  if (touch) {
    for (const el of [controls, stick, ...controls.querySelectorAll('button')]) {
      el.setPointerCapture = (id) => capture.set(id, el)
      el.hasPointerCapture = (id) => capture.get(id) === el
    }
    window.dispatchEvent(new Event('touchstart'))
  }
  const pointer = (el, type, pointerId, props = {}) => {
    el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: 'touch', pointerId, ...props }))
    if (type === 'lostpointercapture') capture.delete(pointerId)
  }
  const button = (el, id, down) => pointer(el, down ? 'pointerdown' : 'lostpointercapture', id)
  const key = (code, down) =>
    window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }))
  const axis = (value) => {
    const amount = Math.min(1, Math.abs(value) / 0.041)
    return Math.sign(value) * (cfg.deadzone + (1 - cfg.deadzone) * amount)
  }
  let x = 0, y = 0
  let forward = 0,
    fire = false,
    sprint = false,
    ticks = 0
  if (touch) pointer(controls, 'pointerdown', 1)
  const totals = { walking: 0, shooting: 0, turning: 0 }
  return (intent) => {
    const delta = (intent.yaw ?? input.yaw) - input.yaw
    const dx = Math.atan2(Math.sin(delta), Math.cos(delta))
    const dy = input.pitch - (intent.pitch ?? input.pitch)
    const turning = gamepad && (Math.abs(dx) > 0.041 || Math.abs(dy) > 0.041)
    const next = turning ? 0 : (intent.forward ?? 0)
    const trigger = !turning && !!intent.fire
    if (mouse) {
      if (!ticks) {
        key('Digit2', true)
        key('Digit2', false)
      }
      if (next !== forward) {
        if (forward) key(forward > 0 ? 'KeyW' : 'KeyS', false)
        if (next) key(next > 0 ? 'KeyW' : 'KeyS', true)
      }
      if (!!intent.sprint !== sprint) key('ShiftLeft', !!intent.sprint)
      if (trigger !== fire) {
        const el = trigger ? world : window
        el.dispatchEvent(
          new MouseEvent(trigger ? 'mousedown' : 'mouseup', { button: 0, buttons: trigger ? 1 : 0 })
        )
      }
      if (dx || dy)
        window.dispatchEvent(
          new MouseEvent('mousemove', {
            buttons: 1,
            movementX: Math.round(dx / 0.0021),
            movementY: Math.round(dy / 0.0021),
          })
        )
    } else if (touch) {
      if (!ticks) {
        const swap = controls.querySelector('.cycle')
        button(swap, 3, true)
        button(swap, 3, false)
      }
      if (next !== forward) {
        if (!next) pointer(stick, 'lostpointercapture', 2)
        else
          pointer(stick, forward ? 'pointermove' : 'pointerdown', 2, {
            clientX: left + 53,
            clientY: top + 53 - next * 40,
          })
      }
      if (trigger !== fire) button(controls.querySelector('.fire'), 4, trigger)
      if (dx || dy)
        pointer(controls, 'pointermove', 1, {
          clientX: (x += Math.round(dx / 0.005)),
          clientY: (y += Math.round(dy / 0.005)),
        })
    } else {
      pad.axes = [0, -next, axis(dx), axis(dy)]
      pad.buttons[5].pressed = ticks === 0
      pad.buttons[10].pressed = !!intent.sprint
      pad.buttons[7].pressed = trigger
    }
    ticks++
    forward = next
    fire = trigger
    sprint = !!intent.sprint
    input.axes = input.poll()
    const cmd = input.command(player)
    if (cmd.assist !== !mouse) throw Error('Wrong assist mode')
    if (cmd.forward) totals.walking++
    if (cmd.fire) totals.shooting++
    if (cmd.yaw !== player.yaw) totals.turning++
    return { cmd, totals }
  }
}

window.campaign = async (mode, world) => {
  const sim = await createSim(world, ['scout'], 'marksman')
  const s = sim.state,
    p = s.players.scout
  const start = { infected: s.remaining, hour: s.hours, secondsPerHour: s.secondsPerHour }
  s.secondsPerHour = 2
  const input = new Input(
    () => {
      throw Error('Unexpected menu')
    },
    () => {}
  )
  input.active = true
  input.reset(p)
  const translate = driver(mode, input, p)
  let totals = {}
  sweep(
    sim,
    mode !== 'mouse',
    (intent) => {
      const delivery = translate(intent)
      totals = delivery.totals
      sim.step({ scout: delivery.cmd })
      if (p.slot !== 1) throw Error(mode + ' failed to switch gear')
    },
    (data) => {
      if (data.tick % 18000 === 0) console.log(mode, JSON.stringify(data))
    },
    // The search heading has to rotate more slowly than a full stick (0.041 rad/tick).
    mode === 'gamepad' ? 0.025 : 0.042
  )
  return {
    mode,
    start,
    totals,
    won: s.won,
    tick: s.tick,
    kills: p.kills,
    remaining: s.remaining,
    hp: p.hp,
    streak: s.streak,
  }
}

// Test rapid changes of input source, including a touch-generated compatibility click.
window.mixed = () => {
  const player = { yaw: 0, pitch: 0, vehicle: '', roof: '', inside: '' }
  const pad = { connected: true, axes: [0, -1, 0, 0], buttons: [] }
  Object.defineProperty(navigator, 'getGamepads', { value: () => [pad] })
  const input = new Input(
    () => {
      throw Error('Unexpected menu')
    },
    () => {}
  )
  input.active = true
  input.reset(player)
  function poll() {
    input.axes = input.poll()
    return input.command(player)
  }
  const world = document.getElementById('world')
  function drag() {
    const before = input.yaw
    world.dispatchEvent(new MouseEvent('mousedown', { button: 0, buttons: 1 }))
    window.dispatchEvent(new MouseEvent('mousemove', { buttons: 1, movementX: 120 }))
    const result = poll()
    window.dispatchEvent(new MouseEvent('mouseup', { button: 0 }))
    return result.fire && !result.assist && result.yaw > before && !input.touch && !input.pad
  }
  const start = poll()
  const padActive = start.assist && start.forward === 1 && input.pad
  pad.connected = false
  const unplug = poll()
  const disconnected = !unplug.assist && unplug.forward === 0 && !input.pad
  pad.connected = true
  poll()
  pad.axes[1] = 0
  const padToMouse = drag()
  window.dispatchEvent(new Event('touchstart'))
  const touchActive = poll().assist && input.touch
  const click = new MouseEvent('mousedown', { button: 0, buttons: 1 })
  Object.defineProperty(click, 'sourceCapabilities', { value: { firesTouchEvents: true } })
  world.dispatchEvent(click)
  const compatibilityClickIgnored = !poll().fire && input.touch
  const touchToMouse = drag()
  return { padActive, disconnected, padToMouse, touchActive, compatibilityClickIgnored, touchToMouse }
}
