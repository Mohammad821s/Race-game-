// Measures a car built by scripts/car-build.mjs in the game's own car space (metres, forward -z, left -x) and
// writes its wheels into dist/axles.js and its steering wheel into dist/helms.js, both models.
//   node scripts/measure-car.mjs <car id> [write] [--tyre=material] [--grip=material] [--reach=0.15] [--radius=0.2] [--rake=10] [--flat=1]
// tyre: the material of the tyres. grip: the material the hands hold. reach: half the distance between the hands.
// Cars built any other way have no wheel0..3 and helm nodes: measure those by hand and say so in docs/adding-a-car.md.
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import * as T from 'three'
const R=fileURLToPath(new URL('../dist/',import.meta.url)),args=process.argv.slice(2),id=args[0],write=args.includes('write'),arg=k=>args.find(a=>a.startsWith('--'+k+'='))?.split('=')[1]
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
const {prepare}=await import('../dist/vehicles.js'),{cars}=await import('../dist/cars.js'),{GLTFLoader}=await import('../dist/GLTFLoader.js'),{MeshoptDecoder}=await import('../dist/meshopt_decoder.module.js'),{axles}=await import('../dist/axles.js')
await MeshoptDecoder.ready
const i=cars.findIndex(c=>c[0]===id);if(i<0)throw Error('not in cars.js: '+id)
const blank={load(u,done){const t=new T.Texture({width:1,height:1});queueMicrotask(()=>done(t));return t},detectSupport(){return this}}
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(blank),tyreName=new RegExp(arg('tyre')||'tyre','i'),gripName=new RegExp(arg('grip')||'grip|alcantara|helm','i')
axles[id]={}
const ax=[],he=[],f=(v,n=3)=>+v.toFixed(n)
for(const dir of ['fleet','fleet-hq']){
 const b=fs.readFileSync(R+dir+'/'+id+'.glb'),g=await loader.parseAsync(Uint8Array.from(b).buffer,'')
 let key;const warn=console.warn;console.warn=(...a)=>{if(/wheel geometry/.test(a[0]))key=a[2]};const car=prepare(g.scene,i);console.warn=warn
 const meshes=[];car.obj.updateMatrixWorld(true);car.obj.traverse(o=>{if(o.isMesh)meshes.push(o)})
 const pts=o=>{const a=[],p=o.geometry.attributes.position;for(let j=0;j<p.count;j++)a.push(new T.Vector3().fromBufferAttribute(p,j).applyMatrix4(o.matrixWorld));return a}
 const of=k=>meshes.map((o,n)=>o.name.startsWith(k+'_')?n:-1).filter(n=>n>=0),all=new T.Box3().setFromObject(car.obj,true),size=all.getSize(new T.Vector3())
 console.log(dir,key,meshes.length,'meshes, car',size.toArray().map(v=>f(v)).join(' x '))
 const rows=[]
 for(let k=0;k<4;k++){const parts=of('wheel'+k),P=parts.filter(n=>tyreName.test(meshes[n].material.name)).flatMap(n=>pts(meshes[n]));if(!P.length)throw Error('no tyre on wheel'+k)
  const B=new T.Box3().setFromPoints(P),c=B.getCenter(new T.Vector3());let ext=0;for(const n of parts)for(const p of pts(meshes[n]))ext=Math.max(ext,Math.abs(p.x-c.x))
  rows.push([c.x,c.y,c.z,1,0,0,(B.max.y-B.min.y)/2,B.max.x-B.min.x,ext,parts])}
 rows.sort((a,b)=>Math.sign(a[0])-Math.sign(b[0])||a[2]-b[2]) // left front, left rear, right front, right rear
 for(const r of rows)console.log('  wheel x',f(r[0]),'y',f(r[1]),'z',f(r[2]),'radius',f(r[6]),'width',f(r[7]),'above the road',f((r[1]-r[6])*1000,1)+' mm')
 ax.push(`${key}:[\n${rows.map(r=>'['+r.slice(0,9).map(v=>f(v,6)).join()+','+JSON.stringify(r[9])+'],').join('\n')}\n],`)
 const parts=of('helm');if(!parts.length){console.log('  no steering wheel in this model');continue}
 const P=parts.filter(n=>gripName.test(meshes[n].material.name)).flatMap(n=>pts(meshes[n])),C=new T.Box3().setFromPoints(P).getCenter(new T.Vector3())
 // Rake: the tilt at which the part the hands hold is thinnest.
 const outer=P.filter(p=>Math.abs(p.x-C.x)>.06);let best=[9]
 for(let a=0;a<45;a+=.5){const r=a*Math.PI/180,q=outer.map(p=>(p.y-C.y)*Math.sin(r)+(p.z-C.z)*Math.cos(r)),m=q.reduce((s,v)=>s+v,0)/q.length,v=Math.sqrt(q.reduce((s,x)=>s+(x-m)**2,0)/q.length);if(v<best[0])best=[v,a,m]}
 const rake=Number(arg('rake')??best[1]),r=rake*Math.PI/180,n=new T.Vector3(0,Math.sin(r),Math.cos(r)),up=new T.Vector3(0,Math.cos(r),-Math.sin(r)),c=C.clone().addScaledVector(n,best[2])
 let radius=0,half=0;for(const p of P){const d=p.clone().sub(c);half=Math.max(half,Math.abs(d.x));radius=Math.max(radius,Math.hypot(d.x,d.dot(up)))}
 const reach=Number(arg('reach')??f(half-.017))
 // Where the grip is at that distance: the hands close around the middle of it there.
 const held=P.filter(p=>Math.abs(Math.abs(p.x-c.x)-reach)<.012&&Math.abs(p.clone().sub(c).dot(up))<.05),mid=held.reduce((s,p)=>{const d=p.clone().sub(c);return [s[0]+d.dot(up)/held.length,s[1]+d.dot(n)/held.length]},[0,0])
 const grip=arg('flat')?[0,0]:mid.map(v=>f(v))
 console.log('  helm',c.toArray().map(v=>f(v)).join(),'rake',rake,'(fit '+best[1]+', '+f(best[0]*1000,1)+' mm)','radius',f(radius),'half width',f(half),'hands at',reach,grip.join())
 if(arg('radius'))radius=Number(arg('radius')) // a wheel that is not quite round: its outer edge at the hands
 he.push(`${key}:[${c.toArray().map(v=>f(v)).join()},${rake},${f(radius,5)},[[-${reach},${grip}],[${reach},${grip}]],${JSON.stringify(parts)}],`)
}
if(write)for(const [file,rows] of [['axles',ax],['helms',he]]){if(!rows.length)continue
 const p=R+file+'.js';let s=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n');const a=s.indexOf(`'${id}':{`)
 if(a<0)s=s.replace(new RegExp(`(export const ${file}=\\{\\n[\\s\\S]*?\\n)\\}\\n`),(m,q)=>`${q}'${id}':{\n${rows.join('\n')}\n},\n}\n`)
 else{const e=s.indexOf('\n},',a);s=s.slice(0,a)+`'${id}':{\n`+rows.join('\n')+s.slice(e)}
 fs.writeFileSync(p,s);console.log('wrote',file+'.js')}
