import {forecast,mobileWeather} from './weather.js'
import * as T from 'three'
import {
  ApplyForce, BatchedRenderer, ParticleSystem, RenderMode, ConeEmitter, PointEmitter, ConstantValue, IntervalValue,
  ConstantColor, ColorOverLife, Gradient, SizeOverLife, PiecewiseBezier, Bezier, Vector4, Vector3,
} from './three.quarks.js'

// Nitro exhaust built with three.quarks (MIT): a white-hot core jet, a blue-violet
// outer flame and sparks left behind on the road. Sprites from the three.quarks examples.
let glow, dot
const textures = () => {
  glow ??= new T.TextureLoader().load('tour/tex/nitro_glow.png')
  dot ??= new T.TextureLoader().load('tour/tex/nitro_dot.png')
}
const additive = (map) => new T.MeshBasicMaterial({ map, blending: T.AdditiveBlending, transparent: true, depthWrite: false, side: T.DoubleSide })
const fade = (pts) => new Gradient(pts.map(([r, g, b, t]) => [new Vector3(r, g, b), t]), [[1, 0], [0.9, 0.5], [0, 1]])

export function createNitro(scene) {
  textures()
  const batch = new BatchedRenderer()
  batch.renderOrder = 3
  scene.add(batch)
  const mats = { core: additive(glow), outer: additive(glow), spark: additive(dot) }
  const cars = new Map()

  function system(kind) {
    const s = kind === 'core' ? new ParticleSystem({
      looping: true, duration: 1, worldSpace: true, maxParticle: 60,
      startLife: new IntervalValue(0.07, 0.12), startSpeed: new IntervalValue(10, 15), startSize: new IntervalValue(0.26, 0.38),
      startColor: new ConstantColor(new Vector4(1, 1, 1, 1)), emissionOverTime: new ConstantValue(0),
      shape: new ConeEmitter({ radius: 0.05, angle: 0.06 }), material: mats.core,
      // The chase camera looks straight down the jet, so soft billboards read better than streaks.
      renderMode: RenderMode.BillBoard,
    }) : kind === 'outer' ? new ParticleSystem({
      looping: true, duration: 1, worldSpace: true, maxParticle: 80,
      startLife: new IntervalValue(0.12, 0.2), startSpeed: new IntervalValue(8, 12), startSize: new IntervalValue(0.5, 0.8),
      startColor: new ConstantColor(new Vector4(1, 1, 1, 0.7)), emissionOverTime: new ConstantValue(0),
      shape: new ConeEmitter({ radius: 0.09, angle: 0.18 }), material: mats.outer,
      renderMode: RenderMode.BillBoard,
    }) : new ParticleSystem({
      looping: true, duration: 1, worldSpace: true, maxParticle: 90,
      startLife: new IntervalValue(0.18, 0.4), startSpeed: new IntervalValue(4, 10), startSize: new IntervalValue(0.04, 0.09),
      startColor: new ConstantColor(new Vector4(1, 1, 1, 1)), emissionOverTime: new ConstantValue(0),
      shape: new ConeEmitter({ radius: 0.06, angle: 0.5 }), material: mats.spark,
      renderMode: RenderMode.StretchedBillBoard, speedFactor: 0.04,
    })
    if (kind === 'core') {
      s.addBehavior(new ColorOverLife(fade([[0.85, 0.95, 1, 0], [0.35, 0.65, 1, 0.3], [0.15, 0.35, 1, 1]])))
      s.addBehavior(new SizeOverLife(new PiecewiseBezier([[new Bezier(0.7, 1, 0.9, 0.4), 0]])))
    } else if (kind === 'outer') {
      s.addBehavior(new ColorOverLife(fade([[0.45, 0.7, 1, 0], [0.35, 0.35, 1, 0.45], [0.55, 0.2, 0.9, 1]])))
      s.addBehavior(new SizeOverLife(new PiecewiseBezier([[new Bezier(0.6, 1.1, 1.2, 0.8), 0]])))
    } else {
      s.addBehavior(new ColorOverLife(fade([[1, 1, 1, 0], [0.6, 0.85, 1, 0.4], [0.3, 0.5, 1, 1]])))
    }
    batch.addSystem(s)
    return s
  }

  // Reuse the existing sprite and batch, with independent rear tyre emitters.
  function spraySystem(mist=false){
    const s=new ParticleSystem({
      looping:true,duration:1,worldSpace:true,maxParticle:mobileWeather?60:160,
      startLife:mist?new IntervalValue(.35,.62):new IntervalValue(.18,.46),startSpeed:mist?new IntervalValue(1,3):new IntervalValue(3,9),
      startSize:mist?new IntervalValue(.32,.74):new IntervalValue(.055,.24),startColor:new ConstantColor(new Vector4(.63,.78,.94,mist?.15:.72)),
      emissionOverTime:new ConstantValue(0),shape:new ConeEmitter({radius:.09,angle:.37}),
      material:mats.spark,renderMode:RenderMode.BillBoard
    })
    s.addBehavior(new ColorOverLife(fade([[.45,.56,.67,0],[.24,.31,.39,1]])))
    if(!mist)s.addBehavior(new ApplyForce(new Vector3(0,-1,0),new ConstantValue(17)))
    batch.addSystem(s);scene.add(s.emitter)
    return s
  }
  return {
    batch,
    attach(rig, b) {
      const formula = (b.feel?.mass || 1500) < 900
      const pipes = formula ? [[0, 0.62]] : [[-0.42, 0.44], [0.42, 0.44]]
      const list = []
      for (const [x, y] of pipes)
        for (const kind of ['core', 'outer', 'spark']) {
          const s = system(kind)
          // Emitters live in the scene and are placed from the car's own pose every frame.
          scene.add(s.emitter)
          list.push([s, kind, x, y])
        }
      const spray=[]
      if(forecast.rain){
        for(const sign of [-1,1])for(const rear of [false,true]){
          const axle=b.car.wheels.find(w=>w.position.x*sign>.35&&w.position.z*(rear?1:-1)>.4)
          const x=axle?.position.x??sign*.82
          const z=axle?.position.z??b.h*(rear?.73:-.65)
          spray.push({x,z,rear,system:spraySystem()})
          if(rear&&!mobileWeather)spray.push({x,z,rear,mist:true,system:spraySystem(true)})
        }
      }
      cars.set(b.i, { list,spray, on: false, b })
      // Fire every system once, far below the track, so its buffers are sized and
      // its shader is built now instead of on the first nitro press mid-race.
      for (const [s, kind] of list) {
        s.emitter.position.set(0, -500, 0); s.emitter.updateMatrixWorld(true)
        s.emissionOverTime = new ConstantValue(kind === 'core' ? 220 : kind === 'outer' ? 170 : 70)
      }
      batch.update(0.05); batch.update(0.05)
      for (const [s] of list) s.emissionOverTime = new ConstantValue(0)
    },
    update(all, dt, player, reach, density) {
      for (const b of all) {
        const c = cars.get(b.i)
        if (!c) continue
        if(c.spray.length){
          const cs=Math.cos(b.a),sn=Math.sin(b.a)
          const speed=Math.min(1,Math.abs(b.v)/45)
          const entry=b.splash>0&&!c.splash
          c.splash=b.splash>0
          for(const {system:s,x,z,rear,mist} of c.spray){
            const burst=entry&&!rear
            const rate=mist?64*forecast.rain*speed:180*(b.water||0)+(rear?24*forecast.rain:0)
            s.emissionOverTime.value=b.off||b.time||speed<.08?0:density*speed*(rate+(burst?14/Math.max(.008,Math.min(dt,.05)):0))
            s.emitter.position.set(b.x+x*cs-z*sn,.13,b.z+x*sn+z*cs)
            s.emitter.rotation.set(mist?-.23:-.62,-b.a+Math.sign(x)*(burst?2.32:mist?.32:1.19),0,'YXZ')
            s.emitter.updateMatrixWorld(true)
          }
        }
        const on = !!b.boost && Math.hypot(b.x - player.x, b.z - player.z) < reach
        if (on || c.on) {
          // Tail pipes in world space: car heading a, local +z is the rear.
          const cs = Math.cos(b.a), sn = Math.sin(b.a), back = b.h - 0.05
          for (const [s, , x, y] of c.list) {
            s.emitter.position.set(b.x + x * cs - back * sn, y, b.z + x * sn + back * cs)
            s.emitter.rotation.set(0, Math.atan2(-sn, cs), 0)
            s.emitter.updateMatrixWorld(true)
          }
        }
        if (on !== c.on) {
          c.on = on
          for (const [s, kind] of c.list)
            s.emissionOverTime = new ConstantValue(on ? (kind === 'core' ? 220 : kind === 'outer' ? 170 : 70) : 0)
        }
      }
      batch.update(Math.min(dt, 0.05))
      // Batches keep a stale bounding sphere; never let the camera cull them.
      for (const o of batch.children) o.frustumCulled = false
    },
    reset() {
      for (const { list } of cars.values()) for (const [s] of list) { s.emitter.removeFromParent(); batch.deleteSystem(s) }
      for(const {spray} of cars.values())for(const {system:s} of spray){
        s.emitter.removeFromParent();batch.deleteSystem(s)
      }
      cars.clear()
    },
    dispose() {
      this.reset()
      scene.remove(batch)
      for (const m of Object.values(mats)) m.dispose()
    },
  }
}
