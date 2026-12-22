// Packs the new city pictures for the graphics card (KTX2, Basis Universal) into dist/zone.
// node pack.mjs walls_col|walls_nor|walls_col_s|walls_nor_s|rooms [part]
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
export const GROUND=['mart','izakaya','boutique','lobby','cafe','noodle','drug','shut','game','rest','bank','lux','oldshop','gback','garage','hall']
export const UPPER=['tile2','tileB','tileN','tileD','conc','concR','spandrel','grid','fins','curtA','curtB','aptG','aptT','aptR','panel','perf','louver','stone','show','old','siding','blank','back','brick','retro','tin']
export const SPECIAL=['mech','pier','girder','barrier','roofslab','kawara']
export const LAYERS=[...GROUND,...UPPER,...SPECIAL]
export const ROOMS=[['sMart'],['sWear'],['sCafe'],['sPub'],['sNoodle'],['sDrug'],['sLobby'],['sGame'],['office','office2'],['meeting','store'],['living','dining'],['bedroom','study'],['salon','gym'],['lounge','eatery'],['sing','hall'],['clinic','studio']]
const ROOT='D:/Projects/_shibuya/',Z=process.env.OUT||'D:/Projects/Race-game-/dist/zone/',TOOLS='D:/Projects/_lod-tools'
const need=createRequire(path.join(TOOLS,'x.js')),sharp=need('sharp');sharp.concurrency(4)
// every channel on its own: sharp would multiply the colour by the mask
export async function plane(file,w,h,{fit,kernel='lanczos3'}={}){const {data,info:i}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true}),N=i.width*i.height
 return Promise.all([0,1,2,3].map(c=>{const p=Buffer.alloc(N);for(let q=0;q<N;q++)p[q]=data[q*4+c];return sharp(p,{raw:{width:i.width,height:i.height,channels:1}}).resize(w,h,{fit:'fill',kernel}).extractChannel(0).raw().toBuffer()}))}
const join=(p,n)=>{const o=Buffer.alloc(n*4);for(let i=0;i<n;i++)for(let c=0;c<4;c++)o[i*4+c]=p[c][i];return o}
// a room picture: grain out, brought to one brightness
export async function room(name,w,h){const {data,info}=await sharp(ROOT+'bake/rooms/'+name+'.png').removeAlpha().median(3).resize(w,h,{fit:'fill'}).raw().toBuffer({resolveWithObject:true})
 const lin=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4},enc=v=>Math.round(255*(v<=.0031308?v*12.92:1.055*Math.min(1,v)**(1/2.4)-.055))
 let s=0;for(let i=0;i<data.length;i+=3)s+=Math.log(.002+lin(data[i])*.3+lin(data[i+1])*.59+lin(data[i+2])*.11);const mean=Math.exp(s/(data.length/3)),dark=['lounge','sing','sGame','sPub'].includes(name),k=Math.min(6,(dark?.07:.17)/mean)
 for(let i=0;i<data.length;i++){const v=lin(data[i])*k;data[i]=enc(v<.7?v:.7+.3*(1-Math.exp(-(v-.7)/.3)))}return data}
// what stands behind the open windows on phones: a flat picture of the room, one per bay (upper floors) or per shop
const OFFICE=['office','office2','meeting','store'],HOME=['living','bedroom','dining','study'],MIX=['salon','eatery','gym','studio'],BAR=['lounge','sing','eatery','hall']
const BEHIND={mart:['sMart','sMart'],izakaya:['sPub','sPub'],boutique:['sWear','sWear'],lobby:['sLobby','sLobby'],cafe:['sCafe','sCafe'],noodle:['sNoodle','sPub'],drug:['sDrug','sMart'],shut:['sWear','sWear'],game:['sGame','sGame'],rest:['sPub','sCafe'],bank:['sLobby','sLobby'],lux:['sWear','sWear'],oldshop:['sCafe','sLobby'],gback:['sMart','sMart'],garage:['sLobby','sLobby'],hall:['sLobby','sLobby'],aptG:HOME,aptT:HOME,aptR:HOME,siding:HOME,old:HOME,retro:MIX,show:BAR,perf:BAR,panel:MIX,brick:MIX,louver:MIX,tile2:HOME}
async function layer(name,kind,w,h,flat){
 const p=await plane(`${ROOT}bake/out/${name}_${kind}.png`,w,h),n=w*h
 if(kind==='col'&&flat){const g=await plane(`${ROOT}bake/out/${name}_nor.png`,w,h),list=BEHIND[name]||OFFICE,k=GROUND.includes(name)?2:4,cw=w/k,pics=await Promise.all(list.slice(0,k).map(r=>room(r,cw,h)))
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,open=Math.max(0,Math.min(1,(p[3][i]-128)/110))*Math.max(0,Math.min(1,(60-g[2][i])/50));if(open<=0)continue;const c=Math.floor(x/cw),q=(y*cw+x-c*cw)*3;for(let e=0;e<3;e++)p[e][i]=p[e][i]*(1-open)+pics[c][q+e]*open}}
 return join(p,n)}
const main=async()=>{
 const [,,what,only='']=process.argv,[W,H,names,kind,srgb,mode]={
  walls_col:[2048,512,LAYERS,'col',true,'small'],walls_nor:[1024,256,LAYERS,'nor',false,'fine'],walls_col_s:[1024,256,LAYERS,'col',true,'small'],walls_nor_s:[512,128,LAYERS,'nor',false,'fine'],rooms:[1024,512,ROOMS,'room',true,'small']}[what]
 const N=names.length,per=Math.max(1,Math.min(N,Math.floor(11e6/(W*H)))),at=f=>import(pathToFileURL(path.join(TOOLS,'node_modules/ktx2-encoder/dist',f)).href),basis=await (await at('basis/basis_encoder.js')).default();basis.initializeBasis()
 if(only==='')for(const f of fs.readdirSync(Z))if(f.startsWith(what+'.')&&f.endsWith('.ktx2'))fs.unlinkSync(Z+f)
 for(let p=0,k=0;k<N;p++,k+=per){if(only!==''&&+only!==p)continue
  const m=Math.min(per,N-k),e=new basis.BasisEncoder(),t0=Date.now();e.setCreateKTX2File(true);e.setTexType(1);e.setMipGen(true);e.setMipFilter('box');e.setMipScale(1);e.setMipSRGB(srgb);e.setMipRenormalize(false);e.setMipWrapping(true);e.setMipSmallestDimension(1)
  e.setPerceptual(srgb);(e.setKTX2AndBasisSRGBTransferFunc||e.setKTX2SRGBTransferFunc).call(e,srgb);e.setYFlip(false)
  if(mode==='fine'){e.setUASTC(true);e.setPackUASTCFlags(2);e.setKTX2UASTCSupercompression(true);e.setRDOUASTC(true);e.setRDOUASTCQualityScalar(+process.env.RDO||1.4)}else{e.setUASTC(false);e.setQualityLevel(+process.env.Q||255);(e.setETC1SCompressionLevel||e.setCompressionLevel).call(e,2)}
  for(let i=0;i<m;i++){const n=names[k+i];let d;if(kind==='room'){const a=await Promise.all(n.map(r=>room(r,W/n.length,H)));d=Buffer.alloc(W*H*4,255);const cw=W/n.length;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const c=Math.floor(x/cw),q=(y*cw+x-c*cw)*3,o=(y*W+x)*4;d[o]=a[c][q];d[o+1]=a[c][q+1];d[o+2]=a[c][q+2]}}else d=await layer(n,kind,W,H,what.endsWith('_s'))
   if(e.setSliceSourceImage(i,new Uint8Array(d),W,H,0)===false)throw Error('slice')}
  const out=new Uint8Array(W*H*4*m*2+65536),len=e.encode(out);e.delete();if(!len)throw Error('encode failed '+what+' '+p);fs.writeFileSync(`${Z}${what}.${p}.ktx2`,out.subarray(0,len));console.error(what,'part',p,'layers',m,W+'x'+H,(len/1024|0)+' KB',((Date.now()-t0)/1000).toFixed(1)+' s')}
}
if(process.argv[1]?.endsWith('pack.mjs'))await main()
