import * as T from 'three'
import {forecast,puddleDepth} from './weather.js'
import {basin} from './waterfilm.js'
import {ground} from './mode.js'

// Puddle water around a player: a height field on a texture that stays fixed to the road while
// its window slides along with the car. Method after Evan Wallace's webgl-water (MIT): each step
// pulls a texel towards the mean of its neighbours. Tyres press the field along the strip they
// rolled over since the last frame, so a fast car leaves a V and never a chain of rings.
// Channels: r height in cm, g speed, b churned water, a wet specks from landed drops.
const SIZE=44,STEP=1/60,MAX=160,SPEED=3.7
const pass=new T.OrthographicCamera(-1,1,1,-1,0,1)

// Axles from the model where it has them, else the body size.
export function tyresOf(b){
 const list=[]
 for(const rear of [false,true])for(const sign of [-1,1]){
  const axle=b.car.wheels.find(w=>w.position.x*sign>.35&&w.position.z*(rear?1:-1)>.4)
  list.push({x:axle?.position.x??sign*.82,z:axle?.position.z??b.h*(rear?.73:-.65),sign,rear})
 }
 return list
}

// Where every tyre ran since the last call. One list feeds the water, the spray and the trails.
export function tyreTracks(){
 const cars=new Map()
 return {
  attach(b){cars.set(b.i,{tyres:tyresOf(b),last:null})},
  clear(){cars.clear()},
  collect(all,dt,player,reach){
   const out=[]
   for(const b of all){
    const c=cars.get(b.i);if(!c)continue
    const cs=Math.cos(b.a),sn=Math.sin(b.a),now=[]
    const near=!b.time&&Math.hypot(b.x-player.x,b.z-player.z)<reach
    c.tyres.forEach((t,j)=>{
     const x=b.x+t.x*cs-t.z*sn,z=b.z+t.x*sn+t.z*cs,old=c.last?.[j]
     const gap=old?Math.hypot(x-old.x,z-old.z):0
     now.push({x,z})
     if(!near)return
     const start=old&&gap<9?old:{x,z}
     // Wheelspin (slide model): how much faster the tread turns than the car moves.
     const W=b.sm&&b.W?b.W[(t.rear?2:0)+(t.sign>0?1:0)]:null
     out.push({b,key:b.i*4+j,x0:start.x,z0:start.z,x,z,run:old&&gap<9?gap:0,depth:b.off?0:puddleDepth(x,z),
      speed:Math.abs(b.v||0),whirl:W==null?0:Math.max(0,Math.abs(W)-Math.hypot(b.vx,b.vz)),sn,cs,sign:t.sign,rear:t.rear})
    })
    c.last=now
   }
   return out
  }
 }
}

export function createWake(R,texels){
 const make=()=>new T.WebGLRenderTarget(texels,texels,{type:T.HalfFloatType,depthBuffer:false,magFilter:T.LinearFilter,minFilter:T.LinearFilter})
 let now=make(),next=make()
 const u={old:{value:null},shift:{value:new T.Vector2()},center:{value:new T.Vector2()},size:{value:SIZE},rain:{value:0},
  e:{value:1/texels},k:{value:(SPEED*STEP*texels/SIZE)**2}}
 const flow=new T.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,
  vertexShader:'varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`uniform sampler2D old;uniform vec2 shift,center;uniform float size,rain,e,k;varying vec2 at;
  ${basin}
  void main(){
   vec2 w=at+shift;
   if(w.x<0.||w.x>1.||w.y<0.||w.y>1.){gl_FragColor=vec4(0.);return;}
   vec4 c=texture2D(old,w),l=texture2D(old,w-vec2(e,0.)),r=texture2D(old,w+vec2(e,0.)),d=texture2D(old,w-vec2(0.,e)),t=texture2D(old,w+vec2(0.,e));
   // Dry tar between puddles swallows the wave.
   float pool=smoothstep(0.,.1,puddle((at-.5)*size+center,rain));
   // Viscosity takes out waves shorter than the grid can carry.
   c.g=mix(c.g,(l.g+r.g+d.g+t.g)*.25,.22);
   c.g=(c.g+k*(l.r+r.r+d.r+t.r-4.*c.r))*mix(.6,.988,pool);
   c.r=(mix(c.r,(l.r+r.r+d.r+t.r)*.25,.05)+c.g)*mix(.7,.997,pool);
   c.b=mix(c.b,(l.b+r.b+d.b+t.b)*.25,.16)*.978;
   c.a*=.975;
   gl_FragColor=clamp(c,-12.,12.);
  }`})
 const full=new T.Scene();full.add(new T.Mesh(new T.PlaneGeometry(2,2),flow));full.children[0].frustumCulled=false
 const geo=new T.InstancedBufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,-1,1,0,1,1,0],3));geo.setIndex([0,1,2,2,1,3])
 const line=new T.InstancedBufferAttribute(new Float32Array(MAX*4),4).setUsage(T.DynamicDrawUsage)
 const push=new T.InstancedBufferAttribute(new Float32Array(MAX*4),4).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('line',line);geo.setAttribute('push',push)
 const press=new T.ShaderMaterial({uniforms:{center:u.center,size:u.size},depthTest:false,depthWrite:false,transparent:true,side:T.DoubleSide,
  blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneFactor,
  vertexShader:`attribute vec4 line,push;uniform vec2 center;uniform float size;varying vec2 q;varying vec4 f;varying float run;
  void main(){
   vec2 d=line.zw-line.xy;run=length(d);d=run>.001?d/run:vec2(0.,1.);
   float R=push.x,drop=step(1.5,push.w);
   // Along the strip it ends square, so one strip runs on into the next without a bead.
   float lead=drop>.5?2.6*R:push.w*1.5*R;
   q=vec2(position.x*2.6*R,mix(drop>.5?-2.6*R:0.,run+lead,position.y));f=push;
   vec2 p=line.xy+d*q.y+vec2(-d.y,d.x)*q.x;
   gl_Position=vec4((p-center)/size*2.,0.,1.);
  }`,
  fragmentShader:`varying vec2 q;varying vec4 f;varying float run;
  void main(){
   float R=f.x;vec4 c=vec4(0.);
   if(f.w>1.5){float r=dot(q,q)/(R*R);c=vec4(f.y*(2.*r-1.)*exp(-2.*r),0.,0.,f.z*exp(-1.6*r));}
   else{
    // A trough under the tread with the same volume pushed up either side. Front tyres also
    // carry a bow wave: raised on the strip ahead, taken back on the strip they then roll over.
    float r=q.x*q.x/(R*R),lead=1.5*R*f.w,bow=f.w*f.y*.9*exp(-1.2*r)*min(1.,.7*R/max(run,.001));
    if(q.y<run)c=vec4(f.y*(3.6*r-1.)*exp(-1.8*r)-bow,0.,f.z*exp(-.8*r),0.);
    if(q.y>=lead)c.r+=bow;
   }
   gl_FragColor=c;
  }`})
 const splats=new T.Mesh(geo,press);splats.frustumCulled=false
 const marks=new T.Scene();marks.add(splats)
 let time=0,ready=false
 const field={size:SIZE,texels,x:0,z:0,texture:now.texture,
  update(tracks,drops,player,dt){
   const before=R.getRenderTarget(),auto=R.autoClear
   if(!ready){for(const t of [now,next]){R.setRenderTarget(t);R.clear()}ready=true}
   u.rain.value=forecast.rain
   time=Math.min(time+dt,STEP*4)
   const cell=SIZE/texels,lead=SIZE*.22,tread=Math.max(.2,cell*1.8)
   while(time>=STEP){
    time-=STEP
    // Slide by whole texels only, so still water never blurs.
    const x=Math.round((player.x+Math.sin(player.a)*lead)/cell)*cell,z=Math.round((player.z-Math.cos(player.a)*lead)/cell)*cell
    u.shift.value.set((x-field.x)/SIZE,(z-field.z)/SIZE);u.center.value.set(field.x=x,field.z=z)
    u.old.value=now.texture
    R.setRenderTarget(next);R.render(full,pass);[now,next]=[next,now]
   }
   let n=0
   const add=(x0,z0,x1,z1,radius,height,foam,kind)=>{
    if(n>=MAX||Math.abs(x1-field.x)>SIZE*.5||Math.abs(z1-field.z)>SIZE*.5)return
    line.setXYZW(n,x0,z0,x1,z1);push.setXYZW(n++,radius,height,foam,kind)
   }
   for(const t of tracks){
    if(t.depth<.015||t.run<.004)continue
    const pace=Math.min(1,t.speed/38),deep=Math.min(1,t.depth*2.2)
    add(t.x0,t.z0,t.x,t.z,t.rear?tread:tread*1.1,(t.rear?1.7:2.9)*deep*(.25+.75*pace),(t.rear?.75:.5)*deep*pace,t.rear?0:1)
   }
   for(const d of drops)add(d.x,d.z,d.x,d.z,.07+d.size*4,d.wet?.55:0,d.wet?0:.8,2)
   if(n){
    geo.instanceCount=n;line.needsUpdate=push.needsUpdate=true
    R.autoClear=false;R.setRenderTarget(now);R.render(marks,pass);R.autoClear=auto
   }
   R.setRenderTarget(before)
   field.texture=now.texture
  },
  dispose(){now.dispose();next.dispose();flow.dispose();press.dispose();geo.dispose();full.children[0].geometry.dispose()}
 }
 return field
}

// Phones and Performance: skid marks made of water (after Shawn Hargreaves' MotoGP wakes, idea
// only). Each strip widens as it ages and fades, which draws the same V with no texture passes.
const ROWS=12,SLOTS=12
export function createTrails(scene){
 const total=ROWS*SLOTS,geo=new T.InstancedBufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,-1,1,0,1,1,0],3));geo.setIndex([0,2,1,1,2,3])
 const line=new T.InstancedBufferAttribute(new Float32Array(total*4),4).setUsage(T.DynamicDrawUsage)
 const ages=new T.InstancedBufferAttribute(new Float32Array(total*3).fill(-9),3).setUsage(T.DynamicDrawUsage)
 const rise=new T.InstancedBufferAttribute(new Float32Array(total*2),2).setUsage(T.DynamicDrawUsage)      // the ground under both ends
 geo.setAttribute('line',line);geo.setAttribute('ages',ages);geo.setAttribute('rise',rise);geo.instanceCount=total
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
  uniforms:{now:{value:0},rain:{value:0},tone:{value:new T.Color()}},
  vertexShader:`attribute vec4 line;attribute vec3 ages;attribute vec2 rise;uniform float now;varying vec2 at;varying float x,life,power;
  void main(){
   vec2 d=line.zw-line.xy;d/=max(.001,length(d));
   float age=now-mix(ages.x,ages.y,position.y);
   life=clamp(1.-age/.95,0.,1.);power=ages.z;x=position.x;
   at=mix(line.xy,line.zw,position.y)+vec2(-d.y,d.x)*x*(.26+1.9*age);
   gl_Position=projectionMatrix*viewMatrix*vec4(at.x,life>0.?.02+mix(rise.x,rise.y,position.y):-90.,at.y,1.);
  }`,
  fragmentShader:`uniform vec3 tone;uniform float rain;varying vec2 at;varying float x,life,power;
  ${basin}
  float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  void main(){
   float pool=smoothstep(.01,.2,puddle(at,rain));
   float broken=.35+.65*smoothstep(.25,.75,n(at*2.6)),ridge=exp(-pow((abs(x)-.74)*4.2,2.))*broken,back=exp(-pow((abs(x)-.45)*3.6,2.));
   float churn=smoothstep(.45,.8,n(at*7.)*.6+n(at*17.)*.4)*(1.-smoothstep(.2,.75,abs(x)));
   float a=pool*power*life*(ridge*.34+back*.1+churn*.34);
   gl_FragColor=vec4(tone*(ridge*1.2+churn)/(ridge+churn+back*.8+.001),a);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`})
 const mesh=new T.Mesh(geo,m);mesh.frustumCulled=false;mesh.renderOrder=2;scene.add(mesh)
 const slots=new Map();let clock=0,free=0
 return {
  update(tracks,dt,tone){
   clock+=dt;m.uniforms.now.value=clock;m.uniforms.rain.value=forecast.rain;m.uniforms.tone.value.copy(tone)
   mesh.visible=forecast.rain>0
   for(const t of tracks){
    let s=slots.get(t.key)
    if(!s){if(slots.size>=SLOTS)continue;slots.set(t.key,s={base:free++*ROWS,row:0,x:t.x0,z:t.z0,at:clock-dt,deep:0})}
    s.deep=Math.max(s.deep,t.depth)
    if(Math.hypot(t.x-s.x,t.z-s.z)>12){s.x=t.x;s.z=t.z;s.at=clock;s.deep=0;continue}
    if(clock-s.at<.07)continue
    const k=s.base+s.row;s.row=(s.row+1)%ROWS
    line.setXYZW(k,s.x,s.z,t.x,t.z);rise.setXY(k,ground(s.x,s.z),ground(t.x,t.z));ages.setXYZ(k,s.at,clock,Math.min(1,s.deep*2.4)*Math.min(1,t.speed/22))
    s.x=t.x;s.z=t.z;s.at=clock;s.deep=0
    line.needsUpdate=ages.needsUpdate=rise.needsUpdate=true
   }
  },
  hide(){mesh.visible=false},
  clear(){slots.clear();free=0;ages.array.fill(-9);ages.needsUpdate=true},
  dispose(){mesh.removeFromParent();geo.dispose();m.dispose()}
 }
}
