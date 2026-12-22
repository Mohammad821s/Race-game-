// pictures of the opening flight in real time, as a player sees it (not stepped).   node tmp/flightsee.mjs out.jpg phone|upright|pc [light] [cpu]
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {open} from '../tools/game.mjs'
const [,,out,prof='phone',light='night',cpu='6']=process.argv,pc=prof==='pc',up=prof==='upright'
const g=await open({fly:true,light,port:+process.env.PORT||8391,width:pc?1280:up?390:844,height:pc?720:up?844:390,mobile:!pc,dpr:pc?1:2,cpu:pc?0:+cpu,quality:pc?'High':'Performance',uncapped:false})
try{
 await g.page.waitForFunction(()=>['intro','run'].includes(window.__race?.state),null,{timeout:180000,polling:30})
 const t0=Date.now(),shots=[];let i=0
 while(Date.now()-t0<11500){const t=Date.now()-t0;const b=await g.page.screenshot({type:'jpeg',quality:80,timeout:60000});shots.push([t,b]);i++;await g.page.waitForTimeout(Math.max(0,1500-(Date.now()-t0-t)))}
 const dir=out.replace(/\.jpg$/,'');fs.mkdirSync(dir,{recursive:true});shots.forEach(([t,b],i)=>fs.writeFileSync(`${dir}/${String(i).padStart(2,'0')}_${t}.jpg`,b));console.log(prof,light,shots.map(s=>s[0]).join(' '),await g.page.evaluate(()=>window.__race.state+' '+window.__zone.stream.pending))
}finally{await g.close()}
