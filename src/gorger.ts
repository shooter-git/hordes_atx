import * as T from 'three'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'

// The Gorger, modelled, rigged and animated in Blender (docs/gorger.md): a
// hunched giant on gaunt, knuckle-dragging arms with long claws, a fused hump
// of flesh crested with bone, ribs breaking through its flanks and a
// torn-open gut. Its eyeless skull splits into two mandibles that splay open
// over rows of needle teeth.
//
// One copy of the model per Gorger, each with its own mixer. The clips are
// idle, walk, attack, eat and die; the simulation's state picks one, and an
// attack runs in step with the simulation's own swing.

type Clip = 'idle' | 'walk' | 'attack' | 'eat' | 'die'
type Source = { scene: T.Group; clips: Map<Clip, T.AnimationClip>; height: number }
const base = () => new URL('models/gorger/', new URL(import.meta.env.BASE_URL, document.baseURI))
let source: Source | undefined
let loading: Promise<void> | undefined

/** Start loading the model; Gorgers appear once it has arrived. */
export function loadGorger() {
  // Only in a page: the simulation's tests run without one.
  if (typeof document === 'undefined') return Promise.resolve()
  loading ??= (async () => {
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js')
    const gltf = await new GLTFLoader().loadAsync(new URL('gorger.gltf', base()).href)
    const clips = new Map<Clip, T.AnimationClip>()
    for (const c of gltf.animations) clips.set(c.name as Clip, c)
    gltf.scene.traverse((o) => {
      const m = o as T.SkinnedMesh
      if (!m.isSkinnedMesh) return
      // Animated limbs reach well outside the bind pose's bounds.
      m.frustumCulled = false
      // The street's daylight is brighter than the studio it was baked
      // under: darken the hide and deepen its folds and sinew.
      const skin = m.material as T.MeshStandardMaterial
      skin.color.setRGB(0.5, 0.47, 0.46)
      skin.normalScale.set(2, 2)
    })
    const box = new T.Box3().setFromObject(gltf.scene)
    source = { scene: gltf.scene, clips, height: box.max.y - box.min.y }
  })().catch((e) => {
    console.warn('Gorger model failed to load', e)
    loading = undefined
  })
  return loading
}
export const gorgerReady = () => !!source

// Walking pace the walk clip was authored for, metres a second at the
// model's own size: a 1.3 m stride every 32 frames at 30 fps.
const authored = 1.3 / (32 / 30)

export type GorgerState = {
  speed: number
  // 0 to 1 through a swing; 0 when not attacking.
  swing: number
  eating: boolean
  dead: boolean
}

export class GorgerBody {
  readonly object = new T.Group()
  readonly height: number
  private mixer: T.AnimationMixer
  private actions = new Map<Clip, T.AnimationAction>()
  private playing?: Clip
  constructor() {
    const s = source!
    const model = clone(s.scene) as T.Group
    // Modelled facing -Y in Blender, which glTF turns to +Z; the game's
    // bodies face -Z.
    model.rotation.y = Math.PI
    this.object.add(model)
    this.height = s.height
    this.mixer = new T.AnimationMixer(model)
    for (const [name, clip] of s.clips) {
      const a = this.mixer.clipAction(clip)
      if (name === 'attack' || name === 'die') {
        a.setLoop(T.LoopOnce, 1)
        a.clampWhenFinished = true
      }
      this.actions.set(name, a)
    }
    // A soft shadow to sit it on the street.
    const shade = new T.Mesh(new T.CircleGeometry(0.9, 24), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }))
    shade.rotation.x = -Math.PI / 2
    shade.position.y = 0.03
    this.object.add(shade)
  }
  /** size: the model's scale, for matching the walk to the ground covered. */
  update(state: GorgerState, size: number, dt: number) {
    // Each tear at a meal counts as a swing in the simulation: feeding wins.
    const want: Clip = state.dead ? 'die' : state.eating ? 'eat' : state.swing > 0 ? 'attack' : state.speed > 0.15 ? 'walk' : 'idle'
    const action = this.actions.get(want)
    if (!action) return
    if (want !== this.playing) {
      const prev = this.playing && this.actions.get(this.playing)
      action.reset().play()
      if (prev) action.crossFadeFrom(prev, want === 'attack' ? 0.12 : 0.3, false)
      this.playing = want
    }
    action.timeScale = want === 'walk' ? state.speed / (authored * size) : 1
    if (want === 'attack') {
      // Keep the blow landing when the simulation's does.
      action.time = Math.min(state.swing, 0.999) * action.getClip().duration
    }
    this.mixer.update(dt)
  }
  dispose() {
    this.mixer.stopAllAction()
    this.mixer.uncacheRoot(this.mixer.getRoot())
  }
}
