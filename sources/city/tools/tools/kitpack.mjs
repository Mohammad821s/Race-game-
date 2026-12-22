// node kitpack.mjs kit|kit_s pages   pack/kit_<n>_c.png + _a.png -> dist/zone/<name>.0.ktx2
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
const [,,name,pages]=process.argv,sharp=createRequire('D:/Projects/_lod-tools/x.js')('sharp'),Z=process.env.OUT||'D:/Projects/Race-game-/dist/zone/',at=f=>import(pathToFileURL(path.join('D:/Projects/_lod-tools/node_modules/ktx2-encoder/dist',f)).href),basis=await (await at('basis/basis_encoder.js')).default();basis.initializeBasis()
const m=await sharp('D:/Projects/_shibuya/pack/kit_0_c.png').metadata(),S=m.width/(name.endsWith('_s')?2:1),e=new basis.BasisEncoder(),t0=Date.now()
e.setCreateKTX2File(true);e.setTexType(1);e.setMipGen(true);e.setMipFilter('box');e.setMipScale(1);e.setMipSRGB(true);e.setMipRenormalize(false);e.setMipWrapping(false);e.setMipSmallestDimension(1);e.setPerceptual(true);(e.setKTX2AndBasisSRGBTransferFunc||e.setKTX2SRGBTransferFunc).call(e,true);e.setYFlip(false);e.setUASTC(false);e.setQualityLevel(255);(e.setETC1SCompressionLevel||e.setCompressionLevel).call(e,1)
for(let i=0;i<+pages;i++){const f='D:/Projects/_shibuya/pack/kit_'+i,c=await sharp(f+'_c.png').removeAlpha().resize(S,S).raw().toBuffer(),a=await sharp(f+'_a.png').resize(S,S).extractChannel(0).raw().toBuffer(),d=new Uint8Array(S*S*4);for(let j=0;j<S*S;j++){d[j*4]=c[j*3];d[j*4+1]=c[j*3+1];d[j*4+2]=c[j*3+2];d[j*4+3]=a[j]}if(e.setSliceSourceImage(i,d,S,S,0)===false)throw Error('slice')}
const o=new Uint8Array(S*S*4*pages*2+65536),n=e.encode(o);e.delete();if(!n)throw Error('encode');fs.writeFileSync(Z+name+'.0.ktx2',o.subarray(0,n));console.error(name,(n/1024|0)+' KB',((Date.now()-t0)/1000).toFixed(1)+' s')
