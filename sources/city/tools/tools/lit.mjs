// node lit.mjs <out.jpg> <width> names,comma|all [cols] [sun x,y,z] [tint r,g,b] : the baked walls under a sun, shaded like the game will (one-tap relief shadow)
import {createRequire} from 'node:module'
import fs from 'node:fs'
const sharp=createRequire('D:/Projects/_lod-tools/x.js')('sharp'),[,,out,w='900',names,cols='2',sun='.45,.62,.64',tint='1,1,1']=process.argv,O='D:/Projects/_shibuya/bake/out/'
const info=JSON.parse(fs.readFileSync(O+'info.json')),list=names==='all'||!names?Object.keys(info):names.split(','),W=+w,C=+cols
let L=sun.split(',').map(Number);{const l=Math.hypot(...L);L=L.map(v=>v/l)}const Tn=tint.split(',').map(Number)
const lin=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4},LUT=Float32Array.from({length:256},(_,i)=>lin(i)),enc=v=>{v=v<0?0:v;v*=.62;v=v*(2.51*v+.03)/(v*(2.43*v+.59)+.14);v=v>1?1:v;return 255*(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055)}
const raw=async(n,k,h)=>{const {data,info:i}=await sharp(O+n+"_"+k+".png").ensureAlpha().raw().toBuffer({resolveWithObject:true}),N=i.width*i.height;return Promise.all([0,1,2,3].map(c=>{const p=Buffer.alloc(N);for(let q=0;q<N;q++)p[q]=data[q*4+c];return sharp(p,{raw:{width:i.width,height:i.height,channels:1}}).resize(W,h).extractChannel(0).raw().toBuffer()}))}
const comp=[];const y=Array(C).fill(0)
for(const n of list){const h=Math.round(W*info[n].h/10.8),ppm=W/10.8,[c,q]=await Promise.all([raw(n,'col',h),raw(n,'nor',h)]),o=Buffer.alloc(W*h*3)
 const dep=(x,yy)=>q[3][((yy%h+h)%h)*W+((x%W+W)%W)]/255
 for(let j=0;j<h;j++)for(let i=0;i<W;i++){const k=j*W+i,g=q[2][k]<24,nx=q[0][k]/127.5-1,ny=q[1][k]/127.5-1,nz=Math.sqrt(Math.max(.02,1-nx*nx-ny*ny)),d=(1-q[3][k]/255)*1.6
  let l=Math.max(0,nx*L[0]+ny*L[1]+nz*L[2]);let s=1;for(const f of[.34,.67,1]){const t=d*f/L[2],hx=Math.round(i+L[0]*t*ppm),hy=Math.round(j-L[1]*t*ppm),z=(1-dep(hx,hy))*1.6;if(z<d*(1-f)-.03)s=0}
  const tm=g?0:c[3][k]/255,a=.42+.16*ny
  for(let e=0;e<3;e++){let v=LUT[c[e][k]]*(1+(Tn[e]-1)*tm);let r=v*(a*[.86,.95,1.15][e]+2.3*l*s*[1.05,1,.9][e]);if(g){r=r*.55+.05*[.75,.9,1.15][e]}o[k*3+e]=enc(r)}}
 const img=await sharp(o,{raw:{width:W,height:h,channels:3}}).jpeg({quality:92}).toBuffer(),col=y.indexOf(Math.min(...y)),x=col*(W+8)
 comp.push({input:img,left:x,top:y[col]},{input:img,left:x,top:y[col]+h},{input:Buffer.from(`<svg width="190" height="24"><rect width="190" height="24" fill="#000a"/><text x="6" y="17" font-family="Arial" font-size="15" fill="#fff">${n} ${info[n].h}</text></svg>`),left:x,top:y[col]});y[col]+=h*2+8}
await sharp({create:{width:C*(W+8),height:Math.max(...y),channels:3,background:'#111'}}).composite(comp).jpeg({quality:86}).toFile(out);console.log(out,C*(W+8),Math.max(...y))
