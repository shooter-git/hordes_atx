import * as T from 'three'

/**
 * Three makes every shader again whenever the number of lights in view
 * changes. The dome's lamp lives in the city, the muzzle's in the hands and
 * the blasts' among the effects, so stepping indoors, taking the wheel or
 * standing still cost a freeze each. These stand in for them: always in the
 * scene, following the lamps they copy, and dark while those are hidden.
 */
export class SteadyLights extends T.Group {
  private pairs: { real: T.PointLight; stand: T.PointLight }[]
  constructor(...lights: T.PointLight[]) {
    super()
    this.pairs = lights.map((real) => {
      // On no layer, a light is never counted.
      real.layers.disableAll()
      const stand = new T.PointLight()
      this.add(stand)
      return { real, stand }
    })
  }
  update() {
    for (const { real, stand } of this.pairs) {
      let shown = true
      for (let o: T.Object3D | null = real; o; o = o.parent) shown &&= o.visible
      real.getWorldPosition(stand.position)
      stand.color.copy(real.color)
      stand.distance = real.distance
      stand.decay = real.decay
      stand.intensity = shown ? real.intensity : 0
    }
  }
  /** Puts out the brief ones, for a picture that will be kept. */
  only(...kept: T.PointLight[]) {
    for (const { real, stand } of this.pairs) if (!kept.includes(real)) stand.intensity = 0
  }
}
