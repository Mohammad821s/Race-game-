// The setting, the see-through truck and Photo Mode among the cars.  node fleetui.mjs <out>
import {open,race,settle,put,draw} from './game.mjs'
const [out='shots/fleet/ui']=process.argv.slice(2),g=await open({port:+process.env.PORT||8396,light:'day',quality:'High',width:1280,height:720}),p=g.page,wait=ms=>p.waitForTimeout(ms)
try{await race(p);await put(p,[14,-60,180]);await settle(p)
 // a tall car right behind the player
 const n=await p.evaluate(()=>{const f=window.__zone.stats.fleet,b=window.__race.all[0];for(let k=0;k<60*120;k++){f.update(b.x,b.z,1,b,1/60);if(k%20)continue;const c=f.W.cars.find(c=>!c.off&&!c.loose&&c.v<.05&&c.still>1&&c.g?.lane&&c.t.high>1.6&&c.s>20);if(c){window.__c=c.i;const a=c.a,d=c.nose+4.2;Object.assign(b,{x:c.x+Math.sin(a)*d,z:c.z-Math.cos(a)*d,a,v:0,vx:0,vz:0});return [c.t.id,c.x,c.z]}}return null})
 console.log('behind the player:',n);await settle(p,4000);await draw(p,40);await p.screenshot({path:out+'_veil.png'})
 console.log('veil',await p.evaluate(()=>{const f=window.__zone.stats.fleet;return [f.eye,f.W.cars[window.__c].near]}))
 // the setting
 await p.evaluate(()=>{window.__hold=false});await wait(300);await p.keyboard.press('Escape');await wait(500);await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(b=>/^Settings$/i.test(b.textContent.trim())||b.id==='settings'||b.getAttribute('aria-label')==='Settings');b?.click()});await wait(600)
 await p.evaluate(()=>document.querySelector('#settingsPanel [data-tab="driving"]')?.click());await wait(400);await p.evaluate(()=>document.querySelector('[aria-label="City traffic"]')?.scrollIntoView({block:'center'}));await wait(200);await p.screenshot({path:out+'_set.png'})
 const pick=async t=>{await p.evaluate(t=>[...document.querySelectorAll('[aria-label="City traffic"] button')].find(b=>b.textContent===t).click(),t);await wait(200);return p.evaluate(()=>{const f=window.__zone.stats.fleet;return [f.W.limit,f.W.cars.filter(c=>!c.off).length,localStorage.rushTraffic]})}
 console.log('few',await pick('Few'),'off',await pick('Off'),'normal',await pick('Normal'))
}catch(e){console.log('ERR',e.message.slice(0,500))}finally{const l=g.log.filter(l=>!/sigmaRadians|X3577|log zone/.test(l));if(l.length)console.log(l.slice(0,6).join('\n').slice(0,2000));await g.close()}
