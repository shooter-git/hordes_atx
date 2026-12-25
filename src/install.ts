// Default import: All the Spaces rewrites package.json without a version.
import pkg from '../package.json'
import { apostrophe, dots } from './glyphs'
import { $, mobile } from './input'

type InstallRequest = Event & {
  prompt(): Promise<unknown>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

/** `busy` is true while a run is being played. */
export function homeScreen(busy: () => boolean = () => false) {
  const guide = $('install-guide') as HTMLDialogElement
  const button = $('install') as HTMLButtonElement
  const mode = matchMedia('(display-mode: standalone)')
  const apple =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const standalone = () =>
    mode.matches || !!(navigator as Navigator & { standalone?: boolean }).standalone
  let request: InstallRequest | undefined
  let installed = false,
    prepared = false,
    saving = false
  // Set once the menu can say whether a new version may take over now.
  let idle: (() => boolean) | undefined
  let say: (text: string) => void = () => {}
  let followed: ServiceWorkerRegistration | undefined
  let looked = -Infinity,
    stale = false,
    asking = false,
    told = false,
    files = 0
  $('version').textContent = 'v' + (import.meta.env.VITE_BUILD ?? pkg.version ?? '')

  // ---- New versions ------------------------------------------------------------
  // An installed game is served from its own files, so a reload alone brings
  // back the same version, and a phone hardly ever closes it: it is left in the
  // background and picked up again. So it looks for a new version when it opens,
  // whenever it comes back into view and now and then on the menu, and changes
  // over by itself, on the main menu only: never in a run or a friend's room.

  function follow(registration: ServiceWorkerRegistration) {
    if (followed === registration) return
    followed = registration
    const watch = (worker: ServiceWorker | null) => worker?.addEventListener('statechange', () => void settle())
    registration.addEventListener('updatefound', () => watch(registration.installing))
    watch(registration.installing)
  }
  async function look(wait = 60_000) {
    if (!idle || !import.meta.env.PROD || !import.meta.env.ATX_STANDALONE || !('serviceWorker' in navigator)) return
    try {
      const here = new URL('./', location.href).href
      const registration = await navigator.serviceWorker.getRegistration(here)
      if (registration?.scope !== here) return
      follow(registration)
      if (navigator.onLine && performance.now() - looked > wait) {
        looked = performance.now()
        await registration.update()
      }
    } catch {
      /* offline, or a release still being published: the next look finds it */
    }
    await settle()
  }
  // A file asked for just as the new version takes over wakes the old worker
  // again, and the browser then keeps it until half a minute after the last
  // file. So the change waits for a gap between them, though not for ever.
  // Counted in checks, not seconds: a slow frame can hide files for a second.
  async function gap() {
    for (let seen = files, calm = 0, checks = 0; calm < 4 && checks < 240; checks++) {
      await new Promise((resolve) => setTimeout(resolve, 500))
      calm = files === seen ? calm + 1 : 0
      seen = files
    }
  }
  async function settle() {
    const next = followed?.waiting
    if (!idle || asking || (!stale && !next)) return
    if (!idle()) {
      if (!told && !busy()) say('A new version is ready. It starts when you go back to the main menu.')
      told ||= !busy()
      return
    }
    // Another page let the new version in: this one is still the old one.
    if (stale) {
      asking = true
      $('offline').textContent = 'Updating' + dots
      location.reload()
      return
    }
    asking = true
    await gap()
    // A run may have started meanwhile, or another page let it in.
    if (stale || !idle() || followed?.waiting !== next) {
      asking = false
      return settle()
    }
    const taken = await new Promise<boolean | undefined>((resolve) => {
      const { port1, port2 } = new MessageChannel()
      port1.onmessage = (e: MessageEvent<{ taken?: boolean }>) => resolve(!!e.data.taken)
      // No answer: the browser is still holding on to the old one.
      setTimeout(resolve, 4000)
      next!.postMessage('take', [port2])
    })
    asking = false
    if (!taken && !stale) $('offline').textContent = taken === false ? 'Update ready: close other tabs' : 'Updating' + dots
    if (stale) void settle()
  }
  if (import.meta.env.ATX_STANDALONE && 'serviceWorker' in navigator) {
    let controlled = !!navigator.serviceWorker.controller
    new PerformanceObserver((list) => (files += list.getEntries().length)).observe({ type: 'resource' })
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      // The first one ever only comes to look after the page as it is.
      stale ||= controlled
      controlled = true
      void settle()
    })
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) void look()
    })
    window.addEventListener('online', () => void look())
    // A friend's copy is newer.
    window.addEventListener('atx-older', () => void look(0))
    setInterval(() => void (idle?.() ? look(600_000) : settle()), 5000)
  }

  // Ordinary play streams outlying districts on demand. Only download the
  // complete area after installation and after the initial scene is ready.
  async function keepOffline() {
    if (!import.meta.env.PROD || !prepared || saving || !(installed || standalone())) return
    const status = $('offline')
    if (!('serviceWorker' in navigator)) {
      status.textContent = 'Online only'
      return
    }
    saving = true
    status.textContent = 'Saving offline' + dots
    try {
      const registration = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
      follow(registration)
      // The newest one: an update can save its files while it waits its turn.
      const worker = registration.installing ?? registration.waiting ?? registration.active
      if (!worker) throw Error()
      const ready = () => worker.state === 'activated' || worker.state === 'installed'
      if (!ready()) {
        await new Promise<void>((resolve, reject) => {
          const changed = () => {
            if (ready()) resolve()
            else if (worker.state === 'redundant') reject()
            else return
            worker.removeEventListener('statechange', changed)
          }
          worker.addEventListener('statechange', changed)
          changed()
        })
      }
      // The rest is 100 MB: a few files at a time, and never during a run.
      for (let left = 1; left; ) {
        while (busy()) await new Promise((resolve) => setTimeout(resolve, 2000))
        left = await new Promise<number>((resolve, reject) => {
          const { port1, port2 } = new MessageChannel()
          port1.onmessage = (e: MessageEvent<{ left?: number }>) =>
            e.data.left === undefined ? reject() : resolve(e.data.left)
          // A new version waiting its turn saves its own, and the old one rests.
          ;(registration.waiting ?? worker).postMessage('save', [port2])
        })
      }
      status.textContent = 'Offline ready'
    } catch {
      saving = false
      status.textContent = 'Online only'
    }
  }

  function refresh() {
    document.documentElement.toggleAttribute('data-standalone', standalone())
    button.hidden = installed || standalone() || (!mobile && !request)
    $('full').hidden = standalone() || !document.fullscreenEnabled
    void keepOffline()
  }
  mode.addEventListener('change', refresh)
  window.addEventListener('online', keepOffline)
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    request = event as InstallRequest
    refresh()
  })
  window.addEventListener('appinstalled', () => {
    installed = true
    request = undefined
    guide.close()
    refresh()
  })
  function instructions() {
    const lines = apple
      ? [
          'Open this page in Safari and tap Share.',
          'Choose Add to Home Screen.',
          'Turn on Open as Web App if shown, then tap Add.',
        ]
      : [
          'Open this page in your browser' + apostrophe + 's main window.',
          'Open the browser menu and choose Install app or Add to Home screen.',
          'Confirm Install or Add.',
        ]
    $('install-steps').replaceChildren(
      ...lines.map((line) => {
        const item = document.createElement('li')
        item.textContent = line
        return item
      })
    )
    guide.showModal()
  }
  $('install-close').onclick = () => guide.close()
  guide.onclick = (e) => {
    e.stopPropagation()
    if (e.target !== guide) return
    const r = guide.getBoundingClientRect()
    if (e.clientX < r.left || e.clientY < r.top || e.clientX > r.right || e.clientY > r.bottom)
      guide.close()
  }
  button.onclick = async (e) => {
    e.stopPropagation()
    if (!request) return instructions()
    const offer = request
    request = undefined
    button.disabled = true
    try {
      await offer.prompt()
      if ((await offer.userChoice).outcome === 'accepted') button.hidden = true
    } catch {
      instructions()
    } finally {
      button.disabled = false
    }
  }
  refresh()
  return {
    guide,
    /** From now on new versions are looked for, and may take over whenever `menu` is true. */
    keepUp(menu: () => boolean, toast: (text: string) => void) {
      idle = menu
      say = toast
      void look()
    },
    cityReady() {
      prepared = true
      void keepOffline()
    },
  }
}
