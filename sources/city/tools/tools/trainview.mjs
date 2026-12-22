// Pictures of the full trains in the game's own material (light: near, mid, far: the light ones out of cars/<LDIR, test>/trains.bin).   node trainview.mjs <out.jpg> '[{"eye":[..],"look":[..],"fov":..,"night":1}, ..]'      env DIR (cars/<DIR>, game), S=_s, W, COLS
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {serve,chromium,GPU} from './lib.mjs'
const sharp=createRequire('D:/Projects/_lod-tools/x.js')('sharp'),[,,out,list]=process.argv,W=+process.env.W||900,H=Math.round(W*(+process.env.RATIO||.56)),port=+process.env.PORT||8444,cols=+process.env.COLS||2,shots=JSON.parse(list)
const server=await serve({'/':'D:/Projects/_shibuya/wt/dist/','/bake/':'D:/Projects/_shibuya/bake/','/s/':'D:/Projects/_shibuya/cars/'},port),b=await chromium.launch({channel:'msedge',headless:true,args:GPU}),p=await b.newPage();p.on('pageerror',e=>console.log('PAGEERROR',e.message.slice(0,300)));p.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))console.log('ERR',m.text().slice(0,900))})
try{await p.goto(`http://127.0.0.1:${port}/bake/trainview.html`);await p.waitForFunction(()=>window.ready,null,{timeout:15000});console.log(JSON.stringify(await p.evaluate(a=>window.open_(...a),[process.env.DIR||'game',process.env.S||''])));if(shots.some(s=>s.light))console.log(JSON.stringify(await p.evaluate(d=>window.light_(d),process.env.LDIR||'test')));const comp=[];let i=0
 for(const s of shots){const d=await p.evaluate(a=>window.shot(...a),[s,W,H]);comp.push({input:Buffer.from(d.split(',')[1],'base64'),left:i%cols*W,top:Math.floor(i/cols)*H});i++}
 await sharp({create:{width:W*cols,height:Math.ceil(i/cols)*H,channels:3,background:'#222'}}).composite(comp).jpeg({quality:90}).toFile(out)}finally{await b.close();server.close()}
