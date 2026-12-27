import { parkingLabels, parkingPins, type LabelBox } from './parkingMap'
import { bolt, dash, down, drop, minus, pin, up } from './glyphs'
import { countyGarage } from './garagePlan'
import type { CameraFocus } from './focus'
import { scatter } from './recoil'
import { HitMark } from './hitMark'
import { atArmsLength, push } from './shove'
import { box, destitute, load, search } from './scavenge'
import { sightOf } from './sights'
import { svg, distress } from './symbols'
import { $, cfg, learn, persist, key, qualityNames, type Input } from './input'
import { horns } from './horns'
import { store } from './store'
import * as mates from './mates'
import { dist } from './city'
import { ammoCrate, batteryPack, chute, gunAim, kitName, payload, type Airframe, outbreaks, service, starts, type Player, type Role, type Simulation, type Sfx, type Pos, type Sighting, type Vehicle, helpUp, patchUp, fitted as kitFitted, vehicleModes, mariachi, weapons } from './sim'
import { balloonName, balloonSpec, wind } from './balloon'
import { drawn, hands, openCraft, sighting, wingMode, wingModes } from './openCraft'
import { gear as kitGear, kitByName, kits as kitSpecs, modeName } from './upgrades'
import config from './data/districts.json'
import gear from './data/gear.json'
import type { Point } from './world'
import { Vector3, type Camera } from 'three'

export const slot = 'atx-save-1'
const button = (id: string, title: string, icon = '', end = '', css = 'row') =>
  '<button id="' +
  id +
  '" class="' +
  css +
  '">' +
  (icon ? svg(icon) : '') +
  title +
  (end ? '<span class="end">' + end + '</span>' : '') +
  '</button>'
const back = button('back', 'Back', 'back', '', 'back')
export const hasSave = () => {
  try {
    return !!store.getItem(slot)
  } catch {
    return false
  }
}
let toastTimer = 0
export function toast(s: string) {
  $('toast').hidden = false
  $('toast').textContent = s
  clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => ($('toast').hidden = true), 2400)
}
export function init() {
  // A turn of its own: the page has only just been read.
  setTimeout(distress)
  $('sound').innerHTML = svg(cfg.volume ? 'sound' : 'mute')
  $('full').innerHTML = svg('full')
  $('ashes').innerHTML = Array.from(
    { length: 65 },
    () =>
      '<b style="left:' +
      Math.random() * 99 +
      '%;top:' +
      (65 + Math.random() * 45) +
      '%;animation-delay:-' +
      Math.random() * 10 +
      's;animation-duration:' +
      (4 + Math.random() * 7) +
      's"></b>'
  ).join('')
  $('cross').innerHTML = svg('cross')
}
/** `friends`: what the button beside Play with friends says; none without a relay. */
export function home(role: Role, input: Input, friends?: string) {
  $('home').hidden = false
  $('overlay').hidden = $('hud').hidden = true
  const saved = hasSave()
  const start = starts.find((a) => a.id === cfg.start) ?? starts[0]
  $('menu').innerHTML =
    (saved ? button('load', 'Continue', 'load', svg('arrows'), 'primary') : '') +
    button('play', 'New game', 'play', saved ? '' : svg('arrows'), saved ? '' : 'primary') +
    (friends === undefined ? '' : button('friends', 'Play with friends', 'friends', (friends && '<small>' + friends + '</small>') + svg('forward'), '')) +
    button('roles', 'Loadout', 'bag', '<small>' + role + '</small>' + svg('forward'), '') +
    button('starts', 'Start', 'map', '<small>' + start.name + '</small>' + svg('forward'), '') +
    button('outbreak', 'Outbreak', 'skull', '<small>' + (outbreaks[cfg.horde]?.name ?? '') + '</small>' + svg('forward'), '') +
    button('settings', 'Settings', 'settings', '', '') +
    button('controls', 'Controls', 'controls', '', '')
  $('hints').innerHTML = input.touch
    ? 'Touch controls'
    : input.pad
      ? '<kbd>D-pad</kbd><span>Navigate</span><kbd>A</kbd>Select'
      : '<kbd>' + up + '</kbd><kbd>' + down + '</kbd><span>Navigate</span><kbd>Enter</kbd>Select'
}
export function panel(title: string, html: string, subtitle = 'Hordes / ATX', css = '') {
  $('overlay').hidden = false
  const el = $('panel')
  el.className = css
  el.innerHTML = '<div class="eyebrow">' + subtitle + '</div><h2>' + title + '</h2>' + html
  el.scrollTop = 0
}
/** `note`: what saving keeps, in a run with friends. `save`: off while down. */
export function pause(friends?: string, note = '', save = true) {
  panel(
    'Paused',
    button('resume', 'Resume', 'play', svg('arrows'), 'primary') +
      button('map', 'District map', 'map') +
      (friends === undefined ? '' : button('friends', friends ? 'Friends' : 'Invite friends', 'friends', '<small>' + friends + '</small>')) +
      (save ? button('save', 'Save game') : '') +
      (note && '<p class="friends-keep">' + note + '</p>') +
      (hasSave() ? button('load', 'Load save') : '') +
      button('settings', 'Settings') +
      button('controls', 'Controls') +
      button('quit', 'Main menu')
  )
}
/** Says the graphics are gone, with a new page in place of the way into a run. */
export function reload(where: HTMLElement) {
  const run = where === $('panel')
  const note = document.createElement('p')
  note.textContent = 'This device stopped the graphics. ' + (run ? 'Save the game, then reload.' : 'Reload to play.')
  const again = document.createElement('button')
  again.className = 'primary'
  again.id = 'reload'
  again.innerHTML = svg('load') + 'Reload'
  again.onclick = () => location.reload()
  for (const way of where.querySelectorAll('#resume, #play, #load, #map, #friends')) way.remove()
  // Saving comes first: a new page starts without the run.
  if (run) where.querySelector('h2')?.after(note, $('save'), again)
  else where.prepend(note, again)
}
export function result(p: Player, won: boolean) {
  panel(
    won ? 'Austin is clear' : 'Overrun',
    '<p>' +
      p.kills +
      ' kills · ' +
      (won ? '24 hours without a single infected.' : 'Your run has ended.') +
      '</p>' +
      (hasSave() ? button('load', 'Load save', 'load') : '') +
      button('play', 'New game', 'play') +
      button('quit', 'Main menu')
  )
}
// What each class is for, in a sentence.
const traits: Record<Role, string> = {
  runner: 'Runs fastest.',
  marksman: 'Starts with a scope for rooftop shots.',
  clearer: 'Carries a shotgun for tight spaces.',
  medic: 'Heals, and helps the fallen up twice as fast, but is lightly armed.',
  mechanic: 'Repairs any vehicle by standing beside it, even a wreck, but has only short-range tools.',
  demolitionist: 'Has bigger blasts and a new pipe bomb every 20 seconds, but the slowest sprint.'
}
export function roles(role: Role) {
  panel(
    'Loadout',
    Object.entries(gear.roles)
      .map(
        ([name, e]) =>
          '<button data-role="' +
          name +
          '" class="row ' +
          (name === role ? 'active' : '') +
          '">' +
          name +
          '<small>' +
          '<b>' +
          traits[name as Role] +
          '</b>' +
          e.join(' · ') +
          '</small></button>'
      )
      .join('') +
      back,
    'Choose a starting role',
    'loadout'
  )
}
// Each start trades the classic opening for one clear advantage.
export function startPicker(current: string) {
  panel(
    'Start location',
    starts
      .map(
        (a) =>
          '<button data-start="' +
          a.id +
          '" class="row ' +
          (a.id === current ? 'active' : '') +
          '">' +
          a.name +
          '<small>' +
          a.advantage +
          '</small></button>'
      )
      .join('') + back,
    'Where the run begins'
  )
}
export function outbreakPicker(current: string) {
  panel(
    'Outbreak size',
    Object.entries(outbreaks)
      .map(
        ([id, o]) =>
          '<button data-horde="' +
          id +
          '" class="row ' +
          (id === current ? 'active' : '') +
          '">' +
          o.name +
          '<small>' +
          o.note +
          '</small></button>'
      )
      .join('') +
      '<p>Applies to the next new game. Larger outbreaks fill every street and lobby, and each wave brings more. Infected out of sight wait where they stand until you come near.</p>' +
      back,
    'How many infected'
  )
}
export function settings() {
  const labels = (arr: string[], i: number) =>
    arr.map((a, j) => '<option ' + (j === i ? 'selected' : '') + '>' + a + '</option>').join('')
  const hours = [2, 15, 30, 60, 120, 240, 600, 900, 1800, 3600]
  panel(
    'Settings',
    '<label class="row">Quality<select id="quality">' +
      labels(qualityNames, cfg.quality) +
      '</select></label>' +
      '<label class="row">Resolution<select id="adaptive">' +
      labels(['Adaptive', 'Fixed'], cfg.adaptive ? 0 : 1) +
      '</select></label>' +
      '<label class="row">Look sensitivity<input type="range" id="sensitivity" min=".15" max="2.5" step=".05" value="' +
      cfg.sensitivity +
      '"></label>' +
      '<label class="row">Stick deadzone<input type="range" id="deadzone" min=".05" max=".45" step=".01" value="' +
      cfg.deadzone +
      '"></label>' +
      '<label class="row">Invert controller<select id="invertPad">' +
      labels(['Off', 'On'], +cfg.invertPad) +
      '</select></label>' +
      '<label class="row">Invert mouse<select id="invertMouse">' +
      labels(['Off', 'On'], +cfg.invertMouse) +
      '</select></label>' +
      '<label class="row">Game clock<select id="hour">' +
      labels(
        hours.map((n) => 3600 / n + '× · ' + (n < 60 ? n + ' sec' : n / 60 + ' min')),
        hours.indexOf(cfg.hour)
      ) +
      '</select></label>' +
      '<p>Each duration is the real time for one game hour. Change it any time while paused.</p><button class="row" id="mute">Sound <small>' +
      (cfg.volume ? 'On' : 'Off') +
      '</small></button>' +
      '<label class="row">Effects volume<input type="range" id="sfx" min="0" max="1" step=".05" value="' +
      cfg.sfx +
      '"></label>' +
      '<label class="row">Music volume<input type="range" id="music" min="0" max="1" step=".05" value="' +
      cfg.music +
      '"></label><p>Map © <a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, City of Austin and USGS. <a target="_blank" rel="noopener" href="./credits.txt">Credits</a></p>' +
      back
  )
  ;($('quality') as HTMLSelectElement).onchange = (e) => {
    cfg.quality = (e.target as HTMLSelectElement).selectedIndex
    persist()
  }
  ;($('adaptive') as HTMLSelectElement).onchange = (e) => {
    cfg.adaptive = (e.target as HTMLSelectElement).selectedIndex === 0
    persist()
  }
  ;($('hour') as HTMLSelectElement).onchange = (e) => {
    cfg.hour = hours[(e.target as HTMLSelectElement).selectedIndex]
    persist()
  }
  for (const k of ['invertPad', 'invertMouse'] as const)
    $(k).onchange = (e) => {
      cfg[k] = (e.target as HTMLSelectElement).selectedIndex === 1
      persist()
    }
  for (const k of ['sensitivity', 'deadzone', 'sfx', 'music'] as const)
    $(k).oninput = (e) => {
      cfg[k] = +(e.target as HTMLInputElement).value
      persist()
    }
}
// How everything is played, and what each kit does: text for when the menu has
// long been up, fetched apart from it.
let help: typeof import('./help') | undefined,
  asked = false
function words() {
  asked = true
  if (!help)
    void import('./help').then(
      (m) => {
        help = m
        const page = document.getElementById('how')
        if (page) page.innerHTML = m.help
      },
      () => {}
    )
}
export function controls() {
  words()
  panel(
    'Controls',
    '<div id="how">' + (help?.help ?? '') + '</div>' +
      Object.keys(cfg.keys)
        .map(
          (k) =>
            '<div class="row">' +
            (k === 'turn' ? 'turn around' : k) +
            '<button class="bound" data-bind="' +
            k +
            '">' +
            key(k) +
            '</button></div>'
        )
        .join('') +
      button('reset', 'Restore defaults') +
      back,
    'Select a key to rebind'
  )
}
let roads = ''
/** Friends move on while the map is up. */
export let friendsOnMap: (() => void) | undefined
export let target: Pos | undefined
export function map(sim: Simulation, p: Player) {
  const w = sim.world,
    s = sim.state
  const path = (a: Point[]) => 'M' + a.map(([x, z]) => Math.round(x) + ',' + Math.round(z)).join(' ')
  // Room for Zilker Park where the world has it.
  const park = w.zilker,
    west = park ? -3600 : -2360,
    span = 1840 - west
  if (!roads)
    roads =
      (park
        ? '<path fill="#1d3a2a" d="' +
          [...park.outlines('lawn')]
            .map((l) => path(l) + 'Z')
            .join('') +
          '"/>'
        : '') +
      '<path fill="#114153" d="' +
      w.water.map(path).join('') +
      (park
        ? '"/><path stroke="#47564f" stroke-width="5" d="' +
          park.roads
            .filter((r) => r.foot)
            .map((r) => path(r.p))
            .join('')
        : '') +
      '"/><path stroke="#566466" stroke-width="8" d="' +
      [...w.roads, ...(park?.roads ?? [])]
        .filter((r) => !r.foot)
        .map((r) => path(r.p))
        .join('') +
      '"/><path stroke="#e4dcbd" stroke-width="6" stroke-dasharray="28 15" d="' +
      path(w.boundary ?? []) +
      'Z"/>'
  const dot = (o: Pos, color: string, r: number) => glyph(o.x, o.z, 'circle', color, r)
  const doors = new Map(sim.access.map((a) => [a.id, a.door]))
  const sounding = new Set((s.lures ?? []).map((l) => l.id))
  const sightingLabels: LabelBox[] = []
  const markers =
    sim.access.map((a) => dot(a.door, marks.entrance.color, 13)).join('') +
    s.vehicles
      .filter((a) => a.hp > 0)
      .map((a) => a.wing ? glyph(a.x, a.z, 'wing', marks.wing.color, 31) : a.bag ? glyph(a.x, a.z, 'balloon', marks.balloon.color, 31) : dot(a, marks.vehicle.color, 15))
      .join('') +
    s.pickups
      .filter((a) => a.name === ammoCrate)
      .map((a) => glyph(a.x, a.z, marks.crate.shape, marks.crate.color, 19))
      .join('') +
    s.pickups
      .filter((a) => kitNames.includes(a.name))
      .map((a) => glyph(a.x, a.z, marks.kit.shape, marks.kit.color, 30))
      .join('') +
    sim.chargers
      .map((a) => glyph(a.x, a.z, marks.pad.shape, sim.powered(a) ? marks.pad.color : spent, 22))
      .join('') +
    (s.caches ?? []).map((a) => glyph(a.x, a.z, marks.cache.shape, a.ready <= s.hours ? marks.cache.color : spent, 24)).join('') +
    // Fire stations and bell towers; a white ring while they sound.
    sim.lureSites
      .map((a) => {
        const m = a.kind === 'alarm' ? marks.alarm : marks.bells
        return glyph(a.at.x, a.at.z, m.shape, m.color, 26, '#fff3') + (sounding.has(a.id) ? glyph(a.at.x, a.at.z, 'ring', marks.sounding.color, 52) : '')
      })
      .join('') +
    // A car whose alarm is sounding.
    s.vehicles
      .filter((a) => sounding.has('car:' + a.id))
      .map((a) => glyph(a.x, a.z, 'ring', marks.sounding.color, 40))
      .join('') +
    s.zombies
      .filter((a) => a.hp > 0)
      .map((a) => dot(doors.get(a.inside) ?? a, marks.infected.color, 12))
      .join('') +
    '<g id="garage-pins"></g>' +
    // Rare infected: a faint circle where each was last seen or heard,
    // fading as the sighting ages. Faint enough that the infected show
    // through.
    sightings(s.sightings, s.tick, sightingLabels) +
    s.sectors
      .map(
        (a, i) =>
          `<g class="zone" data-zone="${i}" transform="translate(${a.x} ${a.z - 143})"><circle r="105" fill="#0e191b" stroke="${a.clear ? '#8ddfbd' : '#ded9ca'}" stroke-width="12"/><text y="4" dominant-baseline="central" font-size="161" font-weight="700" stroke="none" text-anchor="middle" fill="${a.clear ? '#8ddfbd' : '#fff9e7'}">${i + 1}</text></g>`
      )
      .join('') +
    (target ? `<circle id="map-waypoint" cx="${target.x}" cy="${target.z}" r="66" fill="${marks.waypoint.color}"/>` : '') +
    '<g id="map-mates"></g>' +
    '<path id="map-player" transform="translate(' +
    p.x +
    ' ' +
    p.z +
    ') rotate(' +
    (p.yaw * 180) / Math.PI +
    ')" d="M0 -103L64 55L0 32L-64 55Z" fill="#fff" stroke="#121315" stroke-width="13"/>'
  panel(
    'District map',
    '<div class="atlas"><div class="survey"><svg viewBox="' +
      [west, -1830, span, 4950].join(' ') +
      '" id="atlas" aria-label="Choose a waypoint">' +
      roads +
      markers +
      '</svg><div class="scale"><button id="mapNear" aria-label="Zoom in">+</button><button id="mapFar" aria-label="Zoom out">' + minus + '</button></div><span class="north">' + up + ' N</span></div><div class="directory"><div class="range"><span>Districts</span><output id="shown"></output></div><div class="list">' +
      s.sectors
        .map(
          (a, i) =>
            '<button class="row" data-district="' +
            i +
            '">' +
            '<em>' +
            String(i + 1).padStart(2, '0') +
            '</em>' +
            a.name +
            '<small style="color:' +
            (a.clear ? '#83d6aa' : '#ff976f') +
            '">' +
            (a.clear ? 'Clear' : a.count) +
            '</small></button>'
        )
        .join('') +
      '</div></div></div>' +
      legend(mates.any(sim, p)) +
      back,
    s.remaining + ' remaining / ' + s.waves + ' waves pending',
    'map'
  )
  const atlas = $('atlas') as unknown as SVGSVGElement
  const list = document.querySelector<HTMLElement>('.atlas .list')!
  const rows = [...list.querySelectorAll('button')]
  const maxZoom = 8
  let zoom = 1
  let center: Pos = p.inside ? (doors.get(p.inside) ?? p) : p
  const show = () => {
    // Count visible row labels, including when text wraps on a phone.
    const area = list.getBoundingClientRect()
    const visible = rows
      .map((row, i) => {
        const r = row.getBoundingClientRect()
        const y = (r.top + r.bottom) / 2
        return y >= area.top && y <= area.bottom ? i + 1 : 0
      })
      .filter(Boolean)
    if (!visible.length) return
    const low = visible[0],
      high = visible[visible.length - 1]
    $('shown').textContent =
      (low > 1 ? up + ' ' : '') + low + dash + high + ' / ' + rows.length + (high < rows.length ? ' ' + down : '')
  }
  list.onscroll = show
  const pins = atlas.querySelector<SVGGElement>('#garage-pins')!
  const badges = [...atlas.querySelectorAll<SVGGElement>('.zone')]
  const player = atlas.querySelector<SVGPathElement>('#map-player')!
  const mapWaypoint = atlas.querySelector<SVGCircleElement>('#map-waypoint')
  const sized = [...badges, player].map((el) => ({ el, base: el.getAttribute('transform')! }))
  let lastUnit = -1
  const company = atlas.querySelector<SVGGElement>('#map-mates')!
  friendsOnMap = () => {
    if (!atlas.isConnected) return void (friendsOnMap = undefined)
    const box = atlas.getBoundingClientRect()
    if (box.width) company.innerHTML = mates.marks(sim, p, Math.max(span / box.width, 4950 / box.height) / zoom)
  }
  function detail() {
    const box = atlas.getBoundingClientRect()
    friendsOnMap?.()
    const unit = zoom >= 2 ? Math.max(span / box.width, 4950 / box.height) / zoom : 0
    if (lastUnit === unit || !Number.isFinite(unit)) return
    lastUnit = unit
    // Keep major labels readable without obscuring entire blocks at 8×.
    const factor = unit ? Math.min(1, 12 * unit / 105) : 1
    for (const { el, base } of sized) el.setAttribute('transform', base + ' scale(' + factor + ')')
    mapWaypoint?.setAttribute('r', String(66 * factor))
    $('parking-key').hidden = !unit
    const occupied = [
      ...sightingLabels,
      { x: p.x, z: p.z, w: 115 * factor, h: 115 * factor },
      ...s.sectors.map((a) => ({ x: a.x, z: a.z - 143, w: 116 * factor, h: 116 * factor })),
    ]
    if (target) occupied.push({ x: target.x, z: target.z, w: 66 * factor, h: 66 * factor })
    pins.innerHTML = parkingLabels(zoom, unit, occupied).map(({ id, x, z, r, tile }) =>
      `<g data-parking="${id}" cursor="pointer"><title>Parking entrance</title>` +
      glyph(x, z, tile ? 'parking' : 'circle', marks.parking.color, r) + '</g>'
    ).join('')
  }
  const watcher = new ResizeObserver(() => {
    if (!list.isConnected) watcher.disconnect()
    else {
      show()
      detail()
    }
  })
  watcher.observe(atlas)
  watcher.observe(list)
  show()
  const scale = () => {
    const width = span / zoom,
      height = 4950 / zoom
    const x = Math.max(west, Math.min(1840 - width, center.x - width / 2))
    const z = Math.max(-1830, Math.min(3120 - height, center.z - height / 2))
    // Keep the centre on the map, so dragging past an edge doesn't build
    // up slack that must be dragged back first.
    center = { x: x + width / 2, y: 0, z: z + height / 2 }
    atlas.setAttribute('viewBox', [x, z, width, height].join(' '))
    detail()
    $('mapNear').setAttribute('aria-disabled', String(zoom >= maxZoom - 0.001))
    $('mapFar').setAttribute('aria-disabled', String(zoom <= 1.001))
  }
  $('mapNear').onclick = () => {
    zoom = Math.min(zoom * 2, maxZoom)
    scale()
  }
  $('mapFar').onclick = () => {
    zoom = Math.max(zoom / 2, 1)
    scale()
  }
  scale()
  // Drag to move around the map, pinch or wheel to zoom it. A press that
  // doesn't move still sets a waypoint or picks a district.
  const pointers = new Map<number, { x: number; y: number }>()
  let drag: { id: number; x: number; y: number; from: Pos; moved: boolean } | undefined
  let pinch: { d: number; zoom: number; at: DOMPoint } | undefined
  let dragged = false
  atlas.style.touchAction = 'none'
  const onMap = (x: number, y: number) => new DOMPoint(x, y).matrixTransform(atlas.getScreenCTM()!.inverse())
  // Zoom to z, keeping the map point `at` under the screen point (x, y).
  const zoomTo = (z: number, at: DOMPoint, x: number, y: number) => {
    zoom = Math.min(maxZoom, Math.max(1, z))
    scale()
    const now = onMap(x, y)
    center = { x: center.x + at.x - now.x, y: 0, z: center.z + at.y - now.y }
    scale()
  }
  const both = () => {
    const [a, b] = [...pointers.values()]
    return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
  }
  const begin = (id: number, x: number, y: number) => (drag = { id, x, y, from: center, moved: false })
  atlas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pointers.size === 1) {
      begin(e.pointerId, e.clientX, e.clientY)
      dragged = false
    } else if (pointers.size === 2) {
      // A second finger turns the drag into a pinch.
      const m = both()
      pinch = { d: m.d, zoom, at: onMap(m.x, m.y) }
      for (const id of pointers.keys()) atlas.setPointerCapture(id)
      drag = undefined
      dragged = true
    }
  })
  atlas.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId)
    if (!p) return
    p.x = e.clientX
    p.y = e.clientY
    if (pinch && pointers.size >= 2) {
      const m = both()
      zoomTo(pinch.zoom * (m.d / pinch.d), pinch.at, m.x, m.y)
      return
    }
    if (!drag || e.pointerId !== drag.id) return
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    if (!drag.moved && Math.hypot(dx, dy) < 6) return
    if (!drag.moved) {
      drag.moved = true
      atlas.setPointerCapture(e.pointerId)
      atlas.classList.add('dragging')
    }
    // Map units per screen pixel: the view fits inside the box.
    const box = atlas.getBoundingClientRect()
    const unit = Math.max(span / zoom / box.width, 4950 / zoom / box.height)
    center = { x: drag.from.x - dx * unit, y: 0, z: drag.from.z - dy * unit }
    scale()
  })
  const release = (e: PointerEvent) => {
    if (!pointers.delete(e.pointerId)) return
    if (pinch) {
      // One finger left from a pinch carries on as a drag.
      if (pointers.size < 2) pinch = undefined
      const [id, p] = [...pointers.entries()][0] ?? []
      if (id !== undefined && p) begin(id, p.x, p.y)
      return
    }
    if (!drag || e.pointerId !== drag.id) return
    dragged = drag.moved
    drag = undefined
    atlas.classList.remove('dragging')
  }
  atlas.addEventListener('pointerup', release)
  atlas.addEventListener('pointercancel', release)
  atlas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      // Trackpad pinches arrive as wheel events with small, fine steps.
      zoomTo(zoom * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), onMap(e.clientX, e.clientY), e.clientX, e.clientY)
    },
    { passive: false }
  )
  rows.forEach((row, i) => {
    const g = atlas.querySelector<SVGGElement>('[data-zone="' + i + '"]')!
    const focus = () => {
      atlas.querySelector('.focused')?.classList.remove('focused')
      list.querySelector('.focused')?.classList.remove('focused')
      row.classList.add('focused')
      g.classList.add('focused')
      center = s.sectors[i]
      scale()
    }
    row.onfocus = focus
    row.onpointerenter = focus
    g.onpointerenter = () => {
      if (zoom <= 1.001 && !drag && !pinch) focus()
    }
    g.onclick = (e) => {
      e.stopPropagation()
      if (dragged) dragged = false
      else row.click()
    }
  })
  atlas.onclick = (e) => {
    if (dragged) {
      dragged = false
      return
    }
    const svg = e.currentTarget as SVGSVGElement
    const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM()!.inverse())
    const gate = parkingPins.get((e.target as Element).closest('[data-parking]')?.getAttribute('data-parking') ?? '')
    setTarget(sim, { x: gate?.[0] ?? point.x, y: 0, z: gate?.[1] ?? point.y })
    $('back').click()
  }
}
export function setTarget(sim: Simulation, a: Pos | undefined) {
  target = a ? { x: a.x, y: sim.ground(a.x, a.z), z: a.z } : undefined
}
const time = (hour: number) =>
  [Math.floor(hour), Math.floor((hour % 1) * 60)].map((n) => String(n).padStart(2, '0')).join(':')
const hinted = new Set<string>()
let info = 0,
  damage = 0,
  last = -10,
  life = 0
const hits = new HitMark()
function html(id: string, t: string) {
  const el = $(id)
  if (el.dataset.last !== t) {
    el.dataset.last = t
    el.innerHTML = t
  }
}
// What Fire is set to in the Grackle, and how much of it is left.
const kitNames = [...Object.values(kitName), mariachi]
// Every mark the district map draws, by shape and colour, so none is told
// apart by colour alone; aircraft are vehicles like any other. The legend
// draws the same glyphs.
type Shape = 'parking' | 'wing' | 'balloon' | 'circle' | 'square' | 'diamond' | 'triangle' | 'ring' | 'arrow'
const marks: Record<string, { label: string; shape: Shape; color: string }> = {
  you: { label: 'You', shape: 'arrow', color: '#ffffff' },
  infected: { label: 'Infected', shape: 'circle', color: '#ff6340' },
  sighting: { label: 'Rare infected, last seen', shape: 'ring', color: '#ffb37a' },
  entrance: { label: 'Entrance', shape: 'circle', color: '#ffce77' },
  parking: { label: 'Parking', shape: 'parking', color: '#3b75db' },
  wing: { label: 'Paramotor', shape: 'wing', color: '#77f1e0' },
  balloon: { label: 'Hot air balloon', shape: 'balloon', color: '#ffb14a' },
  vehicle: { label: 'Vehicle', shape: 'circle', color: '#7dbada' },
  crate: { label: 'Supply crate', shape: 'square', color: '#ffd34d' },
  cache: { label: 'Ammo cache', shape: 'diamond', color: '#d9c25a' },
  pad: { label: 'Charging pad', shape: 'ring', color: '#6fe39a' },
  kit: { label: 'Upgrade kit', shape: 'triangle', color: '#ff8a3d' },
  alarm: { label: 'Fire alarm', shape: 'square', color: '#ff3b3b' },
  bells: { label: 'Church bells', shape: 'diamond', color: '#c9b2ff' },
  sounding: { label: 'Sounding', shape: 'ring', color: '#ffffff' },
  mate: { label: 'Friend', shape: 'circle', color: mates.color },
  waypoint: { label: 'Waypoint', shape: 'circle', color: '#ffad5a' },
}
// Spent caches and pads without power turn grey.
const spent = '#6d6a5c'
function glyph(x: number, y: number, shape: Shape, color: string, r: number, outline = '') {
  const stroke = outline ? ' stroke="' + outline + '" stroke-width="' + r * 0.3 + '"' : ''
  switch (shape) {
    case 'parking':
      return `<g transform="translate(${x} ${y}) scale(${r/10})"><rect x="-10" y="-10" width="20" height="20" rx="4" fill="${color}" stroke="#091831" stroke-width="1.5"/><path fill="#fff" pointer-events="none" fill-rule="evenodd" d="M-5 7V-7H1Q6-7 6-2Q6 3 1 3H-1.5V7ZM-1.5-4V0H1Q2.6 0 2.6-2Q2.6-4 1-4Z"/></g>`
    case 'wing':
      return `<g transform="translate(${x} ${y}) scale(${r / 10})" fill="${color}"><path d="M-11 0 Q-10-11 0-11 Q10-11 11 0 Q0-6-11 0"/><path d="M-9-2L0 7L9-2 M0 7V-5" stroke="${color}" stroke-width="1.65" fill="none"/><circle cy="8" r="3"/></g>`
    case 'balloon':
      return `<g transform="translate(${x} ${y}) scale(${r / 10})" fill="${color}"><path d="M0-12C-12-12-11-1-3 5H3C11-1 12-12 0-12Z"/><path d="M-2.4 5L-1.8 8M2.4 5L1.8 8" stroke="${color}" stroke-width="1" fill="none"/><rect x="-2.6" y="8" width="5.2" height="3.8" rx=".8"/></g>`
    case 'square':
      return `<rect x="${x - r}" y="${y - r}" width="${2 * r}" height="${2 * r}" fill="${color}"${stroke}/>`
    case 'diamond':
      return `<path d="M${x} ${y - r * 1.3}L${x + r * 1.3} ${y}L${x} ${y + r * 1.3}L${x - r * 1.3} ${y}Z" fill="${color}"${stroke}/>`
    case 'triangle':
      return `<path d="M${x} ${y - r * 1.2}L${x + r * 1.1} ${y + r * 0.8}L${x - r * 1.1} ${y + r * 0.8}Z" fill="${color}"${stroke}/>`
    case 'ring':
      return `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${color}" stroke-width="${r * 0.4}"/>`
    case 'arrow':
      return `<path d="M${x} ${y - r}L${x + r * 0.62} ${y + r * 0.55}L${x} ${y + r * 0.3}L${x - r * 0.62} ${y + r * 0.55}Z" fill="${color}" stroke="#121315" stroke-width="${r * 0.13}"/>`
    default:
      return `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"${stroke}/>`
  }
}
// Rare infected: a faint circle where each was last seen or heard, fading
// as the sighting ages. Labels of sightings close together stack below
// one another rather than overprint.
function sightings(all: Record<string, Sighting> | undefined, tick: number, labels: LabelBox[]) {
  const placed: { x: number; y: number }[] = []
  return Object.values(all ?? {})
    .sort((a, b) => a.z - b.z)
    .map((g) => {
      const fresh = Math.max(0.4, 1 - (tick - g.tick) / 60 / 600)
      const name = g.kind[0].toUpperCase() + g.kind.slice(1)
      let y = g.z + 110
      while (placed.some((q) => Math.abs(q.x - g.x) < 260 && Math.abs(q.y - y) < 56)) y += 56
      placed.push({ x: g.x, y })
      labels.push({ x: g.x, z: y - 18, w: 130, h: 30 })
      const c = marks.sighting.color
      return (
        `<g class="sighting" opacity="${fresh.toFixed(2)}"><title>${name}: last seen or heard here</title>` +
        `<circle cx="${g.x}" cy="${g.z}" r="60" fill="${c}" fill-opacity=".2" stroke="${c}" stroke-opacity=".85" stroke-width="9" stroke-dasharray="18 12"/>` +
        `<text x="${g.x}" y="${y}" font-size="52" font-weight="700" text-anchor="middle" fill="${c}" stroke="#0e191b" stroke-width="12" paint-order="stroke">${name}</text></g>`
      )
    })
    .join('')
}
// A faint dashed circle, as drawn on the map.
const sighted = () =>
  `<span><svg viewBox="-12 -12 24 24" aria-hidden="true"><circle r="9" fill="${marks.sighting.color}" fill-opacity=".2" stroke="${marks.sighting.color}" stroke-opacity=".85" stroke-width="1.8" stroke-dasharray="3.4 2.2"/></svg>${marks.sighting.label}</span>`
function legend(friends: boolean) {
  const item = (m: { label: string; shape: Shape; color: string }, outline = '') =>
    (m === marks.parking ? '<span id="parking-key" hidden>' : '<span>') +
    '<svg viewBox="-12 -12 24 24" aria-hidden="true">' + glyph(0, 0, m.shape, m.color, m.shape === 'ring' ? 7 : 8, outline) + '</svg>' + m.label + '</span>'
  return (
    '<div class="legend">' +
    item(marks.you) +
    (friends ? item(marks.mate) : '') +
    item(marks.parking) +
    item(marks.infected) +
    sighted() +
    item(marks.entrance) +
    item(marks.vehicle) +
    item(marks.wing) +
    item(marks.balloon) +
    item(marks.crate) +
    item(marks.cache) +
    item(marks.pad) +
    item(marks.kit) +
    item(marks.alarm, '#fff3') +
    item(marks.bells, '#fff3') +
    item(marks.sounding) +
    item(marks.waypoint) +
    '<span class="zones"><svg viewBox="-12 -12 24 24" aria-hidden="true"><circle r="9" fill="#0e191b" stroke="#ded9ca" stroke-width="2"/><text y="1" dominant-baseline="central" text-anchor="middle" font-size="11" font-weight="700" fill="#fff9e7">1</text></svg>District (green: clear)</span>' +
    '<span class="muted">Grey: spent or no power</span>' +
    '<span class="hint">Select a destination</span>' +
    '</div>'
  )
}
function selected(v: Vehicle): string | undefined {
  const list = vehicleModes(v)
  return v.mode && list.includes(v.mode) ? v.mode : list[0]
}
// The ground vehicle's selected equipment and what it has left.
function equipped(v: Vehicle, sim: Simulation) {
  const muted = (s: string) => '<span class="muted">' + s + '</span>'
  const mode = selected(v)
  const extra = kitFitted(v, 'trailer') ? ' ' + muted(v.cargo ? '· crate aboard' : '· trailer empty') : ''
  if (!mode) return Math.abs(v.speed * 2.237).toFixed() + ' mph' + extra
  const name = muted(modeName[mode] + ' ')
  const fed = (mode === 'hose' || mode === 'foam') && sim.hydrant(v) ? ' ' + muted('· filling') : ''
  switch (mode) {
    case 'hose':
      return name + '<strong>' + Math.ceil(v.water ?? 0) + '</strong> ' + muted('s') + fed
    case 'foam':
      return name + '<strong>' + Math.ceil(v.foam ?? 0) + '</strong> ' + muted('s') + fed
    case 'spikes':
      return name + '<strong>' + (v.flares ?? 0) + '</strong> <b>/</b> ' + muted(String(kitGear.spikes.count))
    case 'bowgun': {
      const g = v.gun!
      return name + (g.reload ? 'Reloading' : '<strong>' + g.ammo + '</strong> <b>/</b> ' + muted(String(g.reserve)))
    }
    default: {
      const on = mode === 'lights' ? v.lights : mode === 'lamp' ? v.lamp : mode === 'jingle' ? v.jingle : v.grill
      return name + '<strong>' + (on ? 'on' : 'off') + '</strong>' + extra
    }
  }
}
// In a harness: how the wing flies on the small line, what is in the hands on
// the large one.
function strapped(v: Vehicle, p: Player, altitude: number, input: Input) {
  const w = v.wing!,
    muted = (s: string) => '<span class="muted">' + s + '</span>'
  const flight = !w.fuel ? 'No fuel' : w.landed ? (v.speed > 0.5 ? (w.throttle > 0.5 ? 'Launch' : 'Runout') :
    input.touch ? 'Stick up to launch' : 'Hold ' + (input.pad ? 'RB' : key('forward')) + ' to launch') :
    w.brake > 0.5 ? (v.speed < 7 ? 'Stall' : 'Flare') :
    w.throttle < 0.05 ? 'Glide' : input.touch ? '' : (w.vy > 0 ? '+' : '') + w.vy.toFixed(1) + ' m/s'
  return (
    '<small>' + Math.round(v.speed * 2.237) + ' mph · ' + Math.round(altitude * 3.281) + ' ft · ' + w.fuel.toFixed(1) + ' L' + (flight && ' · ') + flight +
    (v.dusting ? ' · spraying ' + Math.ceil(v.dust ?? 0) + ' s' : '') + '</small>' +
    (wingMode(v) === 'flares' ? muted('Flares ') + '<strong>' + (v.flares ?? 0) + '</strong> <b>/</b> ' + muted(String(kitGear.flares.count))
    : wingMode(v) === 'duster' ? muted('Spray ') + '<strong>' + (v.dusting ? 'on' : 'off') + '</strong> ' + muted(Math.ceil(v.dust ?? 0) + ' s')
    : !w.gun && drawn(v) < 1 ? muted(p.gear[p.slot].name + (input.touch ? ' holstered' : ' · ' + (input.pad ? 'RT' : 'Fire') + ' to draw'))
    : inHand(p))
  )
}
// In a basket: where the winds at hand would take it, over what is in the hands.
const winds = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
// What Fire works for the pilot of a balloon, and what is left of it.
function racked(v: Vehicle, p: Player, sim: Simulation) {
  const muted = (s: string) => '<span class="muted">' + s + '</span>',
    of = (n: number | undefined, most: number) => '<strong>' + (n ?? 0) + '</strong> <b>/</b> ' + muted(String(most))
  switch (v.driver === p.id ? wingMode(v) : '') {
    case 'rimgun':
      return muted('Rim gun ') + (v.gun!.reload ? 'Reloading' : of(v.gun!.ammo, v.gun!.reserve))
    case 'bombs':
      return muted('Bombs ') + of(v.bombs, kitGear.bombs.count) + (sim.predictDrop(p.id)?.low ? ' <strong class="warn">too low</strong>' : '')
    case 'fireworks':
      return muted('Fireworks ') + of(v.shells, kitGear.fireworks.count)
    case 'anchor': {
      const a = v.bag!.anchor,
        most = kitGear.anchor.height
      return muted('Anchor ') + (a ? '<strong>' + (a.on ? 'holding' : a.up ? 'coming up' : 'dropping') + '</strong>'
        : v.y - sim.support(v.x, v.z, v.y + 0.4).y > most ? muted('· below ' + Math.round(most * 3.281) + ' ft') : '<strong>ready</strong>')
    }
    default:
      return inHand(p)
  }
}
function adrift(v: Vehicle, p: Player, altitude: number, sim: Simulation, input: Input) {
  const { hours } = sim.state,
    held = racked(v, p, sim)
  const b = v.bag!,
    toward = (up: number) => winds[(Math.round(wind(v.y + up, hours).toward / (Math.PI / 4)) + 16) % 8]
  const how = b.landed
    ? b.fuel ? 'Hold ' + (input.touch ? 'Burn' : input.pad ? 'RB' : key('forward')) + ' to rise' : 'No propane'
    : Math.abs(b.vy) < 0.15 ? 'Level' : (b.vy > 0 ? '+' : '') + b.vy.toFixed(1) + ' m/s'
  const feet = Math.round(altitude * 3.281) + ' ft',
    fuel = Math.ceil(b.fuel) + ' L',
    low = altitude > balloonSpec.look
  // One line on a phone, where the buttons begin just above it.
  if (input.touch)
    return (
      '<small>' + (b.landed ? '' : feet + ' · ') + how + ' · ' + fuel + (b.leak > 0.02 ? ' · leak ' + Math.ceil(b.leak * 100) + '%' : '') +
      ' · to ' + toward(0) + ', up ' + toward(balloonSpec.look) + (low ? ', down ' + toward(-balloonSpec.look) : '') + '</small>' + held
    )
  return (
    '<small>' + Math.round(v.speed * 2.237) + ' mph · ' + feet + ' · ' + how + ' · ' + fuel +
    (b.leak > 0.02 ? ' · leaking ' + Math.ceil(b.leak * 100) + '%' : '') +
    '<br>Wind to ' + toward(0) + ' · higher ' + toward(balloonSpec.look) + (low ? ' · lower ' + toward(-balloonSpec.look) : '') + '</small>' + held
  )
}
// The weapon in the hands of someone aboard an open craft.
function inHand(p: Player) {
  const muted = (s: string) => '<span class="muted">' + s + '</span>',
    a = p.gear[p.slot]
  if (weapons[a.name].kind === 'melee') return muted(a.name + ' · no room to swing')
  return muted(a.name + ' ') + (p.reload ? 'Reloading' : '<strong>' + a.ammo + '</strong> <b>/</b> ' + muted(String(a.reserve)))
}
function armed(air: Airframe) {
  const muted = (s: string) => '<span class="muted">' + s + '</span>'
  switch (air.arm ?? 'gun') {
    case 'thermite':
      return muted('Thermite ') + '<strong>' + (air.rack ?? payload.rack) + '</strong> <b>/</b> ' + muted(String(payload.rack))
    case 'flame':
      return muted('Flame ') + '<strong>' + Math.ceil(air.fuel ?? 0) + '</strong> ' + muted('s')
    case 'light':
      return muted('Light ') + '<strong>' + (air.light ? 'on' : 'off') + '</strong>'
    case 'siren':
      return muted('Siren ') + '<strong>' + (air.siren ? 'on' : 'off') + '</strong>'
    case 'winch':
      return muted('Winch ') + '<strong>' + (air.sling ? (air.sling.crate ? 'crate' : 'car') + '</strong> ' + muted('on the line') : 'empty</strong>')
    case 'thermal':
      return muted('Thermal ') + '<strong>' + (air.thermal ? 'on' : 'off') + '</strong>'
    case 'speaker':
      return muted('Speaker ') + '<strong>call</strong> ' + muted('to the sight')
    default:
      return muted('M249 ') + (air.reload ? 'Reloading' : '<strong>' + air.ammo + '</strong> <b>/</b> ' + muted(String(air.reserve)))
  }
}
// One mark for the M249, every frame: where its rounds will strike the street
// or a building, along the airframe when stowed or wherever the mount has
// slewed to under the gun sight. With nothing in reach, 400 m out.
let sight: HTMLElement | undefined
function pipper(sim: Simulation, p: Player, camera: Camera, zoomed: boolean, assisted: boolean) {
  if (!sight) {
    sight = document.createElement('span')
    sight.className = 'pipper'
    $('hud').appendChild(sight)
  }
  const ride = sim.state.vehicles.find((v) => v.id === p.vehicle)
  let shown = false
  if (ride?.air && !zoomed) {
    const aim = gunAim(ride),
      c = Math.cos(aim.pitch)
    const dx = Math.sin(aim.yaw) * c,
      dy = Math.sin(aim.pitch),
      dz = -Math.cos(aim.yaw) * c
    const below = (t: number) => aim.y + dy * t <= sim.support(aim.x + dx * t, aim.z + dz * t, aim.y + dy * t + 0.5).y
    let reach = 400
    for (let t = 2; t <= 400; t += 2)
      if (below(t)) {
        // Close in on the surface to a few centimetres.
        let a = t - 2
        reach = t
        for (let i = 0; i < 6; i++) {
          const m = (a + reach) / 2
          if (below(m)) reach = m
          else a = m
        }
        break
      }
    const v = new Vector3(aim.x + dx * reach, aim.y + dy * reach, aim.z + dz * reach).project(camera)
    shown = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05
    if (shown) {
      sight.style.left = ((v.x + 1) * 50).toFixed(2) + '%'
      sight.style.top = ((1 - v.y) * 50).toFixed(2) + '%'
    }
  }
  // From a harness a round keeps the craft's own way: where it will go, once
  // that is far enough from the reticle to matter.
  const lead = openCraft(ride) && sighting(p, ride) ? sim.lead(p.id, assisted) : undefined
  if (lead) {
    const v = new Vector3(lead.x, lead.y, lead.z).project(camera)
    const off = Math.hypot((v.x * innerWidth) / 2, (v.y * innerHeight) / 2)
    shown = v.z < 1 && off > 7 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05
    if (shown) {
      sight.style.left = ((v.x + 1) * 50).toFixed(2) + '%'
      sight.style.top = ((1 - v.y) * 50).toFixed(2) + '%'
    }
  }
  sight.classList.toggle('lead', !!lead)
  sight.hidden = !shown
}
let crossWide = 1
export function hud(
  sim: Simulation,
  p: Player,
  input: Input,
  camera: Camera,
  events: Sfx[],
  dt: number,
  focus: CameraFocus
) {
  const s = sim.state,
    item = p.gear[p.slot],
    now = performance.now()
  $('hud').dataset.player = p.id
  // A kit in the hands is about to be fitted.
  if (p.carry && !asked) words()
  $('touch').hidden = !input.touch
  const lens = $('scope')
  const zoomed = focus.progress > 0
  if (zoomed) {
    lens.dataset.shape = focus.kind
    lens.style.opacity = String(focus.opacity)
    lens.style.setProperty('--enter', String(1.23 - 0.23 * focus.progress))
    const power = focus.scale.toFixed(1).replace(/\.0$/, '') + '×'
    if ($('power').textContent !== power) $('power').textContent = power
  }
  lens.hidden = !zoomed
  $('zoom-step').hidden = !focus.adjustable
  const ride = s.vehicles.find((v) => v.id === p.vehicle),
    flying = ride?.air,
    own = p.hp > 0 && sighting(p, ride)
  // On a phone in the air, the district box gives way to the aircraft panel;
  // the map still names the district.
  $('bearing').hidden = zoomed
  $('heading').hidden = zoomed || (input.touch && !!flying)
  const sighted = zoomed || (own && p.aim && p.reload <= 0 && !!sightOf(item.name).line)
  $('cross').hidden = !own || sighted
  if (zoomed && focus.kind === 'round') {
    lens.style.setProperty('--dx', focus.drift.x.toFixed(3))
    lens.style.setProperty('--dy', focus.drift.y.toFixed(3))
  }
  // The crosshair opens with the scatter the next shot would have.
  if (!sighted && own) {
    const wide = Math.round(Math.min(1.9, 1 + scatter(p) * 34) * 50) / 50
    if (wide !== crossWide) $('cross').style.setProperty('--wide', String((crossWide = wide)))
  }
  // The gun sight is a camera picture, not a scope: keep the notices.
  $('markers').hidden = $('prompt').hidden = zoomed
  $('notice').hidden = zoomed && focus.kind !== 'sight'
  if (input.touch) {
    const panel = $('touch')
    const phase = p.rig?.phase
    const jumping = phase === 'freefall' ? 'pull' : phase === 'deploy' || phase === 'canopy' ? 'flare' : ''
    const driving = ride?.wing ? 'wing' : ride?.bag ? 'bag' : ride?.air ? 'flying' : jumping || String(!!p.vehicle)
    if (panel.dataset.driving !== driving) {
      panel.dataset.driving = driving
      panel.querySelector('.jump')!.textContent = ride?.wing ? 'Flare' : ride?.bag ? 'Vent' : ride?.air ? 'Up' : ride ? 'Brake' : jumping === 'pull' ? 'Pull' : jumping === 'flare' ? 'Flare' : 'Jump'
      panel.querySelector('.cycle')!.textContent = ride?.air ? 'Down' : 'Swap'
    }
    // Under a wing the big button draws, then fires, and Stow gives the hands
    // back to the controls.
    const grip = !ride?.wing ? '' : ride.wing.gun ? 'gun' : wingMode(ride) === hands ? 'controls' : 'kit'
    if (panel.dataset.grip !== grip) panel.dataset.grip = grip
    // A driver has Fire only for a kit it works, and it says what that does.
    const kit = driving === 'true' && ride && ride.hp > 0 ? (selected(ride) ?? '') : ''
    if (panel.dataset.kit !== kit) panel.dataset.kit = kit
    const fires = grip === 'controls' ? 'Draw' : !kit || kit === 'bowgun' ? 'Fire' : kit === 'hose' || kit === 'foam' ? 'Spray' : modeName[kit]
    const trigger = panel.querySelector('.fire')!
    if (trigger.textContent !== fires) trigger.textContent = fires
    const horn = String(!!ride && ride.hp > 0 && !!horns[ride.name])
    if (panel.dataset.horn !== horn) panel.dataset.horn = horn
    const several = String(!!ride && openCraft(ride) && wingModes(ride).length > 1)
    if (panel.dataset.kits !== several) panel.dataset.kits = several
    const button = panel.querySelector('.aim')
    if (button?.getAttribute('aria-pressed') !== String(p.aim))
      button?.setAttribute('aria-pressed', String(p.aim))
  }
  if (events.some((e) => e.id === p.id && e.type === 'hurt')) damage = 0.83
  if (events.some((e) => e.id === p.id && e.type === 'pickup' && e.name === ammoCrate)) {
    info = 3.4
    html(
      'notice',
      p.vehicle
        ? 'Resupplied &nbsp; / &nbsp; +' + config.grackle.refill + ' rounds, fresh battery'
        : 'Battery pack and belts &nbsp; / &nbsp; install them at the Grackle'
    )
  }
  if (events.some((e) => e.id === p.id && e.type === 'pickup' && e.name === batteryPack)) {
    info = 3
    html('notice', 'Battery installed &nbsp; / &nbsp; +' + config.grackle.refill + ' rounds')
  }
  const fitted = events.find((e) => e.id === p.id && e.type === 'pickup' && e.name.startsWith('Fitted '))
  if (fitted) {
    const kit = kitByName.get(fitted.name.slice(7))
    info = 3
    html('notice', fitted.name.slice(7) + ' fitted to the ' + (kit ? (kitSpecs[kit].vehicle === balloonName ? 'balloon' : kitSpecs[kit].vehicle) : 'Grackle') + (kit && help ? ' &nbsp; / &nbsp; ' + help.kitNotes[kit] : ''))
  }
  const note = events.find((e) => e.id === p.id && e.type === 'pickup' && e.name.startsWith('Note:'))
  if (note) {
    info = 3.5
    html('notice', note.name.slice(5))
  }
  // Loose rounds, unless there is something more to say; and the last resort
  // of somebody with nothing left.
  const rounds = events.find((e) => e.id === p.id && e.type === 'pickup' && e.name.startsWith('Rounds:'))
  if (rounds && info <= 0) {
    info = 1.6
    html('notice', '+' + rounds.name.slice(7))
  }
  const found = events.find((e) => e.id === p.id && e.type === 'pickup' && e.name.startsWith('Found:'))
  if (found) {
    info = 2.4
    html('notice', weapons[found.name.slice(6)].reload ? load(found.name.slice(6)) + ', at the bottom of a pocket' : found.name.slice(6) + ' patched up')
  } else if (info <= 0 && !p.vehicle && p.hp > 0 && destitute(p)) {
    info = 0.2
    html('notice', p.idle > 0.3 ? 'Searching your pockets ' + Math.floor((p.idle / search.time) * 100) + '%' : 'Nothing left &nbsp; / &nbsp; get clear and stand still to search your pockets')
  }
  if (events.some((e) => e.id === p.id && e.type === 'pickup' && e.name === 'Repaired')) {
    info = 3
    html('notice', 'Grackle repaired')
  }
  // Work in progress beside the airframe, and charging on a pad.
  const job = s.vehicles.find((v) => v.air?.mechanic === p.id)
  if (job?.air) {
    const need = job.hp > 0 ? service.repair : service.field
    info = 0.3
    html('notice', 'Repairing ' + Math.floor(((job.air.repair ?? 0) / need) * 100) + '% &nbsp; / &nbsp; stay beside the airframe')
  } else if (p.carry && info <= 0) {
    const kit = kitByName.get(p.carry)
    info = 0.3
    html('notice', kit ? 'Carrying the ' + p.carry.toLowerCase() + ' &nbsp; / &nbsp; fit it to a ' + kitSpecs[kit].vehicle : p.carry === batteryPack ? 'Carrying a battery pack' : p.carry === mariachi ? 'Carrying the mariachi speaker &nbsp; / &nbsp; Use to throw it' : 'Carrying ' + p.carry)
  } else if ((p.fish ?? 0) > 1 && info <= 0) {
    info = 0.3
    html('notice', 'Fishing ' + Math.floor(((p.fish ?? 0) / kitGear.tackle.time) * 100) + '% &nbsp; / &nbsp; keep still')
  }
  if (ride?.air?.landed && info <= 0) {
    const pad = sim.charger(ride)
    if (pad && ride.air.battery < 1) {
      info = 0.3
      html('notice', 'Charging at ' + pad.name + ' &nbsp; / &nbsp; ' + Math.floor(ride.air.battery * 100) + '%')
    }
  }
  // Calls and recovery from a charging pad.
  const word = (name: string) => events.some((e) => e.type === 'pickup' && e.name === name)
  if (word('Grackle called')) {
    info = 4
    html('notice', 'Grackle inbound &nbsp; / &nbsp; climbing over the skyline to this pad')
  } else if (word('Grackle landed')) {
    info = 4
    html('notice', 'The Grackle has landed on the pad')
  } else if (word('Recovery requested')) {
    info = 4
    html('notice', 'Recovery crew dispatched &nbsp; / &nbsp; a rebuilt Grackle reaches the Sixth and Guadalupe roof in 30 min')
  } else if (word('Grackle rebuilt')) {
    info = 4
    html('notice', 'Rebuilt Grackle waiting on the Sixth and Guadalupe roof')
  }
  const herd = events.find((e) => e.type === 'pickup' && e.id === 'herd')
  if (herd) {
    const [from, to] = herd.name.slice(5).split(' > ')
    info = 5
    html('notice', 'A herd is moving from ' + from + ' toward ' + to)
  }
  if (events.some((e) => e.type === 'exit' && e.name === 'Parachute')) {
    info = 4
    html('notice', 'Ballistic parachute deployed')
  }
  if (flying && !flying.landed && flying.battery < 0.15 && info <= 0) {
    info = 2.5
    html('notice', flying.battery > 0 ? 'Battery low &nbsp; / &nbsp; land on a charging pad or find a supply drop' : 'Battery empty &nbsp; / &nbsp; auto-landing')
  }
  if (events.some((e) => e.type === 'spawn')) {
    info = 3.4
    html('notice', 'Breach &nbsp; / &nbsp; ' + s.waves + ' waves left')
  }
  if (life !== p.hp && p.hp === 100 && s.tick <= 10) {
    info = 4
    html('notice', 'Clear every district. Hold for 24 hours.')
  }
  // Two things no button shows: said once a visit, until they have been used.
  if (ride && events.some((e) => e.type === 'horn' && e.id === ride.id)) learn('horn')
  const hint = (what: keyof typeof cfg.learnt, line: string) => {
    if (cfg.learnt[what] || hinted.has(what) || info > 0) return
    hinted.add(what)
    info = 5
    html('notice', line)
  }
  if (ride && horns[ride.name] && s.tick > 10)
    hint('horn', (input.touch ? 'Hold Horn' : 'Hold ' + (input.pad ? 'B' : key('horn'))) + ' &nbsp; / &nbsp; the horn draws the infected to you')
  if (!p.vehicle && !p.rig && p.hp > 0 && events.some((e) => e.id === p.id && e.type === 'hurt'))
    hint('turn', (input.touch ? 'Double-tap the view' : input.pad ? 'B' : key('turn')) + ' &nbsp; / &nbsp; turn right around')
  // BASE: an altimeter and the next action, from exit to the packed rig.
  const rig = p.rig
  if (rig && !p.vehicle) {
    const below = sim.support(p.x, p.z, p.y + 0.3).y,
      agl = Math.max(0, p.y - below)
    const keys = input.touch ? { pull: 'Pull', flare: 'hold Flare', steer: 'stick back brakes, sideways turns' } : { pull: 'Space', flare: 'hold Space', steer: 'S brakes, A and D turn' }
    let line = ''
    if (rig.phase === 'freefall') line = 'Freefall &nbsp; ' + Math.round(agl) + ' m &nbsp; / &nbsp; ' + keys.pull + ' to pull'
    else if (rig.phase === 'deploy') line = 'Opening &nbsp; ' + Math.round(agl) + ' m'
    else if (rig.phase === 'canopy')
      line =
        Math.round(agl) + ' m &nbsp; ' + rig.speed.toFixed(0) + ' m/s &nbsp; sink ' + Math.max(0, -p.vy).toFixed(1) +
        ' &nbsp; / &nbsp; ' + (agl < 4 ? '<strong>Flare</strong> (' + keys.flare + ')' : keys.steer)
    else if (rig.phase === 'spent' && rig.pack !== undefined)
      line = 'Packing canopy ' + Math.floor((rig.pack / chute.repack) * 100) + '% &nbsp; / &nbsp; stand still'
    if (line) {
      info = 0.2
      html('notice', line)
    }
  }
  if (events.some((e) => e.id === p.id && e.type === 'pickup' && e.name === 'Canopy packed')) {
    info = 3
    html('notice', 'Canopy packed &nbsp; / &nbsp; ready to jump')
  }
  life = p.hp
  damage = Math.max(0, damage - dt * 1.5)
  info -= dt
  $('blood').style.opacity = String(Math.max(damage, (30 - p.hp) / 50))
  html('hit', hits.update(events, p, dt))
  if (info <= 0) html('notice', '')
  mates.follow(sim, p, camera, zoomed)
  mates.fallen(sim, p)
  mates.news(sim, p, toast)
  pipper(sim, p, camera, zoomed && focus.kind !== 'sight', input.touch || input.pad)
  if (now - last < 80) return
  last = now
  const here = p.inside ? (sim.access.find((a) => a.id === p.inside)?.door ?? p) : p
  const district = s.sectors.reduce((a, b) => (dist(a, here) <= dist(b, here) ? a : b))
  const day = Math.floor(s.hours / 24) + 1
  const bearing = ((Math.round((p.yaw * 180) / Math.PI) % 360) + 360) % 360
  const direction = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(bearing / 45) % 8]
  const count = Math.ceil(p.hp)
  html(
    'top',
    `<span><small>Day ${day}</small>${svg('clock')}${time(s.hours % 24)}</span><span><small>Infected</small><b>${s.remaining}</b></span><span><small>Clear streak</small>${time(s.streak)} <span class="muted">/ 24h</span><i style="--hold:${Math.min(100, (s.streak / 24) * 100)}%"></i></span>`
  )
  html(
    'heading',
    `<small>${input.touch ? 'District' : (input.pad ? 'View' : key('map')) + ' · Map'}</small>${district.name} <b>${district.count || 'Clear'}</b>`
  )
  html('bearing', `<i></i><span>${direction} <b>${String(bearing).padStart(3, '0')}°</b></span><i></i>`)
  html(
    'health',
    `<span class="${count <= 30 ? 'critical' : ''}">${svg('health')}${count}</span><i style="--hp:${count}%"></i>`
  )
  const car = s.vehicles.find((v) => v.id === p.vehicle)
  const air = car?.air
  const wing = car?.wing
  const altitude = air || wing || car?.bag ? Math.max(0, car!.y - sim.support(car!.x, car!.z, car!.y + 0.3).y) : 0
  html(
    'ammo',
    wing
      ? strapped(car!, p, altitude, input)
      : car?.bag
      ? adrift(car, p, altitude, sim, input)
      : air
      ? '<small>' +
          car!.name +
          ' · ' +
          Math.ceil(car!.hp) +
          '% · ' +
          Math.abs(car!.speed * 2.237).toFixed() +
          '&nbsp;mph · ' +
          Math.round(altitude * 3.281) +
          '&nbsp;ft · ' +
          Math.ceil(air.battery * 100) +
          '%&nbsp;battery</small>' +
          armed(air)
      : car
      ? '<small>' +
          car.name +
          ' · ' +
          Math.ceil(car.hp) +
          '% · ' +
          Math.abs(car.speed * 2.237).toFixed() +
          '&nbsp;mph</small>' +
          equipped(car, sim)
      : '<small>' +
          item.name +
          ' · ' +
          p.kills +
          ' kills</small>' +
          (p.reload
            ? 'Reloading'
            : '<strong>' +
              item.ammo +
              '</strong> <b>/</b> <span class="muted">' +
              item.reserve +
              '</span>')
  )
  // The Use key hint, and the touch Use button, appear only when pressing it
  // would do something; a status line such as 'Grackle inbound' shows alone.
  const text = wing && (!wing.landed || input.touch) || (car?.bag && input.touch && !sim.actionable(p.id)) ? '' : sim.prompt(p.id),
    usable = sim.actionable(p.id),
    patches = text === patchUp,
    helps = text === helpUp || patches
  html(
    'prompt',
    p.helping ? '' : text ? (usable ? '<kbd>' + (input.touch ? (patches ? 'Heal' : helps ? 'Help' : 'Use') : input.pad ? 'X' : key('use')) + '</kbd> ' : '') + (helps ? mates.helpPrompt(sim, p, patches) : text) : ''
  )
  const use = $('touch').querySelector<HTMLElement>('.use')
  if (use) {
    // In the air Use changes over from the gun to the controls.
    const stow = !!wing?.gun && !usable,
      label = stow ? 'Stow' : car ? 'Exit' : patches ? 'Heal' : helps ? 'Help' : 'Use'
    use.hidden = !usable && !stow
    if (use.textContent !== label) use.textContent = label
  }
  // Room on a phone for one more button, only while there is someone to shove.
  const shove = $('touch').querySelector<HTMLElement>('.shove')
  if (shove) shove.hidden = !!p.vehicle || !!p.seat || (!!p.rig && p.rig.phase !== 'spent') || !(sim.active ?? s.zombies).some((m) => atArmsLength(p, m, push.reach + 0.5))
  let markers = ''
  const mark = (o: Pos, label: string, range: number, raise: number) => {
    if (dist(o, p) > range) return
    const v = new Vector3(o.x, o.y + raise, o.z).project(camera)
    if (v.z > 1 || v.z < 0 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) return
    markers +=
      '<span class="pin" style="left:' +
      ((v.x + 1) * 50).toFixed(2) +
      '%;top:' +
      ((1 - v.y) * 50).toFixed(2) +
      '%">' +
      label +
      '</span>'
  }
  for (const a of sim.access) {
    if (a.id === countyGarage) continue
    if (p.inside === a.id) {
      mark({ ...a, z: a.z - a.d / 2 + 1 }, up + ' Roof', 50, 4)
      mark({ ...a, z: a.z + a.d / 2 - 1 }, 'Exit', 50, 2.3)
    } else if (p.roof === a.id) mark({ x: a.roofX, y: a.roofY, z: a.roofZ }, down + ' Lobby', 100, 1.6)
    else if (!p.inside && !p.roof) mark(a.door, up + ' Entry', 45, 3.6)
  }
  // The thermal camera reads warm bodies through roofs, walls and the dark.
  const ride0 = s.vehicles.find((v) => v.id === p.vehicle)
  if (ride0?.air?.thermal) {
    const range = kitGear.thermal.range
    const warm = (sim.active ?? s.zombies)
      .filter((m) => m.hp > 0 && Math.abs(m.x - p.x) < range && Math.abs(m.z - p.z) < range && dist(m, p) < range)
      .sort((a, b) => dist(a, p) - dist(b, p))
      .slice(0, kitGear.thermal.max)
    for (const m of warm) {
      const at = m.inside ? (sim.access.find((a) => a.id === m.inside) ?? m) : m
      const v = new Vector3(m.inside ? m.x : at.x, m.y + 1, m.inside ? m.z : at.z).project(camera)
      if (v.z > 1 || v.z < 0 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) continue
      markers += '<span class="heat' + (m.kind === 'brood' || m.kind === 'gorger' ? ' big' : '') + '" style="left:' + ((v.x + 1) * 50).toFixed(2) + '%;top:' + ((1 - v.y) * 50).toFixed(2) + '%"></span>'
    }
  }
  // Pilots see the three nearest supply drops; walkers only a close one.
  const drops = s.pickups
    .filter((a) => a.name === ammoCrate && !p.inside)
    .sort((a, b) => dist(a, p) - dist(b, p))
    .slice(0, flying ? 3 : 1)
  for (const a of drops) mark(a, drop + ' Ammo ' + Math.round(Math.hypot(dist(a, p), a.y - p.y)) + ' m', flying ? 1500 : 60, 1.2)
  // Powered charging pads within reach of the battery.
  if (flying)
    for (const c of sim.chargers.filter((c) => sim.powered(c)).sort((a, b) => dist(a, p) - dist(b, p)).slice(0, 2))
      mark(c, bolt + ' ' + c.name + ' ' + Math.round(Math.hypot(dist(c, p), c.y - p.y)) + ' m', 3000, 2)
  const lootVisible=(y:number)=>!p.roof||p.roof===countyGarage&&Math.abs(y-p.y)<2
  // Loose rounds lie as thick as the dead: only the nearest box says so.
  let loose: Pos | undefined
  for (const a of s.pickups) {
    if (a.name === ammoCrate || p.inside !== a.inside || !lootVisible(a.y)) continue
    if (!a.until) mark(a, a.name, 14, 1.1)
    else if (!loose || dist(a, p) < dist(loose, p)) loose = a
  }
  if (loose) mark(loose, box, 9, 0.6)
  // Caches are resupply points, so they are signposted from further away.
  for (const a of s.caches ?? [])
    if (p.inside === a.inside && lootVisible(a.y) && !p.vehicle)
      mark(a, a.ready <= s.hours ? 'Ammo' : 'Ammo · restocking', 60, 1)
  if (!p.vehicle && !p.inside && !p.roof)
    for (const v of s.vehicles) if (v.hp > 0) mark(v, v.name, v.wing || v.bag ? 90 : 13, 2.3)
  if (target) {
    if (dist(target, p) < 10) target = undefined
    else {
      const a = Math.atan2(target.x - p.x, p.z - target.z) - p.yaw
      const x = 50 + Math.min(42, Math.max(-42, Math.atan2(Math.sin(a), Math.cos(a)) * 56))
      markers +=
        '<span class="pin destination" style="--position:' + x + '%">' + pin + ' ' + Math.round(dist(target, p)) + ' m</span>'
    }
  }
  html('markers', markers)
}
