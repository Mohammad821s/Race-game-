// The graphics card is taken away beside a train and beside cars of the traffic, and given back: do the light and the full ones come back as they were?   node losetraf.mjs <phone|high> <light>
import fs from 'node:fs'
import {createRequire} from 'node:module'
const sharp=createRequire('D:/Projects/_lod-tools/x.js')('sharp')
import {open,race,draw,put,settle} from './game.mjs'
const [kind='high',light='day']=process.argv.slice(2),phone=kind==='phone',out='D:/Projects/_shibuya/tmp/lose/';fs.mkdirSync(out,{recursive:true})
const g=await open({port:+process.env.PORT||8303,light,width:phone?844:1280,height:phone?390:720,dpr:phone?2:1,mobile:phone,quality:phone?'Performance':'High'}),p=g.page
try{await race(p);await put(p,[46,-130,0]);await settle(p,9000)
 await p.addStyleTag({content:'body *{visibility:hidden!important}canvas{visibility:visible!important}#minimap,#minimap *{visibility:hidden!important}'})
 console.log(await p.evaluate(()=>{const S=window.__zone.stats,t=S.trains,F=S.fleet,c=t.runs[0].cars[2],u=t.update,f=F.update,b=window.__race.all[0];for(let i=0;i<4000&&!(c.on&&Math.abs(c.z+150)<1.2);i++)u.call(t,0,0,1,1/20);let k=null;for(let i=0;i<60*150;i++){f.call(F,46,-130,1,b,1/60);if(i>1200&&i%20===0&&(k=F.W.cars.find(q=>!q.off&&!q.loose&&Math.hypot(q.x-46,q.z+130)<130&&!F.W.cars.some(o=>o!==q&&!o.off&&Math.hypot(o.x-q.x,o.z-q.z)<8))))break}
  t.update=(x,z,q)=>u.call(t,x,z,q,0);F.W.step=()=>{};const H=window.__zone.H,s=Math.sin(k.a),q=Math.cos(k.a),mx=(k.x+k.rx)/2,mz=(k.z+k.rz)/2,h=H(mx,mz);window.__views={train:{p:[c.x-3.4,c.y+2.2,c.z+6],t:[c.x,c.y+1.7,c.z-5],fov:55},car:{p:[mx+q*3.4+s*3.2,h+1.7,mz+s*3.4-q*3.2],t:[mx,h+.7,mz],fov:55}};return 'train '+[c.x,c.y,c.z].map(v=>v.toFixed(0))+'  car '+k.t.id+' at '+mx.toFixed(0)+','+mz.toFixed(0)}))
 const shot=async(v,n)=>{await p.evaluate(v=>{window.__cam=window.__views[v]},v);for(let i=0;i<120;i++){await draw(p,2,1/600);if(i>10&&await p.evaluate(()=>{const S=window.__zone.stats;return (S.trains.full?.ready||S.trains.full?.lost!==undefined||window.__cam===window.__views.car)&&[...S.fleet.near.kinds.values()].every(k=>k.ready||k.lost!==undefined)}))break;await p.waitForTimeout(40)}await draw(p,20,1/600);const f=`${out}${kind}_${light}_${v}_${n}.png`;await p.screenshot({path:f,timeout:60000});return [f,await p.evaluate(()=>{const S=window.__zone.stats;return 'full carriages '+S.trains.cars.filter(c=>c.whole).length+', full cars '+S.fleet.slots.filter(s=>s.whole).length})]}
 await draw(p,150)                                                                                     // the sky has faded in
 const a={};for(const v of['train','car'])a[v]=await shot(v,'a')
 await p.evaluate(async()=>{const gl=window.__race.display.dbg.R.getContext(),x=gl.getExtension('WEBGL_lose_context');x.loseContext();await new Promise(r=>setTimeout(r,700));x.restoreContext();await new Promise(r=>setTimeout(r,900))})
 await draw(p,20);await p.waitForTimeout(1200);await settle(p,9000)
 for(const v of['train','car']){const b=await shot(v,'b'),raw=f=>sharp(f).removeAlpha().raw().toBuffer(),[x,y]=await Promise.all([raw(a[v][0]),raw(b[0])]);let s=0,big=0;for(let i=0;i<x.length;i++){const d=Math.abs(x[i]-y[i]);s+=d;if(d>40)big++}console.log(v,'before:',a[v][1],' after:',b[1],' mean difference',(s/x.length).toFixed(2),' points far off',(big/x.length*100).toFixed(2)+'%')}
}catch(e){console.log('ERR',e.message.slice(0,500))}finally{const l=[...new Set(g.log)].filter(l=>!/sigmaRadians|X3577|log zone/.test(l));if(l.length)console.log(l.slice(0,8).join('\n').slice(0,2000));await g.close()}
