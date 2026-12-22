// node tools/cpuprof.mjs <phone|high> <light> <spot> [old] : which functions the frame spends its time in
import fs from 'node:fs'
const [,,prof='phone',light='day',spot='r246',old]=process.argv
process.env.DIST=old==='old'?'D:/Projects/_shibuya/old/dist/':'D:/Projects/Race-game-/dist/'
const {open,race,draw,put}=await import('file:///D:/Projects/_tokyo/tools/game.mjs')
const P={phone:{width:844,height:390,dpr:2.5,cpu:6,mobile:true,quality:'Performance'},balanced:{width:844,height:390,dpr:2.5,cpu:4,mobile:true,quality:'Balanced'},high:{quality:'High'}}[prof]
const g=await open({...P,light,port:+process.env.PORT||8381})
try{await race(g.page);for(let k=0;k<150;k++){if(await g.page.evaluate(()=>!window.__zone?.stream||window.__zone.stream.pending===0))break;await draw(g.page,6)}
 for(const s of spot.split(',')){
 await put(g.page,s.includes('/')?s.split('/').map(Number):s);await g.page.evaluate(()=>window.__race.display.camera('normal'));await draw(g.page,30)
 const c=await g.ctx.newCDPSession(g.page);await c.send('Profiler.enable');await c.send('Profiler.setSamplingInterval',{interval:200});await c.send('Profiler.start')
 const n=+process.env.N||90,t=await g.page.evaluate(n=>{const r=window.__race,b=r.all[0],p=r.currentProfile(),out=[];const k=Math.min(devicePixelRatio,p.scale,Math.sqrt(p.pixels/(innerWidth*innerHeight))),w=Math.round(innerWidth*k),h=Math.round(innerHeight*k),R=r.display.dbg.R,gl=R.getContext(),px=new Uint8Array(4)
   for(let i=0;i<n;i++){b.x+=Math.sin(b.a)*.4;b.z-=Math.cos(b.a)*.4;const a=performance.now();r.display.drive(r.all,1/60,w,h,null,p,0);out.push(performance.now()-a);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)}return out},n)
 const {profile}=await c.send('Profiler.stop'),self=new Map,by=new Map(profile.nodes.map(q=>[q.id,q])),dt=profile.timeDeltas
 profile.samples.forEach((id,i)=>{const q=by.get(id),f=q.callFrame,k=(f.functionName||'(anon)')+' '+f.url.split('/').pop().split('?')[0]+':'+(f.lineNumber+1);self.set(k,(self.get(k)||0)+dt[i]/1000)})
 const tot=[...self.values()].reduce((a,b)=>a+b,0),l=[...self].sort((a,b)=>b[1]-a[1]).slice(0,+process.env.TOP||24)
 const q=t.slice().sort((a,b)=>a-b);console.log('\n'+prof,light,s,'median',q[n>>1].toFixed(1),'p95',q[Math.floor(n*.95)].toFixed(1),'max',q[n-1].toFixed(1));for(const [k,v]of l)console.log((v/n).toFixed(2).padStart(7),'ms/frame ',k)}
}finally{await g.close()}
