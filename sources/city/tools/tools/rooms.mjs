// node rooms.mjs [names|all] [samples] [ms per room]  path-traced rooms into bake/rooms/<name>.png
import fs from 'node:fs'
import {serve,chromium,GPU} from './lib.mjs'
const [,,which='all',spp='300',limit='6000']=process.argv,O='D:/Projects/_shibuya/bake/rooms/',port=+process.env.PORT||8440;fs.mkdirSync(O,{recursive:true})
const server=await serve({'/bake/':'D:/Projects/_shibuya/bake/','/s/':'D:/Projects/_shibuya/','/pt/':'D:/Projects/_shibuya/pt/','/fonts/':'D:/Projects/_shibuya/fonts/'},port),b=await chromium.launch({channel:'msedge',headless:true,args:GPU.map(a=>a.startsWith('--use-angle')?'--use-angle='+(process.env.ANGLE||'gl'):a)}),p=await b.newPage()
p.on('console',m=>{if(['error'].includes(m.type()))console.log(m.type(),m.text().slice(0,300))});p.on('pageerror',e=>console.log('PAGEERROR',e.message.slice(0,300)))
try{await p.goto(`http://127.0.0.1:${port}/bake/rooms.html`);await p.waitForFunction(()=>window.ready,null,{timeout:12000});await p.evaluate(async()=>{for(const n of['DelaGothicOne','NotoSansJP']){const f=new FontFace(n,`url(/fonts/${n}.ttf)`);await f.load();document.fonts.add(f)}})
 const names=which==='all'?await p.evaluate(()=>window.names):which.split(',')
 for(const n of names){try{const r=await p.evaluate(([n,s,l])=>window.shoot(n,s,l),[n,+spp,+limit]);fs.writeFileSync(O+n+'.png',Buffer.from(r.jpg.split(',')[1],'base64'));console.log(n,r.spp+' spp',r.ms+' ms')}catch(e){console.log('FAILED',n,e.message.slice(0,260))}}
}finally{await b.close();server.close()}
