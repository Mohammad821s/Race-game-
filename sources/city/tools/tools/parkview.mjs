// The player's car stands in a lane of the real game; do the others pass it? Seen from above.  node parkview.mjs <out> <kind: two|multi|one> [seconds] [turn in degrees]
import {open,race,settle,put} from './game.mjs'
const [out,kind='two',secs='24',turn='0']=process.argv.slice(2),W=+process.env.W||800,g=await open({port:+process.env.PORT||8398,light:process.env.L||'day',quality:process.env.Q||'High',width:W,height:Math.round(W*.5625),mobile:!!process.env.PHONE}),p=g.page
try{await race(p);await put(p,[14,-60,180]);await settle(p,2500)
 const at=await p.evaluate(async([kind,turn])=>{const {point,way}=await import('/zone/traffic.js');window.__hold=true;const f=window.__zone.stats.fleet,b=window.__race.all[0],N=f.N,L=N.lanes
  // a lane beside others the same way (multi), beside one against it (two), or alone (one)
  const kindOf=l=>{let same=0,against=0;const m=(l.s0+l.s1)/2,q=[0,0];point(l,m,q);const a=way(l,m);for(const o of L)if(o!==l)for(let s=o.s0;s<o.s1;s+=4){const r=point(o,s,[0,0]);if(Math.hypot(r[0]-q[0],r[1]-q[1])<4.6){Math.cos(way(o,s)-a)>0?same=1:against=1;break}}return same?'multi':against?'two':'one'}
  for(let k=0;k<60*240;k++){f.update(b.x,b.z,1,b,1/60);if(k%15)continue
   const c=f.W.cars.find(c=>!c.off&&!c.passing&&c.g?.lane&&c.v>3&&c.g.s1-c.s>62&&c.s>c.g.s0+4&&Math.hypot(c.x-b.x,c.z-b.z)<260&&kindOf(c.g)===kind)
   if(c){const s=c.s+34,q=point(c.g,s,[0,0]),a=way(c.g,s);window.__g=c.g;return [q[0],q[1],a*57.2958+turn,c.t.id,c.g.i]}}return null},[kind,+turn])
 if(!at)throw Error('no place found')
 await put(p,[at[0],at[1],at[2],0])
 await p.evaluate(()=>{const f=window.__zone.stats.fleet,H=window.__zone.H,b=window.__race.all[0],q=window.__log=[],t0=performance.now();window.__ticks=[f.W.passed,f.W.time];window.__cam={p:[b.x+13,H(b.x,b.z)+21,b.z+15],t:[b.x,H(b.x,b.z),b.z],fov:62};window.__tick=setInterval(()=>{for(const c of f.W.cars){if(c.off)continue;const d=Math.hypot(c.x-b.x,c.z-b.z);if(d<16){const k=c.i+' '+(c.hand?'by hand':c.passing?'passing':'lane')+(c.v<.2?' stands':'');if(c.__k!==k){c.__k=k;q.push(((performance.now()-t0)/1000).toFixed(1)+' '+c.t.id+' '+k)}}}},50);window.__hold=false})
 for(let i=0;i<12;i++){await p.waitForTimeout(+secs*1000/12);await p.screenshot({path:`${out}_${String(i).padStart(2,'0')}.png`})}
 console.log(kind,'in front of',at[3],'lane',at[4],'at',at[0].toFixed(0),at[1].toFixed(0),'|',(await p.evaluate(()=>{clearInterval(window.__tick);return window.__log})).join(' > '))
}catch(e){console.log('ERR',e.message.slice(0,400))}finally{const l=g.log.filter(l=>!/sigmaRadians|X3577|log zone/.test(l));if(l.length)console.log(l.slice(0,5).join('\n').slice(0,1200));await g.close()}
