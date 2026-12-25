// The page bench/turntable.mjs draws: vehicles on a plain street under the
// game's own light, several views to a sheet. A pale view shows a dark
// car's outline.
import * as T from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { assemble, assembleCabin, decodeFleet, dressVehicle, install, driveCabin, installCabin, installKits, modelled, without } from '../src/fleetModel'
import { vehicleNight } from '../src/vehicleGlass'
import { drawLettering } from '../src/fleetSheet'
import { cockpit, vehicle } from '../src/fleet'
import { dressKits } from '../src/kitArt'
import type { Dent } from '../src/dents'
import type { Vehicle } from '../src/sim'

type View = { name: string; id?: string; at: [number, number, number]; look: [number, number, number]; fov?: number; night?: number; level?: number; damage?: number; wreck?: number; lamps?: [number, number, number, number]; kits?: string[]; cockpit?: boolean; debug?: boolean; pale?: boolean; hp?: number; dents?: Dent[]; after?: number }
const wide = 800, tall = 500
async function shoot(files: Record<string, string[]>, views: View[], columns = 2, cabins: Record<string, string[]> = {}) {
  const read = (list: string[]) => Promise.all(list.map(async (f) => without(decodeFleet(await (await fetch('models/fleet/' + f.split('!')[0] + '.bin')).arrayBuffer(), MeshoptDecoder), f.split('!')[1])))
  await MeshoptDecoder.ready
  await drawLettering()
  for (const [name, list] of Object.entries(files)) install(name, assemble(await read(list)))
  installKits((await read(['kits']))[0])
  for (const [name, list] of Object.entries(cabins)) installCabin(name, assembleCabin(await read(list)))
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(wide * columns, tall * Math.ceil(views.length / columns))
  renderer.shadowMap.enabled = true
  renderer.info.autoReset = false
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.02
  renderer.setScissorTest(true)
  renderer.autoClear = false
  document.body.append(renderer.domElement)
  const said: string[] = []
  views.forEach((v, i) => {
    const night = v.night ?? 0
    vehicleNight.value = night
    const scene = new T.Scene()
    scene.background = new T.Color(night ? 0x05070c : v.pale ? 0xe9eef2 : 0x9fc0dc)
    const sun = new T.DirectionalLight(0xffe3ba, 3.42 * (1 - night) + 0.51 * night)
    sun.position.set(-6, 9, -8)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, far: 40 })
    sun.shadow.normalBias = 0.05
    const day = 1 - night
    const hemi = new T.HemisphereLight(0xd3e4ff, new T.Color(0.15 + 0.17 * day, 0.16 + 0.079 * day, 0.16 + 0.04 * day), 1.01 + day * 1.52)
    const road = new T.Mesh(new T.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: v.pale ? 0xb4b3ae : 0x3a3c3e, roughness: 0.95 }))
    road.receiveShadow = true
    scene.add(sun, hemi, road)
    const camera = new T.PerspectiveCamera(v.fov ?? 45, wide / tall, 0.045, 500)
    camera.position.set(...v.at)
    camera.lookAt(...v.look)
    const o = v.cockpit ? cockpit(v.name, v.id) : (modelled(v.name, v.id) ?? vehicle(v.name))
    if (v.cockpit) {
      o.position.set(...v.at)
      o.updateMatrixWorld(true)
      o.userData.cabin.wear.sun.value.copy(sun.position).normalize()
      if (v.dents) driveCabin(o, { name: v.name, hp: v.hp ?? 100, dents: v.dents, driver: 'x', speed: 0, yaw: 0 }, sun.position, night, 0)
    }
    const s = o.userData.fleet
    if (s) {
      if (v.level) {
        s.body.geometry = s.kind.parked[v.level]
        if (s.glass) s.glass.visible = false
      }
      s.wear.wear.value.y = v.damage ?? 0
      s.wear.wear.value.z = v.wreck ?? 0
      if (v.dents || v.hp !== undefined) {
        const seen = { name: v.name, hp: v.hp ?? 100, dents: v.dents, driver: v.night ? 'x' : '', speed: 0 }
        // So many seconds into the crash, or long after it.
        if (v.after !== undefined) dressVehicle(o, { ...seen, dents: [] }, 5, 3, night, 0, 0)
        dressVehicle(o, seen, 5, 3, night, 0, 0)
        for (let t = 0; t < (v.after ?? 0); t += 1 / 60) dressVehicle(o, seen, 5, 3, night, 0, 1 / 60)
      }
      if (v.lamps) s.wear.lamps.value.set(...v.lamps)
      if (v.debug) o.traverse((m) => ((m as T.Mesh).material as T.Material) && (((m as T.Mesh).material as T.Material).side = T.FrontSide))
    }
    if (v.kits) dressKits(o, { name: v.name, hp: 100, kits: Object.fromEntries(v.kits.map((k) => [k, true])) } as unknown as Vehicle, 0)
    scene.add(o)
    const x = (i % columns) * wide, y = Math.floor(i / columns) * tall
    const flip = renderer.domElement.height - y - tall
    renderer.setViewport(x, flip, wide, tall)
    renderer.setScissor(x, flip, wide, tall)
    renderer.clear()
    renderer.info.reset()
    renderer.render(scene, camera)
    if (!said.includes(v.name)) said.push(v.name + ' ' + (s ? s.kind.triangles.join('/') : 'built in code'))
  })
  return said
}
Object.assign(window, { shoot })
