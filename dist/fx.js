// Tyre marks, tyre smoke and exhaust flames for the WebGL race view.
// The exhaust flame adapts the shock-cell jet emission model from glsl-studies
// (volumes/19_shock_cells, MIT, tour/shader-license.txt) to a pair of crossed cards.
import * as T from 'three'
import {transmission} from './motor.js'

const MARKS=6000,SMOKE=900

// Local car frame: -z is forward, +z rear. World = rotate by -a around Y.
function toWorld(b,lx,lz){
 const c=Math.cos(b.a),s=Math.sin(b.a)
 return {x:b.x+lx*c-lz*s,z:b.z+lx*s+lz*c}
}

function skidLayer(scene){
 const pos=new Float32Array(MARKS*4*3),alpha=new Float32Array(MARKS*4),index=new Uint32Array(MARKS*6)
 for(let i=0;i<MARKS;i++){const k=i*4;index.set([k,k+1,k+2,k+2,k+1,k+3],i*6)}
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage))
 g.setAttribute('alpha',new T.BufferAttribute(alpha,1).setUsage(T.DynamicDrawUsage))
 g.setIndex(new T.BufferAttribute(index,1))
 g.boundingSphere=new T.Sphere(new T.Vector3(),1e6)
 const m=new T.ShaderMaterial({
  transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
  uniforms:{tint:{value:new T.Color(0x0b0a0c)}},
  vertexShader:'attribute float alpha;varying float vA;varying vec2 vP;void main(){vA=alpha;vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  // Rubber is laid unevenly: a fine tread grain breaks up the stripe.
  fragmentShader:'uniform vec3 tint;varying float vA;varying vec2 vP;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}void main(){float g=.72+.28*h(floor(vP*18.));gl_FragColor=vec4(tint,vA*g);}'
 })
 const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=2;scene.add(mesh)
 let next=0
 function quad(a,b,w,o){
  const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1,nx=-dz/l*w,nz=dx/l*w,k=next*4
  pos.set([a.x-nx,.03,a.z-nz,a.x+nx,.03,a.z+nz,b.x-nx,.03,b.z-nz,b.x+nx,.03,b.z+nz],k*3)
  alpha.set([o,o,o,o],k)
  g.attributes.position.addUpdateRange(k*3,12);g.attributes.alpha.addUpdateRange(k,4)
  g.attributes.position.needsUpdate=g.attributes.alpha.needsUpdate=true
  next=(next+1)%MARKS
 }
 return {mesh,quad,clear(){alpha.fill(0);g.attributes.alpha.needsUpdate=true}}
}

function smokeLayer(scene){
 const pos=new Float32Array(SMOKE*3),size=new Float32Array(SMOKE),life=new Float32Array(SMOKE),vel=new Float32Array(SMOKE*3),age=new Float32Array(SMOKE),span=new Float32Array(SMOKE)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage))
 g.setAttribute('size',new T.BufferAttribute(size,1).setUsage(T.DynamicDrawUsage))
 g.setAttribute('life',new T.BufferAttribute(life,1).setUsage(T.DynamicDrawUsage))
 const m=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{scale:{value:500},shade:{value:new T.Color(0xd9d6d2)}},
  vertexShader:'attribute float size,life;uniform float scale;varying float vL;varying vec2 vS;void main(){vL=life;vS=position.xz;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=life>0.?size*scale/-mv.z:0.;gl_Position=projectionMatrix*mv;}',
  // Billowed puff: two octaves of value noise erode a soft disc.
  fragmentShader:`uniform vec3 shade;varying float vL;varying vec2 vS;
  float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  void main(){vec2 q=gl_PointCoord-.5;float r=length(q)*2.;if(r>1.)discard;
  float b=.6*n(q*4.+vS)+.4*n(q*9.-vS);
  float a=smoothstep(1.,.25,r+.35*(b-.5))*vL*.55;
  gl_FragColor=vec4(shade*(.82+.25*b),a);}`
 })
 const pts=new T.Points(g,m);pts.frustumCulled=false;pts.renderOrder=3;scene.add(pts)
 let next=0
 function emit(x,z,vx,vz,strength){
  const i=next;next=(next+1)%SMOKE
  pos.set([x+(Math.random()-.5)*.5,.35,z+(Math.random()-.5)*.5],i*3)
  vel.set([vx*.18+(Math.random()-.5)*1.4,.9+Math.random()*.9,vz*.18+(Math.random()-.5)*1.4],i*3)
  age[i]=0;span[i]=1.6+Math.random()*1.4+strength;size[i]=1.2;life[i]=Math.min(1,.4+strength)
 }
 function step(dt){
  for(let i=0;i<SMOKE;i++){
   if(life[i]<=0)continue
   age[i]+=dt
   const t=age[i]/span[i]
   if(t>=1){life[i]=0;continue}
   pos[i*3]+=vel[i*3]*dt;pos[i*3+1]+=vel[i*3+1]*dt;pos[i*3+2]+=vel[i*3+2]*dt
   vel[i*3]*=1-dt*.9;vel[i*3+2]*=1-dt*.9;vel[i*3+1]*=1-dt*.4
   size[i]=1.2+t*6.5
   life[i]=Math.min(life[i],(1-t)*(1-t)*1.1)
  }
  g.attributes.position.needsUpdate=g.attributes.size.needsUpdate=g.attributes.life.needsUpdate=true
 }
 return {pts,emit,step,clear(){life.fill(0);g.attributes.life.needsUpdate=true}}
}

const flameShader={
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform float uTime,uPower,uSeed;varying vec2 vUv;
 // Lattice hash and value noise after glsl-studies volumes common code.
 float lattice(vec3 c){uvec3 u=uvec3(ivec3(c)+ivec3(4096));uint h=u.x*1597334677u+u.y*3812015801u+u.z*2798796415u;h=(h^(h>>16u))*2246822519u;return float((h^(h>>13u))>>8u)/16777216.;}
 float grain(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  vec4 a=vec4(lattice(i),lattice(i+vec3(0,1,0)),lattice(i+vec3(0,0,1)),lattice(i+vec3(0,1,1)));i.x+=1.;
  vec4 b=vec4(lattice(i),lattice(i+vec3(0,1,0)),lattice(i+vec3(0,0,1)),lattice(i+vec3(0,1,1)));
  vec4 v=mix(a,b,f.x);return mix(mix(v.x,v.y,f.y),mix(v.z,v.w,f.y),f.z);}
 float billow(vec3 p){return .56*grain(p)+.29*grain(p*2.07+3.1)+.15*grain(p*4.19-2.8);}
 float G(float x){return exp(-x*x);}
 void main(){
  float x=vUv.y*2.6;                 // distance down the jet
  float r=abs(vUv.x-.5)*2.;          // radius across the card
  float t=uTime*14.+uSeed*9.;
  float w=billow(vec3(x*4.6-t,r*3.,uSeed*5.))-.5;
  float mixAge=smoothstep(.05,2.4,x);
  float R=r-w*(.1+.45*mixAge);
  // Shock cells: a damped train of compression diamonds along the jet.
  float cell=x*(1.+.112*x)/.5+w*.3*x;
  float f=fract(cell),focus=abs(f-.55);
  float decay=exp(-.9*x-.5*x*x);
  float jet=.36+.18*x+.06*sin(6.2831*f)*decay;
  float gas=1.-smoothstep(jet-.08,jet+.12,R);
  gas*=1.-smoothstep(1.2+1.2*uPower,2.6,x);
  float shock=G((R-mix(.04,.3,focus*1.8))/.09)*decay;
  float disk=G((f-.55)/.06)*G(R/.16)*decay;
  float heat=exp(-.75*x)*max(.15,1.+w*1.6);
  // Blue premixed cone at the pipe, then a rich orange-yellow plume with bright shock diamonds.
  float blue=1.-smoothstep(.0,.45,x);
  vec3 col=heat*(vec3(.35,.55,1.8)*blue+vec3(2.4,.95,.22)*(1.-blue)*(1.-.35*mixAge)+vec3(.9,.18,.04)*mixAge);
  col+=shock*vec3(2.8,1.6,.5)+disk*vec3(4.,2.6,.9);
  float a=clamp(gas*(.6+.5*heat)*uPower,0.,1.)*smoothstep(0.,.07,vUv.y)*smoothstep(1.,.75,r*1.4+.1);
  col=min(col,vec3(3.));
  gl_FragColor=vec4(col*a,a);
 }`
}

import {createNitro} from './nitro.js'
import {createLightTrails} from './lighttrails.js'
import * as mode from './mode.js'
import {createSpray} from './spray.js'
import {tyreTracks,createTrails} from './wake.js'
export function createFx(scene,day){
 const nitro=createNitro(scene)
 // Three looks to choose from: ?trails=fine, fire or layers.
 const pick=new URLSearchParams(location.search).get('trails'),streaks=pick?createLightTrails(scene,pick):null
 // Nothing here is built until the first wet race.
 const tracks=tyreTracks()
 let spray,trails,rolled=[]
 const skid=skidLayer(scene),smoke=smokeLayer(scene)
 smoke.pts.material.uniforms.shade.value.set(day?0xe7e5e0:0x9c9aa4)
 const state=new Map(),events=[]
 const flameMats=[]
 function attach(rig,b){
  // Twin tailpipes for road cars; one central rain-light pipe area for formula cars.
  const formula=(b.feel?.mass||1500)<900
  const pipes=formula?[[0,.62]]:[[-.42,.44],[.42,.44]]
  const mat=new T.ShaderMaterial({...flameShader,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
   uniforms:{uTime:{value:0},uPower:{value:0},uSeed:{value:Math.random()}}})
  flameMats.push(mat)
  const cards=[]
  for(const [x,y] of pipes)for(const roll of [0,Math.PI/2]){
   const card=new T.Mesh(new T.PlaneGeometry(.5,1.9),mat)
   card.rotation.set(Math.PI/2,0,0);card.rotateY(roll)
   card.position.set(x,y,b.h+.95);card.visible=false;rig.group.add(card);cards.push(card)
  }
  state.set(b.i,{cards,mat,left:null,right:null,throttle:false,gear:1,pop:0})
  nitro.attach(rig,b);streaks?.attach(rig,b);tracks.attach(b)
 }
 function update(all,dt,time,player,reach){
  smoke.step(dt)
  for(const b of all){
   const s=state.get(b.i);if(!s)continue
   const near=Math.hypot(b.x-player.x,b.z-player.z)<reach
   // Tyre marks follow the rear wheels while the tyres slide.
   const marking=near&&!b.time&&(b.slip>.32||b.burn>.35)
   for(const side of ['left','right']){
    const w=toWorld(b,side==='left'?-.82:.82,b.h-.78)
    if(marking){
     const last=s[side]
     if(last&&Math.hypot(w.x-last.x,w.z-last.z)>.22){skid.quad(last,w,.15,Math.min(.85,.3+.65*Math.max(b.slip,b.burn)));s[side]=w}
     else if(!last)s[side]=w
    }else s[side]=null
    if(near&&(b.burn>.3||b.slip>.45)){
     const strength=Math.max(b.burn,b.slip-.3)
     if(Math.random()<dt*(b.burn>.3?52:30)*strength)smoke.emit(w.x,w.z,b.vx,b.vz,strength)
    }
   }
   // Backfire on a lift at high revs and on each upshift; a steady flame under nitro.
   const kmh=Math.abs(b.v)*3.6,gear=transmission(kmh).gear
   // Real cars crackle on a sharp lift at high revs; an upshift only rarely spits a flame.
   if(s.throttle&&!b.throttle&&kmh>120&&!b.boost&&Math.random()<(b.i?.15:.4)){s.pop=.16+Math.random()*.14;events.push({type:'backfire',i:b.i,x:b.x,z:b.z})}
   else if(gear>s.gear&&gear>=3&&b.throttle&&Math.random()<(b.i?.06:.2)){s.pop=.1+Math.random()*.08;events.push({type:'shift',i:b.i,x:b.x,z:b.z})}
   s.throttle=b.throttle;s.gear=gear
   s.pop=Math.max(0,s.pop-dt)
   // Nitro is drawn by the particle exhaust; these cards are only for backfire pops.
   const power=s.pop>0&&!b.boost?Math.min(1,s.pop*7):0
   s.mat.uniforms.uPower.value=power;s.mat.uniforms.uTime.value=time%120
   for(const c of s.cards)c.visible=near&&power>.01
  }
  nitro.update(all,dt,player,reach)
  streaks?.update(all,dt,player,reach,!mode.day)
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
  nitroBatch:nitro.batch,streakBatch:streaks?.batch,
  attach,update,water,
  // Photo Mode's time of day. Returns the old tone, to put back.
  shade(tone){const c=smoke.pts.material.uniforms.shade.value,old=c.getHex();c.set(tone);return old},
  // Built ahead of the countdown so its shaders compile behind the loading ring.
  wetReady(simple){spray??=createSpray(scene);if(simple)trails??=createTrails(scene)},
  viewWater(player,h,fov){spray?.view(player,h,fov)},
  setScale(h,fov){smoke.pts.material.uniforms.scale.value=h/(2*Math.tan(fov*Math.PI/360))},
  takeEvents(){return events.splice(0)},
  reset(){nitro.reset();streaks?.reset();tracks.clear();spray?.reset();trails?.clear();state.clear();flameMats.length=0;skid.clear();smoke.clear();events.length=0},
  dispose(){nitro.dispose();streaks?.dispose();spray?.dispose();trails?.dispose();skid.mesh.geometry.dispose();skid.mesh.material.dispose();smoke.pts.geometry.dispose();smoke.pts.material.dispose();for(const m of flameMats)m.dispose()}
 }
}
