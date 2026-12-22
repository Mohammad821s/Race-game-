// node landpack.mjs col|nor|col_s|nor_s [part] : the ground of the town as KTX2 strips (18 layers) into dist/zone/land_*.ktx2
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
const ROOT='D:/Projects/_shibuya/',Z='D:/Projects/Race-game-/dist/zone/',TOOLS='D:/Projects/_lod-tools',sharp=createRequire(path.join(TOOLS,'x.js'))('sharp');sharp.concurrency(4)
// layer: source, the brightness it should have in daylight (linear), a tint, strength of the shade in its joints
export const LAND=[['road','Road012A',.078,[1,1,1.02]],['roadold','Road013C',.088,[1,.99,.97]],['grain','Asphalt031',.21,[1,1,1]],['sett','PavingStones111',.15,[1,1,1.02]],['pave1','PavingStones109',.25,[1.02,1,.95]],['pave2','PavingStones099',.24,[1,.99,.96]],['pave3','PavingStones081',.21,[1.04,1,.96]],['pave4','PavingStones135',.17,[.92,1.05,1.08]],['pave5','PavingStones126A',.29,[1,.98,.94]],['pave6','PavingStones057',.14,[1,1,1]],
 ['kerb','Concrete046',.36,[1,.99,1]],['gravel','Gravel022',.2,[1,1,1]],['grass','Grass004',.1,[1,1,1]],['pave7','Granite002A',.3,[1,.99,.97]],['paint','*paint'],['lids','*lids'],['marks','*marks'],['tactile','*tactile',.3,[1,.96,.9]]]
const lin=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4},enc=v=>Math.round(255*(v<=.0031308?v*12.92:1.055*Math.min(1,v)**(1/2.4)-.055))
const grey=(f,w,h)=>sharp(f).removeAlpha().extractChannel(0).resize(w,h,{fit:'fill'}).raw().toBuffer()
async function col([name,src,mean,tint],w,h){
 const o=Buffer.alloc(w*h*4,255)
 if(src[0]==='*'){const f=ROOT+'land/'+src.slice(1)+'_c.png',{data,info}=await sharp(f).ensureAlpha().raw().toBuffer({resolveWithObject:true}),n=info.width*info.height
  // colour runs on under the uncovered parts, so no dark rim is left when the picture shrinks
  const P=[0,1,2,3].map(c=>{const p=Buffer.alloc(n);for(let i=0;i<n;i++)p[i]=data[i*4+c];return p}),cov=P[3];if(name!=='tactile')for(let c=0;c<3;c++){const src=P[c];for(let pass=0;pass<1;pass++){let last=128;for(let y=0;y<info.height;y++){for(let x=0;x<info.width;x++){const i=y*info.width+x;if(cov[i]>40)last=src[i];else src[i]=last}}}}
  const q=await Promise.all(P.map(p=>sharp(p,{raw:{width:info.width,height:info.height,channels:1}}).resize(w,h,{fit:'fill'}).extractChannel(0).raw().toBuffer()));for(let i=0;i<w*h;i++)for(let c=0;c<4;c++)o[i*4+c]=q[c][i];return o}
 const d=ROOT+'cc0/'+src+'/',rgb=await sharp(d+'Color.jpg').removeAlpha().resize(w,h,{fit:'fill'}).raw().toBuffer(),ao=fs.existsSync(d+'AmbientOcclusion.jpg')?await grey(d+'AmbientOcclusion.jpg',w,h):null
 const s=[0,0,0];for(let i=0;i<w*h;i++)for(let c=0;c<3;c++)s[c]+=lin(rgb[i*3+c]);const m=s.map(v=>v/w/h),lum=.2126*m[0]+.7152*m[1]+.0722*m[2],k=mean/lum,sat=name==='pave4'?.62:name==='kerb'?.4:name==='pave3'?.45:name==='gravel'?.5:1
 for(let i=0;i<w*h;i++){const a=ao?.35+.65*ao[i]/255:1,v=[0,1,2].map(c=>lin(rgb[i*3+c])),l=.2126*v[0]+.7152*v[1]+.0722*v[2];for(let c=0;c<3;c++)o[i*4+c]=enc(Math.max(0,(l+(v[c]-l)*sat)*k*tint[c]*a))}
 return o}
async function nor([name,src],w,h){
 const o=Buffer.alloc(w*h*4,255);let H,R,X
 if(src[0]==='*'){const f=ROOT+'land/'+src.slice(1);H=await grey(f+'_h.png',w,h);R=await grey(f+'_r.png',w,h);const k=name==='lids'?2.2:name==='tactile'?3:name==='paint'?.7:.6
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const at=(a,b)=>H[((y+b+h)%h)*w+(x+a+w)%w]/255,dx=(at(-1,0)-at(1,0))*k,dy=(at(0,1)-at(0,-1))*k,l=Math.hypot(dx,dy,1),i=(y*w+x)*4;o[i]=128+127*dx/l;o[i+1]=128+127*dy/l;o[i+2]=R[y*w+x];o[i+3]=H[y*w+x]}return o}
 const d=ROOT+'cc0/'+src+'/';X=await sharp(d+'NormalGL.jpg').removeAlpha().resize(w,h,{fit:'fill'}).raw().toBuffer();R=await grey(d+'Roughness.jpg',w,h);H=await grey(d+'Displacement.jpg',w,h);let a=255,b=0;const s=[...H].filter((_,i)=>i%7===0).sort((p,q)=>p-q);a=s[s.length*.01|0];b=Math.max(a+8,s[s.length*.99|0])
 for(let i=0;i<w*h;i++){o[i*4]=X[i*3];o[i*4+1]=X[i*3+1];o[i*4+2]=R[i];o[i*4+3]=Math.max(0,Math.min(255,(H[i]-a)/(b-a)*255))}return o}
const [,,kind,only='']=process.argv
if(kind){const small=kind.endsWith('_s'),c=kind.startsWith('col'),W=(c?1024:512)>>(small?1:0),N=LAND.length,per=Math.min(N,Math.floor(11e6/(W*W))),at=f=>import(pathToFileURL(path.join(TOOLS,'node_modules/ktx2-encoder/dist',f)).href),basis=await (await at('basis/basis_encoder.js')).default();basis.initializeBasis()
 for(let p=0,k=0;k<N;p++,k+=per){if(only!==''&&+only!==p)continue;const m=Math.min(per,N-k),e=new basis.BasisEncoder(),t0=Date.now();e.setCreateKTX2File(true);e.setTexType(1);e.setMipGen(true);e.setMipFilter('box');e.setMipScale(1);e.setMipSRGB(c);e.setMipRenormalize(false);e.setMipWrapping(true);e.setMipSmallestDimension(1);e.setPerceptual(c);(e.setKTX2AndBasisSRGBTransferFunc||e.setKTX2SRGBTransferFunc).call(e,c);e.setYFlip(false)
  if(c){e.setUASTC(false);e.setQualityLevel(255);(e.setETC1SCompressionLevel||e.setCompressionLevel).call(e,2)}else{e.setUASTC(true);e.setPackUASTCFlags(2);e.setKTX2UASTCSupercompression(true);e.setRDOUASTC(true);e.setRDOUASTCQualityScalar(1.6)}
  for(let i=0;i<m;i++){const d=await (c?col:nor)(LAND[k+i],W,W);if(e.setSliceSourceImage(i,new Uint8Array(d),W,W,0)===false)throw Error('slice')}
  const out=new Uint8Array(W*W*4*m*2+65536),len=e.encode(out);e.delete();if(!len)throw Error('encode');fs.writeFileSync(`${Z}land_${kind}.${p}.ktx2`,out.subarray(0,len));console.error('land',kind,'part',p,'layers',m,W,(len/1024|0)+' KB',((Date.now()-t0)/1000).toFixed(1)+' s')}}
