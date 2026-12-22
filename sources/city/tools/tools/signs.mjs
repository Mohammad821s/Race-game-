// node signs.mjs  draws the sign atlas (colour, light) and its map
import fs from 'node:fs'
import {serve,chromium,GPU} from './lib.mjs'
const O='D:/Projects/_shibuya/signs/',s=await serve({'/':O,'/fonts/':'D:/Projects/_shibuya/fonts/'},8450),b=await chromium.launch({channel:'msedge',headless:true,args:GPU}),p=await b.newPage()
p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))});p.on('pageerror',e=>console.log('PAGEERROR',e.message))
try{await p.goto('http://127.0.0.1:8450/signs.html');await p.waitForFunction(()=>window.ready,null,{timeout:40000});fs.writeFileSync(O+'map.json',JSON.stringify(await p.evaluate(()=>window.map)));for(const k of['a','e'])fs.writeFileSync(O+k+'.png',Buffer.from((await p.evaluate(k=>window.png(k),k)).split(',')[1],'base64'));console.log('ok')}finally{await b.close();s.close()}
