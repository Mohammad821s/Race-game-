import * as T from 'three'
import {exhausts} from './exhausts.js'
import {popVoice} from './motor.js'
import {mobileWeather} from './weather.js'

// Exhaust flames: the volumetric fire of THREE.Fire by mattatz (MIT, tour/tex/fire-LICENSE.txt) with its Fire.png,
// brought to three.js r180. Each pipe of a nearby car gets a small box; a ray runs through it, reads the fire picture
// through a noise and adds up the light. Nothing is drawn between bursts. Nitro never lights them: it only has its light trails.

const STEPS=mobileWeather?7:12,OCTAVES=mobileWeather?2:3
let fireMap=null
const fire=()=>{if(fireMap)return fireMap
 fireMap=new T.TextureLoader().load('tour/tex/fire.png');fireMap.magFilter=fireMap.minFilter=T.LinearFilter;fireMap.wrapS=fireMap.wrapT=T.ClampToEdgeWrapping;fireMap.generateMipmaps=false
 return fireMap}

const vertexShader=`
 attribute vec4 burst;
 varying vec3 vAt,vEye;varying vec4 vBurst;
 void main(){
  vBurst=burst;
  mat4 world=modelMatrix*instanceMatrix;
  vAt=position;
  vEye=(inverse(world)*vec4(cameraPosition,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*world*vec4(position,1.);
  if(burst.x<.002)gl_Position=vec4(2.,2.,2.,1.);
 }`
// Simplex noise by Ashima Arts (MIT), as in the original shader.
const fragmentShader=`
 uniform sampler2D fireTex;uniform float time;
 varying vec3 vAt,vEye;varying vec4 vBurst;
 vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
 vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
 vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);}
 vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-.85373472095314*r;}
 float snoise(vec3 v){
  const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);
  vec3 i=floor(v+dot(v,C.yyy)),x0=v-i+dot(i,C.xxx),g=step(x0.yzx,x0.xyz),l=1.-g,i1=min(g.xyz,l.zxy),i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx,x2=x0-i2+C.yyy,x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
  float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.*floor(p*ns.z*ns.z),x_=floor(j*ns.z),y_=floor(j-7.*x_),x=x_*ns.x+ns.yyyy,y=y_*ns.x+ns.yyyy,h=1.-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy),b1=vec4(x.zw,y.zw),s0=floor(b0)*2.+1.,s1=floor(b1)*2.+1.,sh=-step(h,vec4(0.));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy,a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x),p1=vec3(a0.zw,h.y),p2=vec3(a1.xy,h.z),p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;
  return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
 }
 float turbulence(vec3 p){float sum=0.,amp=1.;for(int i=0;i<${OCTAVES};i++){sum+=abs(snoise(p))*amp;p*=2.;amp*=.5;}return sum;}
 // The original sampler: radius and height read the fire picture, the noise lifts and tears it.
 vec4 sampleFire(vec3 p,float seed,float kind){
  p.y+=.5;p.xz*=2.;
  vec2 st=vec2(length(p.xz),p.y);
  if(st.x>=1.||st.y<=0.||st.y>=1.)return vec4(0.);
  float base=st.y;
  p.y-=(seed+time)*.3;p*=vec3(1.,2.,1.);
  st.y+=sqrt(st.y)*1.3*turbulence(p);
  if(st.y<=0.||st.y>=1.)return vec4(0.);
  vec4 c=texture2D(fireTex,st);
  // Three flames: orange (the picture), blue-white, and orange with a blue core at the pipe.
  float heat=c.r;
  if(kind>1.5)c.rgb=vec3(.34,.52,1.1)*heat+vec3(.22)*heat*heat;
  else if(kind>.5)c.rgb=mix(vec3(.28,.5,1.5)*heat*1.4,c.rgb,smoothstep(.06,.42,base+.25*st.x));
  return c;
 }
 void main(){
  vec3 d=normalize(vAt-vEye);
  // Where the ray leaves the box.
  vec3 out3=(sign(d)*.5-vAt)/d;float far=min(min(out3.x,out3.y),out3.z);
  float dt=far/float(${STEPS});
  float jitter=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
  vec4 col=vec4(0.);
  for(int i=0;i<${STEPS};i++)col+=sampleFire(vAt+d*(float(i)+jitter)*dt,vBurst.y,vBurst.z);
  col.rgb*=dt*8.*vBurst.x;
  gl_FragColor=vec4(col.rgb,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`

// The light of a burst on the car's tail and the road around it, drawn as one soft glow per car.
const glowVertex=`
 uniform vec3 at;uniform float size;varying vec2 q;
 void main(){q=uv*2.-1.;vec4 v=viewMatrix*modelMatrix*vec4(at,1.);v.xy+=q*size;
  float far=-v.z;gl_Position=projectionMatrix*v;vec4 near=projectionMatrix*vec4(v.xyz*(1.-min(.5,.6/far)),1.);gl_Position.z=near.z/near.w*gl_Position.w;}`
const glowFragment=`
 uniform vec3 tint;varying vec2 q;
 void main(){float r=dot(q,q);gl_FragColor=vec4(tint*exp(-r*4.)*(1.-r),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`

// A burst lights the tail and the road with a faint orange flash, whatever the colour of its flame.
const ORANGE=[1,.45,.14]
// Gear and revs as in motor.js, without making an object every frame.
const LIMITS=[0,68,113,163,209,264,320]
function revs(kmh){let g=1;while(g<6&&kmh>=LIMITS[g])g++;gear_=g;return Math.min(1.04,g===1?kmh/68:.57+.43*(kmh-LIMITS[g-1])/(LIMITS[g]-LIMITS[g-1]))}
let gear_=1
const rnd=(a,b)=>a+Math.random()*(b-a)

export function createExhaust(){
 const material=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{fireTex:{value:fire()},time:{value:0}},transparent:true,depthWrite:false,
  blending:T.AdditiveBlending,side:T.FrontSide,forceSinglePass:true})
 const box=new T.BoxGeometry(1,1,1)
 const cars=new Map(),events=[]
 const m4=new T.Matrix4(),q=new T.Quaternion(),s3=new T.Vector3(),p3=new T.Vector3(),axis=new T.Vector3(1,0,0)
 return {
  events,material,cars,
  attach(rig,b){
   const own=exhausts[rig.id],voice=popVoice(rig.id);if(!own||!voice)return
   const n=own.tips.length,mesh=new T.InstancedMesh(box,material,n),burst=new T.InstancedBufferAttribute(new Float32Array(n*4),4)
   burst.setUsage(T.DynamicDrawUsage);mesh.geometry=box.clone();mesh.geometry.setAttribute('burst',burst)
   mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=5;rig.group.add(mesh)
   const glowMat=new T.ShaderMaterial({vertexShader:glowVertex,fragmentShader:glowFragment,uniforms:{at:{value:new T.Vector3()},size:{value:1},tint:{value:new T.Color()}},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,forceSinglePass:true})
   const glow=new T.Mesh(new T.PlaneGeometry(1,1),glowMat);glow.frustumCulled=false;glow.visible=false;glow.renderOrder=5;rig.group.add(glow)
   cars.set(b.i,{own,voice,mesh,burst,glow,flames:own.tips.map(()=>({age:9,life:1,size:0,kind:0,seed:Math.random()*19})),
    queue:[],last:{size:0,sample:'',kind:-1},throttle:false,held:0,gear:1,light:0,tint:new T.Color(...ORANGE),both:false,next:0,kind:0})
  },
  // strength 0..1: how hard the burst is.
  burst(b,strength){
   const c=cars.get(b.i);if(!c||b.boost)return
   const v=c.voice,count=Math.max(1,Math.round(rnd(v.count[0],v.count[1])*(.45+.75*strength)))
   // A colour for the whole burst: mostly orange, sometimes with a blue core, rarely blue-white.
   const r=Math.random(),kind=r<.6?0:r<.9?1:2
   let at=0
   for(let k=0;k<count;k++){
    let size
    do size=Math.min(1,Math.max(.05,strength*rnd(.45,1.15)*(k?rnd(.55,1):1)));while(Math.abs(size-c.last.size)<.1&&Math.random()<.9)
    c.queue.push({at,size,kind});at+=rnd(v.gap[0],v.gap[1])*(1.2-.4*size)
   }
  },
  // Anti-lag: throttle and brake held together. One flame and one pop at a time, at an uneven beat that quickens with the revs.
  antilag(b,c,rev){
   if(c.next>0)return
   const hot=Math.min(1,(rev-.2)/.8),red=rev>.9
   const hz=red?rnd(10,14):4+6*hot
   c.next=rnd(.35,1.65)/hz
   // Near the redline it crackles: mostly small, now and then a bang.
   let size=red&&Math.random()<.75?rnd(.12,.35):Math.min(1,rnd(.15,.45)+hot*rnd(.15,.6))
   if(Math.abs(size-c.last.size)<.06)size=Math.min(1,size+.12)
   // The same weighted colours as the other bursts, picked anew every few pops.
   if(Math.random()<.3){const r=Math.random();c.kind=r<.6?0:r<.9?1:2}
   c.queue.push({at:0,size,kind:c.kind,anti:true})
  },
  update(all,dt,time,player,reach,night){
   material.uniforms.time.value=time%100
   for(const b of all){
    const c=cars.get(b.i);if(!c)continue
    const kmh=Math.abs(b.v)*3.6,rev=revs(kmh),gear=gear_
    // Both pedals at once and the engine off idle. Boost is never on while braking.
    const both=!!(b.throttle&&b.brake)&&!b.boost&&!b.time&&rev>.2
    if(both){c.next-=dt;this.antilag(b,c,rev)}
    else if(c.both){
     // A pedal let go: no more pops, and every flame dies within 0.1 to 0.2 s.
     c.queue.length=0;c.next=0
     for(const f of c.flames)if(f.age<f.life)f.life=Math.min(f.life,f.age+rnd(.1,.2))
    }
    if(b.throttle)c.held+=dt;else if(!c.throttle)c.held=0
    if(!b.boost&&!b.time&&!both&&!c.both){
     // Lifting off: higher revs and a longer pull before it make a bigger burst.
     if(c.throttle&&!b.throttle&&kmh>50&&rev>.5&&Math.random()<(b.i?.4:.9))this.burst(b,Math.min(1,rev*rev*(.45+.55*Math.min(1,c.held/1.5))*(b.brake?1.15:1)))
     // An upshift under full throttle spits a smaller one.
     else if(gear>c.gear&&gear>=2&&b.throttle&&Math.random()<(b.i?.25:.6))this.burst(b,rnd(.25,.55))
    }
    // Nitro keeps the pedal down for the engine: its end is not a lift, and it never shapes a burst.
    c.throttle=b.throttle&&!b.boost;c.gear=gear;c.both=both;if(!c.throttle)c.held=0
    const near=Math.hypot(b.x-player.x,b.z-player.z)<reach
    // Pops that are due now: a flame at one pipe, a pair or all of them, and a sound of the same size.
    for(let k=0;k<c.queue.length;k++){
     const pop=c.queue[k];pop.at-=dt;if(pop.at>0)continue
     c.queue.splice(k--,1)
     const n=c.flames.length,all_=pop.size>.55||n===1,first=Math.floor(Math.random()*n)
     for(let i=0;i<n;i++){const f=c.flames[i];if(all_||i===first||(n>=4&&(i^1)===first)){f.age=0;f.life=(.06+.18*pop.size)*rnd(.8,1.2)*c.voice.length*(pop.anti?.8:1);f.size=pop.size*rnd(.85,1.1);f.kind=pop.kind;f.seed=Math.random()*19}}
     let sample;do sample=c.voice.sound(pop.size);while(sample===c.last.sample&&Math.random()<.95)
     c.last.size=pop.size;c.last.sample=sample;c.last.kind=pop.kind
     const say=c.voice.play(pop.size)
     // Anti-lag pops wander more in pitch and loudness.
     if(pop.anti){say.rate*=rnd(.9,1.12);say.gain*=rnd(.7,1.05)}
     events.push({type:'pop',i:b.i,x:b.x,z:b.z,sample,size:pop.size,gain:say.gain,rate:say.rate,cut:say.cut})
    }
    let any=false,light=0
    for(let i=0;i<c.flames.length;i++){
     const f=c.flames[i]
     f.age+=dt
     const t=f.age/f.life,on=near&&t<1
     const power=on?(t<.12?t/.12:(1-t)**1.4)*(.55+.9*f.size):0
     if(!on){c.burst.setX(i,0);continue}
     any=true;light=Math.max(light,power)
     const tip=c.own.tips[i],x=tip[0],y=tip[1],z=tip[2],w=tip[3],h=tip[4],len=(.22+.75*f.size)*c.voice.length*(t<.25?.55+1.8*t:1),wide=Math.max(w,h)*(1+.35*f.size)
     // The box stands on the pipe with its axis pointing out and back (+z), tilted up by the pipe's angle.
     q.setFromAxisAngle(axis,Math.PI/2-c.own.up*Math.PI/180)
     p3.set(0,.5*len-.03,0).applyQuaternion(q).add(s3.set(x,y,z))
     m4.compose(p3,q,s3.set(wide*(w>h*1.6?w/h*.55:1),len,wide));c.mesh.setMatrixAt(i,m4)
     c.burst.setXYZW(i,power,f.seed,f.kind,0)
    }
    c.mesh.visible=any
    if(any){c.mesh.instanceMatrix.needsUpdate=true;c.burst.needsUpdate=true}
    // Light only at night, on the tail and the road behind it.
    c.light=night&&any?light:0
    c.glow.visible=c.light>.02
    if(c.glow.visible){const tip=c.own.tips[0],u=c.glow.material.uniforms;u.at.value.set(0,Math.max(.25,tip[1]*.7),tip[2]+.15);u.size.value=.45+.4*light;u.tint.value.copy(c.tint).multiplyScalar(.16*light)}
   }
  },
  // The strongest burst light of this frame near x, z, for the road shader.
  brightest(){let best=null;for(const [i,c] of cars){if(c.light>(best?.light??.02))best={i,light:c.light,tint:c.tint,back:c.own.tips[0][2]+.6}}return best},
  takeEvents(){return events.splice(0)},
  reset(){for(const c of cars.values()){c.mesh.removeFromParent();c.mesh.geometry.dispose();c.glow.removeFromParent();c.glow.geometry.dispose();c.glow.material.dispose()}cars.clear();events.length=0},
  dispose(){this.reset();material.dispose();box.dispose()}
 }
}
