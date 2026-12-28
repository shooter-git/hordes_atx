// Pages nobody looks at, for the checks of friends and updates. GitHub's
// machines have no graphics card. Drawing several cities in software, pages
// stood still for up to half a minute, the relay took them for gone, and any
// step could run out of time. Here the game does everything but draw: the city
// loads and every frame runs, on a stand-in for WebGL that takes every order
// and carries out none. That the city is drawn right is for `npm run smoke`.
import type { BrowserContext } from '@playwright/test'

/** `prefs`: settings of the game to start with, over the ones here. */
export async function unseen(context: BrowserContext, prefs: object = {}) {
  await context.addInitScript((prefs) => {
    // An empty page between two visits has no storage.
    if (location.protocol === 'about:') return
    // The smallest outbreak, a quarter of the usual one: moving them all costs the most after drawing.
    localStorage.setItem('atx-prefs', localStorage.getItem('atx-prefs') ?? JSON.stringify({ quality: 0, horde: 'heavy', volume: false, ...prefs }))

    const open = HTMLCanvasElement.prototype.getContext as (this: HTMLCanvasElement, kind: string, options?: unknown) => RenderingContext | null
    const standIns = new WeakMap<HTMLCanvasElement, WebGL2RenderingContext>()
    const standIn = (canvas: HTMLCanvasElement, options: unknown) => {
      // What a card can do is asked of a real one, on a canvas of its own.
      const real = open.call(document.createElement('canvas'), 'webgl2') as WebGL2RenderingContext
      const gl = Object.create(WebGL2RenderingContext.prototype) as WebGL2RenderingContext
      const orders: Record<string, unknown> = {}
      for (const [name, { value }] of Object.entries(Object.getOwnPropertyDescriptors(WebGL2RenderingContext.prototype)))
        if (typeof value === 'function') orders[name] = /^(create|fence)/.test(name) ? () => ({}) : () => null
      const counts: number[] = [gl.ACTIVE_UNIFORMS, gl.ACTIVE_ATTRIBUTES, gl.ACTIVE_UNIFORM_BLOCKS]
      Object.assign(orders, {
        getParameter: (name: number) => real.getParameter(name) as unknown,
        getExtension: (name: string) => real.getExtension(name) as unknown,
        getSupportedExtensions: () => real.getSupportedExtensions(),
        getShaderPrecisionFormat: (shader: number, precision: number) => real.getShaderPrecisionFormat(shader, precision),
        getContextAttributes: () => ({ ...real.getContextAttributes(), ...(options as object) }),
        isContextLost: () => false,
        getError: () => gl.NO_ERROR,
        getShaderParameter: () => true,
        getProgramParameter: (_: unknown, name: number) => (counts.includes(name) ? 0 : true),
        getShaderInfoLog: () => '',
        getProgramInfoLog: () => '',
        checkFramebufferStatus: () => gl.FRAMEBUFFER_COMPLETE,
        clientWaitSync: () => gl.ALREADY_SIGNALED,
        getSyncParameter: () => gl.SIGNALED,
      })
      for (const [name, value] of Object.entries(orders)) Object.defineProperty(gl, name, { value, writable: true, configurable: true })
      Object.defineProperties(gl, {
        canvas: { value: canvas },
        drawingBufferWidth: { get: () => canvas.width },
        drawingBufferHeight: { get: () => canvas.height },
        drawingBufferColorSpace: { value: 'srgb', writable: true },
        unpackColorSpace: { value: 'srgb', writable: true },
      })
      return gl
    }
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, options?: unknown) {
      if (kind !== 'webgl2') return open.call(this, kind, options)
      if (!standIns.has(this)) standIns.set(this, standIn(this, options))
      return standIns.get(this)!
    } as typeof HTMLCanvasElement.prototype.getContext

    // The blur behind the menus and the embers over them are drawn in software too.
    const plain = new CSSStyleSheet()
    plain.replaceSync('*, ::before, ::after, ::backdrop { animation: none !important; transition: none !important; backdrop-filter: none !important }')
    addEventListener('DOMContentLoaded', () => (document.adoptedStyleSheets = [plain]))
  }, prefs)
}
