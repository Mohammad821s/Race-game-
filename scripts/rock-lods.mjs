// Builds dist/tour/<rock>.far: a short triangle list over the same vertices as <rock>.glb, for far mountains.
//   npm i --no-save meshoptimizer && node scripts/rock-lods.mjs
import fs from 'node:fs'
import {MeshoptSimplifier} from 'meshoptimizer'
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
const {GLTFLoader}=await import('../dist/GLTFLoader.js')
const {MeshoptDecoder}=await import('../dist/meshopt_decoder.module.js')
await MeshoptSimplifier.ready
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),TRIANGLES=1100
for(const name of ['namaqualand_boulder_02','namaqualand_boulder_03','namaqualand_boulder_04']){
 const file=new URL('../dist/tour/'+name,import.meta.url)
 const {scene}=await loader.parseAsync(Uint8Array.from(fs.readFileSync(new URL(file+'.glb'))).buffer,'')
 let g;scene.traverse(o=>{if(o.isMesh)g=o.geometry})
 const read=a=>{const out=new Float32Array(a.count*a.itemSize);for(let i=0;i<a.count;i++)for(let k=0;k<a.itemSize;k++)out[i*a.itemSize+k]=a.getComponent(i,k);return out}
 const normal=read(g.attributes.normal),uv=read(g.attributes.uv),n=g.attributes.position.count,extra=new Float32Array(n*5)
 for(let i=0;i<n;i++){extra.set(normal.subarray(i*3,i*3+3),i*5);extra.set(uv.subarray(i*2,i*2+2),i*5+3)}
 const [index,error]=MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(g.index.array),read(g.attributes.position),3,extra,5,[.2,.2,.2,.5,.5],null,TRIANGLES*3,1,[])
 fs.writeFileSync(new URL(file+'.far'),Buffer.from(new Uint16Array(index).buffer))
 console.log(name,g.index.count/3,'->',index.length/3,'triangles, error',(error*100).toFixed(2)+'%',index.length*2+' bytes')
}
