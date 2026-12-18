import * as T from 'three'
import { arms, gunAim, mountedGun, weapons, type Player, type Simulation, type Sfx } from './sim'
import { dist } from './city'
import type { Downtown } from './downtown'
function glow() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const g = canvas.getContext('2d')!,
    r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  r.addColorStop(0, '#fff')
  r.addColorStop(0.32, '#ffffffcd')
  r.addColorStop(1, '#ffffff00')
  g.fillStyle = r
  g.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(canvas)
}
const halo = glow(),
  mark = new T.PlaneGeometry(1,1),
  ring = new T.RingGeometry(0.94, 1, 48),
  shard = new T.BoxGeometry(0.09, 0.08, 0.19),
  streak = new T.BoxGeometry(0.035, 0.035, 5)
const colors = [0xff5d0f, 0xff8c35, 0xfbb341, 0xffe7a6]
const flares = [0xff2f3c, 0xff7a6e, 0xffd9cf]
type Part = {
  o: T.Sprite | T.Mesh
  vel: T.Vector3
  age: number
  life: number
  r: number
  kind: string
  y: number
}
export class Effects extends T.Group {
  parts: Part[] = []
  private activeRoom=''
  burst = new T.PointLight(0xff811e, 0, 25)
  shake = 0
  private rounds = 0
  ray = new T.Raycaster()
  constructor() {
    super()
    this.add(this.burst)
    this.ray.firstHitOnly = true
  }
  spawn(kind: string, v: T.Vector3, color: number, r: number, speed: number, life: number) {
    const hot = kind === 'fire' || kind === 'flash',
      mesh = kind === 'wave' || kind === 'shard' || kind === 'soot' || kind === 'tracer'
    const o = mesh
      ? new T.Mesh(
          kind === 'wave' ? ring : kind === 'soot' ? mark : kind === 'tracer' ? streak : shard,
          new T.MeshBasicMaterial({ color, map:kind==='soot'?halo:null, transparent: true, side: T.DoubleSide, depthWrite: false, blending: kind === 'tracer' ? T.AdditiveBlending : T.NormalBlending })
        )
      : new T.Sprite(
          new T.SpriteMaterial({
            map: halo,
            color,
            transparent: true,
            blending: hot ? T.AdditiveBlending : T.NormalBlending,
            depthWrite: false,
          })
        )
    o.position.copy(v)
    const vel = new T.Vector3(Math.random() - 0.5, Math.random(), Math.random() - 0.5).multiplyScalar(
      speed
    )
    this.add(o)
    this.parts.push({ o, kind, vel, r, life, age: 0, y: v.y - 0.6 })
    return o
  }
  update(sim: Simulation, p: Player, camera: T.Camera, city: Downtown, dt: number, events: Sfx[], room?: T.Mesh) {
    if(this.activeRoom!==p.inside){
      for(const part of this.parts)part.age=part.life
      this.activeRoom=p.inside
      this.burst.intensity=0
    }
    this.shake *= Math.exp(-dt * 9)
    this.burst.intensity *= Math.exp(-dt * 13)
    for (const e of events) {
      const v = new T.Vector3(e.x, e.y + 0.8, e.z)
      if (e.type === 'blast') {
        // Scale the fireball to the weapon's reach. A flare bursts magnesium red.
        const k = (weapons[e.name]?.radius ?? 9) / 9,
          flare = e.name === 'Flare gun'
        this.shake = Math.max(this.shake, k / Math.max(1, dist(e, p)))
        this.burst.position.copy(v)
        this.burst.intensity = 1800 * k * k
        for (let i = 0; i < Math.round(28 * k); i++) {
          this.spawn('fire', v, flare ? flares[i % 3] : colors[i % 4], (3 + Math.random() * 4) * k, 7 * k, 0.45 + Math.random() * 0.6)
          if (i % 2) this.spawn('smoke', v, flare ? 0xb9a6a2 : 0x383532, 5 * k, 4 * k, 4)
          if (!flare) this.spawn('shard', v, 0x473a2b, 1, 13 * k, 1.6)
        }
        const wave = this.spawn('wave', v, flare ? 0xffb3a6 : 0xffeebe, 11 * k, 0, 0.45)
        wave.lookAt(camera.position)
        this.spawn('soot', v.setY(e.y + 0.06), 0x161311, 5 * k, 0, 20).rotation.x=-Math.PI/2
      } else if (e.type === 'hit') {
        v.y = e.y + (e.name === 'head' ? 1.57 : e.name === 'leg' ? 0.38 : 1)
        for (let i = 0; i < 7; i++) this.spawn('blood', v, 0x760f08, 0.3, 2, 0.41)
      } else if (e.type === 'shot' && e.id === p.id) {
        const name = e.name,
          w = arms(name)
        if (!w) continue
        if (w.kind === 'blast' && w.reload) {
          const pos = camera.localToWorld(new T.Vector3(p.aim ? 0 : 0.15, -0.1, -0.7))
          this.burst.position.copy(pos)
          this.burst.intensity = 6
          this.spawn('flash', pos, 0xff5a4e, 0.4, 0, 0.12)
          for (let i = 0; i < 3; i++) this.spawn('smoke', pos, 0xd9c7c4, 0.5, 1.2, 0.9)
        }
        const ride = name === mountedGun ? sim.state.vehicles.find((v) => v.id === p.vehicle) : undefined
        if (ride) {
          // The fixed nose gun fires along the airframe from the muzzle.
          const aim = gunAim(ride)
          const direction = new T.Vector3(Math.sin(aim.yaw) * Math.cos(aim.pitch), Math.sin(aim.pitch), -Math.cos(aim.yaw) * Math.cos(aim.pitch))
          const muzzle = new T.Vector3(e.x, e.y, e.z)
          this.burst.position.copy(muzzle)
          this.burst.intensity = 9
          this.spawn('flash', muzzle, 0xffb054, 0.62, 0, 0.05)
          // Links and brass drop from the receiver, behind the barrel.
          this.spawn('shard', muzzle.clone().addScaledVector(direction, -0.8).setY(muzzle.y - 0.08), 0xd9a24a, 0.09, 1.6, 0.9)
          // Belts are linked four ball to one tracer.
          if (this.rounds++ % 4 === 0) {
            const tracer = this.spawn('tracer', muzzle.clone().addScaledVector(direction, 2.5), 0xff6a2a, 1, 0, 0.75)
            tracer.lookAt(muzzle.clone().addScaledVector(direction, 10))
            this.parts[this.parts.length - 1].vel.copy(direction).multiplyScalar(620)
          }
        } else if (['shot', 'scope', 'spread'].includes(w.kind)) {
          const pos = camera.localToWorld(new T.Vector3(p.aim ? 0 : 0.17, -0.1, -0.88))
          this.burst.position.copy(pos)
          this.burst.intensity = 4
          this.spawn('flash', pos, 0xffad47, 0.48, 0, 0.065)
          const brass = camera.localToWorld(new T.Vector3(0.16, -0.105, -0.38))
          this.spawn('shard', brass, 0xf7b363, 0.1, 1.4, 0.63)
        }
      } else if (e.type === 'impact') {
        // The simulation reports where a round actually came down after its
        // drop. Find the struck face from the camera for the mark's normal.
        const point = new T.Vector3(e.x, e.y, e.z)
        if (e.name === 'water') {
          for (let i = 0; i < 7; i++) this.spawn('dust', point, 0xdfeef2, 0.3, 1.8, 0.5)
          continue
        }
        const direction = point.clone().sub(camera.position)
        const far = direction.length()
        this.ray.set(camera.position, direction.normalize())
        this.ray.far = far + 1
        const found = room ? this.ray.intersectObject(room, false)[0] : this.ray.intersectObjects(city.collision, false)[0]
        const hit = found && found.point.distanceTo(point) < 1 ? found : undefined
        const glass = !room && hit?.uv && (hit.uv.y > 512 || Math.abs((hit.uv.x % 1) - 0.5) < 0.3)
        const metal = e.name === 'vehicle'
        for (let i = 0; i < 6; i++)
          this.spawn(metal ? 'fire' : 'dust', point, metal ? 0xffd27a : glass ? 0xb8d8e2 : 0xb7a998, metal ? 0.12 : 0.34, 1.3, metal ? 0.18 : 0.47)
        // Bodies and fixtures move or break; only walls and ground keep a mark.
        if (!arms(e.name)) continue
        const normal = hit?.face?.normal.clone().transformDirection(hit.object.matrixWorld) ?? new T.Vector3(0, 1, 0)
        if (normal.dot(direction) > 0) normal.negate()
        const stain = this.spawn('soot', (hit?.point ?? point).addScaledVector(normal, 0.013), 0x141313, 0.25, 0, 10)
        stain.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), normal)
      } else if (e.type === 'break') {
        // Splinters, panels and glass in the fixture's own finish.
        const tone = { bench: 0xa56c42, bin: 0x3e5653, rack: 0x9eadaf, stop: 0x1f526b, shelter: 0x929fa7 }[e.name] ?? 0x8a8a84
        for (let i = 0; i < 16; i++) this.spawn('shard', v, tone, 1.3, 5.5, 1.5)
        if (e.name === 'shelter') for (let i = 0; i < 22; i++) this.spawn('shard', v, 0xc8e4ec, 0.8, 6, 1.2)
        for (let i = 0; i < 8; i++) this.spawn('dust', v, 0xb7a998, 0.6, 1.8, 0.7)
      }
    }
    this.parts = this.parts.filter((a) => {
      a.age += dt
      if (a.age >= a.life) {
        this.remove(a.o)
        if (!Array.isArray(a.o.material)) a.o.material.dispose()
        return false
      }
      const f = a.age / a.life,
        o = a.o
      o.position.addScaledVector(a.vel, dt)
      if (a.kind === 'shard' || a.kind === 'blood') {
        o.rotation.x += dt * 11
        o.rotation.z += dt * 7
        a.vel.y -= dt * 15
        if (o.position.y < a.y) {
          o.position.y = a.y
          a.vel.y *= -0.4
        }
      }
      if (a.kind === 'smoke') a.vel.x += dt * 0.5
      const k = a.kind === 'wave' ? f : a.kind === 'smoke' || a.kind === 'fire' ? 0.5 + f : 1
      if (a.kind !== 'tracer') o.scale.setScalar(k * a.r)
      if (!Array.isArray(o.material)) o.material.opacity = (1 - f) * (a.kind === 'smoke' ? 0.5 : 1)
      return true
    })
  }
}
