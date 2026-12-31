// The wait for the city, across the foot of the menu: one bar for all of it,
// and a line at a time worth knowing. The menu's rows go on working above it.
import { svg } from './symbols'
import type { Device } from './goals'
import { opening } from './placeWords'

/** What there is to wait for, as shares of the whole and seconds on a fair machine: measured on a desktop at High and on a phone at Low. */
const stages = {
  wide: { opening: [0.3, 9], city: [0.48, 14], graphics: [0.22, 8] },
  phone: { opening: [0.45, 10], city: [0.4, 9], graphics: [0.15, 4] },
}
export type Stage = keyof typeof stages.wide
const order: Stage[] = ['opening', 'city', 'graphics']

/** How far along the bar is: what is reported where anything is, and otherwise the clock, which slows but never stands still or arrives early. */
export function along(phone: boolean, stage: Stage, share: number, seconds: number) {
  const plan = stages[phone ? 'phone' : 'wide']
  let from = 0
  for (const s of order) {
    if (s === stage) break
    from += plan[s][0]
  }
  const [span, time] = plan[stage]
  return from + span * Math.max(Math.min(1, share) * 0.94, 0.97 * (1 - Math.exp((-1.5 * seconds) / time)))
}

const controls: Record<Device, string> = {
  keys: 'Move with [forward] [left] [back] [right], look with the mouse, left click to fire, [reload] to reload.',
  pad: 'Move and look with the sticks, RT to fire, Y to reload.',
  touch: 'Left thumb to move, right thumb to look. Hold Fire and slide it to turn.',
}
// With the player's own keys, and without what has no key.
const keyed = (line: string, key: (action: string) => string | undefined) =>
  opening(
    line
      .slice(0, -1)
      .split(', ')
      .filter((part) => [...part.matchAll(/\[(.+?)\]/g)].every(([, action]) => key(action)))
      .join(', ')
      .replace(/\[(.+?)\]/g, (_, action: string) => key(action)!)
  ) + '.'
/** `key`: what the player has an action on, if anything. */
export const lines = (device: Device, key: (action: string) => string | undefined) => [
  'They hunt by sound. A car alarm will pull in a whole block.',
  keyed(controls[device], key),
  'Bodies draw more of them. Fire gets rid of bodies.',
  'They are faster after dark, and they hear further.',
  'An orange canopy marks a building you can get into.',
  'A low roof is not safe. They climb on one another.',
  'If something screams, look for the one the others turn to.',
  'Yellow diamonds on the map are ammo caches. Grey ones are still filling up.',
  'After dark they can see your headlamp from far off. Put it out when you can.',
  'Rescue helicopter crews fly at night with goggles. Some were left at Dell Seton.',
]

export class Loading {
  private stage: Stage = 'opening'
  private since = performance.now()
  private share = 0
  private most = 0
  private el?: HTMLElement
  private timer = 0
  private began = 0
  private over = ''
  constructor(private phone: boolean) {}
  at(stage: Stage, share = 0) {
    if (stage !== this.stage) this.since = performance.now()
    this.stage = stage
    this.share = share
  }
  get done() {
    this.most = Math.max(this.most, along(this.phone, this.stage, this.share, (performance.now() - this.since) / 1000))
    return this.most
  }
  /** It is all there, and the run waits for them: what to say of that. */
  ready(line: string) {
    this.most = 1
    this.over = line
  }
  /** Shows it on the menu until hide(). `tick` is told how far it has come. */
  show(device: Device, key: (action: string) => string | undefined, tick: (percent: number) => void) {
    if (this.el) return
    const el = document.createElement('div')
    el.id = 'wait'
    el.innerHTML = '<i><b></b></i><p role="status">' + svg('skull') + '<span></span></p>'
    document.body.append(el)
    this.el = el
    this.began = performance.now()
    const bar = el.querySelector('b')!,
      text = el.querySelector('span')!,
      all = lines(device, key)
    const draw = () => {
      const line = this.over || all[Math.floor((performance.now() - this.began) / 6000) % all.length]
      if (text.textContent !== line) {
        text.textContent = line
        text.classList.remove('in')
        void text.offsetWidth
        text.classList.add('in')
      }
      bar.style.transform = 'scaleX(' + this.done.toFixed(3) + ')'
      tick(Math.floor(this.done * 100))
    }
    draw()
    this.timer = window.setInterval(draw, 250)
  }
  hide() {
    clearInterval(this.timer)
    this.el?.remove()
    this.el = undefined
  }
}
