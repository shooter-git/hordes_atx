import { RedFormat, Vector3, type DirectionalLight, type Group, type WebGLRenderTarget } from 'three'
import { handheld } from './device'

// A shadow is read from the depth alone, but three.js draws a colour picture
// beside it, four bytes to a texel. On a phone it gets one: 3 MB less.
function depthAlone(shadow: DirectionalLight['shadow']) {
  let map = shadow.map
  Object.defineProperty(shadow, 'map', {
    configurable: true,
    enumerable: true,
    get: () => map,
    set(made: WebGLRenderTarget | null) {
      if (made) made.texture.format = RedFormat
      map = made
    },
  })
}

// Share the sun map across frames on phones. Only static scenery enters the
// cached depth pass, so a moving actor can never leave a frozen shadow.
export class StreetShadow {
  private origin = new Vector3()
  private direction = new Vector3()
  private ray = new Vector3()
  private revision = -1

  configure(light: DirectionalLight, cached: boolean) {
    const { shadow } = light
    if (handheld) depthAlone(shadow)
    shadow.autoUpdate = !cached
    shadow.camera.layers.set(cached ? 1 : 0)
    this.revision = -1
    const size = cached ? 1024 : 2048
    // The phone map projects a larger patch of ground per texel. Keep
    // the comparison taps off the receiving plane, especially at low sun.
    shadow.bias = cached ? -0.00058 : -0.0003
    shadow.radius = cached ? 0.66 : 1
    shadow.mapSize.set(size, size)
    shadow.needsUpdate = true
  }

  prepare(light: DirectionalLight, city: Group, revision: number) {
    const { shadow, target } = light
    if (!shadow.autoUpdate) {
      this.ray.subVectors(light.position, target.position).normalize()
      if (this.revision !== revision) {
        city.traverse((o) => {
          if (o.castShadow) o.layers.enable(1)
        })
        this.revision = revision
        shadow.needsUpdate = true
      }
      if (
        !shadow.needsUpdate &&
        this.origin.distanceToSquared(target.position) < 64 &&
        this.direction.distanceToSquared(this.ray) < 0.000016
      )
        return
      this.origin.copy(target.position)
      this.direction.copy(this.ray)
      shadow.needsUpdate = true
    }
    light.updateMatrixWorld()
    target.updateMatrixWorld()
    shadow.updateMatrices(light)
    return shadow.getFrustum()
  }
}
