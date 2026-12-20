// Builds dist/fleet-lod/<car>.glb: two lighter versions of each car, geometry only (the paint, lamp, glass and
// livery materials are found by name on the car that is already loaded).
//   npm i --no-save meshoptimizer sharp @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions
//   node scripts/car-lods.mjs [car id ...]
// It runs the game's own prepare(), so size, position and wheels match the full model exactly.
// The Mercedes W14 is CC BY-NC-ND: no derived version of it may be made. Never add it here.
import fs from 'node:fs'
import sharp from 'sharp'
import {pixels} from './pack-textures.mjs'
import * as T from 'three'
import {Document,Logger,NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {meshopt} from '@gltf-transform/functions'
import {MeshoptDecoder,MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer'
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
const {prepare}=await import('../dist/vehicles.js')
const {cars,heavyCarId}=await import('../dist/cars.js')
const {GLTFLoader}=await import('../dist/GLTFLoader.js')
const dist=new URL('../dist/',import.meta.url)
await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready,MeshoptSimplifier.ready])
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder})
// The packed images of the HQ models are never looked at here, so a blank stands in for each.
const blank={load(url,done){const t=new T.Texture({width:1,height:1});queueMicrotask(()=>done(t));return t},detectSupport(){return this}}
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(blank)
// The HQ Alpine has its livery laid out differently from the standard one, so it needs light models of its own.
const ownHq=['alpine-a523']
// Wheels made of many small loose pieces: simplified gently on their own, or the pieces are pruned away.
const looseWheels=['bugatti-bolide','ferrari-scuderia-f1','ferrari-laferrari','ford-mustang-shelby']
// Largest shift of the surface in metres, tried in turn until the triangle budget is met.
const LEVELS=[
 {budget:13000,errors:[.004,.006,.009,.012,.016,.022,.03,.045]},
 {budget:3200,errors:[.015,.02,.03,.045,.06,.08,.1,.13,.17]}
]
const size=420,only=process.argv.slice(2)

// Small linear copies of the base colour and roughness/metal images, to give each vertex its own look.
async function images(id){
 const doc=await io.read(new URL('fleet/'+id+'.glb',dist).pathname.replace(/^\/(\w:)/,'$1')),out=new Map()
 for(const m of doc.getRoot().listMaterials()){
  const read=async(t,space)=>{
   if(!t)return null
   const b=Buffer.from(t.getImage()),packed=t.getMimeType()==='image/ktx2'&&await pixels(b)
   const {data,info}=await (packed?sharp(packed.data,{raw:{width:packed.width,height:packed.height,channels:4}}):sharp(b)).resize(256,256,{fit:'fill'}).ensureAlpha().raw().toBuffer({resolveWithObject:true})
   const px=new Float32Array(data.length),c=new T.Color()
   for(let i=0;i<data.length;i+=4){c.setRGB(data[i]/255,data[i+1]/255,data[i+2]/255,space);px[i]=c.r;px[i+1]=c.g;px[i+2]=c.b;px[i+3]=data[i+3]/255}
   return {px,w:info.width,h:info.height}
  }
  out.set(m.getName(),{colour:await read(m.getBaseColorTexture(),T.SRGBColorSpace),skin:await read(m.getMetallicRoughnessTexture(),T.LinearSRGBColorSpace)})
 }
 return out
}
const wrap=(x,n)=>((Math.floor(x*n)%n)+n)%n
function sample(img,u,v){const k=(wrap(v,img.h)*img.w+wrap(u,img.w))*4;return [img.px[k],img.px[k+1],img.px[k+2],img.px[k+3]]}

// Every triangle in the car's own space, grouped by material and attribute set.
function collect(car){
 car.obj.updateMatrixWorld(true)
 const originals=new Map(car.paints.map(p=>[p.o,p.m])),parts=new Map(),inverse=car.obj.matrixWorld.clone().invert()
 car.obj.traverse(o=>{
  if(!o.isMesh||!o.visible)return
  const g=o.geometry,m=originals.get(o)||o.material,at=g.attributes
  const key=[m.name,Number(!!at.tangent),Number(!!at.color&&m.vertexColors)].join('|')
  if(!parts.has(key))parts.set(key,{m,tangents:!!at.tangent,colours:!!at.color&&m.vertexColors,position:[],normal:[],uv:[],color:[],tangent:[],index:[]})
  const p=parts.get(key),M=inverse.clone().multiply(o.matrixWorld),n3=new T.Matrix3().getNormalMatrix(M),flip=M.determinant()<0
  const base=p.position.length/3,v=new T.Vector3(),uvm=[m.map,m.normalMap,m.metalnessMap,m.emissiveMap].find(Boolean)?.matrix,uv=new T.Vector2()
  for(const t of [m.map,m.normalMap,m.metalnessMap,m.emissiveMap])t?.updateMatrix()
  for(let i=0;i<at.position.count;i++){
   p.position.push(...v.fromBufferAttribute(at.position,i).applyMatrix4(M).toArray())
   p.normal.push(...(at.normal?v.fromBufferAttribute(at.normal,i).applyMatrix3(n3).normalize():v.set(0,1,0)).toArray())
   if(at.uv){uv.fromBufferAttribute(at.uv,i);if(uvm)uv.applyMatrix3(uvm)}else uv.set(0,0)
   p.uv.push(uv.x,uv.y)
   if(p.colours)p.color.push(at.color.getX(i),at.color.getY(i),at.color.getZ(i))
   if(p.tangents){v.fromBufferAttribute(at.tangent,i).transformDirection(M);p.tangent.push(v.x,v.y,v.z,at.tangent.getW(i)*(flip?-1:1))}
  }
  const idx=g.index,count=idx?idx.count:at.position.count,get=k=>base+(idx?idx.getX(k):k)
  for(let i=0;i<count;i+=3)flip?p.index.push(get(i),get(i+2),get(i+1)):p.index.push(get(i),get(i+1),get(i+2))
 })
 return [...parts.values()]
}

// Draws the car from 73 directions into a depth buffer and keeps only what can be seen. opaque(part) says
// whether a part hides what is behind it. Returns the covered pixels per part.
function look(parts,opaque,skip){
 const box=new T.Box3();for(const p of parts)for(let i=0;i<p.position.length;i+=3)box.expandByPoint(new T.Vector3().fromArray(p.position,i))
 const centre=box.getCenter(new T.Vector3()),radius=box.getSize(new T.Vector3()).length()/2,k=size/2/radius
 const seen=parts.map(p=>new Uint8Array(p.index.length/3)),area=parts.map(()=>0)
 const views=[[0,89]]
 for(const e of [-5,4,24])for(let a=0;a<360;a+=15)views.push([a,e])
 const depth=new Float32Array(size*size),who=new Int32Array(size*size),part=new Int16Array(size*size)
 for(const [a,e] of views){
  const ar=a*Math.PI/180,er=e*Math.PI/180
  const f=new T.Vector3(Math.sin(ar)*Math.cos(er),Math.sin(er),Math.cos(ar)*Math.cos(er)),r=new T.Vector3().crossVectors(new T.Vector3(0,1,0),f).normalize(),u=new T.Vector3().crossVectors(f,r)
  depth.fill(-1e9);who.fill(-1)
  const projected=parts.map(p=>{
   const s=new Float32Array(p.position.length)
   for(let i=0;i<s.length;i+=3){const x=p.position[i]-centre.x,y=p.position[i+1]-centre.y,z=p.position[i+2]-centre.z
    s[i]=(x*r.x+y*r.y+z*r.z)*k+size/2;s[i+1]=(x*u.x+y*u.y+z*u.z)*k+size/2;s[i+2]=x*f.x+y*f.y+z*f.z}
   return s})
  const raster=(write)=>parts.forEach((p,pi)=>{
   if(skip?.(p)||opaque(p)!==write)return
   const s=projected[pi],two=p.m.side!==T.FrontSide
   for(let t=0;t<p.index.length;t+=3){
    const A=p.index[t]*3,B=p.index[t+1]*3,C=p.index[t+2]*3
    const ax=s[A],ay=s[A+1],bx=s[B],by=s[B+1],cx=s[C],cy=s[C+1],d=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax)
    if(d<=0&&!two||d===0)continue
    const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(size-1,Math.floor(Math.max(ax,bx,cx)-.5)),y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(size-1,Math.floor(Math.max(ay,by,cy)-.5))
    let hit=false
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
     const px=x+.5,py=y+.5,w1=((px-ax)*(cy-ay)-(py-ay)*(cx-ax))/d,w2=((bx-ax)*(py-ay)-(by-ay)*(px-ax))/d
     if(w1<0||w2<0||w1+w2>1)continue
     hit=true
     const z=s[A+2]+(s[B+2]-s[A+2])*w1+(s[C+2]-s[A+2])*w2,q=y*size+x
     if(write){if(z>depth[q]){depth[q]=z;who[q]=t/3;part[q]=pi}}
     else if(z>depth[q]-.002){seen[pi][t/3]=1;area[pi]++}
    }
    // Too small to cover a pixel centre: remember it and test its middle once the depth is complete.
    if(!hit&&write)small.push(pi,t)
   }
  })
  const small=[];raster(true)
  for(let q=0;q<who.length;q++)if(who[q]>=0){seen[part[q]][who[q]]=1;area[part[q]]++}
  for(let i=0;i<small.length;i+=2){
   const p=parts[small[i]],s=projected[small[i]],t=small[i+1];let x=0,y=0,z=0
   for(let j=0;j<3;j++){const A=p.index[t+j]*3;x+=s[A]/3;y+=s[A+1]/3;z+=s[A+2]/3}
   const q=Math.min(size-1,y|0)*size+Math.min(size-1,x|0);if(z>depth[q]-.006)seen[small[i]][t/3]=1
  }
  raster(false)
 }
 const total=area.reduce((a,b)=>a+b,0)
 return {seen,share:area.map(a=>a/total)}
}

const stats=[],jobs=[...cars.entries()].flatMap(([i,c])=>[[i,c,false],...(ownHq.includes(c[0])?[[i,c,true]]:[])])
for(const [i,[id,,,,,,paint],hq] of jobs){
 if(id===heavyCarId||only.length&&!only.includes(id))continue
 const started=Date.now(),bytes=fs.readFileSync(new URL((hq?'fleet-hq/':'fleet/')+id+'.glb',dist))
 const car=prepare((await loader.parseAsync(Uint8Array.from(bytes).buffer,'')).scene,i),maps=await images(id)
 const names=new Set(paint.split('|').filter(Boolean)),parts=collect(car)
 const lampSet=new Set(car.lamps||[]),hubs=car.wheels.map(w=>Object.assign(car.obj.worldToLocal(w.getWorldPosition(new T.Vector3())),{r:w.userData.radius}))
 for(const p of parts){
  p.paint=names.has(p.m.name);p.lamp=lampSet.has(p.m);p.glass=!p.paint&&p.m.transparent&&p.m.depthWrite===false||!p.paint&&p.m.transparent&&p.m.opacity<.98
  p.decal=p.m.transparent&&!p.glass&&!p.paint;p.image=maps.get(p.m.name)?.colour;p.skin=maps.get(p.m.name)?.skin
 }
 // A coating that lets everything through (Chiron) is neither window nor paint.
 for(let k=parts.length;k--;)if(parts[k].m.transparent&&parts[k].m.opacity<.03)parts.splice(k,1)
 const clear=look(parts,p=>!p.glass&&!p.decal)
 parts.forEach((p,k)=>{p.share=clear.share[k]})
 // Real windows, not lamp covers: from far away they become dark solid panels.
 const window=p=>p.glass&&p.share>.02
 const solid=look(parts,p=>!p.decal&&!p.glass||window(p),p=>p.glass&&!window(p)||p.decal&&p.share<.02)
 const doc=new Document().setLogger(new Logger(Logger.Verbosity.ERROR));doc.createBuffer();const scene=doc.createScene()
 const record={id,full:parts.reduce((s,p)=>s+p.index.length/3,0)}
 for(const [n,{budget,errors}] of LEVELS.entries()){
  const far=n===1,groups=[],trim={kind:'trim',position:[],normal:[],color:[],uv:[],index:[]}
  const own=new Set(parts.filter(p=>!p.paint&&!p.lamp&&!p.glass&&p.image&&p.share>(far?.14:.05)).sort((a,b)=>b.share-a.share).slice(0,far?1:3))
  parts.forEach((p,k)=>{
   const visible=(far?solid:clear).seen[k],kept=[]
   for(let t=0;t<visible.length;t++)if(visible[t])kept.push(p.index[3*t],p.index[3*t+1],p.index[3*t+2])
   if(!kept.length)return
   if(p.paint||p.lamp||own.has(p)||p.glass&&!far&&p.share>.012){groups.push({...p,kind:p.paint?'paint':p.lamp?'lamp':p.glass?'glass':'own',index:kept});return}
   if(p.glass&&!window(p)||p.decal&&p.share<.02)return
   // Everything else joins one mesh with a colour per vertex: one draw call instead of dozens.
   const base=trim.position.length/3,used=new Map(),c=p.m.color,e=p.m.emissive
   for(const v of kept){
    if(!used.has(v)){
     used.set(v,base+used.size)
     trim.position.push(...p.position.slice(v*3,v*3+3));trim.normal.push(...p.normal.slice(v*3,v*3+3))
     const s=p.image?sample(p.image,p.uv[v*2],p.uv[v*2+1]):[1,1,1,1],vc=p.colours?p.color.slice(v*3,v*3+3):[1,1,1]
     let rgb=[c.r*s[0]*vc[0],c.g*s[1]*vc[1],c.b*s[2]*vc[2]]
     if(p.glass)rgb=rgb.map(x=>.012+x*Math.min(.5,p.m.opacity)*.25)
     else if(e&&!p.m.emissiveMap)rgb=[rgb[0]+e.r*.5,rgb[1]+e.g*.5,rgb[2]+e.b*.5]
     trim.color.push(...rgb.map(x=>Math.min(1,x)))
     // In place of texture coordinates: how metallic and how rough this spot is.
     const q=p.skin?sample(p.skin,p.uv[v*2],p.uv[v*2+1]):[1,1,1]
     trim.uv.push(...(p.glass?[.2,.12]:[(p.m.metalness??0)*q[2],(p.m.roughness??.6)*q[1]]))
    }
    trim.index.push(used.get(v))
   }
   // The joined mesh is one-sided: wheel pieces of two-sided parts are turned to face out of the car.
   if(looseWheels.includes(id)&&p.m.side!==T.FrontSide)for(let t=trim.index.length-kept.length;t<trim.index.length;t+=3){
    const at=j=>new T.Vector3().fromArray(trim.position,trim.index[t+j]*3),A=at(0),B=at(1),C=at(2),h=hubs.find(h=>Math.abs(A.x-h.x)<.3&&Math.hypot(A.y-h.y,A.z-h.z)<h.r*1.03)
    if(!h)continue
    const face=B.sub(A).cross(C.sub(A)).normalize()
    if(Math.abs(face.x)<.5)continue
    if(face.x*h.x<0){[trim.index[t+1],trim.index[t+2]]=[trim.index[t+2],trim.index[t+1]];face.negate()}
    for(let j=0;j<3;j++){const v=trim.index[t+j]*3;if(new T.Vector3().fromArray(trim.normal,v).dot(face)<0)for(let i=0;i<3;i++)trim.normal[v+i]*=-1}
   }
  })
  if(trim.index.length)groups.push(trim)
  // Weld, then simplify all groups with the same allowed shift so no part looks rougher than another.
  for(const g of groups){
   const fields=[['position',3],['normal',3],...(g.kind==='trim'?[['color',3],['uv',2]]:[['uv',2],...(g.tangents?[['tangent',4]]:[]),...(g.colours?[['color',3]]:[])])]
   const ids=new Map(),out=Object.fromEntries(fields.map(([f])=>[f,[]])),index=[]
   for(const v of g.index){
    let key='';for(const [f,s] of fields)for(let j=0;j<s;j++)key+=Math.round(g[f][v*s+j]*(f==='position'?2000:f==='uv'?2048:f==='color'?24:12))+','
    if(!ids.has(key)){ids.set(key,ids.size);for(const [f,s] of fields)for(let j=0;j<s;j++)out[f].push(g[f][v*s+j])}
    index.push(ids.get(key))
   }
   g.fields=fields;g.data=out;g.welded=new Uint32Array(index)
  }
  let result,error
  for(error of errors){
   result=groups.map(g=>{
    const pos=new Float32Array(g.data.position),count=pos.length/3,livery=g.kind==='own'||g.kind==='paint'&&g.image
    const extra=g.kind==='trim'?['color',3]:['uv',2],attr=new Float32Array(count*(3+extra[1]))
    for(let v=0;v<count;v++){for(let j=0;j<3;j++)attr[v*(3+extra[1])+j]=g.data.normal[v*3+j];for(let j=0;j<extra[1];j++)attr[v*(3+extra[1])+3+j]=g.data[extra[0]][v*extra[1]+j]}
    const w=far?.012:.02,weights=[w,w,w,...Array(extra[1]).fill(g.kind==='trim'?.03:livery?.5:0)]
    const simplify=(index,gentle)=>index.length?MeshoptSimplifier.simplifyWithAttributes(index,pos,3,attr,3+extra[1],weights,null,0,gentle?Math.min(error,far?.03:g.kind==='lamp'?.008:.014):error,['ErrorAbsolute',...(gentle?[]:['Prune']),'Permissive'])[0]:index
    if(g.kind==='lamp'||!looseWheels.includes(id))return simplify(g.welded,g.kind==='lamp')
    const wheel=[],rest=[]
    for(let t=0;t<g.welded.length;t+=3){const tri=g.welded.slice(t,t+3);(hubs.some(h=>[...tri].every(v=>Math.abs(pos[v*3]-h.x)<.3&&Math.hypot(pos[v*3+1]-h.y,pos[v*3+2]-h.z)<h.r*1.03))?wheel:rest).push(...tri)}
    return new Uint32Array([...simplify(new Uint32Array(wheel),true),...simplify(new Uint32Array(rest),false)])
   })
   if(result.reduce((s,r)=>s+r.length/3,0)<=budget+(looseWheels.includes(id)?far?800:4000:0))break
  }
  const mesh=doc.createMesh('lod'+(n+1)),count=result.reduce((s,r)=>s+r.length/3,0)
  groups.forEach((g,k)=>{
   if(!result[k].length)return
   const map=new Map(),index=[];for(const v of result[k]){if(!map.has(v))map.set(v,map.size);index.push(map.get(v))}
   const prim=doc.createPrimitive().setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint16Array(index)).setBuffer(doc.getRoot().listBuffers()[0]))
   for(const [f,s] of g.fields){
    const a=new Float32Array(map.size*s);for(const [from,to] of map)for(let j=0;j<s;j++)a[to*s+j]=g.data[f][from*s+j]
    prim.setAttribute({position:'POSITION',normal:'NORMAL',uv:'TEXCOORD_0',color:'COLOR_0',tangent:'TANGENT'}[f],doc.createAccessor().setType(['','SCALAR','VEC2','VEC3','VEC4'][s]).setArray(a).setBuffer(doc.getRoot().listBuffers()[0]))
   }
   const m=g.m,mat=doc.createMaterial(g.kind==='trim'?'lod-trim':m.name).setExtras({kind:g.kind})
   if(m){
    // Only used when the loaded car has no material of this name.
    let mean=[1,1,1];if(g.image){mean=[0,0,0];for(let q=0;q<g.image.px.length;q+=4)for(let j=0;j<3;j++)mean[j]+=g.image.px[q+j]*4/g.image.px.length}
    mat.setBaseColorFactor([m.color.r*mean[0],m.color.g*mean[1],m.color.b*mean[2],m.opacity]).setMetallicFactor(m.metalness??0).setRoughnessFactor(m.roughness??.6).setAlphaMode(m.transparent?'BLEND':'OPAQUE').setDoubleSided(m.side!==T.FrontSide)
   }
   prim.setMaterial(mat);mesh.addPrimitive(prim)
  })
  scene.addChild(doc.createNode('lod'+(n+1)).setMesh(mesh))
  record['lod'+(n+1)]={tris:count,draws:result.filter(r=>r.length).length,mm:error*1000,kinds:groups.map((g,k)=>g.kind[0]+result[k].length/3).join(' ')}
 }
 await doc.transform(meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:14,quantizeNormal:8,quantizeTexcoord:13,quantizeColor:8}))
 fs.mkdirSync(new URL('fleet-lod/',dist),{recursive:true})
 const glb=await io.writeBinary(doc);fs.writeFileSync(new URL('fleet-lod/'+id+(hq?'-hq':'')+'.glb',dist),glb)
 record.kb=Math.round(glb.length/1024);stats.push(record)
 console.log(id.padEnd(34),String(record.full).padStart(7),'->',JSON.stringify(record.lod1),JSON.stringify(record.lod2),record.kb+' KB',((Date.now()-started)/1000).toFixed(0)+'s')
}
console.log(stats.length,'cars,',stats.reduce((s,r)=>s+r.kb,0),'KB')
