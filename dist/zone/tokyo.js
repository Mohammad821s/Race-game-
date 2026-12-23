// The Tokyo free-drive zone in the game's own scene: merged chunks on the hills, signs, street furniture, one sun shadow.
import * as T from 'three'
import {D} from '../distances.js'
import {distanceScale} from '../quality.js'
import {field,plant} from '../flora.js'
import {forecast} from '../weather.js'
import {zoneData} from './data.js'
import {pictures} from '../packed.js'
import {zoneIndex,buildRing,buildChunk,buildPaint,terrain,treeFoot,TRIM} from './tokyo-build.js'
import {beside} from './beside.js'
import {far,U,sunlit,townLit,facadeMaterial,signMaterial,wallDepth} from './walls.js'
import {townLight,G as TL} from './light.js'
import {LAYERS} from './building.js'
import {LAND,landMaterial,roadMaterial} from './land.js'
import {readKit,kitMaterial,kitPlaces} from './kit.js'
import {trackWires,petals,towerLamps,signalLamps} from './life.js'
import {trains} from './trains.js'
import {fleet} from './fleet.js'
import {ground as groundAt,loadZone} from './collide.js'
import {SIZE} from '../country.js'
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
// The eye gets used to a dark lane and to an open square, as a camera does: how much sky the street sees here and a little ahead.
let foot=null,seen=.5
export function cityEye(x,z,s,c,dt,most){
 if(!foot||!most)return 1
 const {width:w,height:h,data}=foot,at=d=>{const i=Math.round(x+s*d+621),j=Math.round(z-c*d+397.6);return i<0||j<0||i>=w||j>=h?.8:data[(j*w+i)*4]/255}
 const now=(at(0)+at(9)+at(18)+at(30))/4;seen+=(now-seen)*(dt?1-Math.exp(-dt*1.5):1)
 return 1+most*(1-T.MathUtils.smoothstep(seen,.1,.62))
}
cityEye.houses=on=>{U.houses.value=on?1:0}
// Air and light of this time of day: the haze shines towards the sun, less under clouds.
export function cityMood(look,sun,cloud){const [r,g,b,a]=look.haze||[0,0,0,0];TL.cityHaze.value.set(r,g,b,a*(1-cloud)**2);TL.hazeDir.value.copy(sun)}
const q=new URLSearchParams(location.search)
// A strip of equal pictures, packed for the graphics card (KTX2, tools: ktx.mjs) and kept packed in memory.
// A long strip comes in parts (the packer takes 11 million pixels at a time): their layers follow one another.
const sized=t=>t.mipmaps.reduce((a,m)=>a+m.data.byteLength,0)
async function strip(name,w,h,n,srgb){
 const per=Math.max(1,Math.min(n,Math.floor(11e6/(w*h)))),parts=await Promise.all(Array.from({length:Math.ceil(n/per)},(_,p)=>pictures.loadAsync(`zone/${name}.${p}.ktx2`)))
 let t=parts[0]
 if(parts.length>1||!t.isCompressedArrayTexture){                                        // a file with one page comes as a plain picture: the shaders ask for a stack of them
  const mips=t.mipmaps.map((m,i)=>{const d=new m.data.constructor(parts.reduce((a,q)=>a+q.mipmaps[i].data.length,0));let o=0;for(const q of parts){d.set(q.mipmaps[i].data,o);o+=q.mipmaps[i].data.length}return {data:d,width:m.width,height:m.height}})
  t=new T.CompressedArrayTexture(mips,w,h,parts.length>1?n:1,t.format,t.type);parts.forEach(q=>q.dispose())
 }
 Object.assign(t,{colorSpace:srgb?T.SRGBColorSpace:T.NoColorSpace,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,anisotropy:8});t.needsUpdate=true
 stats.texture=(stats.texture||0)+sized(t);return t
}
// ---- one sun shadow for everything that never moves, drawn once (read by walls.js)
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
// One thing standing in many places. A spot: x, z, turn, height, size, and for a rail panel its slope along itself and its stretch.
// own: numbers that belong to each single one, by name: {size, a list for each spot}
function stand(S,levels,spots,reach,shadow=true,own=null){
 const o=new T.Object3D(),ms=spots.map(([x,z,a,y=0,k=1,slope=0,long=1])=>{o.position.set(x,y,z);o.rotation.set(0,-a,slope,'YXZ');o.scale.set(k*long,k,k);o.updateMatrix();return o.matrix.clone()})
 ;(S.userData.posts||=[]).push({parts:levels[0].map(([g])=>[g]),places:ms})   // solid for the cameras (solid.js)
 const meshes=levels.map((l,i)=>l.map(([g,m])=>{let q=g;if(own){q=new T.BufferGeometry();q.setIndex(g.index);for(const k in g.attributes)q.setAttribute(k,g.attributes[k]);for(const p of g.groups)q.addGroup(p.start,p.count,p.materialIndex);for(const k in own)q.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(spots.length*own[k].size),own[k].size))}
  const e=new T.InstancedMesh(q,m,spots.length);e.frustumCulled=false;e.count=0;e.castShadow=shadow&&!i&&!m.isMeshBasicMaterial;e.receiveShadow=true;e.name='zone prop';S.add(e);return e}));let lx=1e9,lz=1e9,ls=0
 const draw=(x,z,scale)=>{if(Math.hypot(x-lx,z-lz)<6&&ls===scale)return;lx=x;lz=z;ls=scale;const n=levels.map(()=>0)
  spots.forEach((s,i)=>{const d=Math.hypot(s[0]-x,s[1]-z),l=reach.findIndex(r=>d<r*scale);if(l<0)return;for(const e of meshes[l]){e.setMatrixAt(n[l],ms[i]);if(own)for(const k in own)e.geometry.attributes[k].array.set(own[k].list[i],n[l]*own[k].size)}n[l]++})
  meshes.forEach((l,i)=>l.forEach(e=>{e.count=n[i];e.visible=n[i]>0;e.instanceMatrix.needsUpdate=true;if(own)for(const k in own)e.geometry.attributes[k].needsUpdate=true}))}
 draw.sink=(i,d)=>{ms[i].elements[13]=spots[i][3]-d;lx=1e9}      // the i-th one, d metres into the ground
 return draw
}
// The town as the cameras feel it: every house by its outline, bridges with their rails, stairs, columns and beams.
function* solidTown(space,Z,H){
 let n=0
 for(const b of Z.buildings){if(b.gone)continue;const y=(b.yt??b.y??0)/100,top=y+b.h/100,mn=b.mn/100;space.prism(b.rings.map(r=>Float32Array.from(r.c.flat(),v=>v/100)),b.st==='roof'?top-.5:mn>.5?y+mn:(b.y??0)/100-3,b.st==='roof'||b.h<600?top:top+.1);if(++n%120===0)yield}
 for(const d of Z.decks||[]){const v=d.v,P=i=>[v[i*3]/100,v[i*3+1]/100,v[i*3+2]/100],gd=d.gd/100,par=d.par/100
  for(let i=0;i<d.i.length;i+=3){space.slab(P(d.i[i]),P(d.i[i+1]),P(d.i[i+2]),gd);if(++n%200===0)yield}
  for(let i=0;i<d.e.length;i+=7){const e=d.e,a=[e[i]/100,e[i+1]/100],b=[e[i+3]/100,e[i+4]/100],ya=e[i+2]/100,yb=e[i+5]/100,f=e[i+6];space.wall(a,b,f>1?H(...a)-1:ya-gd,ya+(f&&f!==3?par:0),f>1?H(...b)-1:yb-gd,yb+(f&&f!==3?par:0));if(++n%200===0)yield}
  for(const l of d.m)for(let i=0;i+1<l.length;i++)space.wall([l[i][0]/100,l[i][1]/100],[l[i+1][0]/100,l[i+1][1]/100],l[i][2]/100,l[i][2]/100+.9,l[i+1][2]/100,l[i+1][2]/100+.9)}
 yield
 for(const r of Z.roofs||[])for(let i=0;i<r.i.length;i+=3){const P=k=>[r.v[r.i[i+k]*2]/100,r.v[r.i[i+k]*2+1]/100,r.y/100];space.slab(P(0),P(1),P(2),.5)}
 for(const [wd,c]of Z.stairs||[])for(let i=0;i+1<c.length;i++){const a=c[i].map(v=>v/100),b=c[i+1].map(v=>v/100),l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.03)continue;const nx=(b[1]-a[1])/l*wd/200,nz=-(b[0]-a[0])/l*wd/200,q=[[a[0]-nx,a[1]-nz,a[2]],[a[0]+nx,a[1]+nz,a[2]],[b[0]+nx,b[1]+nz,b[2]],[b[0]-nx,b[1]-nz,b[2]]];space.slab(q[0],q[1],q[2],.5);space.slab(q[0],q[2],q[3],.5)
  for(const [p,s]of[[q[0],q[3]],[q[1],q[2]]])space.wall(p,s,p[2]-.4,p[2]+1.1,s[2]-.4,s[2]+1.1)}
 yield
 for(const [x,z,top,wd,a,k]of Z.pill||[]){const thin=k==='foot'||k==='col'||k==='ad',hx=thin?.35:wd/2,hz=thin?.35:.9;space.box(x,z,a,hx,hz,H(x,z)-1,top);if(!thin&&k!=='bent')space.box(x,z,a,hx*2.6,hz*1.1,top-.2,top+1.4)}
 for(const [x,z,top,a,s0,s1,off]of Z.bents||[]){const m=(s0+s1)/2;space.box(x+Math.cos(a)*m,z+Math.sin(a)*m,a,(s1-s0)/2,1.05,top-(off.length>1?1.9:2.2),top)}
 for(const [x,z,y,a,sx,sy,sz]of Z.boxes||[])space.box(x,z,a,sx/2,sz/2,y,y+sy)
}
// Guard rails as panels of about two metres, end to end along each line and up and down with the ground.
function panels(rails=[],H){
 const LONG=2.03,out=[]
 for(const c of rails){const at=[0];for(let i=1;i<c.length;i++)at.push(at[i-1]+Math.hypot(c[i][0]-c[i-1][0],c[i][1]-c[i-1][1]));const L=at[at.length-1],n=Math.max(1,Math.round(L/LONG));let k=0
  const P=s=>{while(k<c.length-2&&at[k+1]<s)k++;const f=Math.min(1,(s-at[k])/(at[k+1]-at[k]||1)),x=c[k][0]+(c[k+1][0]-c[k][0])*f,z=c[k][1]+(c[k+1][1]-c[k][1])*f;return [x,z,H(x,z)+.13]}
  let a=P(0);for(let i=1;i<=n;i++){const b=P(L*i/n),l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>.3)out.push([(a[0]+b[0])/2,(a[1]+b[1])/2,Math.atan2(b[1]-a[1],b[0]-a[0]),1,(a[2]+b[2])/2,Math.atan2(b[2]-a[2],l),l/LONG]);a=b}}
 return out
}
function mesh(pack,material,name){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pack.position,3));const nb=new T.InterleavedBuffer(pack.normal,4);g.setAttribute('normal',new T.InterleavedBufferAttribute(nb,3,0,true));g.setAttribute('seed',new T.InterleavedBufferAttribute(nb,1,3,true));g.setAttribute('uv',new T.BufferAttribute(pack.uv,2));g.setAttribute('tone',new T.BufferAttribute(pack.tone,4,true));g.setIndex(new T.BufferAttribute(pack.index,1));if(pack.ball){const [x,y,z,r]=pack.ball;g.boundingSphere=new T.Sphere(new T.Vector3(x,y,z),r)}else g.computeBoundingSphere()
 const m=new T.Mesh(g,material);m.name=name;m.matrixAutoUpdate=false;return m
}
// What the graphics card holds the page need not hold a second time: the numbers of a chunk go as soon as they are up there. After a graphics reset the chunks are built anew (renew).
const handOver=m=>{const g=m.geometry,up=function(){this.array=new this.array.constructor(0)};for(const a of new Set([g.index,...Object.values(g.attributes).map(a=>a.data||a)]))a.onUpload(up);return m}
// How the town is streamed. Distances are from the car to a chunk's centre less its half diagonal, as the visibility below.
// BODY (walls, ground) is seen as far as the camera reaches: 1400 m x render distance on every tier, and the day haze hides
// nothing at that range, so it loads out to there. DETAIL (roof machines, signs) only draws inside the sign range of
// each tier, so it loads just past it. Unloading waits for a wider margin so a chunk on the edge does not come and go.
export const PRUNE=3.7   // the street oaks have no leaves below this, in metres of a tree 12 m high
const SYNC=110,BODY_MORE=40,BODY_KEEP=250,DETAIL_MORE=40,DETAIL_KEEP=150,BUDGET=[4,6,8,10]
const BODY=['walls','ground'],DETAIL=['extra','signs',...TRIM],TAR={day:1.4,sunset:1.8,night:1.7},   // how bright the tar of the streets is painted
 // What dry tar mirrors: near the car, how much more at the flattest, how late that comes, how blurred. Day and sunset are the race tracks' own numbers (waterfilm.js: 14 to 29 % by day, 25 to 52 % at
 // sunset, from 3 to 100 m): the owner's order, "asphalt on dry days must match the race tracks exactly".
 SHINE={day:[.155,.2,12,.0126],sunset:[.29,.36,14,.0126],night:[.2,.62,2.7,.02]},LIFT={day:.9,sunset:1,night:0}   // how much lighter dry tar is in the shade: towards the tone of the race tracks
export async function town(S,R,tier,detail,sunDir,{night=false,road=null}={}){
 const low=q.has('small')||detail.phone||tier===0,w=low?1024:2048,s=low?'_s':'',size=Number(q.get('chunk')||250)
 const t0=performance.now(),laneFile=fetch('zone/lanes.json').then(r=>r.json()),kit=Promise.all([readKit(),fetch('zone/kit.json').then(r=>r.json()),strip(low?'kit_s':'kit',low?1024:2048,low?1024:2048,2,true)]),carFile=q.has('notraffic')?null:Promise.all([readKit('zone/fleet.bin'),strip(low?'fleet_s':'fleet',low?1024:2048,low?1024:2048,2,true),strip('carplates',1024,512,1,true)]).catch(e=>{console.warn('fleet',e);return null}),trainFile=q.has('notrains')?null:Promise.all([readKit('zone/trains.bin'),strip(low?'trains_s':'trains',low?1024:2048,low?1024:2048,1,true)]).catch(e=>{console.warn('trains',e);return null}),page=(name,size,srgb)=>strip(name,size,size,1,srgb),Z=await zoneData(),t1=performance.now(),H=terrain(Z.terrain)
 const deep=!low&&tier>1,arrive=Promise.all([strip(`walls_col${s}`,low?1024:2048,low?256:512,LAYERS,true),strip(`walls_nor${s}`,low?512:1024,low?128:256,LAYERS),low?null:strip('rooms',1024,512,16,true),strip(`land_col${s}`,w/2,w/2,LAND,true),strip(`land_nor${s}`,w/4,w/4,LAND),pictures.loadAsync(`zone/signs${s}.0.ktx2`),pictures.loadAsync(`zone/anime${s}.0.ktx2`),townLight(night?'night':sunDir().y<.25?'sunset':'day'),fetch('zone/marks.json').then(r=>r.json()),deep?wallDepth():null])
 // The chunks, and which of them are missing. The nearest are asked for at once: their shapes are worked out beside the page while the pictures come in (beside.js).
 const opts={detail:true,step:low?14:9},index=zoneIndex(Z,{size}),chunks=[...index.cells.values()].map(cell=>({key:cell.key,x:cell.x,z:cell.z,cell,d:0,body:false,det:false,lit:false,walls:null,extra:null,ground:null,signs:null})),half=size*.71
 const reach=()=>{const scale=D.houseLight/190;return [1400*distanceScale()+BODY_MORE,(low?420:900)*scale+DETAIL_MORE]}
 const want=(c,[rb,rd])=>[!c.body&&c.d<rb,!c.det&&c.d<rd],far_=(x,z)=>{for(const c of chunks)c.d=Math.hypot(c.x-x,c.z-z)-half}
 let job=null;const side=beside(size,opts),AHEAD=low?20:24;(S.userData.impostorTargets||=[]).push(side)   // ends with the town
 const order=r=>{let n=AHEAD-side.asked.size-side.made.size;if(side.gone||n<1)return
  const l=chunks.filter(c=>c!==job?.c&&!side.asked.has(c.key)&&!side.made.has(c.key)&&want(c,r).some(Boolean)).sort((a,b)=>a.d-b.d);for(const c of l.slice(0,n))side.ask(c.key,...want(c,r))}
 far_(...Z.spots.cross||[0,0]);order(reach())
 const [fc,fn,rooms,gc,gn,atlas,anime,light,marks,relief]=await arrive
 foot=light.foot;if(relief)stats.texture+=relief.image.data.length*4/3;const t2=performance.now(),ring=buildRing(Z,opts);stats.ring=performance.now()-t2
 Object.assign(anime,{colorSpace:T.SRGBColorSpace,anisotropy:4});stats.texture+=sized(anime)
 atlas.addEventListener('dispose',()=>anime.dispose())
 Object.assign(atlas,{colorSpace:T.SRGBColorSpace,anisotropy:8});stats.texture+=sized(atlas)
 {const kind=night?'night':sunDir().y<.25?'sunset':'day';U.zNight.value=night?1:0;U.tar.value=TAR[kind];U.shine.value.set(...SHINE[kind]);U.lift.value=LIFT[kind]}stats.texture+=light.bytes
 ;(S.userData.fillSolids||=[]).push(space=>solidTown(space,Z,H))
 const facade=facadeMaterial(fc,fn,rooms,{relief}),land=landMaterial(gc,gn,{fine:!low,race:road?.material}),paint=landMaterial(gc,gn,{paint:true,race:road?.material}),clock={value:0},signs=signMaterial(atlas,anime,clock)
 const look={walls:[facade,1],extra:[facade,1],ground:[land,0],signs:[signs,1]};for(const k of TRIM)look[k]=[signs,0]
 const add=(o,k,pack)=>{const [m,cast]=look[k],a=o[k]=mesh(pack,m,'zone '+k);a.castShadow=!!cast;a.receiveShadow=m!==signs;S.add(a);return a}
 // ---- the outer ring and every carriageway: built now, kept for good
 const outer={key:'ring',x:0,z:0,ring:true};for(const k of['walls','ground'])if(ring[k])add(outer,k,ring[k])
 // The carriageway is the race tracks' own mirror road: their material, laid on the hills. It lies in the mirror's frame: x, -z, height.
 if(ring.road){const p=ring.road.position,n=p.length/3,P=new Float32Array(n*3),uv=new Float32Array(n*2),hd=new Float32Array(n*2);for(let i=0;i<n;i++){P[i*3]=p[i*3];P[i*3+1]=-p[i*3+2];P[i*3+2]=p[i*3+1];uv[i*2]=p[i*3]/4;uv[i*2+1]=p[i*3+2]/4;hd[i*2+1]=1}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('heading',new T.BufferAttribute(hd,2));g.setIndex(new T.BufferAttribute(ring.road.index,1))
  const a=outer.road=new T.Mesh(g,road?roadMaterial(gc,gn,road.material,{fine:!low}):land);a.receiveShadow=true;a.name='zone road';a.rotation.x=-Math.PI/2;a.matrixAutoUpdate=false;a.updateMatrix();(road?.group||S).add(a)}
 const flat=[]      // what lies on the ground in thin pieces, by squares of 200 m: only the near ones are drawn
 for(const p of buildPaint(Z,marks)){const a=mesh(p,paint,'zone paint');a.receiveShadow=true;a.renderOrder=-6;S.add(a);flat.push(a)}
 // ---- every light that reaches the street, as one small picture: pools under lamps, and what a wet road mirrors. Sign light is added as each chunk is first built.
 const box=[Z.box[0]-60,Z.box[1]-60,Z.box[2]+60,Z.box[3]+60],GW=low?512:1024,mpp=(box[2]-box[0])/GW,GH=Math.ceil((box[3]-box[1])/mpp)
 const glow=document.createElement('canvas');glow.width=GW;glow.height=GH;const gx=glow.getContext('2d');gx.fillStyle='#000';gx.fillRect(0,0,GW,GH);gx.globalCompositeOperation='lighter'
 const dot=(x,z,r,gr,b,k,rad)=>{const px=(x-box[0])/mpp,py=(z-box[1])/mpp,R=rad/mpp,G=gx.createRadialGradient(px,py,0,px,py,R),f=v=>Math.round(Math.min(1,v*k)*255);G.addColorStop(0,`rgba(${f(r)},${f(gr)},${f(b)},.9)`);G.addColorStop(.45,`rgba(${f(r)},${f(gr)},${f(b)},.32)`);G.addColorStop(1,'rgba(0,0,0,0)');gx.fillStyle=G;gx.fillRect(px-R,py-R,R*2,R*2)}
 for(const [x,z,a] of Z.props.lamp||[])dot(x,z,...(Math.sin(x+z)>0?[1,.78,.49]:[.58,.81,1]),.86,17)
 for(const [x,z] of Z.vend||[])dot(x,z,.9,.95,1,.4,4)
 // Scramble. Pool centres follow the existing lamp and signal poles.
 const near=([x,z])=>Math.hypot(x,z)<55
 for(const [x,z] of Z.props.signal){
  if(!near([x,z])){dot(x,z,.6,.85,1,.72,14);continue}
  const cool=x*z<0
  dot(x*.8,z*.8,...(cool?[.48,.75,1]:[1,.67,.38]),.87,19)
 }
 for(const [x,z] of [...Z.props.bus,...Z.props.metro])dot(x,z,.57,.94,1,.42,6)
 dot(-4,0,1,.8,.56,.52,20)
 const glowTex=new T.CanvasTexture(glow);Object.assign(glowTex,{colorSpace:T.SRGBColorSpace,minFilter:T.LinearFilter,generateMipmaps:false,flipY:false});U.glowMap.value=glowTex;U.glowBox.value.set(box[0],box[1],1/(box[2]-box[0]),1/(GH*mpp));stats.texture+=GW*GH*4
 let glowDirty=0;stats.signs=0
 // Only the night reads this picture: by day sign light is counted, not drawn, and the picture is not sent again.
 let hour=night?'night':sunDir().y<.25?'sunset':'day';const unlit=[]
 const paintLight=list=>{for(const [x,z,r,gr,b,k0] of list){const k=Math.min(4,k0);dot(x,z,r,gr,b,.24+.1*k,3.2+k*1.5)};glowDirty=glowDirty||1}
 const shine=list=>{stats.signs+=list.length;if(hour==='night')paintLight(list);else unlit.push(list)}
 // ---- trees: zelkova and ginkgo stand in as the game's oaks
 // Cherry trees in bloom on the hill of Sakuragaoka, along the streets south of the station, on the roof park and at the shrine; hand-set ones come with the places (kit.json).
 const [,places]=await kit,groups={},bloom=[],turned=new Map(Z.turn||[]);let n=0   // turned: trees by number and their bearing, so that no branch hangs low over a lane (tools: treeturn.mjs)
 const pink=(x,z,t)=>t.length>5?(n%5<3):x>-270&&x<15&&z>165||x>95&&x<230&&z>235||x>480&&z>190&&z<270
 for(const t of [...Z.trees,...(places['+trees']||[]).map(([x,z,h,k])=>k>1?[x/100,z/100,'oak',h/10,0]:[x/100,z/100,k?'round':'cherry',h/10,0])]){const [x,z,kind,h0]=t,r=Math.abs(Math.sin(++n*12.9898)*43758.5453)%1,r2=Math.abs(Math.sin(n*78.233)*43758.5453)%1,own=kind==='round'||kind==='cherry',cherry=own||pink(x,z,t),name=cherry?(own?kind==='round':r2<.45)?'sakura_round':'sakura':'oak_big',h=cherry?Math.min(10.5,Math.max(5.5,h0||7+r*3)):Math.min(15,Math.max(6,h0||8+r*4)),k=h/SIZE[name][0],b=.84+r2*.22,y=treeFoot(t,H)
  if(cherry)bloom.push({x,z,y,high:h,wide:h*SIZE[name][1]/SIZE[name][0],roof:t.length>5,lift:(a,b)=>groundAt(a,b)?.13:.02});(groups[name]||=[]).push({x,z,y,k,tall:1,a:turned.get(n)??r*6.28,tint:cherry?[1.1*(b+.1),.97*(b+.1),1.04*(b+.1)]:[b*.95,b*1.04,b*.8],r})}
 const share=[.6,.85,1,1][tier],updates=await Promise.all(Object.entries(groups).map(([name,l])=>field(S,R,name,'tree',l.filter(e=>e.r<share),name==='oak_big'?{...detail,prune:PRUNE}:detail)));for(const o of S.children)if(/^flora /.test(o.name))townLit(o.material,{out:'2.',lift:'7.',leaf:true})
 // ---- street furniture
 const props=[]
 const beat={value:0,run:0},lanterns=[],moods=[];props.push((x,z,s,car,dt)=>{if(dt>0){beat.run+=dt;beat.value=beat.run%44}})      // the round of the signals; run goes on without end
 // real models: lamp, signal, utility pole, vending machines, bench, bollard, road-closed blocks, signs.  [near, far] metres
 const lit=m=>m.emissiveMap||m.emissive.r+m.emissive.g+m.emissive.b>0
 const putReal=async(name,spots,near,reach,{shadow=true,glow=[1,1],y=.13,tone=1,each=null,own=null}={})=>{if(!spots?.length)return;const m=await real(name);for(const mat of new Set([...m.near,...m.far].map(q=>q[1]))){townLit(mat);mat.color.multiplyScalar(mat.transparent?.16:tone);each?.(mat)};for(const [,mat]of m.near)if(lit(mat)){lanterns.push([mat,mat.emissiveIntensity||1,glow]);mat.emissiveIntensity=(mat.emissiveIntensity||1)*glow[night?1:0]}
  const draw=stand(S,[m.near,m.far.length?m.far:m.near],spots.map(([x,z,r=0,k=1,h,slope,long])=>[x,z,r,h??H(x,z)+y,k,slope,long]),[near,reach],shadow,own);props.push(draw);stats.real=(stats.real||0)+spots.length;return draw}
 // the plan of every signal: when its own cars go, when those walk who cross beside it and in front of it (lanes.json, the same plan the traffic keeps to)
 const lanes=await laneFile,heads=Z.props.signal.map((_,i)=>lanes.heads[i]||[0,19,0,19,22,19])
 const [,,,barrier]=await Promise.all([putReal('lamp',Z.props.lamp,low?45:70,low?260:420,{glow:[0,1.5]}),putReal('signal',Z.props.signal,low?50:80,low?200:320,{each:m=>signalLamps(m,beat),own:{sigFrom:{size:3,list:heads.map(h=>[h[0],h[2],h[4]])},sigFor:{size:3,list:heads.map(h=>[h[1],h[3],h[5]])}}}),putReal('pole',Z.poles,low?40:60,low?170:300,{tone:.74}),
  putReal('block',Z.blocks,40,low?160:240,{y:0}),putReal('metro',Z.props.metro,60,low?220:300,{glow:[.3,.32]}),putReal('guard',panels(Z.guard,H),low?50:90,low?150:240,{shadow:false,tone:.62})])
 // everything else that stands about: the kit, placed by tools/furnish.mjs
 {const [k,places,pages]=await kit,m=kitMaterial(pages),f=kitPlaces(S,k.things,places,m,{low,tier});props.push(f.update);stats.things=f.total;stats.kit=f
  for(const [what,...c]of[[/^stall/,1,.72,.4,3],[/^lpost$/,1,.8,.52,4],[/^clock$/,1,.95,.85,1.4],[/^pboard$/,.6,.8,1,1.4],[/^shelter$/,.9,.95,1,1.4],[/^kiosk/,1,.8,.5,3],[/^lantern/,1,.42,.16,.3],[/^[vsp]\d/,.95,.9,.85,.5]])for(const id in places)if(what.test(id))shine(places[id].map(([x,z])=>[x/100,z/100,...c]))   // what the things throw on the ground at night
  await loadZone();const fall=petals(S,bloom,H,{low,mood:hour}),red=towerLamps(S,Z);red.mood(hour);moods.push(fall.mood,red.mood);props.push((x,z,s,car,dt)=>{fall(dt);red(dt)})}
 // ---- the traffic
 const carKit=await carFile;if(carKit){const f=await fleet(S,beat,lanes,{tier,low,night,file:carKit,plates:carKit[2],R,picture:page,barrier:barrier&&{spots:Z.blocks,sink:barrier.sink}});props.push(f.update);f.mood(hour);moods.push(f.mood);stats.cars=f.count;stats.fleet=f}
 // ---- the trains
 const trainKit=await trainFile;if(trainKit){const t=trains(S,Z,{file:trainKit,tier,low,night,R,picture:page});props.push((x,z,s,car,dt)=>t.update(x,z,s,dt));t.mood(hour);moods.push(t.mood);S.userData.trains=t;stats.trains=t}
 // ---- overhead wires between the poles: three sagging lines
 if(Z.wires?.length){const p=[];for(const [i,j]of Z.wires){const a=Z.poles[i],b=Z.poles[j],ya=H(a[0],a[1]),yb=H(b[0],b[1]);for(const [h,sag,off]of[[10.3,.5,.8],[10.3,.5,-.8],[9.4,.6,.6],[9.4,.6,-.6],[7.4,.9,0],[7.0,1.,.1]]){const ox=Math.cos(a[2])*off,oz=Math.sin(a[2])*off;let last=null
    for(let k=0;k<=6;k++){const f=k/6,x=a[0]+(b[0]-a[0])*f+ox,z=a[1]+(b[1]-a[1])*f+oz,y=ya+(yb-ya)*f+h+.13-sag*4*f*(1-f);if(last)p.push(...last,x,y,z);last=[x,y,z]}}}
  for(const v of trackWires(Z))p.push(v)
  for(const [x0,z0,y0,x1,z1,y1,sag]of(places['+lines']||[]).map(q=>q.map(v=>v/100))){let last=null;for(let k=0;k<=8;k++){const f=k/8,q=[x0+(x1-x0)*f,y0+(y1-y0)*f-sag*4*f*(1-f),z0+(z1-z0)*f];if(last)p.push(...last,...q);last=q}}   // strings of lanterns
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));const l=new T.LineSegments(g,new T.LineBasicMaterial({color:0x101214}));l.name='zone wires';l.frustumCulled=false;S.add(l);stats.wires=p.length/6;chunks.wires=l}
 // ---- the dim ground under every viaduct and footbridge: one soft dark ribbon, on road and pavement alike (the road takes no cast shadow)
 if(Z.via?.length){const p=[],c=[],ix=[];for(const v of Z.via){const hw=v.w/2,soft=v.k==='foot'?1.5:3.5,dark=v.k==='foot'?.16:.3;let last=-1
   for(let i=0;i<v.c.length-1;i++){const [ax,az,ay]=v.c[i],[bx,bz,by]=v.c[i+1],l=Math.hypot(bx-ax,bz-az);if(l<.05)continue;const nx=(bz-az)/l,nz=-(bx-ax)/l,n=Math.max(1,Math.ceil(l/4))
    for(let k=0;k<=n;k++){const f=k/n,x=ax+(bx-ax)*f,z=az+(bz-az)*f,room=ay+(by-ay)*f-H(x,z),on=room>2.6?Math.min(1,(room-2.6)/1.5)*Math.max(.35,1-room/40):0,at=p.length/3
     for(const [o,al]of[[-hw-soft,0],[-hw,1],[hw,1],[hw+soft,0]]){const px=x+nx*o,pz=z+nz*o;p.push(px,H(px,pz)+.17,pz);c.push(0,0,0,al*on*dark)}
     if(k&&last>=0)for(let j=0;j<3;j++)ix.push(last+j,at+j,last+j+1,last+j+1,at+j,at+j+1);last=at}last=-1}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,4))
  const part=new Map,look=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
  for(let i=0;i<ix.length;i+=3){const a=ix[i]*3,k=Math.floor(p[a]/210)*100+Math.floor(p[a+2]/195);let l=part.get(k);if(!l)part.set(k,l=[]);l.push(ix[i],ix[i+1],ix[i+2])}
  for(const l of part.values()){const q=new T.BufferGeometry(),b=new T.Box3(),v=new T.Vector3();q.setAttribute('position',g.attributes.position);q.setAttribute('color',g.attributes.color);q.setIndex(l);for(const i of l)b.expandByPoint(v.set(p[i*3],p[i*3+1],p[i*3+2]));q.boundingBox=b;q.boundingSphere=b.getBoundingSphere(new T.Sphere())
   const m=new T.Mesh(q,look);m.name='zone shade';m.renderOrder=-5;S.add(m);flat.push(m)}
  stats.shade=ix.length/3}
 // ---- the still shadow of the town: trees and what is built now, then every chunk as it arrives
 const solidMat=new T.MeshBasicMaterial({side:T.DoubleSide}),trees=[],tall=Math.max(ring.top,...chunks.map(c=>c.cell.top))+10
 for(const [name,l]of Object.entries(groups)){const p=await plant(name),g=p.levels.mid||p.levels.near,m=new T.InstancedMesh(g,new T.MeshBasicMaterial({map:p.map,alphaTest:.4,side:T.DoubleSide}),l.length),o=new T.Object3D();l.forEach((e,i)=>{o.position.set(e.x,e.y,e.z);o.rotation.set(0,e.a,0);o.scale.set(e.k,e.k*e.tall,e.k);o.updateMatrix();m.setMatrixAt(i,o.matrix)});m.frustumCulled=false;trees.push(m)}
 const sun=sunShadow(R,box,low?2048:4096,tall),casts=o=>['walls','extra'].filter(k=>o[k]).map(k=>new T.Mesh(o[k].geometry,solidMat))
 // ---- streaming
 const ST={loaded:0,detail:0,total:chunks.length,built:0,disposed:0,lastMs:0,maxMs:0,pending:0,radius:[0,0]},budget=low?BUDGET[0]:BUDGET[Math.max(0,Math.min(3,tier))]
 let hurry=0;const at=[...Z.spots.cross||[0,0]]
 // One chunk from data to screen, in steps small enough for a frame: its shapes (worked out beside the page, or here), its sign light, its meshes, its shadow.
 function* work(c,body,det,o){
  o||=yield* buildChunk(Z,c.cell,{...opts,want:{walls:body,ground:body,extra:det,signs:det}})
  if(o.solid&&!c.solid){c.solid=true;S.userData.space?.quads(o.solid);yield}
  if(!c.lit){for(let i=0;i<o.lights.length;i+=150){shine(o.lights.slice(i,i+150));if(hour==='night')yield}c.lit=true}
  const fresh=[]
  for(const k of[...body?BODY:[],...det?DETAIL:[]])if(o[k]&&!c[k]){const [m,cast]=look[k],a=handOver(mesh(o[k],m,'zone '+k));a.castShadow=!!cast;a.receiveShadow=m!==signs;fresh.push([k,a]);yield}
  // all of a chunk appears at once; once streaming, what only shows near is hidden until the next visibility pass (at load it stays, so its shaders are built before the first picture)
  for(const [k,a] of fresh){c[k]=a;if(job&&!BODY.includes(k))a.visible=false;S.add(a)}
  if(body)c.body=true;if(det)c.det=true;ST.built++
  for(const k of['walls','extra'])if(fresh.some(f=>f[0]===k)){yield;sun.add(casts({[k]:c[k]}))}
 }
 // What next: the nearest of the missing chunks whose shapes have come; without help beside the page, simply the nearest.
 const next=(r,own)=>{
  let c=null;for(const q of chunks)if((own||side.gone||side.made.has(q.key))&&(!c||q.d<c.d)&&want(q,r).some(Boolean))c=q
  if(!c){side.made.clear();return false}   // what has come and is no longer wanted
  const m=side.made.get(c.key),[b,d]=m?[m.body,m.det]:want(c,r);side.made.delete(c.key);job={c,g:work(c,b,d,m?.o)};return true}
 const drop=(c,keys)=>{for(const k of keys)if(c[k]){S.remove(c[k]);c[k].geometry.dispose();c[k]=null}ST.disposed++}
 function pump(x,z,ms,own=false){
  const t=performance.now(),r=ST.radius=reach();let pending=0
  far_(x,z)
  for(const c of chunks){if(c===job?.c)continue
   if(c.body&&c.d>r[0]+BODY_KEEP){drop(c,BODY);c.body=false}
   if(c.det&&c.d>r[1]+DETAIL_KEEP){drop(c,DETAIL);c.det=false}}
  if(!own)order(r)
  while(performance.now()-t<ms&&(job||next(r,own)))if(job.g.next().done)job=null
  side.tick()
  for(const c of chunks){const [b,d]=want(c,r);if(b||d)pending++}
  if(glowDirty&&(++glowDirty>120||!pending&&!job)){glowTex.needsUpdate=true;glowDirty=0}
  ST.pending=pending+(job?1:0);ST.loaded=chunks.filter(c=>c.body).length;ST.detail=chunks.filter(c=>c.det).length
  ST.lastMs=performance.now()-t;ST.maxMs=Math.max(ST.maxMs,ST.lastMs)
 }
 // ---- before the first picture: the chunks round the start, whole
 const t3=performance.now()
 {const r=reach(),till=t3+2500;for(const c of chunks.filter(c=>c.d<SYNC).sort((a,b)=>a.d-b.d)){await side.come(c.key,till-performance.now());const m=side.made.get(c.key);side.made.delete(c.key);finishChunk(work(c,true,m?m.det:c.d<r[1],m?.o));order(r)}}
 glowTex.needsUpdate=true;glowDirty=0
 Object.assign(stats,{json:t1-t0,textures:t2-t1,sync:performance.now()-t3,build:stats.ring+performance.now()-t3,chunks:chunks.length+1})
 const shade=()=>{const t=sun.bake(sunDir(),[...trees,...casts(outer),...chunks.flatMap(c=>casts(c))]);(S.userData.impostorTargets||=[]).push(t)}
 // After a graphics reset: the shadow of what the page still holds, then the chunks once more, the near ones at once and the rest in the next seconds.
 const renew=()=>{job=null;for(const c of chunks){for(const k of[...BODY,...DETAIL])if(c[k]){S.remove(c[k]);c[k]=null}c.body=c.det=false}shade();hurry=performance.now()+5000;pump(at[0],at[1],400,true)}
 shade();(S.userData.rebake||=[]).push(renew);(S.userData.loading||=[]).push(()=>ST.pending>0)
 // Another hour of the day while the town stands (scene.js, changeSky): first its light is fetched, then all that hangs on it follows; the sun's shadow is drawn anew once the sun stands in its new place.
 S.userData.retime=async kind=>{
  if(kind===hour)return
  const l=await townLight(kind);if(S.userData.disposed)return
  foot=l.foot;hour=kind;U.zNight.value=kind==='night'?1:0;U.tar.value=TAR[kind];U.shine.value.set(...SHINE[kind]);U.lift.value=LIFT[kind]
  for(const [m,base,glow]of lanterns)m.emissiveIntensity=base*glow[kind==='night'?1:0]
  for(const f of moods)f(kind)
  if(kind==='night'){for(const list of unlit)paintLight(list);unlit.length=0}
 }
 S.userData.reshade=()=>{S.userData.impostorTargets=S.userData.impostorTargets.filter((t,i,a)=>a.indexOf(t)===i);shade()}
 ST.loaded=chunks.filter(c=>c.body).length;ST.detail=chunks.filter(c=>c.det).length
 stats.total=performance.now()-t0;console.log('zone',JSON.stringify({...stats,kit:undefined,fleet:undefined,trains:undefined}));window.__zone={stats,chunks,outer,Z,facade,land,U,H,stream:ST,side}
 // While the rest of the game still loads (cars, shaders), keep building round the start in short slices between its tasks.
 const ready=performance.now();let driving=false
 {const [sx,sz]=Z.spots.cross||[0,0],idle=()=>{if(driving||S.userData.disposed)return;pump(sx,sz,side.made.size?24:8);if(ST.pending)setTimeout(idle,side.gone||side.made.size?0:20);else ST.idle=performance.now()-ready};setTimeout(idle,0)}
 return (x,z,car,dt)=>{
  clock.value=performance.now()*.001
  const scale=D.houseLight/190,near=(m,d)=>{const s=m.geometry.boundingSphere;return Math.hypot(s.center.x-x,s.center.z-z)-s.radius<d*scale};U.zWet.value=T.MathUtils.smoothstep(forecast?.rain||0,0,.45)
  if(!driving){driving=true;ST.firstFrame={after:performance.now()-ready,built:ST.built,pending:ST.pending}}
  at[0]=x;at[1]=z;pump(x,z,hurry&&performance.now()<hurry?30:budget)
  for(const c of chunks){const d=c.d;if(c.extra)c.extra.visible=d<260*scale;if(c.signs)c.signs.visible=d<(low?420:900)*scale;for(const k of TRIM)if(c[k])c[k].visible=near(c[k],low?22:90)}
  for(const m of flat)m.visible=near(m,low?140:tier<2?260:420)
  if(chunks.wires)chunks.wires.visible=true
  for(const f of updates)f(x,z);for(const f of props)f(x,z,scale,car,dt)
 }
}
const finishChunk=g=>{let r;do r=g.next();while(!r.done);return r.value}
