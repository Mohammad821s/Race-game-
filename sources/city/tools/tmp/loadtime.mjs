// how long the city takes to stand on the phone profile, and what is missing at the first frame.   node tmp/loadtime.mjs pc|phone [slowWorker]
import {open} from '../tools/game.mjs'
const [,,prof='phone',slow='']=process.argv,phone=prof==='phone'
const t0=Date.now()
const g=await open({fly:true,light:'night',port:+process.env.PORT||8391,width:phone?844:1280,height:phone?390:720,mobile:phone,dpr:phone?2.5:1,cpu:phone?6:0,quality:phone?'Performance':'High',uncapped:false})
try{
 await g.page.waitForFunction(()=>['intro','run'].includes(window.__race?.state),null,{timeout:180000,polling:50})
 const a=await g.page.evaluate(()=>({now:Math.round(performance.now()),...Object.fromEntries(['json','textures','sync','build','total'].map(k=>[k,Math.round(window.__zone.stats[k])])),side:window.__zone.side&&[window.__zone.side.built,window.__zone.side.made.size,window.__zone.side.asked.size,window.__zone.side.gone],stream:{...window.__zone.stream}}))
 console.log(prof,'start at',a.now,'ms',JSON.stringify(a))
 for(let i=0;i<3;i++){await g.page.waitForTimeout(700);console.log(await g.page.evaluate(()=>[Math.round(performance.now()),window.__zone.stream.pending,window.__zone.stream.maxMs.toFixed(0),window.__zone.side?.built,window.__zone.side?.made.size].join(' ')))}
 const e=g.log.filter(l=>/PAGEERROR|^error/.test(l));if(e.length)console.log(e.slice(0,4).join('\n').slice(0,900))
}finally{await g.close()}
