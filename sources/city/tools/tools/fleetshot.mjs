// The traffic in the real game.  node fleetshot.mjs <out> <list of shots>   env L=day|sunset|night, Q=quality, RAIN=0..1, SECS=how long it runs before the picture, SEED
// a shot: name=x,z,heading  (camera of the game behind the car)  or name=ex,eh,ez,tx,th,tz[,fov] (free camera, heights over the ground)
import {open,race,settle,put,draw,cam} from './game.mjs'
const [out,...list]=process.argv.slice(2),S=+process.env.SECS||12
const m=process.env.PHONE?{width:844,height:390,mobile:true,dpr:2}:{width:1600,height:900}
const g=await open({port:+process.env.PORT||8391,light:process.env.L||'day',quality:process.env.Q||'High',...m,query:process.env.QUERY||'',rain:process.env.RAIN?+process.env.RAIN:undefined}),p=g.page
try{await race(p)
 console.log('cars',await p.evaluate(()=>!!window.__zone.stats.fleet))
 for(const one of list){const [name,v]=one.split('='),q=v.split(',').map(Number),free=q.length>4
  await cam(p,null);await put(p,free?[q[3],q[5],0]:q);if(free&&process.env.AWAY){const [ax,az]=process.env.AWAY.split(',').map(Number);await put(p,[ax,az,0])}
  await settle(p)
  if(free)await cam(p,q.slice(0,3),q.slice(3,6),q[6]||54)
  // the world runs on: 60 steps a second, pictures only now and then
  const r=await p.evaluate(async([secs])=>{const f=window.__zone.stats.fleet,b=window.__race.all[0],t=performance.now();for(let i=0;i<secs*60;i++)f.update(b.x,b.z,1,b,1/60);return {ms:+((performance.now()-t)/(secs*60)).toFixed(3),on:f.W.cars.filter(c=>!c.off).length,near:f.W.cars.filter(c=>!c.off&&Math.hypot(c.x-b.x,c.z-b.z)<90).map(c=>[c.t.id,Math.round(c.x),Math.round(c.z),+c.v.toFixed(1),c.signal])}},[S])
  await draw(p,3);const i=await draw(p,1);await p.waitForTimeout(150);await draw(p,1);await p.screenshot({path:`${out}_${name}.png`,timeout:60000});console.log(name,JSON.stringify(r),JSON.stringify(i))}
}catch(e){console.log('ERR',e.message.slice(0,600))}finally{const l=g.log.filter(l=>!/sigmaRadians|X3577|log zone/.test(l));if(l.length)console.log(l.slice(0,6).join('\n').slice(0,2500));await g.close()}
