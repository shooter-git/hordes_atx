import { cues } from './creatures/cues'
import * as T from 'three'
import { arms, gunAim, mountedGun, weapons, type Fire, type Player, type Simulation, type Sfx } from './sim'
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
  beam = new T.BoxGeometry(1, 1, 1)
// A tracer reads as a streak of light about this long, the distance a round
// covers in the eye's persistence. It is never drawn thinner than about
// three pixels, or it vanishes against the sky a few metres out.
// Seen from the seat a round flies nearly along the line of sight, so its
// streak shortens to a few pixels; the burning head then carries the eye.
const streakLength = 36,
  minWidth = 0.0045
type Tracer = { core: T.Mesh; glow: T.Mesh; head: T.Sprite; from: T.Vector3 }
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
  private belt = new Set<string>()
  private tracers = new Map<string, Tracer>()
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
          new T.MeshBasicMaterial({ color, map:kind==='soot'?halo:null, transparent: true, side: T.DoubleSide, depthWrite: false, blending: T.NormalBlending })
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
          // The muzzle sits under the nose fairing, out of the pilot's sight;
          // the flame front reaches past it, where the pilot sees it.
          this.spawn('flash', muzzle.clone().addScaledVector(direction, 1.4), 0xffc46a, 0.45, 0, 0.045)
          this.shake = Math.max(this.shake, 0.05)
          // Links and brass drop from the receiver, behind the barrel.
          this.spawn('shard', muzzle.clone().addScaledVector(direction, -0.8).setY(muzzle.y - 0.08), 0xd9a24a, 0.09, 1.6, 0.9)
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
        const direction = point.clone().sub(camera.position)
        // Distance as it looks through the current zoom.
        const far = direction.length() / this.zoom(camera)
        // The nose gun strikes from the air, often a hundred metres out:
        // its puffs keep their size on screen and kick up off the surface.
        // A round seen in flight last frame is the gun's, whatever it struck.
        // Sized against distance, a strike reads about 20 px across and
        // climbs clear of the gun ring at any range.
        const gun = e.name === mountedGun || this.belt.has(e.id),
          k = gun ? Math.min(30, Math.max(1, far / 10)) : 1
        if (e.name === 'water') {
          for (let i = 0; i < 7; i++) {
            this.spawn('dust', point, 0xdfeef2, 0.3 * k, (gun ? 0.8 : 1.8) * k, gun ? 0.8 : 0.5)
            if (gun) this.parts[this.parts.length - 1].vel.y += 1.4 * k
          }
          continue
        }
        this.ray.set(camera.position, direction.normalize())
        this.ray.far = far + 1
        const found = room ? this.ray.intersectObject(room, false)[0] : this.ray.intersectObjects(city.collision, false)[0]
        const hit = found && found.point.distanceTo(point) < 1 ? found : undefined
        const glass = !room && hit?.uv && (hit.uv.y > 512 || Math.abs((hit.uv.x % 1) - 0.5) < 0.3)
        const metal = e.name === 'vehicle'
        // Earth and grit thrown up from the ground read darker than wall dust.
        const soil = gun && !hit && !metal
        for (let i = 0; i < (gun ? 8 : 6); i++) {
          this.spawn(metal ? 'fire' : 'dust', point, metal ? 0xffd27a : glass ? 0xb8d8e2 : soil ? 0x6e5a42 : 0xb7a998, (metal ? 0.12 : 0.34) * k, (gun ? 0.8 : 1.3) * k, metal ? 0.18 : gun ? 0.8 : 0.47)
          if (gun) this.parts[this.parts.length - 1].vel.y += 1.4 * k
        }
        if (gun) this.spawn('flash', point, 0xffe0a8, 0.45 * k, 0, 0.07)
        // Bodies and fixtures move or break; only walls and ground keep a mark.
        if (!arms(e.name)) continue
        const normal = hit?.face?.normal.clone().transformDirection(hit.object.matrixWorld) ?? new T.Vector3(0, 1, 0)
        if (normal.dot(direction) > 0) normal.negate()
        const stain = this.spawn('soot', (hit?.point ?? point).addScaledVector(normal, 0.013), 0x141313, gun ? 0.55 : 0.25, 0, gun ? 20 : 10)
        stain.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), normal)
      } else if (e.type === 'brood') {
        // A crawler slides out of its caul in a spray of fluid.
        for (let i = 0; i < 10; i++) this.spawn('blood', new T.Vector3(e.x, e.y + 0.7, e.z), i % 2 ? 0x760f08 : 0x9a7a52, 0.35, 2.2, 0.6)
      } else if (e.type === 'beast') {
        // A creature's weight in the ground, harder the closer it is.
        const k = cues[e.name]?.shake ?? 0
        if (k) this.shake = Math.max(this.shake, k / Math.max(1, dist(e, p) / 6))
      } else if (e.type === 'step' && e.name === 'gorger') {
        // The ground shakes under a Gorger's tread, harder the closer it is.
        this.shake = Math.max(this.shake, 0.6 / Math.max(1, dist(e, p) / 6))
      } else if (e.type === 'ignite') {
        // Thermite catches with a white flash and a shower of sparks.
        const at = new T.Vector3(e.x, e.y + 0.3, e.z)
        if (e.name === 'thermite') {
          this.burst.position.copy(at)
          this.burst.intensity = 220
          this.spawn('flash', at, 0xffffff, 2.4, 0, 0.18)
          for (let i = 0; i < 14; i++) this.spawn('fire', at, i % 2 ? 0xfff2c8 : 0xffb347, 0.25, 7, 0.5)
        } else this.spawn('fire', at, 0xff8c35, 0.8, 1.5, 0.4)
      } else if (e.type === 'flame') {
        // A rolling stream out of the nozzle along the gun's line.
        const ride = sim.state.vehicles.find((v) => v.driver === e.id)
        if (!ride) continue
        const aim = gunAim(ride),
          c = Math.cos(aim.pitch)
        const dir = new T.Vector3(Math.sin(aim.yaw) * c, Math.sin(aim.pitch), -Math.cos(aim.yaw) * c)
        const from = new T.Vector3(e.x, e.y, e.z)
        // A thin jet that blooms as it goes: small at the nozzle, broad at the end.
        for (let i = 0; i < 7; i++) {
          this.spawn('fire', from.clone().addScaledVector(dir, 0.5 + i * 0.25), colors[i % 4], 0.12 + i * 0.05, 0, 0.62 + Math.random() * 0.15)
          const vel = this.parts[this.parts.length - 1].vel
          vel.copy(dir).multiplyScalar(10 + Math.random() * 2)
          vel.x += (Math.random() - 0.5) * 1.6
          vel.y += (Math.random() - 0.3) * 1.6
          vel.z += (Math.random() - 0.5) * 1.6
        }
        if (Math.random() < 0.5) this.spawn('smoke', from.clone().addScaledVector(dir, 6), 0x2a2522, 1.6, 1.2, 2.2)
        this.burst.position.copy(from)
        this.burst.intensity = Math.max(this.burst.intensity, 40)
      } else if (e.type === 'dust') {
        // The spray boom trails a fine amber mist that falls to the street.
        for (let i = 0; i < 6; i++) {
          this.spawn('spray', new T.Vector3(e.x + (Math.random() - 0.5) * 2.4, e.y + 0.3, e.z + (Math.random() - 0.5) * 2.4), 0xb58a3c, 0.3, 0, 2.2)
          const part = this.parts[this.parts.length - 1]
          part.vel.set((Math.random() - 0.5) * 0.6, -1.5 - Math.random(), (Math.random() - 0.5) * 0.6)
          part.y = sim.support(e.x, e.z, e.y).y + 0.05
        }
      } else if (e.type === 'water' || e.type === 'foam') {
        // The monitor's stream: a rope of water arcing out along the driver's
        // view and breaking into spray; foam is whiter and falls shorter.
        const q = sim.state.players[e.id]
        if (!q) continue
        const c = Math.cos(q.pitch)
        const dir = new T.Vector3(Math.sin(q.yaw) * c, Math.sin(q.pitch), -Math.cos(q.yaw) * c)
        const from = new T.Vector3(e.x, e.y, e.z)
        const foam = e.type === 'foam'
        for (let i = 0; i < 12; i++) {
          this.spawn('spray', from.clone().addScaledVector(dir, 0.3 + i * 0.12), foam ? 0xf4f6f2 : i % 2 ? 0xc4dcea : 0x8fb4c9, foam ? 0.55 : 0.42, 0, 1.4)
          const part = this.parts[this.parts.length - 1]
          part.vel.copy(dir).multiplyScalar((foam ? 11 : 17) + Math.random() * 2)
          part.vel.x += (Math.random() - 0.5) * 0.8
          part.vel.y += (Math.random() - 0.5) * 0.8
          part.vel.z += (Math.random() - 0.5) * 0.8
          part.y = sim.support(e.x + dir.x * 12, e.z + dir.z * 12, e.y).y + 0.05
        }
      } else if (e.type === 'break') {
        // Splinters, panels and glass in the fixture's own finish.
        const tone = { bench: 0xa56c42, bin: 0x3e5653, rack: 0x9eadaf, stop: 0x1f526b, shelter: 0x929fa7 }[e.name] ?? 0x8a8a84
        for (let i = 0; i < 16; i++) this.spawn('shard', v, tone, 1.3, 5.5, 1.5)
        if (e.name === 'shelter') for (let i = 0; i < 22; i++) this.spawn('shard', v, 0xc8e4ec, 0.8, 6, 1.2)
        for (let i = 0; i < 8; i++) this.spawn('dust', v, 0xb7a998, 0.6, 1.8, 0.7)
      }
    }
    this.trace(sim, p, camera)
    this.blaze(sim, p, camera)
    this.signal(sim, p, camera)
    this.kits(sim, p, camera)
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
      // Water falls and breaks up where it lands.
      if (a.kind === 'spray') {
        a.vel.y -= dt * 9.8
        if (o.position.y < a.y) {
          o.position.y = a.y
          a.vel.multiplyScalar(0.25)
          a.vel.y = Math.abs(a.vel.y)
          a.r *= 1.04
        }
      }
      const k = a.kind === 'wave' ? f : a.kind === 'smoke' || a.kind === 'fire' ? 0.5 + f : a.kind === 'spray' ? 0.6 + f * 1.4 : 1
      o.scale.setScalar(k * a.r)
      if (!Array.isArray(o.material)) o.material.opacity = (1 - f) * (a.kind === 'smoke' ? 0.5 : 1)
      return true
    })
  }
  private lamps = new Map<string, T.Sprite[]>()
  // Alarm strobes and hazard lights, timed to the simulation clock.
  // A fire alarm's strobes flash white once a second with a red beacon
  // turning above them; a car alarm blinks its four amber hazards.
  private signal(sim: Simulation, p: Player, camera: T.Camera) {
    const eye = camera.position,
      t = sim.state.tick / 60,
      shown = new Set<string>()
    for (const l of sim.state.lures ?? []) {
      if (l.kind === 'bells' || l.kind === 'speaker' || p.inside || Math.hypot(l.x - eye.x, l.z - eye.z) > 320) continue
      shown.add(l.id)
      let set = this.lamps.get(l.id)
      if (!set) {
        const lamp = (color: number, size: number) => {
          const o = new T.Sprite(new T.SpriteMaterial({ map: halo, color, transparent: true, blending: T.AdditiveBlending, depthWrite: false }))
          o.scale.setScalar(size)
          this.add(o)
          return o
        }
        set = l.kind === 'alarm' ? [lamp(0xffffff, 2.6), lamp(0xffffff, 2.6), lamp(0xff2a1c, 1.4)] : l.kind === 'flare' ? [lamp(0xff3020, 2.2), lamp(0xff8a60, 0.9)] : [0, 1, 2, 3].map(() => lamp(0xffa21a, 0.7))
        this.lamps.set(l.id, set)
      }
      if (l.kind === 'alarm') {
        const flash = t % 1 < 0.08
        set[0].position.set(l.x - 1.2, l.y + 2.7, l.z)
        set[1].position.set(l.x + 1.2, l.y + 2.7, l.z)
        set[0].visible = set[1].visible = flash
        // The beacon sweeps: bright when its reflector faces the viewer.
        set[2].position.set(l.x, l.y + 3.4, l.z)
        ;(set[2].material as T.SpriteMaterial).opacity = 0.25 + 0.75 * Math.max(0, Math.sin(t * Math.PI * 2 * 1.5)) ** 4
        if (flash && this.burst.intensity < 30) {
          this.burst.position.set(l.x, l.y + 2.7, l.z)
          this.burst.intensity = 30
        }
      } else if (l.kind === 'flare') {
        // A road flare sputters red on the ground.
        set[0].position.set(l.x, l.y + 0.25, l.z)
        set[1].position.set(l.x, l.y + 0.12, l.z)
        ;(set[0].material as T.SpriteMaterial).opacity = 0.65 + Math.random() * 0.35
        if (Math.random() < 0.3) this.spawn('smoke', new T.Vector3(l.x, l.y + 0.4, l.z), 0xb9a9a2, 0.6, 0.4, 2)
      } else {
        const car = sim.state.vehicles.find((v) => 'car:' + v.id === l.id)
        if (!car) continue
        const on = t % 0.66 < 0.36,
          s = Math.sin(car.yaw),
          c = Math.cos(car.yaw)
        ;[[-0.82, 2.2], [0.82, 2.2], [-0.82, -2.25], [0.82, -2.25]].forEach(([side, ahead], i) => {
          set![i].position.set(car.x + side * c + ahead * s, car.y + 0.78, car.z + side * s - ahead * c)
          set![i].visible = on
        })
      }
    }
    for (const [id, set] of this.lamps)
      if (!shown.has(id)) {
        for (const o of set) {
          this.remove(o)
          o.material.dispose()
        }
        this.lamps.delete(id)
      }
  }
  private slicks = new Map<string, T.Mesh>()
  private kitLamps = new Map<string, T.Sprite[]>()
  // Foam on the street, burning flare lines, flashing light bars and grill smoke.
  private kits(sim: Simulation, p: Player, camera: T.Camera) {
    const eye = camera.position,
      t = sim.state.tick / 60,
      shown = new Set<string>(),
      lit = new Set<string>()
    if (!p.inside) {
      const near = [...(sim.state.foam ?? []).filter((f) => Math.hypot(f.x - eye.x, f.z - eye.z) < 200).slice(-40), ...(sim.state.fuel ?? []).filter((f) => Math.hypot(f.x - eye.x, f.z - eye.z) < 200).slice(-80)]
      const fuel = new Set((sim.state.fuel ?? []).map((f) => f.id))
      for (const f of near) {
        shown.add(f.id)
        let o = this.slicks.get(f.id)
        if (!o) {
          // Foam lies white; spilled fuel a dark, oily sheen.
          o = new T.Mesh(new T.CircleGeometry(1, 18).rotateX(-Math.PI / 2), fuel.has(f.id) ? new T.MeshStandardMaterial({ color: 0x2b2114, roughness: 0.15, metalness: 0.4, transparent: true, depthWrite: false }) : new T.MeshStandardMaterial({ color: 0xf2f3ee, roughness: 0.9, transparent: true, depthWrite: false }))
          this.slicks.set(f.id, o)
          this.add(o)
        }
        o.position.set(f.x, f.y + 0.03, f.z)
        o.scale.setScalar(f.r)
        ;(o.material as T.MeshStandardMaterial).opacity = (fuel.has(f.id) ? 0.6 : 0.85) * Math.min(1, f.left / 8)
      }
      const sprite = (id: string, n: number, color: number, size: number) => {
        lit.add(id)
        let set = this.kitLamps.get(id)
        if (!set) {
          set = Array.from({ length: n }, () => {
            const o = new T.Sprite(new T.SpriteMaterial({ map: halo, color, transparent: true, blending: T.AdditiveBlending, depthWrite: false }))
            o.scale.setScalar(size)
            this.add(o)
            return o
          })
          this.kitLamps.set(id, set)
        }
        return set
      }
      for (const l of sim.state.lines ?? []) {
        if (Math.hypot(l.ax - eye.x, l.az - eye.z) > 260) continue
        const set = sprite(l.id, 6, 0xff2a18, 1.6)
        set.forEach((o, i) => {
          const u = (i + 0.5) / 6
          o.position.set(l.ax + (l.bx - l.ax) * u, l.y + 0.2, l.az + (l.bz - l.az) * u)
          o.material.opacity = (0.6 + Math.random() * 0.4) * Math.min(1, l.left / 3)
        })
        if (this.tick % 9 === 0) this.spawn('smoke', new T.Vector3((l.ax + l.bx) / 2, l.y + 0.5, (l.az + l.bz) / 2), 0xb9a9a2, 1, 0.5, 2.5)
      }
      for (const v of sim.state.vehicles) {
        if (v.hp <= 0 || Math.hypot(v.x - eye.x, v.z - eye.z) > 320) continue
        if (v.lights) {
          // Red and blue alternate on the light bar about twice a second.
          const set = sprite('bar:' + v.id, 2, 0xffffff, 1.5)
          const red = Math.floor(t * 4) % 2 === 0,
            s = Math.sin(v.yaw),
            c = Math.cos(v.yaw),
            y = v.y + 1.75
          set[0].material.color.setHex(0xff2020)
          set[1].material.color.setHex(0x2a5cff)
          set[0].position.set(v.x - 0.32 * c + 0.15 * s, y, v.z - 0.32 * s - 0.15 * c)
          set[1].position.set(v.x + 0.32 * c + 0.15 * s, y, v.z + 0.32 * s - 0.15 * c)
          set[0].visible = red
          set[1].visible = !red
        }
        if (v.grill && this.tick % 6 === 0) {
          const s = Math.sin(v.yaw),
            c = Math.cos(v.yaw)
          this.spawn('smoke', new T.Vector3(v.x - 0.6 * c - 2.1 * s, v.y + 1.3, v.z - 0.6 * s + 2.1 * c), 0x8a8580, 1.2, 0.5, 4)
          this.parts[this.parts.length - 1].vel.y += 1.4
        }
      }
    }
    for (const [id, o] of this.slicks)
      if (!shown.has(id)) {
        this.remove(o)
        o.geometry.dispose()
        ;(o.material as T.Material).dispose()
        this.slicks.delete(id)
      }
    for (const [id, set] of this.kitLamps)
      if (!lit.has(id)) {
        for (const o of set) {
          this.remove(o)
          o.material.dispose()
        }
        this.kitLamps.delete(id)
      }
  }
  private glows = new Map<string, T.Mesh>()
  private tick = 0
  // Burning ground and burning bodies, nearest first and capped for phones.
  private blaze(sim: Simulation, p: Player, camera: T.Camera) {
    const eye = camera.position,
      fires = (sim.state.fires ?? []).filter((f) => !p.inside && Math.hypot(f.x - eye.x, f.z - eye.z) < 260)
    fires.sort((a, b) => Math.hypot(a.x - eye.x, a.z - eye.z) - Math.hypot(b.x - eye.x, b.z - eye.z))
    const shown = new Set<string>()
    this.tick++
    for (const f of fires.slice(0, 10) as Fire[]) {
      shown.add(f.id)
      const hot = f.kind === 'thermite'
      // Molten metal glows on the ground under a thermite fire.
      let glow = this.glows.get(f.id)
      if (!glow) {
        glow = new T.Mesh(
          new T.CircleGeometry(1, 20).rotateX(-Math.PI / 2),
          new T.MeshBasicMaterial({ color: hot ? 0xffd08a : 0xff7a2e, transparent: true, blending: T.AdditiveBlending, depthWrite: false })
        )
        this.glows.set(f.id, glow)
        this.add(glow)
      }
      glow.position.set(f.x, f.y + 0.04, f.z)
      glow.scale.setScalar(f.r * (hot ? 0.55 : 0.8))
      const fade = Math.min(1, f.left / 3)
      ;(glow.material as T.MeshBasicMaterial).opacity = (0.55 + Math.random() * 0.2) * fade
      const spot = () => {
        const a = Math.random() * Math.PI * 2,
          d = Math.sqrt(Math.random()) * f.r * 0.6
        return new T.Vector3(f.x + Math.cos(a) * d, f.y + 0.15, f.z + Math.sin(a) * d)
      }
      const flames = hot ? 2 : 1
      for (let i = 0; i < flames; i++) {
        this.spawn('fire', spot(), hot ? (i ? 0xfff4d6 : 0xffb347) : colors[i % 4], hot ? 0.55 : 0.7, 0, 0.5 + Math.random() * 0.3)
        this.parts[this.parts.length - 1].vel.set((Math.random() - 0.5) * 0.6, hot ? 2.2 : 1.5, (Math.random() - 0.5) * 0.6)
      }
      if (this.tick % (hot ? 5 : 8) === 0) {
        this.spawn('smoke', spot().setY(f.y + 1.2), hot ? 0xd6d2cc : 0x2b2622, hot ? 1.8 : 1.4, 0.6, 3.5)
        this.parts[this.parts.length - 1].vel.y += 1.6
      }
    }
    for (const [id, glow] of this.glows)
      if (!shown.has(id)) {
        this.remove(glow)
        glow.geometry.dispose()
        ;(glow.material as T.Material).dispose()
        this.glows.delete(id)
      }
    // Burning infected carry their flames with them.
    if (this.tick % 3) return
    let n = 0
    for (const m of sim.active ?? sim.state.zombies) {
      if (!m.burn || m.hp <= 0 || m.inside !== p.inside || Math.hypot(m.x - eye.x, m.z - eye.z) > 120) continue
      this.spawn('fire', new T.Vector3(m.x, m.y + 0.5 + Math.random() * 1.1, m.z), colors[n % 4], 0.45, 0, 0.45)
      this.parts[this.parts.length - 1].vel.set(0, 1.6, 0)
      if (++n >= 30) break
    }
  }
  // Magnification against the ordinary 70 degree view.
  private zoom(camera: T.Camera) {
    const fov = (camera as T.PerspectiveCamera).fov
    return fov ? Math.tan((35 * Math.PI) / 180) / Math.tan((fov * Math.PI) / 360) : 1
  }
  // Belts are linked four ball to one tracer. Each tracer rides its round in
  // the simulation, so it ends exactly where the round strikes.
  private trace(sim: Simulation, p: Player, camera: T.Camera) {
    const now = new Set<string>()
    const zoom = this.zoom(camera)
    const eye = camera.getWorldPosition(new T.Vector3()),
      head = new T.Vector3(),
      back = new T.Vector3()
    for (const b of sim.state.shots) {
      if (b.name !== mountedGun || b.inside !== p.inside) continue
      now.add(b.id)
      let t = this.tracers.get(b.id)
      if (!t && !this.belt.has(b.id) && this.rounds++ % 4 === 0) {
        const glowing = (color: number, opacity: number) => {
          const m = new T.Mesh(beam, new T.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: T.AdditiveBlending }))
          m.frustumCulled = false
          this.add(m)
          return m
        }
        const burning = new T.Sprite(new T.SpriteMaterial({ map: halo, color: 0xff6a2e, transparent: true, depthWrite: false, blending: T.AdditiveBlending }))
        burning.frustumCulled = false
        this.add(burning)
        t = { core: glowing(0xffd8a0, 1), glow: glowing(0xff4d1c, 0.5), head: burning, from: new T.Vector3(b.x, b.y, b.z) }
        this.tracers.set(b.id, t)
      }
      if (!t) continue
      head.set(b.x, b.y, b.z)
      back.set(b.vx, b.vy, b.vz).normalize()
      const length = Math.max(0.1, Math.min(streakLength, head.distanceTo(t.from)))
      const middle = head.clone().addScaledVector(back, -length / 2)
      const width = Math.max(0.03, (middle.distanceTo(eye) / zoom) * minWidth)
      for (const [m, w] of [[t.core, width], [t.glow, width * 2.6]] as const) {
        m.position.copy(middle)
        m.lookAt(head)
        m.scale.set(w, w, length)
      }
      t.head.position.copy(head)
      t.head.scale.setScalar(Math.max(0.35, (head.distanceTo(eye) / zoom) * 0.011))
    }
    for (const [id, t] of this.tracers)
      if (!now.has(id)) {
        for (const m of [t.core, t.glow, t.head]) {
          this.remove(m)
          ;(m.material as T.Material).dispose()
        }
        this.tracers.delete(id)
      }
    this.belt = now
  }
}
