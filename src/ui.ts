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
import { $, bound, cfg, choose, defaults, key, keyIf, learn, persist, qualityNames, type Input } from './input'
import { handheld } from './device'
import { horns } from './horns'
import { hurt } from './hurt'
import { outageHour } from './gridPower'
import { afterDark, goggles, offered } from './lamp'
import { epitaph } from './epitaph'
import { Goals, outside, supply, wayTo, wording, type Device } from './goals'
import { breachWords, crowded, crowdWords, herdOf, herdWords, last as lastFew, lastRounds, noMore, noRounds, nothingLeft } from './placeWords'
import { low, Quiet } from './quiet'
import { standing as tagAt, type Box } from './tags'
import { byDistrict, patches } from './stains'
import * as mates from './mates'
import { dist } from './city'
import { ammoCrate, batteryPack, recall, stretch, chute, gunAim, kitName, payload, type Airframe, outbreaks, service, starts, type Player, type Role, type Simulation, type Sfx, type Pos, type Sighting, type Vehicle, helpUp, patchUp, fitted as kitFitted, vehicleModes, mariachi, supplied, weapons } from './sim'
import { balloonName, balloonSpec, wind } from './balloon'
import { imager } from './thermal'
import { drawn, hands, openCraft, sighting, wingMode, wingModes } from './openCraft'
import { gear as kitGear, kitByName, kits as kitSpecs, modeName } from './upgrades'
import { checkpoint, former, kept, list, type Entry, type Where } from './saves'
import { auto } from './store'
import config from './data/districts.json'
import gear from './data/gear.json'
import type { Point } from './world'
import { Vector3, type Camera } from 'three'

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
const tidy = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
/** When in its run a save was made. */
export const moment = (e: Entry) => (e.key === former ? 'Earlier save' : `Day ${Math.floor(e.hours / 24) + 1}, ${time(e.hours % 24)}`)
const written = (at: number) =>
  new Date(at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
/** Who was in it, what is left to do and when it was kept. */
export const about = (e: Entry) =>
  [
    e.where === 'crew' && (e.who.length ? 'With ' + tidy(e.who.join(', ')) : 'With friends'),
    e.key !== former && `${e.left.toLocaleString()} infected left`,
    e.at && written(e.at),
  ]
    .filter(Boolean)
    .join(' · ')
const loadButton = (e: Entry | undefined, title: string, icon = '', css = 'row', small = '') =>
  e
    ? button('load', title, icon, `<small>${small || moment(e)}</small>`, css).replace('<button', `<button data-save="${e.key}"`)
    : ''
/** How much play lies between a checkpoint and now. */
export function earlier(ticks: number) {
  const m = Math.round(ticks / 3600),
    h = Math.floor(m / 60)
  return (m < 1 ? 'Under a minute' : m < 60 ? m + (m === 1 ? ' minute' : ' minutes') : h + (h === 1 ? ' hour' : ' hours')) + ' earlier'
}
const heading = (where: Where) => `<h3 class="runs">${where === 'solo' ? 'On your own' : 'With friends'}</h3>`
/** Every run put away, to go on with or to delete. */
export function saves() {
  const lists = (['solo', 'crew'] as const).map((where) => {
    const all = kept(where).map(
      (e) =>
        `<div class="row run"><button data-save="${e.key}">${moment(e)}<small>${about(e)}</small></button>` +
        `<button class="bound" data-drop="${e.key}" aria-label="Delete the save: ${moment(e)}">Delete</button></div>`
    )
    return all.length ? heading(where) + all.join('') : ''
  })
  const own = checkpoint()
  if (own)
    lists.push(
      '<h3 class="runs">Last checkpoint</h3>' +
        `<div class="row run"><button data-save="${auto}">${moment(own)}<small>${about(own)}</small></button>` +
        `<button class="bound" data-drop="${auto}" aria-label="Delete the checkpoint: ${moment(own)}">Delete</button></div>`
    )
  panel('Saved games', (lists.join('') || '<p>Nothing saved yet.</p>') + back, 'Up to three on your own, three with friends', 'saves')
}
/** With every place taken: which of them this run goes over. */
export function replace(where: Where) {
  panel(
    'Replace a save?',
    `<p>All three places for games ${where === 'solo' ? 'on your own' : 'with friends'} are taken. Pick the one this game should replace, or go back and keep them.</p>` +
      list(where)
        .map((e) => `<button class="row over" data-over="${e.key}">${moment(e)}<small>${about(e)}</small></button>`)
        .join('') +
      back,
    'No free place',
    'saves'
  )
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
  soundShown()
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
  const own = kept('solo'),
    crew = kept('crew'),
    spare = checkpoint(),
    // Whichever is the later: what they saved, or what the run kept of itself.
    last = spare && spare.at > (own[0]?.at ?? 0) ? spare : own[0],
    saved = !!last
  const start = starts.find((a) => a.id === cfg.start) ?? starts[0]
  $('menu').innerHTML =
    loadButton(last, 'Continue', 'load', 'primary', spare && last ? (last === spare ? 'Checkpoint' : 'Your save') + '<br>' + moment(last) : '') +
    button('play', 'New game', 'play', saved ? '' : svg('arrows'), saved ? '' : 'primary') +
    (friends === undefined ? '' : button('friends', 'Play with friends', 'friends', (friends && '<small>' + friends + '</small>') + svg('forward'), '')) +
    (own.length + +!!spare > 1 || crew.length ? button('saves', 'Saved games', 'clock', svg('forward'), '') : '') +
    button('roles', 'Class', 'bag', '<small>' + role + '</small>' + svg('forward'), '') +
    button('starts', 'Where', 'map', '<small>' + start.name + '</small>' + svg('forward'), '') +
    button('outbreak', 'How many', 'skull', '<small>' + (outbreaks[cfg.horde]?.note.match(/[\d,]+/)?.[0] ?? '') + '</small>' + svg('forward'), '') +
    button('settings', 'Settings', 'settings', '', '') +
    button('controls', 'Controls', 'controls', '', '')
  hints(input)
}
/** How to get about the menu with what is in hand. */
export function hints(input: Input) {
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
/** `note`: what saving keeps, in a run with friends. `save`: off while down. `run`: how it is going. `last`: the save to go back to. */
export function pause(friends?: string, note = '', save = true, run?: { where: string; how: string }, last?: Entry) {
  panel(
    'Paused',
    '<p id="behind" class="friends-keep" hidden><span></span><span id="line" style="display:block"></span></p>' +
      (run?.how ?? '') +
      button('resume', 'Resume', 'play', svg('arrows'), 'primary') +
      button('map', 'District map', 'map') +
      (friends === undefined ? '' : button('friends', friends ? 'Friends' : 'Invite friends', 'friends', '<small>' + friends + '</small>')) +
      (save ? button('save', 'Save game', 'save') : '') +
      (note && '<p class="friends-keep">' + note + '</p>') +
      loadButton(last, 'Load save', 'load') +
      button('settings', 'Settings', 'settings') +
      button('controls', 'Controls', 'controls') +
      button('quit', 'Main menu', 'home'),
    run?.where,
    'paused'
  )
}
/**
 * The menu a run is paused in, when it isn't: with friends in it the run goes on, and so do the infected.
 * `line`: how the connection between them is.
 */
export function behind(shared: boolean, p: Player, line = '') {
  const el = document.getElementById('behind')
  if (!el) return
  const title = shared ? 'The run goes on' : 'Paused',
    head = $('panel').querySelector('h2')!,
    how = p.hp > 0 ? 'Your health is ' + Math.ceil(p.hp) + '. Your friends play on, and you can be hurt while you read this.' : p.down ? 'You are down. A friend can still help you up.' : 'You died.'
  if (head.textContent !== title) head.textContent = title
  el.hidden = !shared
  if (!shared) return
  const [said, link] = el.children
  if (said.textContent !== how) said.textContent = how
  // Not oftener than it can be read.
  if (link.textContent !== line && (!link.textContent || performance.now() - told > 1000)) {
    link.textContent = line
    told = performance.now()
  }
}
let told = 0
/** Where and when it is, and the goal with what the quiet interface leaves out: for the menu a run is paused in. */
export function standing(sim: Simulation, p: Player) {
  const s = sim.state,
    goal = goals.now(sim, p),
    stat = (n: string, what: string) => '<span><b>' + n + '</b>' + what + '</span>'
  return {
    where: s.sectors[goals.district(sim, p)].name + ', day ' + (Math.floor(s.hours / 24) + 1) + ', ' + time(s.hours % 24),
    how:
      '<div class="standing"><p><strong>' + goal.title + '</strong>' + (goal.text && '<br>' + goal.text) + '</p>' +
      stat(s.remaining.toLocaleString('en-US'), 'infected left') +
      stat(s.sectors.filter((a) => a.clear).length + ' of ' + s.sectors.length, 'districts clear') +
      stat(String(p.kills), p.kills === 1 ? 'kill' : 'kills') +
      '</div>',
  }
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
  for (const way of where.querySelectorAll('#resume, #play, #load, #saves, #map, #friends')) way.remove()
  // Saving comes first: a new page starts without the run.
  if (run) where.querySelector('h2')?.after(note, $('save'), again)
  else where.prepend(note, again)
}
/**
 * `last`: the save to go back to. `own`: what this run kept of itself. Nearest
 * to where they were comes first: that, or else a save of this very run.
 */
export function result(sim: Simulation, p: Player, won: boolean, last?: Entry, own?: Entry, alone = true) {
  if (!won) {
    const { who, tally } = epitaph(sim, p),
      near = own ?? (alone && last?.run && last.run === sim.state.saved ? last : undefined),
      // Beside a checkpoint it has the sign of the saved games, so that the two are told apart.
      load = (css?: string) => loadButton(last, 'Load save', own ? 'clock' : 'load', css)
    panel(
      'Overrun',
      `<p class="who">${who}</p><p>${tally}</p>` +
        (own
          ? button('checkpoint', 'Last checkpoint', 'load', `<small>${earlier(sim.state.tick - (own.tick ?? 0))}</small>`, 'primary').replace('<button', `<button data-save="${auto}"`)
          : near
            ? load('primary')
            : '') +
        button('play', 'Try again', 'play', '', near ? 'row' : 'primary') +
        (near && !own ? '' : load()) +
        button('quit', 'Main menu', 'home'),
      undefined,
      'result'
    )
    return
  }
  panel(
    'Austin is clear',
    '<p>' +
      p.kills +
      (p.kills === 1 ? ' kill · ' : ' kills · ') +
      '24 hours without a single infected.' +
      '</p>' +
      loadButton(last, 'Load save', 'load') +
      button('play', 'New game', 'play') +
      button('quit', 'Main menu', 'home')
  )
}
/** A second before the end can be answered: what they were pressing in the fight is not meant for it. Then, but for a finger, it shows where they are. */
export function breath(show: boolean) {
  const rows = [...$('panel').querySelectorAll('button')]
  for (const b of rows) b.disabled = true
  setTimeout(() => {
    for (const b of rows) b.disabled = false
    if (!show || !rows[0].isConnected) return
    document.body.classList.add('steered')
    rows[0].focus()
  }, 1000)
}
// What each class is for, in a sentence.
const traits: Record<Role, string> = {
  runner: 'Fastest on foot. Outrun what you cannot fight.',
  marksman: 'A scope for the far end of the street, a rifle for the near one.',
  clearer: 'A shotgun for doorways, lobbies and crowds.',
  medic: 'Heals twice as fast, heals friends, and gets them up sooner. Lightly armed.',
  mechanic: 'Mends any vehicle by standing beside it, even a wreck.',
  demolitionist: 'Bigger blasts and a new pipe bomb every 20 seconds. Slowest on foot.'
}
/** The class kept from last time. */
export const roleOf = (kept: string) => (kept in traits ? kept : 'runner') as Role
export function roles(role: Role) {
  panel(
    'Class',
    '<div class="cards">' +
      Object.entries(gear.roles)
        .map(
          ([name, e]) =>
            '<button data-role="' + name + '" class="card' + (name === role ? ' active' : '') + '">' +
            svg(name) + '<strong>' + name + '</strong><b>' + traits[name as Role] + '</b><small>' + e.join(' · ') + '</small></button>'
        )
        .join('') +
      '</div>' +
      back,
    'Who you are',
    'classes'
  )
}
// Each start trades the classic opening for one clear advantage.
export function startPicker(current: string) {
  panel(
    'Where to start',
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
    'Six ways to begin',
    'loadout'
  )
}
export function outbreakPicker(current: string) {
  panel(
    'How many',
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
      '<p>For the next new game. The bigger the outbreak, the fuller every street and lobby, and the more come in with each breach.</p>' +
      back,
    'The size of the outbreak',
    'loadout'
  )
}
// A group of settings under a heading, and one setting in it: `note` explains
// it, and stands under it as part of it.
const group = (title: string, ...rows: string[]) =>
  '<div class="group" role="group" aria-label="' + title + '"><h3>' + title + '</h3>' + rows.join('') + '</div>'
const setting = (row: string, id: string, note = '') =>
  '<div class="setting">' + row + (note && '<p id="' + id + '-note">' + note + '</p>') + '</div>'
/** `off`: it is not theirs to choose now. */
const choice = (id: string, title: string, options: string[], at: number, note = '', off = false) =>
  setting(
    '<label class="row">' + title + '<select id="' + id + '"' + (note && ' aria-describedby="' + id + '-note"') + (off ? ' disabled' : '') + '>' +
      options.map((a, i) => '<option ' + (i === at ? 'selected' : '') + '>' + a + '</option>').join('') +
      '</select></label>',
    id,
    note
  )
type Slider = 'brightness' | 'sensitivity' | 'deadzone' | 'sfx' | 'music'
const percent = (id: Slider) => Math.round(cfg[id] * 100) + '%'
const slider = (id: Slider, title: string, min: number, max: number, step: number) =>
  setting(
    '<label class="row">' + title + '<input type="range" id="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + cfg[id] +
      '" aria-valuetext="' + percent(id) + '"><span class="value" aria-hidden="true">' + percent(id) + '</span></label>',
    id
  )
// The menu steps aside while Brightness is moved, and a moment longer where it
// goes by steps: the street of the run behind it is what to judge by.
let judging = 0
function aside() {
  const { classList } = $('overlay')
  classList.add('aside')
  clearTimeout(judging)
  judging = window.setTimeout(() => classList.remove('aside'), 900)
}
// How much of a blow, a crash and the road is seen in the view.
const shakes = [1, 0.4, 0]
/** `clock`: seconds of play to a game hour, in this run or for the next one. `hosted`: the run is a friend's, and so is its clock. */
export function settings(clock: number, hosted = false) {
  const hours = [2, 15, 30, 60, 120, 240, 600, 900, 1800, 3600]
  panel(
    'Settings',
    '<div class="groups">' +
      group(
        'Picture',
        choice('quality', 'Quality', qualityNames, cfg.quality),
        choice('adaptive', 'Resolution', ['Adaptive', 'Fixed'], cfg.adaptive ? 0 : 1),
        slider('brightness', 'Brightness', 0.6, 2, 0.05),
        choice('shake', 'Shake and claw marks', ['Full', 'Reduced', 'Off'], shakes.indexOf(cfg.shake)),
        choice('interface', 'Interface', ['Quiet', 'Full'], cfg.quiet ? 0 : 1, 'Quiet shows health, rounds and news when they matter. Full keeps everything on the screen.')
      ) +
      group(
        'Controls',
        slider('sensitivity', 'Look sensitivity', 0.15, 2.5, 0.05),
        slider('deadzone', 'Stick deadzone', 0.05, 0.45, 0.01),
        choice('invertPad', 'Invert controller', ['Off', 'On'], +cfg.invertPad),
        choice('invertMouse', 'Invert mouse', ['Off', 'On'], +cfg.invertMouse)
      ) +
      group(
        'Game',
        choice(
          'hour',
          'Game clock',
          hours.map((n) => 3600 / n + '× · ' + (n < 60 ? n + ' sec' : n / 60 + ' min')),
          hours.indexOf(clock),
          hosted ? 'The host sets the clock for this run.' : 'Each duration is the real time for one game hour. Change it any time while paused.',
          hosted
        )
      ) +
      group(
        'Sound',
        choice('mute', 'All sound', ['Off', 'On'], +cfg.volume),
        slider('sfx', 'Effects volume', 0, 1, 0.05),
        slider('music', 'Music volume', 0, 1, 0.05),
        choice('steady', 'Music plays', ['At moments', 'All the time'], +cfg.steady, 'At moments leaves long stretches with only the street to hear.'),
        // A phone places sound the same way for both.
        handheld ? '' : choice('speakers', 'Listening on', ['Headphones', 'Speakers'], +cfg.speakers)
      ) +
      '</div><div class="colophon">' + back +
      '<p>Map © <a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, City of Austin and USGS. <a target="_blank" rel="noopener" href="./credits.txt">Credits</a></p></div>',
    undefined,
    'settings'
  )
  const chosen = (id: string, set: (i: number) => void) => {
    const list = document.getElementById(id)
    if (list)
      list.onchange = (e) => {
        set((e.target as HTMLSelectElement).selectedIndex)
        persist()
      }
  }
  chosen('quality', (i) => choose('quality', i))
  chosen('adaptive', (i) => (cfg.adaptive = i === 0))
  chosen('shake', (i) => (cfg.shake = shakes[i]))
  chosen('interface', (i) => (cfg.quiet = i === 0))
  chosen('invertPad', (i) => (cfg.invertPad = i === 1))
  chosen('invertMouse', (i) => (cfg.invertMouse = i === 1))
  chosen('hour', (i) => choose('hour', hours[i]))
  chosen('mute', (i) => (cfg.volume = i === 1))
  chosen('steady', (i) => (cfg.steady = i === 1))
  chosen('speakers', (i) => (cfg.speakers = i === 1))
  for (const id of ['brightness', 'sensitivity', 'deadzone', 'sfx', 'music'] as const)
    $(id).oninput = (e) => {
      const at = e.target as HTMLInputElement
      cfg[id] = +at.value
      at.setAttribute('aria-valuetext', percent(id))
      at.nextElementSibling!.textContent = percent(id)
      if (id === 'brightness' && !at.matches(':active')) aside()
      persist()
    }
}
/** Sound on or off, on the menu's button. */
export function soundShown() {
  $('sound').innerHTML = svg(cfg.volume ? 'sound' : 'mute')
}
const deviceOf = (input: Input): Device => (input.touch ? 'touch' : input.pad ? 'pad' : 'keys')
/** What there is to do, and what the screen says of it (src/goals.ts). */
export const goals = new Goals()
goals.teacher.taught = () => {
  cfg.taught = true
  persist()
}
goals.teacher.learnt = learn
/** As a run begins: the controls to someone new, from where they left off, or a word on the quiet screen to someone who knew another. `again`: all of it, whoever it is. */
export function teach(first: boolean, again: boolean) {
  // Someone new, or who has all of it on show, has nothing to be told of that.
  if (first && !again) learn('quiet')
  const known = first && again ? [] : Object.keys(cfg.learnt).filter((id) => cfg.learnt[id])
  goals.teacher.begin(first, again || !cfg.quiet ? [...known, 'quiet'] : known)
}
/** Nobody has played here before. */
export const first = () => !cfg.taught && !kept('solo').length && !kept('crew').length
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
        explain()
      },
      () => {}
    )
}
function explain() {
  const page = document.getElementById('how')
  if (!help || !page) return
  page.innerHTML = page.dataset.devices!.split(' ').map((d) => help!.how(d as Device, keyIf, voice)).join('<p>With a mouse and keyboard</p>')
  $('tips').innerHTML = help.help(keyIf)
}
// The keys that can be changed, by what they do.
const actions: Record<string, string> = {
  forward: 'Forward',
  back: 'Back',
  left: 'Left',
  right: 'Right',
  use: 'Use, get in or out',
  reload: 'Reload',
  sprint: 'Run',
  jump: 'Jump, brake',
  cycle: 'Change gear',
  map: 'Map',
  pause: 'Pause',
  fire: 'Fire',
  aim: 'Aim',
  shove: 'Shove',
  turn: 'Turn around',
  horn: 'Horn',
  lamp: 'Headlamp on or off',
  goggles: 'Night vision goggles',
  arm: 'Next kit',
  status: 'Show everything',
  talk: 'Talk to friends',
}
// Talking is only where there are friends to talk to (src/friends).
const voice = !!import.meta.env?.VITE_RELAY,
  listed = Object.keys(defaults).filter((k) => k !== 'talk' || voice)
export function controls(input: Input) {
  const device = deviceOf(input),
    // Nothing to rebind on a phone. A laptop with a touch screen has keys as well.
    keys = device !== 'touch' || input.desk
  panel(
    'Controls',
    '<div id="how" data-devices="' + device + (keys && device === 'touch' ? ' keys' : '') + '"></div>' +
      (keys
        ? listed
            .map((k) => '<div class="row">' + actions[k] + '<button class="bound' + (bound(k) ? '' : ' none') + '" data-bind="' + k + '">' + key(k) + '</button></div>')
            .join('') + button('reset', 'Restore defaults')
        : '') +
      '<div id="tips"></div>' +
      back,
    keys ? 'Select a key to rebind' : 'On this screen'
  )
  words()
  explain()
}
/** An action gave its key up to the one just set. */
export const moved = (action: string) => listed.includes(action) && toast(actions[action].split(',')[0] + (bound(action) ? ' is on ' + key(action) + ' now' : ' has no key now'))
let roads = ''
/** Friends move on while the map is up. */
export let friendsOnMap: (() => void) | undefined
export let target: Pos | undefined
export function map(sim: Simulation, p: Player, everyone = sim.state.zombies) {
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
  const doors = new Map(sim.access.map((a) => [a.id, a.door])),
    home = goals.district(sim, p)
  const sounding = new Set((s.lures ?? []).map((l) => l.id)),
    // Once the power is gone, for whoever has none: where they were told of them.
    pair = !p.goggles && s.hours >= (s.outage ?? outageHour) ? doors.get(sim.crewCase?.inside ?? '') : undefined
  goals.teacher.charted = true
  glance(sim, p)
  const known = infected(sim, p, doors, everyone),
    trek = herd(everyone)
  const sightingLabels: LabelBox[] = []
  const markers =
    crowds(s.sectors, everyone, doors) +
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
    (pair ? glyph(pair.x, pair.z, marks.goggles.shape, marks.goggles.color, 36) : '') +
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
    (trek ? arrow(trek) : '') +
    '<g id="garage-pins"></g>' +
    // Rare infected: a faint circle where each was last seen or heard,
    // fading as the sighting ages. Faint enough that the infected show
    // through.
    sightings(known.rare, s.tick, sightingLabels) +
    s.sectors
      .map(
        (a, i) =>
          `<g class="zone" data-zone="${i}" transform="translate(${a.x} ${a.z - 143})"><circle r="105" fill="#0e191b" stroke="${a.clear ? '#8ddfbd' : '#ded9ca'}" stroke-width="12"/><text y="4" dominant-baseline="central" font-size="161" font-weight="700" stroke="none" text-anchor="middle" fill="${a.clear ? '#8ddfbd' : '#fff9e7'}">${i + 1}</text></g>`
      )
      .join('') +
    // Over the numbers: the last few are no use under one.
    '<g id="map-known" pointer-events="none"></g>' +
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
            '<button class="row' + (i === home ? ' here' : '') + '" data-district="' +
            i +
            '">' +
            '<em>' +
            String(i + 1).padStart(2, '0') +
            '</em>' +
            a.name +
            '<small class="' +
            crowded(a.count).toLowerCase() +
            '">' +
            crowdWords(a.count) +
            '</small></button>'
        )
        .join('') +
      '</div></div></div>' +
      legend(
        new Set([
          mates.any(sim, p) && 'mate',
          known.dots.length + known.few.length && 'infected',
          known.rare.length && 'sighting',
          trek && 'herd',
          s.vehicles.some((a) => a.wing && a.hp > 0) && 'wing',
          s.vehicles.some((a) => a.bag && a.hp > 0) && 'balloon',
          s.pickups.some((a) => a.name === ammoCrate) && 'crate',
          s.pickups.some((a) => kitNames.includes(a.name)) && 'kit',
          pair && 'goggles',
          sounding.size && 'sounding',
          target && 'waypoint',
        ])
      ) +
      back,
    'Day ' + (Math.floor(s.hours / 24) + 1) + ', ' + time(s.hours % 24) + ' · ' + s.remaining.toLocaleString('en-US') + ' left' +
      (s.infiltration && s.waves > 0 ? ' · ' + s.waves + (s.waves === 1 ? ' breach' : ' breaches') + ' to come' : ''),
    'map'
  )
  const atlas = $('atlas') as unknown as SVGSVGElement
  const list = document.querySelector<HTMLElement>('.atlas .list')!
  const rows = [...list.querySelectorAll('button')]
  const maxZoom = 8
  let zoom = 1
  let center: Pos = p.inside ? (doors.get(p.inside) ?? p) : p
  const show = () => {
    // The word of a scroll comes a moment after it, and the map may be closed by then.
    if (!list.isConnected) return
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
  // As large on the screen however far out the map is: the last few larger still.
  const marked = atlas.querySelector<SVGGElement>('#map-known')!
  const pip = (px: number, outline?: string) => (a: Pos) => glyph(a.x, a.z, 'circle', marks.infected.color, Math.max(12, px), outline)
  const company = atlas.querySelector<SVGGElement>('#map-mates')!
  friendsOnMap = () => {
    if (!atlas.isConnected) return void (friendsOnMap = undefined)
    const box = atlas.getBoundingClientRect()
    if (box.width) company.innerHTML = mates.marks(sim, p, Math.max(span / box.width, 4950 / box.height) / zoom)
  }
  function detail() {
    const box = atlas.getBoundingClientRect()
    friendsOnMap?.()
    const px = Math.max(span / box.width, 4950 / box.height) / zoom
    if (Number.isFinite(px)) marked.innerHTML = known.dots.map(pip(2.2 * px)).join('') + known.few.map(pip(3.6 * px, '#1a0d08')).join('')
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
  // The row for where they are, if it is further down the list: until they
  // scroll it themselves, however the phone is turned.
  let scrolled = 0
  const settle = () => {
    if (Math.abs(list.scrollTop - scrolled) > 1) return
    list.scrollTop = Math.max(0, rows[home].offsetTop - rows[0].offsetTop - list.clientHeight + rows[home].offsetHeight * 2)
    scrolled = list.scrollTop
  }
  const watcher = new ResizeObserver(() => {
    if (!list.isConnected) watcher.disconnect()
    else {
      settle()
      show()
      detail()
    }
  })
  watcher.observe(atlas)
  watcher.observe(list)
  settle()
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
// ---- The quiet interface ----
const quiet = new Quiet()
// Where the buttons of a phone are, looked up twice a second: they come and go.
let buttons = { at: 0, boxes: [] as Box[] }
function thumbs() {
  const now = performance.now()
  if (now - buttons.at > 500) buttons = { at: now, boxes: [...$('touch').querySelectorAll('button')].map((b) => b.getBoundingClientRect()).filter((b) => b.width) }
  return buttons.boxes
}
/** Which panels show; those that don't fade where they stand. */
function still(full: boolean, shown: ReturnType<Quiet['step']>, s: Simulation['state']) {
  const hud = $('hud').classList
  hud.toggle('quiet', !full)
  // Nothing is left but the clock running: that is worth the room.
  hud.toggle('holding', !s.remaining)
  for (const id of ['ammo', 'health', 'bearing'] as const) $(id).classList.toggle('off', !full && !shown[id])
  $('ammo').classList.toggle('named', full || shown.name)
}
/** The controls while they are new, and a district cleared, in the middle of the screen. */
function says(p: Player, input: Input) {
  const { words } = goals.teacher,
    kbd = (k: string) => '<kbd>' + (k in defaults ? key(k) : k) + '</kbd>',
    moment = p.hp > 0 ? goals.moment : undefined
  const text = words && wording(words, deviceOf(input), bound)
  // Held fast, a shove does nothing: what tears them free is in the prompt.
  html('lesson', text && !moment && !telling && p.hp > 0 && !p.helping && !p.held ? text.replace(/\[(.+?)\]/g, (_, k: string) => kbd(k)) : '')
  html('moment', moment ? `<strong>${moment.title}</strong><span>${moment.text}</span>` : '')
}
// Running out, said once each time: with the way to more, and a mark on it.
// With nothing at all left it is the search of the pockets that is told of, in
// hud(), for as long as that lasts.
let spare = '',
  supplies: { at: Pos; until: number } | undefined
function rounds(sim: Simulation, p: Player) {
  const gun = p.gear[p.slot],
    s = sim.state,
    w = weapons[gun.name],
    now = p.vehicle || p.seat || p.hp <= 0 || !w.reload || w.single ? '' : !gun.reserve && !gun.ammo ? 'none' : !gun.reserve && supplied(w) && low(p) ? 'last' : 'some'
  if (supplies && (s.tick > supplies.until || now === 'some')) supplies = undefined
  if (now === spare || !now) return
  spare = now
  if (now === 'some') return
  info = 5
  if (now === 'last') return html('notice', lastRounds(gun.ammo))
  if (!supplied(w)) return html('notice', noMore(gun.name))
  const at = supply(s, outside(sim, p)),
    other = p.gear.find((g) => supplied(weapons[g.name]) && (g.ammo || g.reserve))
  if (at && !other) supplies = { at, until: s.tick + 600 }
  if (destitute(p)) return void (info = 0)
  html('notice', noRounds(gun.name, other?.name, at && wayTo(sim, p, at)))
}
const time = (hour: number) =>
  [Math.floor(hour), Math.floor((hour % 1) * 60)].map((n) => String(n).padStart(2, '0')).join(':')
// ---- What the map knows ----
// Whom the player has laid eyes on, and when: the map shows no others until a
// district is down to its last few.
const spotted = new Map<string, number>()
let looked = 0,
  seenIn: Simulation | undefined,
  gaze: { m: Simulation['state']['zombies'][number]; at: number } | undefined
const close = 60,
  remembered = 30 * 60
/**
 * One of those in front at a time, and a coarse line to it four points a look:
 * a dot on the map isn't worth sim.visible, which takes a millisecond each.
 */
function lookAround(sim: Simulation, p: Player) {
  const s = sim.state,
    all = sim.active ?? s.zombies
  if (seenIn !== sim) {
    seenIn = sim
    gaze = undefined
    spotted.clear()
  }
  for (let n = 0; !gaze && n < 200 && n < all.length; n++) {
    const m = all[looked++ % all.length]
    if (inFront(m, p)) gaze = { m, at: 0 }
  }
  if (gaze && look(sim, p, gaze, 4)) gaze = undefined
  for (const [id, tick] of spotted) if (s.tick - tick > remembered || tick > s.tick) spotted.delete(id)
}
const inFront = (m: Simulation['state']['zombies'][number], p: Player) =>
  m.hp > 0 && !rare(m) && m.inside === p.inside && Math.abs(m.x - p.x) < close && dist(m, p) < close && Math.cos(Math.atan2(m.x - p.x, p.z - m.z) - p.yaw) > 0.5
/** So many points further along the line to one of them. True once it is settled, seen or not. */
function look(sim: Simulation, p: Player, at: NonNullable<typeof gaze>, points: number) {
  const { m } = at,
    far = dist(m, p)
  for (let n = 0; n < points; n++) {
    const t = (at.at += 3) / far
    if (t >= 1) return !!spotted.set(m.id, sim.state.tick)
    if (sim.solid(p.x + (m.x - p.x) * t, p.y + 1.6 + (m.y - 0.3 - p.y) * t, p.z + (m.z - p.z) * t)) return true
  }
  return false
}
/** The map is opened on a full street: whoever is in view then is on it, the nearest first. */
const glance = (sim: Simulation, p: Player) =>
  (sim.active ?? sim.state.zombies)
    .filter((m) => inFront(m, p) && spotted.get(m.id) !== sim.state.tick)
    .sort((a, b) => dist(a, p) - dist(b, p))
    .slice(0, 60)
    .forEach((m) => look(sim, p, { m, at: 0 }, 20))
const rare = (m: { kind: string }) => m.kind === 'gorger' || m.kind === 'howler' || m.kind === 'spire' || m.kind === 'brood' || m.kind === 'drowned'
/**
 * Whom the map shows: those seen a moment ago, and everyone in a district down
 * to its last few, or they could never be found. The rare ones are never dots:
 * a circle where each was last seen, and in such a district one about where it
 * is, without a name if nobody has met it.
 */
function infected(sim: Simulation, p: Player, doors: Map<string, Pos>, everyone: Simulation['state']['zombies']) {
  const s = sim.state,
    dots: Pos[] = [],
    few: Pos[] = [],
    known: Partial<Record<string, Sighting>> = { ...s.sightings },
    thin = s.sectors.some((a) => a.count && a.count <= lastFew)
  for (const m of everyone) {
    if (m.hp <= 0) continue
    const at = doors.get(m.inside) ?? m
    if (thin && m.kind !== 'drowned' && s.sectors.reduce((a, b) => (dist(a, at) <= dist(b, at) ? a : b)).count <= lastFew) {
      if (!rare(m)) few.push(at)
      else known[m.id] = { kind: (known[m.id]?.kind ?? 'something') as Sighting['kind'], x: Math.round(at.x / 30) * 30, z: Math.round(at.z / 30) * 30, tick: s.tick }
    } else if (!rare(m) && spotted.has(m.id) && dist(at, p) < close * 1.5) dots.push(at)
  }
  return { dots, few, rare: Object.values(known) as Sighting[] }
}
/** Each district's crowd, as a stain that grows and darkens with it, where they are. */
const crowds = (sectors: Simulation['state']['sectors'], everyone: Simulation['state']['zombies'], doors: Map<string, Pos>) =>
  '<defs><radialGradient id="crowd"><stop offset="0" stop-color="#ff5a26" stop-opacity=".85"/><stop offset=".55" stop-color="#e03f12" stop-opacity=".42"/><stop offset="1" stop-color="#c22d05" stop-opacity="0"/></radialGradient></defs>' +
  byDistrict(sectors, everyone, doors)
    .map((crowd, i) => {
      const level = { Clear: 0, Few: 0.25, Scattered: 0.45, Crowded: 0.7, Packed: 1 }[crowded(sectors[i].count)],
        all = patches(crowd)
      return level
        ? all.map((a) => `<circle cx="${Math.round(a.x)}" cy="${Math.round(a.z)}" r="${Math.round(Math.max(a.reach * 1.15, all.length > 1 ? 150 : 150 + 170 * level))}" fill="url(#crowd)" opacity="${(0.25 + 0.6 * level).toFixed(2)}"/>`).join('')
        : ''
    })
    .join('')
/** A crowd on its way from one district to the next: where it is, and which way it is going. Those who come to a rocket come from all sides, and are none. */
function herd(everyone: Simulation['state']['zombies']) {
  const all = everyone.filter((m) => m.hp > 0 && m.trek && m.trek.y === undefined)
  if (all.length < 8) return
  const mean = (f: (m: (typeof all)[number]) => number) => all.reduce((n, m) => n + f(m), 0) / all.length
  return { x: mean((m) => m.x), z: mean((m) => m.z), to: { x: mean((m) => m.trek!.x), z: mean((m) => m.trek!.z) } }
}
const arrow = ({ x, z, to }: NonNullable<ReturnType<typeof herd>>) =>
  `<path transform="translate(${x.toFixed(0)} ${z.toFixed(0)}) rotate(${((Math.atan2(to.x - x, z - to.z) * 180) / Math.PI).toFixed(0)}) scale(9)" d="${herdShape}" fill="${marks.herd.color}" stroke="#0e191b" stroke-width="1.2"/>`
const herdShape = 'M0-11L9-1H4V10H-4V-1H-9Z'
let info = 0,
  /** Word of what is coming, and for how long yet it is up. */
  coming = '',
  telling = 0,
  last = -10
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
type Shape = 'herd' | 'parking' | 'wing' | 'balloon' | 'circle' | 'square' | 'diamond' | 'triangle' | 'ring' | 'arrow'
const marks: Record<string, { label: string; shape: Shape; color: string }> = {
  you: { label: 'You', shape: 'arrow', color: '#ffffff' },
  infected: { label: 'Infected', shape: 'circle', color: '#ff6340' },
  herd: { label: 'Crowd on the move', shape: 'herd', color: '#ff6340' },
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
  goggles: { label: goggles, shape: 'triangle', color: '#8be04e' },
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
    case 'herd':
      return `<path transform="translate(${x} ${y}) scale(${r / 11})" d="${herdShape}" fill="${color}"/>`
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
function sightings(all: Sighting[], tick: number, labels: LabelBox[]) {
  const placed: { x: number; y: number }[] = []
  return all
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
        `<g class="sighting" opacity="${fresh.toFixed(2)}"><title>${name}: ${name === 'Something' ? 'somewhere about here' : 'last seen or heard here'}</title>` +
        `<circle cx="${g.x}" cy="${g.z}" r="60" fill="${c}" fill-opacity=".2" stroke="${c}" stroke-opacity=".85" stroke-width="9" stroke-dasharray="18 12"/>` +
        `<text x="${g.x}" y="${y}" font-size="52" font-weight="700" text-anchor="middle" fill="${c}" stroke="#0e191b" stroke-width="12" paint-order="stroke">${name}</text></g>`
      )
    })
    .join('')
}
// A faint dashed circle, as drawn on the map.
const sighted = () =>
  `<span><svg viewBox="-12 -12 24 24" aria-hidden="true"><circle r="9" fill="${marks.sighting.color}" fill-opacity=".2" stroke="${marks.sighting.color}" stroke-opacity=".85" stroke-width="1.8" stroke-dasharray="3.4 2.2"/></svg>${marks.sighting.label}</span>`
// Only what there is on the map now: `on` has the names of the marks that come and go.
function legend(on: Set<unknown>) {
  const some = (name: string, outline = '') => (on.has(name) ? item(marks[name], outline) : '')
  const item = (m: { label: string; shape: Shape; color: string }, outline = '') =>
    (m === marks.parking ? '<span id="parking-key" hidden>' : '<span>') +
    '<svg viewBox="-12 -12 24 24" aria-hidden="true">' + glyph(0, 0, m.shape, m.color, m.shape === 'ring' ? 7 : 8, outline) + '</svg>' + m.label + '</span>'
  return (
    '<div class="legend">' +
    item(marks.you) +
    some('mate') +
    some('waypoint') +
    item(marks.parking) +
    some('infected') +
    (on.has('sighting') ? sighted() : '') +
    some('herd') +
    item(marks.cache) +
    some('kit') +
    some('goggles') +
    some('crate') +
    item(marks.entrance) +
    item(marks.vehicle) +
    some('wing') +
    some('balloon') +
    item(marks.pad) +
    item(marks.alarm, '#fff3') +
    item(marks.bells, '#fff3') +
    some('sounding') +
    '<span class="zones"><svg viewBox="-12 -12 24 24" aria-hidden="true"><circle r="9" fill="#0e191b" stroke="#ded9ca" stroke-width="2"/><text y="1" dominant-baseline="central" text-anchor="middle" font-size="11" font-weight="700" fill="#fff9e7">1</text></svg>District, green when clear</span>' +
    '<span class="muted">Grey: spent, or no power</span>' +
    '<span class="hint">Pick a place to go</span>' +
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
/** The battery of the thermal imager, in place of rounds. */
const charged = (left: number, filling = false) =>
  `<i class="cell${left <= 20 ? ' warn' : ''}" style="--left:${left}%"></i><strong>${left}</strong><span class="muted">%${filling ? ' ' + bolt : ''}</span>`
// What the thermal imager shows on its picture. With nothing left in its
// battery the glass is dark.
function sensor(lens: HTMLElement, p: Player) {
  const left = p.gear[p.slot].ammo,
    now = left + (p.lens?.black ? ' black' : '')
  if (lens.dataset.sensor === now) return
  lens.dataset.sensor = now
  lens.dataset.cells = String(Math.ceil(left / 20))
  lens.dataset.greys = p.lens?.black ? 'black' : 'white'
  lens.querySelector('.greys')!.textContent = p.lens?.black ? 'Black hot' : 'White hot'
}
// The weapon in the hands of someone aboard an open craft.
function inHand(p: Player) {
  const muted = (s: string) => '<span class="muted">' + s + '</span>',
    a = p.gear[p.slot]
  if (a.name === imager.name) return muted(a.name + ' ') + charged(a.ammo)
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
// How long the goggles have shown little but light; below 0 once it was said.
let dazed: { of?: Simulation; for: number } = { for: 0 }
/** A press on the lamp in a room, where it always burns. */
export function indoors(p: Player) {
  if (telling > 0 || !(p.hp > 0)) return
  info = 1.6
  html('notice', 'Indoors the lamp stays on')
}
export function hud(
  sim: Simulation,
  p: Player,
  input: Input,
  camera: Camera,
  events: Sfx[],
  dt: number,
  focus: CameraFocus,
  light = { gloom: 0, washed: false }
) {
  const s = sim.state,
    item = p.gear[p.slot],
    now = performance.now(),
    // Nothing else to say, or nothing past this frame: a line that stands for as
    // long as it is true is said again before it goes, or it would blink.
    free = () => info <= dt
  $('hud').dataset.player = p.id
  // Quiet, unless all of it was asked for.
  const full = !cfg.quiet || input.status,
    shown = quiet.step(p, dt, !!target)
  goals.teacher.turned ||= !!cfg.learnt.turn
  // What the one button for a light does now: nothing by day, but for whoever
  // would be left with a lamp they put out, or behind the goggles.
  const does = p.hp > 0 && (light.gloom > 0.25 || p.unlit || p.goggles === 'down') ? offered(p) : undefined
  goals.step(sim, p, events, dt, !free(), telling > 0, input.touch ? { out: does === 'out', down: does === 'down' } : {})
  const green = p.hp > 0 && p.goggles === 'down'
  $('hud').classList.toggle('goggled', green)
  $('hud').classList.toggle('softly', green && afterDark(s.hours))
  goals.teacher.looked ||= input.status
  still(full, shown, s)
  // A kit in the hands is about to be fitted.
  if (p.carry && !asked) words()
  $('touch').hidden = !input.touch
  const lens = $('scope')
  const zoomed = focus.progress > 0
  if (zoomed) {
    lens.dataset.shape = focus.kind
    lens.style.opacity = String(focus.opacity)
    // The screen comes nearer as it is raised; a scope's picture draws in.
    const camera = focus.kind === 'imager'
    lens.style.setProperty('--enter', String(camera ? 0.4 + 0.6 * focus.progress : 1.23 - 0.23 * focus.progress))
    if (camera) {
      sensor(lens, p)
      // On its way up and down the glass is dark.
      lens.toggleAttribute('data-live', focus.concealed)
    }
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
  // The gun sight has a frame of its own, and a phone no room for one.
  $('nose').hidden = zoomed || input.touch || !flying?.thermal || ride?.driver !== p.id
  $('heading').hidden = zoomed || (input.touch && !!flying)
  const sighted = zoomed || (own && p.aim && p.reload <= 0 && !!sightOf(item.name).line)
  $('cross').hidden = !own || sighted
  if (zoomed && (focus.kind === 'round' || focus.kind === 'imager')) {
    lens.style.setProperty('--dx', focus.drift.x.toFixed(3))
    lens.style.setProperty('--dy', focus.drift.y.toFixed(3))
  }
  // The crosshair opens with the scatter the next shot would have.
  if (!sighted && own) {
    const wide = Math.round(Math.min(1.9, 1 + scatter(p) * 34) * 50) / 50
    if (wide !== crossWide) $('cross').style.setProperty('--wide', String((crossWide = wide)))
  }
  // The gun sight is a camera picture, not a scope: keep the notices. Beside
  // the imager's screen there is room for them.
  $('markers').hidden = $('prompt').hidden = zoomed
  $('notice').hidden = zoomed && focus.kind !== 'sight' && focus.kind !== 'imager'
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
    // With the thermal imager in the hands two buttons work the camera.
    const eye = own && item.name === imager.name && (!ride || wingMode(ride) === hands) ? (sim.looking(p) ? 'on' : 'off') : ''
    if (panel.dataset.eye !== eye) panel.dataset.eye = eye
    const fires = grip === 'controls' ? 'Draw' : eye ? 'Invert' : !kit || kit === 'bowgun' ? 'Fire' : kit === 'hose' || kit === 'foam' ? 'Spray' : modeName[kit]
    const trigger = panel.querySelector('.fire')!
    if (trigger.textContent !== fires) trigger.textContent = fires
    const horn = String(!!ride && ride.hp > 0 && !!horns[ride.name])
    if (panel.dataset.horn !== horn) panel.dataset.horn = horn
    const lamp = panel.querySelector<HTMLElement>('.lamp')
    if (lamp) {
      const label = does === 'out' ? 'Lamp out' : does === 'down' ? 'Goggles' : 'Lamp'
      lamp.hidden = !does
      if (lamp.textContent !== label) lamp.textContent = label
    }
    const several = String(!!ride && openCraft(ride) && wingModes(ride).length > 1)
    if (panel.dataset.kits !== several) panel.dataset.kits = several
    const button = panel.querySelector('.aim')
    const aims = eye ? 'Look' : 'Aim'
    if (button && button.textContent !== aims) button.textContent = aims
    if (button?.getAttribute('aria-pressed') !== String(p.aim))
      button?.setAttribute('aria-pressed', String(p.aim))
  }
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
    html('notice', fitted.name.slice(7) + ' fitted to the ' + (kit ? (kitSpecs[kit].vehicle === balloonName ? 'balloon' : kitSpecs[kit].vehicle) : 'Grackle') + (kit && help ? ' &nbsp; / &nbsp; ' + help.kitNote(kit, keyIf) : ''))
  }
  const note = events.find((e) => e.id === p.id && e.type === 'pickup' && e.name.startsWith('Note:'))
  if (note) {
    info = 3.5
    html('notice', note.name.slice(5))
  }
  // The lamp put out or lit, unless they are being told of what is coming.
  const switched = events.find((e) => e.id === p.id && e.type === 'reload' && (e.name === 'Lamp out' || e.name === 'Lamp on'))
  if (switched && telling <= 0) {
    info = 1.2
    html('notice', switched.name)
  }
  // Once in a run, for whoever goes on looking at nothing but light.
  if (dazed.of !== sim) dazed = { of: sim, for: 0 }
  dazed.for = dazed.for < 0 ? -1 : light.washed ? dazed.for + dt : 0
  if (dazed.for > 2 && free()) {
    dazed.for = -1
    info = 4
    html('notice', 'Too bright for the goggles. Raise them.')
  }
  rounds(sim, p)
  // Loose rounds, unless there is something more to say; and the last resort
  // of somebody with nothing left.
  const picked = events.find((e) => e.id === p.id && e.type === 'pickup' && e.name.startsWith('Rounds:'))
  if (picked && free()) {
    info = 1.6
    html('notice', '+' + picked.name.slice(7))
  }
  const found = events.find((e) => e.id === p.id && e.type === 'pickup' && e.name.startsWith('Found:'))
  if (found) {
    info = 2.4
    html('notice', weapons[found.name.slice(6)].reload ? load(found.name.slice(6)) + ', at the bottom of a pocket.' : 'The ' + found.name.slice(6).toLowerCase() + ' is patched up.')
  } else if (free() && !p.vehicle && p.hp > 0 && destitute(p)) {
    info = 0.2
    html('notice', p.idle > 0.3 ? 'Searching your pockets ' + Math.floor((p.idle / search.time) * 100) + '%' : nothingLeft(goals.way(sim, p)))
  }
  if (events.some((e) => e.id === p.id && e.type === 'pickup' && e.name === 'Repaired')) {
    info = 3
    html('notice', 'Grackle repaired')
  }
  // Work in progress beside the airframe, and charging on a pad.
  const job = s.vehicles.find((v) => (v.air ?? v.wing)?.mechanic === p.id),
    work = job?.air ?? job?.wing
  if (job && work) {
    const need = job.hp > 0 ? service.repair : service.field
    info = 0.3
    html('notice', 'Repairing ' + Math.floor(((work.repair ?? 0) / need) * 100) + '% &nbsp; / &nbsp; stay beside ' + (job.air ? 'the airframe' : 'it'))
  } else if (p.carry && free()) {
    const kit = kitByName.get(p.carry)
    info = 0.3
    html('notice', kit ? 'Carrying the ' + p.carry.toLowerCase() + ' &nbsp; / &nbsp; fit it to a ' + kitSpecs[kit].vehicle : p.carry === batteryPack ? 'Carrying a battery pack' : p.carry === mariachi ? 'Carrying the mariachi speaker &nbsp; / &nbsp; Use to throw it' : 'Carrying ' + p.carry)
  } else if ((p.fish ?? 0) > 1 && free()) {
    info = 0.3
    html('notice', 'Fishing ' + Math.floor(((p.fish ?? 0) / kitGear.tackle.time) * 100) + '% &nbsp; / &nbsp; keep still')
  }
  if (ride?.air?.landed && free()) {
    const pad = sim.charger(ride)
    if (pad && ride.air.battery < 1) {
      info = 0.3
      html('notice', 'Charging at ' + pad.name + ' &nbsp; / &nbsp; ' + Math.floor(ride.air.battery * 100) + '%')
    }
  }
  // The thermal imager filling up at a pad while something else is in the
  // hands. A vehicle has it on its panel.
  const drained = p.gear.find((a) => a.name === imager.name && a.ammo < 100),
    filling = drained && !sim.raised(p) && sim.plugged(p) ? drained.ammo : undefined
  if (filling !== undefined && drained !== item && !p.vehicle && !p.seat && free()) {
    info = 0.3
    html('notice', 'Charging the thermal imager &nbsp; / &nbsp; ' + filling + '%')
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
    html('notice', 'Recovery crew dispatched &nbsp; / &nbsp; a rebuilt Grackle reaches the Sixth and Guadalupe roof in ' + Math.round((recall.rebuild * stretch(sim.state.secondsPerHour) * sim.state.secondsPerHour) / 60) + ' min')
  } else if (word('Grackle rebuilt')) {
    info = 4
    html('notice', 'Rebuilt Grackle waiting on the Sixth and Guadalupe roof')
  }
  // What is coming, one thing at a time: it waits for a district cleared, and
  // the goal and the lessons wait for it.
  const herd = events.find((e) => e.type === 'pickup' && e.id === 'herd')
  if (herd) {
    const [from, to] = herdOf(herd.name)
    coming ||= herdWords(from, to, s.sectors[goals.district(sim, p)].name)
  }
  coming = events.find((e) => e.type === 'pickup' && e.id === 'news')?.name ?? coming
  telling = Math.max(0, telling - dt)
  if (coming && !goals.moment && p.hp > 0) {
    info = telling = Math.max(5, coming.split(' ').length * 0.45)
    html('notice', mates.plain(coming))
    coming = ''
  }
  if (events.some((e) => e.type === 'exit' && e.name === 'Parachute')) {
    info = 4
    html('notice', 'Ballistic parachute deployed')
  }
  if (flying && !flying.landed && flying.battery < 0.15 && free()) {
    info = 2.5
    html('notice', flying.battery > 0 ? 'Battery low &nbsp; / &nbsp; land on a charging pad or find a supply drop' : 'Battery empty &nbsp; / &nbsp; auto-landing')
  }
  // New ones breaking in, if it is near enough to matter. A run with a pace of
  // its own has said where already, or nothing.
  const breach = s.pace ? undefined : events.find((e) => e.type === 'spawn'),
    news = breach && s.tick > 1 ? breachWords(breach, p) : ''
  if (news) {
    info = 5
    html('notice', news)
  }
  // News of the goal; and the goal itself, while everything is held up to see.
  const aim = full && free() ? (goals.fresh ?? (input.status && cfg.quiet && p.hp > 0 ? goals.now(sim, p) : undefined)) : undefined
  if (aim) {
    const { title, text } = aim
    info = 0.2
    html('notice', title + (text && ' &nbsp; / &nbsp; ' + text))
  }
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
  info -= dt
  hurt(dt)
  html('hit', hits.update(events, p, dt))
  if (info <= 0) html('notice', '')
  mates.follow(sim, p, camera, zoomed)
  mates.fallen(sim, p)
  mates.news(sim, p, toast)
  pipper(sim, p, camera, zoomed && focus.kind !== 'sight', input.touch || input.pad)
  if (now - last < 80) return
  last = now
  lookAround(sim, p)
  says(p, input)
  const here = p.inside ? (sim.access.find((a) => a.id === p.inside)?.door ?? p) : p
  const district = s.sectors.reduce((a, b) => (dist(a, here) <= dist(b, here) ? a : b))
  const day = Math.floor(s.hours / 24) + 1
  const bearing = ((Math.round((p.yaw * 180) / Math.PI) % 360) + 360) % 360
  const direction = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(bearing / 45) % 8]
  const count = Math.ceil(p.hp)
  html(
    'top',
    !full && !s.remaining
      ? `<span><small>Austin is empty</small>${time(s.streak)} <span class="muted">of 24 hours</span><i style="--hold:${Math.min(100, (s.streak / 24) * 100)}%"></i></span>`
      : `<span><small>Day ${day}</small>${svg('clock')}${time(s.hours % 24)}</span><span><small>Infected</small><b>${s.remaining}</b></span><span><small>Clear streak</small>${time(s.streak)} <span class="muted">/ 24h</span><i style="--hold:${Math.min(100, (s.streak / 24) * 100)}%"></i></span>`
  )
  const line = full || telling ? undefined : goals.line(sim)
  if (full || line)
    html(
      'heading',
      line ? `<strong>${line.title}</strong>${line.text && `<span>${line.text}</span>`}` : `<small>${input.touch ? 'District' : (input.pad ? 'View' : key('map')) + ' · Map'}</small>${district.name} <b>${district.count || 'Clear'}</b>`
    )
  $('heading').classList.toggle('off', !full && !line)
  html('bearing', `<i></i><span>${direction} <b>${String(bearing).padStart(3, '0')}°</b></span><i></i>`)
  html(
    'health',
    `<span class="${count <= 30 ? 'critical' : ''}">${svg('health')}${count}</span><i style="--hp:${count}%"></i>`
  )
  const car = s.vehicles.find((v) => v.id === p.vehicle)
  const air = car?.air
  const wing = car?.wing
  const altitude = air || wing || car?.bag ? Math.max(0, car!.y - sim.support(car!.x, car!.z, car!.y + 0.3).y) : 0
  // Aboard something its name comes with how it is doing, and stays.
  $('ammo').classList.toggle('foot', !car && !wing)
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
          '&nbsp;mph' +
          (filling === undefined ? '' : ' · imager ' + filling + '%') +
          '</small>' +
          equipped(car, sim)
      : '<small>' +
          item.name +
          (full ? ' · ' + p.kills + ' kills' : '') +
          '</small>' +
          (item.name === imager.name
            ? charged(item.ammo, filling !== undefined)
            : p.reload
            ? 'Reloading'
            : weapons[item.name].single && !item.ammo && !item.reserve
            ? 'Empty'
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
  // As long as the lesson that names it is up, it is there to be pressed.
  if (shove) shove.hidden = !!p.vehicle || !!p.seat || !!p.held || (!!p.rig && p.rig.phase !== 'spent') || (goals.teacher.showing !== 'shove' && !(sim.active ?? s.zombies).some((m) => atArmsLength(p, m, push.reach + 0.5)))
  let markers = ''
  // From the air a roof's pad and its crate are one spot: one label over the other.
  const placed: [number, number][] = [],
    keep: Box[] = []
  // The line at the top left is there to be read: a tag stands under it, and
  // over the lesson and the buttons of a phone.
  if (line) {
    const { left, right, top, bottom } = $('heading').getBoundingClientRect()
    keep.push({ left, right, top, bottom, under: true })
  }
  if ($('lesson').dataset.last) keep.push($('lesson').getBoundingClientRect())
  if (input.touch) keep.push(...thumbs())
  const mark = (o: Pos, label: string, range: number, raise: number) => {
    if (dist(o, p) > range) return
    const v = new Vector3(o.x, o.y + raise, o.z).project(camera)
    if (v.z > 1 || v.z < 0 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) return
    const x = (v.x + 1) * 50
    let y = (1 - v.y) * 50
    if (flying) {
      while (placed.some(([a, b]) => (Math.abs(a - x) * innerWidth) / 100 < 130 && (Math.abs(b - y) * innerHeight) / 100 < 25)) y -= 2600 / innerHeight
      placed.push([x, y])
    }
    // Its own height, and as wide as its letters.
    const at = tagAt((x * innerWidth) / 100, (y * innerHeight) / 100, 7 + label.length * 3.5, keep)
    if (at === undefined) return
    y = (at / innerHeight) * 100
    markers +=
      '<span class="pin" style="left:' +
      x.toFixed(2) +
      '%;top:' +
      y.toFixed(2) +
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
  const pair = sim.crewCase
  if (pair && !p.goggles && p.inside === pair.inside) mark(pair, goggles, 14, 1.1)
  // Caches are resupply points, so they are signposted from further away.
  for (const a of s.caches ?? [])
    if (p.inside === a.inside && lootVisible(a.y) && !p.vehicle && a !== supplies?.at)
      mark(a, a.ready <= s.hours ? 'Ammo' : 'Ammo · restocking', 60, 1)
  if (supplies && !p.inside) mark(supplies.at, 'Ammo · ' + Math.round(dist(supplies.at, p)) + ' m', Infinity, 1.4)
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
