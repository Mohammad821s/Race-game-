// node packsign.mjs  the sign atlas (colour + light in alpha) -> signs.0.ktx2, signs_s.0.ktx2 and dist/zone/signs.js
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
const S='D:/Projects/_shibuya/signs/',Z='D:/Projects/Race-game-/dist/zone/',TOOLS='D:/Projects/_lod-tools',sharp=createRequire(path.join(TOOLS,'x.js'))('sharp'),at=f=>import(pathToFileURL(path.join(TOOLS,'node_modules/ktx2-encoder/dist',f)).href),basis=await (await at('basis/basis_encoder.js')).default();basis.initializeBasis()
const m=JSON.parse(fs.readFileSync(S+'map.json','utf8'))
// the mean light of every sign (linear), so that it can shine on the walls round it
{const {data:a}=await sharp(S+'a.png').removeAlpha().raw().toBuffer({resolveWithObject:true}),{data:e}=await sharp(S+'e.png').removeAlpha().raw().toBuffer({resolveWithObject:true}),lin=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4},W=m.W[0]
 const mean=q=>{const [x,y,w,h]=q,s=[0,0,0];let n=0;for(let j=y;j<y+h;j+=3)for(let i=x;i<x+w;i+=3){const k=(j*W+i)*3,g=e[k]/255;n++;for(let c=0;c<3;c++)s[c]+=lin(a[k+c])*g}q.push(...s.map(v=>+(v/n).toFixed(3)))}
 const ground=q=>{const [x,y,w,h]=q,s=[0,0,0];let n=0;for(let j=y+22;j<y+h-22;j+=2)for(const [i0,i1]of[[x+12,x+26],[x+w-26,x+w-12]])for(let i=i0;i<i1;i+=2){const k=(j*W+i)*3;n++;for(let c=0;c<3;c++)s[c]+=lin(a[k+c])}return s.map(v=>+(v/n).toFixed(3))};m.K={};for(const k in m.H)m.K[k]=m.H[k].map(ground);
 for(const k in m.H)m.H[k].forEach(mean);for(const k of['V','B','S','N','P','A','T','F','M','Q'])m[k].forEach(mean)}
fs.writeFileSync(Z+'signs.js','// Where each sign lies in the atlas (tools: signs.html, packsign.mjs). [x, y from the top, width, height, and its mean light r g b] in pixels of a '+m.W.join(' x ')+' picture. Names and shops are invented.\nexport const SG='+JSON.stringify(m).replace(/"(\w+)":/g,'$1:')+'\n')
for(const [name,w,h]of[['signs',4096,3072],['signs_s',2048,1536]]){
 const c=await sharp(S+'a.png').removeAlpha().resize(w,h,{fit:'fill'}).raw().toBuffer(),g=await sharp(S+'e.png').removeAlpha().extractChannel(0).resize(w,h,{fit:'fill'}).raw().toBuffer(),d=new Uint8Array(w*h*4);for(let i=0;i<w*h;i++){d[i*4]=c[i*3];d[i*4+1]=c[i*3+1];d[i*4+2]=c[i*3+2];d[i*4+3]=g[i]}
 const e=new basis.BasisEncoder();e.setCreateKTX2File(true);e.setTexType(0);e.setMipGen(true);e.setMipFilter('box');e.setMipScale(1);e.setMipSRGB(true);e.setMipRenormalize(false);e.setMipWrapping(false);e.setMipSmallestDimension(1);e.setPerceptual(true);(e.setKTX2AndBasisSRGBTransferFunc||e.setKTX2SRGBTransferFunc).call(e,true);e.setYFlip(true);e.setUASTC(false);e.setQualityLevel(255);(e.setETC1SCompressionLevel||e.setCompressionLevel).call(e,2)
 e.setSliceSourceImage(0,d,w,h,0);const o=new Uint8Array(w*h*4*2+65536),n=e.encode(o);e.delete();fs.writeFileSync(Z+name+'.0.ktx2',o.subarray(0,n));console.error(name,(n/1024|0)+' KB')}
