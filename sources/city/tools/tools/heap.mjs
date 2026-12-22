// node tools/heap.mjs <phone|high> <light> [old] : biggest things held in memory by the page's script
import fs from 'node:fs'
const [,,prof='phone',light='day',old]=process.argv
process.env.DIST=old==='old'?'D:/Projects/_shibuya/old/dist/':'D:/Projects/Race-game-/dist/'
const {open,race,draw}=await import('file:///D:/Projects/_tokyo/tools/game.mjs')
const P={phone:{width:844,height:390,dpr:2.5,mobile:true,quality:'Performance'},high:{quality:'High'}}[prof]
const g=await open({...P,light,port:+process.env.PORT||8382})
try{await race(g.page);for(let k=0;k<200;k++){if(await g.page.evaluate(()=>!window.__zone?.stream||window.__zone.stream.pending===0))break;await draw(g.page,6)}
 await draw(g.page,60);const c=await g.ctx.newCDPSession(g.page);await c.send('HeapProfiler.enable');await c.send('HeapProfiler.collectGarbage');await c.send('HeapProfiler.collectGarbage')
 console.log(prof,light,old||'new','after collecting garbage',await g.page.evaluate(()=>Math.round(performance.memory.usedJSHeapSize/1048576)+' MB'))
 const parts=[];c.on('HeapProfiler.addHeapSnapshotChunk',e=>parts.push(e.chunk));await c.send('HeapProfiler.takeHeapSnapshot',{reportProgress:false})
 const s=JSON.parse(parts.join('')),f=s.snapshot.meta.node_fields,nf=f.length,T=s.snapshot.meta.node_types[0],N=s.nodes,S=s.strings,ef=s.snapshot.meta.edge_fields.length,ET=s.snapshot.meta.edge_types[0],E=s.edges
 const it=f.indexOf('type'),im=f.indexOf('name'),is=f.indexOf('self_size'),ie=f.indexOf('edge_count'),n=N.length/nf
 const by=new Map;let total=0;const big=[];const first=new Uint32Array(n+1);for(let i=0,e=0;i<n;i++){first[i]=e;e+=N[i*nf+ie];first[i+1]=e;const z=N[i*nf+is],k=T[N[i*nf+it]]+' '+S[N[i*nf+im]].slice(0,60);total+=z;by.set(k,(by.get(k)||0)+z);if(z>1048576)big.push([z,i])}
 console.log('snapshot',Math.round(total/1048576),'MB, things',n);for(const [k,v]of[...by].sort((a,b)=>b[1]-a[1]).slice(0,14))console.log((v/1048576).toFixed(1).padStart(7),'MB',k)
 // who holds the biggest: walk up two or three named edges
 const parent=new Int32Array(n).fill(-1),pe=new Int32Array(n);const q=[0];parent[0]=0;for(let h=0;h<q.length;h++){const i=q[h];for(let e=first[i];e<first[i+1];e++){const t=ET[E[e*ef]];if(t==='weak')continue;const to=E[e*ef+2]/nf;if(parent[to]<0){parent[to]=i;pe[to]=e;q.push(to)}}}
 const path=i=>{const o=[];for(let k=0;k<9&&i>0&&parent[i]>=0;k++){const e=pe[i],t=ET[E[e*ef]],x=E[e*ef+1];o.push(t==='element'||t==='hidden'?'['+x+']':S[x]);i=parent[i]}return o.join(' < ').slice(0,170)}
 big.sort((a,b)=>b[0]-a[0]);for(const [z,i]of big.slice(0,+process.env.TOP||40))console.log((z/1048576).toFixed(1).padStart(7),'MB',S[N[i*nf+im]].slice(0,40),'|',path(i))
}finally{await g.close()}
