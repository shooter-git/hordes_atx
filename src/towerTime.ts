import { clockHeight, dials } from './universityPlan'
import plan from './data/university.json'
import * as T from 'three'

const smallDials = [
  { x: 0, z: 0, angle: 0 },
  { x: 0, z: 0, angle: Math.PI },
]
// A separate culling sphere per site keeps distant hands out of the draw.
// One instanced draw at each site
// keeps every minute and hour hand on the simulation timeline.
export class TowerTime extends T.InstancedMesh {
  private last = -1
  constructor(
    x: number,
    y: number,
    z: number,
    private street = false
  ) {
    super(new T.BoxGeometry(), new T.MeshBasicMaterial({ color: 0x403126 }), street ? 4 : 8)
    if (street) {
      this.position.set(x, y, z)
      this.rotation.y = -0.306
      this.scale.setScalar(0.248)
      this.boundingSphere = new T.Sphere(new T.Vector3(), 2.52)
    } else {
      this.position.set(x, y + clockHeight, z)
      this.rotation.y = -plan.angle
      this.boundingSphere = new T.Sphere(new T.Vector3(-1.4, 0, -29.1), 10)
    }
    this.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.setTime(0)
  }
  setTime(hours: number) {
    const minute = Math.floor((((hours % 12) + 12) % 12) * 60 + 1e-7)
    if (minute === this.last) return
    this.last = minute
    const matrix = new T.Matrix4()
    const faces = this.street ? smallDials : dials
    for (let face = 0; face < faces.length; face++) {
      for (let hand = 0; hand < 2; hand++) {
        const length = hand ? 1.84 : 1.39,
          angle = (minute * Math.PI * 2) / (hand ? 60 : 720)
        const f = faces[face]
        matrix.makeRotationY(f.angle).setPosition(f.x, 0, f.z)
        matrix.multiply(
          new T.Matrix4().makeTranslation(0, 0, (hand ? 0.632 : 0.51) + (this.street ? 0.24 : 0))
        )
        matrix.multiply(new T.Matrix4().makeRotationZ(-angle))
        matrix.multiply(new T.Matrix4().makeTranslation(0, length / 2 - 0.225, 0))
        matrix.scale(new T.Vector3(hand ? 0.14 : 0.215, length, 0.087))
        this.setMatrixAt(face * 2 + hand, matrix)
      }
    }
    this.instanceMatrix.needsUpdate = true
  }
}
