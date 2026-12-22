// what the builder beside the page holds in memory (its own JavaScript heap and array buffers), while it works and once it is done.   node tmp/workermem.mjs
import {open} from '../tools/game.mjs'
const g=await open({light:'night',port:+process.env.PORT||8391,width:844,height:390,mobile:true,dpr:2,quality:'Performance',uncapped:false})
try{
 const b=await g.browser.newBrowserCDPSession(),list=async()=>(await b.send('Target.getTargets')).targetInfos.filter(t=>/worker/.test(t.type)&&/builder/.test(t.url))
 await g.page.waitForFunction(()=>window.__zone?.stream?.firstFrame&&window.__zone.stream.pending===0,null,{timeout:180000,polling:50})
 const [w]=await list();const {sessionId}=await b.send('Target.attachToTarget',{targetId:w.targetId,flatten:false});let id=0;const ask=(method,params={})=>new Promise(ok=>{const n=++id;const f=e=>{const m=JSON.parse(e.message);if(m.id===n){b.off('Target.receivedMessageFromTarget',f);ok(m.result)}};b.on('Target.receivedMessageFromTarget',f);b.send('Target.sendMessageToTarget',{sessionId,message:JSON.stringify({id:n,method,params})})})
 const mb=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,+(v/1048576).toFixed(1)]))
 console.log('town stands',JSON.stringify(mb(await ask('Runtime.getHeapUsage'))));await ask('HeapProfiler.collectGarbage');console.log('swept     ',JSON.stringify(mb(await ask('Runtime.getHeapUsage'))))
 console.log('page      ',JSON.stringify(mb(await (await g.page.context().newCDPSession(g.page)).send('Runtime.getHeapUsage'))))
}finally{await g.close()}
