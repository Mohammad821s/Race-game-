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
 const tick=onProgress&&(e=>{if(e.lengthComputable&&e.total)onProgress(Math.min(1,e.loaded/e.total))})
 let gltf
 if(id===heavyCarId)gltf=await loadMercedes()
 else if(highQuality)gltf=await loader.loadAsync(hqBase+id+'.glb',tick).catch(e=>{highQuality=false;console.warn('ultra model missing',id,e);return loader.loadAsync('fleet/'+id+'.glb',tick)})
 else gltf=await loader.loadAsync('fleet/'+id+'.glb',tick)
 const car=prepare(gltf.scene,i);car.hq=!!highQuality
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
function simplifyGlass(material){
 if(!(material.transmission>0))return
 // Avoid a full scene capture for glass during both the main and mirror passes.
 // Keep the original tint, opacity and specular response as blended glass.
 material.transmission=0
 material.forceSinglePass=true
}

// Most car models have no named wheel nodes, so find the four wheels by shape:
// the tyres are the lowest points at each outer corner, and their tread forms a
// circle around the axle. Triangles inside each wheel's cylinder move to a pivot
// so the wheel can roll; the rest of the body is untouched.
const WHEELISH=/wheel|tire|tyre|rim|brake|disc|disk|rotor|calip|hub|spoke|lug|rubber|whl|tread|rueda|felge/i
function autoWheels(obj,paints){
 obj.updateMatrixWorld(true)
 const painted=new Set(paints.map(p=>p.o))
 const wheelish=m=>!painted.has(m)&&WHEELISH.test(m.name+' '+(m.material?.name||'')+' '+(m.parent?.name||''))
 const inv=new T.Matrix4().copy(obj.matrixWorld).invert(),v=new T.Vector3()
 const meshes=[];obj.traverse(o=>{if(o.isMesh&&!o.isSkinnedMesh&&o.geometry?.attributes.position)meshes.push(o)})
 let pts=[];const wpts=[]
 for(const m of meshes){
  const M=new T.Matrix4().multiplyMatrices(inv,m.matrixWorld),p=m.geometry.attributes.position,step=Math.max(1,Math.floor(p.count/15000)),dst=wheelish(m)?wpts:pts
  for(let i=0;i<p.count;i+=step){v.fromBufferAttribute(p,i).applyMatrix4(M);dst.push(v.x,v.y,v.z)}
 }
 // Named wheel parts give the cleanest circles; fall back to every point.
 const named=wpts.length>3000
 pts=named?wpts:pts.concat(wpts)
 let y0=Infinity,maxX=0
 for(let i=0;i<pts.length;i+=3){y0=Math.min(y0,pts[i+1]);maxX=Math.max(maxX,Math.abs(pts[i]))}
 const median=a=>{a.sort((p,q)=>p-q);return a[a.length>>1]}
 const found=[]
 for(const sx of[-1,1])for(const sz of[-1,1]){
  const gx=[],gz=[]
  for(let i=0;i<pts.length;i+=3){const x=pts[i],y=pts[i+1],z=pts[i+2];if(y<y0+.04&&x*sx>.45*maxX&&z*sz>.4)gx.push(x),gz.push(z)}
  if(gx.length<4)return []
  const xc=median(gx),zc=median(gz),near=[]
  for(let i=0;i<pts.length;i+=3){const x=pts[i],y=pts[i+1],z=pts[i+2];if(Math.abs(x-xc)<.12&&Math.abs(z-zc)<.6&&y<y0+.95)near.push(y,z)}
  let best=0,r=.34
  // Fit the tread circle on its lower half only, where no bodywork hides the tyre.
  for(let t=.26;t<=.42;t+=.005){let n=0;for(let i=0;i<near.length;i+=2){const yc=y0+t;if(near[i]>yc-.04*t)continue;const d=Math.hypot(near[i]-yc,near[i+1]-zc);if(Math.abs(d-t)<.01)n++}if(n>=best){best=n;r=t}}
  let c=new T.Vector3(xc,y0+r,zc)
  if(named){
   // Named wheel parts: their bounds give the wheel directly.
   const b=new T.Box3()
   for(let i=0;i<pts.length;i+=3){const x=pts[i],y=pts[i+1],z=pts[i+2];if(Math.abs(x-xc)<.3&&Math.abs(z-zc)<.55&&y<y0+.95)b.expandByPoint(v.set(x,y,z))}
   const h=b.max.y-b.min.y,l=b.max.z-b.min.z
   // Trust the part bounds only when they agree with the tread fit.
   if(h>.45&&h<.9&&Math.abs(h-l)<.12&&Math.abs(h/2-r)<.04){r=h/2;c.set(xc,(b.min.y+b.max.y)/2,(b.min.z+b.max.z)/2)}
  }
  found.push({c,r})
 }
 if(found.length<4)return []
 // Left and right tyres on one axle are the same size.
 for(const [a,b] of [[0,2],[1,3]]){const r=(found[a].r+found[b].r)/2;for(const q of [a,b]){found[q].r=r;if(!named)found[q].c.y=y0+r}}
 // A wheel bigger than any real tyre means the fit caught bodywork: leave this car's wheels still.
 if(found.some(w=>w.r>.43))return []
 const wheels=found.map(({c,r})=>{const g=new T.Group();g.position.copy(c);g.userData.radius=r;obj.add(g);return g})
 const n3=new T.Matrix3(),a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3()
 for(const m of meshes){
  const M=new T.Matrix4().multiplyMatrices(inv,m.matrixWorld),geo=m.geometry,pos=geo.attributes.position
  const idx=geo.index?geo.index.array:null,tris=(idx?idx.length:pos.count)/3,at=k=>idx?idx[k]:k
  // Body panels hug the tyres, so unnamed parts must sit well inside the wheel.
  if(painted.has(m))continue
  const named_=wheelish(m),band=named_?.26:.15,reach=named_?1.06:.96
  const keep=[],moved=found.map(()=>[])
  for(let t=0;t<tris;t++){
   a.fromBufferAttribute(pos,at(3*t)).applyMatrix4(M);b.fromBufferAttribute(pos,at(3*t+1)).applyMatrix4(M);d.fromBufferAttribute(pos,at(3*t+2)).applyMatrix4(M)
   let w=-1
   for(let q=0;q<found.length&&w<0;q++){
    const {c,r}=found[q],inside=p=>Math.abs(p.x-c.x)<band&&Math.hypot(p.y-c.y,p.z-c.z)<r*reach
    if(inside(a)&&inside(b)&&inside(d))w=q
   }
   if(w<0)keep.push(at(3*t),at(3*t+1),at(3*t+2));else moved[w].push(at(3*t),at(3*t+1),at(3*t+2))
  }
  if(keep.length===tris*3)continue
  n3.getNormalMatrix(M)
  moved.forEach((list,q)=>{
   if(!list.length)return
   const out=new T.BufferGeometry(),c=found[q].c
   for(const [name,attr] of Object.entries(geo.attributes)){
    if(!/^(position|normal|uv|uv1|uv2|color|tangent)$/.test(name))continue
    const size=attr.itemSize,arr=new Float32Array(list.length*size)
    list.forEach((k,j)=>{for(let e=0;e<size;e++)arr[j*size+e]=attr.getComponent(k,e)})
    if(name==='position')for(let j=0;j<list.length;j++){v.fromArray(arr,j*3).applyMatrix4(M).sub(c).toArray(arr,j*3)}
    if(name==='normal')for(let j=0;j<list.length;j++){v.fromArray(arr,j*3).applyMatrix3(n3).normalize().toArray(arr,j*3)}
    out.setAttribute(name,new T.BufferAttribute(arr,size))
   }
   const piece=new T.Mesh(out,m.material);piece.castShadow=piece.receiveShadow=true
   wheels[q].add(piece)
   const painted=paints.find(p=>p.o===m);if(painted)paints.push({o:piece,m:painted.m,p:painted.p})
  })
  const kept=geo.clone();kept.setIndex(keep);m.geometry=kept
 }
 return wheels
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
 // The GT3 RS body wraps its tyres too tightly to separate cleanly.
 if(!wheels.length&&cars[i][0]!=='porsche-gt3-rs')try{wheels.push(...autoWheels(obj,paints))}catch(e){console.warn('wheels',e)}
 obj.updateMatrixWorld(true)
 const car={finish,obj,paints,lamps,wheels,keepMeshes:cars[i][0]===heavyCarId,paint(choice){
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
