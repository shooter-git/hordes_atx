import * as T from 'three'
import { weapons, type Player, type Simulation, type Sfx, type Access } from './sim'
import { interior as buildRoom } from './rooms'
import { dist } from './city'
import type { Downtown } from './downtown'
const interiors = new Map<string,T.Mesh>()
export function interior(a:Access) {
  const mesh=buildRoom(a)
  interiors.set(a.id,mesh)
  return mesh
}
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
  shard = new T.BoxGeometry(0.09, 0.08, 0.19)
const colors = [0xff5d0f, 0xff8c35, 0xfbb341, 0xffe7a6]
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
  ray = new T.Raycaster()
  constructor() {
    super()
    this.add(this.burst)
    this.ray.firstHitOnly = true
  }
  spawn(kind: string, v: T.Vector3, color: number, r: number, speed: number, life: number) {
    const hot = kind === 'fire' || kind === 'flash',
      mesh = kind === 'wave' || kind === 'shard' || kind === 'soot'
    const o = mesh
      ? new T.Mesh(
          kind === 'wave' ? ring : kind === 'soot' ? mark : shard,
          new T.MeshBasicMaterial({ color, map:kind==='soot'?halo:null, transparent: true, side: T.DoubleSide, depthWrite: false })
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
  update(sim: Simulation, p: Player, camera: T.Camera, city: Downtown, dt: number, events: Sfx[]) {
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
        this.shake = Math.max(this.shake, 1 / Math.max(1, dist(e, p)))
        this.burst.position.copy(v)
        this.burst.intensity = 1800
        for (let i = 0; i < 28; i++) {
          this.spawn('fire', v, colors[i % 4], 3 + Math.random() * 4, 7, 0.45 + Math.random() * 0.6)
          if (i % 2) this.spawn('smoke', v, 0x383532, 5, 4, 4)
          this.spawn('shard', v, 0x473a2b, 1, 13, 1.6)
        }
        const wave = this.spawn('wave', v, 0xffeebe, 11, 0, 0.45)
        wave.lookAt(camera.position)
        this.spawn('soot', v.setY(e.y + 0.06), 0x161311, 5, 0, 20).rotation.x=-Math.PI/2
      } else if (e.type === 'hit') {
        v.y = e.y + (e.name === 'head' ? 1.57 : e.name === 'leg' ? 0.38 : 1)
        for (let i = 0; i < 7; i++) this.spawn('blood', v, 0x760f08, 0.3, 2, 0.41)
      } else if (e.type === 'shot' && e.id === p.id) {
        const name = e.name,
          w = weapons[name]
        const origin = camera.position.clone(),
          direction = camera.getWorldDirection(new T.Vector3())
        if (['shot', 'scope', 'spread'].includes(w.kind)) {
          const pos = camera.localToWorld(new T.Vector3(p.aim ? 0 : 0.17, -0.1, -0.88))
          this.burst.position.copy(pos)
          this.burst.intensity = 4
          this.spawn('flash', pos, 0xffad47, 0.48, 0, 0.065)
          const brass = camera.localToWorld(new T.Vector3(0.16, -0.105, -0.38))
          this.spawn('shard', brass, 0xf7b363, 0.1, 1.4, 0.63)
        }
        if (!events.some((a) => a.type === 'hit')) {
          this.ray.set(origin, direction)
          this.ray.far = w.range
          const room=interiors.get(p.inside)
          const hit = room ? this.ray.intersectObject(room,false)[0] : this.ray.intersectObjects(city.collision, false)[0]
          if (hit) {
            const glass = !room && hit.uv && (hit.uv.y > 512 || Math.abs((hit.uv.x % 1) - 0.5) < 0.3)
            for (let i = 0; i < 6; i++)
              this.spawn('dust', hit.point, glass ? 0xb8d8e2 : 0xb7a998, 0.34, 1.3, 0.47)
            const normal=hit.face?.normal.clone().transformDirection(hit.object.matrixWorld)??direction.clone().negate()
            if(normal.dot(direction)>0)normal.negate()
            const stain=this.spawn('soot',hit.point.addScaledVector(normal,.013),0x141313,.25,0,10)
            stain.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),normal)
          }
        }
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
      o.scale.setScalar(k * a.r)
      if (!Array.isArray(o.material)) o.material.opacity = (1 - f) * (a.kind === 'smoke' ? 0.5 : 1)
      return true
    })
  }
}
