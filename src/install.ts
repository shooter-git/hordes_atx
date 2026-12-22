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
  $('version').textContent = 'v' + (import.meta.env.VITE_BUILD ?? pkg.version ?? '')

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
          worker.postMessage('save', [port2])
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
    cityReady() {
      prepared = true
      void keepOffline()
    },
  }
}
