// The cars of the town as they are seen, by the game's own distance table (distances.js), like every other car of the game:
// up to carLod1 the full model with its interior (nearcars.js), up to carLod2 the light one, its windows still clear, then the very light one, from carCull on none.
// All light bodies and wheels are one draw, their windows one, the soft dark under all cars one, their lamps one, the light they throw on the road one.
// How they drive: traffic.js.  What they are: fleet.bin and its picture fleet.0.ktx2 (tools: fleetlist, fleetlight, fleetpack.mjs), models in credits.html.
import * as T from 'three'
import {U,sunlit,leaning} from './walls.js'
import {owns} from './light.js'
import {network,traffic,point} from './traffic.js'
import {pane,showroom,LACQUER,lacquered,flakes} from './nearcars.js'
import {D} from '../distances.js'
import {gap,ground,height,kerb,zone,loadZone} from './collide.js'
import {collide} from '../circuit.js'
// How many are about, by tier.  A fixed number: who leaves the map or falls far behind comes back somewhere else.
export const COUNT=[14,20,28,32]
const SHARE={off:0,few:.5,normal:1},wish=()=>{try{return SHARE[localStorage.rushTraffic]??1}catch{return 1}}
// Colours as they are on Japanese streets: mostly white, black, silver
const PAINT=[[.62,.63,.635,30],[.015,.016,.018,22],[.27,.285,.3,15],[.095,.102,.115,9],[.5,.5,.47,6],[.018,.045,.15,6],[.3,.008,.012,5],[.17,.27,.36,3],[.36,.3,.22,2],[.03,.1,.07,2]]
const paintOf=(d,list=PAINT)=>{let s=0;for(const p of list)s+=p[3];let r=d*s;for(const p of list)if((r-=p[3])<=0)return p;return list[0]}
// make.x: 0 plain, 1 painted in the colour of the car, 2 cut out of its picture, 3 inside a train (tone.a: how much light its lamps give there), 15 the same in the colour of the line, 11 the window of a far train, a sheet with the inside painted on it (alpha: how much of that light), 4 shines by itself (make.z: how much), 5 glass, 6 head lamp, 7 tail lamp, 8 left indicator, 9 right indicator, 10 a picture of the car: alpha is how much of its paint is there, the rest of its colour is in the picture,
// 13 brake lamp, 14 number plate.  make.y how rough, make.z how much metal (of a clear window: how solid), make.w which page.  tone: colour, share of the sky it sees
// Every car has a colour and a number: 1 head lamps, 2 brake (of a train: its tail lamps), 4 left, 8 right, x 16 how far it is faded out (0 .. 7), x 128 which number plate, x 2048 its full model stands in its place, x 4096 it is a train
// glass: the windows of the light cars.  plates: where the number plates lie in the picture.  full: 1 while the full models are drawn too.  plain: without the light of the town (for the tools)
export function carMaterial(pages,{glass=false,beat={value:0},plates=[0,0,1,1],full={value:0},plain=false}={}){
 const m=new T.MeshStandardMaterial({roughness:.4,metalness:0,side:T.DoubleSide,...glass?{transparent:true,depthWrite:false,premultipliedAlpha:true,forceSinglePass:true}:{}}),lean=leaning()?'L':'';m.customProgramCacheKey=()=>'town-car'+lean+(glass?'g':'')+(plain?'t':'');owns(m,{pages})
 m.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,{zNight:U.zNight,zWet:U.zWet,carBeat:beat,carMap:{value:pages},carPlate:{value:new T.Vector4(...plates)},carFull:full})
  sh.vertexShader='attribute vec4 tone,make;uniform float carFull;varying vec4 vTone;flat varying vec4 vMake;flat varying float vState;varying vec2 vPic;\n'+sh.vertexShader.replace('#include <color_vertex>',`vTone=vec4(tone.rgb*tone.rgb,tone.a);vMake=make;vPic=uv;vState=0.;
   #ifdef USE_BATCHING_COLOR
    {int n=textureSize(batchingColorTexture,0).x,i=int(getIndirectIndex(gl_DrawID));vec4 c=texelFetch(batchingColorTexture,ivec2(i%n,i/n),0);vState=c.a;if(make.x>.5&&make.x<1.5)vTone.rgb*=c.rgb;else if(make.x>9.5&&make.x<10.5||make.x>14.5)vTone.rgb=c.rgb;}
   #endif`).replace('#include <color_pars_vertex>','').replace('#include <fog_vertex>','#include <fog_vertex>\n if(carFull>.5&&mod(floor(vState/2048.),2.)>.5)gl_Position=vec4(2.,2.,2.,1.);')
  sh.fragmentShader='precision highp sampler2DArray;uniform sampler2DArray carMap;uniform vec4 carPlate;uniform float zNight,zWet,carBeat;varying vec4 vTone;flat varying vec4 vMake;flat varying float vState;varying vec2 vPic;vec3 cLamp;float cSky;'+LACQUER+sh.fragmentShader
   .replace('#include <color_pars_fragment>','').replace('#include <color_fragment>','')
   .replace('#include <map_fragment>',`vec4 pic=texture(carMap,vec3(vPic,vMake.w));int kind=int(vMake.x+.5),state=int(vState+.5),veil=(state/16)&7,cell=(state/128)&15;cLamp=vec3(0.);cSky=kind==3||kind==15||kind==11?.16:vTone.a;
    if(veil>0&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<float(veil)/7.)discard;      // it stands between the camera and the player's car
    ${glass?'diffuseColor=vec4(pic.rgb*vTone.rgb,vMake.z/255.);':`if(kind==2&&pic.a<.5)discard;
    if(kind==14)pic=texture(carMap,vec3(carPlate.xy+(vec2(cell&3,cell>>2)+clamp(vPic,.03,.97))*.25*carPlate.zw,0.));
    diffuseColor.rgb=kind==10||kind==15?pic.rgb+vTone.rgb*pic.a:pic.rgb*vTone.rgb;
    if(kind==1&&!gl_FrontFacing)diffuseColor.rgb=vec3(.03,.03,.032);else if(kind==1||kind==10){lacquer(vTone.rgb,kind==1?1.:pic.a);if((state&4096)!=0)cFlake=0.;}
    bool head=(state&1)!=0,brake=(state&2)!=0,train=(state&4096)!=0,blink=fract(carBeat*1.45)<.5;float top=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),lens=mix(.3,1.,smoothstep(.02,.5,top));if(train)lens*=smoothstep(.02,.16,top);
    if(kind==3||kind==15||kind==11)cLamp=diffuseColor.rgb*vec3(1.,.955,.87)*vTone.a*(kind==11?pic.a:1.)*mix(.3,1.05,zNight);
    else if(kind==4)cLamp=diffuseColor.rgb*vMake.z/255.*mix(2.2,3.4,zNight);
    else if(kind==6)cLamp=head?vec3(1.,.95,.86)*3.3*lens:vec3(0.);
    else if(kind==7)cLamp=vec3(1.,.002,.012)*(brake?mix(.9,1.9,zNight):head&&!train?.5:0.)*lens;
    else if(kind==13)cLamp=vec3(1.,.002,.012)*(brake?mix(1.1,2.4,zNight):0.);
    else if(kind==8)cLamp=vec3(1.,.36,.02)*((state&4)!=0&&blink?2.6:0.);
    else if(kind==9)cLamp=vec3(1.,.36,.02)*((state&8)!=0&&blink?2.6:0.);
    else if(kind==5)diffuseColor.rgb=vec3(.012,.014,.015);`}`)
   .replace('#include <roughnessmap_fragment>',glass?'float roughnessFactor=.05;':'float roughnessFactor=kind==5?.08:mix(mix(vMake.y/255.,min(vMake.y/255.,.3),zWet*step(.6,cSky)*.4),.07,cCoat);')
   .replace('#include <metalnessmap_fragment>',glass?'float metalnessFactor=0.;':'float metalnessFactor=kind==4?0.:vMake.z/255.;')
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=cLamp;')
  if(glass)pane(sh)
  if(plain)return
  sunlit(sh,lacquered(glass?'vTone.a':'cSky',glass?'farSun()*smoothstep(.02,.3,vTone.a)':'farSun()*smoothstep(.02,.3,cSky)'));flakes(sh)
 }
 return m
}
// ---- lamps: a soft glow round each, turned to the eye, only seen from the side it shines to
export function glows(S,MANY,name){
 const at=new Float32Array(MANY*4),shine=new Float32Array(MANY*4),lg=new T.InstancedBufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));lg.setIndex([0,1,2,0,2,3]);const la=new T.InstancedBufferAttribute(at,4).setUsage(T.DynamicDrawUsage),ls=new T.InstancedBufferAttribute(shine,4).setUsage(T.DynamicDrawUsage);lg.setAttribute('at',la);lg.setAttribute('shine',ls);lg.instanceCount=0
 const lm=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{gain:{value:1}},
  vertexShader:`attribute vec4 at,shine;varying vec2 q;varying vec3 c;uniform float gain;
   void main(){q=position.xy;vec3 eye=cameraPosition-at.xyz;float far=length(eye);eye/=far;vec2 way=vec2(sin(at.w),-cos(at.w));float face=smoothstep(.02,.75,dot(eye.xz,way));
    vec3 col=shine.w<.5?vec3(1.,.93,.8):shine.w<1.5?vec3(1.,.035,.03):vec3(1.,.42,.04);c=col*shine.x*face*gain*exp(-far*.0035);
    vec4 v=viewMatrix*vec4(at.xyz+vec3(way.x,0.,way.y)*.06,1.);v.xy+=position.xy*max(shine.y,far*.0032);gl_Position=projectionMatrix*v;vec4 n=projectionMatrix*vec4(v.xyz*(1.-min(.5,.3/far)),1.);gl_Position.z=n.z/n.w*gl_Position.w;if(shine.x*face<.01)gl_Position=vec4(2.,2.,2.,1.);}`,
  fragmentShader:`varying vec2 q;varying vec3 c;void main(){float d=dot(q,q),a=exp(-d*5.5)*(1.-smoothstep(.6,1.,d))+.9*exp(-d*60.);gl_FragColor=vec4(c*a,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`});const mesh=new T.Mesh(lg,lm),V=new T.Vector3();mesh.name=name;mesh.frustumCulled=false;mesh.renderOrder=6;S.add(mesh);let n=0
 return {mesh,begin(){n=0},
  // M: where the car is; x, y, z: its lamp; a: the way it shines; kind: 0 white, 1 red, 2 amber
  add(M,x,y,z,a,power,size,kind){if(n>=MANY)return;V.set(x,y,z).applyMatrix4(M);at.set([V.x,V.y,V.z,a],n*4);shine.set([power,size,0,kind],n*4);n++},
  end(){lg.instanceCount=n;mesh.visible=n>0;if(n)for(const v of[la,ls]){v.clearUpdateRanges();v.addUpdateRange(0,n*4);v.needsUpdate=true}}}
}
// how far off a car is, and what is shown there: 0 the full model, 1 light, 2 very light, 3 hardly more than a shape, 4 nothing.  A little slack, as for the cars of a race (scene.js, carLevel)
export const levelOf=(d,was)=>d<D.carLod1*(was>0?.95:1.05)?0:d<D.carLod2*(was>1?.95:1.05)?1:d<D.carLod2*2.1*(was>2?.95:1.05)?2:d<D.carCull*(was>3?.95:1)?3:4
// ---- all together.  Answers an update for every frame.
// file: what readKit made of fleet.bin, and its picture.  picture(name, size, srgb): a page of a full car; plates: the number plates; R: the renderer; barrier: {spots, sink}: the yellow blocks at the edge of the map, they go down before a car that drives out or in
export async function fleet(S,beat,J,{tier=2,low=false,night=false,file,R,picture,plates,barrier}={}){
 await loadZone();const N=network(J)
 const [kit,pages]=file,all=Object.keys(kit.things).filter(id=>kit.things[id].info).map(id=>({id,...kit.things[id].info}))
 // A weak phone knows fewer kinds at a time: another few on every visit
 const types=low?all.map(t=>[Math.random()**(1/(t.rare?.3:t.share)),t]).sort((a,b)=>b[0]-a[0]).slice(0,9).map(v=>v[1]):all
 // a light car's shapes: near, mid and far (its wheels in it), a wheel near and mid, the windows of the near one
 const parts=types.map(t=>{const o=kit.things[t.id],w=kit.things[t.id+'_w'];return [o.near,o.mid,o.far,w.near,w.mid]}),panes=types.map(t=>kit.things[t.id+'_g']?.near)
 const count=COUNT[tier],eye={x:0,z:0,dx:0,dz:-1,cos:.2,y:3}
 // Nobody sees a place that lies behind the camera or behind a house.
 const hidden=(x,z)=>{const dx=x-eye.x,dz=z-eye.z,d=Math.hypot(dx,dz);if(d<24||!(d<1e4))return false;if((dx*eye.dx+dz*eye.dz)/d<eye.cos)return true;if(eye.y>25)return false;let solid=0;for(let t=5;t<d-3;t+=2.4){const px=eye.x+dx/d*t,pz=eye.z+dz/d*t;if(Math.abs(px)<586&&Math.abs(pz)<362&&gap(px,pz)<-.8&&++solid>2)return true}return false}      // beyond the edge of the map the picture of the walls knows nothing
 const W=traffic(N,types,{count,seed:1+Math.floor(Math.random()*1e6),hidden,gap,soil:ground,reach:[90,low?230:290],bite:low?60:140});W.limit=Math.round(count*wish())
 // ---- one draw for bodies and wheels
 const shapes=new Set(parts.flat().filter(Boolean)),verts=[...shapes].reduce((s,g)=>s+g.attributes.position.count,0),corners=[...shapes].reduce((s,g)=>s+g.index.count,0)
 const pulse={value:0},full={value:0},material=carMaterial(pages,{beat:pulse,plates:kit.plates,full}),B=new T.BatchedMesh(count*5,verts,corners,material);B.name=tier<2?'zone prop cars':'zone lit cars';B.frustumCulled=false;B.sortObjects=false;B.castShadow=!low;B.receiveShadow=true
 {const id=new Map();for(const g of shapes)id.set(g,B.addGeometry(g));for(const [i,p]of parts.entries())types[i].g=p.map(g=>id.get(g))}
 const O=new T.Matrix4(),X=new T.Matrix4(),Y=new T.Matrix4(),col=new T.Color(),E=new T.Euler(0,0,0,'YXZ'),Q=new T.Quaternion(),V=new T.Vector3(),ONE=new T.Vector3(1,1,1),slots=[]
 for(let i=0;i<count;i++){const s={body:B.addInstance(0),wheels:[0,1,2,3].map(()=>B.addInstance(0)),type:null,level:-1,state:-1};B.setColorAt(s.body,col.setRGB(1,1,1));for(const w of s.wheels){B.setColorAt(w,col);B.setVisibleAt(w,false)}B.setVisibleAt(s.body,false);slots.push(s)}
 S.add(B)
 const clearGlass=panes.filter(Boolean),G=new T.BatchedMesh(count,clearGlass.reduce((s,g)=>s+g.attributes.position.count,0),clearGlass.reduce((s,g)=>s+g.index.count,0),carMaterial(pages,{glass:true,beat:pulse,full}));G.name='zone prop cars glass';G.frustumCulled=false;G.sortObjects=false;G.renderOrder=3
 for(const [i,g]of panes.entries())types[i].pane=g?G.addGeometry(g):-1
 for(const s of slots){s.glass=G.addInstance(types.find(t=>t.pane>=0).pane);G.setColorAt(s.glass,col.setRGB(1,1,1));G.setVisibleAt(s.glass,false)}
 S.add(G)
 // ---- the full models.  A light car stays where its full one is drawn: it throws the shadow and stands in the mirror, only the eye does not see it (the mirror hides the full ones by their name, and full is 0 then)
 const near=showroom({R,tier,low,beat:pulse,plates,picture});S.add(near.group)
 for(const m of[B,G]){const own=m.onBeforeRender;m.onBeforeRender=function(...a){full.value=near.group.visible?1:0;own.apply(this,a)}}
 // ---- the soft dark under them, and their light on the road: flat patches that lie on the street
 const spotMap=(draw)=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),d=g.createImageData(64,64);for(let y=0;y<64;y++)for(let x=0;x<64;x++){const v=draw((x+.5)/32-1,(y+.5)/32-1),o=(y*64+x)*4;d.data[o]=d.data[o+1]=d.data[o+2]=255;d.data[o+3]=Math.round(255*Math.max(0,Math.min(1,v)))}g.putImageData(d,0,0);const t=new T.CanvasTexture(c);t.colorSpace=T.NoColorSpace;return t}
 const soft=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
 const flat=(name,map,color,opt,order)=>{const g=new T.PlaneGeometry(1,1);g.rotateX(-Math.PI/2);const m=new T.InstancedMesh(g,new T.MeshBasicMaterial({map,color,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,...opt}),count);m.name=name;m.frustumCulled=false;m.renderOrder=order;m.count=0;S.add(m);return m}
 const dark=flat('zone paint cars',spotMap((x,y)=>(1-soft(.52,1,Math.abs(x)))*(1-soft(.7,1,Math.abs(y)))),0x000000,{opacity:.72},-4)
 const beam=flat('zone paint beams',spotMap((x,y)=>{const u=(1-y)/2,w=.2+u*.72,l=Math.abs(Math.abs(x)-.16*(1-u*.4));return Math.exp(-((l/w)**2)*3.2)*soft(0,.12,u)*(1-soft(.35,1,u))*.9}),new T.Color(.5,.44,.34),{blending:T.AdditiveBlending,opacity:.27},-3)
 const glow=glows(S,count*8,'zone lit carlamps'),lampAt=glow.add
 // ---- a blow between the player's car and one of these: the game's own rule for two cars (circuit.js)
 const o2=[0,0],body={x:0,z:0,a:0,w:1,h:2,vx:0,vz:0,yaw:0,inv:1,loose:0,hit:0},rock={}
 const wall=(b,c)=>{const g=gap(b.x,b.z),need=c.hw+.15;if(g>=need||g<-1.2)return;const n=.6,ax=gap(b.x+n,b.z)-gap(b.x-n,b.z),az=gap(b.x,b.z+n)-gap(b.x,b.z-n),l=Math.hypot(ax,az);if(l<1e-3)return;const ux=ax/l,uz=az/l,into=b.vx*ux+b.vz*uz,out=Math.min(.25,need-g);b.x+=ux*out;b.z+=uz*out;if(into<0){b.vx-=ux*into*1.3;b.vz-=uz*into*1.3;b.yaw*=.6}}
 const meet=p=>{for(const c of W.cars){if(c.off||Math.abs(c.x-p.x)>9||Math.abs(c.z-p.z)>9)continue;W.middle(c,o2);const l=c.loose;Object.assign(body,{x:o2[0],z:o2[1],a:c.a,w:c.hw,h:c.len/2,vx:l?l.vx:Math.sin(c.a)*c.v*c.gear,vz:l?l.vz:-Math.cos(c.a)*c.v*c.gear,yaw:0,inv:1500/c.t.mass,loose:0,hit:0})
  // one that finds its way out beside the player's standing car does not push it about
  const vx=body.vx,vz=body.vz,still=c.hand&&!l&&Math.hypot(p.vx,p.vz)<.4&&c.v<2.2;if(!collide(still?Object.assign(rock,{x:p.x,z:p.z,a:p.a,w:p.w,h:p.h,vx:0,vz:0,yaw:0,inv:.02,loose:0,hit:0}):p,body))continue;W.strike(c,body.vx-vx,body.vz-vz,body.yaw*1.6,wall,body.x-o2[0],body.z-o2[1])}}
 zone.meet=meet;(S.userData.impostorTargets||=[]).push({dispose(){if(zone.meet===meet)zone.meet=null;near.dispose()}});(S.userData.rebake||=[]).push(()=>near.renew());(S.userData.loading||=[]).push(()=>W.limit>0&&near.busy)
 let started=false,clock=0,lit=night,rain=0,me=null
 const veil=(c,t)=>{if(!me||c.near>18||Math.hypot(eye.x-me.x,eye.z-me.z)>15)return 0;W.middle(c,o2);const sn=Math.sin(c.a),cs=Math.cos(c.a),g=height(o2[0],o2[1]);let t0=0,t1=1;const cut=(p,q,lo,hi)=>{const d=q-p;if(Math.abs(d)<1e-6){if(p<lo||p>hi)t1=-1;return}const a=(lo-p)/d,b=(hi-p)/d;t0=Math.max(t0,Math.min(a,b));t1=Math.min(t1,Math.max(a,b))}
  const ex=eye.x-o2[0],ez=eye.z-o2[1],px=me.x-o2[0],pz=me.z-o2[1];cut(ex*cs+ez*sn,px*cs+pz*sn,-c.hw-.3,c.hw+.3);cut(ex*sn-ez*cs,px*sn-pz*cs,-c.len/2-.3,c.len/2+.3);cut(eye.y-g,1.1+height(me.x,me.z)-g,-.5,(t.high||1.5)+.2);return t0<t1?6:0}
 // ---- the barriers at the edge: which ones stand in which way out or in, and how deep each is in the ground now
 const DEEP=1.12,gates=[],down=new Map
 if(barrier)for(const l of N.lanes){if(l.s1-l.s0>=l.len-.5)continue;const list=[],a=[0,0];barrier.spots.forEach(([x,z],i)=>{let best=1.62,at=-1;for(let s=0;s<=l.len;s+=.5){if(s>l.s0+3&&s<l.s1-3)continue;point(l,s,a);const d=Math.hypot(a[0]-x,a[1]-z);if(d<best){best=d;at=s}}if(at>=0){list.push([i,at]);down.set(i,0)}});if(list.length)gates.push([l,list])}
 const sink=dt=>{const want=new Set;for(const [l,list]of gates)for(const c of l.on)for(const [i,s]of list){const d=s-c.s-c.nose;if(d<Math.max(11,c.v*1.5+3)&&d>-c.len-1.3)want.add(i)}
  for(const [i,h]of down){const to=want.has(i)?DEEP:0;if(h===to)continue;const n=to>h?Math.min(to,h+dt*1.9):Math.max(to,h-dt*.9);down.set(i,n);barrier.sink(i,n)}}
 const wheels=[0,1,2,3].map(()=>new T.Matrix4()),line=[],CELL={white:c=>Math.floor(c.paint*997)%8,green:c=>8+Math.floor(c.paint*997)%4,yellow:c=>12+Math.floor(c.paint*997)%4}
 const write=(m,i,r,g,b,a)=>{const q=m._colorsTexture,d=q.image.data;d[i*4]=r;d[i*4+1]=g;d[i*4+2]=b;d[i*4+3]=a;q.needsUpdate=true}
 const away=s=>{if(s.level===-1)return;s.level=s.shape=-1;s.type=null;s.whole=null;B.setVisibleAt(s.body,false);G.setVisibleAt(s.glass,false);for(const w of s.wheels)B.setVisibleAt(w,false)}
 const place=(c,s,scale,dt)=>{
  const t=c.t,d=s.d,ax=Math.sin(c.a),az=-Math.cos(c.a),mx=(c.x+c.rx)/2,mz=(c.z+c.rz)/2
  // over the kerb and down again: only who has left the lane has a pavement under it
  {const off=c.loose||c.hand||Math.abs(c.lat)>.5,k=Math.min(1,(dt||0)*9);s.kf=(s.kf||0)+((off?kerb(c.x,c.z):0)-(s.kf||0))*k;s.kr=(s.kr||0)+((off?kerb(c.rx,c.rz):0)-(s.kr||0))*k}
  const hf=height(c.x,c.z)+s.kf,hr=height(c.rx,c.rz)+s.kr,hs=height(mx-az*.8,mz+ax*.8)-height(mx+az*.8,mz-ax*.8)
  E.set(Math.atan2(hf-hr,c.base)+(c.dip||0),-c.a,Math.atan2(hs,1.6)*1+(c.lean||0));Q.setFromEuler(E);O.compose(V.set(mx,(hf+hr)/2,mz),Q,ONE)
  // the light car: also where the full one stands (for its shadow and the mirror; a weak phone has neither)
  const shape=(s.level<2?0:s.level-1)+(s.whole?8:0)
  if(shape!==s.shape){s.shape=shape;s.state=-1;const l=shape&7,seen=!(s.whole&&low);B.setGeometryIdAt(s.body,t.g[l]);B.setVisibleAt(s.body,seen);for(const w of s.wheels){if(l<2)B.setGeometryIdAt(w,t.g[3+l]);B.setVisibleAt(w,seen&&l<2)}const pane=shape===0&&t.pane>=0;if(pane)G.setGeometryIdAt(s.glass,t.pane);G.setVisibleAt(s.glass,pane)}
  B.setMatrixAt(s.body,O);if(shape===0)G.setMatrixAt(s.glass,O)
  if(s.level<3)for(let i=0;i<4;i++){const front=i<2,left=i%2;X.makeTranslation((left?-1:1)*t.track,t.radius,(front?-1:1)*t.base/2);Y.makeRotationFromEuler(E.set(left?c.roll:-c.roll,(front?-c.steer:0)+(left?Math.PI:0),0));B.setMatrixAt(s.wheels[i],wheels[i].multiplyMatrices(O,X.multiply(Y)))}
  if(dt>0){const v=veil(c,t);s.veil=(s.veil||0)+Math.max(-dt*24,Math.min(dt*24,v-(s.veil||0)))}const thin=Math.max(Math.round(s.veil||0),Math.round((1-c.fade)*7)),there=c.fade>.45      // beyond the edge it comes out of the distance and goes into it
  // lamps: at dusk, at night and in rain the lights are on
  const on=lit||rain>.15,blink=clock*1.45%1<.5,L=c.hazard||c.signal<0,Rr=c.hazard||c.signal>0,state=(on?1:0)+(c.brake>.5?2:0)+(L?4:0)+(Rr?8:0)+thin*16+s.cell*128
  if(state!==s.state){s.state=state;const twin=s.whole?2048:0;write(B,s.body,...s.rgb,state+twin);for(const w of s.wheels)write(B,w,1,1,1,thin*16+twin);write(G,s.glass,1,1,1,thin*16)}
  if(s.whole)near.put(s.whole,O,wheels,s.rgb[0],s.rgb[1],s.rgb[2],state)
  if(there&&d<(low?120:260)*scale){const f0=-t.base/2-t.nose,[w,y,f]=t.head||[t.wide/2-.24,.7,f0],[wt,tail,b]=t.tail||[w,.76,f0+t.len]
   if(on){lampAt(O,-w,y,f,c.a,.62,.3,0);lampAt(O,w,y,f,c.a,.62,.3,0)}
   const r=c.brake>.5?.85:on?.26:0;if(r){lampAt(O,-wt,tail,b,c.a+Math.PI,r,c.brake>.5?.3:.2,1);lampAt(O,wt,tail,b,c.a+Math.PI,r,c.brake>.5?.3:.2,1)}
   if(blink&&(L||Rr)&&d<110)for(const [on_,sx]of[[L,-1],[Rr,1]])if(on_){lampAt(O,sx*(w+.14),y,f,c.a+sx*.5,.7,.2,2);lampAt(O,sx*(wt+.1),tail,b,c.a+Math.PI-sx*.5,.7,.2,2)}}
  // what lies on the road
  if(there&&d<(low?90:190)*scale){const k=dark.count++;X.makeScale(t.wide+.75,1,t.len+.7);Y.makeTranslation(0,.035,(t.len/2-t.base/2-t.nose));dark.setMatrixAt(k,X.premultiply(Y).premultiply(O))
   if(on){const n=beam.count++,f=-t.base/2-t.nose;const q=height(c.x+ax*12,c.z+az*12);E.set(Math.atan2(q-hf,12),-c.a,0);Q.setFromEuler(E);X.compose(V.set(c.x+ax*(t.nose+7),(hf+q)/2+.05,c.z+az*(t.nose+7)),Q,ONE);beam.setMatrixAt(n,X.multiply(Y.makeScale(7.5,1,14.5)))}}
  return d}
 const out={W,N,B,G,near,types,eye,count,material,slots,
  mood(kind){lit=kind!=='day'},rain(v){rain=v},
  update(x,z,scale,car,dt){
   if(!W.limit){if(B.visible)B.visible=G.visible=near.group.visible=dark.visible=beam.visible=glow.mesh.visible=false;return}B.visible=G.visible=near.group.visible=true
   clock+=dt||0;pulse.value=clock%60;rain=U.zWet.value
   const C=S.userData.eye;if(C){C.getWorldDirection(V);const l=Math.hypot(V.x,V.z)||1;eye.x=C.position.x;eye.y=C.position.y;eye.z=C.position.z;eye.dx=V.x/l;eye.dz=V.z/l;eye.cos=Math.cos(Math.min(1.5,Math.atan(Math.tan(C.fov*.00873)*C.aspect)+.12))}
   me=car
   if(car&&!started){started=true;W.fill(car,beat.run)}
   if(car&&dt>0)W.step(dt,beat.run,car)
   if(dt>0)sink(dt)
   glow.begin();dark.count=beam.count=0
   // the nearest ones stand there in full, as many as the tier bears, as soon as their kind is here
   near.begin();line.length=0
   for(let i=0;i<count;i++){const c=W.cars[i],s=slots[i];if(!c||c.off){away(s);continue}if(s.type!==c.t||s.born!==c.born){s.type=c.t;s.born=c.born;s.level=s.shape=-1;s.rgb=paintOf(c.paint,c.t.colors).slice(0,3);s.cell=(CELL[c.t.tag]||CELL.white)(c);s.veil=s.kf=s.kr=0}
    const mx=(c.x+c.rx)/2,mz=(c.z+c.rz)/2,d=s.d=C?Math.hypot(mx-eye.x,mz-eye.z,Math.max(0,eye.y-height(mx,mz)-4)):Math.hypot(mx-x,mz-z);s.whole=null;s.level=levelOf(d,s.level<0?9:s.level);if(d<D.carLod1*1.5)near.want(c.t,d);if(s.level>0)continue;let k=line.length;while(k>0&&line[k-1].d>d)k--;line.splice(k,0,s)}
   for(let k=0,n=near.most+(D.full?6:0);k<line.length&&k<n;k++)line[k].whole=near.ready(line[k].type)||null
   for(let i=0;i<count;i++){const s=slots[i];if(s.type)s.level<4?place(W.cars[i],s,scale,dt):away(s)}near.end(dt)
   glow.end()
   dark.visible=dark.count>0;beam.visible=beam.count>0;dark.instanceMatrix.needsUpdate=beam.instanceMatrix.needsUpdate=true}}
 // for the settings (off, few, normal), and for the drone of Photo Mode, which may not fly through them
 S.userData.traffic={set(level){W.limit=Math.round(count*(SHARE[level]??1));if(!W.limit)W.clear();else if(!W.cars.some(c=>!c.off))started=false},bodies:()=>W.cars.filter(c=>!c.off&&W.limit).map(c=>{W.middle(c,o2);return {x:o2[0],z:o2[1],a:c.a,w:c.hw,h:c.len/2,high:c.t.high}})}
 return out
}
