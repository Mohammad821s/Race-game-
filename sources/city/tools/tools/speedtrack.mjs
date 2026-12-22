// The same measure as speed.mjs on a race track: node speedtrack.mjs <phone|balanced|high> <light> <track> [old]
process.env.DIST=process.argv[5]==='old'?'D:/Projects/_shibuya/old/dist/':'D:/Projects/Race-game-/dist/'
const {track}=await import('./track.mjs')
const [,,prof='phone',light='day',tr='0']=process.argv
const P={phone:{width:844,height:390,dpr:2.5,cpu:6,mobile:true,quality:'Performance'},balanced:{width:844,height:390,dpr:2.5,cpu:4,mobile:true,quality:'Balanced'},high:{quality:'High'}}[prof]
const g=await track(+tr,{...P,light,count:+process.env.CARS||2,port:+process.env.PORT||8380})
try{
 await g.page.evaluate(()=>{window.__hold=false});await g.page.waitForFunction(()=>!['brief'].includes(window.__race.state),null,{timeout:120000}).catch(()=>{});await g.page.waitForTimeout(1500);await g.page.evaluate(()=>{window.__hold=true;window.__race.state='run';window.__race.display.intro(null);window.__race.display.camera('normal')})
 const r=await g.page.evaluate(async([n,NP])=>{const m=await import('./circuit.js'),r=window.__race,R=r.display.dbg.R,gl=R.getContext(),p=r.currentProfile(),iw=innerWidth,ih=innerHeight,k=Math.min(devicePixelRatio,p.scale,Math.sqrt(p.pixels/(iw*ih))),w=Math.round(iw*k),h=Math.round(ih*k),px=new Uint8Array(4),b=r.all[0],out={}
  const one=()=>r.display.drive(r.all,1/60,w,h,null,p,0),done=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)
  for(let s=0;s<NP;s++){const i=Math.floor((s+.35)/NP*m.points.length),q=m.points[i],u=m.points[(i+3)%m.points.length],X=q.x??q[0],Z=q.z??q[1],X2=u.x??u[0],Z2=u.z??u[1];Object.assign(b,{x:X,z:Z,a:Math.atan2(X2-X,-(Z2-Z)),v:0,vx:0,vz:0,steer:0});for(let j=0;j<40;j++)one()
   R.info.autoReset=false;R.info.reset();one();const c={draws:R.info.render.calls,ktri:Math.round(R.info.render.triangles/1e3)};R.info.autoReset=true
   const cpu=[],full=[];for(let j=0;j<n;j++){b.x+=Math.sin(b.a)*.4;b.z-=Math.cos(b.a)*.4;done();const a=performance.now();one();const t=performance.now();done();cpu.push(t-a);full.push(performance.now()-a)}
   const q2=(a,f)=>+a.slice().sort((x,y)=>x-y)[Math.floor(a.length*f)].toFixed(1);out[s]={...c,view:w+'x'+h,cpu:q2(cpu,.5),ms:q2(full,.5),p95:q2(full,.95)}}
  out.heap=Math.round((performance.memory?.usedJSHeapSize||0)/1048576);return out},[60,6])
 for(const s in r)console.log(process.argv[5]||'new',prof,light,'track',tr,s,JSON.stringify(r[s]))
 const err=g.log.filter(l=>/PAGEERROR|^error/.test(l));if(err.length)console.log('LOG',err.slice(0,3).map(l=>l.slice(0,300)))
}finally{await g.close()}
