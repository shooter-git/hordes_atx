// Playing with friends from the public page: the room, the invitation and the
// panel they're managed from. The run itself is shared by Together, as it is
// inside All the Spaces. Only a build that knows a relay (VITE_RELAY) has this.
import { encode } from 'uqr'
import { Together } from '../ats/together'
import { apostrophe, dots } from '../glyphs'
import { bound, $, cfg, key, mobile, persist } from '../input'
import { list } from '../saves'
import type { Role } from '../sim'
import { svg } from '../symbols'
import * as ui from '../ui'
import { forget, Link, remembered, type Trouble, type Watch } from './link'
import type { Trouble as Deaf } from './mic'
import { invitation, invited, myDevice, myName, otherName } from './names'
import { readCode, sayName, seats, showCode, type Friend, type Room, type RunValue } from './protocol'
import { Voice, type Booth } from './voice'

const running = `You${apostrophe}re running the game now`

export type Game = {
  role(): Role
  /** The panel is up. */
  showing(): boolean
  /** Puts the panel up, or draws it again. */
  open(): void
  /** Into the run a friend has going, once the city is ready. */
  enter(): void
  /** On the menu, with no run under way here. */
  idle(): boolean
  /** A download or a start is under way. */
  busy(): boolean
  /** Shares the run under way here, if there is one. */
  offer(): void
  /** What they play with. */
  hands(): 'touch' | 'pad' | 'keys'
  /** The next key pressed is for the list of controls. */
  binding(): boolean
  booth: Booth
}
// Why this player can't be heard, though they can hear.
const deaf: { [why in Deaf]: [short: string, whole: string] } = {
  refused: ['Microphone blocked', `The microphone is blocked for this page. You can hear your friends. To talk, allow it in your browser${apostrophe}s settings, then hold the button again.`],
  missing: ['No microphone found', 'No microphone was found. You can hear your friends. To talk, connect one and hold the button again.'],
  taken: ['Microphone in use', 'Something else is using the microphone. You can hear your friends. To talk, close it there and hold the button again.'],
}
const whose = (f: Friend) => f.who ?? sayName(f.name)

const troubles: { [why in Trouble]: string } = {
  code: 'No room has that code. Check it, or ask for a new invitation.',
  full: `That room already has ${seats} players.`,
  locked: 'That room is locked. Ask its host to unlock it.',
  older: 'Your copy of the game is older than theirs. Go back to the main menu and it updates by itself, or reload the page. Then retry.',
  newer: 'Their copy of the game is older than yours. Ask them to close it, open it again and send a new invitation.',
  protocol: 'This copy of the game is out of date. Close every tab of it and open it again.',
  tries: 'Too many tries. Wait ten minutes, then try again.',
  busy: 'Every room is taken right now. Try again later, or play alone.',
  removed: 'The host took you out of the room.',
  gone: 'That room has closed.',
  elsewhere: 'You joined this room from another tab.',
  offline: `Playing with friends isn${apostrophe}t available right now. Check your connection, or play alone.`,
}

export class Friends {
  together?: Together
  readonly voice: Voice
  private link?: Link
  private code: string | undefined
  private note = ''
  private working = false
  private typed = ''
  // The run being followed here, and one left on purpose: not walked back into.
  private followed = ''
  private left = ''
  // One on the way into. Whoever runs it may be out of reach just as the city
  // is ready here: a slow computer says nothing for a while as its own run
  // begins, and the relay hangs up on it.
  private wanted = ''

  constructor(
    private readonly address: string,
    private readonly build: string,
    private readonly game: Game
  ) {
    this.code = invited(location.hash)
    this.voice = new Voice(
      game.booth,
      (piece) => this.link?.say(piece),
      () => {
        this.show()
        this.draw()
      }
    )
    this.voice.volume = cfg.voices
    this.buttons()
    window.addEventListener('hashchange', () => {
      const code = invited(location.hash)
      if (!code || this.link) return
      this.code = code
      if (game.idle()) game.open()
    })
  }

  /** This player's id in the room, once in one. */
  get me() {
    return this.link?.me.id
  }
  /** Whether friends are known by their browser, whatever they are called. */
  get known() {
    return !!this.link?.room.friends.some((f) => f.who)
  }
  /** What the menu's button says beside its title. */
  get label() {
    const n = this.link?.room.friends.length
    return n ? `${n} of ${seats}` : ''
  }

  /** With the menu up for the first time: back to a room, or to an invitation. */
  async arrive() {
    const token = remembered()
    if (token) {
      try {
        this.enter(await Link.resume(this.address, this.build, token, this.watch))
        if (this.game.idle()) this.game.open()
        return
      } catch {
        forget()
      }
    }
    if (this.code && this.game.idle()) this.game.open()
  }

  /** This copy follows the run with this id. */
  follow(id: string) {
    this.followed = id
    this.wanted = ''
  }
  /** To the main menu, still in the room. */
  leaveRun() {
    this.left = this.together?.run?.id ?? ''
    this.followed = this.wanted = ''
    this.together?.leave()
  }

  // ---- The room ----------------------------------------------------------------

  private readonly watch: Watch = {
    room: (room) => {
      const { link, voice } = this
      if (link) {
        this.news(this.were, room)
        for (const { id } of this.were) if (!room.friends.some((f) => f.id === id)) voice.gone(id)
        // Turned on or off while the line was down.
        const me = room.friends.find((f) => f.id === this.me)
        if (me?.voice !== undefined && me.voice !== voice.on) link.voice(voice.on)
      }
      this.were = room.friends
      this.draw()
      // Whoever runs it is back.
      if (this.wanted && this.together?.open()?.id === this.wanted && this.game.idle()) this.join()
    },
    lost: (lost) => ui.toast(lost ? `Connection lost. Reconnecting${dots}` : 'Connected again'),
    ended: (why) => {
      this.out()
      this.note = troubles[why]
      if (why === 'older') window.dispatchEvent(new Event('atx-older'))
      ui.toast(this.note)
      this.draw()
    },
    said: (piece, from) => {
      const f = this.were.find((f) => f.id === from)
      if (f) this.voice.said(piece, from, whose(f))
    },
  }
  // The room as it was last told.
  private were: Friend[] = []

  // When the run last came to this player: said together with who left it to them.
  private took = -Infinity

  // Says who came, went or stepped away.
  private news(before: Friend[], { friends }: Room) {
    const was = new Map(before.map((f) => [f.id + f.name, f]))
    const others = friends.filter((f) => f.id !== this.me)
    const mine = performance.now() - this.took < 5000 ? '. ' + running : ''
    for (const f of others) {
      const old = was.get(f.id + f.name)
      if (!old) ui.toast(sayName(f.name) + ' joined')
      else if (f.away && !old.away) ui.toast(sayName(f.name) + ' stepped away' + mine)
      else if (!f.away && old.away) ui.toast(sayName(f.name) + ' is back')
      else if (f.voice && old.voice === false && !this.voice.on) ui.toast(sayName(f.name) + ' turned on voice chat')
      was.delete(f.id + f.name)
    }
    for (const f of was.values()) if (f.id !== this.me) ui.toast(sayName(f.name) + ' left' + mine)
  }

  private enter(link: Link) {
    this.link = link
    this.were = link.room.friends
    this.code = undefined
    this.note = ''
    this.left = this.followed = this.wanted = ''
    if (location.hash) history.replaceState(null, '', location.pathname + location.search)
    // Before the watcher below: it reads what Together has made of the news.
    const together = (this.together = new Together(link, this.game.role))
    let owner = together.run?.owner
    link.session.onChange<RunValue>('run', (run) => {
      const before = owner
      owner = run.owner
      if (run.ended) return this.draw()
      this.draw()
      if (run.owner === this.me) {
        if (before && before !== this.me && this.followed === run.id) {
          this.took = performance.now()
          ui.toast(running)
        }
      } else if (this.followed ? run.id !== this.followed : this.game.idle() && run.id !== this.left) this.join()
    })
  }
  private join() {
    this.wanted = this.together?.run?.id ?? ''
    this.game.enter()
  }
  private out() {
    this.voice.leave()
    this.together?.part()
    this.together = this.link = undefined
    this.followed = this.left = this.wanted = ''
  }

  private async connect(code?: string) {
    if (this.working || this.link) return
    this.working = true
    this.note = ''
    this.draw()
    try {
      const way = { build: this.build, name: myName(), device: myDevice(), code }
      this.enter(await Link.enter(this.address, way, this.watch))
      if (!code) this.game.offer()
    } catch (why) {
      this.note = troubles[why as Trouble] ?? troubles.offline
      if (why === 'older') window.dispatchEvent(new Event('atx-older'))
    }
    this.working = false
    this.draw()
    if (code && this.together?.open()) this.join()
  }

  // ---- Voice chat ----------------------------------------------------------------

  // The key, and any button marked data-talk: they work in the menus too, where
  // friends wait for one another. The pad's is read with the rest of it.
  private buttons() {
    const { voice } = this
    let code = ''
    window.addEventListener(
      'keydown',
      (e) => {
        if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.code !== cfg.keys.talk || this.game.binding()) return
        if ((e.target as Element | null)?.closest?.('input:not([type=range])')) return
        code = e.code
        voice.hold('key', true)
      },
      true
    )
    window.addEventListener('keyup', (e) => e.code === code && voice.hold('key', false), true)
    document.addEventListener('pointerdown', (e) => {
      if ((e.target as Element | null)?.closest?.('[data-talk]')) voice.hold('finger ' + e.pointerId, true)
    })
    // The button may have gone meanwhile, so wherever the finger is let go.
    for (const name of ['pointerup', 'pointercancel'] as const)
      window.addEventListener(name, (e) => voice.hold('finger ' + e.pointerId, false), true)
    window.addEventListener('blur', () => voice.release())
    document.addEventListener('visibilitychange', () => document.hidden && voice.release())
  }
  private speech?: { said: HTMLElement; button: HTMLElement; timer: number; text: string }
  /** Who is being heard, over the game and the menus, and the button to talk on a touch screen. */
  private show() {
    const { voice } = this
    if (!voice.on) {
      if (!this.speech) return
      clearInterval(this.speech.timer)
      this.speech.said.remove()
      this.speech.button.remove()
      this.speech = undefined
      return
    }
    if (!this.speech) {
      const said = document.createElement('div'),
        button = document.createElement('button')
      said.id = 'speaking'
      said.setAttribute('role', 'status')
      document.body.append(said)
      button.type = 'button'
      button.className = 'talk'
      button.dataset.talk = ''
      button.textContent = 'Talk'
      $('touch').append(button)
      this.speech = { said, button, text: '', timer: window.setInterval(() => this.show(), 100) }
    }
    voice.tick()
    const { speech } = this,
      lines: string[] = []
    if (voice.talking) {
      const { state } = voice
      lines.push(
        state === 'talking' ? 'You' : state === 'opening' ? `Opening the microphone${dots}` : state === 'silent' ? 'Nothing heard. Is your microphone muted?' : deaf[state][0]
      )
    }
    for (const f of this.were) if (voice.speaks(f.id)) lines.push(sayName(f.name))
    speech.button.classList.toggle('on', voice.talking)
    const text = lines.map((a) => '<span>' + svg('voice') + a + '</span>').join('')
    if (text !== speech.text) speech.said.innerHTML = speech.text = text
  }
  // Its part of the room's panel.
  private voices(link: Link) {
    if (!link.speaks) return ''
    const { voice } = this,
      row = `<button data-friends="voice" class="row">Voice chat<small>${voice.on ? 'On' : 'Off'}</small></button>`
    if (!voice.on)
      return row + '<p class="friends-keep">Talk to friends in this room who have it on too. They hear you only while you hold a button. Nothing is recorded.</p>'
    const hands = this.game.hands(),
      how = hands === 'pad' ? 'While playing, hold D-pad down to talk' : hands === 'touch' || !bound('talk') ? 'Hold to talk' : `Hold ${key('talk')} to talk`
    return (
      row +
      (voice.trouble ? '<p class="friends-note" role="alert">' + deaf[voice.trouble][1] + '</p>' : '') +
      `<button data-talk class="talk">${svg('voice')}${voice.opening ? `Opening the microphone${dots}` : how}</button>` +
      `<label class="row">Voice volume<input type="range" id="voices" min="0" max="1" step=".05" value="${cfg.voices}"></label>`
    )
  }

  // ---- The panel ---------------------------------------------------------------

  private draw() {
    // Not from under the finger that holds the button to talk: once it is let go.
    if (this.game.showing() && !this.game.busy() && !this.voice.talking) this.panel()
  }
  /** The panel's own buttons (data-friends). */
  act(what: string, id = '') {
    const { link } = this
    switch (what) {
      case 'name':
        otherName()
        return this.draw()
      case 'invite':
        return void this.connect()
      case 'join': {
        const code = this.code ?? readCode(this.typed)
        if (code) return void this.connect(code)
        this.note = 'A code has eight letters and numbers, like ABCD-2345.'
        return this.draw()
      }
      case 'other':
        this.code = undefined
        history.replaceState(null, '', location.pathname + location.search)
        return this.draw()
      case 'share':
        // Closing the phone's share menu rejects too.
        return void navigator
          .share({ title: 'Hordes ATX', text: 'Play Hordes ATX with me', url: this.url })
          .catch(() => {})
      case 'copy':
        return void navigator.clipboard.writeText(this.url).then(
          () => ui.toast('Link copied'),
          () => ui.toast(`Couldn${apostrophe}t copy. Read out the code instead.`)
        )
      case 'voice':
        if (!link) return
        link.voice(!this.voice.on)
        return void this.voice.turn(!this.voice.on)
      case 'mute': {
        const f = link?.room.friends.find((f) => f.id === id)
        if (f) this.voice.mute(whose(f), !this.voice.isMuted(whose(f)))
        return
      }
      case 'lock':
        return link?.lock(!link.room.locked)
      case 'remove':
        return link?.remove(id)
      case 'leave':
        link?.leave()
        this.out()
        return this.game.open()
    }
  }
  private get url() {
    return invitation(this.link!.room.code, location)
  }

  panel() {
    const { link, note, working } = this
    const say = note ? '<p class="friends-note" role="alert">' + note + '</p>' : ''
    const wait = working ? ' disabled' : ''
    const act = (what: string, title: string, css = 'row', end = '') =>
      `<button data-friends="${what}" class="${css}"${wait}>${title}${end}</button>`
    const back = '<button id="back" class="back">' + svg('back') + 'Back</button>'
    if (link) return this.lobby(link, say, act, back)
    const name = act('name', sayName(myName()), 'row', '<small>Another name</small>')
    if (this.code)
      return ui.panel(
        `You${apostrophe}re invited`,
        `<p>Join a friend${apostrophe}s run through downtown. You${apostrophe}ll play as:</p>` +
          name +
          say +
          act('join', working ? `Joining${dots}` : 'Join the game', 'primary') +
          act('other', 'Use another code') +
          back,
        'Room ' + showCode(this.code)
      )
    ui.panel(
      'Play with friends',
      `<p>Up to four in one run. You${apostrophe}ll play as:</p>` +
        name +
        say +
        act('invite', working ? `Connecting${dots}` : 'Invite friends', 'primary') +
        '<label class="row friends-code">Have a code?<input id="friends-code" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD-2345"></label>' +
        act('join', 'Join') +
        back
    )
    const field = document.getElementById('friends-code') as HTMLInputElement
    field.value = this.typed
    field.oninput = () => (this.typed = field.value)
    // Typed letters are not the game's keys.
    field.onkeydown = (e) => {
      if (e.code === 'Enter') this.act('join')
      if (!['Escape', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.stopPropagation()
    }
  }

  // The runs played with friends, to go on with: those with someone here first.
  private earlier({ friends }: Room) {
    const here = new Set(friends.filter((f) => f.id !== this.me).map((f) => sayName(f.name)))
    const met = (who: string[]) => +who.some((name) => here.has(name))
    return list('crew')
      .sort((a, b) => met(b.who) - met(a.who) || b.at - a.at)
      .map((e) => `<button class="row run" data-save="${e.key}">Carry on from ${ui.moment(e)}<small>${ui.about(e)}</small></button>`)
      .join('')
  }

  private lobby(link: Link, say: string, act: (what: string, title: string, css?: string, end?: string) => string, back: string) {
    const { room, hosting } = link,
      { voice } = this
    const run = this.together?.open()
    const playing = this.followed || this.together?.shared || !this.game.idle()
    const host = room.friends.find((f) => f.id === room.host)
    const list = room.friends.map((f) => {
      const me = f.id === link.me.id,
        muted = voice.isMuted(whose(f)),
        what = [me && 'you', f.id === room.host && 'host', f.away && 'away', !me && f.voice && (muted ? 'muted' : 'voice on')].filter(Boolean).join(' · ')
      return (
        '<div class="row">' + sayName(f.name) + '<small>' + what + '</small>' +
        (!me && voice.on && f.voice
          ? `<button data-friends="mute" data-id="${f.id}" class="bound" aria-label="${muted ? 'Unmute' : 'Mute'} ${sayName(f.name)}">${muted ? 'Unmute' : 'Mute'}</button>`
          : '') +
        (hosting && f.id !== link.me.id
          ? `<button data-friends="remove" data-id="${f.id}" class="bound" aria-label="Remove ${sayName(f.name)}">Remove</button>`
          : '') +
        '</div>'
      )
    })
    const go = playing
      ? ''
      : run
        ? '<button id="play" class="primary">Join the game</button>'
        : hosting
          ? '<button id="play" class="primary">Start the game</button>' + this.earlier(room)
          : '<p>Waiting for ' + (host ? sayName(host.name) : 'the host') + ' to start.</p>'
    const open = !room.locked && room.friends.length < seats
    ui.panel(
      open ? 'Invite friends' : 'Your room',
      (open
        ? '<div class="friends-invite">' + picture(this.url) +
          '<div><p>Scan this, or open the game and type:</p><strong>' + showCode(room.code) + '</strong>' +
          ('share' in navigator && mobile ? act('share', 'Share link', 'bound') : '') +
          act('copy', 'Copy link', 'bound') +
          '</div></div>'
        : '<p>' + (room.locked ? 'The room is locked.' : 'The room is full.') + '</p>') +
        say + go + this.voices(link) + list.join('') +
        (hosting ? act('lock', room.locked ? 'Unlock the room' : 'Lock the room', 'row', '<small>' + (room.locked ? 'Nobody can join' : 'Anyone with the code can join') + '</small>') : '') +
        act('leave', 'Leave the room') +
        back,
      `${room.friends.length} of ${seats} players`,
      'friends'
    )
    const slider = document.getElementById('voices') as HTMLInputElement | null
    if (slider)
      slider.oninput = () => {
        cfg.voices = +slider.value
        persist()
        voice.loud(cfg.voices)
      }
  }
}

/** The address as a QR code, dark on light with the clear edge cameras need. */
export function picture(text: string) {
  const { data, size } = encode(text, { ecc: 'M', border: 4 })
  const d = data.flatMap((row, y) => row.map((on, x) => (on ? `M${x} ${y}h1v1h-1z` : ''))).join('')
  return `<svg class="friends-qr" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges" role="img" aria-label="QR code of the invitation"><path fill="#fff" d="M0 0h${size}v${size}H0z"/><path fill="#080e0e" d="${d}"/></svg>`
}
