// What the traffic costs: the same picture with and without it, by turns, in one page, the full cars loaded.   node trafcost.mjs <phone|balanced|high|ultra> <light> [x,z,a ...]      env ROUNDS (12), PASSES (4)
import {open,race,draw,put,settle} from './game.mjs'
const [prof='phone',light='night',...spots]=process.argv.slice(2),P={phone:{width:844,height:390,dpr:2.5,cpu:6,mobile:true,quality:'Performance'},balanced:{width:844,height:390,dpr:2.5,cpu:4,mobile:true,quality:'Balanced'},high:{quality:'High'},ultra:{quality:'Ultra'}}[prof]
const g=await open({...P,light,port:+process.env.PORT||8383}),p=g.page
try{await race(p);await p.evaluate(()=>window.__race.display.camera('normal'))
 for(const s of spots.length?spots:['14,-62,180','236,120,180','-60,14,90']){await put(p,s.split(',').map(Number));await settle(p,15000)
  await p.evaluate(()=>{const F=window.__zone.stats.fleet,b=window.__race.all[0];window.__m={A:[],B:[],near:[],full:[]};for(let i=0;i<60*25;i++)F.update(b.x,b.z,1,b,1/60)})
  // 'crowd': the player stands behind the place where most cars are together
  if(process.env.CROWD){const to=await p.evaluate(()=>{const F=window.__zone.stats.fleet,b=window.__race.all[0];let best=null;for(let i=0;i<60*60;i++){F.update(b.x,b.z,1,b,1/60);if(i%20)continue;const C=F.W.cars.filter(c=>!c.off);for(const c of C){const n=C.filter(o=>Math.hypot(o.x-c.x,o.z-c.z)<18).length;if(!best||n>best.n){best={n,x:c.x-Math.sin(c.a)*9,z:c.z+Math.cos(c.a)*9,a:c.a*180/Math.PI};if(n>=6)return best}}}return best});await put(p,[to.x,to.z,to.a]);await settle(p,6000);console.log('crowd of',to.n,'at',to.x.toFixed(0),to.z.toFixed(0))}
  for(let pass=0;pass<(+process.env.PASSES||4);pass++){
   // let the kinds that are near come in
   for(let i=0;i<60;i++){await draw(p,2,1/600);if(i>3&&await p.evaluate(()=>[...window.__zone.stats.fleet.near.kinds.values()].every(k=>k.ready||k.lost!==undefined)))break;await p.waitForTimeout(40)}
   await p.evaluate(rounds=>{const r=window.__race,R=r.display.dbg.R,gl=R.getContext(),q=r.currentProfile(),k=Math.min(devicePixelRatio,q.scale,Math.sqrt(q.pixels/(innerWidth*innerHeight))),w=Math.round(innerWidth*k),h=Math.round(innerHeight*k),px=new Uint8Array(4),F=window.__zone.stats.fleet,b=r.all[0],m=window.__m,n=F.count
    const one=()=>{const t=performance.now();r.display.drive(r.all,1/60,w,h,null,q,0);const c=performance.now();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return [c-t,performance.now()-t,R.info.render.calls,R.info.render.triangles]}
    for(let i=0;i<rounds;i++)for(const [on,o]of[[1,m.A],[0,m.B]]){F.W.limit=on?n:0;for(let j=0;j<4;j++)one();if(on){m.near.push(F.W.cars.filter(c=>!c.off&&Math.hypot(c.x-b.x,c.z-b.z)<120).length);m.full.push(F.slots.filter(s=>s.whole).length)}for(let j=0;j<12;j++)o.push(one())}F.W.limit=n},+process.env.ROUNDS||12)}
  const r=await p.evaluate(()=>{const {A,B,near,full}=window.__m,m=(l,k,q=.5)=>{const s=l.map(x=>x[k]).sort((x,y)=>x-y);return s[Math.floor(s.length*q)]},f=v=>+v.toFixed(2),avg=l=>+(l.reduce((s,v)=>s+v,0)/l.length).toFixed(1),F=window.__zone.stats.fleet
   let geo=0,tex=0;for(const k of F.near.kinds.values()){for(const q of k.meshes||[])geo+=q.geometry.attributes.position.count*24+q.geometry.index.count*4;for(const t of k.pages||[])if(t)tex+=(t.mipmaps||[]).reduce((s,v)=>s+(v.data?.byteLength||0),0)}
   return {near:avg(near),full:avg(full)+'/'+Math.max(...full),cpu:[f(m(B,0)),f(m(A,0))],whole:[f(m(B,1)),f(m(A,1))],slow:[f(m(B,1,.95)),f(m(A,1,.95))],calls:[m(B,2),m(A,2)],tris:[m(B,3),m(A,3)],kinds:[...F.near.kinds.values()].filter(k=>k.ready).length,geoMB:f(geo/1e6),texMB:f(tex/1e6)}})
  console.log(prof,light,s,JSON.stringify(r))}
}catch(e){console.log('ERR',e.message.slice(0,400))}finally{const l=g.log.filter(l=>/PAGEERROR|^error/.test(l));if(l.length)console.log(l.slice(0,4).join('\n').slice(0,900));await g.close()}
