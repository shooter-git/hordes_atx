import { $, mobile } from './input'
import { nerves } from './nerves'

// What being hurt looks like, over the picture: claw marks on the side the blow
// came from, red coming in from there, the edges going dark with little health
// left, and the black at the end. src/nerves.ts says how much of each. After dark
// the edges are black already: there it is red that comes in instead, and what
// stands beside the player stays to be seen. The choice that turns the shake
// down turns the marks and the red down with it.

const clamp = (v: number) => Math.min(1, Math.max(0, v))

// An even spread of odd numbers, so that no edge repeats itself.
const odd = (n: number) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return v - Math.floor(v)
}
// One gash: the nail bites deep and drags out thin, and the skin tears unevenly
// on both sides of it.
function gash(x: number, y0: number, y1: number, wide: number, seed: number) {
  const left: string[] = [],
    right: string[] = [],
    n = 34
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      deep = wide * Math.pow(Math.min(1, t / 0.13), 0.55) * Math.pow(1 - t, 0.75),
      rag = (k: number) => 0.5 + 0.55 * odd(seed * 31 + i * 1.7 + k) + 0.45 * odd(seed * 17 + Math.floor(i / 4) + k * 3),
      cx = x + 7 * Math.sin(t * 2.4 + 0.3) + 0.8 * (odd(seed * 7 + Math.floor(i / 3)) - 0.5),
      y = y0 + (y1 - y0) * t
    left.push(`${(cx - deep * rag(0)).toFixed(2)} ${y.toFixed(1)}`)
    right.push(`${(cx + deep * 0.85 * rag(9)).toFixed(2)} ${y.toFixed(1)}`)
  }
  return 'M' + left.join('L') + 'L' + right.reverse().join('L') + 'Z'
}
// Three rakes of a hand, so that two in a row are never the same.
function rake(k: number) {
  const nails = [
    [-26, -36, 28, 2.9],
    [-9, -52, 46, 4.1],
    [9, -48, 54, 3.9],
    [25, -28, 38, 2.7],
  ].filter((_, i) => k !== 2 || i !== 3)
  const cut = (grow: number, drop: number, less = 0, aside = 0) =>
    nails.map(([x, a, b, w], i) => gash(x + 1.5 * Math.sin(k * 5 + i * 3) + aside, a + 5 * Math.sin(k * 3 + i) + less, b + 6 * Math.sin(k * 2 + i * 2) + drop - less, w * grow, k * 4 + i)).join('')
  // A bruise round it, the scratches beside it, the wound, and the wet in the middle.
  return `<svg viewBox="-50 -60 100 120" aria-hidden="true"><path d="${cut(2.6, 5)}" fill="#1a0202" opacity=".2"/><path d="${cut(1.8, 3)}" fill="#160101" opacity=".34"/><path d="${cut(0.24, 2, 9, 3.6)}${cut(0.2, -8, 16, -3.3)}" fill="#2a0303" opacity=".7"/><path d="${cut(1.15, 0)}" fill="#1d0202" opacity=".86"/><path d="${cut(0.7, -4, 2)}" fill="#5a0805"/><path d="${cut(0.22, -14, 5, -0.35)}" fill="#9c2a1e" opacity=".75"/></svg>`
}

type Slot = { el: HTMLElement; age: number; bearing: number }
let slots: Slot[] = [],
  smear: HTMLElement,
  glow: HTMLElement,
  dark: HTMLElement,
  red = 0,
  turn = 0
const shown = new Map<HTMLElement, string>()
function set(el: HTMLElement, value: number) {
  const v = value.toFixed(2)
  if (shown.get(el) === v) return
  shown.set(el, v)
  el.style.opacity = v
}
function build() {
  const make = (id: string, after: Element) => {
    const el = document.createElement('div')
    el.id = id
    after.after(el)
    return el
  }
  glow = make('glow', $('blood'))
  smear = make('smear', glow)
  const claws = make('claws', smear)
  dark = make('dark', $('hud'))
  slots = [0, 1, 2, 3].map((k) => {
    const el = document.createElement('div')
    el.innerHTML = rake(k % 3)
    claws.append(el)
    return { el, age: 9, bearing: 0 }
  })
}
let filter = ''

export function hurt(dt: number) {
  if (!slots.length) build()
  const n = nerves,
    { dim } = n,
    // Half of it with the shake at Reduced, and at Off only a breath of red at that edge.
    much = n.motion >= 1 ? 1 : n.motion > 0 ? 0.5 : 0.3,
    most = n.motion >= 1 ? slots.length : n.motion > 0 ? 2 : 0
  for (const m of n.marks.splice(0)) {
    // Several at once from one side are one hand, seen again.
    const off = (s: Slot) => Math.abs(Math.atan2(Math.sin(s.bearing - m.bearing), Math.cos(s.bearing - m.bearing)))
    const same = slots.find((s) => s.age < 0.45 && off(s) < 0.45)
    red = Math.max(red, much * Math.min(1, 0.45 + 0.25 * m.power))
    smear.style.setProperty('--x', (50 - 44 * Math.sin(m.bearing)).toFixed(0) + '%')
    smear.style.setProperty('--y', (50 + 44 * Math.cos(m.bearing)).toFixed(0) + '%')
    if (same) {
      same.age = Math.min(same.age, 0.2)
      continue
    }
    if (!most) continue
    const s = slots.slice(0, most).reduce((a, b) => (b.age > a.age ? b : a))
    s.age = 0
    s.bearing = m.bearing
    // Set round the middle of the view where it came from, raked aslant. From
    // behind it runs off the bottom edge, or it would lie across the weapon. On a
    // phone they are smaller and further out: there is little middle to see by.
    const tilt = [38, -30, 52, -44][turn++ % 4]
    s.el.style.transform = `translate(calc(${Math.sin(m.bearing).toFixed(3)} * ${mobile ? 'min(76vmin, 37vw)' : 'min(54vmin, 34vw)'}), ${(-(Math.cos(m.bearing) < 0 ? 45 : mobile ? 37 : 33) * Math.cos(m.bearing)).toFixed(1)}vmin) rotate(${m.bearing.toFixed(3)}rad) rotate(${tilt}deg) scale(${((mobile ? 0.72 : 1) * (0.9 + 0.16 * Math.min(2, m.power))).toFixed(2)})`
  }
  for (const s of slots) {
    s.age += dt
    set(s.el, s.age < 0.03 ? 0.6 : s.age < 0.6 ? 1 : clamp(1 - (s.age - 0.6) / 0.5))
  }
  red = Math.max(0, red - dt * 1.7)
  set(smear, red)
  const end = n.ending
  // The edges go first, and go further in with every beat of the heart.
  // The last moments have the lamp on a face, so at night they wait for it.
  const last = !end ? 0 : 0.8 + 0.2 * n.dark - 0.65 * dim * (n.dark < 1 ? 1 : 0)
  set($('blood'), clamp(end ? last : Math.max((0.8 * n.weak + 0.17 * n.pulse * n.pound) * (1 - 0.65 * dim), 0.5 * n.ring)))
  set(glow, n.dark >= 1 ? 0 : clamp(dim * Math.max(0.62 * n.weak + 0.38 * n.pulse * n.pound, end ? 0.45 : 0)))
  set(dark, n.dark)
  $('hud').classList.toggle('dying', !!end)
  // A phone keeps the picture as it is: the filter costs it a whole screen.
  if (!mobile) {
    const grey = Math.round(10 * clamp(0.55 * n.weak + (end ? 0.1 : 0))) / 10
    const next = grey ? `saturate(${(1 - grey).toFixed(1)}) contrast(${(1 + 0.12 * grey).toFixed(2)})` : ''
    if (next !== filter) $('world').style.filter = filter = next
  }
}
