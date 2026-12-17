// node scripts/buildings/build.mjs <folder with the scans> <folder with node_modules> [names]
// Makes dist/city/*.glb: one mesh per building with two levels, colours in the corners, so every building of a city shares
// one material and one draw call. Three buildings keep a picture: dist/city/walls.webp, one layer each.
import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';import {pathToFileURL,fileURLToPath} from 'node:url'
import {houses,layers} from './list.mjs'
const [,,scans,tools,only]=process.argv,need=createRequire(path.join(path.resolve(tools),'x.js')),from=n=>import(pathToFileURL(need.resolve(n)))
const sharp=(await from('sharp')).default,{Document,NodeIO}=await from('@gltf-transform/core'),{ALL_EXTENSIONS,EXTMeshoptCompression,KHRMeshQuantization}=await from('@gltf-transform/extensions'),{MeshoptEncoder,MeshoptSimplifier,MeshoptDecoder}=await from('meshoptimizer'),{reorder,quantize}=await from('@gltf-transform/functions')
await Promise.all([MeshoptEncoder.ready,MeshoptSimplifier.ready,MeshoptDecoder.ready])
const dist=path.join(path.dirname(fileURLToPath(import.meta.url)),'../../dist/city'),io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder})
const lin=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4
const mul=(m,x,y,z,w)=>[m[0]*x+m[4]*y+m[8]*z+m[12]*w,m[1]*x+m[5]*y+m[9]*z+m[13]*w,m[2]*x+m[6]*y+m[10]*z+m[14]*w]
const pictures=[]
for(const [name,c] of Object.entries(houses)){
 if(only&&!only.split(',').includes(name))continue
 const d=await io.read(path.join(scans,c.file)),test=(r,n)=>r&&new RegExp(r,'i').test(n),mean=new Map()
 const average=async t=>{if(!mean.has(t)){const s=await sharp(t.getImage()).removeAlpha().stats();mean.set(t,s.channels.slice(0,3).map(q=>lin(q.mean/255)))}return mean.get(t)}
 const V=[],I=[],key=new Map()
 for(const n of d.getRoot().listNodes()){const mesh=n.getMesh();if(!mesh)continue;const w=n.getWorldMatrix()
  for(const p of mesh.listPrimitives()){
   const m=p.getMaterial(),id=m.getName();if(test(c.drop,id)||test(c.dropNode,n.getName()))continue
   const tex=m.getBaseColorTexture(),layer=test(c.paint,id)?layers.indexOf(name):0,glass=test(c.glass,id)?1:test(c.lit,id)?.5:0
   let col=m.getBaseColorFactor().slice(0,3);if(tex&&!layer)col=(await average(tex)).map((v,i)=>v*col[i])
   for(const [r,v] of Object.entries(c.recolour||{}))if(test(r,id))col=v
   const rough=glass===1?.12:c.rough??.72,metal=glass===1?.55:test(c.metal,id)?.6:.04
   const P=p.getAttribute('POSITION'),N=p.getAttribute('NORMAL'),U=p.getAttribute('TEXCOORD_0'),ix=p.getIndices(),count=ix?ix.getCount():P.getCount(),a=[0,0,0],b=[0,0,0],u=[0,0]
   const face=[]
   for(let k=0;k<count;k++){const i=ix?ix.getScalar(k):k;P.getElement(i,a);const q=mul(w,...a,1);if(N){N.getElement(i,b)}let nn=N?mul(w,...b,0):[0,1,0];const l=Math.hypot(...nn)||1;nn=nn.map(x=>x/l);if(U&&layer)U.getElement(i,u);else u[0]=u[1]=0
    face.push([q,nn,[...u]]);if(face.length<3)continue
    // Flat normals keep the walls crisp and let more corners join.
    const [A,B,C]=face.map(f=>f[0]),e=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],f=[C[0]-A[0],C[1]-A[1],C[2]-A[2]],x=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],L=Math.hypot(...x)
    if(L>1e-12&&!(c.base!==undefined&&Math.min(A[1],B[1],C[1])<c.base-.01))for(const [q,nn,uv] of face){const no=c.smooth&&N?nn:x.map(v=>v/L),v=[...q,...no,...uv,...col,rough,metal,glass,layer],h=v.map((z,i)=>i<3?z.toPrecision(6):z.toFixed(2)).join();let j=key.get(h);if(j===undefined){j=V.length;key.set(h,j);V.push(v)}I.push(j)}
    face.length=0}
  }}
 // Metres, feet on the ground, middle at zero. turn: degrees, so that the front faces +z.
 const base=c.base??Math.min(...V.map(v=>v[1]).reduce((s,x)=>(s[0]=Math.min(s[0],x),s),[1e9])),top=V.reduce((s,v)=>Math.max(s,v[1]),-1e9),k=c.height/(top-base)
 let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const v of V){x0=Math.min(x0,v[0]);x1=Math.max(x1,v[0]);z0=Math.min(z0,v[2]);z1=Math.max(z1,v[2])}
 const wide=c.wide||1;for(const v of V){v[0]=(v[0]-(x0+x1)/2)*k*wide;v[1]=(v[1]-base)*k;v[2]=(v[2]-(z0+z1)/2)*k*wide}
 const pos=new Float32Array(V.flatMap(v=>v.slice(0,3))),att=new Float32Array(V.flatMap(v=>[v[3],v[4],v[5],v[8],v[9],v[10],v[13],v[6],v[7]])),idx=new Uint32Array(I)
 const level=(want,err)=>{if(idx.length/3<=want)return idx;let [r,e]=MeshoptSimplifier.simplifyWithAttributes(idx,pos,3,att,9,[.4,.4,.4,.6,.6,.6,.8,.5,.5],null,want*3,err,['Prune','Permissive']);return r}
 const near=level(c.near||9000,.01),light=level(c.light||5000,c.loose||.012)
 const o=new Document(),buf=o.createBuffer(),scene=o.createScene(),mat=o.createMaterial('wall')
 for(const [n,ids] of [['near',near],['light',light]]){const m=new Map(),out=[],ii=[];for(const i of ids){if(!m.has(i)){m.set(i,out.length);out.push(V[i])}ii.push(m.get(i))}
  const A=(t,f,arr)=>o.createAccessor().setType(t).setArray(arr).setBuffer(buf),g=(a,b)=>new Float32Array(out.flatMap(v=>v.slice(a,b)))
  // Roughness, metal, glass and layer fit in bytes.
  scene.addChild(o.createNode(n).setMesh(o.createMesh(n).addPrimitive(o.createPrimitive().setMaterial(mat).setIndices(A('SCALAR',0,new Uint32Array(ii))).setAttribute('POSITION',A('VEC3',0,g(0,3))).setAttribute('NORMAL',A('VEC3',0,g(3,6))).setAttribute('TEXCOORD_0',A('VEC2',0,g(6,8))).setAttribute('COLOR_0',A('VEC3',0,g(8,11).map(x=>Math.min(1,x)))).setAttribute('_SURFACE',A('VEC4',0,g(11,15).map((x,i)=>i%4===3?x/8:x))))))}
 await o.transform(reorder({encoder:MeshoptEncoder}),quantize({quantizePosition:14,quantizeNormal:8,quantizeColor:8,quantizeTexcoord:14,quantizeGeneric:8}))
 o.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE})
 const bin=await io.writeBinary(o);fs.mkdirSync(dist,{recursive:true});fs.writeFileSync(path.join(dist,name+'.glb'),bin)
 console.log(name,'from',idx.length/3,'near',near.length/3,'light',light.length/3,'size',((x1-x0)*k*wide).toFixed(0)+'x'+c.height+'x'+((z1-z0)*k*wide).toFixed(0),Math.round(bin.length/1024)+' KB')
 if(layers.includes(name)){const t=d.getRoot().listMaterials().find(m=>test(c.paint,m.getName())&&m.getBaseColorTexture()).getBaseColorTexture();pictures[layers.indexOf(name)]=await sharp(t.getImage()).removeAlpha().resize(1024,1024,{fit:'fill'}).toBuffer()}
}
if(!only)await sharp({create:{width:1024,height:1024*(layers.length-1),channels:3,background:'#fff'}}).composite(layers.slice(1).map((n,i)=>({input:pictures[i+1],left:0,top:i*1024}))).webp({quality:82,effort:6}).toFile(path.join(dist,'walls.webp'))
