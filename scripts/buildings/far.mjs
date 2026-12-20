// Up to three still lighter levels for every building: shorter triangle lists over the corners of its light model, each with
// the largest shift it makes, in metres. city.js only uses it where that shift is under half a pixel on the player's screen.
//   node scripts/buildings/far.mjs            writes dist/city/far.bin and dist/city/far.json (run after build.mjs)
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {io,DIST} from '../car-build.mjs'
const need=createRequire(path.join(process.env.CAR_TOOLS||'D:/Projects/_lod-tools','x.js')),{MeshoptSimplifier,MeshoptEncoder}=await import(pathToFileURL(need.resolve('meshoptimizer')).href)
await MeshoptSimplifier.ready;await MeshoptEncoder.ready
// In metres, tried in turn. A level counts when it saves a good part of the triangles.
const SHIFTS=[.2,.3,.6,1,1.6],chunks=[];let size=0
const houses=Object.keys(JSON.parse(fs.readFileSync(DIST+'city/houses.json'))).sort(),out={}
for(const name of houses){
 const doc=await io.read(DIST+'city/'+name+'.glb'),node=doc.getRoot().listNodes().find(n=>n.getName()==='light'),p=node.getMesh().listPrimitives()[0],M=node.getWorldMatrix()
 const P=p.getAttribute('POSITION'),N=p.getAttribute('NORMAL'),C=p.getAttribute('COLOR_0'),S=p.getAttribute('_SURFACE'),U=p.getAttribute('TEXCOORD_0'),n=P.getCount(),pos=new Float32Array(n*3),att=new Float32Array(n*12),a=[],index=new Uint32Array(p.getIndices().getArray())
 for(let i=0;i<n;i++){
  P.getElement(i,a);for(let k=0;k<3;k++)pos[i*3+k]=a[0]*M[k]+a[1]*M[4+k]+a[2]*M[8+k]+M[12+k]
  N.getElement(i,a);att.set(a.slice(0,3),i*12);C.getElement(i,a);att.set(a.slice(0,3),i*12+3);S.getElement(i,a);att.set(a.slice(0,4),i*12+6);U.getElement(i,a);att.set(a.slice(0,2),i*12+10)
 }
 const levels=[];let now=index.length
 for(const shift of SHIFTS){
  // What a wall looks like weighs like its place: turned by one unit or recoloured counts as a shift of some centimetres.
  const [kept]=MeshoptSimplifier.simplifyWithAttributes(index,pos,3,att,12,[1,1,1,.6,.6,.6,.4,.4,2,3,.1,.1],null,0,shift,['ErrorAbsolute','Prune','Permissive'])
  if(kept.length>now*.62||levels.length===3)continue
  // Packed without loss (meshopt index codec).
  const packed=MeshoptEncoder.encodeIndexBuffer(new Uint8Array(new Uint16Array(kept).buffer),kept.length,2)
  now=kept.length;levels.push([size,packed.length,kept.length,shift]);chunks.push(Buffer.from(packed));size+=packed.length
 }
 if(n>=65536)throw Error('too many corners: '+name)
 if(levels.length)out[name]=levels
 console.log(name.padEnd(14),index.length/3,...levels.map(l=>'-> '+l[2]/3+' ('+l[3]+' m)'))
}
fs.writeFileSync(DIST+'city/far.bin',Buffer.concat(chunks));fs.writeFileSync(DIST+'city/far.json',JSON.stringify(out));console.log(Math.round(size/1024)+' KB')
