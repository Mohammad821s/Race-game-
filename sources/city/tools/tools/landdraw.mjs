// node landdraw.mjs : road marks, lids, paint and tactile paving as pictures into land/
import fs from 'node:fs'
import {serve,chromium,GPU} from './lib.mjs'
const O='D:/Projects/_shibuya/land/',s=await serve({'/':O,'/fonts/':'D:/Projects/_shibuya/fonts/'},8451),b=await chromium.launch({channel:'msedge',headless:true,args:GPU}),p=await b.newPage()
p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))});p.on('pageerror',e=>console.log('PAGEERROR',e.message))
try{await p.goto('http://127.0.0.1:8451/land.html');await p.waitForFunction(()=>window.ready,null,{timeout:60000})
 for(const n of['lids','marks','paint','tactile'])for(const k of['c','h','r'])fs.writeFileSync(O+n+'_'+k+'.png',Buffer.from((await p.evaluate(([n,k])=>window.get(n,k),[n,k])).split(',')[1],'base64'));console.log('drawn')
}finally{await b.close();s.close()}
