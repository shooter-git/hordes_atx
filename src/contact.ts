import * as T from 'three'
import { lobbyY, type Simulation, type Player } from './sim'
import { dist } from './city'
import type { Paving } from './paving'

export type Sole = { x: number; y: number; z: number; yaw: number; scale: number; opacity: number }

// Analytic contact darkening beneath actors. One transparent draw, with the
// local surface gradient included in the instance basis on sloping streets.
export class Contacts extends T.InstancedMesh {
  private density = new T.InstancedBufferAttribute(new Float32Array(768), 1)
  private basis = new T.Matrix4()
  private flat = new T.Matrix4().makeRotationX(-Math.PI / 2)
  private scaleVector = new T.Vector3()
  constructor() {
    const material = new T.ShaderMaterial({
      uniforms: { fog: { value: 0 } },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      polygonOffset: true,
      polygonOffsetUnits: -3,
      polygonOffsetFactor: -0.75,
      vertexShader: `
        attribute float density;
        uniform float fog;
        varying vec2 v;
        varying float alpha;
        void main(){
          v=uv*2.-1.;
          vec4 seen=modelViewMatrix*instanceMatrix*vec4(position,1.);
          alpha=density*exp(-fog*fog*dot(seen.xyz,seen.xyz));
          gl_Position=projectionMatrix*seen;
        }`,
      fragmentShader: `
        varying vec2 v;
        varying float alpha;
        void main(){
          float a=1.-smoothstep(.026,1.,dot(v,v));
          gl_FragColor=vec4(.0025,.0025,.003,alpha*.79*a*(.42+.58*a));
          #include <colorspace_fragment>
        }`,
    })
    material.forceSinglePass = true
    super(new T.PlaneGeometry(2, 2), material, 768)
    this.geometry.setAttribute('density', this.density.setUsage(T.DynamicDrawUsage))
    this.frustumCulled = false
    this.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.count = 0
  }
  /** fog: per metre, at the eye. */
  update(sim: Simulation, p: Player, props: Map<string, T.Group>, paving?: Paving, soles: Sole[] = [], fog = 0) {
    ;(this.material as T.ShaderMaterial).uniforms.fog.value = fog
    this.density.array.fill(1)
    let n = 0
    const add = (x: number, y: number, z: number, angle: number, w: number, h: number, sole?: Sole) => {
      if (n >= this.instanceMatrix.count) return
      const level = sim.ground(x, z, y)
      if (Math.abs(level - y) > 0.4) return
      const sx = (sim.ground(x + 0.6, z, y) - sim.ground(x - 0.6, z, y)) / 1.2
      const sz = (sim.ground(x, z + 0.6, y) - sim.ground(x, z - 0.6, y)) / 1.2
      if (Math.max(Math.abs(sx), Math.abs(sz)) > 0.5) return
      const s = Math.sin(angle),
        c = Math.cos(angle)
      const surface = sole?.y ?? paving?.height(x, z, level) ?? level
      if (sole) this.density.setX(n, sole.opacity)
      this.basis.set(
        c * w,
        -s * h,
        0,
        x,
        (c * sx + s * sz) * w,
        (c * sz - s * sx) * h,
        1,
        surface + (sole ? 0.012 : surface > level ? 0.029 : 0.115),
        s * w,
        c * h,
        0,
        z,
        0,
        0,
        0,
        1
      )
      this.setMatrixAt(n++, this.basis)
    }
    const room = p.inside ? sim.access.find((r) => r.id === p.inside) : undefined
    if (room) {
      for (const m of sim.active ?? sim.state.zombies) {
        if (m.inside !== room.id || n >= this.instanceMatrix.count) continue
        const floor = lobbyY(room, m.z),
          trough = lobbyY(room, m.z + 0.32),
          crest = lobbyY(room, m.z - 0.32)
        const slope = room.name === 'garage' ? (trough - crest) / 0.64 : 0
        const h =
          room.name !== 'garage' && trough !== crest ? 0.23 : m.dead || m.kind === 'crawler' ? 1.17 : 0.49
        const w = m.kind === 'heavy' ? 0.81 : 0.6
        this.basis.set(w, 0, 0, m.x, 0, slope * h, 1, floor + 0.036, 0, h, 0, m.z, 0, 0, 0, 1)
        this.setMatrixAt(n++, this.basis)
      }
    }
    if (!p.inside) {
      for (const m of sim.active ?? sim.state.zombies) {
        if (m.inside || dist(m, p) > 75) continue
        add(
          m.x,
          m.y,
          m.z,
          m.yaw,
          m.kind === 'heavy' ? 0.96 : 0.69,
          m.dead || m.kind === 'crawler' ? 1.4 : 0.55
        )
      }
      for (const foot of soles) {
        const { x, y, z, yaw, scale } = foot
        add(x, y, z, yaw, 0.153 * scale, 0.292 * scale, foot)
      }
      for (const a of sim.state.vehicles) {
        if (dist(a, p) > 95 || a.name === 'Kayak' || a.name === 'Pontoon boat') continue
        const narrow = a.name === 'E-scooter' || a.name === 'Bike'
        const heavy = a.name === 'City bus' || a.name === 'Fire truck'
        add(a.x, a.y, a.z, a.yaw, narrow ? 0.5 : heavy ? 2 : 1.65, narrow ? 1.35 : heavy ? 7 : 3.6)
      }
    }
    for (const a of [
      ...sim.state.pickups.map((a) => a.id + a.name),
      ...(sim.state.caches ?? []).map((a) => a.id + (a.ready <= sim.state.hours ? 'full' : 'empty')),
      'crew case',
    ]) {
      const obj = props.get(a)
      if (!obj?.visible || n >= this.instanceMatrix.count) continue
      const [w, d] = obj.userData.footprint
      this.basis.makeRotationFromQuaternion(obj.quaternion)
      this.basis.multiply(this.flat)
      this.basis.scale(this.scaleVector.set(w * 0.76 + 0.046, d * 0.76 + 0.046, 1))
      this.basis.setPosition(obj.position)
      this.setMatrixAt(n++, this.basis)
    }
    this.count = n
    this.visible = n > 0
    if (n) {
      for (const attr of [this.instanceMatrix, this.density]) {
        attr.clearUpdateRanges()
        attr.addUpdateRange(0, n * attr.itemSize)
        attr.needsUpdate = true
      }
    }
  }
}
