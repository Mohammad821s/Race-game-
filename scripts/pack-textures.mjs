// Packs the pictures inside models for the graphics card (KTX2): same size in pixels, 4 to 8 times less memory, smaller copies
// included. Nothing else in the file changes, not one byte of the geometry, so wheels, seats and lamps keep their measured places.
//   node scripts/pack-textures.mjs check            every model the game loads must be packed (exits with 1 if not)
//   node scripts/pack-textures.mjs fleet tour/x.glb folders or files under dist; already packed pictures are left alone
// Each picture is tried small first (ETC1S). Where that can be told from the original it gets the fine kind (UASTC).
// Tools as for car-build.mjs, in the folder named by CAR_TOOLS: sharp, ktx2-encoder (MIT, Basis Universal, Apache-2.0).
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'
import {fork} from 'node:child_process'
import {createRequire} from 'node:module'
import {fileURLToPath,pathToFileURL} from 'node:url'
const TOOLS=process.env.CAR_TOOLS||'D:/Projects/_lod-tools',DIST=fileURLToPath(new URL('../dist/',import.meta.url)),CACHE=path.join(TOOLS,'ktx-cache')
const VERSION=8
// Folders with models, and the ones that stay as they are, each with its reason.
// Not flora: its files went back to plain pictures in v16.39, so that an old flora.js left in a phone's store can still read them.
export const folders=['fleet','fleet-hq','tour','.']
export const kept={
 'fleet/helm-f1.glb':'has no pictures',
 // v16.39: packed, the rock of the mountains was past the picture limits on Red Canyon and Glacier Peak, and the files five times as big.
 'tour/namaqualand_boulder_02.glb':'grain','tour/namaqualand_boulder_03.glb':'grain','tour/namaqualand_boulder_04.glb':'grain',
 'tour/arabian-palace.glb':'glint on the domes at night','tour/sk_stand.glb':'grain'
}
// Pictures the game's own code reads or repaints pixel by pixel.
const read=[['bugatti-bolide',/_Wheel1A_/,'vehicles.js repaints the rims']]
// Formula cars with one small colour picture: their halo stands half a metre from the eyes in Cockpit, and packing puts a faint pink edge on it.
const close=/^(mclaren-mcl60-f1|aston-martin-f1-amr23)$/

// ---- a GLB taken apart and put together again --------------------------------------------------------------------------------
export function openGlb(file){
 const b=fs.readFileSync(file);let at=12,json,bin=Buffer.alloc(0)
 while(at<b.length){const n=b.readUInt32LE(at),t=b.readUInt32LE(at+4),d=b.subarray(at+8,at+8+n);if(t===0x4E4F534A)json=JSON.parse(d.toString('utf8'));else if(t===0x004E4942)bin=d;at+=8+n}
 return {json,bin}
}
// swap: Map of image number to {data,mime}. Every other byte range is copied as it is.
export function writeGlb(file,{json,bin},swap){
 const own=new Map([...swap].map(([i,q])=>[json.images[i].bufferView,q])),ranges=[]
 json.bufferViews.forEach((v,i)=>{const e=v.extensions?.EXT_meshopt_compression
  if(e&&(e.buffer??0)===0)ranges.push([e,own.get(i)]);if((v.buffer??0)===0&&!(e&&json.buffers[v.buffer]?.extensions?.EXT_meshopt_compression?.fallback))ranges.push([v,own.get(i)])})
 // Views that share bytes keep sharing them.
 const placed=new Map(),out=[];let size=0
 for(const [v,q] of ranges.sort((a,b)=>(a[0].byteOffset||0)-(b[0].byteOffset||0))){
  const from=v.byteOffset||0,key=q?'new'+json.bufferViews.indexOf(v):from+':'+v.byteLength,data=q?Buffer.from(q.data):bin.subarray(from,from+v.byteLength)
  if(!placed.has(key)){const pad=(8-size%8)%8;if(pad){out.push(Buffer.alloc(pad));size+=pad}placed.set(key,size);out.push(data);size+=data.length}
  v.byteOffset=placed.get(key);v.byteLength=data.length
 }
 const pad=(4-size%4)%4;if(pad){out.push(Buffer.alloc(pad));size+=pad}
 json.buffers[0].byteLength=size
 const text=Buffer.from(JSON.stringify(json)),tail=Buffer.alloc((4-text.length%4)%4,32),head=Buffer.alloc(20),mid=Buffer.alloc(8),n=text.length+tail.length
 head.write('glTF',0);head.writeUInt32LE(2,4);head.writeUInt32LE(28+n+size,8);head.writeUInt32LE(n,12);head.writeUInt32LE(0x4E4F534A,16);mid.writeUInt32LE(size,0);mid.writeUInt32LE(0x004E4942,4)
 fs.writeFileSync(file,Buffer.concat([head,text,tail,mid,...out]))
}
// What each picture is for, and what may be done with it.
export function pictures(f,json){
 const list=(json.images||[]).map((q,i)=>({i,uses:new Set(),alpha:false,keep:'',mime:q.mimeType}))
 const source=t=>{const x=json.textures[t],e=x.extensions||{};return e.KHR_texture_basisu?.source??e.EXT_texture_webp?.source??x.source}
 for(const m of json.materials||[]){const p=m.pbrMetallicRoughness||{},e=m.extensions||{}
  const put=(t,use)=>{if(!t)return;const q=list[source(t.index)];if(!q)return;q.uses.add(use);if(use==='strength')q.alpha=true;else if(use==='colour'&&(m.alphaMode||'OPAQUE')!=='OPAQUE')q.alpha=true
   for(const [car,name,why] of read)if(id(f)===car&&name.test(m.name||''))q.keep=why
   if(use==='colour'&&close.test(id(f)))q.keep='close to the eyes'
   // Leaves are cut out along the picture's edge. Any packing moves that edge by a pixel here and there, so they stay plain.
   if(q.alpha&&!f.startsWith('fleet')&&(f.startsWith('flora')||m.alphaMode==='MASK'))q.keep='leaves'}
  put(p.baseColorTexture,'colour');put(p.metallicRoughnessTexture,'surface');put(m.normalTexture,'normal');put(m.occlusionTexture,'shade');put(m.emissiveTexture,'glow')
  put(e.KHR_materials_pbrSpecularGlossiness?.diffuseTexture,'colour')
  put(e.KHR_materials_clearcoat?.clearcoatTexture,'surface');put(e.KHR_materials_clearcoat?.clearcoatRoughnessTexture,'surface');put(e.KHR_materials_clearcoat?.clearcoatNormalTexture,'normal')
  put(e.KHR_materials_specular?.specularTexture,'strength');put(e.KHR_materials_specular?.specularColorTexture,'colour');put(e.KHR_materials_transmission?.transmissionTexture,'surface')
 }
 return list
}

// ---- one picture --------------------------------------------------------------------------------------------------------------
let tools
async function kit(){
 if(tools)return tools
 const need=createRequire(path.join(TOOLS,'x.js')),sharp=need('sharp'),at=f=>import(pathToFileURL(path.join(TOOLS,'node_modules/ktx2-encoder/dist',f)).href)
 const {encodeWithModule}=await at('encodeCore.js'),basis=await (await at('basis/basis_encoder.js')).default();basis.initializeBasis()
 // The smaller copies of each picture are made the way a graphics card makes them (2x2 boxes, averaged as light, normals as they
 // come), so nothing far away looks sharper or thinner than it did.
 const encodeToKTX2=(bytes,o)=>encodeWithModule({BasisEncoder:function(){
  const e=new basis.BasisEncoder(),encode=e.encode.bind(e)
  e.encode=out=>{e.setMipFilter('box');e.setMipScale(1);e.setMipSRGB(!!o.isPerceptual);e.setMipRenormalize(false);e.setMipWrapping(true);e.setMipSmallestDimension(1);return encode(out)}
  return e}},bytes,o)
 // Read back with the very transcoder the game uses.
 const BASIS=new Function('require','__dirname','__filename',fs.readFileSync(DIST+'basis/basis_transcoder.js','utf8')+';return BASIS')(need,DIST,''),M=await BASIS({wasmBinary:fs.readFileSync(DIST+'basis/basis_transcoder.wasm')});M.initializeBasis()
 const back=(data,level=0)=>{const f=new M.KTX2File(new Uint8Array(data));try{if(!f.isValid()||!f.startTranscoding())throw Error('unreadable');const d=new Uint8Array(f.getImageTranscodedSizeInBytes(level,0,0,13));if(!f.transcodeImage(d,level,0,0,13,0,-1,-1))throw Error('unreadable');return d}finally{f.close();f.delete()}}
 return tools={sharp,encodeToKTX2,back}
}
// A packed picture unpacked again, for the tools that look at its colours.
export async function pixels(b){return {data:Buffer.from((await kit()).back(b)),width:b.readUInt32LE(20),height:b.readUInt32LE(24)}}
// How far apart, in the channels the material reads: overall, and in the worst hundredth of all 8x8 tiles.
function apart(a,b,w,h,channels,alpha){
 const tiles=[];let all=0,bias=0
 // One tone off by half a step over a whole cabin is a difference too.
 for(const c of channels){let t=0,n=0;for(let i=0;i<a.length;i+=4){const f=c<3&&alpha?a[i+3]/255:1;t+=(a[i+c]-b[i+c])*f;n+=f}bias=Math.max(bias,Math.abs(t/Math.max(1,n)))}
 for(let y=0;y<h;y+=8)for(let x=0;x<w;x+=8){let s=0,n=0
  for(let v=y;v<Math.min(h,y+8);v++)for(let u=x;u<Math.min(w,x+8);u++){const k=(v*w+u)*4,f=alpha?a[k+3]/255:1;for(const c of channels)s+=c===3?(a[k+3]-b[k+3])**2:((a[k+c]-b[k+c])*f)**2;n+=channels.length}
  all+=s/n;tiles.push(s/n)}
 tiles.sort((p,q)=>q-p);return {bias,rms:Math.sqrt(all/tiles.length),worst:Math.sqrt(tiles[Math.floor(tiles.length*.01)])}
}
// Past these the small kind is not good enough. Cars are looked at from a metre away in the garage; scenery never is, and gets more room.
const TONE=.45,LIMIT={colour:[3.4,9],glow:[3.4,9],normal:[2.4,6],surface:[4,10],shade:[6,15],strength:[4,10]}
async function pack(bytes,uses,alpha,room){
 const key=crypto.createHash('sha1').update(bytes).update(JSON.stringify([VERSION,uses,alpha,room])).digest('hex'),at=path.join(CACHE,key)
 const known=()=>({...JSON.parse(fs.readFileSync(at+'.json')),data:fs.readFileSync(at+'.ktx2')})
 if(fs.existsSync(at+'.json')&&JSON.parse(fs.readFileSync(at+'.json')).bias!==undefined)return known()
 const {sharp,encodeToKTX2,back}=await kit();let {data,info:{width:w,height:h}}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true})
 data=new Uint8Array(data);let clear=false;if(alpha)for(let i=3;i<data.length;i+=4)if(data[i]<255){clear=true;break}
 if(!clear)for(let i=3;i<data.length;i+=4)data[i]=255
 const colour=uses.includes('colour')||uses.includes('glow'),normal=uses.includes('normal')&&!colour,was=w+'x'+h
 const mean=[0,1,2].map(c=>{let t=0;for(let i=c;i<data.length;i+=4)t+=data[i];return +(t*4/data.length).toFixed(1)})
 // One flat tone needs no more than one tile: the same picture at any size.
 let flat=true;for(let i=4;i<data.length&&flat;i++)if(data[i]!==data[i%4])flat=false
 if(flat){w=h=4;data=data.slice(0,64)}
 const channels=[...(colour||normal?[0,1,2]:[...(uses.includes('shade')?[0]:[]),...(uses.includes('surface')?[1,2]:[])]),...(clear||uses.includes('strength')?[3]:[])]
 const run=o=>encodeToKTX2(new Uint8Array(1),{imageDecoder:async()=>({width:w,height:h,data}),generateMipmap:true,isNormalMap:normal,isPerceptual:colour,isSetKTX2SRGBTransferFunc:colour,...o})
 let best,kind,d
 // From before the tone was checked: kept when it passes.
 if(fs.existsSync(at+'.json')){const old=known(),{data:bytes,...note}=old,tone=apart(data,back(bytes),w,h,channels,clear).bias;if(tone<=TONE*room||old.kind==='fine0'){fs.writeFileSync(at+'.json',JSON.stringify({...note,bias:+tone.toFixed(2)}));return known()}}
 const ok=(q,k=room)=>q.bias<=TONE*room&&uses.every(u=>q.rms<=LIMIT[u][0]*k&&q.worst<=LIMIT[u][1]*k)
 // The lowest setting that passes.
 for(const q of flat?[255]:[110,180,255]){best=await run({isUASTC:false,qualityLevel:q,compressionLevel:2});d=apart(data,back(best),w,h,channels,clear);kind='small'+q;if(ok(d))break}
 const first=d
 if(!flat&&!ok(d)){
  // The fine kind, first with its file squeezed, then as it is.
  for(const rdo of [3,2,1,.4,0]){best=await run({isUASTC:true,uastcLDRQualityLevel:2,needSupercompression:true,...(rdo?{enableRDO:true,rdoQualityLevel:rdo}:{})});d=apart(data,back(best),w,h,channels,clear);kind='fine'+rdo;if(ok(d,room*.8))break}
 }
 const note={kind,mean,was,now:w+'x'+h,uses,clear,bias:+d.bias.toFixed(2),rms:+d.rms.toFixed(2),worst:+d.worst.toFixed(2),small:[+first.rms.toFixed(2),+first.worst.toFixed(2)],from:bytes.length,to:best.length,gpu:Math.round(w*h*4/3*(kind.startsWith('small')&&!clear?.5:1))}
 fs.mkdirSync(CACHE,{recursive:true});fs.writeFileSync(at+'.ktx2',best);fs.writeFileSync(at+'.json',JSON.stringify(note));return {...note,data:best}
}

// ---- files --------------------------------------------------------------------------------------------------------------------
const id=f=>path.basename(f,'.glb'),bytesOf=({json,bin},q)=>{const v=json.bufferViews[json.images[q.i].bufferView];return bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength)}
const isPacked=q=>q.mime==='image/ktx2'
const models=wanted=>wanted.flatMap(p=>{const at=DIST+p;return fs.statSync(at).isDirectory()?fs.readdirSync(at).filter(f=>f.endsWith('.glb')).map(f=>p==='.'?f:p+'/'+f):[p]}).filter(f=>!kept[f])
export function unpacked(){
 const bad=[]
 for(const f of models(folders)){const {json}=openGlb(DIST+f);for(const q of pictures(f,json))if(!isPacked(q)&&!q.keep)bad.push(f+' picture '+q.i+' ('+[...q.uses].join()+')')}
 return bad
}
export async function packFile(f){
 const glb=openGlb(DIST+f),{json}=glb,list=pictures(f,json),swap=new Map(),notes=[],before=fs.statSync(DIST+f).size
 for(const q of list){if(isPacked(q)||q.keep)continue
  const r=await pack(bytesOf(glb,q),[...(q.uses.size?q.uses:['colour'])].sort(),q.alpha,f.startsWith('fleet')?.65:/driver/.test(f)?.35:f.startsWith('flora')?1:/sk_(?!warehouse|stand)/.test(f)?2.4:1);swap.set(q.i,r);const {data,...n}=r;notes.push({f,i:q.i,...n})}
 if(!swap.size)return {f,notes}
 for(const [i] of swap){json.images[i].mimeType='image/ktx2'}
 // drivers.js colours its far figures by the mean tone of these.
 if(/driver_/.test(f))for(const m of json.materials){const t=m.pbrMetallicRoughness?.baseColorTexture;if(!t)continue;const x=json.textures[t.index],r=swap.get(x.extensions?.EXT_texture_webp?.source??x.source);if(r)(m.extras||={}).mean=r.mean}
 let left=false
 for(const t of json.textures){const e=t.extensions||={},s=e.KHR_texture_basisu?.source??e.EXT_texture_webp?.source??t.source
  if(json.images[s].mimeType==='image/ktx2'){delete t.source;delete e.EXT_texture_webp;e.KHR_texture_basisu={source:s}}else{if(e.EXT_texture_webp)left=true;if(!Object.keys(e).length)delete t.extensions}}
 for(const k of ['extensionsUsed','extensionsRequired']){const s=new Set(json[k]||[]);if(!left)s.delete('EXT_texture_webp');s.add('KHR_texture_basisu');json[k]=[...s]}
 writeGlb(DIST+f,glb,swap);return {f,notes,before,after:fs.statSync(DIST+f).size}
}
if(process.argv[2]==='--worker'){process.on('message',async f=>{try{process.send(await packFile(f))}catch(e){process.send({f,error:e.stack})}});process.send({ready:true})}
else if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const wanted=process.argv.slice(2)
 if(wanted[0]==='check'){const bad=unpacked();if(bad.length){console.log(bad.join('\n'));console.log(bad.length+' pictures are not packed: node scripts/pack-textures.mjs <file>');process.exitCode=1}else console.log('Every model picture is packed')}
 else{
  const todo=models(wanted).sort((a,b)=>fs.statSync(DIST+b).size-fs.statSync(DIST+a).size),all=[];let open=0
  await new Promise(done=>{for(let i=0;i<Math.min(todo.length,+(process.env.JOBS||Math.max(1,os.cpus().length-3)));i++){open++;const w=fork(fileURLToPath(import.meta.url),['--worker'],{stdio:['ignore','ignore','inherit','ipc']})
   w.on('message',r=>{if(r.error)console.log('FAIL',r.f,r.error);else if(r.f){all.push(...r.notes);console.log(r.f.padEnd(44),r.notes.length+' pictures',r.before?`${Math.round(r.before/1024)} -> ${Math.round(r.after/1024)} KB`:'nothing to do',r.notes.map(n=>n.kind[0]).join(''))}
    const f=todo.shift();if(f)w.send(f);else{w.kill();if(!--open)done()}})}})
  const sum=k=>all.reduce((s,n)=>s+n[k],0)/1048576,px=all.reduce((s,n)=>{const [w,h]=n.was.split('x');return s+w*h*16/3},0)/1048576
  console.log(`${all.length} pictures: memory ${px.toFixed(0)} -> ${sum('gpu').toFixed(0)} MB, files ${sum('from').toFixed(0)} -> ${sum('to').toFixed(0)} MB`)
  if(process.env.NOTES)fs.writeFileSync(process.env.NOTES,JSON.stringify(all,null,1))
 }
}
