import {seats} from './seats.js'
import {helms} from './helms.js'
import {axles,fingerprint} from './axles.js'
import {finishes,refineTrim,softenOriginalPaint} from './finishes.js'
import {coat,applyPaint} from './paints.js'
import * as T from 'three'
import {cars,heavyCarId} from './cars.js'
import {GLTFLoader} from './GLTFLoader.js'
import {DRACOLoader} from './DRACOLoader.js'
import {MeshoptDecoder} from './meshopt_decoder.module.js'
import {KTX2Loader} from './KTX2Loader.js'
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setDRACOLoader(new DRACOLoader().setDecoderPath('./'))
// Ultra cars carry GPU-compressed textures (KTX2): the same resolution, transcoded to
// ASTC/ETC on phones and BC7 on PCs, about a quarter of the GPU memory of plain images.
const ktx2=new KTX2Loader().setTranscoderPath(new URL('./basis/',import.meta.url).href).setWorkerLimit(2)
export function useRenderer(R){try{ktx2.detectSupport(R);loader.setKTX2Loader(ktx2)}catch(e){console.warn('ktx2',e)}}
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
 const paints=[],lamps=[],inserts=[]
 const fragmented=fragmentedCars.has(cars[i][0])
 root.traverse(o=>{
  if(!o.isMesh)return
  let m=o.material
  if(finish)refineTrim(m,cars[i][0])
  // Transmissive glass makes three.js render the whole scene again every frame. Every car uses blended glass instead.
  simplifyGlass(m)
  // The Senna has several layers of white glass that add up to a milky screen in daylight.
  if(cars[i][0]==='mclaren-18-senna'&&/glass/i.test(m.name))m.color.set('#10161a')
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
  if(/__tail|taillight_running|brakelight|red_lights|Rear_headlights|lights_red|M4xNME_taillight|esta80_brake/i.test(m.name+' '+o.name))lamps.push(m)
  o.castShadow=o.receiveShadow=true
 })
 const {wheels,helm}=mountPivots(obj,id,paints)
 obj.updateMatrixWorld(true)
 const car={finish,obj,paints,lamps,wheels,helm,keepMeshes:cars[i][0]===heavyCarId,paint(choice){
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
 return car
}

// Combine static surfaces sharing material and vertex layout. Garage batches only
// join wheels and brakes on the two fragmented models, leaving paint editable.
export function batchCar(car,{permanent=false,filter=()=>true}={}){
 if(car.keepMeshes)return
 const {obj,wheels}=car
 const groups=new Map(),normalMatrix=new T.Matrix3(),v=new T.Vector3()
 obj.updateWorldMatrix(true,true)
 const inverse=obj.matrixWorld.clone().invert()
 obj.traverse(o=>{
  if(!o.isMesh||o.isSkinnedMesh||!o.geometry.attributes.normal||o.material.transparent||!filter(o))return
  if(permanent&&o.children.length)return
  for(let ancestor=o;ancestor;ancestor=ancestor.parent)if(ancestor===car.helm||wheels.includes(ancestor))return
  const layout=Object.entries(o.geometry.attributes).map(([name,attr])=>name+':'+attr.itemSize).sort().join(',')
  const key=o.material.uuid+':'+layout
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(o)
 })
 const combined=new T.Group(),sources=[]
 for(const list of groups.values()){
  if(list.length<2)continue
  const material=list[0].material
  const count=list.reduce((sum,o)=>sum+o.geometry.attributes.position.count,0)
  const indexCount=list.reduce((sum,o)=>sum+(o.geometry.index?.count??o.geometry.attributes.position.count),0)
  const index=new Uint32Array(indexCount),geometry=new T.BufferGeometry()
  for(const [name,attr] of Object.entries(list[0].geometry.attributes)){
   geometry.setAttribute(name,new T.BufferAttribute(new Float32Array(count*attr.itemSize),attr.itemSize))
  }
  let vertex=0,face=0
  for(const mesh of list){
   const matrix=inverse.clone().multiply(mesh.matrixWorld)
   const mirrored=matrix.determinant()<0
   normalMatrix.getNormalMatrix(matrix)
   const source=mesh.geometry
   for(const [name,attr] of Object.entries(source.attributes)){
    const dest=geometry.attributes[name]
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
   for(let i=0;i<(source.index?.count??source.attributes.position.count);i++){
    const corner=mirrored?i+2-2*(i%3):i
    index[face++]=vertex+(source.index?source.index.getX(corner):corner)
   }
   vertex+=source.attributes.position.count
   sources.push(mesh)
   mesh.visible=false
  }
  geometry.setIndex(new T.BufferAttribute(index,1))
  const mesh=new T.Mesh(geometry,material)
  mesh.castShadow=mesh.receiveShadow=true
  combined.add(mesh)
 }
 obj.add(combined)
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
  car.restore=()=>{
   combined.removeFromParent()
   combined.children.forEach(o=>o.geometry.dispose())
   for(const mesh of sources)mesh.visible=true
  }
 }
}
