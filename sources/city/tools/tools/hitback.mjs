// A car of the town is hit in the real game and finds back into its lane; seen from above and beside.  node hitback.mjs <out> <speed m/s> <side: rear|side|corner|touch> [seconds]
import {open,race,settle,put,draw} from './game.mjs'
const [out,v='12',how='side',secs='16']=process.argv.slice(2),g=await open({port:+process.env.PORT||8397,light:process.env.L||'day',quality:process.env.Q||'High',width:800,height:450}),p=g.page
try{await race(p);await put(p,[14,-60,180]);await settle(p,3000)
 const at=await p.evaluate(async([how,v])=>{window.__hold=true;const {gap}=await import('/zone/collide.js'),f=window.__zone.stats.fleet,b=window.__race.all[0];for(let k=0;k<60*120;k++){f.update(b.x,b.z,1,b,1/60);if(k%20)continue
   const turn={rear:0,corner:.5,side:1.57,touch:0}[how],off={corner:.6}[how]||0
   const i=f.W.cars.findIndex(c=>!c.off&&c.g?.lane&&!c.passing&&(how==='touch'||how==='rear'?c.v<.1&&c.still>.6:c.v>3)&&c.s>c.g.s0+22&&c.s<c.g.len-12&&Math.hypot(c.x-b.x,c.z-b.z)<150&&[3,5,7,9].every(d=>{const a=c.a+turn;return gap(c.x-Math.sin(a)*d,c.z+Math.cos(a)*d)>1.3})&&!f.W.cars.some(o=>o!==c&&!o.off&&Math.hypot(o.x-c.x,o.z-c.z)<14))
   if(i>=0){const c=f.W.cars[i],a=c.a+turn,d=how==='side'?7:9.5,lead=c.v*(d/v);window.__c=c;const mx=c.x-Math.sin(c.a)*(1.2+off)+Math.sin(c.a)*lead,mz=c.z+Math.cos(c.a)*(1.2+off)-Math.cos(c.a)*lead;return [mx-Math.sin(a)*d,mz+Math.cos(a)*d,a*57.2958,c.t.id,c.g.i]}}return null},[how,+v])
 if(!at)throw Error('no car found')
 await put(p,[at[0],at[1],at[2],+v])
 // the page's own frames, the camera looks down on the car that is hit
 await p.evaluate(()=>{const f=window.__zone.stats.fleet,H=window.__zone.H,c=window.__c,q=window.__log=[];const t0=performance.now();window.__cam={p:[c.x+9,H(c.x,c.z)+13,c.z+13],t:[c.x,H(c.x,c.z),c.z],fov:58};window.__tick=setInterval(()=>{const k=window.__cam;k.t=[k.t[0]+(c.x-k.t[0])*.2,H(c.x,c.z),k.t[2]+(c.z-k.t[2])*.2];k.p=[k.t[0]+9,k.t[1]+13,k.t[2]+13];const b=window.__race.all[0];if(b.v>0&&(c.loose||c.shock>f.W.time)){b.v*=.86;b.vx*=.86;b.vz*=.86}q.push([+((performance.now()-t0)/1000).toFixed(1),c.off?'off':c.loose?'slides':c.hand?c.hand.path?'by hand g'+c.gear:'thinks':c.g?.lane?'lane '+c.g.i:'way '+c.g?.i,+c.v.toFixed(1),+c.lat.toFixed(1),c.hazard?'haz':''].join(' '))},50);window.__hold=false})
 for(let i=0;i<9;i++){await p.waitForTimeout(i<2?450:(+secs*1000-900)/7);await p.screenshot({path:`${out}_${i}.png`})}
 const l=await p.evaluate(()=>{clearInterval(window.__tick);return window.__log}),r=[];for(const s of l){const k=s.split(' ').slice(1,3).join(' ');if(!r.length||r.at(-1).k!==k)r.push({k,s})}console.log(how,v,'m/s',at[3],'from lane',at[4],'|',r.map(q=>q.s).join(' > '))
}catch(e){console.log('ERR',e.message.slice(0,400))}finally{const l=g.log.filter(l=>!/sigmaRadians|X3577|log zone/.test(l));if(l.length)console.log(l.slice(0,5).join('\n').slice(0,1200));await g.close()}
