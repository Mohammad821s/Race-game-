// node facade.mjs [names|all] [width] [ao]  bakes wall modules into bake/out/<name>_col.png (rgb colour, a tint mask) and _nor.png (rg normal, b roughness 0=glass, a depth)
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {serve,chromium,GPU} from './lib.mjs'
const sharp=createRequire('D:/Projects/_lod-tools/x.js')('sharp')
const [,,which='all',w='4096',ao='160']=process.argv,O='D:/Projects/_shibuya/bake/out/',port=+process.env.PORT||8420
const server=await serve({'/':'D:/Projects/Race-game-/dist/','/bake/':'D:/Projects/_shibuya/bake/','/cc0/':'D:/Projects/_shibuya/cc0/','/sfm/':'D:/Projects/_shibuya/models/','/fonts/':'D:/Projects/_shibuya/fonts/'},port)
const b=await chromium.launch({channel:'msedge',headless:true,args:GPU}),p=await b.newPage()
p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.type(),m.text().slice(0,400))});p.on('pageerror',e=>console.log('PAGEERROR',e.message.slice(0,400)))
try{
 await p.goto(`http://127.0.0.1:${port}/bake/page.html`);await p.waitForFunction(()=>window.ready,null,{timeout:12000})
 if(process.env.BARE)await p.evaluate(()=>{window.BARE=true})   // the wall without its plants: only its depth is kept (depth.mjs)
 const names=which==='all'?await p.evaluate(()=>window.names):which.split(','),info=fs.existsSync(O+'info.json')?JSON.parse(fs.readFileSync(O+'info.json')):{}
 for(const n of names){try{const r=await p.evaluate(([n,w,a])=>window.run(n,w,a),[n,+w,+ao]);if(process.env.BARE)info[n].bare=r.zTop;else info[n]={h:r.h,zTop:r.zTop}
   for(const k of process.env.BARE?['nor']:['col','nor','ao']){const px=Buffer.from(await p.evaluate(k=>window.take(k),k),'base64');await sharp(px,{raw:{width:r.w,height:r.ph,channels:4}}).flip().png({compressionLevel:3}).toFile(`${O}${n}_${process.env.BARE?'bare':k}.png`)}
   console.log(n,r.h+' m',r.ms+' ms')}catch(e){console.log('FAILED',n,e.message.slice(0,300))}}
 {const now=fs.existsSync(O+'info.json')?JSON.parse(fs.readFileSync(O+'info.json')):{};for(const n of names)if(info[n])now[n]=info[n];fs.writeFileSync(O+'info.json',JSON.stringify(now,null,1))}
}finally{await b.close();server.close()}
