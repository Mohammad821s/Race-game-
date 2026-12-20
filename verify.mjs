// First: every car has every part (docs/adding-a-car.md).
import './scripts/car-check.mjs'
import {prepare,batchCar} from './dist/vehicles.js'
import {bake} from './dist/raster.js'
import {cars} from './dist/cars.js'
import {GLTFLoader} from './dist/GLTFLoader.js'
import {MeshoptDecoder} from './dist/meshopt_decoder.module.js'
import fs from 'node:fs'
import * as T from 'three'
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1})
// The packed pictures are not looked at here: a grey stands in.
const grey={load(u,done){const t=new T.Texture();t.mipmaps=[{data:new Uint8Array(4).fill(128),width:1,height:1}];t.image={width:1,height:1};queueMicrotask(()=>done(t));return t},detectSupport(){return this}}
let loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(grey)
for(let [i,[id]] of cars.entries()){
 const root=(await loader.parseAsync(Uint8Array.from(fs.readFileSync('dist/fleet/'+id+'.glb')).buffer,'')).scene
 const fragmented=['bugatti-tourbillon','ferrari-sf90-xx'].includes(id)
 const meshStats=model=>{
  const stats={meshes:0,indices:0,transmissive:0}
  model.traverse(mesh=>{
   if(!mesh.isMesh)return
   stats.meshes++
   stats.indices+=mesh.geometry.index?.count??mesh.geometry.attributes.position.count
   if(mesh.material.transmission>0)stats.transmissive++
  })
  return stats
 }
 const before=fragmented?meshStats(root):null
 let a=prepare(root,i);console.log(i,a.paints.length)
 if(before){
  const after=meshStats(a.obj)
  if(after.meshes>60||after.indices!==before.indices||after.transmissive)throw Error('Invalid optimized geometry for '+id)
  console.log(id,before.meshes+' → '+after.meshes+' meshes, '+after.indices/3+' triangles retained')
 }
 if(id==='bugatti-bolide'){
  if(a.wheels.length!==4)throw Error('Expected four Bolide axles')
  for(const axle of a.wheels){
   const m=axle.children[0].material
   if(m.transparent||!m.depthWrite||Math.abs(axle.position.y-axle.userData.radius)>.001)throw Error('Invalid Bolide tyre')
  }
 }
 a.paint('#e74814')
 batchCar(a);a.restore();let b=bake(a.obj)
 if(!a.paints.length||!b(2.36,320,160).some(x=>x))throw Error(id)
}
