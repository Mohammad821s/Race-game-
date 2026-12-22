// The builder beside the page: does it end when the town is left, does it rest, and does it come back when a new chunk is wanted?   node tmp/leavetest.mjs
import {open,race,put,draw} from '../tools/game.mjs'
const g=await open({light:'day',port:+process.env.PORT||8391,width:844,height:390,mobile:true,dpr:1,quality:'Performance',uncapped:false}),p=g.page
const who=()=>p.workers().map(w=>w.url().split('/').pop().slice(0,24)).filter(u=>/builder/.test(u)).length
const st=()=>p.evaluate(()=>({pending:window.__zone.stream.pending,built:window.__zone.stream.built,gone:window.__zone.side.gone,by:window.__zone.side.built,asked:window.__zone.side.asked.size}))
try{
 await p.waitForFunction(()=>window.__zone?.stream?.firstFrame&&window.__zone.stream.pending===0,null,{timeout:180000,polling:50})
 console.log('town stands: builders',who(),JSON.stringify(await st()))
 await p.waitForTimeout(3600);console.log('after 3.6 s of rest: builders',who())
 await put(p,[-520,60,0]);await p.waitForTimeout(300);console.log('car set down far off: builders',who(),JSON.stringify(await st()));await p.waitForTimeout(2500);console.log('2.5 s later:',who(),JSON.stringify(await st()))
 await p.evaluate(()=>{document.getElementById('toGarage').click()});await p.waitForTimeout(1500)
 console.log('in the garage: builders',who(),await p.evaluate(()=>[window.__race.state,document.body.className,window.__zone.side.gone].join(' | ')))
 const e=g.log.filter(l=>/PAGEERROR|^error|builds the town/.test(l));console.log(e.slice(0,4).join('\n').slice(0,900)||'no errors')
}finally{await g.close()}
