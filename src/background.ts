import { handheld } from './device'
import { gridPower, redLight } from './gridPower'
import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

/** Keep depth together with color while the eye is stationary. Actors,
 * effects and loot still draw against the real street depth every frame. */
export class Background {
  private image = new T.WebGLRenderTarget(1, 1, {
    depthTexture: new T.DepthTexture(1, 1),
    type: T.UnsignedByteType,
    colorSpace: T.SRGBColorSpace,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  })
  private last = ''
  // Frames since the eye last stood still.
  private moving = 0
  private drawn = ''
  private size = new T.Vector2()
  private quad = new FullScreenQuad(
    new T.ShaderMaterial({
      uniforms: { street: { value: this.image.texture }, z: { value: this.image.depthTexture } },
      depthFunc: T.AlwaysDepth,
      vertexShader: `varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `
   uniform sampler2D street;
   uniform sampler2D z;
   varying vec2 v;
   void main(){
    gl_FragDepth=texture2D(z,v).x;
    gl_FragColor=texture2D(street,v);
   }`,
    })
  )
  constructor() {
    // Kept as the screen shows it: three.js grades what it draws into a target
    // marked like this. Haze is mixed in after the grading, so a street kept
    // ungraded would turn brighter in fog each time you stood still, and every
    // material would need a second shader for it.
    Object.assign(this.image, { isXRRenderTarget: true })
  }
  invalidate() {
    this.last = this.drawn = ''
  }
  /** Gives a phone back what the street is kept in, for as long as it is not used. */
  rest() {
    this.invalidate()
    this.image.setSize(1, 1)
  }
  // The stationary street cache and the high-quality shadow path are
  // mutually exclusive. Release the old targets before allocating the next set.
  selectTargets(shadows: boolean, shadow: T.DirectionalLightShadow) {
    if (shadows) {
      this.invalidate()
      this.image.setSize(1, 1)
    } else if (shadow.autoUpdate && (shadow.map || shadow.mapPass)) {
      shadow.dispose()
      // Three allocates a new target when it sees a null map on reactivation.
      shadow.map = shadow.mapPass = null
    }
  }
  composite(
    r: T.WebGLRenderer,
    scene: T.Scene,
    camera: T.PerspectiveCamera,
    city: T.Group,
    sky: T.Object3D,
    hour: number,
    revision: number,
    quality = 0,
    lights?: { group: T.Object3D; keep(): void; restore(): void },
    air = ''
  ) {
    const size = r.getDrawingBufferSize(this.size)
    const key = [
      ...camera.position.toArray(),
      ...camera.quaternion.toArray(),
      camera.fov.toFixed(2),
      camera.near,
      camera.aspect,
      camera.zoom,
      quality,
      size.x,
      size.y,
      Math.floor(hour * 60 + 1e-7),
      revision,
      redLight.value,
      gridPower.value,
      Math.round(r.toneMappingExposure * 100),
      air,
    ].join(',')
    if (this.last !== key) {
      this.last = key
      this.drawn = ''
      // 7 MB of a phone's graphics memory, no use to anyone on the move.
      if (handheld && ++this.moving === 60) this.image.setSize(1, 1)
      r.render(scene, camera)
      return
    }
    this.moving = 0
    if (key !== this.drawn) {
      this.image.setSize(size.x, size.y)
      this.drawn = key
      const hide = [...scene.children, ...camera.children].filter(
        (o) => o.visible && o !== camera && o !== sky && o !== city && o !== lights?.group && !(o instanceof T.Light)
      )
      hide.forEach((o) => (o.visible = false))
      lights?.keep()
      r.setRenderTarget(this.image)
      r.render(scene, camera)
      r.setRenderTarget(null)
      // In sight again first: a lamp in a hidden group counts as out.
      hide.forEach((o) => (o.visible = true))
      lights?.restore()
    }
    const clear = r.autoClear
    r.autoClear = false
    city.visible = sky.visible = false
    r.clear()
    this.quad.render(r)
    r.render(scene, camera)
    city.visible = sky.visible = true
    r.autoClear = clear
  }
}
