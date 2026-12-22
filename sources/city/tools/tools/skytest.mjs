// The live change of time and weather, through the real window, compared with a fresh start in the same light.
import fs from 'node:fs'
import {open,race,draw,put,cam,settle} from './game.mjs'
const [out,first='day']=process.argv.slice(2),port=+process.env.PORT||8301
const EYE={e:[0,1.7,38],t:[0,7,-20]},SPOT=[8,30,0]
const shot=async(g,name)=>{await cam(g.page,EYE.e,EYE.t,60);await draw(g.page,40);const b=await g.page.screenshot({type:'png',timeout:60000});await fs.promises.writeFile(`${out}_${name}.png`,b);return b}
const start=async(light,p,query='')=>{const g=await open({port:p,light,width:1280,height:720,query});await race(g.page);await put(g.page,SPOT);await settle(g.page);return g}
const g=await start(first,port)
const pics={}
pics[first+'0']=await shot(g,first+'0')
const change=async(hour,weather)=>{
 await cam(g.page,null)
 const t=await g.page.evaluate(async([hour,weather])=>{
  window.__hold=false
  await new Promise(r=>setTimeout(r,200))
  document.getElementById('toSky').click()
  await new Promise(r=>setTimeout(r,120))
  const open=document.getElementById('citySky').open,state=window.__race.state
  document.querySelector(`#skyHour [data-is=${hour}]`).click();document.querySelector(`#skyWeather [data-is=${weather}]`).click()
  const t=performance.now();document.getElementById('skyGo').click()
  await new Promise(r=>setTimeout(r,60))
  while(window.__race.state!=='run')await new Promise(r=>setTimeout(r,30))
  const ms=performance.now()-t
  await new Promise(r=>setTimeout(r,700));window.__hold=true
  return {open,state,ms:Math.round(ms),cover:document.getElementById('cityLoad').hidden,body:document.body.className,b:(({x,z,a,v})=>[x,z,a,v].map(n=>+n.toFixed(2)))(window.__race.all[0])}
 },[hour,weather])
 await put(g.page,SPOT);await settle(g.page)
 console.log(hour,weather,JSON.stringify(t))
}
for(const [h,w]of (process.env.STEPS||'sunset clear,night clear,night rain,day cloudy,day storm,day clear').split(',').map(s=>s.split(' '))){await change(h,w);pics[h+'_'+w]=await shot(g,h+'_'+w)}
console.log(g.log.join('\n')||'no messages')
await g.close()
