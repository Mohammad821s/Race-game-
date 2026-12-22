// The things that stand in the town (vending machines, bicycles, planters, tanks on the roofs ...): real models, credits in credits.html,
// brought to one file of points and one shared picture (tools: kit.mjs), so that any mix of them is drawn in one go.
import * as T from 'three'
import {MeshoptDecoder} from '../meshopt_decoder.module.js'
import {U,sunlit,leaning} from './walls.js'
import {owns} from './light.js'
import {knocking} from './knock.js'
// kit.bin: 'KIT1', length of the table, table (what is where), then points and corners of every thing, near and far (cars, fleet.bin: also mid, and what the car is: info; their points know their share of the sky (tone, fourth number), windows how solid they are)
export async function readKit(url='zone/kit.bin'){
 const r=await fetch(url);if(!r.ok)throw Error('kit '+r.status);const b=await r.arrayBuffer(),v=new DataView(b);if(v.getUint32(0,true)!==0x3154494b)throw Error('kit: not a kit')
 const n=v.getUint32(4,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(b,8,n))),things={};await MeshoptDecoder.ready;let at=8+n
 for(const id in head.things){const q=head.things[id],o=things[id]={box:q.box,info:q.info}
  for(const l of['near','mid','far']){if(!q[l])continue;const [vn,xn,vb,xb]=q[l],pts=new Uint8Array(vn*20),ix=new Uint8Array(xn*4);MeshoptDecoder.decodeVertexBuffer(pts,vn,20,new Uint8Array(b,at,vb));at+=vb;MeshoptDecoder.decodeIndexBuffer(ix,xn,4,new Uint8Array(b,at,xb));at+=xb
   const d=new DataView(pts.buffer),P=new Float32Array(vn*3),N=new Int8Array(vn*4),uv=new Uint16Array(vn*2),tone=new Uint8Array(vn*4),make=new Uint8Array(vn*4),k=q.k/32767
   for(let i=0,o=0;i<vn;i++,o+=20){P[i*3]=d.getInt16(o,true)*k;P[i*3+1]=d.getInt16(o+2,true)*k;P[i*3+2]=d.getInt16(o+4,true)*k;N[i*4]=pts[o+8]<<24>>24;N[i*4+1]=pts[o+9]<<24>>24;N[i*4+2]=pts[o+10]<<24>>24;uv[i*2]=d.getUint16(o+12,true);uv[i*2+1]=d.getUint16(o+14,true);tone.set(pts.subarray(o+16,o+19),i*4);make[i*4]=pts[o+19];make[i*4+1]=pts[o+11];make[i*4+2]=pts[o+7];make[i*4+3]=pts[o+6];if(head.sky){tone[i*4+3]=q.clear?255:pts[o+7];if(!q.clear)make[i*4+2]=(pts[o+6]>>4)*17;make[i*4+3]=pts[o+6]&15}}
   const g=o[l]=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,4,true));g.setAttribute('uv',new T.BufferAttribute(uv,2,true));g.setAttribute('tone',new T.BufferAttribute(tone,4,true));g.setAttribute('make',new T.BufferAttribute(make,4));g.setIndex(new T.BufferAttribute(new Uint32Array(ix.buffer),1));g.computeBoundingBox();g.computeBoundingSphere()}}
 return {things,layers:head.layers,plates:head.plates}
}
// One material for all of it.  tone: colour of plain faces.  make: what it is (0 plain, 1 painted in the colour of the single thing, 2 cut out of its picture, 3 a lamp, 4 cut out and painted), how rough, how much metal, which page.
export function kitMaterial(pages,{glow=1}={}){
 const m=new T.MeshStandardMaterial({roughness:1,metalness:0,side:T.DoubleSide});const lean=leaning()?'L':'';m.customProgramCacheKey=()=>'town-kit'+lean;owns(m,{pages})
 m.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,{kitMap:{value:pages},zNight:U.zNight,zWet:U.zWet,kitGlow:{value:glow}})
  sh.vertexShader='attribute vec4 tone,make;varying vec3 vTone;flat varying vec4 vMake;varying vec2 vPic;\n'+sh.vertexShader.replace('#include <color_vertex>',`vTone=tone.rgb;vMake=make;vPic=uv;
   #ifdef USE_BATCHING_COLOR
    if(make.x>.5&&make.x<1.5)vTone*=getBatchingColor(getIndirectIndex(gl_DrawID));
   #endif
   #ifdef USE_INSTANCING_COLOR
    if(make.x>.5&&make.x<1.5)vTone*=instanceColor;else if(make.x>3.5)vTone*=instanceColor*1.5;
   #endif`).replace('#include <color_pars_vertex>','')
  sh.fragmentShader='precision highp sampler2DArray;uniform sampler2DArray kitMap;uniform float zNight,zWet,kitGlow;varying vec3 vTone;flat varying vec4 vMake;varying vec2 vPic;vec3 kLamp;float kRed;\n'+sh.fragmentShader
   .replace('#include <color_pars_fragment>','').replace('#include <color_fragment>','')
   .replace('#include <map_fragment>',`vec4 pic=texture(kitMap,vec3(vPic,vMake.w));kLamp=vec3(0.);kRed=0.;
    if(vMake.x>1.5&&vMake.x<2.5||vMake.x>3.5){vec2 t=vPic*float(textureSize(kitMap,0).x);float lv=max(0.,.5*log2(max(dot(dFdx(t),dFdx(t)),dot(dFdy(t),dFdy(t)))));if(pic.a*(1.+min(lv,5.)*.2)<(vMake.x>3.5?.62:.45))discard;if(vMake.x>3.5)pic.rgb*=mix(.5,1.,smoothstep(.03,.26,pic.g));}
    else{kLamp=pic.rgb*pic.a*mix(.35,1.7,zNight)*kitGlow;kRed=clamp((pic.r-max(pic.g,pic.b))*2.-.3,0.,1.)*pic.a*zNight*kitGlow;}
   
    diffuseColor.rgb=pic.rgb*vTone*vTone*(1.-.16*zWet);diffuseColor.rgb*=1.-.45*zNight*smoothstep(.3,.8,max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)));if(vMake.x>2.5&&vMake.x<3.5)kLamp=diffuseColor.rgb*mix(.35,3.2,zNight)*kitGlow;`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(vMake.y/255.,.28,zWet*.55);')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=vMake.z/255.*.7;')
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    totalEmissiveRadiance+=kLamp;
    if(kRed>0.){float c_=clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);totalEmissiveRadiance+=vec3(1.5,.5,.12)*kRed*c_*c_*c_;}      // red paper with a lamp in it: warm and bright in the middle`)
  sh.fragmentShader=sh.fragmentShader.replace('#include <aomap_fragment>','#include <aomap_fragment>\n reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(mix(9.,1.7,zNight)));')
  sunlit(sh,{out:'.7'})
 }
 return m
}
// ---- places.  kit.json: for every thing a list of [x cm, z cm, height cm, bearing x 100, size %, colour]
const LIT=/^(vend|lantern|kiosk|shelter|[vsp]\d)/,MANY=/^(ac|lantern|bike)$/,SMALL=/^(lantern|ac|bag|cone|pot|crate|box$|lantern_w|bin)/,ROOF=/^(hvac|fans|tank|dish|duct|ac|mast|crane|stairs)$/
const PAINT=[[1,1,1],[.86,.88,.9],[.07,.075,.08],[.62,.05,.05],[.05,.16,.42],[.06,.3,.2],[.86,.62,.1],[.55,.74,.78],[.8,.78,.7]].map(c=>new T.Color(...c))
// how far a thing is worth its full model, and how far it is worth drawing at all, from its size. What is only a painted card from afar (card) keeps its shape longer, or one sees it change; what stands in the town only a few times never becomes one
const reachOf=(id,size,card)=>id==='crane'?[130,2400]:id==='mast'?[60,900]:id==='torii'||id==='shrine'?[60,420]:[card&&!/^(hvac|fans|tank|dish)$/.test(id)?Math.min(75,14+size*22):Math.min(60,Math.max(24,9+size*8)),(ROOF.test(id)?1.5:1)*Math.min(330,58+size*52)]
export function kitPlaces(S,things,places,material,{low=false,tier=2}={}){
 const o=new T.Object3D(),all=[],groups={lit:{near:null,far:null,n:0},plain:{near:null,far:null,n:0}},batch={lit:[],plain:[]},many=[];let total=0
 for(const id in places){const t=things[id];if(!t)continue
  const b=t.box,size=Math.max(b[3]-b[0],b[4]-b[1],b[5]-b[2]),[near,far]=reachOf(id,size,t.far.index.count<31),list=low?places[id].filter((_,i)=>!SMALL.test(id)&&id!=='bike'||i%5<2):places[id],n=list.length,e={id,t,n,near:id!=='crane'&&n*t.near.index.count<(low?36e3:6e4)?far:near*(low?t.near.index.count<2100||id==='stairs'?.65:.5:1),far:far*(low?.5:1),x:new Float32Array(n),z:new Float32Array(n),was:new Uint8Array(n),M:[]};if(!n)continue
  list.forEach(([x,z,y,a,k,c],i)=>{o.position.set(e.x[i]=x/100,y/100,e.z[i]=z/100);o.rotation.set(0,-a/100,0);o.scale.setScalar(k/100);o.updateMatrix();e.M.push(o.matrix.clone())});e.at=new Int32Array(n).fill(-1);e.paint=list.some(q=>q[5])?list.map(q=>PAINT[q[5]]||PAINT[0]):null
  total+=n;all.push(e);if(MANY.test(id))many.push(e);else batch[LIT.test(id)?'lit':'plain'].push(e)
  if(!SMALL.test(id))(S.userData.posts||=[]).push({parts:[[t.near]],places:e.M})}   // solid for the cameras (solid.js)
 const name=lit=>lit?'zone lit things':'zone prop things'      // what glows is also seen in the wet street (scene.js, drawReflection)
 // many of the same: instances
 for(const e of many){e.levels=['near','far'].map((l,i)=>{const m=new T.InstancedMesh(e.t[l],material,e.n);m.name=name(LIT.test(e.id));m.frustumCulled=false;m.count=0;m.castShadow=!i&&!low;m.receiveShadow=true;if(e.paint)for(let q=0;q<e.n;q++)m.setColorAt(q,e.paint[q]);S.add(m);return m})}
 // a few of each: everything in one draw per level
 for(const kind in batch){const L=batch[kind];if(!L.length)continue;const n=L.reduce((s,e)=>s+e.n,0)
  for(const [i,l]of['near','far'].entries()){const pts=L.reduce((s,e)=>s+e.t[l].attributes.position.count,0),cor=L.reduce((s,e)=>s+e.t[l].index.count,0),m=new T.BatchedMesh(n,pts,cor,material);m.name=name(kind==='lit');m.frustumCulled=false;m.perObjectFrustumCulled=false;m.sortObjects=false;m.castShadow=!i&&!low;m.receiveShadow=true
   for(const e of L){const g=m.addGeometry(e.t[l]);(e.ids||=[])[i]=e.M.map(M=>{const q=m.addInstance(g);m.setMatrixAt(q,M);m.setVisibleAt(q,false);return q});(e.mesh||=[])[i]=m}
   S.add(m)}}
 let lx=1e9,lz=1e9,ls=0;const c=new T.Color()
 const loose=knocking(S,all)
 const update=(x,z,scale,car,dt)=>{loose.step(car,dt);let turned=false;for(const e of many)if(e.fresh){e.fresh=false;turned=true}
  if(!turned&&Math.hypot(x-lx,z-lz)<5&&ls===scale)return;lx=x;lz=z;ls=scale
  for(const e of all){const a=(e.near*Math.min(1.3,scale))**2,b=(e.far*scale)**2;
   if(e.levels){let n0=0,n1=0;for(let i=0;i<e.n;i++){const dx=e.x[i]-x,dz=e.z[i]-z,d=dx*dx+dz*dz;e.at[i]=-1;if(d>b)continue;if(d<a||e.busy?.[i]){e.at[i]=n0;e.levels[0].setMatrixAt(n0,e.M[i]);if(e.paint)e.levels[0].setColorAt(n0,e.paint[i]);n0++}else{e.levels[1].setMatrixAt(n1,e.M[i]);if(e.paint)e.levels[1].setColorAt(n1,e.paint[i]);n1++}}
    for(const [m,n]of[[e.levels[0],n0],[e.levels[1],n1]]){m.count=n;m.visible=n>0;m.instanceMatrix.needsUpdate=true;if(e.paint)m.instanceColor.needsUpdate=true}}
   else for(let i=0;i<e.n;i++){const dx=e.x[i]-x,dz=e.z[i]-z,d=dx*dx+dz*dz,w=e.busy?.[i]?1:d>b?0:d<a?1:2;if(w===e.was[i])continue;if(e.was[i])e.mesh[e.was[i]-1].setVisibleAt(e.ids[e.was[i]-1][i],false);if(w)e.mesh[w-1].setVisibleAt(e.ids[w-1][i],true);e.was[i]=w}}}
 return {update,all,total,loose}
}
