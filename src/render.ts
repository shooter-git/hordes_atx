import { animateWing } from './wingModel'
import { animateBalloon, balloonModel } from './balloonModel'
import { bang, gridCut, powerAt, setGridTime } from './gridPower'
import { darkUniforms, moonlight, nightSky, patchLights, shadeDecks } from './darkness'
import { Headlamp, infrared, unlit, worn } from './headlamp'
import { FriendLamps } from './friendLamps'
import { DrivingLamps } from './drivingLamps'
import { lightRoom, roomSky } from './roomLight'
import { Plumes } from './plumes'
import { StreetShadow } from './streetShadow'
import { nextScale, pixelRatio } from './resolution'
import { streetOcclusion } from './occlusion'
import { onlyNumbersGlow } from './glow'
import { CameraFocus, type ZoomStep } from './focus'
import { Contacts } from './contact'
import { squareSun } from './canopy'
import { Background } from './background'
import { clouded, groundLight, lampAtlas, soaked } from './lighting'
import { Rain } from './rain'
import { patchHeat } from './heatShade'
import { imager } from './thermal'
import { ThermalView, setHeat, type Seeing } from './thermalView'
import { DarkEyes, dazzling, filmed, lightAt, NightView } from './nightView'
import { lampOn } from './lamp'
import { dome, fogAt, hazeAt, patchHaze, setSky, skyNow, sunlight, weatherHaze, lamplight, skyUniforms } from './skyLight'
import { airAt, moods, type Air, type Mood } from './skyMood'
import { setFineDetail } from './weathering'
import { treeShadows } from './trees'
import * as T from 'three'
import { Sky } from 'three/addons/objects/Sky.js'
import {
  EffectComposer,
  RenderPass,
  EffectPass,
  VignetteEffect,
  BloomEffect,
  FXAAEffect,
  ToneMappingEffect,
  ToneMappingMode,
} from 'postprocessing'
import { Downtown, night, surfaces, asphalt, concrete, earth } from './downtown'
import { GorgerBody, loadGorger } from './gorger'
import { loadBronzes } from './bronzeFigures'
import { Horde } from './horde'
import { handheld } from './device'
import { gritTile } from './fleetShade'
import { made, rehearse, sent } from './shaders'
import { studio } from './propArt'
import { paintingShops } from './shopAtlas'
import { slices } from './slices'
import { uploader } from './upload'
import { SteadyLights } from './steadyLights'
import { Effects } from './effects'
import { Rounds } from './roundsArt'
import { RoomCache } from './roomCache'
import { vehicle, cockpit, seats } from './fleet'
import { cabined, lap, stature } from './seating'
import { Windows } from './windows'
import { cabinReady, dressVehicle, driveCabin, fleetReady, loadFleet, sampler } from './fleetModel'
import { Flight } from './flight'
import { Hands, ammoCache, loadGear, pickup } from './gear'
import { indoors } from './arsenalShade'
import { Batch, hash } from './mesh'
import { settle, wheelSpans, vehiclePose } from './settle'
import { dist, clamp } from './city'
import { ammoCrate, attitude, gunAim, payload, type Pickup, type Player, type Simulation, type Sfx, type Vehicle } from './sim'
import { roost } from './roost'
import { lightRoost, roostModel } from './roostModel'
import { Burden } from './burden'
import { animateGrackle, chargePad, lookThrough, show, speck, supplyCrate } from './grackle'
import { dressKits, gogglesCase, kitCase, speakerModel, streetEntrance, winchLine } from './kitArt'
import { gear as kits, kitByName, mariachi } from './upgrades'
import { Parachute } from './parachute'
import { cfg, $, mobile } from './input'
import { sightLine } from './recoil'
import { drawn, eyeIn, gunning, hands as bare, openCraft, wingMode } from './openCraft'
import { nerves } from './nerves'
import { sheen, soiled, spilled } from './spatter'
import { Tending } from './tending'

const rad = Math.PI / 180
// How bright the picture is, everywhere but in a lobby something has taken.
const exposure = 1.1
// A phone is played outdoors, and keeps a little more of the night's light.
const outdoors = mobile ? 1.2 : 1
const murk = new T.Color()
const ember = new T.Color(0xff9a4a)
// Where shadows are wanted from while none are drawn.
const nowhere = new T.Frustum()
nowhere.planes[0].constant = -Infinity
const hazy = new T.Color(),
  graded = new T.Color()
export class GameView {
  ready: Promise<unknown>
  camera = new T.PerspectiveCamera(70, 1, 0.045, 5900)
  scene = new T.Scene()
  renderer = new T.WebGLRenderer({
    canvas: $('world'),
    antialias: false,
    powerPreference: 'high-performance',
  })
  sky = new Sky()
  sun = new T.DirectionalLight()
  hemi = new T.HemisphereLight(0xd3edff, 0x988875)
  headlamp = new Headlamp()
  private driving = new DrivingLamps()
  mates = new FriendLamps()
  plumes = new Plumes()
  city: Downtown
  horde = new Horde()
  contacts = new Contacts()
  hands = new Hands()
  // Shrinks the picture of the hands as the street is magnified.
  private grip = new T.Group()
  private burden = new Burden()
  focus = new CameraFocus()
  props = new Map<string, T.Group>()
  private interiors = new RoomCache(this.scene)
  effects = new Effects()
  private rounds = new Rounds(this.effects.brass.material)
  private windows = new Windows()
  private flight = new Flight()
  private chutes = new Map<string, Parachute>()
  // How far down the eye has gone: 1 lying.
  private low = 0
  private tending = new Tending()
  // The searchlight: a faint beam and a pool where it lands at every quality,
  // and a real spotlight above Low once a pod is fitted.
  private beam = new T.Mesh(
    new T.ConeGeometry(1, 1, 24, 1, true).translate(0, -0.5, 0).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0xfff1d6, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })
  )
  private pool = new T.Mesh(
    new T.CircleGeometry(1, 32).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0xfff1d6, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })
  )
  // The same for a pickup's roof lamp.
  private lampBeam = new T.Mesh(this.beam.geometry, (this.beam.material as T.Material).clone())
  private lampPool = new T.Mesh(this.pool.geometry, (this.pool.material as T.Material).clone())
  private spot?: T.SpotLight
  private jumps = new T.Group()
  // The state whose broken fixtures the city shows, and how many it has applied.
  private fixtureState?: object
  private brokenShown = 0
  private background = new Background()
  private lamps!: SteadyLights
  // The kept picture of the street leaves out flashes and blasts, but not a fire
  // that burns on where it is: that lights the road as long as it does.
  private stillLights = {
    group: undefined as unknown as T.Object3D,
    keep: () => {
      this.lamps.only(this.city.dome, this.headlamp)
      const { burst, hearth } = this.effects
      if (hearth) this.lamps.steady(burst, hearth)
    },
    restore: () => this.lamps.update(),
  }
  private streetShadow = new StreetShadow()
  /** The thermal camera the eye is at, if any. */
  thermal?: Seeing
  private sensor = new ThermalView()
  /** Whether the picture is that of the night vision goggles. */
  goggled = false
  private night = new NightView()
  // Seconds since the last frame, and of one in the goggles, on the average.
  private step = 0
  private tubed = 0
  private composer?: EffectComposer
  private bloom?: EffectPass
  private rain = new Rain()
  private viewport = new T.Vector2()
  private quality = -1
  private adaptive = cfg.adaptive
  private scale = 1
  private actorDetail = 1
  private frames = 0
  private elapsed = 0
  private avg = 0
  private cabin?: T.Group
  private car = ''
  private toSun = new T.Vector3()
  private lastX = Infinity
  private lastZ = Infinity
  private calls = 0
  private triangles = 0
  // A host may build the city first (see Downtown's constructor).
  constructor(sim: Simulation, city?: Downtown) {
    const r = this.renderer
    patchHaze()
    patchLights()
    patchHeat()
    this.city = city ?? new Downtown(sim)
    this.scene.add(
      this.city,
      // Not under the city, which is hidden indoors: one light fewer would make
      // every shader again at the first door.
      this.city.dome,
      this.sky,
      this.camera,
      this.sun,
      this.sun.target,
      this.rain,
      this.hemi,
      this.horde,
      this.contacts,
      this.effects,
      this.rounds,
      this.flight,
      this.tending,
      this.jumps,
      this.plumes,
      this.mates,
      this.beam,
      this.pool,
      this.lampBeam,
      this.lampPool
    )
    this.beam.frustumCulled = this.pool.frustumCulled = false
    this.lampBeam.frustumCulled = this.lampPool.frustumCulled = false
    this.grip.add(this.hands, this.burden)
    this.hands.handling.body = nerves
    this.camera.add(this.grip)
    this.lamps = new SteadyLights(this.city.dome, this.headlamp, this.hands.light, this.effects.burst)
    this.stillLights.group = this.lamps
    this.scene.add(this.lamps)
    this.scene.fog = new T.FogExp2(0xd6d3c2, 0.0007)
    this.sky.scale.setScalar(9500)
    this.sky.renderOrder = 1000
    dome(this.sky.material)
    r.toneMapping = T.ACESFilmicToneMapping
    r.toneMappingExposure = exposure
    r.shadowMap.type = T.PCFShadowMap
    Object.assign(this.sun.shadow.camera, {
      left: -70,
      right: 70,
      top: 70,
      bottom: -70,
      near: 0.5,
      far: 500,
    })
    this.sun.shadow.normalBias = 0.05
    this.sun.shadow.camera.updateProjectionMatrix()
    r.info.autoReset = false
    this.resize()
    const syncViewport = () => this.resize()
    new ResizeObserver(syncViewport).observe(r.domElement)
    window.addEventListener('resize', syncViewport)
    window.addEventListener('pageshow', syncViewport)
    this.ready = surfaces(r, this.city.world, mobile)
  }
  resize() {
    const q = cfg.quality,
      r = this.renderer
    const { clientWidth: w, clientHeight: h } = r.domElement
    if (!w || !h) return
    const dpr = pixelRatio(w, h, devicePixelRatio, q, mobile, this.scale)
    const { x, y } = r.getSize(this.viewport)
    // Reassigning the same width or height also clears the current frame.
    if (x === w && y === h && r.getPixelRatio() === dpr && this.quality === q) return
    this.quality = q
    setFineDetail(q > (mobile ? 1 : 0))
    treeShadows(q >= 2, this.city)
    this.actorDetail = mobile
      ? clamp((h * pixelRatio(w, h, devicePixelRatio, q, true, 1)) / 600, 1, 2.5)
      : 1
    r.setDrawingBufferSize(w, h, dpr)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.sun.castShadow = r.shadowMap.enabled = q >= 2 || mobile
    this.streetShadow.configure(this.sun, q < 2 && mobile)
    this.background.selectTargets(q >= 2, this.sun.shadow)
    // EffectComposer disables automatic clearing. Restore it before
    // returning to direct rendering, including the stationary frame cache.
    if (q < 2 && this.composer) {
      this.composer.dispose()
      this.composer = undefined
      this.bloom = undefined
      r.autoClear = true
    }
    if (q >= 2 && !this.composer && r.extensions.has('EXT_color_buffer_float')) {
      this.composer = new EffectComposer(r, { frameBufferType: T.HalfFloatType })
      this.composer.addPass(new RenderPass(this.scene, this.camera))
      const glow = new BloomEffect({ intensity: 0.45, luminanceThreshold: 0.83, mipmapBlur: true })
      onlyNumbersGlow(glow.luminancePass.fullscreenMaterial as T.ShaderMaterial)
      this.bloom = new EffectPass(
        this.camera,
        glow,
        new VignetteEffect({ darkness: 0.42, offset: 0.25 })
      )
      this.composer.addPass(this.bloom)
      this.composer.addPass(
        new EffectPass(
          this.camera,
          new FXAAEffect(),
          streetOcclusion(this.camera),
          new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC })
        )
      )
    }
    if (this.bloom) this.bloom.enabled = q === 3
    this.composer?.setSize(w, h, false)
  }
  /** The air now, and one kind of day held for a picture. */
  air: Air = moods.clear
  only?: Mood
  // The level ground fog lies on: the street's, also seen from a roof above it.
  private level = NaN
  // How dark it is where the eye is, 0 to 1: what a headlamp is needed for.
  private gloomy = 0
  get gloom() {
    return this.gloomy
  }
  /** Too much light for the goggles over the eyes: by day, at dusk, in fog under street lamps, which alone are not enough. */
  get washed() {
    return this.goggled && this.night.wash > 0.8
  }
  // What the light of the night is already turned up from high up, how deep the eye is in a parking deck, and the power there.
  private high = 1
  private decked = 0
  private power = 1
  private eyes = new DarkEyes()
  // How much of the daylight is gone. `night` is ahead of it: windows and signs
  // are lit while the sun still stands low.
  private dark = 0
  private hour = 0
  light(hour: number, inside = false, tick = 0, run?: number, street = 0, seconds = 0, outage?: number) {
    this.hour = hour
    setGridTime(hour, tick, seconds, outage)
    const dir = sunlight(hour % 24),
      pos = this.camera.position,
      air = (this.air = airAt(run, tick, hour, this.only)),
      day = clamp((dir.y + 0.18) * 5.6, 0),
      hot = clamp(1 - Math.abs(dir.y) * 2.65, 0)
    this.dark = 1 - day
    night.value = lamplight(dir.y)
    this.horde.menagerie.day = day
    const power = (this.power = powerAt(pos.x, pos.z)),
      high = (this.high = 1 + 0.9 * T.MathUtils.smoothstep(pos.y - street, 25, 80)),
      lift = cfg.brightness * outdoors * high,
      deck = (this.decked = inside ? 0 : shadeDecks(pos.x, pos.y, pos.z))
    this.gloomy = Math.max(this.dark, 0.9 * deck)
    // Eyes used to the dark find a little in a deck without lamps, and a pale edge on
    // whoever stands in it. To the goggles skin and most cloth are paler than to an eye.
    const found = (this.goggled ? 1 : this.eyes.keen) * this.dark * (1 - power)
    darkUniforms.lampSoft.value[2] = Math.max(0.42 * power, 0.1 * found)
    this.horde.light(inside ? 0 : this.dark * cfg.brightness * outdoors, power > 0.5 ? lampAtlas.value : null, 1 + (this.goggled ? 6 : 1.5) * found)
    groundLight(hour)
    squareSun.value.copy(dir)
    this.city.clock?.setTime(hour)
    this.city.streetClock?.setTime(hour)
    this.city.sixthClock?.setTime(hour)
    const sky = this.sky.material.uniforms
    this.sky.visible = !inside
    indoors.value = +inside
    this.sky.position.copy(pos)
    // Followed slowly: a bridge overhead or below is a street too.
    const gap = street - this.level
    this.level = Math.abs(gap) < 40 ? this.level + clamp(gap * 0.04, -0.05, 0.05) : street
    setSky(dir, inside ? { ...air, low: 0, drain: 0 } : air, this.level)
    clouded.value = air.soft
    soaked.value = air.wet
    sky.time.value = this.elapsed
    sky.cloudCoverage.value = !mobile && this.quality === 0 ? 0 : air.cloud
    this.city.dome.intensity = inside ? 0 : night.value * powerAt(-48, 45) * (this.quality ? 6200 : 9400)
    this.sun.color.copy(skyNow.beam)
    // Between the street lamps the night is dark, and darker once they are out.
    // From high up the eye is used to it, and has to find the ground.
    this.sun.intensity = day * 4 * air.beam + (1 - day) * T.MathUtils.lerp(moonlight.dead, moonlight.lit, power) * lift * Math.max(0.35, air.beam)
    // Blend to a cool moon above the horizon, never light from under terrain.
    if (!inside && dir.y < 0) {
      dir.y = Math.abs(dir.y)
      dir.normalize()
    }
    this.sun.shadow.intensity = this.sun.shadow.autoUpdate ? 1 : inside ? 0 : 0.77
    this.sun.target.position.copy(pos)
    this.sun.position.copy(pos).addScaledVector(dir, 245)
    this.hemi.intensity =
      day * (1.01 + (mobile ? 1.15 : 1.5)) * air.fill + (1 - day) * (T.MathUtils.lerp(nightSky.dead, nightSky.lit, power) * lift * (0.5 + 0.5 * air.fill) + 0.5 * bang.value)
    this.hemi.color.copy(skyNow.fill)
    this.hemi.groundColor.copy(skyNow.bounce)
    const fog = this.scene.fog as T.FogExp2
    fog.color.copy(skyNow.edge)
    // At High the far skyline reaches 2.35 km. Keep more contrast in the
    // daylight corridor while retaining the denser sunrise and night haze.
    const hazeScale = this.quality >= 2 ? 1 - (0.29 - 0.09 * hot) * day : mobile ? 1 - 0.21 * day : 1
    // On Low that much haze at night would put out the Capitol from downtown.
    let thick = hazeScale * (1 + this.dark * (this.quality ? 0.85 : 0.2) + hot * 0.78) * [0.00127, 0.00095, 0.00069, 0.00048][this.quality]
    // Downtown is seen from Zilker Park across two kilometres of clear air.
    if (this.city.zilker) {
      const west = T.MathUtils.smoothstep(-pos.x, 1700, 2200)
      const clear = [0.00032, 0.00029, 0.00026, 0.00023][this.quality] * (1 + this.dark * 0.3 + hot * 0.1)
      thick += (Math.min(thick, clear) - thick) * west
    }
    // What the weather adds is the same for everyone. Low and Medium start from
    // thicker air, and mix it in after the picture is graded, where it shows more.
    weatherHaze.value = 0.00049 * (air.haze - 1) * (this.quality < 2 ? 0.55 : 1)
    fog.density = hazeAt(thick + weatherHaze.value, pos.y)
  }
  // Metres round the eye that stay dry in the rain.
  private shelter(sim: Simulation, p: Player, below: boolean, cabin?: Vehicle) {
    this.rain.roof.fill(0)
    if (p.inside || below) return 99
    const { x, y, z } = this.camera.position,
      covered = (dx: number, dz: number) => sim.support(x + dx, z + dz, Infinity).y > y + 0.4
    // Under a bridge or in a garage, rain shows only where the roof ends.
    if (covered(0, 0)) {
      for (let i = 0; i < 8; i++) this.rain.roof[i] = +covered(9 * Math.cos((i * Math.PI) / 4), 9 * Math.sin((i * Math.PI) / 4))
      return 7
    }
    const craft = cabin ?? (p.seat ? sim.state.vehicles.find((v) => cabined(v, p)) : undefined)
    // A scope would make bars of the nearest drops.
    const near = this.focus.kind ? 1.7 * this.focus.scale : 0
    return Math.max(near, craft?.name === 'City bus' ? 4 : craft ? 1.7 : 0)
  }
  private surfacesAt(x: number, z: number) {
    const meshes: T.Mesh[] = []
    // These city batches use absolute world coordinates and identity transforms.
    // Include adjacent cells because road strips extend past their owning tile.
    const collect = (group?: T.Group) => {
      if (!group) return
      for (const o of group.children) {
        if (!(o instanceof T.Mesh) || !(o.userData.deck || [asphalt, concrete, earth].includes(o.material))) continue
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox()
        const { min, max } = o.geometry.boundingBox
        if (x >= min.x - 6 && x <= max.x + 6 && z >= min.z - 6 && z <= max.z + 6) meshes.push(o)
      }
    }
    for (const c of this.city.cells.values()) {
      collect(c.group)
      collect(c.details)
    }
    collect(this.city.land)
    for (const g of [...(this.city.freeway?.here ?? []), ...(this.city.zilker?.here ?? [])]) collect(g)
    return meshes
  }
  private prop(id: string, make: () => T.Group) {
    if (!this.props.has(id)) {
      const obj = make()
      this.props.set(id, obj)
      this.scene.add(obj)
    }
    const obj = this.props.get(id)!
    obj.visible = true
    return obj
  }
  private stands(p: Player, v: Vehicle) {
    // Those in the balloon's basket stand in the balloon itself.
    if (v.bag) return dist(p, v) <= 2400
    // Friends aboard are drawn on the vehicle, so it has to be put in its place.
    return (p.vehicle !== v.id || !!v.riders?.length) && dist(p, v) <= (v.air || v.wing ? 900 : 320)
  }
  private loot(a: Pickup) {
    const kit = kitByName.get(a.name)
    return this.prop(a.id + a.name, () => (a.name === mariachi ? speakerModel() : kit ? kitCase(kit) : pickup(a.name)))
  }
  place(sim: Simulation, p: Player, dt: number) {
    for (const o of this.props.values()) o.visible = false
    this.city.visible = !p.inside
    const room = this.interiors.show(p.inside ? sim.access.find((a) => a.id === p.inside) : undefined)
    const prop = (id: string, make: () => T.Group) => this.prop(id, make)
    if (!p.inside) {
      // Only once a run is drawn: the menu and the city come first.
      void loadFleet()
      void loadGear()
      void loadBronzes()
      for (const v of sim.state.vehicles) {
        if (!this.stands(p, v)) continue
        const key = v.id + v.name
        // The modelled body takes over from its stand-in once it's here.
        const stale = this.props.get(key)
        if (stale && !stale.userData.fleet && fleetReady(v.name)) {
          this.scene.remove(stale)
          this.props.delete(key)
          for (const m of stale.children) if (m instanceof T.Mesh) m.geometry.dispose()
        }
        const o = prop(key, () => vehicle(v.name, v.id))
        dressVehicle(o, v, dist(p, v) / this.focus.scale, this.quality, night.value, this.elapsed, dt, v.hp <= 0 && !!sim.state.fires?.some((f) => dist(f, v) < 2.5), !!sim.state.players[v.driver] && !lampOn(sim.state.players[v.driver]), this.beat)
        dressKits(o, v, this.beat)
        this.windows.dress(o, v)
        if (v.wing) {
          o.position.set(v.x, v.y, v.z)
          o.rotation.set(0, -v.yaw, v.hp ? 0 : .48)
          animateWing(o, v, dt)
          continue
        }
        if (v.bag) {
          animateBalloon(o, v, dist(p, v), this.dark, this.elapsed, dt, (x, z) => sim.ground(x, z))
          continue
        }
        if (v.air) {
          this.poseAircraft(o, v, sim, dt)
          const sl = v.air.sling
          const load = sl ? (sl.crate ? sim.state.pickups : sim.state.vehicles).find((a) => a.id === sl.id) : undefined
          winchLine(o, v, load && new T.Vector3(load.x, load.y, load.z))
          continue
        }
        if (vehiclePose(o, v, (x, z) => sim.ground(x, z, v.y) + 0.073, dt)) continue
        const parked = !v.driver && !v.speed && v.hp && !v.slung && v.fall === undefined && v.name !== 'Pontoon boat' && v.name !== 'Kayak'
        if (parked && dist(p, v) < 65) {
          if (
            o.userData.stamp !== this.city.children.length ||
            o.position.x !== v.x ||
            o.position.z !== v.z ||
            o.userData.yaw !== v.yaw
          ) {
            settle(o, v, v.yaw, this.surfacesAt(v.x, v.z), ...wheelSpans(v))
            o.userData.stamp = this.city.children.length
            o.userData.yaw = v.yaw
          }
        } else {
          o.userData.stamp = undefined
          o.position.set(v.x, v.y, v.z)
          // A modelled wreck is burnt and crushed: it only sags on its rims.
          const sag = o.userData.fleet ? 0.3 : 1
          o.rotation.set(0, -v.yaw, v.hp ? 0 : 0.32 * sag)
          if (!v.hp) o.position.y -= 0.22 * sag
          // Something has it by the gunwale.
          const tip = this.horde.menagerie.lean.get(v.id)
          if (tip) o.rotation.set(tip.pitch, -v.yaw, tip.roll, 'YXZ')
          else o.rotation.order = 'XYZ'
        }
      }
      // From inside there is only the cabin.
      const round = sim.state.vehicles.find((v) => (v.id === p.vehicle && !v.bag) || cabined(v, p))
      if (round && this.props.has(round.id + round.name)) this.props.get(round.id + round.name)!.visible = false
      for (const a of sim.state.gas) {
        if (dist(a, p) > 125) continue
        const o = prop('gas' + a.x, () => {
          const b = new Batch()
          b.cyl(0x6b655c, 0, 0.55, 0, 0.21, 1.1)
          b.cyl(0xb4502e, 0, 1, 0, 0.25, 0.22)
          b.cyl(0x928777, 0, 1.26, 0, 0.13, 0.3)
          b.cyl(0xc03721, 0, 1.43, 0, 0.24, 0.05)
          const o = new T.Group()
          o.add(b.mesh())
          return o
        })
        if (o.userData.stamp !== this.city.children.length || o.position.z !== a.z) {
          settle(o, a, 0, this.surfacesAt(a.x, a.z))
          o.userData.stamp = this.city.children.length
        }
      }
    }
    for (const c of sim.chargers) {
      if (p.inside || dist(c, p) > 700) continue
      const home = Math.hypot(c.x - roost.x, c.z - roost.z) < 1
      const o = prop('charger' + c.name, home ? roostModel : chargePad)
      o.position.set(c.x, c.y + 0.01, c.z)
      if (home) {
        o.rotation.y = -roost.yaw
        lightRoost(o, night.value, this.elapsed)
      }
      const powered = sim.powered(c)
      show(o, 'on', powered)
      show(o, 'off', !powered)
    }
    // Close by, the way into a building is more than the shape in the street's mesh.
    for (const a of p.inside ? [] : sim.access) {
      if (!a.front || dist(a.front, p) > 120) continue
      const o = prop('door' + a.id, streetEntrance)
      o.position.set(a.front.x, a.front.y, a.front.z)
      o.rotation.y = a.front.yaw
    }
    // Mariachi speakers playing where they landed, bouncing to the beat.
    for (const a of sim.state.speakers ?? []) {
      if (p.inside || dist(a, p) > 120) continue
      const o = prop(a.id + 'speaker', speakerModel)
      o.position.set(a.x, a.y + Math.abs(Math.sin(this.elapsed * 4.6)) * 0.03, a.z)
      o.rotation.y = (hash(a.id) % 360) * rad
    }
    for (const a of sim.state.caches ?? []) {
      if (a.inside !== p.inside || dist(a, p) > 70) continue
      const full = a.ready <= sim.state.hours
      const o = prop(a.id + (full ? 'full' : 'empty'), () => ammoCache(full))
      if (o.userData.stamp !== this.city.children.length || o.position.x !== a.x || o.position.z !== a.z) {
        settle(o, a, (hash(a.id) % 360) * rad, this.surfacesAt(a.x, a.z))
        o.userData.stamp = this.city.children.length
      }
    }
    this.rounds.show(sim.state.pickups, p, sim.state.tick, (x, z, y) => this.city.paving.height(x, z, y))
    for (const a of sim.state.pickups) {
      if (a.until) continue
      if (a.name === ammoCrate) {
        // Drops are spotted from the air. Roof crates keep the surveyed height.
        if (p.inside || dist(a, p) > 700) continue
        const o = prop(a.id + a.name, supplyCrate)
        o.position.set(a.x, a.y + 0.01, a.z)
        o.rotation.y = (hash(a.id) % 360) * rad
        show(o, 'strobe', this.elapsed % 1.2 < 0.12)
        continue
      }
      if (a.inside !== p.inside || dist(a, p) > 45) continue
      const o = this.loot(a)
      const stamp = a.inside || this.city.children.length
      if (o.userData.stamp !== stamp || o.position.x !== a.x || o.position.z !== a.z) {
        room?.updateMatrixWorld(true)
        const surfaces = room ? [room] : this.surfacesAt(a.x, a.z)
        const yaw = (hash(a.id + a.name) % 360) * rad
        settle(o, a, yaw, surfaces)
        o.userData.stamp = stamp
      }
    }
    const box = sim.crewCase
    if (box && box.inside === p.inside) {
      const o = prop('crew case', gogglesCase)
      if (o.userData.stamp !== box.inside) {
        room?.updateMatrixWorld(true)
        // Its front to the middle of the lobby.
        settle(o, box, -Math.PI / 2, room ? [room] : [])
        o.userData.stamp = box.inside
      }
    }
    const seat = p.vehicle ? sim.state.vehicles.find((v) => v.id === p.vehicle) : sim.state.vehicles.find((v) => cabined(v, p))
    if (this.car !== (seat?.id ?? '') || (seat && this.cabin && !this.cabin.userData.cabin && cabinReady(seat.name))) {
      this.car = seat?.id ?? ''
      if (this.cabin) this.camera.remove(this.cabin)
      if (this.car) {
        this.cabin = cockpit(seat!.name, seat!.id)
        this.camera.add(this.cabin)
      }
    }
    if (this.cabin && seat) {
      const v = seat
      // The gun sight is a camera on the mount: no cockpit in its picture, nor
      // in that of the thermal one.
      this.cabin.visible = !(this.focus.kind === 'sight' && this.focus.progress > 0) && !this.thermal
      const line = openCraft(v) || !p.vehicle ? sightLine(p) : p
      this.cabin.rotation.set(-line.pitch, line.yaw - v.yaw, 0, 'XYZ')
      this.cabin.position.set(0, Math.sin(this.elapsed * 15) * Math.min(0.018, Math.abs(v.speed) * 0.0009), 0)
      this.windows.line(this.cabin, v, seats[v.name] ?? [0, 1.46])
      driveCabin(this.cabin, v, this.toSun.subVectors(this.sun.position, this.sun.target.position), this.dark, dt)
      // It is modelled round the driver's eye: a passenger sees it from their own.
      if (!p.vehicle) {
        const [ahead, eye, aside = 0] = seats[v.name] ?? [0, 1.46],
          s = Math.sin(v.yaw),
          c = Math.cos(v.yaw),
          dx = p.x - v.x,
          dz = p.z - v.z
        this.cabin.position.add(new T.Vector3(aside - (dx * c + dz * s), v.y + eye - p.y - stature, dx * s - dz * c - ahead).applyQuaternion(this.cabin.quaternion))
      }
      if (v.wing) {
        this.cabin.position.y = 0
        animateWing(this.cabin, v, dt, this.camera.aspect, p.pitch)
      }
      if (v.air) {
        const tilt = this.cabin.children[0] as T.Group,
          frame = tilt.children[0] as T.Group,
          { roll, nose } = attitude(v)
        // Lean the airframe about the eye; the horizon stays level.
        tilt.rotation.set(nose, 0, roll, 'YXZ')
        this.cabin.position.y += Math.sin(this.elapsed * 23) * (v.air.landed ? 0 : 0.004)
        animateGrackle(frame, v.air.landed ? 0.15 : 1, dt)
        aimGun(frame, v)
        fitKits(frame, v)
        lookThrough(frame, p.pitch)
      }
    }
    return room
  }
  // A helicopter-class lamp, about 8 degrees wide, slaved to the gun mount.
  private searchlight(sim: Simulation) {
    const v = sim.state.vehicles.find((a) => a.air?.light && a.hp > 0)
    const fitted = sim.state.vehicles.some((a) => a.air?.kits?.pod)
    if (fitted && !this.spot && cfg.quality > 0) {
      // Added once, when a pod is first fitted: a new light recompiles shaders.
      this.spot = new T.SpotLight(0xfff3dd, 0, 260, (8 * Math.PI) / 180, 0.35, 1)
      this.scene.add(this.spot, this.spot.target)
    }
    if (this.spot) this.spot.intensity = 0
    const hit = v ? this.shine(sim, this.beam, this.pool, gunAim(v), 260) : undefined
    if (!v) this.beam.visible = this.pool.visible = false
    if (this.spot && v && hit) {
      const aim = gunAim(v)
      this.spot.position.set(aim.x, aim.y, aim.z)
      this.spot.target.position.copy(hit)
      this.spot.intensity = 900 * (0.2 + this.dark)
    }
    // The nearest pickup with its roof lamp on.
    const eye = this.camera.position
    let lamp: Vehicle | undefined
    for (const a of sim.state.vehicles)
      if (a.lamp && a.hp > 0 && (!lamp || Math.hypot(a.x - eye.x, a.z - eye.z) < Math.hypot(lamp.x - eye.x, lamp.z - eye.z))) lamp = a
    if (lamp) {
      const { from, yaw, pitch } = sim.lampAim(lamp)
      this.shine(sim, this.lampBeam, this.lampPool, { ...from, yaw, pitch }, 120)
    } else this.lampBeam.visible = this.lampPool.visible = false
  }
  // A lamp about 8 degrees wide: a faint shaft and a pool where it meets the
  // ground or a roof, within range. Returns where it lands.
  private shine(sim: Simulation, beam: T.Mesh, pool: T.Mesh, aim: { x: number; y: number; z: number; yaw: number; pitch: number }, range: number) {
    const c = Math.cos(aim.pitch)
    const dir = new T.Vector3(Math.sin(aim.yaw) * c, Math.sin(aim.pitch), -Math.cos(aim.yaw) * c)
    const from = new T.Vector3(aim.x, aim.y, aim.z)
    let reach = range
    for (let t = 2; t < range; t += 2) {
      const q = from.clone().addScaledVector(dir, t)
      if (q.y <= sim.support(q.x, q.z, q.y + 0.5).y) {
        reach = t
        break
      }
    }
    const spread = Math.tan((4 * Math.PI) / 180)
    const { dark } = this
    // The visible shaft starts a few metres out, so it never glares in the
    // pilot's face from right beside the lamp.
    const start = Math.min(6, reach * 0.5)
    beam.visible = reach > 8
    beam.position.copy(from).addScaledVector(dir, start)
    beam.lookAt(from.clone().add(dir.clone().multiplyScalar(start + 1)))
    beam.scale.set(reach * spread, reach * spread, reach - start)
    ;(beam.material as T.MeshBasicMaterial).opacity = 0.015 + 0.06 * dark
    const hit = from.clone().addScaledVector(dir, reach)
    pool.visible = reach < range
    pool.position.copy(hit).setY(hit.y + 0.05)
    pool.scale.setScalar(Math.max(1, (reach * spread) / Math.max(0.25, -dir.y)))
    ;(pool.material as T.MeshBasicMaterial).opacity = 0.05 + 0.4 * dark
    return hit
  }
  // Every jumper's canopy, pivoted at their shoulders: it banks into a turn,
  // so the jumper swings out under it, and rocks back in a flare.
  private poseChutes(sim: Simulation, p: Player) {
    const seen = new Set<string>()
    for (const q of Object.values(sim.state.players)) {
      const r = q.rig
      if (!r || q.inside !== p.inside || (r.phase !== 'deploy' && r.phase !== 'canopy' && r.phase !== 'down')) continue
      seen.add(q.id)
      let o = this.chutes.get(q.id)
      if (!o) {
        o = new Parachute()
        this.chutes.set(q.id, o)
        this.jumps.add(o)
      }
      o.position.set(q.x, q.y + 1.45, q.z)
      const brakes = (r.left + r.right) / 2
      o.rotation.set(r.phase === 'canopy' ? 0.2 * brakes : 0, -r.heading, -r.bank, 'YXZ')
      o.pose(r, this.elapsed)
    }
    for (const [id, o] of this.chutes)
      if (!seen.has(id)) {
        this.jumps.remove(o)
        o.dispose()
        this.chutes.delete(id)
      }
  }
  private poseAircraft(o: T.Group, v: Vehicle, sim: Simulation, dt: number) {
    const a = v.air!,
      { nose, roll } = attitude(v)
    const hover = a.landed ? 0 : Math.sin(this.elapsed * 1.7 + v.x) * 0.03
    o.position.set(v.x, v.y + hover, v.z)
    o.rotation.set(v.hp ? nose : 0.12, -v.yaw, v.hp ? roll : 0.2, 'YXZ')
    animateGrackle(o, !v.hp ? 0 : a.landed ? (v.driver ? 0.15 : 0) : 1, dt)
    aimGun(o, v)
    fitKits(o, v)
  }
  private prepareScene() {
    if (this.city.visible) {
      this.camera.updateMatrixWorld()
      const eye = this.goggled ? this.night.tube : this.camera
      if (this.thermal) {
        // Heat casts no shadows.
        this.city.water.update(this.quality, this.elapsed, this.camera.position)
        return this.city.cull(this.camera, this.quality, false, nowhere)
      }
      // Asked for here, before the street is culled: later, what throws a
      // shadow from behind the eye would be missing from it.
      if (this.sensor.on) this.sun.shadow.needsUpdate = true
      const shadow = this.sun.castShadow
        ? this.streetShadow.prepare(this.sun, this.city, this.city.revision)
        : undefined
      // A solar update may fall between the background cache's minute
      // boundaries. Render the casters before hiding the city for compositing.
      if (shadow && !this.sun.shadow.autoUpdate) this.background.invalidate()
      const reflecting = this.city.water.update(this.quality, this.elapsed, this.camera.position, () => this.city.look(eye, shadow))
      return this.city.cull(eye, this.quality, reflecting, shadow)
    }
  }
  render() {
    this.prepareScene()
    this.present()
  }
  private present(hour?: number) {
    const r = this.renderer
    if (this.thermal) {
      this.sense(this.thermal)
      return
    }
    if (this.sensor.on || (this.night.on && !this.goggled)) {
      // Back to the eye. What keeps its last picture draws it anew.
      this.sensor.release()
      if (!this.goggled) this.night.release()
      this.background.invalidate()
      this.city.water.forget()
    }
    r.info.reset()
    this.lamps.update()
    if (this.goggled) {
      this.amplify()
      return
    }
    if (this.quality >= 2 && this.composer) this.composer.render()
    else if (this.quality <= 1 && this.city.visible && hour !== undefined && this.camera.position.z < 750)
      this.background.composite(
        r,
        this.scene,
        this.camera,
        this.city,
        this.sky,
        hour,
        this.city.revision + this.city.outskirts.revision,
        this.quality,
        this.stillLights,
        // Clouds pass faster than the clock's minutes.
        [this.air.beam * 12, this.air.haze * 20, this.air.low * 1800, this.air.wet * 20].map(Math.round).join() + ',' + (this.effects.hearth?.key ?? '') + ',' + this.headlamp.key + ',' + cfg.brightness + ',' + gridCut.value[0].toFixed(2)
      )
    else r.render(this.scene, this.camera)
    this.frames++
    this.calls = r.info.render.calls
    this.triangles = r.info.render.triangles
  }
  /** Which thermal camera the player is looking through. */
  private seeing(sim: Simulation, p: Player, ride?: Vehicle): Seeing | undefined {
    if (ride?.air?.thermal && ride.driver === p.id) return { kind: 'aircraft', black: false }
    if (this.focus.kind === 'imager' && this.focus.concealed && sim.looking(p)) return { kind: 'imager', black: !!p.lens?.black }
  }
  /** What light bars flash by. In the goggles they burn: a car's a few steps away had a sixth of the picture flash, some five times a second. */
  private get beat() {
    return this.goggled ? 0 : this.elapsed
  }
  // The one picture of a frame with a thermal camera at the eye. It takes no
  // notice of rain, shadows and lamps.
  private sense(seeing: Seeing) {
    const r = this.renderer,
      unseen = [this.rain, this.mates, this.contacts, this.grip, this.cabin].filter((o) => o?.visible) as T.Object3D[]
    this.lamps.update()
    r.info.reset()
    for (const o of unseen) o.visible = false
    setHeat(true, this.hour, this.air.wet, !this.city.visible, this.level)
    const drawn = this.sensor.render(r, this.scene, this.camera, seeing, this.elapsed, !(this.quality >= 2 && this.composer))
    setHeat(false)
    for (const o of unseen) o.visible = true
    if (!drawn) return
    this.frames++
    this.calls = r.info.render.calls
    this.triangles = r.info.render.triangles
  }
  // The picture in the goggles, in place of the frame. Of the lights that come
  // and go only a fire that burns on is left, and little of that: the others
  // would turn the picture white.
  private amplify() {
    const r = this.renderer,
      { hearth, burst } = this.effects
    if (!this.night.on) this.background.rest()
    this.lamps.only(this.city.dome, this.headlamp)
    if (hearth) this.lamps.steady(burst, { ...hearth, power: hearth.power * 0.1 })
    this.night.render(r, this.scene, {
      exposure,
      bright: 0.65 + 0.35 * Math.min(1.5, cfg.brightness),
      haze: (this.scene.fog as T.FogExp2).color,
      calm: cfg.shake < 1 ? 0.5 : 1,
      // Sights at the eye are near enough to clear to be aimed with.
      soft: T.MathUtils.lerp(0.02, 0.005, this.hands.handling.aim),
      now: this.elapsed,
      dt: this.step,
      direct: !(this.quality >= 2 && this.composer),
    })
    this.frames++
    this.calls = r.info.render.calls
    this.triangles = r.info.render.triangles
  }
  view(x: number, y: number, z: number, yaw: number, pitch: number, hour: number, fov = 65, tick = 0) {
    if (cfg.quality !== this.quality) this.resize()
    this.thermal = undefined
    this.goggled = false
    this.night.lids.set(false)
    this.eyes.set(0)
    skyUniforms.hazeSeen.value[3] = skyUniforms.darkEyes.value[0] = 0
    this.camera.position.set(x, y, z)
    this.camera.rotation.set(pitch, -yaw, 0, 'YXZ')
    this.focus.reset()
    this.camera.fov = fov
    this.camera.near = this.focus.near
    this.camera.updateProjectionMatrix()
    this.camera.children.forEach((o) => (o.visible = false))
    this.horde.visible = false
    this.contacts.visible = false
    this.headlamp.visible = false
    this.plumes.visible = this.mates.visible = false
    darkUniforms.mateAt.value[3] = 0
    this.effects.visible = false
    this.rain.geometry.instanceCount = 0
    for (const o of this.props.values()) o.visible = false
    this.interiors.show()
    this.city.visible = true
    this.city.stream(x, z, cfg.quality, true)
    this.light(hour, false, tick)
    this.render()
  }
  // What the first frame would otherwise stop to make: pictures drawn in
  // script, the kerbs underfoot, the streets' way to the graphics card.
  // Shiny armour mirrors a sky that three.js blurs on the graphics card, with
  // shaders of its own that a material's ordering would stop and wait for.
  private async sheen() {
    const blur = new T.PMREMGenerator(this.renderer),
      sky = studio()
    let target: T.WebGLRenderTarget | undefined
    await slices(rehearse(this.renderer, this.scene, () => (target = blur.fromEquirectangular(sky))))
    await made(this.renderer)
    return () => {
      target?.dispose()
      blur.dispose()
      sky.dispose()
    }
  }
  private *readying(sim: Simulation, p: Player): Generator<void, void> {
    gritTile()
    yield
    yield* paintingShops()
    yield* this.city.paving.near(p.x, p.z, 160)
    for (const v of sim.state.vehicles)
      if (!p.inside && this.stands(p, v)) {
        yield
        this.prop(v.id + v.name, () => vehicle(v.name, v.id))
      }
    for (const a of sim.state.pickups)
      if (a.name !== ammoCrate && !a.until && a.inside === p.inside && dist(a, p) <= 45) {
        yield
        this.loot(a)
      }
    if (sim.crewCase?.inside === p.inside) this.prop('crew case', gogglesCase)
    yield
    this.camera.position.set(p.x, p.y + 1.62, p.z)
    this.camera.rotation.set(p.pitch, -p.yaw, 0, 'YXZ')
    const upload = uploader(this.renderer, this.camera)
    this.prepareScene()
    const view = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse)
    )
    let batch: T.Mesh[] = [],
      size = 0
    for (const group of [this.city.land, this.city.bands, ...[...this.city.cells.values()].flatMap((c) => [c.group, c.details])]) {
      if (!group?.visible) continue
      for (const o of group.children) {
        if (!(o instanceof T.Mesh) || o instanceof T.InstancedMesh || !o.visible || !view.intersectsObject(o)) continue
        batch.push(o)
        const { index, attributes } = o.geometry as T.BufferGeometry
        size += (index?.count ?? 0) * 4 + attributes.position.count * 32
        if (size < 4e6) continue
        yield
        upload(batch)
        batch = []
        size = 0
      }
    }
    yield
    upload(batch)
  }
  /**
   * Makes the shaders a run opens with before it starts, without holding up
   * the page. `report` hears the share made so far. `plain` leaves out the
   * sculpted infected.
   */
  async prepare(sim: Simulation, p: Player, report?: (share: number) => void, plain = false) {
    // Vehicles and infected that arrive later would bring theirs mid-frame.
    await Promise.all([
      loadFleet(),
      loadGear(),
      loadGorger(),
      loadBronzes(),
      plain || this.horde.dress(this.renderer, mobile || cfg.quality < 2),
    ])
    await slices(this.readying(sim, p))
    const sheen = await this.sheen()
    // One of each thing that may walk or drive into view, and a driver's seat.
    // The imager's little screen is like nothing else a phone's player may carry.
    const gorger = new GorgerBody(),
      extras = new T.Group()
    extras.add(gorger.object, sampler(), roostModel(), balloonModel(), speck(), this.horde.sample(), ...this.effects.sample(), this.hands.sample(handheld ? [...p.gear.map((g) => g.name), imager.name] : undefined))
    extras.traverse((o) => (o.frustumCulled = false))
    this.scene.add(extras)
    const pictures = new Set<T.Texture>()
    // A still view at Low and Medium is drawn three ways: straight to the
    // screen, into the street's cache, and from it.
    for (let i = this.quality < 2 ? 3 : 1; i > 0; i--) {
      await slices(rehearse(this.renderer, this.scene, () => this.draw(sim, p, 0, []), pictures))
    }
    await slices(rehearse(this.renderer, this.scene, () => void [...this.passes()]))
    this.night.release()
    this.scene.remove(extras)
    gorger.dispose()
    sheen()
    // Nothing was drawn: what keeps its last picture must draw it anew.
    this.background.invalidate()
    this.sun.shadow.needsUpdate = true
    this.city.water.forget()
    this.frames = this.avg = 0
    // A phone takes them as they come into view: it has no room to spare.
    if (!handheld) await sent(this.renderer, pictures)
    await made(this.renderer, report)
  }
  /** A thermal camera's own pass over the screen and those of the goggles, a step each. */
  *passes() {
    this.sensor.quad.render(this.renderer)
    yield
    yield* this.night.rehearse(this.renderer, !(this.quality >= 2 && this.composer))
  }
  draw(sim: Simulation, p: Player, dt: number, events: Sfx[], zoomStep: ZoomStep = 0) {
    this.elapsed += dt
    this.step = dt
    // The frames of a thermal camera or the goggles say nothing about the normal picture's.
    const plain = !this.thermal && !this.goggled
    // First-use shader compilation and texture uploads distort the first few
    // samples. Start the phone average after the city and actors have drawn.
    if (plain && mobile) {
      if (this.frames >= 6) this.avg = this.avg ? T.MathUtils.lerp(this.avg, dt, 0.08) : dt
    } else if (plain) {
      this.avg =
        this.frames < 4
          ? (this.avg * this.frames + dt) / (this.frames + 1)
          : T.MathUtils.lerp(this.avg, dt, 0.08)
    }
    // But a phone too slow for the goggles is helped: their own average may
    // only make the picture coarser.
    if (this.goggled && this.night.lids.open === 1) this.tubed = this.tubed ? T.MathUtils.lerp(this.tubed, dt, 0.08) : dt
    else this.tubed = 0
    const avg = this.goggled ? this.tubed : this.avg
    if (cfg.quality !== this.quality || cfg.adaptive !== this.adaptive) {
      this.adaptive = cfg.adaptive
      this.scale = 1
      this.resize()
    }
    const sample = mobile
      ? this.frames > 0 && this.frames % 24 === 0
      : this.frames % (avg > 0.045 ? 15 : 60) === 4
    if (cfg.adaptive && sample) {
      const next = nextScale(this.scale, avg, this.quality, mobile, plain ? 'plain' : this.goggled ? 'goggles' : 'thermal')
      if (next !== this.scale) {
        this.scale = next
        this.resize()
      }
    }
    const cam = this.camera
    this.horde.visible = true
    this.headlamp.visible = this.hands.light.visible = true
    this.effects.visible = true
    // A new game or a loaded save brings its own record of broken fixtures.
    if (this.fixtureState !== sim.state) {
      this.fixtureState = sim.state
      this.brokenShown = 0
      this.city.restoreFixtures()
    }
    for (const broken = sim.state.broken; this.brokenShown < broken.length; this.brokenShown++)
      this.city.breakFixture(broken[this.brokenShown])
    if (!p.inside && (this.frames % 4 === 0 || Math.hypot(p.x - this.lastX, p.z - this.lastZ) > 5)) {
      this.city.stream(p.x, p.z, this.quality, false)
      this.lastX = p.x
      this.lastZ = p.z
    }
    // No footfalls in the air: a jumper's speed is the wind's.
    const rig = p.rig?.phase
    const aloft = rig === 'freefall' || rig === 'deploy' || rig === 'canopy'
    // Long cab-forward bodies seat the driver high, right behind the screen.
    const ride = p.vehicle ? sim.state.vehicles.find((v) => v.id === p.vehicle) : undefined
    // Nor in a seat, where src/nerves.ts has the road underneath.
    const bob = aloft || p.seat || (ride && !ride.wing) ? 0 : Math.sin(this.elapsed * 11) * Math.min(0.032, 0.006 * p.speed)
    const [ahead, eye, aside = 0] = (ride && seats[ride.name]) ?? [0, p.vehicle ? 1.46 : 1.62]
    const yaw = ride?.yaw ?? 0
    // Down on the ground, or on one knee beside a friend who is.
    this.low += clamp((p.down ? 1 : 0) - this.low, -dt * 1.8, dt * 1.8)
    const height = eye - 1.08 * this.low * this.low * (3 - 2 * this.low)
    cam.position.set(p.x + Math.sin(yaw) * ahead + Math.cos(yaw) * aside, p.y + height + (ride?.wing && !ride.wing.landed ? 0 : bob), p.z - Math.cos(yaw) * ahead + Math.sin(yaw) * aside)
    // Out over the rim of a balloon's basket, or standing in the middle of it.
    const craft = ride ?? (p.seat ? sim.state.vehicles.find((v) => v.id === p.seat) : undefined)
    if (craft?.bag) cam.position.copy(eyeIn(craft, p))
    const friend = p.helping ? sim.state.players[p.helping] : undefined
    const stoop = this.tending.update(p, friend, friend && this.horde.chestOf(friend.id), dt, cam.position)
    // The last shots' climb is part of where the player looks, and where the
    // next one goes. Shakes and the body's own sway ride on top.
    const open = openCraft(ride)
    nerves.motion = cfg.shake
    nerves.kept = this.quality < 2
    nerves.update(sim, p, events, dt, craft, openCraft(craft), p.inside || p.roof || craft ? 0 : this.air.rain)
    this.effects.shake = Math.max(this.effects.shake, nerves.jolt)
    soiled.value.set(nerves.soak, nerves.wet)
    spilled.value.set(nerves.stain(p), nerves.wet)
    const line = p.vehicle && !open ? { pitch: p.pitch, yaw: p.yaw } : sightLine(p)
    const head = this.hands.handling.head, { x: jx, y: jy, z: jz } = this.effects.jar, still = cfg.shake, felt = nerves.view, foot = p.vehicle && !open ? 0 : 1
    cam.position.y += head.dip * foot
    // A boat with something hanging off its side takes your eye down with it.
    const tip = ride && this.horde.menagerie.lean.get(ride.id)
    cam.rotation.set(line.pitch + jx * still + head.pitch * foot + (tip?.pitch ?? 0) * 0.5, -line.yaw + jy * still, jz * still + head.roll * foot + (tip?.roll ?? 0) * 0.6 - (ride?.wing?.bank ?? 0) * .35 + (ride?.wing?.sway?.roll ?? 0) * 0.8 + (p.down ? 0.2 * this.low : 0), 'YXZ')
    nerves.move(cam, stoop, p, this.city.paving)
    this.focus.update(p, dt, zoomStep, p.aim && ((!!ride?.air && ride.hp > 0) || gunning(p, ride)), open)
    // At a balloon's own gear the pilot's weapon is put by. Under a wing it is
    // holstered until both brake toggles are on their keepers.
    const by = !open || (!!ride!.bag && wingMode(ride!) !== bare)
    this.hands.stowed = !open ? 1 : ride!.wing ? 1 - clamp((drawn(ride) - 0.36) / 0.64, 0, 1) : clamp(this.hands.stowed + (by ? 1 : -1) * dt * 4, 0, 1)
    cam.fov = this.focus.fov + felt.wide
    cam.near = this.focus.near
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    this.thermal = this.seeing(sim, p, ride)
    const calm = cfg.shake < 1 ? 0.5 : 1,
      lit = lampOn(p)
    if (p.hp <= 0) this.night.lids.set(false)
    const down = this.night.wear(p.goggles === 'down' && p.hp > 0, dazzling(events, p), dt),
      turned = this.night.gain || 1
    // A thermal camera at the eye comes before them.
    this.goggled = down && !this.thermal
    if (this.goggled) this.night.aim(this.renderer, cam, this.quality, this.focus.kind === 'round' && this.focus.concealed)
    // Lines of the picture from the top of the view to its foot.
    const lines = this.goggled ? this.night.lines : this.renderer.domElement.height
    // Whoever drives has the switch of the car's lights. To a passenger's goggles they are far too much.
    const within = p.inside ? undefined : (ride ?? sim.state.vehicles.find((v) => cabined(v, p))),
      burning = this.driving.at(sim, within, dt),
      driver = within?.driver ? sim.state.players[within.driver] : undefined,
      beams = driver && !lampOn(driver) ? undefined : burning
    if (beams && this.goggled) beams.power *= 0.15
    // With no lamp on, a car's either, the eyes get used to the dark. A lamp or a shot spoils that at once.
    if (down) this.eyes.set(0)
    else this.eyes.update(!lit && !beams && !p.inside && !this.thermal, this.night.dazzle.on, dt, calm < 1 ? 0.585 : 0.17)
    this.light(sim.state.hours, !!p.inside, sim.state.tick, sim.state.skies, sim.ground(cam.position.x, cam.position.z, cam.position.y), sim.state.secondsPerHour, sim.state.outage)
    // Pulled under by one of the Drowned: green dark, and nothing past your hands.
    const below = !p.inside && cam.position.y < 0.055 && sim.water(cam.position.x, cam.position.z)
    const dry = this.air.rain > 0 ? this.shelter(sim, p, below, open ? undefined : ride) : 0
    // Turned up like the rest, rain would be a white curtain.
    const drops = hazy.copy(skyNow.edge).multiplyScalar(this.goggled ? 0.8 : 1)
    this.rain.update(this.air.rain, dry, sim.state.tick / 60, this.quality, mobile, drops, this.headlamp.strength * 0.57 * (this.goggled ? 1.2 / turned : 1), (2 * Math.tan((cam.fov * Math.PI) / 360)) / lines, dt)
    // A lobby something has taken: its lamps are out, and what light there is
    // comes from the thing itself.
    const taken = !!p.inside && this.horde.menagerie.taken(sim, p.inside),
      { gloom } = this.horde.menagerie
    if (p.inside) {
      const left = lightRoom(p.inside, p, sim.state.tick, 1 - this.dark, cfg.brightness * outdoors, taken ? gloom.glow : undefined)
      this.hemi.intensity = left.sky
      this.sun.intensity = left.sun
      roomSky(this.hemi.color, 1 - left.lamp)
      this.gloomy = left.lamp
    }
    if (taken) {
      this.hemi.color.lerp(ember, 0.42 * Math.min(1, gloom.glow))
      this.hemi.groundColor.lerp(ember, 0.3 * Math.min(1, gloom.glow))
      this.hemi.intensity = 0.34 + 0.3 * gloom.glow
      this.sun.intensity = 0.12
      this.gloomy = 0.55
    }
    this.headlamp.follow(cam, lit || beams || this.goggled ? this.gloomy : 0, dt, this.focus.scale, beams, this.goggled ? infrared : lit ? worn : unlit)
    nerves.dim = clamp(this.gloomy * (p.inside ? 1 : 1 - 0.55 * powerAt(p.x, p.z)), 0, 1)
    sheen.value = 1 - 0.85 * nerves.dim
    // The eye takes in less of a dark room, the daylight in its windows too.
    this.renderer.toneMappingExposure = (taken ? 0.75 : p.inside ? exposure : exposure * this.air.exposure) * (0.65 + 0.35 * cfg.brightness)
    // From beneath, the lake's mirror would show a sky.
    ;(this.city.water.mirror.material as T.Material).visible = !below
    if (below) {
      const fog = this.scene.fog as T.FogExp2,
        deep = clamp(-cam.position.y / 1.1, 0)
      fog.color.setRGB(0.05, 0.088, 0.056).multiplyScalar((1 - 0.45 * deep) * (1 - 0.7 * this.dark))
      fog.density = 0.3 + 0.18 * deep
      this.sky.visible = false
      this.scene.background = murk.copy(fog.color)
    } else if (this.scene.background === murk) this.scene.background = null
    if (this.goggled) {
      this.night.adjust(lightAt(this.hemi, this.sun, this.decked, darkUniforms.lampSoft.value[2]), taken ? 0 : p.inside ? (1 - this.gloomy) / 0.75 : this.power * this.dark, !!p.inside, fogAt(cam.position.y), dt, Math.max(0.55 * this.mates.blinding, p.gear[p.slot]?.name === 'Molotov' ? 0.25 : 0))
      nerves.dim = 1
      // A painted light, turned up with the rest.
      sheen.value = 0.1
    }
    const { keen } = this.eyes
    if (keen > 0) {
      // From high up they are used to it already.
      const wide = this.eyes.wide(this.dark, this.power, this.high)
      this.renderer.toneMappingExposure *= wide
      sheen.value /= wide
      // The haze as the sky behind it is graded. Colours go, but for a fifth of them.
      const { color } = this.scene.fog as T.FogExp2
      hazy.copy(color).convertLinearToSRGB().lerp(filmed(graded.copy(color), this.renderer.toneMappingExposure), keen).toArray(skyUniforms.hazeSeen.value)
      skyUniforms.hazeSeen.value[3] = 1
      skyUniforms.darkEyes.value[0] = 0.8 * this.dark * (1 - 0.75 * this.power) * keen
      skyUniforms.darkEyes.value[1] = wide
    } else skyUniforms.hazeSeen.value[3] = skyUniforms.darkEyes.value[0] = 0
    this.windows.update(sim.state, events, dt, (at, out, whole) => this.effects.shatter(at, out, whole))
    const room = this.place(sim, p, dt)
    const visible = this.prepareScene()
    // Allocate detailed skins by their projected size on a dense phone.
    // Keep the existing count limit and give priority to visible figures.
    this.horde.menagerie.hear(events, p)
    const unstage = nerves.stage(sim, p)
    const haze = (this.scene.fog as T.FogExp2).density + fogAt(cam.position.y)
    this.horde.update(
      sim,
      p,
      this.quality,
      dt,
      visible,
      this.actorDetail * (this.focus.kind ? this.focus.scale : 1),
      this.city.paving,
      { events, model: (v) => this.props.get(v.id + v.name), seat: (v, q) => (q.seat ? lap(v, q) : seats[v.name]), lamp: this.thermal ? 0 : this.headlamp.strength, tubes: this.goggled ? this.night.gain : 0, haze, reach: this.thermal?.kind === 'aircraft' ? kits.thermal.range : 0 }
    )
    this.mates.update(sim, p, cam, this.gloomy, dt, this.quality >= 2, haze, lines, (id, at, turned) => this.horde.head(id, at, turned))
    this.contacts.update(sim, p, this.props, this.city.paving, this.horde.soles, haze)
    unstage?.()
    // Straight to the screen, light added to finished colours is stronger: there a flash went on and off beneath the darkened picture.
    this.hands.dim = !this.goggled ? 1 : this.quality >= 2 && this.composer ? 0.35 : 0.04
    this.hands.update(p, dt, events)
    this.grip.scale.set(this.focus.close, this.focus.close, 1)
    const sway = this.hands.handling
    this.focus.drift.x = sway.lens.x
    this.focus.drift.y = sway.lens.y
    this.effects.shake = Math.max(this.effects.shake, sway.jolt * 0.35)
    // A narrow viewport crops the foreground at a fixed vertical FOV.
    // Pull the resting pose inward without stretching it or changing aim.
    if (cam.aspect < 1 && p.hp > 0) this.hands.position.x *= T.MathUtils.lerp(Math.max(0.6, Math.sqrt(cam.aspect)), 1, Math.max(sway.aim, sway.centred))
    this.burden.update(p, dt, sway.aim, cam.aspect)
    // Put by while both hands are on a friend, and let go of at the end.
    const put = this.tending.amount
    if (put) for (const o of [this.hands, this.burden]) o.position.y -= 0.6 * put * put
    if (this.focus.concealed || put > 0.9) this.hands.visible = this.burden.visible = false
    if (nerves.ending) nerves.drop(this.hands, dt)
    // The simulation shoots from the eye. What others are seen to fire leaves their barrels.
    const leaves = (id: string, out: T.Vector3) => {
      const q = sim.state.players[id]
      if (!q || !this.horde.leaves(id, out)) return
      const eye = sim.eyes(q)
      return out.sub(new T.Vector3(eye.x, eye.y, eye.z))
    }
    this.effects.light(this.hemi, this.sun, this.dark, this.scene.fog as T.FogExp2, haze, this.quality, lines, this.goggled ? this.night.gain : 0)
    this.effects.clock = this.beat
    this.effects.update(sim, p, cam, this.city, dt, events, room, this.hands, leaves)
    // The sounds of handling join the frame's events, after everything that
    // is shared with other players has gone out.
    for (const c of this.hands.cues) if (c.type === 'foley') events.push({ type: 'foley', id: p.id, name: c.name, x: p.x, y: p.y, z: p.z, gain: c.volume, rate: c.rate })
    this.flight.update(sim, p, cam, leaves, this.goggled ? this.night.gain : 1)
    this.poseChutes(sim, p)
    this.searchlight(sim)
    this.plumes.update(cam, sim.state.hours, this.dark, this.scene.fog as T.FogExp2, this.elapsed, dt, p.inside || below ? 0 : 1, this.quality)
    this.present(sim.state.hours)
  }
  stats() {
    return { calls: this.calls, triangles: this.triangles, frames: this.frames }
  }
}

// Turn the gun on its mount to the bearing and elevation the simulation
// holds. The model leans with the airframe, so take its nose pitch back out.
function aimGun(o: T.Object3D, v: Vehicle) {
  const gun = (o.userData.gun ??= o.getObjectByName('gun')) as T.Object3D | undefined
  if (!gun) return
  const aim = gunAim(v)
  gun.rotation.set(aim.pitch - attitude(v).nose, -(aim.yaw - v.yaw), 0, 'YXZ')
}

// Show the fitted kits, the grenades left on the rack, and a lit lens.
function fitKits(o: T.Object3D, v: Vehicle) {
  const a = v.air
  if (!a) return
  const parts = (o.userData.kits ??= {
    flame: o.getObjectByName('flame-kit'),
    lamp: o.getObjectByName('pod-lamp'),
    horn: o.getObjectByName('pod-siren'),
    lens: o.getObjectByName('lens'),
    cans: o.getObjectByName('rack')?.children.filter((c) => c.name === 'grenade') ?? [],
  }) as { flame?: T.Object3D; lamp?: T.Object3D; horn?: T.Object3D; lens?: T.Object3D; cans: T.Object3D[] }
  if (parts.flame) parts.flame.visible = !!a.kits?.flame
  if (parts.lamp) parts.lamp.visible = !!a.kits?.pod
  if (parts.horn) parts.horn.visible = !!a.kits?.pod
  if (parts.lens) parts.lens.visible = !!a.light
  const left = a.rack ?? payload.rack
  parts.cans.forEach((c, i) => (c.visible = i < left))
}
