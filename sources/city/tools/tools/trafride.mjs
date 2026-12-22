// A ride through the traffic as the player sees it: he follows the lanes, one picture every so often.   node trafride.mjs out.jpg    env L, Q, RAIN, N (12), EVERY (90 frames), SEED, SPEED (12), COLS (3), CAMERA, W, H
import {open,race,settle,put,draw} from './game.mjs'
import {createRequire} from 'node:module'
const sharp=createRequire('D:/Projects/_lod-tools/x.js')('sharp'),[out]=process.argv.slice(2),E=process.env,N=+E.N||12,W=+E.W||960,H=+E.H||540,cols=+E.COLS||3
const g=await open({port:+E.PORT||8431,light:E.L||'day',quality:E.Q||'High',width:W,height:H,dpr:1,rain:E.RAIN?+E.RAIN:undefined}),p=g.page
try{await race(p);await p.addStyleTag({content:'*{visibility:hidden!important}canvas{visibility:visible!important}'})
 await p.evaluate(([seed,cam])=>{window.__seed(seed);const r=window.__race;r.display.camera(cam);const F=window.__zone.stats.fleet,n=F.N,b=r.all[0];let l=n.lanes.filter(l=>l.rank>=2&&l.len>60&&Math.hypot(l.x[0],l.z[0])<260);l=l[Math.floor(Math.random()*l.length)];window.__ride={g:l,s:5};
  window.__go=(v,dt)=>{const R=window.__ride,F=window.__zone.stats.fleet;
   // behind a car of the traffic: not faster than it
   let gap=60;const sn=Math.sin(b.a),cs=Math.cos(b.a);for(const c of F.W.cars){if(c.off)continue;const f=(c.x-b.x)*sn-(c.z-b.z)*cs,q=(c.x-b.x)*cs+(c.z-b.z)*sn;if(f>0&&f<60&&Math.abs(q)<1.6)gap=Math.min(gap,f-7.5)}
   R.v=Math.max(0,Math.min(v,(R.v??v)+3*dt,gap*.8));R.s+=R.v*dt;while(R.s>R.g.len){R.s-=R.g.len;R.g=R.g.lane?R.g.outs[Math.floor(Math.random()*R.g.outs.length)]||n.lanes[0]:R.g.b}
   const g=R.g;let i=0;while(i<g.s.length-2&&g.s[i+1]<R.s)i++;const f=(R.s-g.s[i])/(g.s[i+1]-g.s[i]||1),x=g.x[i]+(g.x[i+1]-g.x[i])*f,z=g.z[i]+(g.z[i+1]-g.z[i])*f,t=Math.atan2(g.x[i+1]-g.x[i],g.z[i]-g.z[i+1]);let d=Math.atan2(Math.sin(t-b.a),Math.cos(t-b.a));b.a+=d*Math.min(1,dt*6);Object.assign(b,{x,z,v:R.v,vx:R.v*Math.sin(b.a),vz:-R.v*Math.cos(b.a),steer:d,cameraSpeed:R.v})}
  window.__go(0,.01)},[+E.SEED||5,E.CAMERA||'normal'])
 await settle(p,9000);await p.evaluate(()=>{const F=window.__zone.stats.fleet;F.W.clear();F.W.fill(window.__race.all[0],0)})
 const tiles=[],every=+E.EVERY||90;for(let k=0;k<N;k++){for(let n=0;n<every;n+=6){await p.evaluate(([v])=>{for(let i=0;i<6;i++){window.__go(v,1/60);if(i<5){const b=window.__race.all[0];window.__zone.stats.fleet.update(b.x,b.z,1,b,1/60)}}},[+E.SPEED||12]);await draw(p,1,1/60);await p.waitForTimeout(12)}await p.waitForTimeout(60);await draw(p,1,1/60);tiles.push(await p.screenshot())}
 const w=Math.round(W*(+E.SCALE||.66)),h=Math.round(H*(+E.SCALE||.66));await sharp({create:{width:w*cols,height:h*Math.ceil(N/cols),channels:3,background:'#000'}}).composite(await Promise.all(tiles.map(async(b,i)=>({input:await sharp(b).resize(w,h).toBuffer(),left:i%cols*w,top:Math.floor(i/cols)*h})))).jpeg({quality:86}).toFile(out);console.log('ok',out)
}catch(e){console.log('ERR',e.message.slice(0,700))}finally{const l=g.log.filter(l=>!/sigmaRadians|X3577|log zone/.test(l));if(l.length)console.log(l.slice(0,5).join('\n').slice(0,1500));await g.close()}
