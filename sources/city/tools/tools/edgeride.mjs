// The player stands before the barrier at an exit; pictures while cars drive out and in.  node edgeride.mjs <out> <lane> [seconds] [back]
import {open,race,settle,draw,cam,put} from './game.mjs'
import fs from 'node:fs'
const [out,lane,secs='40',back='26']=process.argv.slice(2),g=await open({port:+process.env.PORT||8393,light:process.env.L||'day',quality:process.env.Q||'High',width:960,height:540}),p=g.page
const {network,way}=await import('file:///D:/Projects/_shibuya/wt/dist/zone/traffic.js'),N=network(JSON.parse(fs.readFileSync('D:/Projects/_shibuya/wt/dist/zone/lanes.json')))
try{await race(p);const l=N.lanes[+lane],out_=l.leave,s=out_?l.s1:l.s0,a=way(l,s)+(out_?0:Math.PI);let k=0;while(k<l.s.length-1&&l.s[k]<s-.01)k++;const x=l.x[k],z=l.z[k],sn=Math.sin(a),cs=-Math.cos(a),side=+process.env.SIDE||5
 await put(p,[x-sn*back-cs*-side*-1*0+Math.cos(a)*side,z-cs*back+Math.sin(a)*side,a*57.3]);await cam(p,[x-sn*16+Math.cos(a)*side*.6,3.2,z-cs*16+Math.sin(a)*side*.6],[x+sn*22,1,z+cs*22],58);await settle(p,8000)
 // time runs without the page's own frames: steps of the traffic, a picture when something happens at the edge
 let n=0;const say=[]
 // two cars are sent: one that drives out, one that comes in (where the lane does)
 await p.evaluate(async([lane,out_])=>{window.__hold=true;const {point,way}=await import('/zone/traffic.js'),f=window.__zone.stats.fleet,b=window.__race.all[0];f.update(b.x,b.z,1,b,1/60);const l=f.N.lanes[lane],free=f.W.cars.filter(c=>!c.off&&c.g&&Math.hypot(c.x-b.x,c.z-b.z)>60);
  const send=(c,s,v)=>{c.g.on.splice(c.g.on.indexOf(c),1);c.g=l;l.on.push(c);const o=point(l,s,[0,0]),a=way(l,s);Object.assign(c,{s,v,x:o[0],z:o[1],a,rx:o[0]-Math.sin(a)*c.base,rz:o[1]+Math.cos(a)*c.base,link:l.outs[0]||null,lat:0,goal:0,wait:0,passing:0,born:f.W.time+Math.random()})}
  if(out_){send(free[0],l.s1-34,8);send(free[1],l.s1-52,8)}else send(free[0],5,8)},[+lane,!!out_])
 for(let t=0;t<+secs*4&&n<9;t++){const st=await p.evaluate(([lane])=>{const f=window.__zone.stats.fleet,b=window.__race.all[0];b.vx=b.vz=b.v=0;for(let i=0;i<15;i++)f.update(b.x,b.z,1,b,1/60);const l=f.N.lanes[lane];return l.on.map(c=>[c.t.id,+(c.s-l.s0).toFixed(1),+(c.s-l.s1).toFixed(1),+c.v.toFixed(1),+c.fade.toFixed(2)])},[+lane])
  if(t%4===3){await draw(p,2);await p.screenshot({path:`${out}_${n++}.png`});say.push(JSON.stringify(st))}}
 console.log(say.join('\n')||'nobody came');console.log(await p.evaluate(()=>{const W=window.__zone.stats.fleet.W;return `came ${W.came} went ${W.went} stuck ${W.stuck}`}))
}catch(e){console.log('ERR',e.message.slice(0,500))}finally{const l=g.log.filter(l=>!/sigmaRadians|X3577|log zone/.test(l));if(l.length)console.log(l.slice(0,5).join('\n').slice(0,1500));await g.close()}
