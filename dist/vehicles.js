import {seats} from './seats.js'
import {helms} from './helms.js'
import {axles,fingerprint} from './axles.js'
import {finishes,refineTrim,softenOriginalPaint} from './finishes.js'
import {coat,applyPaint} from './paints.js'
import * as T from 'three'
import {unlight} from './lamps.js'
import {cars,heavyCarId} from './cars.js'
import {models} from './packed.js'
import {DRACOLoader} from './DRACOLoader.js'
const loader=models().setDRACOLoader(new DRACOLoader().setDecoderPath('./'))
// Reassemble the source GLB byte for byte. Each request stays below the
// host's per-file limit without changing the mesh, materials or textures.
async function loadMercedes(){
 const partSize=16*1024*1024
 const original=new Uint8Array(66034624)
 await Promise.all([0,1,2,3].map(async part=>{
  const url=new URL(`./fleet/w14/${part}.bin`,import.meta.url)
  const response=await fetch(url)
  if(!response.ok)throw new Error('Could not load Mercedes W14')
  const bytes=new Uint8Array(await response.arrayBuffer())
  const offset=part*partSize
  if(bytes.length!==Math.min(partSize,original.length-offset))throw new Error('Incomplete Mercedes W14 model')
  original.set(bytes,offset)
 }))
 return loader.parseAsync(original.buffer,'')
}
// Ultra loads the original Sketchfab models (geometry and textures at full size,
// only losslessly packed). The W14 is already the untouched original.
let hq=false
export const setCarQuality=v=>{hq=!!v}
export const carQuality=()=>hq
export const hqBase=new URL('./fleet-hq/',import.meta.url).href
// The file of a car the player may look at next, read ahead into the browser's own store, never unpacked. Not on a metered or
// slow line, and not the 63 MB Mercedes.
const ahead=new Set()
export async function fetchAhead(i){
 const id=cars[i][0],url='fleet/'+id+'.glb',line=navigator.connection
 if(id===heavyCarId||hq||ahead.has(url)||line?.saveData||/2g|3g/.test(line?.effectiveType||''))return
 ahead.add(url);await fetch(url,{priority:'low'}).then(r=>r.arrayBuffer()).catch(()=>ahead.delete(url))
}
// onProgress gets the downloaded share (0..1) when the size is known.
export async function loadCar(i,onProgress,highQuality=hq){
 const id=cars[i][0]
 // Only this car lacks a wheel in an open cockpit. Load the small MCL60
 // extraction alongside the car, with its own material and disposal lifetime.
 const donor=id==='ferrari-scuderia-f1'&&loader.loadAsync(new URL('./fleet/helm-f1.glb',import.meta.url).href)
  .catch(e=>{console.warn('Scuderia steering wheel',e);return null})
 const tick=onProgress&&(e=>{if(e.lengthComputable&&e.total)onProgress(Math.min(1,e.loaded/e.total))})
 let gltf
 if(id===heavyCarId)gltf=await loadMercedes()
 else if(highQuality)gltf=await loader.loadAsync(hqBase+id+'.glb',tick).catch(e=>{highQuality=false;console.warn('ultra model missing',id,e);return loader.loadAsync('fleet/'+id+'.glb',tick)})
 else gltf=await loader.loadAsync('fleet/'+id+'.glb',tick)
 const car=prepare(gltf.scene,i);car.hq=!!highQuality
 if(donor){
  const wheel=await donor
  if(wheel){
   const [x,y,z,rake,grip]=seats[id].helm
   const helm=steeringPivot(x,y,z,rake,.104*grip/.09,[[-grip,0,0],[grip,0,0]])
   wheel.scene.scale.setScalar(grip/.094)
   wheel.scene.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})
   helm.add(wheel.scene);car.obj.add(helm);car.helm=helm
   helm.updateMatrixWorld(true)
  }
 }
 return car
}
// A car for a race: the full model plus two lighter ones for the distance (fleet-lod, built by scripts/car-lods.mjs).
// The Mercedes W14 may not be modified (CC BY-NC-ND), so it has none.
export async function loadRacer(i,onProgress,highQuality){
 const id=cars[i][0]
 const car=await loadCar(i,onProgress,highQuality)
 // The HQ Alpine has its livery laid out differently, so it has light models of its own.
 const light=id===heavyCarId?null:await loader.loadAsync('fleet-lod/'+id+(car.hq&&id==='alpine-a523'?'-hq':'')+'.glb').catch(e=>{console.warn('light model',id,e);return null})
 if(light)try{attachLods(car,light.scene)}catch(e){console.warn('light model',id,e);car.lods=null}
 return car
}
// The outside of a car in few triangles, for the ghost on phones. Nothing for the W14, which has no light models.
let shape={id:'',mesh:null}
export async function ghostShape(id){
 if(shape.id===id)return shape.mesh
 if(id===heavyCarId)return null
 const {scene}=await loader.loadAsync('fleet-lod/'+id+'.glb');scene.updateMatrixWorld(true)
 shape={id,mesh:scene.getObjectByName('lod1')};return shape.mesh
}
// The light models wear the car's own materials, found by name, so paint, livery and brake lights always match.
function attachLods(car,scene){
 const worn=[],painted=new Map(car.paints.map(q=>[q.o,q]))
 car.obj.traverse(o=>{
  if(!o.isMesh||!o.material)return
  const q=painted.get(o),m=q?q.m:o.material
  worn.push({name:m.name,m,q,tangents:!!o.geometry.attributes.tangent,colours:!!m.vertexColors})
 })
 // All small parts in one mesh: colour per vertex, and metal and roughness where texture coordinates would be.
 const trim=new T.MeshStandardMaterial({name:'lod-trim',vertexColors:true})
 trim.customProgramCacheKey=()=>'lod-trim'
 trim.onBeforeCompile=sh=>{
  sh.vertexShader='varying vec2 vSkin;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vSkin=uv;')
  sh.fragmentShader='varying vec2 vSkin;\n'+sh.fragmentShader
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(vSkin.y,.22,1.);')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=clamp(vSkin.x,0.,1.);')
 }
 scene.updateMatrixWorld(true)
 car.lods=['lod1','lod2'].map((name,level)=>{
  const group=new T.Group(),found=[]
  scene.getObjectByName(name).traverse(o=>{if(o.isMesh)found.push(o)})
  for(const o of found){
   const g=o.geometry,tangents=!!g.attributes.tangent,colours=!!g.attributes.color
   const same=worn.filter(w=>w.name===o.material.name)
   const wear=same.find(w=>w.tangents===tangents&&w.colours===colours)||same.find(w=>w.colours===colours)
   const mesh=new T.Mesh(g,o.material.userData.kind==='trim'?trim:wear?(wear.q?wear.q.o.material:wear.m):o.material)
   if(!wear)solidCabin(mesh.material)
   if(wear&&g.attributes.uv){
    // The file holds plain texture coordinates. Packed models store theirs scaled, so match this car's.
    // Some cars read their surface maps through a second and third copy of the same coordinates.
    const m=wear.m,a=g.attributes.uv,done=new Set()
    for(const map of [m.map,m.normalMap,m.metalnessMap,m.roughnessMap,m.emissiveMap,m.aoMap])if(map&&!done.has(map.channel)){
     done.add(map.channel);map.updateMatrix()
     const back=map.matrix.clone().invert(),uv=new T.Vector2(),out=new Float32Array(a.count*2)
     for(let i=0;i<a.count;i++)uv.fromBufferAttribute(a,i).applyMatrix3(back).toArray(out,i*2)
     g.setAttribute(map.channel?'uv'+map.channel:'uv',new T.BufferAttribute(out,2))
    }
   }
   if(wear?.q)car.paints.push({o:mesh,m:wear.q.m,p:wear.q.p})
   mesh.matrixAutoUpdate=false;mesh.matrix.copy(o.matrixWorld)
   mesh.castShadow=mesh.receiveShadow=level===0
   group.add(mesh)
  }
  group.visible=false
  return group
 })
}
// Bolide wheels have green inserts baked into the texture. Preserve tyre lettering,
// rubber and the source map so switching to Original is lossless.
function wheelFinish(o,m){
 if(m.map?.isCompressedTexture||!m.map?.image)return
 const src=m.map.image,canvas=document.createElement('canvas')
 canvas.width=src.width;canvas.height=src.height
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 ctx.drawImage(src,0,0)
 const pixels=ctx.getImageData(0,0,canvas.width,canvas.height)
 const a=pixels.data,mask=[]
 for(let j=0;j<a.length;j+=4){
  if(a[j+1]>40&&a[j+1]>1.35*Math.max(a[j],a[j+2]))mask.push(j,a[j+1]/205)
 }
 if(!mask.length)return
 const p=m.clone();p.map=m.map.clone();p.map.source=new T.Source(canvas)
 return {o,m,p,tint(hex){
  const value=parseInt(hex.slice(1),16)
  for(let i=0;i<mask.length;i+=2){
   const j=mask[i],v=mask[i+1]
   a[j]=(value>>16)*v;a[j+1]=((value>>8)&255)*v;a[j+2]=(value&255)*v
  }
  ctx.putImageData(pixels,0,0);p.map.needsUpdate=true
 }}
}
const fragmentedCars=new Set(['bugatti-tourbillon','ferrari-sf90-xx'])
// Both atlases have cutouts. Sorting the cabin as a single blended object
// puts the dash in front of the steering wheel even with correct geometry.
const cabinCutouts=new Set([
 'untitledBMW_M4CompetitionG82TNR3_2021InteriorA_Material1',
 'Bugatti_X16Gold_2024InteriorA_Material.002'
])
function solidCabin(m){
 if(!cabinCutouts.has(m.name))return
 m.transparent=false;m.depthWrite=true;m.alphaTest=m.map ? .5 : 0
}
function simplifyGlass(material){
 if(!(material.transmission>0))return
 // Avoid a full scene capture for glass during both the main and mirror passes.
 // Keep the original tint, opacity and specular response as blended glass.
 material.transmission=0
 material.forceSinglePass=true
}


// Split by saved component runs. Share immutable vertex buffers with the
// original mesh. Only the index buffers differ, including for mirrored parts.
function section(source,indices){
 const g=new T.BufferGeometry()
 for(const [key,a] of Object.entries(source.attributes))g.setAttribute(key,a)
 g.setIndex(indices)
 const p=g.attributes.position,v=new T.Vector3(),box=new T.Box3()
 for(const i of indices)box.expandByPoint(v.fromBufferAttribute(p,i))
 g.boundingBox=box;g.boundingSphere=box.getBoundingSphere(new T.Sphere())
 return g
}

function steeringPivot(x,y,z,rake,radius,grips,yaw=0){
 const helm=new T.Group()
 helm.position.set(x,y,z)
 helm.rotation.set(-T.MathUtils.degToRad(rake),T.MathUtils.degToRad(yaw),0)
 helm.userData={rest:helm.quaternion.clone(),radius,grips}
 return helm
}

function mountPivots(obj,id,paints){
 const meshes=[]
 obj.traverse(o=>{if(o.isMesh)meshes.push(o)})
 const key=fingerprint(meshes),rows=axles[id]?.[key]
 if(!rows){console.warn('Unknown wheel geometry, leaving wheels static',id,key);return {wheels:[]}}
 const split=new Map(),X=new T.Vector3(1,0,0)
 // A baked primitive can contain tyres, steering wheel and body together.
 // Partition against the original indices once before replacing the static part.
 function mount(pivot,parts){
  obj.add(pivot);pivot.updateMatrixWorld(true)
  const inverse=pivot.matrixWorld.clone().invert()
  for(const part of parts){
   const whole=typeof part==='number',source=meshes[whole?part:part[0]]
   let piece=source
   if(!whole){
    const g=source.geometry,index=g.index?.array
    let used=split.get(source)
    if(!used)split.set(source,used=new Uint8Array(index?.length??g.attributes.position.count))
    const indices=[]
    for(let i=1;i<part.length;i+=2){
     const start=3*part[i],end=start+3*part[i+1]
     used.fill(1,start,end)
     for(let j=start;j<end;j++)indices.push(index?index[j]:j)
    }
    piece=new T.Mesh(section(g,indices),source.material)
    piece.castShadow=piece.receiveShadow=true
    const paint=paints.find(p=>p.o===source)
    if(paint)paints.push({...paint,o:piece})
   }
   // Keep the exact source transform, including negative and nonuniform scale.
   piece.matrixAutoUpdate=false
   piece.matrix.multiplyMatrices(inverse,source.matrixWorld)
   pivot.add(piece)
  }
  return pivot
 }
 const wheels=rows.map(([x,y,z,dx,dy,dz,radius,width,halfExtent,parts])=>{
  const pivot=new T.Group()
  pivot.position.set(x,y,z)
  pivot.quaternion.setFromUnitVectors(X,new T.Vector3(dx,dy,dz).normalize())
  pivot.userData={radius,width,halfExtent}
  return mount(pivot,parts)
 })
 let helm
 const steering=helms[id]?.[key]
 if(steering){
  const [x,y,z,rake,radius,grips,parts,yaw=0,pull=0,sleeve]=steering
  helm=steeringPivot(x,y,z,rake,radius,grips,yaw)
  mount(helm,parts)
  if(sleeve){
   // Lengthen only the static column along its own axis, keeping its dash end fixed.
   const [back,front,sections]=sleeve,column=new T.Group()
   column.position.copy(helm.position);column.quaternion.copy(helm.quaternion)
   mount(column,sections)
   column.scale.z=1+pull/(front-back)
   column.translateZ(back*(1-column.scale.z))
  }
  if(pull)helm.translateZ(pull)
 }
 for(const [mesh,used] of split){
  const g=mesh.geometry,index=g.index?.array,keep=[]
  for(let i=0;i<used.length;i++)if(!used[i])keep.push(index?index[i]:i)
  if(keep.length)mesh.geometry=section(g,keep)
  else mesh.removeFromParent()
 }
 return {wheels,helm}
}

export function prepare(root,i){
 const [id, , , , ,length,paint,flip]=cars[i]
 const finish=finishes[id]
 const paintNames=new Set(paint.split('|').filter(Boolean))
 const paintMaterials=new Map()
 // The Vision GT and Bolide have explicitly requested original finishes.
 const preserveOriginal=finish?.factoryLivery||id==='bugatti-bolide'
 const inner=new T.Group(),obj=new T.Group()
 inner.add(root);inner.rotation.y=Math.PI*flip
 const box=new T.Box3().setFromObject(inner,true),c=box.getCenter(new T.Vector3()),k=length/(box.max.z-box.min.z)
 inner.position.set(-c.x*k,-box.min.y*k,-c.z*k);inner.scale.setScalar(k)
 obj.add(inner);obj.updateMatrixWorld(true)
 const paints=[],inserts=[]
 const fragmented=fragmentedCars.has(cars[i][0])
 root.traverse(o=>{
  if(!o.isMesh)return
  let m=o.material
  if(finish)refineTrim(m,cars[i][0])
  // Transmissive glass makes three.js render the whole scene again every frame. Every car uses blended glass instead.
  simplifyGlass(m)
  // A clear cover over the front rims turns into a white plate in the sun.
  if(cars[i][0]==='ferrari-vision-gt'&&m.name==='Glass_rim')m.visible=false
  solidCabin(m)
  if(cars[i][0]==='bugatti-bolide'&&m.name.includes('_Wheel1A_')){
   // Three wheels use BLEND in the GLB. The tyre and the outer cover share
   // one mesh, so both surfaces need depth writes before reflections render.
   m.transparent=false;m.opacity=1;m.depthTest=true;m.depthWrite=true
   m.alphaTest=0;m.blending=T.NoBlending
   if(m.map?.image?.width>1){
    const insert=wheelFinish(o,m)
    if(insert)inserts.push(insert)
   }
  }
  if(paintNames.has(m.name)){
   let replacement=paintMaterials.get(m)
   if(!replacement){
    replacement=coat(m.side)
    if(!preserveOriginal){
     softenOriginalPaint(m)
     m.color.multiplyScalar(.76)
    }
    paintMaterials.set(m,replacement)
   }
   paints.push({o,m,p:replacement})
  }
  unlight(m)
  o.castShadow=o.receiveShadow=true
 })
 const {wheels,helm}=mountPivots(obj,id,paints)
 obj.updateMatrixWorld(true)
 const car={id,finish,obj,paints,wheels,helm,keepMeshes:cars[i][0]===heavyCarId,paint(choice){
  // A paint from paints.js, or nothing for the factory finish.
  const paint=typeof choice==='string'?{kind:'satin',color:choice}:choice,hex=paint?.color
  delete this.render
  delete this.angles
  if(inserts.length){
   for(const insert of inserts){
    if(hex)insert.tint(hex)
    insert.o.material=hex?insert.p:insert.m
   }
  }
  for(let {o,m,p} of paints){if(hex)applyPaint(p,paint);o.material=hex?p:m}},release(){
  this.restore?.();this.restore=null
  const mats=new Set(),textures=new Set()
  for(const part of [obj,...(this.lods||[])])part.traverse(o=>{if(o.isMesh){o.geometry.dispose();mats.add(o.material)}})
  paints.concat(inserts).forEach(({m,p})=>{mats.add(m);mats.add(p)})
  for(let m of mats){for(let t of Object.values(m))if(t?.isTexture)textures.add(t);m.dispose()}
  for(let t of textures){t.dispose();t.image?.close?.()}
 }}
 // Keep fragmented rims to one draw per compatible material per pivot.
 if(fragmented||id==='bmw-g82-m4'){
  for(const obj of wheels)batchCar({obj,wheels:[]},{permanent:true})
 }
 if(fragmented)batchCar(car,{permanent:true,filter:o=>/Wheel1A_3D|CallipersCalliper/.test(o.material.name)})
 // Nothing inside the car moves but these. Placing every other piece anew each frame would cost time for nothing.
 obj.updateMatrixWorld(true)
 root.traverse(o=>{if(o!==helm&&!wheels.includes(o))o.matrixAutoUpdate=false})
 for(const p of [...wheels,helm])p?.traverse(o=>{if(o!==p)o.matrixAutoUpdate=false})
 inner.matrixAutoUpdate=false
 return car
}

// Combine static surfaces into as few meshes as possible. In a race: everything opaque of the body, of each wheel and of the
// steering wheel, by material; and all plain materials (no pictures) that differ only in colour, roughness and metal become
// one, with the three values kept per part. The sources wait outside the graph and come back for the garage.
// Garage batches (permanent) only join wheels and brakes on the two fragmented models, leaving paint editable.
const PARTS=64,plainOwn=new Set(['uuid','id','name','version','color','roughness','metalness','userData','_listeners','onBeforeCompile','customProgramCacheKey','_alphaTest'])
// Two plain materials with the same key look the same but for colour, roughness and metal. Null: not a plain one.
function plainKey(m){
 if(!m.isMeshStandardMaterial||m.onBeforeCompile!==T.Material.prototype.onBeforeCompile||m.customProgramCacheKey!==T.Material.prototype.customProgramCacheKey)return null
 const out=[m.type]
 for(const k of Object.keys(m)){
  if(plainOwn.has(k))continue
  const v=m[k];if(v?.isTexture)return null
  out.push(k+'='+(v&&typeof v==='object'?JSON.stringify(v.toArray?.()??v):v))
 }
 return out.sort().join()
}
// One material for up to 64 plain ones. The numbers arrive exactly as they were: nothing is rounded or blended between parts.
function partsMaterial(list){
 const m=list[0].clone(),tone=new Float32Array(PARTS*3),skin=new Float32Array(PARTS*2)
 list.forEach((q,i)=>{q.color.toArray(tone,i*3);skin[i*2]=q.roughness;skin[i*2+1]=q.metalness})
 m.name='parts';m.color.setRGB(1,1,1);m.roughness=m.metalness=1
 m.customProgramCacheKey=()=>'car-parts'
 m.onBeforeCompile=sh=>{
  sh.uniforms.partTone={value:tone};sh.uniforms.partSkin={value:skin}
  sh.vertexShader=`attribute vec4 part;uniform vec3 partTone[${PARTS}];uniform vec2 partSkin[${PARTS}];flat varying vec3 vPartTone;flat varying vec2 vPartSkin;\n`+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vPartTone=partTone[int(part.x)];vPartSkin=partSkin[int(part.x)];')
  sh.fragmentShader='flat varying vec3 vPartTone;flat varying vec2 vPartSkin;\n'+sh.fragmentShader
   .replace('#include <color_fragment>','diffuseColor.rgb=vPartTone;\n#include <color_fragment>')
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=vPartSkin.x;')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=vPartSkin.y;')
 }
 return m
}
// The triangles that reach in front of z, after the whole list. Nothing when they are nearly all of it.
function frontOf(place,index,z){
 let n=0;const keep=new Uint8Array(index.length/3)
 for(let i=0;i<keep.length;i++)if(Math.min(place[index[i*3]*3+2],place[index[i*3+1]*3+2],place[index[i*3+2]*3+2])<z){keep[i]=1;n+=3}
 if(n>index.length*.93)return null
 const out=new index.constructor(index.length+n);out.set(index);let at=index.length
 for(let i=0;i<keep.length;i++)if(keep[i]){out[at++]=index[i*3];out[at++]=index[i*3+1];out[at++]=index[i*3+2]}
 return {index:out,count:n}
}
// The same for a piece of the body that has its material to itself: its own corners, a list of triangles of its own.
function alone(o,inverse,z){
 const from=o.geometry,p=from.attributes.position,n=from.index?.count??p.count
 if(n<9000||o.children.length)return null
 const matrix=inverse.clone().multiply(o.matrixWorld),v=new T.Vector3(),place=new Float32Array(p.count*3),index=new (p.count>65535?Uint32Array:Uint16Array)(n)
 for(let i=0;i<p.count;i++)v.fromBufferAttribute(p,i).applyMatrix4(matrix).toArray(place,i*3)
 for(let i=0;i<n;i++)index[i]=from.index?from.index.getX(i):i
 const front=frontOf(place,index,z);if(!front)return null
 const geometry=new T.BufferGeometry();for(const k in from.attributes)geometry.setAttribute(k,from.attributes[k])
 geometry.setIndex(new T.BufferAttribute(front.index,1));geometry.userData.full=n;geometry.setDrawRange(0,n)
 geometry.boundingBox=from.boundingBox;geometry.boundingSphere=from.boundingSphere
 const mesh=new T.Mesh(geometry,o.material);mesh.matrix.copy(matrix);mesh.matrixAutoUpdate=false
 mesh.castShadow=o.castShadow;mesh.receiveShadow=o.receiveShadow;mesh.renderOrder=o.renderOrder
 return {mesh,geometry,count:front.count}
}
// Shapes on this layer are drawn into the shadow map only (scene.js turns it on for that pass).
export const SHADOW_LAYER=2
// One plain shape per space that throws the shadow of everything in it: the same triangles, without a draw per part.
function shadowShapes(car,spaces){
 const made=[],silent=[],lists=new Map(),v=new T.Vector3()
 const home=o=>{let at=car.obj;for(let a=o;a;a=a.parent){if(!a.visible)return null;if(a===car.obj)break;if(at===car.obj&&spaces.has(a))at=a}return at}
 car.obj.traverse(o=>{
  const m=o.material
  if(!o.isMesh||!o.castShadow||o.isSkinnedMesh||Array.isArray(m)||!m.visible||m.alphaTest||m.alphaMap||m.displacementMap||o.customDepthMaterial||o.morphTargetInfluences)return
  const at=home(o);if(!at)return
  const key=m.shadowSide??[T.BackSide,T.FrontSide,T.DoubleSide][m.side];let sides=lists.get(at);if(!sides)lists.set(at,sides=new Map())
  if(!sides.has(key))sides.set(key,[]);sides.get(key).push(o)
 })
 for(const [at,sides] of lists)for(const [side,list] of sides){
  if(list.length<2)continue
  let count=0,size=0;for(const {geometry:g} of list){count+=g.attributes.position.count;size+=g.index?.count??g.attributes.position.count}
  const place=new Float32Array(count*3),index=new (count>65535?Uint32Array:Uint16Array)(size);let n=0,k=0
  for(const o of list){
   const matrix=spaces.get(at).inverse.clone().multiply(o.matrixWorld),{attributes:{position:p},index:i}=o.geometry,flip=matrix.determinant()<0
   for(let j=0;j<p.count;j++)v.fromBufferAttribute(p,j).applyMatrix4(matrix).toArray(place,(n+j)*3)
   for(let j=0,c=i?.count??p.count;j<c;j++){const q=flip?j+2-2*(j%3):j;index[k++]=n+(i?i.getX(q):q)}
   n+=p.count;silent.push(o);o.castShadow=false
  }
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(place,3));geometry.setIndex(new T.BufferAttribute(index,1))
  const shape=new T.Mesh(geometry,new T.MeshBasicMaterial({shadowSide:side}));shape.castShadow=true;shape.layers.set(SHADOW_LAYER);shape.matrixAutoUpdate=false;shape.name='shadow'
  at.add(shape);made.push(shape)
 }
 return ()=>{for(const o of silent)o.castShadow=true;for(const o of made){o.removeFromParent();o.geometry.dispose();o.material.dispose()}}
}
// ahead: for the player's own car, how far back (z) the Cockpit camera can be. Each big piece of the body gets a second, shorter
// list of triangles without what lies behind that: from the seat, looking ahead, not one of them is in view.
export function batchCar(car,{permanent=false,filter=()=>true,ahead=null}={}){
 car.ahead=null
 if(car.keepMeshes)return
 const {obj}=car,pivots=permanent?[]:[...car.wheels,car.helm].filter(Boolean),normalMatrix=new T.Matrix3(),v=new T.Vector3()
 const unseen=[]
 obj.updateWorldMatrix(true,true)
 const spaces=new Map([obj,...pivots].map(o=>[o,{inverse:o.matrixWorld.clone().invert(),groups:new Map()}]))
 const loud=permanent?null:shadowShapes(car,spaces)
 // Glass is drawn back to front, then in the order it was made: only neighbours in that order go together. Stickers (see-through
 // only where their picture is) hide nothing behind them, so they go together like everything else.
 const clear=[]
 obj.traverse(o=>{
  if(o.name==='shadow'&&!o.layers.isEnabled(0))return
  if(!o.isMesh||o.isSkinnedMesh||!o.geometry.attributes.normal||permanent&&o.material.transparent||!o.material.visible||!filter(o))return
  if(permanent&&o.children.length)return
  let home=obj
  for(let ancestor=o;ancestor;ancestor=ancestor.parent){
   if(!ancestor.visible&&!permanent)return
   if(ancestor===car.helm||car.wheels.includes(ancestor)){if(permanent)return;home=ancestor;break}
  }
  // Glass so thin that it changes no pixel is not drawn at all in a race.
  if(o.material.transparent&&o.material.opacity<1/512&&!(o.material.transmission>0)){unseen.push(o);return}
  if(o.material.transparent&&o.material.opacity<1){clear.push([o,home]);return}
  const {groups}=spaces.get(home),plain=permanent?null:plainKey(o.material)
  const layout=plain?o.material.vertexColors?'color:'+o.geometry.attributes.color?.itemSize:'':Object.entries(o.geometry.attributes).map(([name,attr])=>name+':'+attr.itemSize).sort().join(',')
  let key=(plain??o.material.uuid)+':'+layout+(o.castShadow?'':'-')+(o.renderOrder||''),g=groups.get(key)
  // More than 64 plain materials go on in a second mesh.
  while(g&&g.plain&&!g.materials.has(o.material)&&g.materials.size>=PARTS){key+='+';g=groups.get(key)}
  if(!g)groups.set(key,g={plain:!!plain,materials:new Map(),list:[]})
  if(!g.materials.has(o.material))g.materials.set(o.material,g.materials.size)
  g.list.push(o)
 })
 clear.sort((a,b)=>a[0].id-b[0].id)
 let run=null,runs=0
 for(const [o,home] of clear){
  const {groups,inverse}=spaces.get(home),names=Object.entries(o.geometry.attributes).map(([name,attr])=>name+':'+attr.itemSize).sort().join()
  const e=inverse.clone().multiply(o.matrixWorld).elements,here=Math.hypot(e[12],e[13],e[14])<1e-4
  const key=[o.material.uuid,names,o.castShadow,o.renderOrder].join()
  if(run&&here&&run.here&&run.key===key&&run.home===home)run.list.push(o)
  else groups.set('glass'+runs++,run={plain:false,materials:new Map([[o.material,0]]),list:[o],key,home,here,glass:true})
 }
 const made=[],sources=[...unseen]
 for(const [home,{inverse,groups}] of spaces){
  const combined=new T.Group();combined.matrixAutoUpdate=false
  for(const {plain,materials,list,glass} of groups.values()){
   if(list.length<2){
    const short=!glass&&ahead!==null&&home===obj?alone(list[0],inverse,ahead):null
    if(short){combined.add(short.mesh);(car.ahead||=[]).push(short);sources.push(list[0]);continue}
    if(!glass||!runs)continue
    // A pane of its own keeps its place in the order.
    const [o]=list,pane=new T.Mesh(o.geometry,o.material);pane.matrix.multiplyMatrices(inverse,o.matrixWorld);pane.matrixAutoUpdate=false
    pane.castShadow=o.castShadow;pane.receiveShadow=o.receiveShadow;pane.renderOrder=o.renderOrder;pane.userData.shared=true;combined.add(pane);sources.push(o);continue
   }
   // Where two surfaces share one place the later one wins, so the order stays the one three.js draws in: by material.
   list.sort((a,b)=>a.material.id-b.material.id||a.id-b.id)
   const shared=plain&&materials.size>1,material=shared?partsMaterial([...materials.keys()]):list[0].material
   const count=list.reduce((sum,o)=>sum+o.geometry.attributes.position.count,0)
   const indexCount=list.reduce((sum,o)=>sum+(o.geometry.index?.count??o.geometry.attributes.position.count),0)
   const index=new (count>65535?Uint32Array:Uint16Array)(indexCount),geometry=new T.BufferGeometry()
   // A plain material reads no texture coordinates or tangents.
   const names=Object.keys(list[0].geometry.attributes).filter(name=>!plain||name==='position'||name==='normal'||name==='color'&&material.vertexColors)
   for(const name of names){const {itemSize}=list[0].geometry.attributes[name];geometry.setAttribute(name,new T.BufferAttribute(new Float32Array(count*itemSize),itemSize))}
   if(shared)geometry.setAttribute('part',new T.BufferAttribute(new Uint8Array(count*4),4))
   let vertex=0,face=0
   for(const mesh of list){
    const matrix=inverse.clone().multiply(mesh.matrixWorld)
    const mirrored=matrix.determinant()<0
    normalMatrix.getNormalMatrix(matrix)
    const source=mesh.geometry
    for(const name of names){
     const attr=source.attributes[name],dest=geometry.attributes[name]
     for(let i=0;i<attr.count;i++){
      const offset=(vertex+i)*attr.itemSize
      if(name==='position'){
       v.fromBufferAttribute(attr,i).applyMatrix4(matrix).toArray(dest.array,offset)
      }else if(name==='normal'){
       v.fromBufferAttribute(attr,i).applyNormalMatrix(normalMatrix).toArray(dest.array,offset)
      }else if(name==='tangent'){
       v.fromBufferAttribute(attr,i).transformDirection(matrix).toArray(dest.array,offset)
       dest.array[offset+3]=attr.getW(i)*(mirrored?-1:1)
      }else{
       for(let k=0;k<attr.itemSize;k++)dest.array[offset+k]=attr.getComponent(i,k)
      }
     }
    }
    if(shared){const own=materials.get(mesh.material),{array}=geometry.attributes.part;for(let i=0;i<source.attributes.position.count;i++)array[(vertex+i)*4]=own}
    for(let i=0;i<(source.index?.count??source.attributes.position.count);i++){
     const corner=mirrored?i+2-2*(i%3):i
     index[face++]=vertex+(source.index?source.index.getX(corner):corner)
    }
    vertex+=source.attributes.position.count
    sources.push(mesh)
   }
   const front=ahead!==null&&home===obj?frontOf(geometry.attributes.position.array,index,ahead):null
   geometry.setIndex(new T.BufferAttribute(front?front.index:index,1))
   if(front){geometry.userData.full=index.length;geometry.setDrawRange(0,index.length);(car.ahead||=[]).push({geometry,count:front.count})}
   const mesh=new T.Mesh(geometry,material)
   mesh.castShadow=list[0].castShadow;mesh.receiveShadow=true;mesh.renderOrder=list[0].renderOrder;mesh.userData.parts=shared;mesh.matrixAutoUpdate=false
   combined.add(mesh)
  }
  if(combined.children.length){home.add(combined);made.push(combined)}
 }
 if(permanent){
  const obsolete=new Set(sources.map(mesh=>mesh.geometry))
  for(const mesh of sources){
   let parent=mesh.parent
   mesh.removeFromParent()
   while(parent&&parent!==obj&&!parent.children.length){
    const empty=parent
    parent=parent.parent
    empty.removeFromParent()
   }
  }
  obj.traverse(o=>{if(o.isMesh)obsolete.delete(o.geometry)})
  for(const geometry of obsolete)geometry.dispose()
 }else{
  // One with parts of its own stays and is only hidden.
  const away=sources.map(mesh=>[mesh,mesh.children.length?null:mesh.parent])
  for(const [mesh,parent] of away)if(parent)parent.remove(mesh);else mesh.visible=false
  car.restore=()=>{
   car.restore=null
   for(const combined of made){
    combined.removeFromParent()
    for(const o of combined.children){if(!o.userData.shared)o.geometry.dispose();if(o.userData.parts)o.material.dispose()}
   }
   for(const [mesh,parent] of away)if(parent)parent.add(mesh);else mesh.visible=true
   loud()
  }
 }
}
