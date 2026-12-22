// every file of zone/ the game asks for:  node tmp/used.mjs quality light rain mobile
import {open,race,draw,put,settle} from '../tools/game.mjs'
const [,,quality,light,rain,mobile]=process.argv,g=await open({quality,light,rain:+rain||undefined,mobile:!!+mobile,width:640,height:360}),seen=new Set()
const log=await g.page.evaluate(()=>1);try{await race(g.page);for(const p of[[0,0,0],[-300,100,90],[300,-100,200]]){await put(g.page,p);await draw(g.page,20);await settle(g.page)}
 for(const n of await g.page.evaluate(()=>performance.getEntriesByType('resource').map(e=>e.name)))if(/\/zone\//.test(n))seen.add(n.replace(/.*\/zone\//,'').replace(/\?.*/,''))}catch(e){console.log('ERR',e.message.slice(0,200))}finally{await g.close()}
console.log(JSON.stringify([...seen]))
