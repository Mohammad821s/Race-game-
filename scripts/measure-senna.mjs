import fs from 'node:fs'
const R='D:/Projects/Race-game-/',D='file:///'+R
const T=await import(D+'node_modules/three/build/three.module.js')
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
const {prepare}=await import(D+'dist/vehicles.js'),{cars}=await import(D+'dist/cars.js'),{GLTFLoader}=await import(D+'dist/GLTFLoader.js'),{MeshoptDecoder}=await import(D+'dist/meshopt_decoder.module.js')
await MeshoptDecoder.ready
const id='mclaren-18-senna',i=cars.findIndex(c=>c[0]===id),loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const {axles}=await import(D+'dist/axles.js');axles[id]={}
const ax=[],he=[]
for(const dir of ['fleet','fleet-hq']){
 const b=fs.readFileSync(R+'dist/'+dir+'/'+id+'.glb'),g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
 let key;const w=console.warn;console.warn=(...a)=>key=a[2];const car=prepare(g.scene,i);console.warn=w
 const meshes=[];car.obj.updateMatrixWorld(true);car.obj.traverse(o=>{if(o.isMesh)meshes.push(o)})
if(process.argv[2]==='list')console.log(meshes.map(o=>o.parent.name+'>'+o.name+'|'+o.material.name).join('\n'))
 const pts=o=>{const a=[],p=o.geometry.attributes.position;for(let j=0;j<p.count;j++)a.push(new T.Vector3().fromBufferAttribute(p,j).applyMatrix4(o.matrixWorld));return a}
 const groupOf=o=>o.name.match(/^(wheel\d|helm|body)/)?.[0]
 const rows=[];for(let k=0;k<4;k++){const parts=meshes.map((o,n)=>groupOf(o)==='wheel'+k?n:-1).filter(n=>n>=0),tyre=meshes[parts.find(n=>/Scene/.test(meshes[n].material.name))]
  const B=new T.Box3().setFromPoints(pts(tyre)),c=B.getCenter(new T.Vector3());let ext=0,r=0;for(const n of parts)for(const p of pts(meshes[n]))ext=Math.max(ext,Math.abs(p.x-c.x))
  r=(B.max.y-B.min.y)/2;rows.push([c.x,c.y,c.z,1,0,0,r,B.max.x-B.min.x,ext,parts])}
 rows.sort((a,b)=>Math.sign(a[0])-Math.sign(b[0])||a[2]-b[2])
 console.log(dir,key,meshes.length,rows.map(r=>r.slice(0,9).map(v=>+v.toFixed(3)).join()))
 ax.push(`${key}:[\n${rows.map(r=>'['+r.slice(0,9).map(v=>+v.toFixed(6)).join()+','+JSON.stringify(r[9])+'],').join('\n')}\n],`)
 const parts=meshes.map((o,n)=>groupOf(o)==='helm'?n:-1).filter(n=>n>=0),P=parts.filter(n=>/alcantara/.test(meshes[n].material.name)).flatMap(n=>pts(meshes[n]))
 const all=parts.flatMap(n=>pts(meshes[n]))
 // rake: the tilt at which the rim is thinnest, over its outer points
 const C=new T.Box3().setFromPoints(P).getCenter(new T.Vector3());const outer=P.filter(p=>Math.hypot(p.x-C.x,p.y-C.y)>.13)
 let best=[9];for(let a=0;a<45;a+=.5){const r=a*Math.PI/180,q=outer.map(p=>(p.y-C.y)*Math.sin(r)+(p.z-C.z)*Math.cos(r)),m=q.reduce((s,v)=>s+v,0)/q.length,v=Math.sqrt(q.reduce((s,x)=>s+(x-m)**2,0)/q.length);if(v<best[0])best=[v,a,m]}
 const r=best[1]*Math.PI/180,n=new T.Vector3(0,Math.sin(r),Math.cos(r)),c=C.clone().addScaledVector(n,best[2]);let R0=0;for(const p of all){const d=p.clone().sub(c);d.addScaledVector(n,-d.dot(n));R0=Math.max(R0,d.length())}
 const X=P.map(p=>Math.abs(p.x-C.x)).reduce((a,b)=>Math.max(a,b));console.log('helm',c.toArray().map(v=>+v.toFixed(3)),'rake',best[1],'spread',best[0].toFixed(4),'radius',R0.toFixed(3),'half width',X.toFixed(3),parts)
 const gx=+(X-.017).toFixed(3);he.push(`${key}:[${c.toArray().map(v=>+v.toFixed(3)).join()},${best[1]},${R0.toFixed(5)},[[-${gx},0,0],[${gx},0,0]],${JSON.stringify(parts)}],`)
}
if(process.argv[2]==='write')for(const [f,rows] of [['axles',ax],['helms',he]]){const p=R+'dist/'+f+'.js';let s=fs.readFileSync(p,'utf8');const a=s.indexOf(`'${id}':{`),e=s.indexOf('\n},',a);s=s.slice(0,a)+`'${id}':{\n`+rows.join('\n')+s.slice(e);fs.writeFileSync(p,s)}
