import * as T from 'three'
import { darkUniforms } from './darkness'
import { worn } from './headlamp'
import { lampOn } from './lamp'
import type { Player, Simulation } from './sim'

// The lamps your friends wear (src/survivors.ts has the lamp itself). In the
// dark each is a point of light at the brow, blinding from in front, and the
// small red one such lamps have at the back of the head from behind; all are
// one draw. At High
// the nearest friend's beam also lights the street and whoever is in it, worked
// out in src/darkness.ts: no light is added to the scene, or every shader
// would have to be made again.

const most = 8
const vertex = `
attribute vec4 lamp;attribute float glare;
uniform float line,haze;
varying vec2 vAt;varying float vLight,vGlare,vHalo,vCore;
void main(){
  vec4 c=viewMatrix*vec4(lamp.xyz,1.);
  float far=max(.3,length(c.xyz));
  vGlare=glare;
  // The lamp and the glow round it, which is in your own eye: it grows with
  // the way there, but not before eight metres, for as long as there is a face
  // to be seen. Never less than a few lines of the picture.
  float bright=max(0.,glare),away=smoothstep(8.,16.,far),
    size=max(glare<0.?.022:.016+(.022+.022*(min(far,24.)-8.)*away)*bright,line*far*(1.5+1.2*bright));
  vHalo=bright*(.05+.29*smoothstep(8.,22.,far));
  vCore=mix(4.,mix(9.,34.,away),bright);
  vLight=lamp.w*exp(-haze*haze*far*far);
  c.xyz*=1.-min(.07,.4*far)/far;
  c.xy+=position.xy*size;
  vAt=position.xy;
  gl_Position=projectionMatrix*c;
}`
const fragment = `
varying vec2 vAt;varying float vLight,vGlare,vHalo,vCore;
void main(){
  float r=dot(vAt,vAt);
  if(r>1.)discard;
  float edge=(1.-r)*(1.-r),bright=max(0.,vGlare),bulb=exp(-r*vCore);
  vec3 hue=vGlare<0.?vec3(1.,.035,.01):vec3(1.,.84,.63);
  gl_FragColor=vec4(hue*vLight*(bulb*(.6+3.*bright)+edge*edge*vHalo),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

type Worn = { front: T.Vector3; rear: T.Vector3 }
/**
 * Sets where a friend's head joins the neck, as drawn, and how it is turned.
 * Gives the lamp on the brow and the red one at the back, from that joint;
 * nothing if they are not drawn yet.
 */
export type Head = (id: string, at: T.Vector3, turned: T.Quaternion) => Worn | undefined
const brow = new T.Vector3(0, 0.1, -0.13)

const at = new T.Vector3(),
  way = new T.Vector3(),
  turned = new T.Quaternion(),
  look = new T.Euler(),
  to = new T.Vector3(),
  ahead = new T.Vector3()
/** How far a beam gets before a wall, by a few looks along it. */
export function reaches(sim: Pick<Simulation, 'visible'>, from: T.Vector3, way: T.Vector3, most: number) {
  let near = 0
  for (const far of [3, 7, 14, 26, most]) {
    const [a, b] = [near, far].map((d) => ({ x: from.x + way.x * d, y: from.y + way.y * d, z: from.z + way.z * d }))
    if (!sim.visible(a, b)) return far
    near = far
  }
  return most
}

export class FriendLamps extends T.Mesh<T.InstancedBufferGeometry, T.ShaderMaterial> {
  private lamp = new T.InstancedBufferAttribute(new Float32Array(most * 4), 4)
  private glare = new T.InstancedBufferAttribute(new Float32Array(most), 1)
  // Whose beam lights the street, how much of it is on, and how far it gets.
  private who = ''
  private on = 0
  private reach = worn.reach
  private look = 0
  private aim = new T.Vector3()
  /** How much of a friend's lamp shines straight into goggles, 0 to 1. */
  blinding = 0
  constructor() {
    const g = new T.InstancedBufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
    g.setIndex([0, 1, 2, 0, 2, 3])
    super(g, new T.ShaderMaterial({
      vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      uniforms: { line: { value: 0.002 }, haze: { value: 0 } },
    }))
    for (const a of [this.lamp, this.glare]) a.setUsage(T.DynamicDrawUsage)
    g.setAttribute('lamp', this.lamp)
    g.setAttribute('glare', this.glare)
    g.instanceCount = 0
    this.frustumCulled = false
    this.visible = false
    this.renderOrder = 5
    this.name = 'friend lamps'
  }
  /** dark: how much a lamp is needed, 0 to 1. beams: whether the nearest lights the street. */
  update(sim: Simulation, p: Player, camera: T.PerspectiveCamera, dark: number, dt: number, beams: boolean, haze: number, lines: number, head: Head) {
    let n = 0,
      nearest: Player | undefined,
      least = 90
    const eye = camera.position,
      tubes = p.goggles === 'down'
    this.blinding = 0
    camera.getWorldDirection(ahead)
    if (dark > 0.02)
      for (const q of Object.values(sim.state.players)) {
        // Down, it goes out. At a wheel or under a canopy it is put by. The
        // small lamp on goggles shows only to somebody who looks through a pair.
        const lit = lampOn(q)
        if (n === most || q.id === p.id || q.inside !== p.inside || !this.wears(q) || !(lit || (tubes && q.goggles === 'down'))) continue
        const lamp = this.place(q, head)
        const d = at.distanceTo(eye),
          facing = to.subVectors(eye, at).dot(way) / Math.max(0.1, d),
          back = facing < -0.2
        if (lit && d < least) {
          least = d
          nearest = q
        }
        if (tubes && lit) {
          const smooth = T.MathUtils.smoothstep,
            full = dark * smooth(facing, 0.6, 0.97) * smooth(-to.dot(ahead) / Math.max(0.1, d), 0.7, 0.92) * (1 - smooth(d, 4, 22))
          if (full > this.blinding && sim.visible(eye, at)) this.blinding = full
        }
        // On the plain body that stands in until theirs is here, it would hang beside the head.
        if (!lamp || (back && !lit)) continue
        if (back) at.add(to.subVectors(lamp.rear, lamp.front).applyQuaternion(turned))
        // From the side the lens itself is hidden, and only its edge glows.
        this.lamp.setXYZW(n, at.x, at.y, at.z, dark * (back ? 1 : 0.15 + 0.85 * T.MathUtils.smoothstep(facing, 0, 0.5)))
        this.glare.setX(n++, back ? -1 : Math.max(0, facing) ** 5)
      }
    this.visible = n > 0
    this.geometry.instanceCount = n
    if (n) {
      this.lamp.needsUpdate = this.glare.needsUpdate = true
      this.material.uniforms.line.value = (2 * Math.tan((camera.fov * Math.PI) / 360)) / lines
      this.material.uniforms.haze.value = haze
    }
    const { mateAt, mateWay } = darkUniforms
    if (!beams) {
      this.on = mateAt.value[3] = 0
      return
    }
    // One goes down before another comes up: there is only the one.
    const lit = sim.state.players[this.who],
      stays = !!nearest && nearest.id === this.who
    this.on = Math.max(0, Math.min(1, this.on + (stays ? dt : -dt) * 4))
    if (!this.on && nearest && !stays) {
      this.who = nearest.id
      this.look = 0
      this.place(nearest, head)
      this.aim.copy(way)
    }
    mateAt.value[3] = 0
    if (!lit || !lampOn(lit) || !this.on || lit.inside !== p.inside) return
    this.place(lit, head)
    // It trails the head, as yours does.
    if (this.aim.distanceTo(way) > 1) this.aim.copy(way)
    else this.aim.lerp(way, 1 - Math.exp(-dt / 0.09)).normalize()
    if ((this.look -= dt) <= 0) {
      this.look = 0.12
      this.reach = lit.inside ? worn.reach : reaches(sim, at, this.aim, worn.reach)
    }
    at.toArray(mateAt.value)
    // Through goggles it dazzles, and leaves something to be seen.
    mateAt.value[3] = worn.power * dark * this.on * (tubes ? 0.2 : 1)
    this.aim.toArray(mateWay.value)
    mateWay.value[3] += (Math.min(worn.reach, this.reach * 1.25) - mateWay.value[3]) * Math.min(1, dt * 12)
  }
  private wears(q: Player) {
    return q.hp > 0 && !q.vehicle && !q.seat && (!q.rig || q.rig.phase === 'spent')
  }
  /** Puts `at` on a friend's lamp and `way` the way they face. Gives the lamp, once they are drawn with it. */
  private place(q: Player, head: Head) {
    const lamp = head(q.id, at, turned)
    if (!lamp) {
      at.set(q.x, q.y + 1.6, q.z)
      turned.setFromEuler(look.set(q.pitch, -q.yaw, 0, 'YXZ'))
    }
    way.set(0, 0, -1).applyQuaternion(turned)
    at.add(to.copy(lamp?.front ?? brow).applyQuaternion(turned))
    return lamp
  }
}
