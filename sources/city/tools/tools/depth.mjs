// node tools/depth.mjs      the exact depth of every wall picture, apart from the normals: three lossless pictures of 16 layers (4 x 4 of 1024 x 256), grey, 255 = the furthest out thing, 0 = 1.6 m behind it
import {createRequire} from 'node:module'
import fs from 'node:fs'
import {LAYERS} from './pack.mjs'
const sharp=createRequire('D:/Projects/_lod-tools/x.js')('sharp'),W=1024,H=256,OUT=process.env.OUT||'D:/Projects/Race-game-/dist/zone/'
// every pixel takes the depth that most of its place has: a mean would put a slope of half depth along every edge
async function depth(name){const {data,info:i}=await sharp(['bare','nor'].map(k=>`D:/Projects/_shibuya/bake/out/${name}_${k}.png`).find(f=>fs.existsSync(f))).ensureAlpha().raw().toBuffer({resolveWithObject:true}),o=Buffer.alloc(W*H),fx=i.width/W,fy=i.height/H,v=[]
 for(let y=0;y<H;y++){const y0=Math.floor(y*fy),y1=Math.max(y0+1,Math.floor((y+1)*fy));for(let x=0;x<W;x++){v.length=0;const x0=Math.floor(x*fx),x1=Math.max(x0+1,Math.floor((x+1)*fx));for(let b=y0;b<y1;b++)for(let a=x0;a<x1;a++)v.push(data[(b*i.width+a)*4+3]);v.sort((a,b)=>a-b);o[y*W+x]=v[v.length>>1]}}
 // the slats of a rolling shutter are too fine to look past: their grooves are filled here, the normals still show them
 if(name==='garage'||name==='shut'){const r=5,run=(a,f)=>{const q=Buffer.alloc(W*H);for(let x=0;x<W;x++)for(let y=0;y<H;y++){let m=a[y*W+x];for(let k=-r;k<=r;k++){const e=y+k;if(e>=0&&e<H)m=f(m,a[e*W+x])}q[y*W+x]=m}return q};return run(run(o,Math.max),Math.min)}
 return o}
const t=Date.now(),N=LAYERS.length
for(let p=0;p*16<N;p++){const names=LAYERS.slice(p*16,p*16+16),all=await Promise.all(names.map(depth)),pic=Buffer.alloc(W*4*H*4,255)
 all.forEach((d,k)=>{const ox=(k%4)*W,oy=(k>>2)*H;for(let y=0;y<H;y++)d.copy(pic,(oy+y)*W*4+ox,y*W,y*W+W)})
 const i=await sharp(pic,{raw:{width:W*4,height:H*4,channels:1}}).toColourspace('b-w').webp({lossless:true,effort:6}).toFile(`${OUT}walls_deep.${p}.webp`);console.log(p,names.length,(i.size/1024|0)+' KB')}
console.log(((Date.now()-t)/1000).toFixed(1)+' s')
