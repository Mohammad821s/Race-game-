// The Tokyo free-drive zone in the game's own scene: merged chunks on the hills, signs, street furniture, one sun shadow.
import * as T from 'three'
import {D} from '../distances.js'
import {distanceScale} from '../quality.js'
import {field,plant} from '../flora.js'
import {forecast} from '../weather.js'
import {zoneData} from './data.js'
import {pictures} from '../packed.js'
import {zoneIndex,buildRing,buildChunk,terrain} from './tokyo-build.js'
import {GLTFLoader} from '../GLTFLoader.js'
import {MeshoptDecoder} from '../meshopt_decoder.module.js'
// A real street prop (a Sketchfab model, credits in credits.html; packed by tools/sfbake.mjs): the meshes "near" and "far" of one
// file share their materials, so a prop costs one draw per material and level.
let realLoader
async function real(name){realLoader||=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(pictures)
 const {scene}=await realLoader.loadAsync(`zone/tk_${name}.glb`),out={near:[],far:[]};scene.updateMatrixWorld(true)
 scene.traverse(o=>{if(!o.isMesh)return;let l=o;while(l&&l.name!=='near'&&l.name!=='far')l=l.parent;const g=o.geometry.clone(),q=g.attributes.position
  if(!(q.array instanceof Float32Array)){const f=new Float32Array(q.count*3);for(let i=0;i<q.count;i++){f[i*3]=q.getX(i);f[i*3+1]=q.getY(i);f[i*3+2]=q.getZ(i)}g.setAttribute('position',new T.BufferAttribute(f,3))}   // packed as whole numbers: unpack before the part is moved to its place
  out[l?l.name:'near'].push([g.applyMatrix4(o.matrixWorld),o.material])})
 return out}
export const stats={}
const q=new URLSearchParams(location.search)
// A strip of equal pictures, packed for the graphics card (KTX2, tools: ktx.mjs) and kept packed in memory.
// A long strip comes in parts (the packer takes 11 million pixels at a time): their layers follow one another.
const sized=t=>t.mipmaps.reduce((a,m)=>a+m.data.byteLength,0)
async function strip(name,w,h,n,srgb){
 const per=Math.max(1,Math.min(n,Math.floor(11e6/(w*h)))),parts=await Promise.all(Array.from({length:Math.ceil(n/per)},(_,p)=>pictures.loadAsync(`zone/${name}.${p}.ktx2`)))
 let t=parts[0]
 if(parts.length>1){
  const mips=t.mipmaps.map((m,i)=>{const d=new m.data.constructor(parts.reduce((a,q)=>a+q.mipmaps[i].data.length,0));let o=0;for(const q of parts){d.set(q.mipmaps[i].data,o);o+=q.mipmaps[i].data.length}return {data:d,width:m.width,height:m.height}})
  t=new T.CompressedArrayTexture(mips,w,h,n,t.format,t.type);parts.forEach(q=>q.dispose())
 }
 Object.assign(t,{colorSpace:srgb?T.SRGBColorSpace:T.NoColorSpace,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,anisotropy:8});t.needsUpdate=true
 stats.texture=(stats.texture||0)+sized(t);return t
}
// ---- one sun shadow for everything that never moves, drawn once
const far={map:{value:null},matrix:{value:new T.Matrix4()},on:{value:0}}
const SUN_V='uniform mat4 farMatrix;varying vec4 vFar;varying vec3 vPlace;\n'
const SUN_F=`uniform highp sampler2DShadow farMap;uniform float farOn;varying vec4 vFar;varying vec3 vPlace;
 float farSun(){vec3 p=vFar.xyz/vFar.w;if(farOn<.5||p.x<0.||p.y<0.||p.x>1.||p.y>1.)return 1.;p.z-=.0011;float s=0.;vec2 e=vec2(.75/float(textureSize(farMap,0).x));
  s+=texture(farMap,p+vec3(e.x,e.y,0.))+texture(farMap,p+vec3(-e.x,e.y,0.))+texture(farMap,p+vec3(e.x,-e.y,0.))+texture(farMap,p+vec3(-e.x,-e.y,0.));return s*.25;}\n`
const LIGHTS=T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );\n\t\tdirectLight.color *= farSun();')
function sunlit(sh){
 Object.assign(sh.uniforms,{farMap:far.map,farMatrix:far.matrix,farOn:far.on})
 sh.vertexShader=SUN_V+sh.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
  vec4 wp=vec4(transformed,1.);vec3 wn=objectNormal;
  #ifdef USE_INSTANCING
   wp=instanceMatrix*wp;wn=mat3(instanceMatrix)*wn;
  #endif
  wp=modelMatrix*wp;vPlace=wp.xyz;vFar=farMatrix*vec4(wp.xyz+normalize(wn)*.35,1.);`)
 sh.fragmentShader=SUN_F+sh.fragmentShader.replace('#include <lights_fragment_begin>',LIGHTS)
}
// Built in steps: bake() draws what stands now, add() draws a newly built chunk on top of it (depth only, nothing is cleared).
function sunShadow(R,box,size,tall){
 let t=null,C=null
 const paint=(meshes,clear)=>{
  const scene=new T.Scene();scene.add(...meshes);const was=R.getRenderTarget(),auto=R.shadowMap.autoUpdate,ac=R.autoClear;R.shadowMap.autoUpdate=false;R.autoClear=false
  try{R.setRenderTarget(t);if(clear)R.clear();R.render(scene,C)}finally{R.setRenderTarget(was);R.shadowMap.autoUpdate=auto;R.autoClear=ac}
 }
 return {
  bake(dir,meshes){
   const [x0,z0,x1,z1]=box;t?.dispose();t=new T.WebGLRenderTarget(size,size,{depthTexture:new T.DepthTexture(size,size,T.UnsignedIntType)});t.depthTexture.compareFunction=T.LessEqualCompare;t.depthTexture.magFilter=t.depthTexture.minFilter=T.LinearFilter
   const cx=(x0+x1)/2,cz=(z0+z1)/2;C=new T.OrthographicCamera(-1,1,1,-1,1,2600);C.position.set(cx+dir.x*1400,dir.y*1400,cz+dir.z*1400);C.up.set(0,0,-1);C.lookAt(cx,0,cz);C.updateMatrixWorld()
   const v=new T.Vector3(),b=new T.Box3();for(const x of[x0,x1])for(const y of[-6,tall])for(const z of[z0,z1])b.expandByPoint(v.set(x,y,z).applyMatrix4(C.matrixWorldInverse))
   Object.assign(C,{left:b.min.x,right:b.max.x,bottom:b.min.y,top:b.max.y,near:-b.max.z-20,far:-b.min.z+20});C.updateProjectionMatrix()
   paint(meshes,true)
   far.map.value=t.depthTexture;far.matrix.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(C.projectionMatrix).multiply(C.matrixWorldInverse);far.on.value=1;stats.sunShadowTexture=size*size*4
   return t
  },
  add(meshes){if(t&&meshes.length)paint(meshes,false)}
 }
}
// ---- what the whole zone shares: night, rain, and the map of every light that falls on the street
const U={zNight:{value:0},zWet:{value:0},glowMap:{value:null},glowBox:{value:new T.Vector4()},signGain:{value:.8}}
function facadeMaterial(col,nor){
 const m=new T.MeshStandardMaterial({roughness:1,metalness:1});m.customProgramCacheKey=()=>'tokyo-facade'
 m.onBeforeCompile=sh=>{
  sunlit(sh);Object.assign(sh.uniforms,{wallCol:{value:col},wallNor:{value:nor},zNight:U.zNight})
  sh.vertexShader='attribute vec4 tone;varying vec4 vTone;varying vec2 vWall;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vTone=tone;vWall=uv;')
  sh.fragmentShader='precision highp sampler2DArray;uniform sampler2DArray wallCol,wallNor;uniform float zNight;varying vec4 vTone;varying vec2 vWall;float zGlass,zLayer;vec3 zNor,zEmit;\n'+sh.fragmentShader
   .replace('#include <map_fragment>',`zLayer=floor(vTone.a*255.+.5);vec3 at=vec3(vWall.x,-vWall.y,zLayer);
    vec3 wall=texture(wallCol,at).rgb;zNor=texture(wallNor,at).rgb;zGlass=zNor.b;float shop=step(zLayer,2.5);
    vec3 tint=mix(vTone.rgb*1.275,vec3(1.),max(zGlass*.8,shop));diffuseColor.rgb*=wall*tint;
    // One number per window: which rooms are lit, and no two panes mirror the same piece of sky.
    vec2 pane=floor(vec2(vWall.x*8.,vWall.y));vec3 dice=fract(sin(vec3(dot(pane,vec2(12.98,78.2)),dot(pane,vec2(39.3,11.1)),dot(pane,vec2(73.1,52.2)))+floor(vPlace.x*.09)+floor(vPlace.z*.09)*3.)*43758.5);
    zNor.xy+=(dice.xy-.5)*.05*step(.5,zGlass);
    float pure=smoothstep(.75,1.,zGlass)*(1.-shop);
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.55+vec3(.02,.03,.04),pure*.6);
    float share=zLayer>12.5&&zLayer<13.5?.85:zLayer>9.5&&zLayer<10.5?.45:zLayer>7.5&&zLayer<9.5?.4:.36;
    float lit=max(shop,step(1.-share,dice.z));vec3 lamp=mix(vec3(1.,.8,.52),vec3(.82,.92,1.),step(.45,dice.x));
    zEmit=zNight*lit*smoothstep(.15,.5,zGlass)*mix(wall,vec3(.75),pure*.55)*lamp*(shop>.5?.85:.75*(.5+.8*dice.y))+shop*(1.-zNight)*wall*smoothstep(.15,.5,zGlass)*.08;diffuseColor.rgb*=1.-.3*shop*smoothstep(.15,.5,zGlass)*(1.-zNight);`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(zLayer>16.5&&zLayer<17.5?.5:.86,.07,zGlass);')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=mix(zLayer>16.5&&zLayer<17.5?.3:0.,.6,zGlass);')
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=zEmit;')
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    {vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);if(abs(dot(up,normal))<.97){vec3 t=normalize(cross(up,normal)),b=cross(normal,t);vec2 d=zNor.xy*2.-1.;float z=sqrt(max(.05,1.-dot(d,d)));normal=normalize(t*d.x+b*d.y+normal*z);}}`)
 }
 return m
}
function groundMaterial(col,nor){
 const m=new T.MeshStandardMaterial({roughness:1,metalness:0});m.customProgramCacheKey=()=>'tokyo-ground'
 m.onBeforeCompile=sh=>{
  sunlit(sh);Object.assign(sh.uniforms,{landCol:{value:col},landNor:{value:nor},zNight:U.zNight,zWet:U.zWet,glowMap:U.glowMap,glowBox:U.glowBox})
  sh.vertexShader='attribute vec4 tone;varying vec4 vTone;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vTone=tone;')
   .replace('#include <project_vertex>','#include <project_vertex>\n if(tone.a*255.>5.5&&tone.a*255.<6.5)gl_Position.z-=4e-6*gl_Position.w;')
  sh.fragmentShader=`precision highp sampler2DArray;uniform sampler2DArray landCol,landNor;uniform sampler2D glowMap;uniform vec4 glowBox;uniform float zNight,zWet;varying vec4 vTone;float gLayer,gPool;vec2 gAt;
   float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
   vec3 glow(vec2 p){return texture2D(glowMap,(p-glowBox.xy)*glowBox.zw).rgb;}\n`+sh.fragmentShader
   .replace('#include <map_fragment>',`gLayer=floor(vTone.a*255.+.5);vec2 p=vPlace.xz;
    float size=gLayer<.5?4.:gLayer<1.5?2.2:gLayer<2.5?1.7:gLayer<3.5?2.:gLayer<4.5?3.3:gLayer<5.5?1.8:gLayer<6.5?5.:2.6;
    gAt=p/size;vec3 land=texture(landCol,vec3(gAt,gLayer)).rgb;
    float broad=vn(p*.07)*.6+vn(p*.31)*.4,patchy=vn(p*.9+7.);land*=.84+.28*broad+.05*patchy;
    if(gLayer<.5){vec2 c=floor(p/vec2(9.,4.2));float d=hh(c);land*=d>.86?.82:d<.08?1.1:1.;land*=.8;}
    if(gLayer>1.5&&gLayer<2.5)land*=vec3(.62,.63,.66);
    if(gLayer>5.5&&gLayer<6.5)land*=(.8+.2*patchy)*mix(.62,1.,smoothstep(.15,.6,vn(p*2.3)));
    if(gLayer>2.5&&gLayer<3.5)land*=vec3(.5,.5,.52);
    float basin=.45*sin(.51*p.x+.13*p.y)+.35*cos(.41*p.y-.17*p.x)+.20*sin(.93*p.x+.66*p.y);
    gPool=zWet*smoothstep(.58-.38*zWet,.94,basin)*step(gLayer,.5);
    diffuseColor.rgb*=land*min(vec3(1.),vTone.rgb*1.275)*(1.-.34*zWet-.2*gPool);`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=gLayer<.5?.86:gLayer<1.5?.62:gLayer<2.5?.74:gLayer>5.5&&gLayer<6.5?.6:.95;roughnessFactor=mix(roughnessFactor,gLayer<2.5||gLayer>5.5?.2:.5,zWet*.9);roughnessFactor=mix(roughnessFactor,.04,gPool);')
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    if(gLayer<3.5&&gPool<.5&&length(fwidth(vPlace.xz))<.3){vec3 d=texture(landNor,vec3(gAt,gLayer)).xyz*2.-1.;vec2 e=vec2(d.x,-d.y)*(1.-.6*zWet);normal=normalize(normal+(viewMatrix*vec4(e.x*.8,0.,e.y*.8,0.)).xyz);}`)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    if(zNight>.01){vec2 gp=vPlace.xz,away=gp-cameraPosition.xz;float far_=length(away);away/=max(far_,.01);
     vec3 pool=glow(gp),streak=glow(gp+away*3.)*.34+glow(gp+away*7.)*.3+glow(gp+away*13.)*.22+glow(gp+away*22.)*.14;
     float graze=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.5),hard=gLayer<2.5||gLayer>5.5?1.:.3;
     totalEmissiveRadiance+=zNight*(min(pool,vec3(.8))*diffuseColor.rgb*.24+streak*hard*(zWet*(.12+1.5*graze)+gPool*.5+.03*graze));}`)
 }
 return m
}
const propMaterial=()=>{const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.6,metalness:.05});m.customProgramCacheKey=()=>'tokyo-prop';m.onBeforeCompile=sh=>sunlit(sh);return m}
// A part that shines by itself: lamp heads, vending machine fronts, signal lenses.
const glowMaterial=()=>{const m=new T.MeshBasicMaterial({vertexColors:true});m.customProgramCacheKey=()=>'tokyo-glow';m.onBeforeCompile=sh=>{sh.uniforms.signGain=U.signGain;sh.fragmentShader='uniform float signGain;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb*=signGain;')};return m}
function solid(parts){
 const p=[],n=[],c=[],ix=[];let k=0
 for(const [geo,col,x=0,y=0,z=0,rx=0,ry=0,rz=0] of parts){
  const g=geo.clone().applyMatrix4(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(1,1,1))),C=new T.Color(col)
  for(let i=0;i<g.attributes.position.count;i++){for(const [a,o]of[[g.attributes.position,p],[g.attributes.normal,n]])o.push(a.getX(i),a.getY(i),a.getZ(i));c.push(C.r,C.g,C.b)}
  for(const i of g.index.array)ix.push(k+i);k+=g.attributes.position.count
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);return g
}
const B=(w,h,d)=>new T.BoxGeometry(w,h,d),Y=(a,b,h,s=8)=>new T.CylinderGeometry(a,b,h,s)
const STEEL='#8e969a',DARK='#22262a',CONC='#a7a59e'
// Each thing: [lit solid, self-shining solid or null]. They face -z (towards the road) before the turn.
const MADE={
 bus:()=>[solid([[B(4,.1,1.6),'#5d666a',0,2.5],[B(.08,2.5,.08),'#5d666a',-1.9,1.25,.7],[B(.08,2.5,.08),'#5d666a',1.9,1.25,.7],[B(3.8,1.6,.04),'#9fb3b8',0,1.5,.75],[Y(.04,.04,2.6,6),'#e8e8e8',2.4,1.3,-.4],[Y(.3,.3,.05,14),'#f0f0ee',2.4,2.5,-.4,1.57]]),null],
 metro:()=>[solid([[B(.12,1.1,4.2),'#bfc4c7',-1.3,.6,2.2],[B(.12,1.1,4.2),'#bfc4c7',1.3,.6,2.2],[B(2.7,1.1,.12),'#bfc4c7',0,.6,4.3],[B(2.9,.12,4.6),'#8f979b',0,2.7,2.2],[B(.1,2.7,.1),'#8f979b',-1.35,1.35,.1],[B(.1,2.7,.1),'#8f979b',1.35,1.35,.1],[B(2.4,.02,4),'#1b1d1f',0,.14,2.2]]),solid([[B(2.6,.36,.05),'#eaf2ff',0,2.4,.02]])],
 bin:()=>[solid([[B(.5,.9,.5),'#6c7478',0,.45]]),null],
}
function stand(S,levels,spots,reach,shadow=true){
 const o=new T.Object3D(),ms=spots.map(([x,z,a,y=0,k=1])=>{o.position.set(x,y,z);o.rotation.set(0,-a,0);o.scale.setScalar(k);o.updateMatrix();return o.matrix.clone()})
 const meshes=levels.map((l,i)=>l.map(([g,m])=>{const e=new T.InstancedMesh(g,m,spots.length);e.frustumCulled=false;e.count=0;e.castShadow=shadow&&!i&&!m.isMeshBasicMaterial;e.receiveShadow=true;e.name='zone prop';S.add(e);return e}));let lx=1e9,lz=1e9,ls=0
 return (x,z,scale)=>{if(Math.hypot(x-lx,z-lz)<6&&ls===scale)return;lx=x;lz=z;ls=scale;const n=levels.map(()=>0)
  spots.forEach((s,i)=>{const d=Math.hypot(s[0]-x,s[1]-z),l=reach.findIndex(r=>d<r*scale);if(l<0)return;for(const e of meshes[l])e.setMatrixAt(n[l],ms[i]);n[l]++})
  meshes.forEach((l,i)=>l.forEach(e=>{e.count=n[i];e.visible=n[i]>0;e.instanceMatrix.needsUpdate=true}))}
}
function mesh(pack,material,name){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pack.position,3));g.setAttribute('normal',new T.BufferAttribute(pack.normal,4,true));g.setAttribute('uv',new T.BufferAttribute(pack.uv,2));g.setAttribute('tone',new T.BufferAttribute(pack.tone,4,true));g.setIndex(new T.BufferAttribute(pack.index,1));g.computeBoundingSphere()
 const m=new T.Mesh(g,material);m.name=name;m.matrixAutoUpdate=false;return m
}
// White pipe rail: two pipes and a post every two metres, drawn here.
function pipeRail(){
 const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d');g.fillStyle='#eef0f1';for(const y of[6,52])g.fillRect(0,y,256,13);g.fillRect(0,0,13,128);g.fillStyle='#b9bdc0';for(const y of[16,62])g.fillRect(0,y,256,3)
 const t=new T.CanvasTexture(c);Object.assign(t,{wrapS:T.RepeatWrapping,colorSpace:T.SRGBColorSpace,anisotropy:8});return t
}
// How the town is streamed. Distances are from the car to a chunk's centre less its half diagonal, as the visibility below.
// BODY (walls, ground) is seen as far as the camera reaches: 1400 m x render distance on every tier, and the day haze hides
// nothing at that range, so it loads out to there. DETAIL (roof machines, rails, signs) only draws inside the sign range of
// each tier, so it loads just past it. Unloading waits for a wider margin so a chunk on the edge does not come and go.
const SYNC=110,BODY_MORE=40,BODY_KEEP=250,DETAIL_MORE=40,DETAIL_KEEP=150,BUDGET=[4,6,8,10]
const BODY=['walls','ground'],DETAIL=['extra','rail','signs']
export async function town(S,R,tier,detail,sunDir,{night=false,road=null}={}){
 const low=q.has('small')||detail.phone||tier===0,w=low?1024:2048,s=low?'_s':'',size=Number(q.get('chunk')||250)
 const t0=performance.now(),Z=await zoneData(),t1=performance.now(),H=terrain(Z.terrain)
 const [fc,fn,gc,gn,atlas]=await Promise.all([strip(`tk_facade_col${s}`,w,w/4,19,true),strip(`tk_facade_nor${s}`,w,w/4,19),strip(`ground_col${s}`,w/2,w/2,8,true),strip(`ground_nor${s}`,w/2,w/2,8),pictures.loadAsync(`zone/signs${s}.0.ktx2`)])
 const t2=performance.now(),opts={detail:true,step:low?14:9},index=zoneIndex(Z,{size}),ring=buildRing(Z,opts);stats.ring=performance.now()-t2
 Object.assign(atlas,{colorSpace:T.SRGBColorSpace,anisotropy:8});stats.texture+=sized(atlas)
 U.zNight.value=night?1:0;U.signGain.value=night?1.25:.82
 const facade=facadeMaterial(fc,fn),land=groundMaterial(gc,gn)
 const iron=new T.MeshStandardMaterial({map:pipeRail(),alphaTest:.4,side:T.DoubleSide,roughness:.5,color:0xb9bdc0})
 const signs=new T.MeshBasicMaterial({map:atlas});signs.customProgramCacheKey=()=>'tokyo-sign'
 signs.onBeforeCompile=sh=>{sh.uniforms.signGain=U.signGain;sh.vertexShader='attribute vec4 tone;varying float vGain;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vGain=tone.r*1.275;');sh.fragmentShader='uniform float signGain;varying float vGain;\n'+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb*=vGain*signGain;')}
 const look={walls:[facade,1],extra:[facade,1],rail:[iron,0],ground:[land,0],signs:[signs,0]}
 const add=(o,k,pack)=>{const [m,cast]=look[k],a=o[k]=mesh(pack,m,'zone '+k);a.castShadow=!!cast;a.receiveShadow=k!=='signs';S.add(a);return a}
 // ---- the outer ring and every carriageway: built now, kept for good
 const outer={key:'ring',x:0,z:0,ring:true};for(const k of['walls','ground'])if(ring[k])add(outer,k,ring[k])
 // The carriageway is the race tracks' own mirror road: their material, laid on the hills. It lies in the mirror's frame: x, -z, height.
 if(ring.road){const p=ring.road.position,n=p.length/3,P=new Float32Array(n*3),uv=new Float32Array(n*2),hd=new Float32Array(n*2);for(let i=0;i<n;i++){P[i*3]=p[i*3];P[i*3+1]=-p[i*3+2];P[i*3+2]=p[i*3+1];uv[i*2]=p[i*3]/4;uv[i*2+1]=p[i*3+2]/4;hd[i*2+1]=1}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('heading',new T.BufferAttribute(hd,2));g.setIndex(new T.BufferAttribute(ring.road.index,1))
  const a=outer.road=new T.Mesh(g,road?.material||land);a.name='zone road';a.rotation.x=-Math.PI/2;a.matrixAutoUpdate=false;a.updateMatrix();(road?.group||S).add(a)}
 const chunks=[...index.cells.values()].map(cell=>({key:cell.key,x:cell.x,z:cell.z,cell,d:0,body:false,det:false,lit:false,walls:null,extra:null,rail:null,ground:null,signs:null}))
 // ---- every light that reaches the street, as one small picture: pools under lamps, and what a wet road mirrors. Sign light is added as each chunk is first built.
 const box=[Z.box[0]-60,Z.box[1]-60,Z.box[2]+60,Z.box[3]+60],GW=low?512:1024,mpp=(box[2]-box[0])/GW,GH=Math.ceil((box[3]-box[1])/mpp)
 const glow=document.createElement('canvas');glow.width=GW;glow.height=GH;const gx=glow.getContext('2d');gx.fillStyle='#000';gx.fillRect(0,0,GW,GH);gx.globalCompositeOperation='lighter'
 const dot=(x,z,r,gr,b,k,rad)=>{const px=(x-box[0])/mpp,py=(z-box[1])/mpp,R=rad/mpp,G=gx.createRadialGradient(px,py,0,px,py,R),f=v=>Math.round(Math.min(1,v*k)*255);G.addColorStop(0,`rgba(${f(r)},${f(gr)},${f(b)},.9)`);G.addColorStop(.45,`rgba(${f(r)},${f(gr)},${f(b)},.32)`);G.addColorStop(1,'rgba(0,0,0,0)');gx.fillStyle=G;gx.fillRect(px-R,py-R,R*2,R*2)}
 for(const [x,z,a] of Z.props.lamp||[])dot(x,z,1,.86,.62,.5,11)
 for(const [x,z] of Z.vend||[])dot(x,z,.9,.95,1,.4,4)
 const glowTex=new T.CanvasTexture(glow);Object.assign(glowTex,{colorSpace:T.SRGBColorSpace,minFilter:T.LinearFilter,generateMipmaps:false,flipY:false});U.glowMap.value=glowTex;U.glowBox.value.set(box[0],box[1],1/(box[2]-box[0]),1/(GH*mpp));stats.texture+=GW*GH*4
 let glowDirty=0;stats.signs=0
 // Only the night reads this picture: by day sign light is counted, not drawn, and the picture is not sent again.
 const shine=list=>{stats.signs+=list.length;if(!night)return;for(const [x,z,r,gr,b,k] of list)dot(x,z,r,gr,b,.3+.1*k,3.5+k*1.3);glowDirty=glowDirty||1}
 // ---- trees: zelkova and ginkgo stand in as the game's oaks
 const groups={};let n=0
 for(const [x,z,genus,h0]of Z.trees){const r=Math.abs(Math.sin(++n*12.9898)*43758.5453)%1,r2=Math.abs(Math.sin(n*78.233)*43758.5453)%1,name='oak_big',h=Math.min(15,Math.max(6,h0||8+r*4)),k=h/12.07,b=.84+r2*.22
  ;(groups[name]||=[]).push({x,z,y:H(x,z)+.05,k,tall:1,a:r*6.28,tint:[b*.95,b*1.04,b*.8],r})}
 const share=[.6,.85,1,1][tier],updates=await Promise.all(Object.entries(groups).map(([name,l])=>field(S,R,name,'tree',l.filter(e=>e.r<share),detail)))
 // ---- street furniture
 const made=propMaterial(),shineMat=glowMaterial(),props=[],put=(k,spots,reach,shadow=true)=>{if(!spots?.length)return;const [a,b]=MADE[k]();props.push(stand(S,[b?[[a,made],[b,shineMat]]:[[a,made]]],spots.map(([x,z,r=0])=>[x,z,r,H(x,z)+.13,1]),[reach],shadow))}
 // real models: lamp, signal, utility pole, vending machines, bench, bollard, road-closed blocks, signs.  [near, far] metres
 const lit=m=>m.emissiveMap||m.emissive.r+m.emissive.g+m.emissive.b>0
 const putReal=async(name,spots,near,reach,{shadow=true,glow=[1,1],y=.13}={})=>{if(!spots?.length)return;const m=await real(name);for(const [,mat]of m.near)if(lit(mat))mat.emissiveIntensity=(mat.emissiveIntensity||1)*glow[night?1:0]
  props.push(stand(S,[m.near,m.far.length?m.far:m.near],spots.map(([x,z,r=0])=>[x,z,r,H(x,z)+y,1]),[near,reach],shadow));stats.real=(stats.real||0)+spots.length}
 const vendAt=i=>(Z.vend||[]).filter((_,j)=>j%2===i).map(([x,z,a,sd])=>[x,z,a+(sd>0?Math.PI/2:-Math.PI/2)])
 await Promise.all([putReal('lamp',Z.props.lamp,low?45:70,low?260:420,{glow:[0,1.5]}),putReal('signal',Z.props.signal,low?50:80,low?200:320),putReal('pole',Z.poles,low?40:60,low?170:300),
  putReal('vend_a',vendAt(0),40,low?120:200,{shadow:false,glow:[.25,1.2]}),putReal('vend_b',vendAt(1),40,low?120:200,{shadow:false}),putReal('bench',Z.props.bench,30,80,{shadow:false}),putReal('bollard',Z.props.bollard,30,80,{shadow:false}),
  putReal('block',Z.blocks,40,low?160:240,{y:0}),putReal('sign_a',(Z.signs||[]).filter(q=>q[3]===0),45,low?120:180,{y:0,shadow:false}),putReal('sign_b',(Z.signs||[]).filter(q=>q[3]===1),45,low?120:180,{shadow:false})])
 put('bus',Z.props.bus,160,false);put('metro',Z.props.metro,220);put('bin',Z.props.bin,70,false)
 // ---- overhead wires between the poles: three sagging lines
 if(Z.wires?.length){const p=[];for(const [i,j]of Z.wires){const a=Z.poles[i],b=Z.poles[j],ya=H(a[0],a[1]),yb=H(b[0],b[1]);for(const [h,sag,off]of[[10.3,.5,.8],[10.3,.5,-.8],[9.4,.6,.6],[9.4,.6,-.6],[7.4,.9,0],[7.0,1.,.1]]){const ox=Math.cos(a[2])*off,oz=Math.sin(a[2])*off;let last=null
    for(let k=0;k<=6;k++){const f=k/6,x=a[0]+(b[0]-a[0])*f+ox,z=a[1]+(b[1]-a[1])*f+oz,y=ya+(yb-ya)*f+h+.13-sag*4*f*(1-f);if(last)p.push(...last,x,y,z);last=[x,y,z]}}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));const l=new T.LineSegments(g,new T.LineBasicMaterial({color:0x101214}));l.name='zone wires';l.frustumCulled=false;S.add(l);stats.wires=p.length/6;chunks.wires=l}
 // ---- the dim ground under every viaduct and footbridge: one soft dark ribbon, on road and pavement alike (the road takes no cast shadow)
 if(Z.via?.length){const p=[],c=[],ix=[];for(const v of Z.via){const hw=v.w/2,soft=v.k==='foot'?1.5:3.5,dark=v.k==='foot'?.16:.3;let last=-1
   for(let i=0;i<v.c.length-1;i++){const [ax,az,ay]=v.c[i],[bx,bz,by]=v.c[i+1],l=Math.hypot(bx-ax,bz-az);if(l<.05)continue;const nx=(bz-az)/l,nz=-(bx-ax)/l,n=Math.max(1,Math.ceil(l/4))
    for(let k=0;k<=n;k++){const f=k/n,x=ax+(bx-ax)*f,z=az+(bz-az)*f,room=ay+(by-ay)*f-H(x,z),on=room>2.6?Math.min(1,(room-2.6)/1.5)*Math.max(.35,1-room/40):0,at=p.length/3
     for(const [o,al]of[[-hw-soft,0],[-hw,1],[hw,1],[hw+soft,0]]){const px=x+nx*o,pz=z+nz*o;p.push(px,H(px,pz)+.17,pz);c.push(0,0,0,al*on*dark)}
     if(k&&last>=0)for(let j=0;j<3;j++)ix.push(last+j,at+j,last+j+1,last+j+1,at+j,at+j+1);last=at}last=-1}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,4));g.setIndex(ix)
  const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));m.name='zone shade';m.frustumCulled=false;m.renderOrder=-5;S.add(m);stats.shade=ix.length/3;chunks.shade=m}
 // ---- the still shadow of the town: trees and what is built now, then every chunk as it arrives
 const solidMat=new T.MeshBasicMaterial({side:T.DoubleSide}),trees=[],tall=Math.max(ring.top,...chunks.map(c=>c.cell.top))+10
 for(const [name,l]of Object.entries(groups)){const p=await plant(name),g=p.levels.mid||p.levels.near,m=new T.InstancedMesh(g,new T.MeshBasicMaterial({map:p.map,alphaTest:.4,side:T.DoubleSide}),l.length),o=new T.Object3D();l.forEach((e,i)=>{o.position.set(e.x,e.y,e.z);o.rotation.set(0,e.a,0);o.scale.set(e.k,e.k*e.tall,e.k);o.updateMatrix();m.setMatrixAt(i,o.matrix)});m.frustumCulled=false;trees.push(m)}
 const sun=sunShadow(R,box,low?2048:4096,tall),casts=o=>['walls','extra'].filter(k=>o[k]).map(k=>new T.Mesh(o[k].geometry,solidMat))
 // ---- streaming
 const ST={loaded:0,detail:0,total:chunks.length,built:0,disposed:0,lastMs:0,maxMs:0,pending:0,radius:[0,0]},budget=low?BUDGET[0]:BUDGET[Math.max(0,Math.min(3,tier))],half=size*.71
 const reach=()=>{const scale=D.houseLight/190;return [1400*distanceScale()+BODY_MORE,(low?420:900)*scale+DETAIL_MORE]}
 let job=null
 // One chunk from data to screen, in steps small enough for a frame: build, its sign light, its meshes, its shadow.
 function* work(c,body,det){
  const o=yield* buildChunk(Z,c.cell,{...opts,want:{walls:body,ground:body,extra:det,rail:det,signs:det}})
  if(!c.lit){for(let i=0;i<o.lights.length;i+=150){shine(o.lights.slice(i,i+150));if(night)yield}c.lit=true}
  const fresh=[]
  for(const k of[...body?BODY:[],...det?DETAIL:[]])if(o[k]&&!c[k]){const [m,cast]=look[k],a=mesh(o[k],m,'zone '+k);a.castShadow=!!cast;a.receiveShadow=k!=='signs';fresh.push([k,a]);yield}
  // all of a chunk appears at once; once streaming, what only shows near is hidden until the next visibility pass (at load it stays, so its shaders are built before the first picture)
  for(const [k,a] of fresh){c[k]=a;if(job&&!BODY.includes(k))a.visible=false;S.add(a)}
  if(body)c.body=true;if(det)c.det=true;ST.built++
  for(const k of['walls','extra'])if(fresh.some(f=>f[0]===k)){yield;sun.add(casts({[k]:c[k]}))}
 }
 const begin=(c,body,det)=>{job={c,body,det,g:work(c,body,det)}}
 const drop=(c,keys)=>{for(const k of keys)if(c[k]){S.remove(c[k]);c[k].geometry.dispose();c[k]=null}ST.disposed++}
 const want=(c,[rb,rd])=>[!c.body&&c.d<rb,!c.det&&c.d<rd]
 function pump(x,z,ms){
  const t=performance.now(),r=ST.radius=reach();let pending=0
  for(const c of chunks)c.d=Math.hypot(c.x-x,c.z-z)-half
  for(const c of chunks){if(c===job?.c)continue
   if(c.body&&c.d>r[0]+BODY_KEEP){drop(c,BODY);c.body=false}
   if(c.det&&c.d>r[1]+DETAIL_KEEP){drop(c,DETAIL);c.det=false}}
  while(performance.now()-t<ms){
   if(!job){let best=null,bd=1e9;for(const c of chunks){const [b,d]=want(c,r);if((b||d)&&c.d<bd){best=c;bd=c.d}}if(!best)break;const [b,d]=want(best,r);begin(best,b,d)}
   if(job.g.next().done)job=null
  }
  for(const c of chunks){const [b,d]=want(c,r);if(b||d)pending++}
  if(glowDirty&&(++glowDirty>120||!pending&&!job)){glowTex.needsUpdate=true;glowDirty=0}
  ST.pending=pending+(job?1:0);ST.loaded=chunks.filter(c=>c.body).length;ST.detail=chunks.filter(c=>c.det).length
  ST.lastMs=performance.now()-t;ST.maxMs=Math.max(ST.maxMs,ST.lastMs)
 }
 // ---- before the first picture: the chunks round the start, whole
 const t3=performance.now()
 {const [sx,sz]=Z.spots.cross||[0,0],r=reach();for(const c of chunks){c.d=Math.hypot(c.x-sx,c.z-sz)-half;if(c.d<SYNC)finishChunk(work(c,true,c.d<r[1]))}}
 glowTex.needsUpdate=true;glowDirty=0
 Object.assign(stats,{json:t1-t0,textures:t2-t1,sync:performance.now()-t3,build:stats.ring+performance.now()-t3,chunks:chunks.length+1})
 const shade=()=>{const t=sun.bake(sunDir(),[...trees,...casts(outer),...chunks.flatMap(c=>casts(c))]);(S.userData.impostorTargets||=[]).push(t)}
 shade();(S.userData.rebake||=[]).push(shade)
 ST.loaded=chunks.filter(c=>c.body).length;ST.detail=chunks.filter(c=>c.det).length
 stats.total=performance.now()-t0;console.log('zone',JSON.stringify(stats));window.__zone={stats,chunks,outer,Z,facade,land,U,H,stream:ST}
 // While the rest of the game still loads (cars, shaders), keep building round the start in short slices between its tasks.
 const ready=performance.now();let driving=false
 {const [sx,sz]=Z.spots.cross||[0,0],idle=()=>{if(driving||S.userData.disposed)return;pump(sx,sz,8);if(ST.pending)setTimeout(idle,0);else ST.idle=performance.now()-ready};setTimeout(idle,0)}
 return (x,z)=>{
  const scale=D.houseLight/190;U.zWet.value=T.MathUtils.smoothstep(forecast?.rain||0,0,.45)
  if(!driving){driving=true;ST.firstFrame={after:performance.now()-ready,built:ST.built,pending:ST.pending}}
  pump(x,z,budget)
  for(const c of chunks){const d=c.d;if(c.extra)c.extra.visible=d<260*scale;if(c.rail)c.rail.visible=d<170*scale;if(c.signs)c.signs.visible=d<(low?420:900)*scale}
  if(chunks.wires)chunks.wires.visible=true
  for(const f of updates)f(x,z);for(const f of props)f(x,z,scale)
 }
}
const finishChunk=g=>{let r;do r=g.next();while(!r.done);return r.value}
