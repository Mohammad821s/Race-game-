// node view.mjs <out.jpg> <cols> <cell w> <url,url..|dir:models/ph|dir:models/sf> [json options]   contact sheet of models with size and triangles
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {serve,chromium,GPU} from './lib.mjs'
const sharp=createRequire('D:/Projects/_lod-tools/x.js')('sharp'),[,,out,cols='6',cw='330',list,opt='{}']=process.argv,W=+cw,H=Math.round(W*.8),C=+cols,O=JSON.parse(opt),port=+process.env.PORT||8430
let urls=list.startsWith('dir:')?fs.readdirSync('D:/Projects/_shibuya/'+list.slice(4)).flatMap(n=>n.endsWith('.glb')?[list.slice(4)+'/'+n]:fs.existsSync(`D:/Projects/_shibuya/${list.slice(4)}/${n}/done`)?[`${list.slice(4)}/${n}/model.gltf`]:[]):list.split(',').map(u=>u.startsWith('models/')?u:u.endsWith('.glb')?u:`models/ph/${u}/model.gltf`)
if(process.env.PART){const [a,b]=process.env.PART.split('/').map(Number);urls=urls.filter((_,i)=>i%b===a)}
const server=await serve({'/':'D:/Projects/Race-game-/dist/','/bake/':'D:/Projects/_shibuya/bake/','/s/':'D:/Projects/_shibuya/'},port),b=await chromium.launch({channel:'msedge',headless:true,args:GPU}),p=await b.newPage();p.on('pageerror',e=>console.log('PAGEERROR',e.message.slice(0,300)))
const comp=[],info={};try{await p.goto(`http://127.0.0.1:${port}/bake/view.html`);await p.waitForFunction(()=>window.ready,null,{timeout:12000});let i=0
 for(const u of urls){const n=u.replace(/^models\/(ph|sf)\//,'').replace(/\/model\.gltf|\.glb/,'');try{const r=await Promise.race([p.evaluate(([u,w,h,o])=>window.view(u,w,h,o),['/s/'+u,W,H,O[n]||O]),new Promise((_,x)=>setTimeout(()=>x(Error('slow')),25000))]);const {jpg,...q}=r;info[n]=q
   const x=(i%C)*W,y=Math.floor(i/C)*(H+30);i++;comp.push({input:Buffer.from(jpg.split(',')[1],'base64'),left:x,top:y},{input:Buffer.from(`<svg width="${W}" height="30"><rect width="${W}" height="30" fill="#111"/><text x="4" y="13" font-family="Arial" font-size="13" fill="#fff">${n.slice(0,34)}</text><text x="4" y="27" font-family="Arial" font-size="11" fill="#9cf">${q.size.join(' x ')} m · ${q.tris} tris · ${q.mats} mat · ${q.tex[0]||'-'}</text></svg>`),left:x,top:y+H})}catch(e){console.log('FAILED',n,e.message.slice(0,120))}}
 await sharp({create:{width:C*W,height:Math.ceil(i/C)*(H+30),channels:3,background:'#222'}}).composite(comp).jpeg({quality:84}).toFile(out);const f=out.replace(/\.jpg$/,'.json');fs.writeFileSync(f,JSON.stringify(info,null,1));console.log(out,i)
}finally{await b.close();server.close()}
