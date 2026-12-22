// Is a chunk the same whoever builds it? And does the town stand when the worker is missing, silent or dies?   node tmp/sametown.mjs same|missing|silent|dies|broken [phone]
import {open} from '../tools/game.mjs'
const [,,what='same',prof='pc']=process.argv,phone=prof==='phone'
const hook=what==='dies'?()=>{const W=window.Worker;window.Worker=class extends W{constructor(u,o){super(u,o);if(String(u).includes('builder.js'))setTimeout(()=>{window.__killed=performance.now();this.terminate()},+localStorage.killAfter||900)}}}:undefined
const orig=await import('../tools/lib.mjs')
const g=await open({light:'night',port:+process.env.PORT||8391,width:phone?844:1280,height:phone?390:720,mobile:phone,dpr:phone?2.5:1,cpu:phone?6:0,quality:phone?'Performance':'High',uncapped:false,hook,
 query:'noflight=1',patch:what==='missing'?[{file:'zone/beside.js',from:"'./builder.js'",to:"'./nothere.js'"}]:what==='silent'?[{file:'zone/beside.js',from:"w.postMessage({key,size,opts,body,det})",to:"0"}]:what==='broken'?[{file:'zone/beside.js',from:"postMessage({key,size,",to:"postMessage({key:key+'x',size,"}]:[]})
try{
 await g.page.waitForFunction(()=>window.__zone?.stream?.firstFrame,null,{timeout:180000,polling:50})
 const say=()=>g.page.evaluate(()=>{const s=window.__zone.stream,q=window.__zone.side;return {now:Math.round(performance.now()),pending:s.pending,built:s.built,sync:Math.round(window.__zone.stats.sync),total:Math.round(window.__zone.stats.total),gone:q.gone,asked:q.asked.size,made:q.made.size,byWorker:q.built}})
 console.log(what,prof,JSON.stringify(await say()))
 if(what!=='same'){for(let i=0;i<14;i++){await g.page.waitForTimeout(1500);const s=await say();if(i%3===0||!s.pending)console.log(JSON.stringify(s));if(!s.pending)break}}
 else console.log(JSON.stringify(await g.page.evaluate(async()=>{
  const {beside}=await import('/zone/beside.js'),{buildChunk}=await import('/zone/tokyo-build.js'),T=await import('/vendor/three.module.min.js').catch(()=>import('three')),{Z,chunks}=window.__zone
  const opts={detail:true,step:9},s=beside(250,opts);let same=0,arrays=0,bad=[],ball=0,flat=0
  for(const c of chunks)s.ask(c.key,true,true)
  while(s.asked.size&&!s.gone)await new Promise(r=>setTimeout(r,20))
  for(const c of chunks){const g=buildChunk(Z,c.cell,{...opts,want:{walls:true,ground:true,extra:true,signs:true}});let r;do r=g.next();while(!r.done);const a=r.value,b=s.made.get(c.key).o
   if(JSON.stringify(Object.keys(a))!==JSON.stringify(Object.keys(b)))bad.push(c.key+' parts')
   for(const k of['lights','solid'])if(JSON.stringify(a[k])!==JSON.stringify(b[k]))bad.push(c.key+' '+k)
   for(const k in a)if(a[k]?.position){for(const n in a[k]){arrays++;const p=a[k][n],q=b[k][n];if(p.constructor!==q.constructor||p.length!==q.length||p.some((v,i)=>v!==q[i]))bad.push(c.key+' '+k+'.'+n)}
    const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(a[k].position,3));G.computeBoundingSphere();const S=G.boundingSphere,B=b[k].ball;flat=Math.max(flat,Math.abs(S.center.x-B[0]),Math.abs(S.center.y-B[1]),Math.abs(S.center.z-B[2]),Math.abs(S.radius-B[3]));ball++}
   same++}
  return {chunks:same,arrays,different:bad.length,first:bad.slice(0,5),balls:ball,ballsOff:flat}})))
 const e=g.log.filter(l=>/PAGEERROR|^error|builds the town/.test(l));if(e.length)console.log(e.slice(0,4).join('\n').slice(0,900))
}finally{await g.close()}
