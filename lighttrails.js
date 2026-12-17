import * as T from 'three'
import {BatchedRenderer,ParticleSystem,RenderMode,PointEmitter,ConstantValue,ConstantColor,Vector4} from './three.quarks.js'
import {lampsOf} from './lamps.js'
import {mobileWeather} from './weather.js'

// Long-exposure tail light trails: every lamp draws a bundle of thin red lines behind the car, along the exact path it
// took. three.quarks keeps and draws the ribbons (its trail mode), Kenney's trace pictures (CC0) give the lines their
// shape, and everything about their light is decided here, strand by strand.
// strands a side, width of a line, share with a hot core, its width, strength of the halo, seconds (owner's pick of three looks)
const style={strands:9,line:.085,cores:.45,core:.026,halo:.5,life:1}
let maps=null
// The pictures lie along the ribbon already: left is the oldest point, right the newest (the library ignores a texture matrix).
const trace=file=>{const t=new T.TextureLoader().load(file);t.anisotropy=4;return t}
const load=()=>maps??={line:trace('trace_01.webp'),core:trace('trace_06.webp')}
const random=seed=>()=>(seed=seed*16807%2147483647)/2147483647

export function createLightTrails(scene){
 const m=load(),batch=new BatchedRenderer(),cars=new Map(),share=mobileWeather?.5:1
 batch.renderOrder=4;scene.add(batch)
 const material=map=>new T.MeshBasicMaterial({map,blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide})
 const mats={halo:material(m.line),line:material(m.line),core:material(m.core)}
 let clock=0
 // Where the strands of a car start: on its own lamps, close together.
 function strands(id,seed){
  const lamps=lampsOf(id),glows=(lamps.tail??lamps.rain)?.glows;if(!glows)return []
  const rnd=random(seed*7919+13),list=[],most=Math.max(...glows.map(g=>Math.abs(g[0])))
  const sides=lamps.tail?[-1,1]:[-1,0,1]
  for(const side of sides){
   const own=glows.filter(g=>side?g[0]*side>most*.5:Math.abs(g[0])<.12);if(!own.length)continue
   const total=Math.max(2,Math.round(style.strands*share*(lamps.tail?1:side?.34:.8)))
   for(let k=0;k<total;k++){
    const g=own[Math.floor(rnd()*own.length)],reach=lamps.tail?.08:.025
    const x=g[0]+(rnd()*2-1)*reach,y=g[1]+(rnd()*2-1)*.03
    // Some strands only light up in a bend, so the tightest part of it is the densest.
    list.push({x,y:Math.max(.16,y),z:g[2]+.03,power:.35+.85*rnd()**1.4,life:.5+.6*rnd(),bend:k%3===2,warm:rnd(),core:k/total<style.cores,halo:k%3===0,far:k%2===0})
   }
  }
  return list
 }
 // tone writes the colour of a point: p its light, hot how orange it burns.
 const layer={
  halo:{width:()=>.7,least:.02,of:s=>s.halo,tone:(c,s,p)=>c.set(.2*p,.004*p,.002*p,1)},
  line:{width:s=>style.line*(.8+.4*s.warm),least:.0055,of:()=>true,tone:(c,s,p,hot)=>c.set(2*p,(.04+.2*hot*s.warm)*p,.015*p,1)},
  core:{width:()=>style.core,least:.002,of:s=>s.core,tone:(c,s,p,hot)=>c.set(2.6*p*hot,1.15*p*hot*hot,.45*p*hot*hot,1)}
 }
 function system(kind,list,car){
  const L=layer[kind]
  const s=new ParticleSystem({looping:false,duration:1e9,worldSpace:true,startLife:new ConstantValue(1e9),startSpeed:new ConstantValue(0),startSize:new ConstantValue(1),
   startColor:new ConstantColor(new Vector4(1,1,1,1)),emissionOverTime:new ConstantValue(0),emissionBursts:[{time:0,count:new ConstantValue(list.length),cycle:1,interval:1,probability:1}],
   shape:new PointEmitter(),material:mats[kind],renderMode:RenderMode.Trail,rendererEmitterSettings:{startLength:new ConstantValue(400),followLocalOrigin:false}})
  let given=0
  s.addBehavior({type:'LampTrail',initialize(p){p.strand=list[given++%list.length]},reset(){},frameUpdate(){},
   update(p){
    const q=p.strand,now=car.now,line=p.previous
    p.position.set(car.x+q.x*car.c-q.z*car.s,q.y+.04,car.z+q.x*car.s+q.z*car.c)
    // A distant car keeps every second line.
    if(car.far&&!q.far){line.clear();return}
    // One point every metre or two is enough. The newest point always sits on the lamp and only stays once the car has moved on.
    const end=line.back(),base=line.tail?.prev?.data
    if(end&&base){const dx=end.position.x-base.position.x,dz=end.position.z-base.position.z;if(dx*dx+dz*dz<car.gap*car.gap)line.pop()}
    while(line.head&&clock-(line.head.data.born??clock)>(line.head.data.keep??1))line.dequeue()
    const wide=L.width(q),thin=L.least*car.small
    // Points already drawn: they keep the brightness they were born with and fade from there.
    for(let node=line.head;node;node=node.next){
     const o=node.data;if(o.born===undefined){o.born=clock;o.light=p.light??0;o.hot=p.heat??0;o.keep=p.keep}
     const left=Math.max(0,1-(clock-o.born)/o.keep)
     L.tone(o.color,q,left*left*(3-2*left)*o.light,Math.min(1,o.hot*(.35+.65*left)))
     const dx=o.position.x-car.eye.x,dz=o.position.z-car.eye.z
     o.size=Math.max(wide,thin*Math.sqrt(dx*dx+dz*dz))
    }
    p.light=now.light*q.power*(q.bend?now.bend:1);p.heat=now.hot;p.keep=now.life*q.life
    L.tone(p.color,q,p.light,p.heat)
    p.size.x=Math.max(wide,thin*Math.hypot(car.x-car.eye.x,car.z-car.eye.z))
   }})
  scene.add(s.emitter);batch.addSystem(s);return s
 }
 return {batch,
  attach(rig,b){
   const list=strands(rig.id,b.i+1);if(!list.length)return
   const car={x:b.x,z:b.z,s:0,c:1,eye:{x:b.x,z:b.z},now:{light:0,hot:0,bend:0,life:1},a:b.a,turn:0,gap:1,far:false,small:1,systems:[]}
   for(const kind of ['halo','line','core']){const own=list.filter(layer[kind].of);if(own.length)car.systems.push(system(kind,own,car))}
   cars.set(b.i,car)
  },
  update(all,dt,player,reach,night){
   batch.visible=night
   if(!dt||!night)return
   clock+=dt
   const near=all.filter(b=>cars.has(b.i)).sort((p,q)=>Math.hypot(p.x-player.x,p.z-player.z)-Math.hypot(q.x-player.x,q.z-player.z)).slice(0,mobileWeather?2:6)
   for(const b of all){
    const car=cars.get(b.i);if(!car)continue
    const away=Math.hypot(b.x-player.x,b.z-player.z),on=near.includes(b)&&away<reach&&!b.time
    car.far=away>(car.far?50:60);car.small=innerWidth<900?1.6:1
    // Put somewhere else (reset, new race): never draw a line across the map.
    const jump=Math.hypot(b.x-car.x,b.z-car.z)>12
    for(const s of car.systems){s.paused=!on;if(jump||!on)for(let i=0;i<s.particleNum;i++)s.particles[i].previous.clear()}
    const v=Math.hypot(b.vx??0,b.vz??0)||Math.abs(b.v||0)
    let turn=b.a-car.a;turn=Math.abs(Math.atan2(Math.sin(turn),Math.cos(turn)))/dt;car.turn+=(Math.min(1.5,turn)-car.turn)*(1-Math.exp(-dt*5));car.a=b.a
    const bend=Math.min(1,car.turn/.55),go=T.MathUtils.smoothstep(v,5,16)
    Object.assign(car,{x:b.x,z:b.z,s:Math.sin(b.a),c:Math.cos(b.a)});car.eye.x=player.x-Math.sin(player.a)*7;car.eye.z=player.z+Math.cos(player.a)*7
    car.gap=Math.min(2,Math.max(.4,v*.035))
    Object.assign(car.now,{light:go*(b.brake?1.75:.8)*(1+.55*bend)*(b.boost?1.2:1),hot:Math.min(1,.45+.45*bend+(b.brake?.4:0)+(b.boost?.2:0)),bend:.12+.88*bend,life:style.life*(.6+.4*Math.min(1,v/55)+(b.boost?.35:0))})
   }
   batch.update(Math.min(dt,.05))
   for(const o of batch.children)o.frustumCulled=false
  },
  reset(){for(const {systems} of cars.values())for(const s of systems){s.emitter.removeFromParent();batch.deleteSystem(s)}cars.clear()},
  dispose(){this.reset();scene.remove(batch);for(const o of Object.values(mats))o.dispose()}
 }
}
