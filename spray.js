import * as T from 'three'
import {forecast,puddleDepth,mobileWeather} from './weather.js'
import {cars} from './cars.js'
import {lampsOf} from './lamps.js'
import {ground} from './mode.js'

// Water thrown by the tyres, in three layers that share one light model:
//  1 droplets: streaks stretched along their speed across the screen, under gravity;
//  2 sheets: a thin skin of water per tyre, sideways at the front and a tail at the rear;
//  3 mist: a few large, slow, faint puffs.
// Landed droplets are handed to the wake field, which marks the road (idea after Pavel
// Zagrebelny's article on Spintires: MudRunner, no code from it).
const light=`
 uniform vec3 ambient,sunTone,sunDir;uniform vec4 lamps[4];uniform float night,floorY,braking[4],heads[4];
 vec3 lit(vec3 p){
  vec3 eye=normalize(p-cameraPosition);
  // Water is brightest against the light.
  vec3 c=ambient+sunTone*(.05+.42*pow(max(dot(eye,sunDir),0.),5.));
  for(int i=0;i<4;i++){
   if(lamps[i].z==0.&&lamps[i].w==0.)continue;
   vec2 d=p.xz-lamps[i].xy;
   float ahead=dot(d,vec2(lamps[i].z,-lamps[i].w)),side=abs(dot(d,vec2(lamps[i].w,lamps[i].z)));
   if(ahead>1.4)c+=heads[i]*vec3(1.,.94,.82)*(.12+night)*1.5*exp(-ahead*.13)*smoothstep(1.,.2,side/(ahead*.55+1.1))*smoothstep(3.,.6,p.y-floorY);
   float back=-ahead-2.2;
   if(back>-.5)c+=vec3(1.,.07,.05)*(.12+night)*braking[i]*exp(-back*.75-side*side*.28)*.55;
  }
  return c;
 }`
const noise=`
 float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}`
const ROWS=22,TYRES=24
const rnd=(a,b)=>a+Math.random()*(b-a)

export function createSpray(scene){
 const DROPS=mobileWeather?320:2600,MISTS=mobileWeather?18:90
 const shared={ambient:{value:new T.Color()},sunTone:{value:new T.Color()},sunDir:{value:new T.Vector3(0,1,0)},
  lamps:{value:Array.from({length:4},()=>new T.Vector4())},braking:{value:[1,1,1,1]},heads:{value:[1,1,1,1]},night:{value:0},floorY:{value:0},now:{value:0},
  ride:{value:new T.Vector3()},pixel:{value:.0012}}
 const group=new T.Group();scene.add(group)
 const instanced=(count,fields,base,index)=>{
  const g=new T.InstancedBufferGeometry(),out={}
  g.setAttribute('position',new T.Float32BufferAttribute(base,3));g.setIndex(index)
  for(const [k,s] of Object.entries(fields)){out[k]=new T.InstancedBufferAttribute(new Float32Array(count*s),s).setUsage(T.DynamicDrawUsage);g.setAttribute(k,out[k])}
  g.instanceCount=0
  return [g,out]
 }
 const add=(g,vertexShader,fragmentShader,order,extra={})=>{
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{...shared,...extra},vertexShader,
   fragmentShader:fragmentShader.replace('END','#include <tonemapping_fragment>\n#include <colorspace_fragment>')})
  const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=order;group.add(mesh);return mesh
 }

 // ---- 1 droplets -------------------------------------------------------------
 const card=[-1,-1,0,1,-1,0,-1,1,0,1,1,0],two=[0,1,2,2,1,3]
 const [dropGeo,drop]=instanced(DROPS,{spot:4,rate:4},card,two)
 const dropMesh=add(dropGeo,`attribute vec4 spot,rate;uniform vec3 ride;uniform float pixel;varying vec2 q;varying vec3 tone;varying float power;
  ${light}
  void main(){
   vec3 p=spot.xyz,eye=p-cameraPosition;float far=length(eye);
   // The camera travels with the car, so a drop smears along its speed relative to the car.
   vec3 rush=rate.xyz-ride;
   vec3 along=rush*.0125;float len=length(along);
   along=len>.34?along*.34/len:along;
   vec3 across=cross(along,eye);across=length(across)>1e-5?normalize(across):vec3(1.,0.,0.);
   // Never thinner than a pixel: fade instead, so distant spray does not sparkle.
   float wide=max(spot.w,pixel*far);
   power=rate.w*min(1.,spot.w/wide*1.25);
   vec3 end=normalize(along+vec3(0.,1e-4,0.))*spot.w*1.5;
   p+=across*wide*position.x+(along+end)*position.y;
   q=position.xy;tone=lit(spot.xyz);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,`varying vec2 q;varying vec3 tone;varying float power;
  void main(){
   // A tapered thread with a bright spine, pointed at both ends.
   float half_=1.-q.y*q.y;half_*=.55+.45*q.y*.5+.2;
   float edge=1.-smoothstep(.35,1.,abs(q.x)/max(.02,half_));
   float spine=1.-smoothstep(0.,.5,abs(q.x-.15)/max(.02,half_));
   gl_FragColor=vec4(tone*(.75+spine*.75),edge*power);
   END
  }`,5)
 const floor=new Float32Array(DROPS),px=new Float32Array(DROPS*3),pv=new Float32Array(DROPS*3),life=new Float32Array(DROPS),size=new Float32Array(DROPS),span=new Float32Array(DROPS)
 let nextDrop=0
 function droplet(x,y,z,vx,vy,vz,s){
  const i=nextDrop;nextDrop=(nextDrop+1)%DROPS
  px.set([x,y+(floor[i]=ground(x,z)),z],i*3);pv.set([vx,vy,vz],i*3);size[i]=s;life[i]=span[i]=rnd(.35,1.15)
 }

 // ---- 2 sheets ---------------------------------------------------------------
 const cols=5,grid=[],faces=[]
 for(let j=0;j<=cols;j++)for(const u of [0,1])grid.push(u,j/cols,0)
 for(let j=0;j<cols;j++){const k=j*2;faces.push(k,k+1,k+2,k+2,k+1,k+3)}
 const [sheetGeo,sheet]=instanced(ROWS*TYRES,{a0:4,a1:4,b0:4,b1:4,run:2},grid,faces)
 const sheetMesh=add(sheetGeo,`attribute vec4 a0,a1,b0,b1;attribute vec2 run;uniform float now;varying vec2 q;varying vec3 tone;varying float age,power;
  ${light}
  vec3 fly(vec4 o,vec4 v,float up,float t){
   // Water low in the sheet leaves slower and flatter. Air drag bends the top back.
   float slide=(1.-exp(-2.1*t))/2.1;
   vec3 p=o.xyz+vec3(v.x,0.,v.z)*slide*mix(.3,1.,up);
   p.y+=v.y*mix(.12,1.,up)*t-4.6*t*t;return p;
  }
  void main(){
   float ta=now-a0.w,tb=now-b0.w,u=position.x,up=position.y;
   age=clamp(mix(ta,tb,u)/.46,0.,1.);power=mix(a1.w,b1.w,u);
   vec3 p=mix(fly(a0,a1,up,ta),fly(b0,b1,up,tb),u);
   p.y=max(p.y,mix(a0.y,b0.y,u)-.005);q=vec2(mix(run.x,run.y,u),up);tone=lit(p);
   if(age>=1.||a1.w+b1.w<.01)p.y=-50.;
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,`varying vec2 q;varying vec3 tone;varying float age,power;
  ${noise}
  void main(){
   // The skin tears from the top into threads that follow the throw, then breaks up with age.
   float thread=n(vec2(q.x*3.1,q.y*1.1+3.))*.34+n(vec2(q.x*11.,q.y*2.6))*.36+n(vec2(q.x*31.,q.y*7.))*.3;
   float torn=.08+.34*q.y*q.y+.4*age;
   float skin=smoothstep(torn,torn+.42,thread);
   float rim=smoothstep(.52,.8,n(vec2(q.x*24.,q.y*3.2+7.)))*skin;
   float a=(skin*.5+rim*.3)*power*(1.-age)*smoothstep(0.,.08,age)*(1.-smoothstep(.45,1.,q.y));
   gl_FragColor=vec4(tone*(.7+rim*.5+.2*thread),a);
   END
  }`,4)
 const slots=new Map()
 function row(t,now,strength,vx,vy,vz){
  let s=slots.get(t.key)
  if(!s){if(slots.size>=TYRES)return;slots.set(t.key,s={base:slots.size*ROWS,n:0,run:0,last:null})}
  const old=s.last,fresh={o:[t.x,.02+ground(t.x,t.z),t.z,now],v:[vx,vy,vz,strength]}
  if(old&&now-old.o[3]<.022)return
  s.last=fresh
  if(!old||now-old.o[3]>.14||Math.hypot(t.x-old.o[0],t.z-old.o[2])>9||old.v[3]+strength<.01)return
  const k=s.base+s.n;s.n=(s.n+1)%ROWS
  const run=s.run;s.run+=Math.min(1.2,Math.hypot(t.x-old.o[0],t.z-old.o[2]))
  sheet.a0.set(old.o,k*4);sheet.a1.set(old.v,k*4);sheet.b0.set(fresh.o,k*4);sheet.b1.set(fresh.v,k*4);sheet.run.set([run,s.run],k*2)
 }

 // ---- 3 mist -----------------------------------------------------------------
 const puff=new T.TextureLoader().load('tour/tex/mist.webp')
 const [mistGeo,mist]=instanced(MISTS,{spot:4,look:3},card,two)
 const mistMesh=add(mistGeo,`attribute vec4 spot;attribute vec3 look;varying vec2 q,r;varying vec3 tone;varying float power,y;
  ${light}
  void main(){
   vec3 eye=spot.xyz-cameraPosition;
   vec3 right=normalize(cross(eye,vec3(0.,1.,0.))),up=normalize(cross(right,eye));
   vec3 p=spot.xyz+(right*position.x*1.25+up*position.y*.8)*spot.w;
   y=p.y-look.z;power=look.x*smoothstep(1.6,4.5,length(eye));
   float c=cos(look.y),s=sin(look.y);q=mat2(c,s,-s,c)*position.xy*.5+.5;r=position.xy;tone=lit(spot.xyz);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,`uniform sampler2D puff;varying vec2 q,r;varying vec3 tone;varying float power,y;
  void main(){
   float a=texture2D(puff,q).r*texture2D(puff,q.yx*.7+.15).r*1.5+.22;
   a*=smoothstep(1.,.1,dot(r,r))*smoothstep(0.,.55,y)*power;
   gl_FragColor=vec4(tone*vec3(.86,.94,1.),a);
   END
  }`,4,{puff:{value:puff}})
 const ms=Array.from({length:MISTS},()=>({life:0}))
 let nextMist=0,clock=0,spill=[]
 const owed=new Map(),entering=new Map(),flung=new Map()

 return {
  group,
  // Splashes of drops that reached the ground in the last update.
  landed(){const l=spill;spill=[];return l},
  update(tracks,all,dt,player,tier,tone){
   const wet=forecast.rain>0
   group.visible=wet
   if(!wet)return
   clock+=dt;shared.now.value=clock
   shared.ambient.value.copy(tone.ambient);shared.sunTone.value.copy(tone.sun);shared.sunDir.value.copy(tone.dir);shared.night.value=tone.night;shared.floorY.value=ground(player.x,player.z)
   const near=all.filter(b=>!b.time).sort((a,b)=>Math.hypot(a.x-player.x,a.z-player.z)-Math.hypot(b.x-player.x,b.z-player.z))
   for(let i=0;i<4;i++){const b=near[i],v=shared.lamps.value[i];b?v.set(b.x,b.z,Math.sin(b.a),Math.cos(b.a)):v.set(0,0,0,0);shared.braking.value[i]=b?.brake?2.4:tone.night;shared.heads.value[i]=Number(!!b&&!!lampsOf(cars[b.id][0]).head)}
   const scale=mobileWeather?.16:[.3,.55,.85,1][tier]??.55
   for(const t of tracks){
    const pace=Math.min(1.25,t.speed/45),v=Math.sign(t.b.v||0)*t.speed
    const fx=t.sn*v,fz=-t.cs*v,ox=t.cs*t.sign,oz=t.sn*t.sign
    // A tyre that has just met a puddle throws a short, bigger burst.
    let hit=entering.get(t.key)??{wet:false,left:0}
    if(t.depth>.1&&!hit.wet)hit.left=.17
    hit={wet:t.depth>.06,left:Math.max(0,hit.left-dt)};entering.set(t.key,hit)
    const burst=hit.left>0?1+1.5*hit.left/.17:1,q=Math.min(1,t.depth*1.7)*pace
    // Sheets
    const film=t.rear?forecast.rain*.2*pace:0,power=Math.min(1,(q*1.25+film)*(burst>1?1.25:1))
    if(pace>.06){
     const wobble=rnd(.9,1.1)
     if(t.rear)row(t,clock,power,fx*.66+ox*rnd(.2,1.2),(1.5+3.4*pace*wobble)*(.45+.55*Math.min(1,q*2))*Math.min(1.35,burst),fz*.66+oz*rnd(.2,1.2))
     else row(t,clock,power,fx*.62+ox*(2.2+5.2*pace)*wobble*Math.min(1.4,burst),(1+2.3*pace)*wobble*Math.min(1.5,burst),fz*.62+oz*(2.2+5.2*pace)*wobble*Math.min(1.4,burst))
    }
    // Droplets
    let due=(owed.get(t.key)??0)+dt*scale*(q*(t.rear?1100:800)*burst+(t.rear?190:24)*forecast.rain*pace)
    for(;due>=1;due--){
     const back=Math.random(),s=.0014+.0115*Math.random()**3.6
     const x=t.x0+(t.x-t.x0)*back+rnd(-.1,.1),z=t.z0+(t.z-t.z0)*back+rnd(-.1,.1)
     const kick=Math.sqrt(Math.random())
     if(t.rear){
      const keep=rnd(.4,.92),side=rnd(-1.4,2.1)*(.4+pace)
      droplet(x,rnd(.04,.4),z,fx*keep+ox*side,(1+5.2*pace)*kick*burst**.5,fz*keep+oz*side,s)
     }else{
      const keep=rnd(.35,.8),side=(1.2+7*pace)*kick*burst**.5
      droplet(x,rnd(.03,.16),z,fx*keep+ox*side,(.7+3.6*pace)*rnd(.25,1),fz*keep+oz*side,s)
     }
    }
    owed.set(t.key,due)
    // Mist
    if(t.rear&&tier>=0&&Math.random()<dt*(mobileWeather?3.5:[5,9,13,16][tier]??9)*pace*(forecast.rain*.75+q)){
     const m=ms[nextMist];nextMist=(nextMist+1)%MISTS
     Object.assign(m,{x:t.x+rnd(-.3,.3),y:rnd(.35,.7)+ground(t.x,t.z),floor:ground(t.x,t.z),z:t.z+rnd(-.3,.3),vx:fx*.42+ox*rnd(0,1.6),vy:rnd(.5,1.5),vz:fz*.42+oz*rnd(0,1.6),
      life:1,span:rnd(.7,1.35),size:rnd(.5,.9),grow:rnd(1.5,3.2),turn:rnd(0,6.28),spin:rnd(-.5,.5),power:rnd(.16,.3)*Math.min(1,.45+pace*.7+q*.5)})
    }
    // Wheelspin on a wet road (burnouts, donuts, drifts): the tread flings water back and up, with a little mist.
    const whirl=Math.min(1,(t.whirl||0)/16)
    if(whirl>.04){
     let left=(flung.get(t.key)??0)+dt*scale*forecast.rain*whirl*900
     for(;left>=1;left--){
      const back=1+rnd(2,7)*whirl,s=.0014+.009*Math.random()**3
      droplet(t.x+rnd(-.12,.12),rnd(.04,.3),t.z+rnd(-.12,.12),t.b.vx*.6-t.sn*back+ox*rnd(-.8,.8),rnd(.6,3)*whirl,t.b.vz*.6+t.cs*back+oz*rnd(-.8,.8),s)
     }
     flung.set(t.key,left)
     if(tier>=0&&Math.random()<dt*whirl*forecast.rain*(mobileWeather?4:[6,10,14,18][tier]??10)){
      const m=ms[nextMist];nextMist=(nextMist+1)%MISTS
      Object.assign(m,{x:t.x+rnd(-.3,.3),y:rnd(.25,.55)+ground(t.x,t.z),floor:ground(t.x,t.z),z:t.z+rnd(-.3,.3),vx:t.b.vx*.5-t.sn*whirl*2.5+ox*rnd(-.6,.6),vy:rnd(.4,1.1),vz:t.b.vz*.5+t.cs*whirl*2.5+oz*rnd(-.6,.6),
       life:1,span:rnd(.6,1.1),size:rnd(.45,.8),grow:rnd(1.4,2.8),turn:rnd(0,6.28),spin:rnd(-.5,.5),power:rnd(.14,.26)*whirl})
     }
    }else flung.delete(t.key)
   }
   // Simulate droplets. Small ones feel the air more.
   let n=0
   for(let i=0;i<DROPS;i++){
    if(life[i]<=0)continue
    life[i]-=dt
    const k=i*3,drag=Math.exp(-dt*(1.1+.006/size[i]))
    pv[k]*=drag;pv[k+2]*=drag;pv[k+1]=pv[k+1]*drag-9.8*dt
    px[k]+=pv[k]*dt;px[k+1]+=pv[k+1]*dt;px[k+2]+=pv[k+2]*dt
    if(px[k+1]<floor[i]+.015){
     life[i]=0
     if(spill.length<56&&(size[i]>.006||Math.random()<.25))spill.push({x:px[k],z:px[k+2],size:size[i],wet:puddleDepth(px[k],px[k+2])>.05})
     continue
    }
    if(life[i]<=0)continue
    const age=1-life[i]/span[i]
    drop.spot.setXYZW(n,px[k],px[k+1],px[k+2],size[i])
    drop.rate.setXYZW(n++,pv[k],pv[k+1],pv[k+2],Math.min(1,age*14)*Math.min(1,life[i]*6)*.8)
   }
   dropGeo.instanceCount=n;drop.spot.needsUpdate=drop.rate.needsUpdate=true
   sheetGeo.instanceCount=slots.size*ROWS
   for(const a of Object.values(sheet))a.needsUpdate=true
   n=0
   for(const m of ms){
    if(m.life<=0)continue
    m.life-=dt/m.span
    if(m.life<=0)continue
    const drag=Math.exp(-dt*1.9);m.vx*=drag;m.vz*=drag;m.vy*=Math.exp(-dt*1.2)
    m.x+=m.vx*dt;m.y+=m.vy*dt;m.z+=m.vz*dt;m.size+=m.grow*dt;m.turn+=m.spin*dt
    mist.spot.setXYZW(n,m.x,m.y,m.z,m.size);mist.look.setXYZ(n++,m.power*Math.min(1,(1-m.life)*6)*m.life**.8,m.turn,m.floor)
   }
   mistGeo.instanceCount=n;mist.spot.needsUpdate=mist.look.needsUpdate=true
  },
  // Per view: streaks follow the speed of the car this camera rides with.
  view(player,h,fov){
   shared.ride.value.set(player.vx||0,0,player.vz||0)
   shared.pixel.value=.62*Math.tan(fov*Math.PI/360)/h
  },
  reset(){
   life.fill(0);for(const m of ms)m.life=0
   slots.clear();owed.clear();entering.clear();spill=[]
   for(const k of ['a1','b1'])sheet[k].array.fill(0)
   dropGeo.instanceCount=mistGeo.instanceCount=sheetGeo.instanceCount=0
  },
  dispose(){group.removeFromParent();for(const m of [dropMesh,sheetMesh,mistMesh]){m.geometry.dispose();m.material.dispose()}puff.dispose()}
 }
}
