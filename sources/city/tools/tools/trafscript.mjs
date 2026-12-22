// How long the traffic's own script takes, frame by frame, on the weak-phone profile (processor 6 x slower).  node trafscript.mjs [light] [x,z,a ...]
import {open,race,put,settle,draw} from './game.mjs'
const [light='night',...spots]=process.argv.slice(2),g=await open({width:844,height:390,dpr:2.5,cpu:6,mobile:true,quality:'Performance',light,port:+process.env.PORT||8384})
try{await race(g.page)
 for(const s of spots.length?spots:['14,-62,180','236,120,180']){await put(g.page,s.split(',').map(Number));await settle(g.page,20000)
  const r=await g.page.evaluate(()=>{const F=window.__zone.stats.fleet,W=F.W,b=window.__race.all[0],run=n=>{const l=[];for(let i=0;i<n;i++){const off=W.cars.filter(c=>c.off).length,t=performance.now();F.update(b.x,b.z,1,b,1/60);l.push([performance.now()-t,off])}return l},f=v=>+v.toFixed(2),sum=l=>{const s=l.map(x=>x[0]).sort((a,b)=>a-b);return {mean:f(s.reduce((a,b)=>a+b,0)/s.length),half:f(s[s.length>>1]),p95:f(s[Math.floor(s.length*.95)]),max:f(s.at(-1)),off:f(l.reduce((a,x)=>a+x[1],0)/l.length)}}
   run(600);const calm=sum(run(1500));
   // the player drives through the town at 40 m/s: cars fall behind and come back all the time
   const l=[];const x0=b.x,z0=b.z;for(let i=0;i<1500;i++){b.x=x0+Math.sin(i/400)*260;b.z=z0+Math.cos(i/400)*260-260;b.vx=Math.cos(i/400)*39;b.vz=-Math.sin(i/400)*39;l.push(...run(1))}b.x=x0;b.z=z0;b.vx=b.vz=0
   return {calm,driving:sum(l)}})
  console.log(light,s,JSON.stringify(r))}
}catch(e){console.log('ERR',e.message.slice(0,400))}finally{await g.close()}
