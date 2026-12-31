import { dropAfterUpload } from './device'
import { gridPower, redLight } from './gridPower'
import { bullet } from './glyphs'
import * as T from 'three'
import { lit, type Batch } from './mesh'

// Original two-sided sign faces. All coordinates have a gutter for mipmaps.
// Only cells with these panels sample the atlas. The other lamps stay solid.
export const rects = {
  avenue823: [1232, 500, 62, 142],
  history: [1116, 206, 88, 110],
  revival: [1218, 206, 88, 110],
  jazz: [1320, 206, 88, 110],
  cinema: [1422, 206, 88, 110],
  pies: [1320, 100, 190, 92],
  palace: [8, 8, 226, 992],
  arts: [248, 8, 182, 768],
  restoration: [446, 8, 1064, 78],
  winter: [446, 100, 858, 92],
  closed: [446, 206, 320, 110],
  shows: [780, 206, 320, 110],
  pizza: [446, 330, 1064, 116],
  coffee: [446, 455, 850, 35],
  takeout: [446, 500, 772, 142],
  open: [1308, 500, 202, 142],
  menu: [248, 790, 182, 214],
  mural: [446, 656, 736, 348],
  slice: [1198, 656, 312, 110],
  address: [1198, 780, 312, 84],
  tickets: [1198, 880, 312, 112],
} as const
export type Panel = keyof typeof rects
const width = 1536,
  height = 1024
const marked = new WeakSet<Batch>()
export function artwork(g: Batch, name: Panel) {
  const [x, y, w, h] = rects[name]
  const l = -2 + (x + 1) / width,
    r = -2 + (x + w - 1) / width,
    t = 1 - (y + 1) / height,
    b = 1 - (y + h - 1) / height
  g.uv.splice(-8, 8, l, b, r, b, r, t, l, t)
  marked.add(g)
}

function draw(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d')!
  const cream = '#fff1bd',
    gold = '#eeae48',
    ink = '#211b1b',
    red = '#a5231e'
  for (const id of Object.keys(rects) as Panel[]) {
    const [x, y, w, h] = rects[id]
    c.save()
    c.beginPath()
    c.rect(x, y, w, h)
    c.clip()
    c.translate(x, y)
    function bar(color: string, a: number, b: number, dx: number, dy: number) {
      c.fillStyle = color
      c.fillRect(a, b, dx, dy)
    }
    function dot(color: string, a: number, b: number, r: number) {
      c.fillStyle = color
      c.beginPath()
      c.arc(a, b, r, 0, Math.PI * 2)
      c.fill()
    }
    function border(color: string, p: number, d: number) {
      c.lineWidth = d
      c.strokeStyle = color
      c.strokeRect(p, p, w - 2 * p, h - 2 * p)
    }
    function type(
      s: string,
      color: string,
      top: number,
      H: number,
      W: number,
      outline = 0,
      face = 'Anton',
      middle = w / 2
    ) {
      c.save()
      c.font = face === 'Anton' ? '96px Anton, sans-serif' : '700 96px "Barlow Condensed", sans-serif'
      c.textAlign = 'center'
      const metrics = c.measureText(s),
        scale = H / (metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent || 80)
      c.translate(middle, top + metrics.actualBoundingBoxAscent * scale)
      c.scale(W / (metrics.width || 1), scale)
      c.lineJoin = 'round'
      c.lineWidth = outline
      c.fillStyle = c.strokeStyle = color
      if (outline) c.strokeText(s, 0, 0)
      else c.fillText(s, 0, 0)
      c.restore()
    }
    function neon(s: string, top: number, H: number, W: number) {
      c.shadowColor = '#ff230e'
      c.shadowBlur = 19
      type(s, '#fb2712', top, H, W, 10)
      c.shadowBlur = 8
      type(s, '#ff6431', top, H, W, 6)
      c.shadowBlur = 0
      type(s, '#ffdf9b', top, H, W, 2.4)
    }
    bar(ink, 0, 0, w, h)
    if (id === 'coffee') {
      bar('#211e22', 0, 0, w, h)
      type(
        'ESPRESSO       ' + bullet + '       POUR OVER       ' + bullet + '       COLD BREW',
        '#f3edd9',
        7,
        21,
        787,
        0,
        'Barlow Condensed'
      )
    } else if (id === 'avenue823') {
      bar('#202c35', 0, 0, w, h)
      for (const [i, digit] of [...'823'].entries())
        type(digit, '#f8f4de', 8 + 44 * i, 37, 29, 0, 'Barlow Condensed')
    } else if (id === 'palace' || id === 'arts') {
      const main = id === 'palace',
        word = main ? 'PALACE' : 'ARTS',
        pad = main ? 35 : 24
      const fill = c.createLinearGradient(0, 0, w, 0)
      for (const [i, col] of (main
        ? ['#102122', '#145144', '#123833', '#28705b', '#102724']
        : ['#1a1113', '#762222', '#4c141a', '#89252a', '#100f12']
      ).entries())
        fill.addColorStop(i / 4, col)
      c.fillStyle = fill
      c.fillRect(0, 0, w, h)
      border(main ? gold : '#cc3e21', 4, 5)
      border(main ? '#98351f' : '#280c10', 14, 13)
      border(main ? gold : '#ef472d', 24, 2)
      for (const a of [14, w - 14])
        for (let j = 14; j < h - 8; j += 13) {
          dot(main ? '#fa8f28' : '#33bbae', a, j, 5)
          dot(main ? cream : '#b2fff1', a, j, 3.4)
        }
      const pitch = (h - 2 * pad) / word.length
      for (let i = 0; i < word.length; i++) {
        const yy = pad + i * pitch + pitch * 0.084
        const s = word[i],
          W = w * (s === 'A' ? 0.61 : 0.53),
          H = pitch * 0.82
        type(s, '#160e13', yy + 6, H, W, 9)
        type(s, main ? '#d99235' : '#fa3723', yy, H, W, 6)
        type(s, main ? cream : '#ffb857', yy, H, W)
        type(s, main ? '#fffadb' : '#fff4bc', yy + H * 0.047, H * 0.906, W * 0.84, 2.7)
      }
    } else if (['restoration', 'winter', 'closed', 'shows', 'address', 'tickets'].includes(id)) {
      const panel = c.createLinearGradient(0, 0, 0, h)
      panel.addColorStop(0, '#ccaf87')
      panel.addColorStop(0.45, '#fff7dd')
      panel.addColorStop(1, '#e2cbaa')
      c.fillStyle = panel
      c.fillRect(0, 0, w, h)
      border('#76563c', 2, 4)
      for (let j = 9; j < h; j += h / 6) bar('#7656374d', 4, j, w - 8, 1)
      if (id === 'restoration' || id === 'winter') {
        const main = id === 'restoration'
        type(
          main ? 'C L O S E D   F O R   R E S T O R A T I O N' : 'W I N T E R   F I L M   S E R I E S',
          ink,
          0.11 * h,
          0.33 * h,
          w * 0.61
        )
        type(
          main ? 'S E E   Y O U   I N   2 0 2 7' : 'L I V E   M U S I C   ·   8   P M',
          ink,
          0.55 * h,
          0.33 * h,
          w * 0.43
        )
      } else
        type(
          (
            { closed: 'CLOSED', shows: 'SHOWS', address: '1 4 1 5', tickets: 'TICKETS' } as Record<
              string,
              string
            >
          )[id],
          ink,
          0.21 * h,
          h * 0.58,
          w * 0.72
        )
    } else if (['history', 'revival', 'jazz', 'cinema'].includes(id)) {
      const old = id === 'history' || id === 'revival'
      const title = (
        { history: 'SINCE 1915', revival: 'RESTORING', jazz: 'JAZZ', cinema: 'CINEMA' } as Record<
          string,
          string
        >
      )[id]
      bar(
        id === 'history'
          ? '#18403d'
          : id === 'revival'
            ? '#682621'
            : id === 'jazz'
              ? '#253955'
              : '#ad431e',
        0,
        0,
        w,
        h
      )
      border(gold, 3, 1.4)
      for (let i = 0; i < 21; i++) {
        const a = (i * 2 * Math.PI) / 21
        dot(gold, 44 + 27 * Math.cos(a), 42 + 27 * Math.sin(a), 1.3)
        bar(cream, 25 + i * 2, 52, 1, -12 - 10 * Math.cos(i * (id === 'history' ? 0.5 : 1.6)))
      }
      type(title, cream, 74, 17, 68)
      type(old ? 'AUSTIN' : 'WINTER NIGHTS', gold, 96, 5, 50)
    } else if (id === 'pies') {
      bar('#dbb985', 0, 0, w, h)
      border(red, 3, 4)
      type('WHOLE PIES', red, 11, 38, 153)
      type('SLICES   ' + bullet + '   TO GO', ink, 59, 21, 141)
    } else if (id === 'mural') {
      // An invented Hill Country sunset. No imported illustrations or lettering.
      bar('#195962', 0, 0, w, h)
      for (let i = 0; i < 7; i++)
        dot(
          ['#337979', '#559686', '#ffc161', '#ef813c', '#e04a2c', '#982f2b', '#6e2532'][i],
          280,
          210,
          250 - 26 * i
        )
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < w; j++) {
          const p = 172 + 45 * i + 28 * Math.cos(0.013 * j + i * 2) + 14 * Math.sin(0.028 * j - 1.2 * i)
          bar(['#db9346', '#b24836', '#213537'][i], j, p, 1, h)
        }
      }
      for (let i = 0; i < 20; i++) {
        const px = 46 + ((i * 173) % 649),
          py = 10 + ((i * 49) % 101)
        bar(cream, px - 4, py, 9, 1)
        bar(cream, px, py - 4, 1, 9)
      }
      for (let i = 0; i < 5; i++) {
        const a = 345 + i * 37,
          b = 67 + 13 * Math.sin(i)
        c.strokeStyle = ink
        c.lineWidth = 4
        c.beginPath()
        c.moveTo(a - 14, b - 9)
        c.quadraticCurveTo(a - 2, b - 7, a, b)
        c.quadraticCurveTo(a + 1, b - 6, a + 12, b - 10)
        c.stroke()
      }
      for (let j = 0; j < h; j += 12) bar('#532c2845', 0, j, w, 1)
    } else if (id === 'menu') {
      bar('#f2deb8', 0, 0, w, h)
      border(red, 4, 3)
      type('BY THE SLICE', red, 12, 28, w * 0.88)
      for (const [i, s] of [
        'CHEESE',
        'PEPPER',
        'SPINACH',
        'SAUSAGE',
        'MUSHROOM',
        'TOMATO',
        'BASIL',
      ].entries()) {
        const y = 54 + i * 22
        bar('#975445', 13, y - 4, w - 26, 1)
        type(s, ink, y, 12, s.length * 9, 0, 'Barlow Condensed', 16 + s.length * 4.5)
        type(i ? '5' : '4', red, y, 12, 10, 0, 'Anton', 160)
      }
    } else {
      bar('#291716', 0, 0, w, h)
      for (let j = 0; j < h; j += 11) bar('#562722', 0, j, w, 1)
      const s = {
        pizza: 'S O U T H   S I D E   P I Z Z A',
        takeout: 'P I Z Z A   T O   G O',
        open: 'OPEN',
        slice: 'SLICES',
      }[id as 'pizza' | 'takeout' | 'open' | 'slice']
      neon(s, h * 0.19, h * 0.62, w * 0.89)
    }
    c.restore()
  }
}
let atlas: T.CanvasTexture | undefined
function faces() {
  if (!atlas) {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    draw(canvas)
    const map = (atlas = new T.CanvasTexture(canvas))
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    void Promise.all([
      document.fonts.load('96px Anton'),
      document.fonts.load('700 96px "Barlow Condensed"'),
    ]).then(() => {
      draw(canvas)
      dropAfterUpload(map).needsUpdate = true
    })
  }
  return atlas
}

// Signals and steady lamps share one draw per tile. Keep vehicles and
// portable light sources on their independent materials during the outage.
function cityLights(night?: { value: number }) {
  const material = lit.clone()
  material.customProgramCacheKey = () => (night ? 'grid-panels-1' : 'grid-lamps-1')
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { gridPower, redLight })
    if (night) {
      s.uniforms.signs = { value: faces() }
      s.uniforms.signNight = night
    }
    s.vertexShader =
      'varying vec2 vSign;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSign=uv;')
    s.fragmentShader =
      'varying vec2 vSign;uniform float gridPower,redLight;\n' +
      (night ? 'uniform sampler2D signs;uniform float signNight;\n' : '') +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    if(vSign.y<-.5){
      outgoingLight=mix(vec3(.027,.006,.004),outgoingLight*1.21,redLight);
    }${
      night
        ? `else if(vSign.x<-.5){
      vec3 face=texture2D(signs,vec2(vSign.x+2.,vSign.y)).rgb;
      bool paint=vSign.x+2.>.286&&vSign.x+2.<.78&&vSign.y<.37;
      outgoingLight=face*((paint||gridPower<.5)?.77-.65*signNight:.81+.65*signNight);
    }`
        : ''
    }else{
      vec3 dead=vec3(.034,.032,.029);
      #ifdef HEAT
      // Goggles turn the light up, and what is dead would glow (src/nightView.ts).
      if(heatOn.x<0.)dead*=.35;
      #endif
      outgoingLight=mix(dead,outgoingLight,gridPower);
    }
    #include <opaque_fragment>
   `
      )
  }
  return material
}
export const cityLamps = cityLights()
let material: T.MeshBasicMaterial | undefined
export function signLamps(batch: Batch, night: { value: number }) {
  if (!marked.has(batch)) return cityLamps
  return (material ??= cityLights(night))
}
