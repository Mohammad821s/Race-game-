// The cars of the town as they are seen: all bodies and wheels in one draw, the soft dark under them in one, their lamps in one, the light they throw on the road in one.
// How they drive: traffic.js.  What they are: fleet.bin and its picture fleet.0.ktx2 (tools: fleetlist, fleetconv, fleetpack.mjs), models in credits.html.
import * as T from 'three'
import {U,sunlit,leaning} from './walls.js'
import {owns} from './light.js'
import {readKit} from './kit.js'
import {network,traffic} from './traffic.js'
import {gap,ground,height,zone,loadZone} from './collide.js'
import {collide} from '../circuit.js'
// How many are about, by tier.  A fixed number: who leaves the map or falls far behind comes back somewhere else.
export const COUNT=[14,20,28,32]
const SHARE={off:0,few:.5,normal:1},wish=()=>{try{return SHARE[localStorage.rushTraffic]??1}catch{return 1}}
// Colours as they are on Japanese streets: mostly white, black, silver
const PAINT=[[.84,.85,.86,30],[.02,.021,.024,22],[.42,.44,.46,15],[.16,.17,.19,9],[.62,.64,.62,6],[.03,.07,.2,6],[.36,.02,.03,5],[.25,.38,.5,3],[.5,.42,.32,2],[.05,.14,.1,2]]
const paintOf=(d,list=PAINT)=>{let s=0;for(const p of list)s+=p[3];let r=d*s;for(const p of list)if((r-=p[3])<=0)return p;return list[0]}
// make.x: 0 plain, 1 painted in the colour of the car, 2 cut out of its picture, 5 glass, 6 head lamp, 7 tail lamp, 8 left indicator, 9 right indicator, 10 a picture of the car: alpha is how much of its paint is there, the rest of its colour is in the picture
// make.y how rough, make.z how much metal, make.w which page
export function carMaterial(pages){
 const m=new T.MeshStandardMaterial({roughness:.4,metalness:0,side:T.DoubleSide}),lean=leaning()?'L':'';m.customProgramCacheKey=()=>'town-car'+lean+(pages?'p':'');if(pages)owns(m,{pages})
 m.userData.beat={value:0}
 m.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,{zNight:U.zNight,zWet:U.zWet,carBeat:m.userData.beat,...pages?{carMap:{value:pages}}:{}})
  sh.vertexShader='attribute vec4 tone,make;varying vec3 vTone;flat varying vec4 vMake;flat varying float vState;varying vec2 vPic;\n'+sh.vertexShader.replace('#include <color_vertex>',`vTone=tone.rgb*tone.rgb;vMake=make;vPic=uv;vState=0.;
   #ifdef USE_BATCHING_COLOR
    {int n=textureSize(batchingColorTexture,0).x,i=int(getIndirectIndex(gl_DrawID));vec4 c=texelFetch(batchingColorTexture,ivec2(i%n,i/n),0);vState=c.a;if(make.x>.5&&make.x<1.5)vTone*=c.rgb;else if(make.x>9.5)vTone=c.rgb;}
   #endif`).replace('#include <color_pars_vertex>','')
  sh.fragmentShader=(pages?'precision highp sampler2DArray;uniform sampler2DArray carMap;\n':'')+'uniform float zNight,zWet,carBeat;varying vec3 vTone;flat varying vec4 vMake;flat varying float vState;varying vec2 vPic;vec3 cLamp;\n'+sh.fragmentShader
   .replace('#include <color_pars_fragment>','').replace('#include <color_fragment>','')
   .replace('#include <map_fragment>',`vec4 pic=${pages?'texture(carMap,vec3(vPic,vMake.w))':'vec4(1.)'};int kind=int(vMake.x+.5),state=int(vState+.5),veil=state/16;cLamp=vec3(0.);
    if(veil>0&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<float(veil)/7.)discard;      // it stands between the camera and the player's car
    if(kind==2&&pic.a<.5)discard;
    diffuseColor.rgb=kind==10?pic.rgb+vTone*pic.a:pic.rgb*vTone;
    bool head=(state&1)!=0,brake=(state&2)!=0,blink=fract(carBeat*1.45)<.5;float lens=mix(.3,1.,smoothstep(.02,.5,max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b))));
    if(kind==6)cLamp=head?vec3(1.,.95,.86)*5.*lens:vec3(0.);
    else if(kind==7)cLamp=vec3(1.,.012,.006)*(brake?1.9:head?.5:0.)*lens;
    else if(kind==8)cLamp=vec3(1.,.36,.02)*((state&4)!=0&&blink?2.6:0.);
    else if(kind==9)cLamp=vec3(1.,.36,.02)*((state&8)!=0&&blink?2.6:0.);
    else if(kind==5)diffuseColor.rgb=vec3(.012,.014,.015);`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=kind==5?.08:kind==1||kind==10?mix(vMake.y/255.,.16,zWet*.5):mix(vMake.y/255.,.3,zWet*.4);')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=vMake.z/255.;')
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=cLamp;')
  sunlit(sh,{out:'.9'})
 }
 return m
}
// ---- stand-ins: a car of a few boxes, for a file that does not come
const KIND={plain:0,paint:1,glass:5,head:6,tail:7,left:8,right:9}
function boxes(list){const P=[],N=[],K=[],C=[],I=[]
 for(const [x0,y0,z0,x1,y1,z1,kind,col=[.5,.5,.5],rough=90,metal=0,inset=0]of list){const c=[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[x0+inset,y1,z0+inset*1.6],[x1-inset,y1,z0+inset*1.6],[x1-inset,y1,z1-inset],[x0+inset,y1,z1-inset]]
  for(const f of[[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7],[3,2,1,0]]){const [a,b,d,e]=f.map(i=>c[i]),u=[0,1,2].map(i=>b[i]-a[i]),v=[0,1,2].map(i=>e[i]-a[i]);let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=-Math.hypot(...n)||1;n=n.map(q=>q/l);const k=P.length/3;for(const q of[a,b,d,e]){P.push(...q);N.push(...n.map(q=>Math.round(q*127)),0);C.push(...col.map(q=>Math.round(Math.sqrt(q)*255)),255);K.push(KIND[kind],rough,metal,0)}I.push(k,k+2,k+1,k,k+3,k+2)}}
 return shape(P,N,C,K,I)}
function shape(P,N,C,K,I){const g=new T.BufferGeometry(),n=P.length/3;g.setAttribute('position',new T.BufferAttribute(new Float32Array(P),3));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(N),4,true));g.setAttribute('uv',new T.BufferAttribute(new Uint16Array(n*2),2,true));g.setAttribute('tone',new T.BufferAttribute(new Uint8Array(C),4,true));g.setAttribute('make',new T.BufferAttribute(new Uint8Array(K),4));g.setIndex(new T.BufferAttribute(new Uint32Array(I),1));return g}
function wheel(r,w){const P=[],N=[],C=[],K=[],I=[],n=14;for(const [x,s]of[[-w/2,-1],[w/2,1]]){const k=P.length/3;P.push(x*.8,0,0);N.push(s*127,0,0,0);C.push(200,200,205,255);K.push(0,90,160,0);for(let i=0;i<n;i++){const a=i/n*6.283;P.push(x,Math.cos(a)*r*(i%2?.62:.66),Math.sin(a)*r*(i%2?.62:.66));N.push(s*127,0,0,0);C.push(i%4<2?200:90,i%4<2?200:90,i%4<2?205:95,255);K.push(0,90,160,0)}for(let i=0;i<n;i++)I.push(k,k+1+i,k+1+(i+1)%n)}
 const k=P.length/3;for(let i=0;i<=n;i++){const a=i/n*6.283,c=Math.cos(a),s=Math.sin(a);for(const x of[-w/2,w/2]){P.push(x,c*r,s*r);N.push(0,Math.round(c*127),Math.round(s*127),0);C.push(48,48,50,255);K.push(0,220,0,0)}}for(let i=0;i<n;i++){const a=k+i*2;I.push(a,a+1,a+2,a+1,a+3,a+2)}return shape(P,N,C,K,I)}
export function standIn(t){const w=t.wide/2,f=-t.base/2-t.nose,b=t.len+f,h=t.high||1.45,box=t.box,hood=box?h*.45:h*.52,y0=.2,dark=[.02,.02,.022],lamp=[.7,.7,.7]
 const body=boxes([[-w,y0,f,w,hood,b,'paint',[1,1,1],70,0,.05],[-w*.92,hood,box?f+.1:f+t.len*.27,w*.92,h,box?f+1.5:b-t.len*.12,'glass',[.4,.45,.5],20,0,.16],...box?[[-w,hood*.8,f+1.7,w,h*1.12,b,'plain',[.8,.8,.8],120,0,.02]]:[[-w*.86,h-.02,f+t.len*.27+.3,w*.86,h+.03,b-t.len*.12-.16,'paint',[1,1,1],70,0,.02]],
  [-w+.08,.62,f-.015,-w+.42,.78,f+.1,'head',lamp,30],[w-.42,.62,f-.015,w-.08,.78,f+.1,'head',lamp,30],[-w+.06,.66,b-.1,-w+.34,.86,b+.015,'tail',[.3,.01,.01],40],[w-.34,.66,b-.1,w-.06,.86,b+.015,'tail',[.3,.01,.01],40],
  [-w-.004,.62,f+.02,-w+.07,.78,f+.12,'left',[.5,.25,.05],40],[w-.07,.62,f+.02,w+.004,.78,f+.12,'right',[.5,.25,.05],40],[-w-.004,.66,b-.12,-w+.05,.86,b+.016,'left',[.5,.25,.05],40],[w-.05,.66,b-.12,w+.004,.86,b+.016,'right',[.5,.25,.05],40]])
 const far=boxes([[-w,y0,f,w,hood,b,'paint',[1,1,1],70,0,.05],[-w*.9,hood,box?f+.1:f+t.len*.27,w*.9,h,b-t.len*.1,box?'plain':'glass',box?[.8,.8,.8]:[.4,.45,.5],30,0,.16],[-w+.1,.02,f+t.nose-.3,w-.1,.5,f+t.nose+.3,'plain',dark,200],[-w+.1,.02,f+t.nose+t.base-.3,w-.1,.5,f+t.nose+t.base+.3,'plain',dark,200]])
 return {near:body,far,wheel:wheel(t.radius,.2)}}
export const PLAIN=[
 {id:'kei',len:3.4,wide:1.48,high:1.7,base:2.45,nose:.6,radius:.28,mass:850,share:4},{id:'saloon',len:4.6,wide:1.75,high:1.45,base:2.7,nose:.85,radius:.32,mass:1350,share:5},{id:'hatch',len:4,wide:1.7,high:1.5,base:2.55,nose:.78,radius:.31,mass:1100,share:3},
 {id:'suv',len:4.6,wide:1.83,high:1.68,base:2.66,nose:.9,radius:.35,mass:1650,share:3},{id:'van',len:4.8,wide:1.7,high:1.98,base:2.57,nose:.95,radius:.32,mass:1800,share:3},{id:'truck',len:6.2,wide:2.05,high:2.3,base:3.4,nose:1.1,radius:.38,mass:4200,share:1.6,turn:7,box:true}]
// ---- all together.  Answers an update for every frame.
export async function fleet(S,beat,J,{tier=2,low=false,night=false,file=null}={}){
 await loadZone();const N=network(J)
 const [kit,pages]=file||[null,null],types=kit?Object.keys(kit.things).filter(id=>kit.things[id].info).map(id=>({id,...kit.things[id].info})):PLAIN.map(t=>({...t}))
 // a car's shapes: near, mid and far (its wheels in it), a wheel near and mid. A weak phone never holds the near ones.
 const parts=types.map(t=>{if(!kit){const s=standIn(t);return [s.near,s.near,s.far,s.wheel,s.wheel]}const o=kit.things[t.id],w=kit.things[t.id+'_w'];return [low?null:o.near,o.mid,o.far,low?null:w.near,w.mid]})
 const count=COUNT[tier],eye={x:0,z:0,dx:0,dz:-1,cos:.2,y:3}
 // Nobody sees a place that lies behind the camera or behind a house.
 const hidden=(x,z)=>{const dx=x-eye.x,dz=z-eye.z,d=Math.hypot(dx,dz);if(d<24||!(d<1e4))return false;if((dx*eye.dx+dz*eye.dz)/d<eye.cos)return true;if(eye.y>25)return false;let solid=0;for(let t=5;t<d-3;t+=2.4)if(gap(eye.x+dx/d*t,eye.z+dz/d*t)<-.8&&++solid>2)return true;return false}
 const clear=(x,z,r)=>gap(x,z)>r&&ground(x,z)===0
 const W=traffic(N,types,{count,seed:1+Math.floor(Math.random()*1e6),hidden,clear,reach:[90,low?230:290]});W.limit=Math.round(count*wish())
 // ---- one draw for bodies and wheels
 const shapes=new Set(parts.flat().filter(Boolean)),verts=[...shapes].reduce((s,g)=>s+g.attributes.position.count,0),corners=[...shapes].reduce((s,g)=>s+g.index.count,0)
 const material=carMaterial(pages),B=new T.BatchedMesh(count*5,verts,corners,material);B.name=tier<2?'zone prop cars':'zone lit cars';B.frustumCulled=false;B.sortObjects=false;B.castShadow=!low;B.receiveShadow=true
 {const id=new Map();for(const g of shapes)id.set(g,B.addGeometry(g));for(const [i,p]of parts.entries())types[i].g=p.map(g=>id.get(g))}
 const O=new T.Matrix4(),X=new T.Matrix4(),Y=new T.Matrix4(),col=new T.Color(),E=new T.Euler(0,0,0,'YXZ'),Q=new T.Quaternion(),V=new T.Vector3(),ONE=new T.Vector3(1,1,1),slots=[]
 for(let i=0;i<count;i++){const s={body:B.addInstance(0),wheels:[0,1,2,3].map(()=>B.addInstance(0)),type:null,level:-1,state:-1};B.setColorAt(s.body,col.setRGB(1,1,1));for(const w of s.wheels){B.setColorAt(w,col);B.setVisibleAt(w,false)}B.setVisibleAt(s.body,false);slots.push(s)}
 S.add(B)
 // ---- the soft dark under them, and their light on the road: flat patches that lie on the street
 const spotMap=(draw)=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),d=g.createImageData(64,64);for(let y=0;y<64;y++)for(let x=0;x<64;x++){const v=draw((x+.5)/32-1,(y+.5)/32-1),o=(y*64+x)*4;d.data[o]=d.data[o+1]=d.data[o+2]=255;d.data[o+3]=Math.round(255*Math.max(0,Math.min(1,v)))}g.putImageData(d,0,0);const t=new T.CanvasTexture(c);t.colorSpace=T.NoColorSpace;return t}
 const soft=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
 const flat=(name,map,color,opt,order)=>{const g=new T.PlaneGeometry(1,1);g.rotateX(-Math.PI/2);const m=new T.InstancedMesh(g,new T.MeshBasicMaterial({map,color,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,...opt}),count);m.name=name;m.frustumCulled=false;m.renderOrder=order;m.count=0;S.add(m);return m}
 const dark=flat('zone paint cars',spotMap((x,y)=>(1-soft(.52,1,Math.abs(x)))*(1-soft(.7,1,Math.abs(y)))),0x000000,{opacity:.72},-4)
 const beam=flat('zone paint beams',spotMap((x,y)=>{const u=(1-y)/2,w=.2+u*.72,l=Math.abs(Math.abs(x)-.16*(1-u*.4));return Math.exp(-((l/w)**2)*3.2)*soft(0,.12,u)*(1-soft(.35,1,u))*.9}),new T.Color(.5,.44,.34),{blending:T.AdditiveBlending,opacity:.27},-3)
 // ---- lamps: a soft glow round each, turned to the eye, only seen from the side it shines to
 const MANY=count*8,at=new Float32Array(MANY*4),shine=new Float32Array(MANY*4),lg=new T.InstancedBufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));lg.setIndex([0,1,2,0,2,3]);const la=new T.InstancedBufferAttribute(at,4).setUsage(T.DynamicDrawUsage),ls=new T.InstancedBufferAttribute(shine,4).setUsage(T.DynamicDrawUsage);lg.setAttribute('at',la);lg.setAttribute('shine',ls);lg.instanceCount=0
 const lm=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{gain:{value:1}},
  vertexShader:`attribute vec4 at,shine;varying vec2 q;varying vec3 c;uniform float gain;
   void main(){q=position.xy;vec3 eye=cameraPosition-at.xyz;float far=length(eye);eye/=far;vec2 way=vec2(sin(at.w),-cos(at.w));float face=smoothstep(.02,.75,dot(eye.xz,way));
    vec3 col=shine.w<.5?vec3(1.,.93,.8):shine.w<1.5?vec3(1.,.06,.025):vec3(1.,.42,.04);c=col*shine.x*face*gain*exp(-far*.0035);
    vec4 v=viewMatrix*vec4(at.xyz+vec3(way.x,0.,way.y)*.06,1.);v.xy+=position.xy*max(shine.y,far*.0032);gl_Position=projectionMatrix*v;vec4 n=projectionMatrix*vec4(v.xyz*(1.-min(.5,.3/far)),1.);gl_Position.z=n.z/n.w*gl_Position.w;if(shine.x*face<.01)gl_Position=vec4(2.,2.,2.,1.);}`,
  fragmentShader:`varying vec2 q;varying vec3 c;void main(){float d=dot(q,q),a=exp(-d*5.5)*(1.-smoothstep(.6,1.,d))+.9*exp(-d*60.);gl_FragColor=vec4(c*a,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`});const lamps=new T.Mesh(lg,lm);lamps.name='zone lit carlamps';lamps.frustumCulled=false;lamps.renderOrder=6;S.add(lamps)
 let nl=0;const lampAt=(M,x,y,z,a,power,size,kind)=>{if(nl>=MANY)return;V.set(x,y,z).applyMatrix4(M);at.set([V.x,V.y,V.z,a],nl*4);shine.set([power,size,0,kind],nl*4);nl++}
 // ---- a blow between the player's car and one of these: the game's own rule for two cars (circuit.js)
 const o2=[0,0],body={x:0,z:0,a:0,w:1,h:2,vx:0,vz:0,yaw:0,inv:1,loose:0,hit:0}
 const wall=(b,c)=>{const g=gap(b.x,b.z),need=c.hw+.15;if(g>=need)return;const n=.6,ax=gap(b.x+n,b.z)-gap(b.x-n,b.z),az=gap(b.x,b.z+n)-gap(b.x,b.z-n),l=Math.hypot(ax,az);if(l<1e-3)return;const ux=ax/l,uz=az/l,into=b.vx*ux+b.vz*uz;b.x+=ux*(need-g);b.z+=uz*(need-g);if(into<0){b.vx-=ux*into*1.3;b.vz-=uz*into*1.3;b.yaw*=.6}}
 const meet=p=>{for(const c of W.cars){if(c.off||Math.abs(c.x-p.x)>9||Math.abs(c.z-p.z)>9)continue;W.middle(c,o2);const l=c.loose;Object.assign(body,{x:o2[0],z:o2[1],a:c.a,w:c.hw,h:c.len/2,vx:l?l.vx:Math.sin(c.a)*c.v,vz:l?l.vz:-Math.cos(c.a)*c.v,yaw:0,inv:1500/c.t.mass,loose:0,hit:0})
  const vx=body.vx,vz=body.vz;if(!collide(p,body))continue;W.strike(c,body.vx-vx,body.vz-vz,body.yaw*1.6,wall);c.loose.x+=body.x-o2[0];c.loose.z+=body.z-o2[1]}}
 zone.meet=meet;(S.userData.impostorTargets||=[]).push({dispose(){if(zone.meet===meet)zone.meet=null}})
 let started=false,clock=0,lit=night,rain=0,me=null
 const veil=(c,t)=>{if(!me||c.near>18||Math.hypot(eye.x-me.x,eye.z-me.z)>15)return 0;W.middle(c,o2);const sn=Math.sin(c.a),cs=Math.cos(c.a),g=height(o2[0],o2[1]);let t0=0,t1=1;const cut=(p,q,lo,hi)=>{const d=q-p;if(Math.abs(d)<1e-6){if(p<lo||p>hi)t1=-1;return}const a=(lo-p)/d,b=(hi-p)/d;t0=Math.max(t0,Math.min(a,b));t1=Math.min(t1,Math.max(a,b))}
  const ex=eye.x-o2[0],ez=eye.z-o2[1],px=me.x-o2[0],pz=me.z-o2[1];cut(ex*cs+ez*sn,px*cs+pz*sn,-c.hw-.3,c.hw+.3);cut(ex*sn-ez*cs,px*sn-pz*cs,-c.len/2-.3,c.len/2+.3);cut(eye.y-g,1.1+height(me.x,me.z)-g,-.5,(t.high||1.5)+.2);return t0<t1?6:0}
 const place=(c,s,x,z,scale,dt)=>{
  const t=c.t;if(s.type!==c.t||s.born!==c.born){s.type=t;s.born=c.born;s.level=-1;s.rgb=t.paint||paintOf(c.paint,t.colors)}
  const ax=Math.sin(c.a),az=-Math.cos(c.a),mx=(c.x+c.rx)/2,mz=(c.z+c.rz)/2,hf=height(c.x,c.z),hr=height(c.rx,c.rz),hs=height(mx-az*.8,mz+ax*.8)-height(mx+az*.8,mz-ax*.8),d=Math.hypot(mx-x,mz-z)
  E.set(Math.atan2(hf-hr,c.base)+(c.dip||0),-c.a,Math.atan2(hs,1.6)*1+(c.lean||0));Q.setFromEuler(E);O.compose(V.set(mx,(hf+hr)/2,mz),Q,ONE)
  const level=!low&&d<(tier<2?18:30)*scale?0:d<(low?26:tier<2?46:78)*scale?1:2
  if(level!==s.level){s.level=level;B.setGeometryIdAt(s.body,t.g[level]);for(const w of s.wheels){if(level<2)B.setGeometryIdAt(w,t.g[3+level]);B.setVisibleAt(w,level<2)}}
  B.setVisibleAt(s.body,true);B.setMatrixAt(s.body,O)
  if(level<2)for(let i=0;i<4;i++){const front=i<2,left=i%2;X.makeTranslation((left?-1:1)*(t.track||t.wide/2-.12),t.radius,(front?-1:1)*t.base/2);Y.makeRotationFromEuler(E.set(left?c.roll:-c.roll,(front?-c.steer:0)+(left?Math.PI:0),0));B.setMatrixAt(s.wheels[i],X.multiply(Y).premultiply(O))}
  if(dt>0){const v=veil(c,t);s.veil=(s.veil||0)+Math.max(-dt*24,Math.min(dt*24,v-(s.veil||0)))}const thin=Math.round(s.veil||0)
  if(thin!==s.thin){s.thin=thin;for(const w of s.wheels)B._colorsTexture.image.data[w*4+3]=thin*16;B._colorsTexture.needsUpdate=true}
  // lamps: at dusk, at night and in rain the lights are on
  const on=lit||rain>.15,blink=clock*1.45%1<.5,L=c.hazard||c.signal<0,Rr=c.hazard||c.signal>0,state=(on?1:0)+(c.brake>.5?2:0)+(L?4:0)+(Rr?8:0)+thin*16
  if(state!==s.state||s.painted!==c.born){s.state=state;s.painted=c.born;B.setColorAt(s.body,col.setRGB(s.rgb[0],s.rgb[1],s.rgb[2]));B._colorsTexture.image.data[s.body*4+3]=state}
  if(d<(low?120:260)*scale){const f0=-t.base/2-t.nose,[w,y,f]=t.head||[t.wide/2-.24,.7,f0],[wt,tail,b]=t.tail||[w,.76,f0+t.len]
   if(on){lampAt(O,-w,y,f,c.a,.62,.3,0);lampAt(O,w,y,f,c.a,.62,.3,0)}
   const r=c.brake>.5?.85:on?.26:0;if(r){lampAt(O,-wt,tail,b,c.a+Math.PI,r,c.brake>.5?.3:.2,1);lampAt(O,wt,tail,b,c.a+Math.PI,r,c.brake>.5?.3:.2,1)}
   if(blink&&(L||Rr)&&d<110)for(const [on_,sx]of[[L,-1],[Rr,1]])if(on_){lampAt(O,sx*(w+.14),y,f,c.a+sx*.5,.7,.2,2);lampAt(O,sx*(wt+.1),tail,b,c.a+Math.PI-sx*.5,.7,.2,2)}}
  // what lies on the road
  if(d<(low?90:190)*scale){const k=dark.count++;X.makeScale(t.wide+.75,1,t.len+.7);Y.makeTranslation(0,.035,(t.len/2-t.base/2-t.nose));dark.setMatrixAt(k,X.premultiply(Y).premultiply(O))
   if(on){const n=beam.count++,f=-t.base/2-t.nose;const q=height(c.x+ax*12,c.z+az*12);E.set(Math.atan2(q-hf,12),-c.a,0);Q.setFromEuler(E);X.compose(V.set(c.x+ax*(t.nose+7),(hf+q)/2+.05,c.z+az*(t.nose+7)),Q,ONE);beam.setMatrixAt(n,X.multiply(Y.makeScale(7.5,1,14.5)))}}
  return d}
 const out={W,N,B,eye,count,material,
  mood(kind){lit=kind!=='day'},rain(v){rain=v},
  update(x,z,scale,car,dt){
   if(!W.limit){if(B.visible){B.visible=dark.visible=beam.visible=lamps.visible=false}return}B.visible=true
   clock+=dt||0;material.userData.beat.value=clock%60;rain=U.zWet.value
   const C=S.userData.eye;if(C){C.getWorldDirection(V);const l=Math.hypot(V.x,V.z)||1;eye.x=C.position.x;eye.y=C.position.y;eye.z=C.position.z;eye.dx=V.x/l;eye.dz=V.z/l;eye.cos=Math.cos(Math.min(1.5,Math.atan(Math.tan(C.fov*.00873)*C.aspect)+.12))}
   me=car
   if(car&&!started){started=true;W.fill(car,beat.run)}
   if(car&&dt>0)W.step(dt,beat.run,car)
   nl=0;dark.count=beam.count=0
   for(let i=0;i<count;i++){const c=W.cars[i],s=slots[i];if(!c||c.off){if(s.level!==-1){s.level=-1;s.type=null;B.setVisibleAt(s.body,false);for(const w of s.wheels)B.setVisibleAt(w,false)}continue}place(c,s,x,z,scale,dt)}
   lg.instanceCount=nl;lamps.visible=nl>0;if(nl){la.clearUpdateRanges();ls.clearUpdateRanges();la.addUpdateRange(0,nl*4);ls.addUpdateRange(0,nl*4);la.needsUpdate=ls.needsUpdate=true}
   dark.visible=dark.count>0;beam.visible=beam.count>0;dark.instanceMatrix.needsUpdate=beam.instanceMatrix.needsUpdate=true}}
 // for the settings (off, few, normal), and for the drone of Photo Mode, which may not fly through them
 S.userData.traffic={set(level){W.limit=Math.round(count*(SHARE[level]??1));if(!W.limit)W.clear();else if(!W.cars.some(c=>!c.off))started=false},bodies:()=>W.cars.filter(c=>!c.off&&W.limit).map(c=>{W.middle(c,o2);return {x:o2[0],z:o2[1],a:c.a,w:c.hw,h:c.len/2,high:c.t.high}})}
 return out
}
