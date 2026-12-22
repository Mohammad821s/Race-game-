// node tools/driveperf.mjs <phone|balanced|high> <light> [old] [frames] : a drive along the tour at 42 m/s, one picture every 1/60 s of travel; how long each takes
import fs from 'node:fs'
const [,,prof='phone',light='day',old='new',frames='1500']=process.argv
process.env.DIST=old==='old'?'D:/Projects/_shibuya/old/dist/':process.env.DIST2||'D:/Projects/Race-game-/dist/'
const {open,race,draw}=await import('file:///D:/Projects/_tokyo/tools/game.mjs')
const P={phone:{width:844,height:390,dpr:2.5,cpu:6,mobile:true,quality:'Performance'},phone4:{width:844,height:390,dpr:2.5,cpu:4,mobile:true,quality:'Performance'},balanced:{width:844,height:390,dpr:2.5,cpu:4,mobile:true,quality:'Balanced'},high:{quality:'High'},ultra:{quality:'Ultra'}}[prof]
const R=JSON.parse(fs.readFileSync('D:/Projects/_shibuya/tmp/route.json'))
const g=await open({...P,light,port:+process.env.PORT||8383})
try{await race(g.page);for(let k=0;k<150;k++){if(await g.page.evaluate(()=>!window.__zone?.stream||window.__zone.stream.pending===0))break;await draw(g.page,6)}
 await g.page.evaluate(()=>window.__race.display.camera('normal'))
 const c=process.env.PROF?await g.ctx.newCDPSession(g.page):null;if(c){await c.send('Profiler.enable');await c.send('Profiler.setSamplingInterval',{interval:250});await c.send('Profiler.start')}
 const f=await g.page.evaluate(([T,n,V])=>{const r=window.__race,b=r.all[0],p=r.currentProfile(),R=r.display.dbg.R,gl=R.getContext(),px=new Uint8Array(4),k=Math.min(devicePixelRatio,p.scale,Math.sqrt(p.pixels/(innerWidth*innerHeight))),w=Math.round(innerWidth*k),h=Math.round(innerHeight*k),Z=window.__zone.stream,out=[]
  // smooth the route a little and walk along it
  let i=0,u=0;const at=()=>{const a=T[i],c=T[Math.min(T.length-1,i+1)],s=Math.hypot(c[0]-a[0],c[1]-a[1])||1,t=Math.min(1,u/s);return [a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t]}
  let A=null;for(let q=0;q<n;q++){u+=V/60;for(;;){const a=T[i],c=T[i+1];if(!c)break;const s=Math.hypot(c[0]-a[0],c[1]-a[1]);if(u<s)break;u-=s;i++}if(i>=T.length-2)i=0
   const [x,z]=at(),l=T[Math.min(T.length-1,i+8)],want=Math.atan2(l[0]-x,-(l[1]-z));A=A===null?want:A+Math.atan2(Math.sin(want-A),Math.cos(want-A))*.12;Object.assign(b,{x,z,a:A,v:V,vx:V*Math.sin(A),vz:-V*Math.cos(A),steer:0,cameraSpeed:V})
   const t=performance.now();r.display.drive(r.all,1/60,w,h,null,p,0);const m=performance.now();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);out.push([m-t,performance.now()-t,Z.lastMs||0,Math.round(x),Math.round(z),R.info.render.triangles])}
  return out},[R,+frames,+process.env.V||42])
 if(c){const {profile}=await c.send('Profiler.stop'),self={},by=new Map(profile.nodes.map(q=>[q.id,q])),dt=profile.timeDeltas;profile.samples.forEach((id,i)=>{const f=by.get(id).callFrame,u=f.url.split('/').pop().split('?')[0],k=(f.functionName||'(anon)')+' '+u+(u.includes('three')?':'+f.columnNumber:f.lineNumber>=0?':'+(f.lineNumber+1):'');self[k]=(self[k]||0)+dt[i]/1000/+frames});fs.writeFileSync('D:/Projects/_shibuya/tmp/prof_'+old+'_'+prof+'.json',JSON.stringify(self))}
 const q=(a,p)=>{const s=a.slice().sort((x,y)=>x-y);return s[Math.min(s.length-1,Math.floor(s.length*p))].toFixed(1)},full=f.map(x=>x[1]),cpu=f.map(x=>x[0]),z=f.map(x=>x[2])
 console.log(old,prof,light,'drive',f.length,'frames: whole p50',q(full,.5),'p90',q(full,.9),'p95',q(full,.95),'p99',q(full,.99),'max',q(full,1),'| processor p50',q(cpu,.5),'p95',q(cpu,.95),'| building streets in',f.filter(x=>x[2]>.05).length,'frames, worst',q(z,1),'| over 33 ms',full.filter(t=>t>33).length,'over 50 ms',full.filter(t=>t>50).length)
 if(process.env.SLOW)console.log(f.map((x,i)=>[i,+x[1].toFixed(0),+x[2].toFixed(0),x[3],x[4]]).sort((a,b)=>b[1]-a[1]).slice(0,16).map(a=>a.join(' ')).join('\n'))
 console.log('heap',await g.page.evaluate(()=>Math.round(performance.memory.usedJSHeapSize/1048576)),'MB', JSON.stringify(g.log.filter(l=>/PAGEERROR|^error/.test(l)).slice(0,3)))
}finally{await g.close()}
