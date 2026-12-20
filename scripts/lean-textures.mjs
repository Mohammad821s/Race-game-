// Half-size pictures for the tiers Performance and Balanced: the same models with every picture at half its width and height.
//   node scripts/lean-textures.mjs            writes dist/lean/flora and dist/lean/tour anew (run it when one of the models changes)
// A graphics card keeps smaller copies of every picture and reads those whenever a thing is small on the screen. These files leave out
// only the biggest copy: the next one is made here just as the card makes it (2x2 boxes, colours averaged as light, colour and alpha
// each on its own), so what is drawn from the smaller copies stays the same. The full files are not touched; High and Ultra use them.
// Tools: sharp, in the folder named by CAR_TOOLS.
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {openGlb,writeGlb,pictures} from './pack-textures.mjs'
const DIST=fileURLToPath(new URL('../dist/',import.meta.url)),sharp=createRequire(path.join(process.env.CAR_TOOLS||'D:/Projects/_lod-tools','x.js'))('sharp')
// Only models whose pictures are plain; packed ones take little already.
export const lean=()=>[...fs.readdirSync(DIST+'flora').filter(f=>f.endsWith('.glb')).map(f=>'flora/'+f),
 ...['namaqualand_boulder_02','namaqualand_boulder_03','namaqualand_boulder_04','arabian-palace','sk_stand'].map(n=>'tour/'+n+'.glb')]
const light=Float64Array.from({length:256},(_,i)=>{const v=i/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}),code=v=>Math.round(255*(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055))
async function half(bytes,mime,colour){
 const {data,info:{width:w,height:h,channels:n}}=await sharp(bytes).raw().toBuffer({resolveWithObject:true}),W=w>>1,H=h>>1,out=Buffer.alloc(W*H*n)
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)for(let c=0;c<n;c++){
  const k=(y*2*w+x*2)*n+c,four=[data[k],data[k+n],data[k+w*n],data[k+w*n+n]]
  out[(y*W+x)*n+c]=colour&&c<3?code(four.reduce((s,v)=>s+light[v],0)/4):Math.round(four.reduce((s,v)=>s+v,0)/4)
 }
 const s=sharp(out,{raw:{width:W,height:H,channels:n}})
 return mime==='image/jpeg'?s.jpeg({quality:92,chromaSubsampling:'4:4:4'}).toBuffer():s.webp({quality:90,alphaQuality:100,exact:true,smartSubsample:true,effort:6}).toBuffer()
}
const image=({json,bin},i)=>{const v=json.bufferViews[json.images[i].bufferView];return bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength)}
const wide=async(glb,m)=>{const t=glb.json.textures[m.pbrMetallicRoughness.baseColorTexture.index];return (await sharp(image(glb,t.extensions?.EXT_texture_webp?.source??t.source)).metadata()).width}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){
 let a=0,b=0
 for(const f of lean()){
  const glb=openGlb(DIST+f),swap=new Map()
  // The width the leaves' edges were measured for (flora.js).
  if(f.startsWith('flora/'))for(const m of glb.json.materials)m.extras={...m.extras,atlas:await wide(glb,m)}
  for(const q of pictures(f,glb.json)){
   const bytes=image(glb,q.i),m=await sharp(bytes).metadata()
   if(Math.max(m.width,m.height)<512||Math.min(m.width,m.height)<32)continue
   // The rocks are a few metres of stone drawn forty metres wide: their grain needs every pixel. Only how rough they are does not show.
   if(/boulder/.test(f)&&(process.env.ROCK==='B'?q.uses.has('colour'):q.uses.has('colour')||q.uses.has('normal')))continue
   // The steel of the grandstand stands right beside the road: only how rough it is comes small.
   if(/sk_stand/.test(f)&&!q.uses.has('surface'))continue
   // A plant keeps its bark in the place for glowing pictures (flora.js).
   swap.set(q.i,{data:await half(bytes,q.mime,q.uses.has('colour')||q.uses.has('glow'))})
  }
  const to=DIST+'lean/'+f;fs.mkdirSync(path.dirname(to),{recursive:true});writeGlb(to,glb,swap)
  const p=fs.statSync(DIST+f).size,q=fs.statSync(to).size;a+=p;b+=q;console.log(f.padEnd(40),swap.size+' pictures',Math.round(p/1024)+' -> '+Math.round(q/1024)+' KB')
 }
 // The land of each track (four square pictures in a column). The advertising on the barriers stays whole: the car passes within a metre of it.
 for(const f of fs.readdirSync(DIST+'ground').map(f=>'ground/'+f)){
  const bytes=fs.readFileSync(DIST+f),to=DIST+'lean/'+f;fs.mkdirSync(path.dirname(to),{recursive:true})
  fs.writeFileSync(to,await half(bytes,'image/webp',true));const q=fs.statSync(to).size;a+=bytes.length;b+=q;console.log(f.padEnd(40),Math.round(bytes.length/1024)+' -> '+Math.round(q/1024)+' KB')
 }
 console.log(Math.round(a/1024)+' -> '+Math.round(b/1024)+' KB')
}
