// Plants: one draw call per species and level. Near model, light model, lit picture, each melting into the next.
// Models are made by scripts/plants from scans (sources in credits.html): a trunk and leaf cards in one geometry.
import * as T from 'three'
import {models} from './packed.js'
import {later,swap} from './lean.js'
import {D,view,behind,turned} from './distances.js'
import {problem} from './perf.js'
import {bakeLit,cardField,SOFT,DITHER,THROUGH} from './impostor.js'
import {forecast} from './weather.js'
import {GHOST_LAYER} from './ghostcar.js'

// What every plant shares: the scene's clock, the wind and how wet the leaves are.
export const air={time:{value:0},wind:{value:new T.Vector3(.2,0,.3)},wet:{value:0}}
export function breeze(t){
 air.time.value=t%3600
 const w=.12+.5*forecast.wind,a=forecast.direction??0
 air.wind.value.set(Math.sin(a)*w,0,Math.cos(a)*w);air.wet.value=forecast.rain
}
// mix: how far a corner flutters, its own rhythm, and 1 on bark. fade: the part of the noise this copy is drawn in.
const VERTEX=`attribute vec3 mixin;
#ifdef USE_INSTANCING
attribute vec2 fade;
#endif
uniform float plantTime,plantHeight;uniform vec3 plantWind;varying vec2 vFade;varying float vBark;varying vec2 vLeafUv;varying float vUp;\n`
const MOVE=`#include <begin_vertex>
 vBark=mixin.z;vLeafUv=uv;vUp=normal.y;vFade=vec2(0.,1.);
 #ifdef USE_INSTANCING
  vFade=fade;
  vec3 root=instanceMatrix[3].xyz;float size=length(instanceMatrix[1].xyz);
  float gust=.6+.4*sin(plantTime*.7+root.x*.021+root.z*.017);
  float up=clamp(position.y/plantHeight,0.,1.);
  vec3 push=plantWind*gust*(up*up*plantHeight*.035*(1.+.35*sin(plantTime*1.3+root.x)));
  float beat=plantTime*(2.2+mixin.y*1.6)+mixin.y*40.+root.z;
  push+=vec3(sin(beat),.6*sin(beat*1.37+2.),cos(beat*.91))*mixin.x*length(plantWind)*.075*min(1.,plantHeight*.35);
  // The push is in the world's directions, the corner still in the plant's own.
  transformed+=(push*mat3(instanceMatrix))/(size*size);
 #endif`
const CUT=`
 vec4 leaf=texture2D(map,vLeafUv);
 // Small pictures of a leaf lose their edge: give it back, level by level.
 vec2 texel=vLeafUv*plantAtlas;float level=max(0.,.5*log2(max(dot(dFdx(texel),dFdx(texel)),dot(dFdy(texel),dFdy(texel)))));
 leaf.a=vBark>.5?1.:leaf.a*(1.+min(level,5.)*.16);
 float noise=${DITHER};if(noise<vFade.x||noise>=vFade.y)discard;`
// Snow lies on what looks up, in clumps that follow the picture of the leaves.
const SNOW=`\n float lies=smoothstep(.72,1.3,vUp+1.5*(dot(leaf.rgb,vec3(.6))-.1)+.3*sin(vLeafUv.x*61.)*sin(vLeafUv.y*57.));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.83,.91),lies*(vBark>.5?.4:.86));`
export function plantMaterial(map,bark,height,snow=false){
 const m=new T.MeshStandardMaterial({map,vertexColors:true,side:T.DoubleSide,roughness:.74,metalness:0,alphaTest:.45,...SOFT})
 const uniforms={plantTime:air.time,plantWind:air.wind,plantWet:air.wet,plantHeight:{value:height},plantBark:{value:bark},plantAtlas:{value:map.userData.atlas||map.image.width}}
 m.customProgramCacheKey=()=>'plant'+!!bark+!!snow
 m.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,uniforms)
  sh.vertexShader=VERTEX+sh.vertexShader.replace('#include <begin_vertex>',MOVE)
  sh.fragmentShader=`uniform sampler2D plantBark;uniform float plantAtlas,plantWet;varying vec2 vFade;varying float vBark;varying vec2 vLeafUv;varying float vUp;\n`+sh.fragmentShader
   .replace('#include <map_fragment>',CUT+(bark?'\n if(vBark>.5)leaf.rgb=texture2D(plantBark,vLeafUv).rgb;':'')+'\n diffuseColor*=leaf;diffuseColor.rgb*=1.-.22*plantWet;'+(snow?SNOW:''))
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(vBark>.5?.94:roughness,.42,plantWet*.75);')
   // Leaves are lit by the shape of the whole crown, the same from both sides.
   .replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;float faceDirection=1.;')
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>${THROUGH('vBark<.5')}`)
 }
 return m
}
function shade(map){
 const m=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map,alphaTest:.4,side:T.DoubleSide})
 m.onBeforeCompile=sh=>{
  sh.vertexShader='attribute vec3 mixin;varying float vBark;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vBark=mixin.z;')
  sh.fragmentShader='varying float vBark;\n'+sh.fragmentShader.replace('#include <map_fragment>','if(vBark<.5)diffuseColor*=texture2D(map,vMapUv);')
 }
 return m
}
// Loaded plants stay for the next race: the files are small and the tracks share them.
const files=new Map()
// small: with half-size pictures (lean.js), a file of its own. The garage and High and Ultra always have the full one.
export function plant(name,small=false){
 const key=small?'lean '+name:name
 if(!files.has(key))files.set(key,(small?models().loadAsync('lean/flora/'+name+'.glb').catch(()=>models().loadAsync('flora/'+name+'.glb')):models().loadAsync('flora/'+name+'.glb')).then(({scene})=>{
  scene.updateMatrixWorld(true);const out={name,levels:{}}
  scene.traverse(o=>{
   if(!o.isMesh)return
   const g=new T.BufferGeometry(),src=o.geometry
   // Packed numbers become plain ones, at the size the plant really has.
   const plain=(key,size)=>{const a=src.attributes[key],f=new Float32Array(a.count*size);for(let i=0;i<a.count;i++)for(let k=0;k<size;k++)f[i*size+k]=a.getComponent(i,k);return new T.BufferAttribute(f,size)}
   g.setAttribute('position',plain('position',3).applyMatrix4(o.matrixWorld));g.setAttribute('normal',src.attributes.normal);g.setAttribute('uv',plain('uv',2));g.setAttribute('color',src.attributes.color);g.setAttribute('mixin',src.attributes._mixin);g.setIndex(src.index)
   g.computeBoundingBox();out.levels[o.name]=g
   const m=o.material;out.map=m.map;out.bark=m.emissiveMap;out.map.userData.atlas=m.userData.atlas
  })
  out.height=out.levels.near.boundingBox.max.y
  out.map.anisotropy=4;out.map.needsUpdate=true
  if(out.bark){out.bark.wrapS=out.bark.wrapT=T.RepeatWrapping;out.bark.anisotropy=4}
  return out
 }).catch(e=>{files.delete(key);problem('plant '+name+': '+String(e?.message||e).slice(0,120));console.warn('plant missing',name,e);throw e}))
 return files.get(key)
}
// A street tree: what hangs lower than this (metres of the model) round the trunk is cut, as a city does over its lanes. The cut rises away from the
// trunk, and a card of leaves goes or stays as a whole: a clump whose twig was cut would hang in the air.
export function pruned(g,low){
 const q=new T.BufferGeometry(),{position:p,mixin}=g.attributes,ix=g.index.array,keep=[],card=new Int32Array(p.count).fill(-1),mid=[]
 const over=(x,y,z)=>{const r=Math.hypot(x,z);return r<.45||y>low+.2*(r-.45)},stays=v=>over(p.getX(v),p.getY(v),p.getZ(v))
 for(const k in g.attributes)q.setAttribute(k,g.attributes[k])
 for(let i=0;i<ix.length;i+=3)if(mixin.getZ(ix[i])<.5){
  const c=Math.max(card[ix[i]],card[ix[i+1]],card[ix[i+2]]),m=mid[c]||(mid.push([0,0,0,0]),mid[mid.length-1])
  for(let k=0;k<3;k++){const v=ix[i+k];if(card[v]<0){card[v]=c<0?mid.length-1:c;m[0]+=p.getX(v);m[1]+=p.getY(v);m[2]+=p.getZ(v);m[3]++}}
 }
 for(let i=0;i<ix.length;i+=3){const m=mid[card[ix[i]]];if(m?over(m[0]/m[3],m[1]/m[3],m[2]/m[3]):stays(ix[i])||stays(ix[i+1])||stays(ix[i+2]))keep.push(ix[i],ix[i+1],ix[i+2])}
 q.setIndex(keep);q.boundingBox=g.boundingBox;return q
}
const CELL=40
// spots: {x,z,y,k (size),a (turn),tint:[r,g,b]}. kind: tree, bush or ground, a row group of distances.js.
export async function field(S,renderer,name,kind,spots,detail,snow=false){
 const small=!!S.userData.small,p=await plant(name,small)
 if(small)later(S,()=>plant(name).then(full=>{files.delete('lean '+name);if(!S.userData.disposed)swap([p.map,p.bark].filter(Boolean),[full.map,full.bark].filter(Boolean))}))
 if(S.userData.disposed||!spots.length)return ()=>{}
 const {near,mid}=detail.prune?Object.fromEntries(Object.entries(p.levels).map(([k,g])=>[k,pruned(g,detail.prune)])):p.levels
 ;(S.userData.plants||=[]).push({near,spots,kind})   // trees are solid for the cameras (solid.js)
 const material=plantMaterial(p.map,p.bark,p.height,snow),depth=kind==='ground'?null:shade(p.map)
 const dummy=new T.Object3D(),colour=new T.Color(),cells=new Map(),size=p.levels.near.boundingBox,wide=Math.hypot(Math.max(-size.min.x,size.max.x),Math.max(-size.min.z,size.max.z))
 let widest=0
 for(const s of spots){
  s.reach=wide*s.k+1;widest=Math.max(widest,s.reach)
  dummy.position.set(s.x,s.y??0,s.z);dummy.rotation.set(s.lean??0,s.a,0);dummy.scale.set(s.k,s.k*(s.tall??1),s.k);dummy.updateMatrix()
  s.m=Float32Array.from(dummy.matrix.elements);s.tint=Float32Array.from(s.tint)
  const key=Math.floor(s.x/CELL)+','+Math.floor(s.z/CELL);if(!cells.has(key))cells.set(key,{x:(Math.floor(s.x/CELL)+.5)*CELL,z:(Math.floor(s.z/CELL)+.5)*CELL,list:[]});cells.get(key).list.push(s)
 }
 const grid=[...cells.values()],layers=[]
 const level=(geometry,shadow)=>{
  const g=new T.BufferGeometry();g.setIndex(geometry.index);for(const k in geometry.attributes)g.setAttribute(k,geometry.attributes[k])
  const fade=new T.InstancedBufferAttribute(new Float32Array(spots.length*2),2).setUsage(T.DynamicDrawUsage);g.setAttribute('fade',fade)
  const mesh=new T.InstancedMesh(g,material,spots.length);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.setColorAt(0,colour.setRGB(1,1,1));mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.castShadow=shadow;mesh.name='flora '+name;if(depth)mesh.customDepthMaterial=depth
  mesh.count=0;mesh.visible=false
  // Low plants are left out of the road's and the sea's mirror, like the ghost car.
  if(kind!=='tree')mesh.layers.set(GHOST_LAYER)
  S.add(mesh);S.userData.warm?.(mesh);const q={mesh,fade,n:0};layers.push(q);return q
 }
 const a=level(near,kind!=='ground'),b=mid&&kind!=='ground'?level(mid,false):null
 let card=null
 if(kind!=='ground'&&renderer){
  const baked=bakeLit(renderer,[{geometry:near,material,matrix:new T.Matrix4()}],{frames:detail.frames,size:kind==='tree'?detail.tree:detail.bush})
  card=cardField(baked,spots.length,{leafy:true})
  if(kind!=='tree')for(const m of card.meshes)m.layers.set(GHOST_LAYER)
  for(const m of card.meshes){m.name='flora '+name;S.add(m);S.userData.warm?.(m)}
  S.userData.impostorTargets=(S.userData.impostorTargets||[]).concat(baked.targets);(S.userData.rebake||=[]).push(baked.bake)
  // Measured side by side: the pictures of these come out a little lighter than the plant.
  const even=/^(date|carob)/.test(name)?.9:1
  for(const s of spots)s.card={x:s.x+baked.foot.x*s.k,y:(s.y??0)+baked.foot.y*s.k,z:s.z+baked.foot.z*s.k,angle:s.a,k:s.k,h:s.k*(s.tall??1),tint:s.tint.map(v=>v*even)}
 }
 const put=(l,s,from,to)=>{const n=l.n++;l.mesh.instanceMatrix.array.set(s.m,n*16);l.mesh.instanceColor.array.set(s.tint,n*3);l.fade.array[n*2]=from;l.fade.array[n*2+1]=to}
 const ramp=(d,at,band)=>Math.min(1,Math.max(0,(d-at+band)/(2*band)))
 let lx=1e9,lz=1e9,ls='';const was={}
 return (x,z)=>{
  const far=D[kind+'Cull'],one=D[kind+'Mid'],two=D[kind+'Far'],state=far+','+one+','+two
  // Only the view turned: the same distances as before, so nothing melts earlier or later than it did.
  if(Math.hypot(x-lx,z-lz)<(kind==='ground'?2:3)&&state===ls){if(!turned(was))return;x=lx;z=lz}
  lx=x;lz=z;ls=state;Object.assign(was,view);const cast=view.shadows&&kind!=='ground';for(const l of layers)l.n=0;card?.start()
  for(const c of grid){
   if(Math.hypot(c.x-x,c.z-z)>far+CELL*.71)continue
   const back=behind(c.x,c.z,CELL*.71+widest);if(back&&!cast)continue
   for(const s of c.list){
    const u=s.x-x,v=s.z-z,d=Math.sqrt(u*u+v*v);if(d>=far)continue
    const gone=back||behind(s.x,s.z,s.reach);if(gone&&!cast)continue
    const here=1-ramp(d,far*.9,far*.1)
    if(!b){const g=card?ramp(d,two,Math.min(14,two*.14)):0;if(here>0&&g<1)put(a,s,g,card?1:here);if(g>0&&!gone)card.set(s.card,g,here);continue}
    const g1=ramp(d,one,Math.min(8,one*.16)),g2=card?ramp(d,two,Math.min(14,two*.14)):0
    if(g1<1)put(a,s,g1,1)
    if(gone)continue
    if(g1>0&&g2<1)put(b,s,g2,g1)
    if(g2>0)card.set(s.card,g2,here)
   }
  }
  for(const {mesh,fade,n} of layers){mesh.count=n;mesh.visible=n>0;if(!n)continue
   for(const t of [mesh.instanceMatrix,mesh.instanceColor,fade]){t.clearUpdateRanges();t.addUpdateRange(0,n*t.itemSize);t.needsUpdate=true}}
  card?.done()
 }
}
