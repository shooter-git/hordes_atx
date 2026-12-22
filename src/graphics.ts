// What draws the game: a graphics card, a chip built into the processor, or
// the processor itself.
let known: string | undefined
function device() {
  if (known !== undefined) return known
  known = ''
  try {
    const gl = document
      .createElement('canvas')
      .getContext('webgl2', { powerPreference: 'high-performance' })
    if (!gl) return known
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    known = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  } catch {
    /* no WebGL: the page says so itself */
  }
  return known
}

/** Graphics that share the processor's memory and heat: they start at Low. */
export const sharesProcessor = (name: string) =>
  /\bU?HD Graphics|\bIris\b|Radeon(\(TM\))? (Vega \d+ )?(Graphics|Mobile)|Radeon(\(TM\))? \d{3}M\b/i.test(
    name
  )
export const builtIn = () => sharesProcessor(device())
/** No graphics chip at all. */
export const onProcessor = () => /swiftshader|llvmpipe|software|softpipe/i.test(device())
