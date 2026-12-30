import * as T from 'three'

type Lamp = T.PointLight | T.SpotLight
/**
 * Three makes every shader again whenever the number of lights in view
 * changes. The dome's lamp lives in the city, the muzzle's in the hands and
 * the blasts' among the effects, so stepping indoors, taking the wheel or
 * standing still cost a freeze each. These stand in for them: always in the
 * scene, following the lamps they copy, and dark while those are hidden.
 */
export class SteadyLights extends T.Group {
  private pairs: { real: Lamp; stand: Lamp }[]
  constructor(...lights: Lamp[]) {
    super()
    this.pairs = lights.map((real) => {
      // On no layer, a light is never counted.
      real.layers.disableAll()
      const stand = real instanceof T.SpotLight ? new T.SpotLight() : new T.PointLight()
      this.add(stand)
      if (stand instanceof T.SpotLight) this.add(stand.target)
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
      if (real instanceof T.SpotLight && stand instanceof T.SpotLight) {
        stand.angle = real.angle
        stand.penumbra = real.penumbra
        real.target.getWorldPosition(stand.target.position)
      }
    }
  }
  /** One of them as it is on the whole and not this moment, whoever is hidden meanwhile. */
  steady(lamp: Lamp, { at, hue, power }: { at: T.Vector3; hue: number; power: number }) {
    const pair = this.pairs.find((p) => p.real === lamp)
    if (!pair) return
    pair.stand.position.copy(at)
    pair.stand.color.setHex(hue)
    pair.stand.intensity = power
  }
  /** Puts out the brief ones, for a picture that will be kept. */
  only(...kept: Lamp[]) {
    for (const { real, stand } of this.pairs) if (!kept.includes(real)) stand.intensity = 0
  }
}
