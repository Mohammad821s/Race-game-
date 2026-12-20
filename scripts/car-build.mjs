// Shared steps for turning a downloaded model into dist/fleet and dist/fleet-hq (used by trackday.mjs and one-pro.mjs).
// The result always has the same shape, so scripts/measure-car.mjs can read it: nodes "wheel0".."wheel3" (spin),
// "helm" (the steering wheel) and "body" (everything else), one mesh per material in each.
// Tools (not part of the game): npm i --no-save @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions
//   meshoptimizer sharp ktx2-encoder     in the folder named by CAR_TOOLS.
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {packFile} from './pack-textures.mjs'
const TOOLS=process.env.CAR_TOOLS||'D:/Projects/_lod-tools'
const need=createRequire(path.join(TOOLS,'x.js')),load=async p=>import(pathToFileURL(need.resolve(p)).href)
const {NodeIO}=await load('@gltf-transform/core'),{ALL_EXTENSIONS,KHRTextureBasisu}=await load('@gltf-transform/extensions')
export const F=await load('@gltf-transform/functions')
const {MeshoptEncoder,MeshoptDecoder,MeshoptSimplifier}=await load('meshoptimizer')
export const sharp=(await load('sharp')).default
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready,MeshoptSimplifier.ready])
export const DIST=fileURLToPath(new URL('../dist/',import.meta.url))
export const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder})

// Every piece of the model in world space: {path, name (material), prim, min, max}.
export async function pieces(file){
 const doc=await io.read(file),root=doc.getRoot(),scene=root.listScenes()[0],list=[]
 scene.traverse(n=>{const mesh=n.getMesh();if(!mesh)return
  const names=[];for(let a=n;a?.getName;a=a.getParentNode?.())names.push(a.getName())
  const M=n.getWorldMatrix()
  for(const p of mesh.listPrimitives()){const c=p.clone()
   for(const k of c.listSemantics())c.setAttribute(k,c.getAttribute(k).clone())
   if(c.getIndices())c.setIndices(c.getIndices().clone())
   F.transformPrimitive(c,M);list.push(box({path:names.join('/'),name:c.getMaterial().getName(),prim:c}))
  }})
 return {doc,root,scene,list}
}
export function box(q){const a=q.prim.getAttribute('POSITION'),idx=q.prim.getIndices()?.getArray(),e=[],min=[9e9,9e9,9e9],max=[-9e9,-9e9,-9e9]
 const n=idx?idx.length:a.getCount();for(let i=0;i<n;i++){a.getElement(idx?idx[i]:i,e);for(let k=0;k<3;k++){min[k]=Math.min(min[k],e[k]);max[k]=Math.max(max[k],e[k])}}
 q.min=min;q.max=max;q.mid=min.map((v,k)=>(v+max[k])/2);return q}
// Split a piece into its loose parts (welded by place) and give each group its own piece: pick(part) returns a label.
export function loose(doc,q,pick){
 const pos=q.prim.getAttribute('POSITION'),idx=q.prim.getIndices().getArray(),ids=new Map(),up=[],e=[]
 const place=i=>{const s=pos.getElement(i,e).map(v=>Math.round(v*2e5)).join();if(!ids.has(s)){ids.set(s,up.length);up.push(up.length)}return ids.get(s)}
 const find=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i},at=new Int32Array(idx.length)
 for(let i=0;i<idx.length;i++)at[i]=place(idx[i])
 for(let i=0;i<idx.length;i+=3){up[find(at[i])]=find(at[i+1]);up[find(at[i+1])]=find(at[i+2])}
 const parts=new Map()
 for(let i=0;i<idx.length;i+=3){const f=find(at[i]);let p=parts.get(f);if(!p)parts.set(f,p={min:[9e9,9e9,9e9],max:[-9e9,-9e9,-9e9],tris:[]});p.tris.push(i)
  for(let j=0;j<3;j++){pos.getElement(idx[i+j],e);for(let k=0;k<3;k++){p.min[k]=Math.min(p.min[k],e[k]);p.max[k]=Math.max(p.max[k],e[k])}}}
 const out=new Map()
 for(const p of parts.values()){p.mid=p.min.map((v,k)=>(v+p.max[k])/2);const label=pick(p);if(label===null)continue;if(!out.has(label))out.set(label,[]);for(const i of p.tris)out.get(label).push(idx[i],idx[i+1],idx[i+2])}
 return [...out].map(([label,tris])=>{const c=q.prim.clone();for(const k of c.listSemantics())c.setAttribute(k,c.getAttribute(k).clone())
  c.setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(tris)).setBuffer(doc.getRoot().listBuffers()[0]));return [label,box({...q,prim:c})]})
}
// One mesh per group and material. groups: Map of group name to pieces.
export function assemble({doc,root,scene},groups){
 for(const n of scene.listChildren())n.dispose();for(const m of root.listMeshes())m.dispose();for(const n of root.listNodes())n.dispose()
 for(const [name,list] of [...groups].sort(([a],[b])=>a<b?-1:1)){
  const node=doc.createNode(name),by=new Map();scene.addChild(node)
  for(const {prim:p} of list){const m=p.getMaterial();if(!by.has(m))by.set(m,[]);by.get(m).push(p)}
  for(const [m,ps] of by){
   // Only what the material reads: parts with and without extra attributes can then be joined.
   const textured=['BaseColor','Normal','MetallicRoughness','Emissive','Occlusion'].some(k=>m[`get${k}Texture`]())
   for(const p of ps)for(const k of p.listSemantics())if(k!=='POSITION'&&k!=='NORMAL'&&!(textured&&k==='TEXCOORD_0'))p.setAttribute(k,null)
   const n=name+'_'+m.getName();node.addChild(doc.createNode(n).setMesh(doc.createMesh(n).addPrimitive(ps.length>1?F.joinPrimitives(ps):ps[0])))
  }
 }
}
export const count=root=>root.listMeshes().reduce((t,m)=>t+m.listPrimitives().reduce((s,p)=>s+p.getIndices().getCount()/3,0),0)
// rule(mesh name, triangles) returns [share of triangles to keep, largest shift in metres] or null to leave it alone.
// Normals weigh in, so creases and round edges survive.
export async function lighten(doc,size,rule){
 await doc.transform(F.dedup({propertyTypes:['Accessor','Texture']}),F.weld())
 for(const mesh of doc.getRoot().listMeshes())for(const p of mesh.listPrimitives()){
  const idx=p.getIndices(),want=rule(mesh.getName(),idx.getCount()/3);if(!want)continue
  const pos=p.getAttribute('POSITION'),nor=p.getAttribute('NORMAL'),n=pos.getCount(),P=new Float32Array(n*3),N=new Float32Array(n*3),e=[]
  for(let i=0;i<n;i++){pos.getElement(i,e);P.set(e.slice(0,3),i*3);if(nor){nor.getElement(i,e);N.set(e.slice(0,3),i*3)}}
  const [kept]=MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(idx.getArray()),P,3,N,3,[.012*size,.012*size,.012*size],null,Math.floor(idx.getCount()*want[0]/3)*3,want[1]*size,['ErrorAbsolute','Permissive'])
  if(!kept.length){p.dispose();continue}
  idx.setArray(kept);F.compactPrimitive(p)
 }
 for(const m of doc.getRoot().listMeshes())if(!m.listPrimitives().length){m.listParents().filter(n=>n.propertyType==='Node').forEach(n=>n.dispose());m.dispose()}
}
// Ultra: GPU-compressed (KTX2, encoder: ktx2-encoder, MIT). Standard: WebP here, then packed by save().
export async function textures(doc,{size,ktx2,sizes={}}){
 const list=doc.getRoot().listTextures(),used=new Map()
 for(const m of doc.getRoot().listMaterials())for(const k of ['BaseColor','Emissive','Normal','MetallicRoughness','Occlusion']){const t=m[`get${k}Texture`]();if(t)used.set(t,k)}
 const enc=ktx2&&await import(pathToFileURL(path.join(TOOLS,'node_modules/ktx2-encoder/dist/node/index.js')).href)
 for(const t of list){const kind=used.get(t),limit=sizes[t.getName()]??size,image=sharp(Buffer.from(t.getImage())),{width,height}=await image.metadata()
  const w=Math.min(width,limit),h=Math.min(height,limit),colour=kind==='BaseColor'||kind==='Emissive',small=image.resize(w,h,{kernel:'lanczos3'})
  if(!ktx2||w<64){t.setImage(new Uint8Array(await small.webp({quality:kind==='Normal'?90:84,effort:6}).toBuffer())).setMimeType('image/webp');continue}
  const png=new Uint8Array(await small.png().toBuffer())
  const out=await enc.encodeToKTX2(png,{imageDecoder:async b=>{const {data,info}=await sharp(Buffer.from(b)).ensureAlpha().raw().toBuffer({resolveWithObject:true});return {width:info.width,height:info.height,data:new Uint8Array(data)}},
   isUASTC:false,qualityLevel:kind==='Normal'?230:190,compressionLevel:2,generateMipmap:true,isNormalMap:kind==='Normal',isPerceptual:colour,isSetKTX2SRGBTransferFunc:colour})
  t.setImage(new Uint8Array(out)).setMimeType('image/ktx2');doc.createExtension(KHRTextureBasisu).setRequired(true)
 }
 if(!ktx2)doc.createExtension((await load('@gltf-transform/extensions')).EXTTextureWebP).setRequired(true)
}
export async function save(doc,dir,id){
 await doc.transform(F.prune({keepAttributes:true}))
 const root=doc.getRoot(),tris=count(root);let verts=0;for(const m of root.listMeshes())for(const p of m.listPrimitives())verts+=p.getAttribute('POSITION').getCount()
 await doc.transform(F.meshopt({encoder:MeshoptEncoder,level:'high'}))
 const b=await io.writeBinary(doc);fs.writeFileSync(path.join(DIST,dir,id+'.glb'),b)
 // The standard model's pictures, packed the way every car's are.
 if(dir==='fleet')await packFile('fleet/'+id+'.glb')
 console.log(dir.padEnd(9),id,'triangles',Math.round(tris),'vertices',verts,'meshes',root.listMeshes().length,'materials',root.listMaterials().length,'textures',root.listTextures().length,'KB',Math.round(b.length/1024))
}
