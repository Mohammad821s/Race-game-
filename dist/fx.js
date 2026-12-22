// Tyre marks, tyre smoke, exhaust flames (exhaust.js) and light trails for the WebGL race view.
import * as T from 'three'

const MARKS=6000,SMOKE=1400
// Smoke is a white-grey, never beige (measured footage: docs/reference-motion.md).
export const SMOKE_DAY=0xd6d8dc,SMOKE_NIGHT=0x8c8f97

// Local car frame: -z is forward, +z rear. World = rotate by -a around Y.
function toWorld(b,lx,lz){
 const c=Math.cos(b.a),s=Math.sin(b.a)
 return {x:b.x+lx*c-lz*s,z:b.z+lx*s+lz*c}
}

function skidLayer(scene){
 const pos=new Float32Array(MARKS*4*3),alpha=new Float32Array(MARKS*4),born=new Float32Array(MARKS*4),index=new Uint32Array(MARKS*6)
 for(let i=0;i<MARKS;i++){const k=i*4;index.set([k,k+1,k+2,k+2,k+1,k+3],i*6)}
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage))
 g.setAttribute('alpha',new T.BufferAttribute(alpha,1).setUsage(T.DynamicDrawUsage))
 g.setAttribute('born',new T.BufferAttribute(born,1).setUsage(T.DynamicDrawUsage))
 g.setIndex(new T.BufferAttribute(index,1))
 g.boundingSphere=new T.Sphere(new T.Vector3(),1e6)
 const now={value:0}
 const m=new T.ShaderMaterial({
  transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
  uniforms:{tint:{value:new T.Color(0x0b0a0c)},now},
  // Marks stay dark for 10 s, then fade away over 20 s.
  vertexShader:'attribute float alpha,born;uniform float now;varying float vA;varying vec2 vP;void main(){vA=alpha*clamp(1.-(now-born-10.)/20.,0.,1.);vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  // Rubber is laid unevenly: a fine tread grain breaks up the stripe.
  fragmentShader:'uniform vec3 tint;varying float vA;varying vec2 vP;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}void main(){float g=.72+.28*h(floor(vP*18.));gl_FragColor=vec4(tint,vA*g);}'
 })
 const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=2;mesh.visible=false;scene.add(mesh)
 // Only the marks laid so far are drawn, and none once the last has faded.
 let next=0,laid=0,latest=-1e9
 function quad(a,b,w,o){
  const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1,nx=-dz/l*w,nz=dx/l*w,k=next*4,y=(x,z)=>.03+mode.ground(x,z)
  pos.set([a.x-nx,y(a.x-nx,a.z-nz),a.z-nz,a.x+nx,y(a.x+nx,a.z+nz),a.z+nz,b.x-nx,y(b.x-nx,b.z-nz),b.z-nz,b.x+nx,y(b.x+nx,b.z+nz),b.z+nz],k*3)
  alpha.set([o,o,o,o],k);born.fill(now.value,k,k+4)
  g.attributes.position.addUpdateRange(k*3,12);g.attributes.alpha.addUpdateRange(k,4);g.attributes.born.addUpdateRange(k,4)
  g.attributes.position.needsUpdate=g.attributes.alpha.needsUpdate=g.attributes.born.needsUpdate=true
  next=(next+1)%MARKS;laid=Math.max(laid,k/4+1);latest=now.value;g.setDrawRange(0,laid*6);mesh.visible=true
 }
 return {mesh,quad,time(t){now.value=t;if(t-latest>30)mesh.visible=false},clear(){alpha.fill(0);g.attributes.alpha.needsUpdate=true;laid=next=0;latest=-1e9;mesh.visible=false}}
}

// Tyre smoke: thin puffs from the four Kenney smoke sprites (CC0) that leave each spinning tyre,
// trail behind it and fade within one or two seconds. Puffs near the camera thin out, so the cloud
// never hides the car or the screen.
function smokeLayer(scene){
 const pos=new Float32Array(SMOKE*3),size=new Float32Array(SMOKE),life=new Float32Array(SMOKE),vel=new Float32Array(SMOKE*3),age=new Float32Array(SMOKE),span=new Float32Array(SMOKE)
 const look=new Float32Array(SMOKE*2),start=new Float32Array(SMOKE),grow=new Float32Array(SMOKE),power=new Float32Array(SMOKE)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage))
 g.setAttribute('size',new T.BufferAttribute(size,1).setUsage(T.DynamicDrawUsage))
 g.setAttribute('life',new T.BufferAttribute(life,1).setUsage(T.DynamicDrawUsage))
 g.setAttribute('look',new T.BufferAttribute(look,2).setUsage(T.DynamicDrawUsage))
 const map=new T.TextureLoader().load('smoke.webp')
 const m=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{scale:{value:500},shade:{value:new T.Color(SMOKE_DAY)},map:{value:map}},
  vertexShader:`attribute float size,life;attribute vec2 look;uniform float scale;varying float vL;varying vec2 vLook;
  void main(){vec4 mv=modelViewMatrix*vec4(position,1.);float d=-mv.z;
  vL=life*smoothstep(2.5,7.,d);vLook=look;
  gl_PointSize=life>0.?min(size*scale/d,scale*.28):0.;gl_Position=projectionMatrix*mv;}`,
  // look.x picks one of four sprites, look.y turns it.
  fragmentShader:`uniform vec3 shade;uniform sampler2D map;varying float vL;varying vec2 vLook;
  void main(){vec2 q=gl_PointCoord-.5;float c=cos(vLook.y),s=sin(vLook.y);q=vec2(c*q.x-s*q.y,s*q.x+c*q.y)+.5;
  if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)discard;
  vec2 tile=vec2(mod(vLook.x,2.),floor(vLook.x/2.));vec4 t=texture2D(map,(tile+q)*.5);
  float a=t.a*vL;if(a<.004)discard;
  gl_FragColor=vec4(shade*(.78+.3*t.r),a);}`
 })
 const pts=new T.Points(g,m);pts.frustumCulled=false;pts.renderOrder=3;pts.visible=false;scene.add(pts)
 // reach: puffs up to here may be alive. Nothing is drawn or sent to the graphics card beyond it, or while there is no smoke.
 let next=0,reach=0
 // x, z: tyre contact; vx, vz: start velocity; strength 0-1.
 function emit(x,z,vx,vz,strength,big){
  const i=next;next=(next+1)%SMOKE;reach=Math.max(reach,i+1)
  pos.set([x+(Math.random()-.5)*.25,.18+Math.random()*.2+mode.ground(x,z),z+(Math.random()-.5)*.25],i*3)
  vel.set([vx+(Math.random()-.5)*.8,.25+Math.random()*.5+.4*big,vz+(Math.random()-.5)*.8],i*3)
  look.set([Math.floor(Math.random()*4),Math.random()*6.283],i*2)
  age[i]=0;span[i]=.9+Math.random()*.6+1.1*strength*big;start[i]=.35+.25*Math.random();grow[i]=1.1+1.6*strength+1.4*big
  power[i]=.16+.2*strength;size[i]=start[i];life[i]=power[i]
 }
 function step(dt){
  let alive=0
  for(let i=0;i<reach;i++){
   if(life[i]<=0)continue
   age[i]+=dt
   const t=age[i]/span[i]
   if(t>=1){life[i]=0;continue}
   pos[i*3]+=vel[i*3]*dt;pos[i*3+1]+=vel[i*3+1]*dt;pos[i*3+2]+=vel[i*3+2]*dt
   const drag=Math.exp(-dt*1.8);vel[i*3]*=drag;vel[i*3+2]*=drag;vel[i*3+1]*=Math.exp(-dt*.6)
   size[i]=start[i]+grow[i]*Math.sqrt(t)
   life[i]=power[i]*Math.min(1,t*6)*(1-t)*(1-t);alive=i+1
  }
  reach=alive
 }
 // After the new puffs of this frame: what the graphics card needs of them.
 function send(){
  pts.visible=reach>0;if(!reach)return
  g.setDrawRange(0,reach)
  for(const k of ['position','size','life','look']){const a=g.attributes[k];a.clearUpdateRanges();a.addUpdateRange(0,reach*a.itemSize);a.needsUpdate=true}
 }
 return {pts,emit,step,send,clear(){life.fill(0);reach=0;pts.visible=false},dispose(){map.dispose()}}
}

import {createLightTrails} from './lighttrails.js'
import {createExhaust} from './exhaust.js'
import {beams} from './lamps.js'
import * as mode from './mode.js'
import {mobileWeather,forecast} from './weather.js'
import {createSpray} from './spray.js'
import {tyreTracks,createTrails} from './wake.js'
export function createFx(scene,day){
 const streaks=createLightTrails(scene),exhaust=createExhaust()
 // Nothing here is built until the first wet race.
 const tracks=tyreTracks()
 let spray,trails,rolled=[]
 const skid=skidLayer(scene),smoke=smokeLayer(scene)
 smoke.pts.material.uniforms.shade.value.set(day?SMOKE_DAY:SMOKE_NIGHT)
 const state=new Map()
 function attach(rig,b){
  state.set(b.i,{left:null,right:null,marks:[null,null,null,null],still:[0,0,0,0],owe:[0,0,0,0],heat:0,tyres:tyresOf(b)})
  exhaust.attach(rig,b)
  streaks.attach(rig,b);tracks.attach(b)
 }
 // Where this car's own tyres stand (axles.js): front left, front right, rear left, rear right as {x, z, wide}. Marks and
 // smoke start there. The handling keeps its simple wheelbase, and a car without measured wheels uses that one here too.
 function tyresOf(b){
  const wheels=b.car?.wheels??[],pick=(side,end)=>wheels.find(w=>w.position.x*side>0&&w.position.z*end>0)
  const four=[pick(-1,-1),pick(1,-1),pick(-1,1),pick(1,1)]
  return four.every(Boolean)?four.map(w=>({x:w.position.x,z:w.position.z,wide:Math.min(.17,Math.max(.12,w.userData.width*.42))})):null
 }
 // Burnouts, donuts and drifts (slide.js): every tyre that slips hard marks the road; only driven
 // tyres that spin make smoke, after a moment to heat up. A wet road gives little smoke and faint marks.
 function slide(b,s,dt,near){
  const g=b.rig,front=g.lay.front,wet=forecast.rain>0
  const fx=Math.sin(b.a),fz=-Math.cos(b.a),moving=Math.hypot(b.vx,b.vz)
  s.heat=Math.max(0,Math.min(1,s.heat+dt*(b.spin>.3?1.3:-.8)))
  for(let i=0;i<4;i++){
   const tyre=s.tyres?.[i],wide=tyre?.wide??.15,w=tyre?toWorld(b,tyre.x,tyre.z):toWorld(b,i%2?g.half:-g.half,i<2?-g.a:g.b),slip=b.tyreSlip[i]
   if(near&&!b.time&&slip>2.2){
    const last=s.marks[i],o=Math.min(.85,.25+.05*slip)*(wet?.3:1)
    if(last&&Math.hypot(w.x-last.x,w.z-last.z)>.22){skid.quad(last,w,wide,o);s.marks[i]=w;s.still[i]=0}
    else if(!last)s.marks[i]=w
    else if((s.still[i]+=dt)>.15){
     // Spinning on the spot: rubber builds up under the tyre.
     skid.quad({x:w.x-fx*.25,z:w.z-fz*.25},{x:w.x+fx*.25,z:w.z+fz*.25},wide+.01,.08*(wet?.3:1));s.still[i]=0
    }
   }else{s.marks[i]=null;s.still[i]=0}
   const driven=i<2?front>0:front<1
   if(!near||!driven||slip<3||b.spin<.15){s.owe[i]=0;continue}
   const strength=Math.min(1,(slip-3)/14)*s.heat*(wet?.15:1),big=Math.max(0,1-moving/8)
   // Off the tread and backwards; the car drags the air along a little.
   const back=Math.min(5,slip*.22)
   for(s.owe[i]+=dt*(20+75*strength)*Math.min(1,strength*4);s.owe[i]>=1;s.owe[i]--)
    smoke.emit(w.x,w.z,b.vx*.55-fx*back,b.vz*.55-fz*back,strength,big)
  }
  s.left=s.right=null
 }
 function update(all,dt,time,player,reach){
  smoke.step(dt);skid.time(time)
  for(const b of all){
   const s=state.get(b.i);if(!s)continue
   const near=Math.hypot(b.x-player.x,b.z-player.z)<reach
   if(b.sm&&b.rig&&b.tyreSlip){slide(b,s,dt,near);continue}
   s.marks.fill(null);s.heat=Math.max(0,s.heat-dt*.8)
   // Tyre marks follow the rear wheels while the tyres slide.
   const marking=near&&!b.time&&(b.slip>.32||b.burn>.35)
   for(const side of ['left','right']){
    const tyre=s.tyres?.[side==='left'?2:3],w=tyre?toWorld(b,tyre.x,tyre.z):toWorld(b,side==='left'?-.82:.82,b.h-.78)
    if(marking){
     const last=s[side]
     if(last&&Math.hypot(w.x-last.x,w.z-last.z)>.22){skid.quad(last,w,tyre?.wide??.15,Math.min(.85,.3+.65*Math.max(b.slip,b.burn)));s[side]=w}
     else if(!last)s[side]=w
    }else s[side]=null
   }
  }
  smoke.send()
  exhaust.update(all,dt,time,player,Math.min(reach,mobileWeather?35:60),!mode.day)
  // The brightest burst also lights the road behind its car.
  const pop=mode.day?null:exhaust.brightest()
  if(pop){const b=all.find(q=>q.i===pop.i),w=toWorld(b,0,pop.back);beams.pop.value.set(w.x,w.z,pop.light*.9,0);beams.popTint.value.copy(pop.tint)}else beams.pop.value.z=0
  streaks.update(all,dt,player,reach,!mode.day)
 }
 // Wet road only. Returns this frame's tyre strips and landed drops for the wake field.
 function water(all,dt,player,tier,tone,simple){
  if(!tone.rain){spray&&(spray.group.visible=false);trails?.hide();return null}
  spray??=createSpray(scene);dt=Math.min(dt,.05)
  rolled=tracks.collect(all,dt,player,[45,60,80,100][tier]??60)
  spray.update(rolled,all,dt,player,tier,tone)
  if(simple){trails??=createTrails(scene);trails.update(rolled,dt,tone.ambient)}
  else trails?.hide()
  return {rolled,drops:spray.landed()}
 }
 return {
  streakBatch:streaks.batch,hidden:[skid.mesh,smoke.pts],
  attach,update,water,
  // Photo Mode's time of day. Returns the old tone, to put back.
  shade(tone){const c=smoke.pts.material.uniforms.shade.value,old=c.getHex();c.set(tone);return old},
  // Built ahead of the countdown so its shaders compile behind the loading ring.
  wetReady(simple){spray??=createSpray(scene);if(simple)trails??=createTrails(scene)},
  viewWater(player,h,fov){spray?.view(player,h,fov)},
  setScale(h,fov){smoke.pts.material.uniforms.scale.value=h/(2*Math.tan(fov*Math.PI/360))},
  takeEvents(){return exhaust.takeEvents()},
  trailsNight(on){streaks.night(on)},
  reset(){streaks.reset();tracks.clear();spray?.reset();trails?.clear();exhaust.reset();state.clear();skid.clear();smoke.clear()},
  dispose(){streaks.dispose();spray?.dispose();trails?.dispose();skid.mesh.geometry.dispose();skid.mesh.material.dispose();smoke.pts.geometry.dispose();smoke.pts.material.dispose();smoke.dispose();exhaust.dispose()}
 }
}
