// what the processor does during the opening flight on the phone profile: top functions, own time and with their callees.   node tmp/flightprof.mjs [seconds]
import {open} from '../tools/game.mjs'
const sec=+process.argv[2]||8
const g=await open({fly:true,light:process.env.LIGHT||'night',port:+process.env.PORT||8391,width:844,height:390,mobile:true,dpr:2.5,cpu:6,quality:'Performance',uncapped:false})
try{
 const c=await g.page.context().newCDPSession(g.page);await c.send('Profiler.enable');await c.send('Profiler.setSamplingInterval',{interval:1000})
 await g.page.waitForFunction(()=>['intro','run'].includes(window.__race?.state),null,{timeout:180000,polling:50})
 const p0=await g.page.evaluate(()=>window.__zone.stream.pending)
 await c.send('Profiler.start');await g.page.waitForTimeout(sec*1000);const {profile:p}=await c.send('Profiler.stop')
 const p1=await g.page.evaluate(()=>({...window.__zone.stream}))
 const N=new Map(p.nodes.map(n=>[n.id,n])),self=new Map();p.samples.forEach((id,i)=>self.set(id,(self.get(id)||0)+(p.timeDeltas[i]||0)/1000))
 const own={},incl={},name=n=>{const f=n.callFrame;return (f.functionName||'(anon)')+' '+f.url.split('/').pop().split('?')[0]+':'+(f.lineNumber+1)}
 const walk=(n,seen)=>{const k=name(n),s=self.get(n.id)||0;own[k]=(own[k]||0)+s;let t=s;const s2=seen.has(k)?seen:new Set([...seen,k]);for(const id of n.children||[])t+=walk(N.get(id),s2);if(!seen.has(k))incl[k]=(incl[k]||0)+t;return t}
 const kids=new Set(p.nodes.flatMap(n=>n.children||[]));for(const n of p.nodes)if(!kids.has(n.id))walk(n,new Set)
 const top=(o,n)=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,n).map(([k,v])=>v.toFixed(0).padStart(6)+' ms  '+k).join('\n')
 console.log('pending',p0,'->',p1.pending,'built',p1.built,'max',p1.maxMs.toFixed(0));console.log('OWN\n'+top(own,24));console.log('WITH CALLEES\n'+top(incl,46))
}finally{await g.close()}
