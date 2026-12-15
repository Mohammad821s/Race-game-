import {finishes,refineTrim,satinPaint,softenOriginalPaint} from './finishes.js'
import * as T from 'three'
import {cars,heavyCarId} from './cars.js'
import {GLTFLoader} from './GLTFLoader.js'
import {DRACOLoader} from './DRACOLoader.js'
import {MeshoptDecoder} from './meshopt_decoder.module.js'
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setDRACOLoader(new DRACOLoader().setDecoderPath('./'))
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
export async function loadCar(i){
 const id=cars[i][0]
 const gltf=id===heavyCarId?await loadMercedes():await loader.loadAsync('fleet/'+id+'.glb')
 return prepare(gltf.scene,i)
}
// Bolide wheels have green inserts baked into the texture. Preserve tyre lettering,
// rubber and the source map so switching to Original is lossless.
function wheelFinish(o,m){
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
function simplifyGlass(material){
 if(!(material.transmission>0))return
 // Avoid a full scene capture for glass during both the main and mirror passes.
 // Keep the original tint, opacity and specular response as blended glass.
 material.transmission=0
 material.forceSinglePass=true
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
 const paints=[],lamps=[],wheels=[],inserts=[],bolideWheels=[]
 const fragmented=fragmentedCars.has(cars[i][0])
 root.traverse(o=>{
  if(/^wheel_(fl|fr|rl|rr)$/.test(o.name))wheels.push(o)
  if(!o.isMesh)return
  let m=o.material
  if(finish)refineTrim(m,cars[i][0])
  // Transmissive glass makes three.js render the whole scene again every frame. Every car uses blended glass instead.
  simplifyGlass(m)
  if(cars[i][0]==='bugatti-bolide'&&m.name.includes('_Wheel1A_')){
   // Three wheels use BLEND in the GLB. The tyre and the outer cover share
   // one mesh, so both surfaces need depth writes before reflections render.
   m.transparent=false;m.opacity=1;m.depthTest=true;m.depthWrite=true
   m.alphaTest=0;m.blending=T.NoBlending
   bolideWheels.push(o)
   if(m.map?.image?.width>1){
    const insert=wheelFinish(o,m)
    if(insert)inserts.push(insert)
   }
  }
  if(paintNames.has(m.name)){
   let replacement=paintMaterials.get(m)
   if(!replacement){
    replacement=satinPaint(m)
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
 // Move each wheel into its own local axle after traversal. Keep mirrored
 // transforms and the original wheel spacing, with all four tyres on the floor.
 for(const mesh of bolideWheels){
  const box=new T.Box3().setFromObject(mesh,true)
  const axle=new T.Group()
  box.getCenter(axle.position)
  obj.add(axle);axle.attach(mesh)
  axle.position.y-=box.min.y
  axle.userData.radius=axle.position.y
  wheels.push(axle)
 }
 obj.updateMatrixWorld(true)
 const car={finish,obj,paints,lamps,wheels,keepMeshes:cars[i][0]===heavyCarId,paint(hex){
  delete this.render
  delete this.angles
  if(inserts.length){
   for(const insert of inserts){
    if(hex)insert.tint(hex)
    insert.o.material=hex?insert.p:insert.m
   }
  }
  for(let {o,m,p} of paints){if(hex)p.color.set(hex);o.material=hex?p:m}},release(){
  const mats=new Set(),textures=new Set()
  obj.traverse(o=>{if(o.isMesh){o.geometry.dispose();mats.add(o.material)}})
  paints.concat(inserts).forEach(({m,p})=>{mats.add(m);mats.add(p)})
  for(let m of mats){for(let t of Object.values(m))if(t?.isTexture)textures.add(t);m.dispose()}
  for(let t of textures){t.dispose();t.image?.close?.()}
 }}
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
  for(let ancestor=o;ancestor;ancestor=ancestor.parent)if(wheels.includes(ancestor))return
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
