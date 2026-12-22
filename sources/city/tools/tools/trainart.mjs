// The pictures of the train with our own ads, line map, notices and displays in the place of the made-up ones of the file:   node trainart.mjs
// in: cars/dl/train/ (left as it is), bake/trainart.html     out: cars/train/tex/*.png (4096), shots/train/art.jpg to look at
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {serve,chromium,GPU} from './lib.mjs'
const sharp=createRequire('D:/Projects/_lod-tools/x.js')('sharp'),IN='D:/Projects/_shibuya/cars/dl/train/textures/',OUT='D:/Projects/_shibuya/cars/train/tex/',S=4096
fs.mkdirSync(OUT,{recursive:true})
const server=await serve({'/':'D:/Projects/_shibuya/wt/dist/','/bake/':'D:/Projects/_shibuya/bake/','/fonts/':'D:/Projects/_shibuya/fonts/'},8448),b=await chromium.launch({channel:'msedge',headless:true,args:GPU}),p=await b.newPage(),art={};p.on('pageerror',e=>console.log('PAGEERROR',e.message.slice(0,300)))
try{await p.goto('http://127.0.0.1:8448/bake/trainart.html');await p.waitForFunction(()=>window.ready,null,{timeout:20000});for(const [n,w,h,d]of await p.evaluate(()=>window.art()))art[n]=Buffer.from(d.split(',')[1],'base64')}finally{await b.close();server.close()}
// where each goes and how it lies there: turn(px, py) of the upright picture for a place (x, y) of w x h; all from trainwhere.mjs
const WAY={t:(x,y,w,h)=>[y/h,x/w],                 // the ads under the ceiling: top at the left, read downwards
 f:(x,y,w,h)=>[x/w,1-y/h],                          // upside down
 a:(x,y,w,h)=>[1-y/h,1-x/w],                        // the notice at the cab: top at the right, read upwards
 m:(x,y,w,h)=>[1-x/w,y/h]}                          // mirrored
const PUT={Kabina_Tok_baseColor:[['ad0',3278,3110,354,295,'t'],['ad1',3366,3442,354,295,'t'],['ad2',1598,3018,352,293,'t'],['ad3',2450,2818,352,294,'t'],['rules',400,1966,500,652,'a'],['map',1276,1956,664,814,'f'],['time',1998,1958,664,812,'f'],['strip',1036,1168,668,128,'f'],['gauge',1741,1168,564,174,'f'],['radio',766,3550,340,150,'m']],
 Korpus1_baseColor:[['safe0',2718,1222,90,108,'f'],['safe1',3062,1210,92,124,'f'],['sign',2836,364,183,43,'f'],['digits',3087,364,72,43,'f']]}
for(const name in PUT){const {data}=await sharp(IN+name+'.png').ensureAlpha().raw().toBuffer({resolveWithObject:true}),q=Buffer.from(data)
 for(const [n,x0,y0,w,h,way]of PUT[name]){const {data:a,info}=await sharp(art[n]).removeAlpha().raw().toBuffer({resolveWithObject:true}),W=info.width,H=info.height,f=WAY[way]
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const s=[0,0,0];for(const [dx,dy]of[[.25,.25],[.75,.25],[.25,.75],[.75,.75]]){const [u,v]=f(x+dx,y+dy,w,h),X=Math.max(0,Math.min(W-1.001,u*W-.5)),Y=Math.max(0,Math.min(H-1.001,v*H-.5)),i=Math.floor(X),j=Math.floor(Y),c=X-i,d=Y-j;for(let k=0;k<3;k++)s[k]+=(a[(j*W+i)*3+k]*(1-c)+a[(j*W+i+1)*3+k]*c)*(1-d)+(a[((j+1)*W+i)*3+k]*(1-c)+a[((j+1)*W+i+1)*3+k]*c)*d}const o=((y0+y)*S+x0+x)*4;for(let k=0;k<3;k++)q[o+k]=Math.round(s[k]/4);if(n==='sign'||n==='digits')q[o+3]=255}}
 await sharp(q,{raw:{width:S,height:S,channels:4}}).png({compressionLevel:3}).toFile(OUT+name+'.png');console.log(name,PUT[name].length,'places')}
// a sheet to look at
const L=Object.keys(art),cell=[];let i=0;for(const n of L){cell.push({input:await sharp(art[n]).resize(330,330,{fit:'contain',background:'#444'}).png().toBuffer(),left:(i%5)*340,top:Math.floor(i/5)*340});i++}
await sharp({create:{width:1700,height:Math.ceil(L.length/5)*340,channels:3,background:'#444'}}).composite(cell).jpeg({quality:90}).toFile('D:/Projects/_shibuya/shots/train/art.jpg')
