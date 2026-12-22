// The light versions of all cars in one file and one picture:   node fleetpack.mjs [test] [id,id..]      after fleetlight.mjs
// in:  cars/out/<id>.json and its pictures, cars/plates/plates.png
// out: zone/fleet.bin (as kit.bin: 'KIT1', a table, the points), zone/fleet.0.ktx2 and fleet_s.0.ktx2 (half size), zone/carplates.0.ktx2 (number plates for the full cars).  test: everything into cars/test/ instead, pictures as PNG
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {fill,lin,enc} from './kitlib.mjs'
import {MeshoptEncoder} from 'file:///D:/Projects/_lod-tools/node_modules/meshoptimizer/index.js'
import {FLEET} from './fleetlist.mjs'
import {half} from './fleetfile.mjs'
await MeshoptEncoder.ready
const sharp=createRequire('D:/Projects/_lod-tools/x.js')('sharp'),args=process.argv.slice(2),test=args[0]==='test'&&!!args.shift(),ids=args[0]?.split(',')||FLEET.map(k=>k.id),IN='D:/Projects/_shibuya/cars/out/',FULL='D:/Projects/_shibuya/cars/full/',PLATES='D:/Projects/_shibuya/cars/plates/plates.png',Z=test?'D:/Projects/_shibuya/cars/test/':process.env.OUT||'D:/Projects/_shibuya/wt/dist/zone/',S=2048,GAP=8,PW=256,PH=128
fs.mkdirSync(Z,{recursive:true})
const cars=ids.filter(id=>fs.existsSync(IN+id+'.json')||console.log('missing',id)).map(id=>JSON.parse(fs.readFileSync(IN+id+'.json','utf8')));if(!cars.length)throw Error('no cars')
// ---- pictures side by side: shelves, the highest first
const pages=[],place=(w,h)=>{for(const [n,p]of pages.entries())for(const s of p.shelves)if(h<=s.h&&s.x+w<=S){const at=[n,s.x,s.y];s.x+=w;return at}
 for(const [n,p]of pages.entries())if(p.y+h<=S){p.shelves.push({x:w,y:p.y,h});const at=[n,0,p.y];p.y+=h;return at}
 if(w>S||h>S)throw Error('picture too big '+w+'x'+h);pages.push({y:h,shelves:[{x:w,y:0,h}]});return [pages.length-1,0,0]}
const round=v=>Math.ceil((v+GAP)/4)*4;place(48,round(PH))                    // the first corner is white: plain faces look there.  The number plates beside it
const plateAt=place(round(PW),round(PH)),pics=cars.flatMap(c=>c.pics.map((p,n)=>p&&Object.assign(p,{file:IN+c.id+'_'+n})).filter(Boolean));for(const p of [...pics].sort((a,b)=>b.H-a.H))p.at=place(round(p.W),round(p.H))
const sheet=pages.map(()=>({c:new Float32Array(S*S*3),a:new Float32Array(S*S),m:new Uint8Array(S*S)})),lay=(G,q,a,W,H,x0,y0)=>{for(let y=0;y<H;y++)for(let x=0;x<W;x++){const o=(y0+y)*S+x0+x,i=y*W+x;for(let j=0;j<3;j++)G.c[o*3+j]=lin(q[i*3+j]/255);G.a[o]=a?a[i]/255:1;G.m[o]=1}}
for(let y=0;y<44;y++)for(let x=0;x<44;x++){const o=y*S+x;sheet[0].c.fill(1,o*3,o*3+3);sheet[0].a[o]=1;sheet[0].m[o]=1}
lay(sheet[0],await sharp(PLATES).removeAlpha().resize(PW,PH).raw().toBuffer(),null,PW,PH,plateAt[1],plateAt[2])
for(const p of pics)lay(sheet[p.at[0]],await sharp(p.file+'_c.png').removeAlpha().raw().toBuffer(),await sharp(p.file+'_a.png').extractChannel(0).raw().toBuffer(),p.W,p.H,p.at[1],p.at[2])
let used=0;for(const G of sheet){for(const v of G.m)used+=v;fill(G.c,G.m,S,S)}
// ---- points: 20 bytes each, as kit.bin, but byte 6 is the page with the metal (0 .. 15) above it and byte 7 the share of the sky it sees (of a window: how solid it is)
const TABLE={},parts=[],b8=v=>Math.round(Math.max(0,Math.min(1,v))*255)
const level=(F,car,R,clear)=>{const n=F.pos.length/3,b=Buffer.alloc(n*20);for(let i=0;i<n;i++){const kind=F.x[i*4],plate=kind===14,own=F.x[i*4+3],[pg,x0,y0]=own>.5?car.pics[own-1].at:[0,0,0];for(let c=0;c<3;c++)b.writeInt16LE(Math.round(F.pos[i*3+c]/R*32767),i*20+c*2);const pic=own>.5&&F.uv[i*2]>=0,l=Math.hypot(F.nor[i*3],F.nor[i*3+1],F.nor[i*3+2])||1
  b[i*20+6]=(pic?pg:0)|(clear?0:Math.round(Math.max(0,Math.min(1,F.x[i*4+2]))*15)<<4);b[i*20+7]=clear?b8(F.x[i*4+2]):b8(F.sky?.[i]??1);for(let c=0;c<3;c++)b.writeInt8(Math.round(F.nor[i*3+c]/l*127),i*20+8+c);b[i*20+11]=b8(F.x[i*4+1])
  const [u,v]=plate?[F.uv[i*2],F.uv[i*2+1]]:pic?[(x0+F.uv[i*2])/S,(y0+F.uv[i*2+1])/S]:[22/S,22/S];b.writeUInt16LE(Math.round(Math.max(0,Math.min(1,u))*65535),i*20+12);b.writeUInt16LE(Math.round(Math.max(0,Math.min(1,v))*65535),i*20+14);for(let c=0;c<3;c++)b[i*20+16+c]=b8(F.col[i*3+c]);b[i*20+19]=kind}
 const ix=Uint32Array.from(F.ix),[re,un]=MeshoptEncoder.reorderMesh(ix,true,true),out=new Uint8Array(un*20);for(let i=0;i<n;i++)if(re[i]!==0xffffffff)out.set(b.subarray(i*20,i*20+20),re[i]*20)
 const ev=MeshoptEncoder.encodeVertexBufferLevel(out,un,20,2,0),ei=MeshoptEncoder.encodeIndexBuffer(new Uint8Array(ix.buffer),ix.length,4);parts.push(ev,ei);return [un,ix.length,ev.length,ei.length]}
for(const c of cars)for(const [name,o]of[[c.id,c.body],[c.id+'_g',c.glass],[c.id+'_w',c.wheel]]){let R=0;const box=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(const l in o)for(let i=0;i<o[l].pos.length;i++){const v=o[l].pos[i];R=Math.max(R,Math.abs(v));box[i%3]=Math.min(box[i%3],v);box[i%3+3]=Math.max(box[i%3+3],v)}
 const clear=name===c.id+'_g';if(clear&&!o.near.ix.length)continue
 const own=name===c.id&&JSON.parse(fs.readFileSync(FULL+c.id+'.json','utf8')),info=own&&{...c.info,...own.picture?{page:1}:{},...own.fine?{fine:1}:{},...(({rare,share,colors,headAt,tailAt})=>({rare,share,colors,...headAt?{head:headAt}:{},...tailAt?{tail:tailAt}:{}}))(FLEET.find(k=>k.id===c.id))},q=TABLE[name]={k:+(R*1.0001).toFixed(5),box:box.map(v=>+v.toFixed(3)),...info?{info}:{},...clear?{clear}:{}};for(const l of['near','mid','far'])if(o[l])q[l]=level(o[l],c,q.k,clear)}
const head=Buffer.from(JSON.stringify({layers:pages.length,size:S,sky:true,plates:[plateAt[1]/S,plateAt[2]/S,PW/S,PH/S],things:TABLE})),pad=(4-head.length%4)%4,h8=Buffer.alloc(8);h8.writeUInt32LE(0x3154494b,0);h8.writeUInt32LE(head.length+pad,4)
const bin=Buffer.concat([h8,head,Buffer.alloc(pad,32),...parts.map(p=>Buffer.from(p))]);fs.writeFileSync(Z+'fleet.bin',bin)
console.log('fleet.bin',(bin.length/1024|0)+' KB',cars.length,'cars,',pages.length,'pages',(used/S/S/pages.length*100).toFixed(0)+' % full')
const flat=sheet.map(G=>{const d=Buffer.alloc(S*S*4);for(let i=0;i<S*S;i++){for(let j=0;j<3;j++)d[i*4+j]=b8(enc(Math.max(0,Math.min(1,G.c[i*3+j]))));d[i*4+3]=Math.round(G.a[i]*255)}return d})
if(test){for(const f of fs.readdirSync(Z))if(/^page/.test(f))fs.rmSync(Z+f);for(const [i,d]of flat.entries()){await sharp(d,{raw:{width:S,height:S,channels:4}}).removeAlpha().png().toFile(Z+`page${i}_c.png`);await sharp(d,{raw:{width:S,height:S,channels:4}}).extractChannel(3).png().toFile(Z+`page${i}_a.png`)}process.exit()}
// ---- the pictures, packed for the graphics card
const at=f=>import(pathToFileURL(path.join('D:/Projects/_lod-tools/node_modules/ktx2-encoder/dist',f)).href),quiet={print:()=>{},printErr:()=>{}},basis=await (await at('basis/basis_encoder.js')).default(quiet);basis.initializeBasis()
const pack=(name,w,h,layers,uastc=false)=>{const e=new basis.BasisEncoder(),t0=Date.now();e.setCreateKTX2File(true);e.setTexType(1);e.setMipGen(true);e.setMipFilter('box');e.setMipScale(1);e.setMipSRGB(true);e.setMipRenormalize(false);e.setMipWrapping(false);e.setMipSmallestDimension(1);e.setPerceptual(true);(e.setKTX2AndBasisSRGBTransferFunc||e.setKTX2SRGBTransferFunc).call(e,true);e.setYFlip(false);e.setUASTC(uastc)
 if(uastc){e.setPackUASTCFlags(1);e.setKTX2UASTCSupercompression(true);e.setRDOUASTC(true);e.setRDOUASTCQualityScalar(1)}else{e.setQualityLevel(255);(e.setETC1SCompressionLevel||e.setCompressionLevel).call(e,1)}
 for(const [i,q]of layers.entries())if(e.setSliceSourceImage(i,new Uint8Array(q),w,h,0)===false)throw Error('slice');const o=new Uint8Array(w*h*4*layers.length*2+65536),n=e.encode(o);e.delete();if(!n)throw Error('encode');fs.writeFileSync(Z+name+'.0.ktx2',o.subarray(0,n));console.log(name+'.0.ktx2',(n/1024|0)+' KB',((Date.now()-t0)/1000).toFixed(1)+' s')}
const ONLY=!!process.env.ONLYS;if(!ONLY)pack('fleet',S,S,flat);pack('fleet_s',S/2,S/2,flat.map(d=>half(d,S)));if(!ONLY)pack('carplates',1024,512,[await sharp(PLATES).ensureAlpha().raw().toBuffer()],true)
