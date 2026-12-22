// Every kind of car of the traffic in the real game, seen from close by.   node fleetnear.mjs <out.jpg> [id,id..]    env L=light, Q=quality, RAIN, DIST, OVER, PORT, FAR=1 (also from 45 and 95 m), W=width of a picture
import {open,race,settle,put,draw} from './game.mjs'
import {createRequire} from 'node:module'
const sharp=createRequire('D:/Projects/_lod-tools/x.js')('sharp'),[out,list]=process.argv.slice(2),w=+process.env.W||640,h=Math.round(w*.5625),far=!!process.env.FAR
const g=await open({port:+process.env.PORT||8393,light:process.env.L||'day',quality:process.env.Q||'High',width:w,height:h,dpr:1,rain:process.env.RAIN?+process.env.RAIN:undefined}),p=g.page
try{await race(p);await p.addStyleTag({content:'*{visibility:hidden!important}canvas{visibility:visible!important}#minimap,#minimap *{visibility:hidden!important}'})
 const ids=await p.evaluate(want=>{const F=window.__zone.stats.fleet,W=F.W,b=window.__race.all[0];window.__types=[...new Set(F.types||W.cars.map(c=>c.t))];let T=window.__types;if(want)T=T.filter(t=>want.includes(t.id));W.fill(b);W.clear();for(const [i,c]of W.cars.entries()){const t=T[i%T.length];Object.assign(c,{t,len:t.len,hw:t.wide/2,nose:t.nose,tail:t.len-t.nose,base:t.base})}W.fill(b);return T.map(t=>t.id)},list?.split(','))
 const rows=[]
 for(const id of ids){
  // the car of this kind that stands or drives freely, the player's car well behind it
  const at=await p.evaluate(async id=>{const F=window.__zone.stats.fleet,W=F.W,b=window.__race.all[0];for(let n=0;n<1500;n++){const c=W.cars.filter(c=>!c.off&&c.t.id===id&&c.g?.lane&&c.g.len-c.s>14&&!W.cars.some(o=>o!==c&&!o.off&&Math.hypot(o.x-c.x,o.z-c.z)<9)).sort((x,y)=>Math.hypot(x.x-b.x,x.z-b.z)-Math.hypot(y.x-b.x,y.z-b.z))[0];if(c&&n>30)return [c.x,c.z,c.a,c.i];F.update(b.x,b.z,1,b,1/60)}return null},id)
  if(!at){console.log(id,'not met');continue}
  const [x,z,a,i]=at;await put(p,[x-Math.sin(a)*19,z+Math.cos(a)*19,a*180/Math.PI]);await settle(p,12000)
  const shots=[];for(const [side,ahead,up,look,fov]of[[4.2,5.6,1.5,.7,40],[6.4,.3,1.25,.75,40],[4.2,-6.2,1.7,.7,40],...far?[[6,44,2,.8,12],[6,-94,3,.8,6]]:[]]){
   await p.evaluate(([i,side,ahead,up,look,fov])=>{const c=window.__zone.stats.fleet.W.cars[i],H=window.__zone.H,m=c.nose-c.len/2,s=Math.sin(c.a),k=Math.cos(c.a),x=c.x+s*m,z=c.z-k*m,ex=x+k*side+s*ahead,ez=z+s*side-k*ahead,q=(c.len/4.6);window.__cam={p:[x+(ex-x)*(Math.abs(ahead)<20?q:1),H(ex,ez)+up,z+(ez-z)*(Math.abs(ahead)<20?q:1)],t:[x,H(x,z)+look,z],fov}},[i,side,ahead,up,look,fov])
   for(let n=0;n<120;n++){await draw(p,1,1/600);if(await p.evaluate(i=>{const F=window.__zone.stats.fleet;return !!F.near.ready(F.W.cars[i].t)},i))break;await p.waitForTimeout(50)}await draw(p,4,1/600);await p.waitForTimeout(60);await draw(p,1,0);shots.push(await p.screenshot({timeout:60000}))}
  await p.evaluate(()=>window.__cam=null);rows.push([id,shots]);console.log(id,at.map(v=>+v.toFixed(1)).join(','))}
 const n=rows[0][1].length,tag=t=>Buffer.from(`<svg width="${w}" height="26"><rect width="${w}" height="26" fill="#000a"/><text x="8" y="18" font-family="Arial" font-size="15" fill="#fff">${t}</text></svg>`)
 await sharp({create:{width:w*n,height:h*rows.length,channels:3,background:'#000'}}).composite(rows.flatMap(([id,s],r)=>[...s.map((b,i)=>({input:b,left:i*w,top:r*h})),{input:tag(id),left:0,top:r*h}])).jpeg({quality:90}).toFile(out);console.log(out)
}catch(e){console.log('ERR',e.message.slice(0,700))}finally{const l=g.log.filter(l=>!/sigmaRadians|X3577|log zone/.test(l));if(l.length)console.log(l.slice(0,5).join('\n').slice(0,1500));await g.close()}
