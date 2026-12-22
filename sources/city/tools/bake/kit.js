// The facade workshop: small 3D wall modules (metres, x right, y up, z towards the street) from boxes, holes, frames, pipes and models,
// rendered straight from the front into colour, normal, depth and masks. A module repeats sideways every W metres and, for upper floors, upwards.
import * as T from 'three'
import {GLTFLoader} from '../GLTFLoader.js'
export const W=10.8,BAY=2.7
const tl=new T.TextureLoader(),texs=new Map()
export const pending=[]
const load=(f,srgb)=>{const k=f+srgb;if(!texs.has(k)){const p=tl.loadAsync(f).then(t=>{t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=8;return t});pending.push(p.catch(e=>console.error('texture missing '+f)));texs.set(k,p)}return texs.get(k)}
const VS=`varying vec3 vP,vN;varying vec2 vU;varying vec3 vC;
#ifdef USE_COLOR
#endif
uniform float own;
void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vU=uv;gl_Position=projectionMatrix*viewMatrix*w;}`
const FS=`precision highp float;varying vec3 vP,vN;varying vec2 vU;
uniform int mode;uniform float own,hasA,hasN,hasR,rough,glass,tintable,bump,metal,emit,cut,saturate_;uniform vec2 size,shift;uniform vec3 color;
uniform sampler2D tA,tN,tR,tShadow;uniform mat4 lightM;uniform vec3 lightD;uniform float lightW,zTop,zDeep;
float shade(){vec3 p=(lightM*vec4(vP+vN*.012,1.)).xyz;p=p*.5+.5;if(p.x<0.||p.y<0.||p.x>1.||p.y>1.)return 1.;vec2 e=1./vec2(textureSize(tShadow,0));float s=0.;for(int i=0;i<4;i++){vec2 o=(vec2(float(i&1),float(i>>1))-.5)*e;s+=step(p.z-.0009,texture2D(tShadow,p.xy+o).r);}return s*.25;}
void main(){
 vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;
 vec2 uv;vec3 a=abs(n);vec3 t,b;
 if(own>.5){uv=vU;vec3 q1=dFdx(vP),q2=dFdy(vP);vec2 s1=dFdx(uv),s2=dFdy(uv);t=normalize(q1*s2.y-q2*s1.y+vec3(1e-9));b=normalize(cross(n,t));t=cross(b,n);}
 else if(a.z>=a.x&&a.z>=a.y){uv=vP.xy/size;t=vec3(1,0,0);b=vec3(0,1,0);}else if(a.x>=a.y){uv=vec2(vP.z*sign(-n.x),vP.y)/size;t=vec3(0,0,-sign(n.x));b=vec3(0,1,0);}else{uv=vP.xz/size;t=vec3(1,0,0);b=vec3(0,0,-1);}
 uv+=shift;
 vec4 A=hasA>.5?texture2D(tA,uv):vec4(1.);if(A.a<cut)discard;
 vec3 col=A.rgb*color;float g=dot(col,vec3(.3,.59,.11));col=mix(vec3(g),col,saturate_);
 if(mode==0){gl_FragColor=vec4(col,1.);return;}
 if(hasN>.5){vec3 d=texture2D(tN,uv).xyz*2.-1.;d.xy*=bump;n=normalize(t*d.x+b*d.y+n*d.z);}
 if(mode==1){gl_FragColor=vec4(n.x*.5+.5,n.y*.5+.5,clamp(1.+(vP.z-zTop)/zDeep,0.,1.),1.);return;}
 if(mode==2){float r=hasR>.5?texture2D(tR,uv).r*rough:rough;float q=mix(clamp(r,.2,.92),0.,glass);if(emit>.5)q=1.;gl_FragColor=vec4(q,tintable,emit,1.);return;}
 float l=max(dot(n,lightD),0.);if(dot(vN,lightD)<=0.&&gl_FrontFacing)l=0.;
 gl_FragColor=vec4(vec3(l*shade()*lightW),1.);
}`
const shared={mode:{value:0},tShadow:{value:null},lightM:{value:new T.Matrix4()},lightD:{value:new T.Vector3()},lightW:{value:1},zTop:{value:0},zDeep:{value:1.6}}
const white=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);white.needsUpdate=true
// A surface. Photo: a folder of cc0/ (size: metres one picture covers). tint: takes the building's own colour in the game.
export function mat(o={}){
 const u={...shared,own:{value:o.own?1:0},hasA:{value:0},hasN:{value:0},hasR:{value:0},rough:{value:o.rough??.8},glass:{value:o.glass?1:0},tintable:{value:o.tint?1:0},bump:{value:o.bump??1},metal:{value:o.metal??0},emit:{value:o.emit??0},cut:{value:o.cut??0},saturate_:{value:o.sat??1},size:{value:new T.Vector2(1,1)},shift:{value:new T.Vector2(o.sx||0,o.sy||0)},color:{value:new T.Color(...(o.color||[1,1,1]))},tA:{value:o.map||white},tN:{value:white},tR:{value:white}}
 const m=new T.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:FS,side:T.DoubleSide});m.userData={size:o.size||1,sizeY:o.sizeY,glass:!!o.glass,o}
 if(o.map)u.hasA.value=1
 if(o.photo){const d='/cc0/'+o.photo+'/';load(d+'Color.jpg',true).then(t=>{u.tA.value=t;u.hasA.value=1}).catch(()=>{});if(o.bump!==0)load(d+'NormalGL.jpg',false).then(t=>{u.tN.value=t;u.hasN.value=1}).catch(()=>{});load(d+'Roughness.jpg',false).then(t=>{u.tR.value=t;u.hasR.value=1;u.rough.value=o.rough??1}).catch(()=>{})}
 return m
}
export const G={T,W,BAY}
export class Module{
 constructor(h,ground=false){this.h=h;this.ground=ground;this.g=new T.Group();this.mats=new Set()}
 add(geo,m,x=0,y=0,z=0){const e=new T.Mesh(geo,m);e.position.set(x,y,z);this.g.add(e);this.mats.add(m);return e}
 // corners x0..x1, y0..y1, z0..z1
 box(x0,x1,y0,y1,z0,z1,m){const e=this.add(new T.BoxGeometry(Math.abs(x1-x0),Math.abs(y1-y0),Math.abs(z1-z0)),m,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2);return e}
 quad(x0,x1,y0,y1,z,m){return this.add(new T.PlaneGeometry(x1-x0,y1-y0),m,(x0+x1)/2,(y0+y1)/2,z)}
 // a wall with rectangular holes [x0,x1,y0,y1,depth]: front pieces between them, and the sides of each hole
 wall(x0,x1,y0,y1,z,m,holes=[],side=m){
  const X=[x0,x1],Y=[y0,y1];for(const h of holes){X.push(h[0],h[1]);Y.push(h[2],h[3])}
  const u=a=>[...new Set(a.map(v=>+v.toFixed(4)))].filter((v,i,l)=>true).sort((a,b)=>a-b),xs=u(X).filter(v=>v>=x0-1e-6&&v<=x1+1e-6),ys=u(Y).filter(v=>v>=y0-1e-6&&v<=y1+1e-6)
  for(let j=0;j+1<ys.length;j++){let run=null;for(let i=0;i+1<xs.length;i++){const cx=(xs[i]+xs[i+1])/2,cy=(ys[j]+ys[j+1])/2,open=holes.some(h=>cx>h[0]&&cx<h[1]&&cy>h[2]&&cy<h[3]);if(open){if(run!==null)this.quad(run,xs[i],ys[j],ys[j+1],z,m);run=null}else if(run===null)run=xs[i]}
   if(run!==null)this.quad(run,xs[xs.length-1],ys[j],ys[j+1],z,m)}
  for(const [a,b,c,d,dp=.18] of holes){const t=.001
   const s=(px,py,pz,w,h,rx,ry)=>{const e=this.add(new T.PlaneGeometry(w,h),side,px,py,pz);e.rotation.set(rx,ry,0)}
   s(a,(c+d)/2,z-dp/2,dp,d-c,0,Math.PI/2);s(b,(c+d)/2,z-dp/2,dp,d-c,0,-Math.PI/2);s((a+b)/2,c,z-dp/2,b-a,dp,-Math.PI/2,0);s((a+b)/2,d,z-dp/2,b-a,dp,Math.PI/2,0)}
 }
 cyl(x,y0,y1,z,r,m,seg=14){return this.add(new T.CylinderGeometry(r,r,y1-y0,seg),m,x,(y0+y1)/2,z)}
 rod(x0,x1,y,z,r,m){const e=this.add(new T.CylinderGeometry(r,r,x1-x0,10),m,(x0+x1)/2,y,z);e.rotation.z=Math.PI/2;return e}
 disc(x,y,z,r,dp,m){const e=this.add(new T.CylinderGeometry(r,r,dp,24),m,x,y,z);e.rotation.x=Math.PI/2;return e}
 ball(x,y,z,r,m,sy=1){const e=this.add(new T.SphereGeometry(r,24,18),m,x,y,z);e.scale.y=sy;return e}
}
// ---- models
const gl=new GLTFLoader(),cache=new Map()
export async function model(file){if(!cache.has(file))cache.set(file,gl.loadAsync(file).then(g=>g.scene));const s=(await cache.get(file)).clone(true);s.updateMatrixWorld(true);return s}
// Put a model in: its box centred on x, standing on y, its front face at z (front = towards +z after ry). h or w: real size in metres.
export async function place(M,file,{x=0,y=0,z=0,ry=0,h,w,back=false,pick,mul=1,flat=0,tint=false}={}){
 const s=await model(file),o=new T.Group();o.add(s);s.rotation.y=ry;s.updateMatrixWorld(true)
 if(pick)s.traverse(e=>{if(e.isMesh&&!pick(e))e.visible=false})
 const b=new T.Box3();s.traverse(e=>{if(e.isMesh&&e.visible)b.expandByObject(e)});const k=h?h/(b.max.y-b.min.y):w?w/(b.max.x-b.min.x):1
 s.traverse(e=>{if(!e.isMesh||!e.visible)return;const old=[].concat(e.material)[0],m=mat({own:true,rough:old.roughness??.8,color:[old.color?.r*mul,old.color?.g*mul,old.color?.b*mul],map:old.map||null,cut:old.alphaTest||old.transparent?.4:0,tint});if(old.map){old.map.wrapS=old.map.wrapT=T.RepeatWrapping}
  if(old.normalMap){m.uniforms.tN.value=old.normalMap;m.uniforms.hasN.value=1}if(old.emissiveMap&&!old.map){m.uniforms.tA.value=old.emissiveMap;m.uniforms.hasA.value=1;m.uniforms.color.value.set(1,1,1)}e.material=m;M.mats.add(m)})
 s.position.set(-(b.min.x+b.max.x)/2,-b.min.y,back?-b.min.z:-b.max.z);o.scale.set(k,k,flat?flat/(b.max.z-b.min.z):k);o.position.set(x,y,z);M.g.add(o);o.updateMatrixWorld(true);return {o,box:new T.Box3().setFromObject(o)}
}
// ---- the camera in front
const S=new T.Scene(),L=new T.Scene();let R
export function renderer(){if(R)return R;R=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});R.outputColorSpace=T.LinearSRGBColorSpace;R.toneMapping=T.NoToneMapping;document.body.append(R.domElement);return R}
const VQ='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'
// AO from many small suns: more from above (the sky), some from the street below (light off the pavement)
function suns(n){const o=[];for(let i=0;i<n;i++){const u=(i+.5)/n,ph=i*2.399963,z=Math.sqrt(1-u),r=Math.sqrt(u);let x=Math.cos(ph)*r,y=Math.sin(ph)*r;o.push([new T.Vector3(x,y,Math.max(z,.08)).normalize(),y>=0?1.25:.7])}return o}
export async function bake(M,{w=4096,ao=160,aoPower=1,deep=1.6}={}){
 await Promise.allSettled(pending);await new Promise(r=>setTimeout(r,0))
 const r=renderer(),h=Math.round(w*M.h/W/4)*4
 // repeat sizes that fit the module whole
 for(const m of M.mats){const s=m.userData.size,sy=m.userData.sizeY||s;m.uniforms.size.value.set(W/Math.max(1,Math.round(W/s)),M.ground?sy:M.h/Math.max(1,Math.round(M.h/sy)))}
 S.clear();const copies=[];for(let i=-1;i<=1;i++)for(let j=M.ground?0:-1;j<=(M.ground?0:1);j++){const c=i||j?M.g.clone():M.g;c.position.set(i*W,j*M.h,0);S.add(c);copies.push(c)}
 if(M.ground){const f=mat({color:[.5,.5,.5]}),p=new T.Mesh(new T.PlaneGeometry(60,12),f);p.rotation.x=-Math.PI/2;p.position.set(W/2,-.001,6);S.add(p);const up=new T.Mesh(new T.PlaneGeometry(60,6),f);up.position.set(W/2,M.h+3,M.upper??0);S.add(up)}
 S.updateMatrixWorld(true)
 const b=new T.Box3().setFromObject(M.g);shared.zTop.value=Math.max(0,M.front??Math.min(b.max.z,.9));shared.zDeep.value=deep
 const C=new T.OrthographicCamera(0,W,M.h,0,.01,40);C.position.set(0,0,20);C.updateMatrixWorld();C.updateProjectionMatrix()
 const opt={type:T.HalfFloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter,colorSpace:T.NoColorSpace},rt=()=>new T.WebGLRenderTarget(w,h,opt),A=rt(),N=rt(),K=rt(),O=new T.WebGLRenderTarget(w/2,h/2,{type:T.FloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter})
 const glass=[];S.traverse(o=>{if(o.isMesh&&o.material.userData.glass)glass.push(o)})
 const pass=(mode,t,showGlass)=>{shared.mode.value=mode;for(const g of glass)g.visible=showGlass;r.setRenderTarget(t);r.setClearColor(0,1);r.clear();r.render(S,C)}
 pass(0,A,false);pass(1,N,true);pass(2,K,true)
 // light from everywhere, glass left out so that what stands behind it is lit too
 for(const g of glass)g.visible=false
 const SZ=2048,sh=new T.WebGLRenderTarget(SZ,SZ,{depthTexture:new T.DepthTexture(SZ,SZ,T.UnsignedIntType)});sh.depthTexture.minFilter=sh.depthTexture.magFilter=T.NearestFilter
 const LC=new T.OrthographicCamera(-9,9,9,-9,.1,60),list=suns(ao),sum=list.reduce((s,[d,k])=>s+d.z*k,0)
 r.setRenderTarget(O);r.setClearColor(0,1);r.clear();r.autoClear=false
 const depthOnly=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide})
 for(const [d,k] of list){LC.position.set(W/2,M.h/2,0).addScaledVector(d,30);LC.up.set(0,Math.abs(d.y)>.95?0:1,Math.abs(d.y)>.95?1:0);LC.lookAt(W/2,M.h/2,0);LC.updateMatrixWorld()
  S.overrideMaterial=depthOnly;r.setRenderTarget(sh);r.clear();r.render(S,LC);S.overrideMaterial=null
  shared.mode.value=3;shared.tShadow.value=sh.depthTexture;shared.lightM.value.multiplyMatrices(LC.projectionMatrix,LC.matrixWorldInverse);shared.lightD.value.copy(d);shared.lightW.value=k/sum
  for(const m of everyMat(S)){m.blending=T.CustomBlending;m.blendSrc=T.OneFactor;m.blendDst=T.OneFactor;m.depthWrite=true;m.transparent=false}
  r.setRenderTarget(O);r.clearDepth();r.render(S,C)}
 for(const m of everyMat(S)){m.blending=T.NormalBlending}
 r.autoClear=true
 const out=(name,frag,uni)=>{const q=new T.Scene(),m=new T.ShaderMaterial({uniforms:uni,vertexShader:VQ,fragmentShader:'varying vec2 v;'+frag});q.add(new T.Mesh(new T.PlaneGeometry(2,2),m));const t=new T.WebGLRenderTarget(w,h,{type:T.UnsignedByteType});r.setRenderTarget(t);r.render(q,new T.OrthographicCamera(-1,1,1,-1,0,1));const px=new Uint8Array(w*h*4);r.readRenderTargetPixels(t,0,0,w,h,px);t.dispose();m.dispose();return px}
 const srgb='vec3 S(vec3 c){c=clamp(c,0.,1.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}'
 const col=out('col',`uniform sampler2D a,k,o,n;uniform float p,grime,H;${srgb}
  float h1(float x){return fract(sin(mod(x,97.)*12.9898)*43758.5453);}float ns(float x,float per){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(mod(i,per)),h1(mod(i+1.,per)),f);}
  float h2(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}float n2(vec2 q,vec2 per){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h2(mod(i,per)),h2(mod(i+vec2(1,0),per)),f.x),mix(h2(mod(i+vec2(0,1),per)),h2(mod(i+vec2(1,1),per)),f.x),f.y);}
  void main(){float g=texture2D(o,v).r;vec4 m=texture2D(k,v);vec3 c=texture2D(a,v).rgb;
   if(grime>0.&&m.r>.24){float z0=texture2D(n,v).b,s=0.;for(int i=1;i<=26;i++){float d=float(i)*.05;float z=texture2D(n,vec2(v.x,fract(v.y+d/H))).b;if(z>z0+.018){s=exp(-(d-.05)/.62);break;}}
    float X=v.x*10.8,st=smoothstep(.3,.85,ns(X*9.,97.2)*.6+ns(X*27.,291.6)*.4),bl=n2(vec2(v.x*12.,v.y*4.),vec2(12.,4.))*.6+n2(vec2(v.x*40.,v.y*13.),vec2(40.,13.))*.4;
    c*=1.-grime*(.62*s*(.25+.75*st)+.2*smoothstep(.45,.8,bl)+.16*(1.-g));c=mix(c,c*vec3(1.,.95,.86),grime*s*st*.6);}
   gl_FragColor=vec4(S(c*mix(1.,pow(clamp(g,0.,1.),p),m.r<.1?.75:1.)),m.g);}`,{a:{value:A.texture},k:{value:K.texture},o:{value:O.texture},n:{value:N.texture},p:{value:aoPower},grime:{value:M.grime??.5},H:{value:M.h}})
 const nor=out('nor','uniform sampler2D n,k;void main(){vec4 q=texture2D(n,v);gl_FragColor=vec4(q.rg,texture2D(k,v).r,q.b);}',{n:{value:N.texture},k:{value:K.texture}})
 const aoOut=out('ao','uniform sampler2D o;void main(){gl_FragColor=vec4(vec3(texture2D(o,v).r),1.);}',{o:{value:O.texture}})
 r.setRenderTarget(null);for(const t of[A,N,K,O,sh])t.dispose()
 return {w,h,col,nor,ao:aoOut,zTop:shared.zTop.value}
}
const everyMat=S=>{const s=new Set();S.traverse(o=>{if(o.isMesh)s.add(o.material)});return s}
// ---- pictures drawn by code: curtains, blinds, paper
export function draw(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');f(g,w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t}
