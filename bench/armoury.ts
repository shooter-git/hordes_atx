import * as T from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { assemble, openArsenal } from '../src/arsenal'
import { indoors } from '../src/arsenalShade'
import { vehicleNight } from '../src/vehicleGlass'

// The page behind bench/armoury.mjs: weapons on a turntable in the game's light.
export type View = {
  item: string
  low?: boolean
  // Millimetres in the item's space.
  from: [number, number, number]
  at: [number, number, number]
  fov?: number
  light?: 'day' | 'shade' | 'night' | 'room'
  only?: string[]
  // Draw what a corner carries instead: its normal, or one of its channels.
  show?: 'normal' | 'open' | 'edge' | 'stain' | 'dirt' | 'coat'
  // How far to move a part, in millimetres.
  move?: Record<string, [number, number, number]>
}
const channel = { open: 'vec3(wear.x)', edge: 'vec3(wear.y)', stain: 'vec3(wear.z)', dirt: 'vec3(wear.w)', coat: 'coat.rgb', normal: 'normal*.5+.5' }
const bare = (show: keyof typeof channel) =>
  new T.ShaderMaterial({
    vertexShader: `attribute vec4 wear; attribute vec4 coat; varying vec3 c; void main(){ c=${channel[show]}; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: 'varying vec3 c; void main(){ gl_FragColor=vec4(c,1.); }',
  })

async function shoot(views: View[], columns: number, w: number, h: number) {
  // Not before: a browser that is still starting may drop the context.
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  document.body.append(renderer.domElement)
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.02
  renderer.setScissorTest(true)
  await MeshoptDecoder.ready
  const known = openArsenal(await (await fetch('arsenal.bin')).arrayBuffer(), MeshoptDecoder)
  const rows = Math.ceil(views.length / columns)
  renderer.setSize(columns * w, rows * h)
  const report: string[] = []
  views.forEach((v, i) => {
    const model = assemble(v.item, v.low ? 'low' : 'full')
    if (!model) return report.push('no ' + v.item + ' in ' + known)
    let n = 0
    model.traverse((o) => o instanceof T.Mesh && (n += o.geometry.index.count / 3))
    if (v.show) model.traverse((o) => o instanceof T.Mesh && o.geometry.attributes.wear && (o.material = bare(v.show!)))
    for (const part of [...model.children]) {
      if (v.only && !v.only.includes(part.name)) model.remove(part)
      const by = v.move?.[part.name]
      if (by) part.position.set(...by).multiplyScalar(0.001)
    }
    const scene = new T.Scene(),
      light = v.light ?? 'day'
    scene.background = new T.Color({ day: 0x8c98a0, shade: 0x6d767c, night: 0x0b0d12, room: 0x4a4138 }[light])
    const camera = new T.PerspectiveCamera(v.fov ?? 30, w / h, 0.01, 20)
    camera.position.set(...v.from).multiplyScalar(0.001)
    camera.lookAt(new T.Vector3(...v.at).multiplyScalar(0.001))
    const sun = new T.DirectionalLight(0xfff3e0, { day: 3.42, shade: 0, night: 0.2, room: 0.8 }[light])
    sun.position.set(-0.5, 0.85, 0.35)
    const lamp = new T.PointLight(0xffedcf, { day: 0, shade: 0, night: 6.3, room: 4.6 }[light], 26, 1.32)
    lamp.position.set(-0.14, 0.34, -1.59)
    camera.add(lamp)
    scene.add(model, sun, camera, new T.HemisphereLight(light === 'room' ? 0xffe1c4 : 0xd3e4ff, 0x524f38, { day: 2.5, shade: 2.5, night: 1.01, room: 2.35 }[light]))
    vehicleNight.value = +(light === 'night')
    indoors.value = +(light === 'room')
    const x = (i % columns) * w,
      y = (rows - 1 - Math.floor(i / columns)) * h
    renderer.setViewport(x, y, w, h)
    renderer.setScissor(x, y, w, h)
    renderer.render(scene, camera)
    report.push(v.item + ' ' + n)
  })
  return report.join('\n')
}
Object.assign(window, { shoot })
