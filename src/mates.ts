// The friends in a shared run, on the screen: a name over each of them, or at
// the edge of the view for someone out of it, their marks on the map, and what
// there is to know when one of them, or this player, is down.
import { Vector3, type Camera } from 'three'
import { dist } from './city'
import { apostrophe, left, right } from './glyphs'
import { $ } from './input'
import { hulls, rescue, type Player, type Pos, type Simulation } from './sim'

/** Set by main.ts: what to call a player, '' if nobody has said, and whether their voice is heard. */
export const mates = { name: (_: string) => '', talks: (_: string) => false }
const called = (id: string) => mates.name(id) || 'Player ' + id.replace(/^p(?=\d+$)/, '')
/** The app's own names can hold anything. */
export const plain = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
export const nameOf = (id: string) => plain(called(id))

const others = (sim: Simulation, p: Player) => Object.values(sim.state.players).filter((q) => q.id !== p.id)
/** Where to look for someone: in another building, at its door. */
const whereabouts = (sim: Simulation, p: Player, q: Player): Pos =>
  (q.inside && q.inside !== p.inside && sim.access.find((a) => a.id === q.inside)?.door) || q
const metres = (sim: Simulation, p: Player, q: Player) => {
  const a = whereabouts(sim, p, q)
  return Math.hypot(dist(a, p), a.y - p.y)
}
const state = (q: Player) => (q.hp > 0 ? '' : q.down ? 'down' : 'dead')

// ---- Over their heads ----------------------------------------------------------

type Tag = { el: HTMLElement; name: Text; note: HTMLElement; x: number; y: number }
const tags = new Map<string, Tag>()
const spot = new Vector3()
const close = 15
function tagOf(id: string) {
  let t = tags.get(id)
  if (!t) {
    const el = document.createElement('span'),
      name = document.createTextNode(''),
      note = document.createElement('b')
    const label = document.createElement('span')
    label.append(name)
    el.append(label, note)
    $('hud').insertBefore(el, $('touch'))
    tags.set(id, (t = { el, name, note, x: 0, y: 0 }))
  }
  return t
}
const put = (n: Text | HTMLElement, text: string) => {
  if (n.textContent !== text) n.textContent = text
}
/** Every frame, after the picture is drawn. `clear`: nothing may be in the way, as through a scope. */
export function follow(sim: Simulation, p: Player, camera: Camera, clear: boolean) {
  const all = others(sim, p)
  if (!all.length && !tags.size) return
  const { innerWidth: w, innerHeight: h } = window
  const shown: Tag[] = []
  for (const q of all) {
    const t = tagOf(q.id),
      { el } = t
    // The card in the middle says it all about whoever is being helped.
    el.hidden = clear || p.helping === q.id
    if (el.hidden) continue
    const how = state(q),
      far = metres(sim, p, q),
      ride = q.vehicle || q.seat ? sim.state.vehicles.find((v) => v.id === (q.vehicle || q.seat)) : undefined
    put(t.name, called(q.id))
    const at = whereabouts(sim, p, q)
    spot.set(at.x, at.y + (how ? 0.7 : ride ? Math.max(1.95, (hulls[ride.name]?.[3] ?? 1.5) + 0.25) : 2.02), at.z).project(camera)
    // Ahead but above or below the view, as someone bending over this player is, they are still ahead.
    const seen = spot.z > 0 && spot.z < 1 && Math.abs(spot.x) < 0.97
    const metric = far < close && seen ? '' : Math.round(far) + ' m'
    const word = how === 'down' ? (q.help ? 'getting up' : 'down ' + Math.ceil(q.down!) + ' s') : how
    let way = ''
    if (seen) {
      t.x = ((spot.x + 1) * w) / 2
      // Below the panels along the top.
      t.y = Math.min(Math.max(((1 - spot.y) * h) / 2, Math.min(118, h * 0.23)), h * 0.8)
    } else {
      const a = Math.atan2(at.x - p.x, p.z - at.z) - p.yaw,
        turn = Math.atan2(Math.sin(a), Math.cos(a))
      way = turn < 0 ? left : right
      t.x = turn < 0 ? 0 : w
      t.y = h * 0.4
    }
    put(t.note, [word, metric].filter(Boolean).join(' · ') + (way && ' ' + way))
    el.className = 'mate ' + how + (seen ? '' : turnOf(t.x)) + (mates.talks(q.id) ? ' talking' : '')
    // Out of the way of the sights.
    const near = Math.hypot(t.x - w / 2, t.y - h / 2) / Math.min(w, h)
    el.style.opacity = seen && near < 0.16 && !how ? (p.aim ? '0.15' : '0.7') : ''
    shown.push(t)
  }
  // Names on top of one another move apart.
  shown.sort((a, b) => b.y - a.y)
  shown.forEach((t, i) => {
    for (const o of shown.slice(0, i)) if (Math.abs(o.x - t.x) < 130 && o.y - t.y < 22) t.y = o.y - 22
    t.el.style.left = t.x.toFixed(1) + 'px'
    t.el.style.top = t.y.toFixed(1) + 'px'
  })
  if (tags.size > all.length)
    for (const [id, t] of tags)
      if (!sim.state.players[id] || id === p.id) {
        t.el.remove()
        tags.delete(id)
      }
}
const turnOf = (x: number) => (x ? ' east' : ' west')

// ---- Down, and helping up --------------------------------------------------------

let card: HTMLElement | undefined
let last = ''
/** The words for whoever is down, or helping someone who is. */
export function fallen(sim: Simulation, p: Player) {
  const down = p.hp <= 0 && !!p.down,
    friend = p.helping ? sim.state.players[p.helping] : undefined
  let text = ''
  const bar = (share: number, kind = '') => `<i class="${kind}" style="--done:${(Math.min(1, share) * 100).toFixed(0)}%"></i>`
  if (down) {
    const helper = others(sim, p).find((q) => q.hp > 0 && q.helping === p.id)
    text = helper
      ? `<strong>${nameOf(helper.id)} is helping you up</strong>` + bar((p.help ?? 0) / rescue.hold)
      : `<strong>You${apostrophe}re down</strong><span>A friend can help you up · ${Math.ceil(p.down!)} s</span>` + bar(p.down! / rescue.time, 'left')
  } else if (friend?.down) text = `<strong>Helping ${nameOf(friend.id)} up</strong><span>Keep holding</span>` + bar((friend.help ?? 0) / rescue.hold)
  else if (friend) text = `<strong>Patching up ${nameOf(friend.id)}</strong><span>${Math.ceil(friend.hp)} health</span>` + bar(friend.hp / 100)
  if (text === last) return
  last = text
  if (!card) {
    card = document.createElement('div')
    card.id = 'fallen'
    card.setAttribute('role', 'status')
    $('hud').insertBefore(card, $('touch'))
  }
  card.innerHTML = text
  $('hud').classList.toggle('down', down)
  $('hud').classList.toggle('helping', !!friend)
}
// Says once when a friend goes down.
const known = new Set<string>()
export function news(sim: Simulation, p: Player, say: (text: string) => void) {
  for (const q of others(sim, p)) {
    if (!q.down) known.delete(q.id)
    else if (!known.has(q.id)) {
      known.add(q.id)
      say(called(q.id) + ' is down')
    }
  }
}
/** The prompt beside someone who is down, or whom a medic can patch up, names them. */
export function helpPrompt(sim: Simulation, p: Player, patch = false) {
  if (patch) return 'Hold to patch up ' + nameOf(sim.patient(p)?.id ?? '')
  const q = others(sim, p)
    .filter((q) => q.down && q.inside === p.inside)
    .sort((a, b) => dist(a, p) - dist(b, p))[0]
  return q ? 'Hold to help ' + nameOf(q.id) + ' up' : ''
}

// ---- On the map ------------------------------------------------------------------

export const color = '#28ccb9'
const hurt = '#ff8a6a'
/** Marks of one size on the screen however far the map is zoomed: `unit` is a screen pixel in metres. */
export function marks(sim: Simulation, p: Player, unit: number) {
  // Friends close together: their names stand one above the other.
  const names: { x: number; y: number }[] = []
  return others(sim, p)
    .map((q) => {
      const { x, z } = whereabouts(sim, { ...p, inside: '' }, q),
        how = state(q),
        c = how ? hurt : color,
        name = { x: x / unit, y: z / unit - 12 }
      while (names.some((o) => Math.abs(o.x - name.x) < 110 && Math.abs(o.y - name.y) < 14)) name.y -= 2
      names.push(name)
      return (
        `<g transform="translate(${x.toFixed(1)} ${z.toFixed(1)}) scale(${unit.toFixed(3)})" pointer-events="none">` +
        `<circle r="7" fill="${how ? '#0e191b' : c}" stroke="${how ? c : '#0e191b'}" stroke-width="2.5"/>` +
        `<text y="${(name.y - z / unit).toFixed(0)}" font-size="13" font-weight="700" text-anchor="middle" fill="${c}" stroke="#0e191b" stroke-width="4" paint-order="stroke">${nameOf(q.id)}${how && ' · ' + how}</text></g>`
      )
    })
    .join('')
}
export const any = (sim: Simulation, p: Player) => others(sim, p).length > 0
