// What a car costs in a race: triangles, draw calls after vehicles.js has merged it, materials, memory of its pictures, size of the file.
//   node scripts/car-weight.mjs            every car against the budgets
// The budgets are used by scripts/car-check.mjs, so a car that is too heavy does not ship. How they were chosen: docs/adding-a-car.md.
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
// The standard model. Ultra may weigh what it did before; it is never chosen by Auto.
export const budget={triangles:200000,draws:60,materials:48,pictures:12,file:5}
export const unit={triangles:'',draws:'',materials:'',pictures:' MB',file:' MB'}
// Cars from before the budgets that weigh more. They may not get heavier than this; a new car gets no line here.
export const heavier={
 'mercedes-w14':{triangles:873600,pictures:341.3,file:63},
 'bmw-m4-csl':{triangles:278270,materials:56},
 'ferrari-laferrari':{triangles:262730},
 'porsche-gt3-rs':{triangles:246786,draws:76,materials:87},
 'mclaren-18-senna':{triangles:235549},
 'mclaren-mcl60-f1':{triangles:222502},
 'bugatti-bolide':{triangles:216739},
 'ferrari-scuderia-f1':{triangles:213914},
 'ford-mustang-shelby':{triangles:207873},
 'pagani-utopia':{pictures:12.4,file:6.6},
 'alphatauri-at04':{pictures:21.3,file:7},
 'ferrari-499p':{pictures:25.8,file:7.6},
 'red-bull-rb19':{pictures:16,file:6.1},
 'aston-martin-db11':{materials:53},
 'mclaren-p1':{draws:89},
 'alpine-a523':{pictures:21.3,file:5.6}
}
const word={triangles:'triangles',draws:'draw calls in a race',materials:'materials',pictures:'of pictures in memory',file:'file'}
// Width, height and bytes in graphics memory, smaller copies included.
function picture(b){
 if(b.readUInt32BE(0)===0xAB4B5458){const w=b.readUInt32LE(20),h=b.readUInt32LE(24),small=b.readUInt32LE(44)===1,samples=(b.readUInt32LE(52)-28)/16;return [w,h,w*h*(small&&samples<2?.5:1)*4/3]}
 let w,h
 if(b.readUInt32BE(0)===0x89504E47){w=b.readUInt32BE(16);h=b.readUInt32BE(20)}
 else if(b.toString('latin1',8,12)==='WEBP'){const k=b.toString('latin1',12,16);if(k==='VP8X'){w=1+b.readUIntLE(24,3);h=1+b.readUIntLE(27,3)}else if(k==='VP8L'){const v=b.readUInt32LE(21);w=1+(v&16383);h=1+(v>>14&16383)}else{w=b.readUInt16LE(26)&16383;h=b.readUInt16LE(28)&16383}}
 else{let i=2;while(i<b.length){const m=b[i+1],n=b.readUInt16BE(i+2);if(m>=0xC0&&m<=0xCF&&![0xC4,0xC8,0xCC].includes(m)){h=b.readUInt16BE(i+5);w=b.readUInt16BE(i+7);break}i+=2+n}}
 return [w,h,w*h*4*4/3]
}
// bytes: the GLB. car: what prepare() made of it. batchCar: from vehicles.js. The car is merged by this and only good for counting then.
export function weigh(bytes,car,batchCar){
 const b=Buffer.from(bytes.buffer??bytes,bytes.byteOffset??0,bytes.byteLength);let at=12,json,bin
 while(at<b.length){const n=b.readUInt32LE(at),t=b.readUInt32LE(at+4),d=b.subarray(at+8,at+8+n);if(t===0x4E4F534A)json=JSON.parse(d.toString());else if(t===0x004E4942)bin=d;at+=8+n}
 let pictures=0;for(const q of json.images||[]){const v=json.bufferViews[q.bufferView];pictures+=picture(bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength))[2]}
 let triangles=0,draws=0;const materials=new Set()
 car.obj.traverse(o=>{if(o.isMesh&&o.material.visible){materials.add(o.material);triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3}})
 batchCar(car)
 car.obj.traverse(o=>{if(o.isMesh&&o.material.visible&&o.layers.isEnabled(0)){let a=o;while(a&&a.visible)a=a.parent;if(!a)draws+=o.material.transparent&&o.material.side===2&&!o.material.forceSinglePass?2:1}})
 return {triangles:Math.round(triangles),draws,materials:materials.size,pictures:+(pictures/1048576).toFixed(1),file:+(b.length/1048576).toFixed(1)}
}
// What is over, in words. [] when the car fits.
export function over(id,w){return Object.keys(budget).filter(k=>w[k]>Math.max(budget[k],heavier[id]?.[k]??0)).map(k=>`too heavy: ${w[k].toLocaleString('en')}${unit[k]} ${word[k]}, allowed ${(heavier[id]?.[k]??budget[k]).toLocaleString('en')}${unit[k]}`)}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 globalThis.self??=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
 const DIST=path.resolve(process.argv[2]||fileURLToPath(new URL('../dist',import.meta.url))),load=f=>import(pathToFileURL(path.join(DIST,f)).href)
 const T=await load('three.module.min.js').catch(()=>import('three')),[{cars,heavyCarId},{prepare,batchCar},{GLTFLoader},{MeshoptDecoder}]=await Promise.all(['cars.js','vehicles.js','GLTFLoader.js','meshopt_decoder.module.js'].map(load))
 const blank={load(u,done){const t=new T.Texture({width:1,height:1});queueMicrotask(()=>done(t));return t},detectSupport(){return this}},loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(blank)
 console.warn=()=>{};const rows=[]
 for(const [i,[id]] of cars.entries()){
  const bytes=id===heavyCarId?Buffer.concat([0,1,2,3].map(n=>fs.readFileSync(path.join(DIST,'fleet/w14/'+n+'.bin')))):fs.readFileSync(path.join(DIST,'fleet/'+id+'.glb'))
  const g=await loader.parseAsync(Uint8Array.from(bytes).buffer,'');rows.push({id,...weigh(bytes,prepare(g.scene,i),batchCar)})
 }
 rows.sort((a,b)=>b.triangles-a.triangles)
 console.log('| Car | triangles | draw calls | materials | pictures MB | file MB |\n|---|---|---|---|---|---|')
 for(const {id,...w} of rows)console.log('| '+id+' | '+Object.keys(budget).map(k=>(w[k]>budget[k]?'**'+w[k].toLocaleString('en')+'**':w[k].toLocaleString('en'))).join(' | ')+' |')
 console.log('\nBudget: '+Object.entries(budget).map(([k,v])=>k+' '+v.toLocaleString('en')+unit[k]).join(', '))
}
