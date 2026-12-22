// free pictures on a track: node tshot.mjs out track light "ex,ey,ez>tx,ty,tz[>fov]" …
import fs from 'node:fs'
import {track} from './track.mjs'
import {draw} from './game.mjs'
const [,,out,t,light,...v]=process.argv,rain=/rain/.test(light)?.75:undefined
const g=await track(+t,{quality:process.env.Q||'High',light:light.replace(/rain/,'')||'day',rain,width:1280,height:720})
try{await g.page.evaluate(()=>{window.__race.display.intro?.(null)});await draw(g.page,30)
 for(const [i,s]of v.entries()){const [e,q,f]=s.split('>').map(a=>a.split(',').map(Number));await g.page.evaluate(([e,q,f])=>{window.__cam={p:e,t:q,fov:f||60};const b=window.__race.all[0];b.x=e[0];b.z=e[2]},[e,q,f?.[0]]);await draw(g.page,40);await g.page.waitForTimeout(300);await draw(g.page,10)
  const b=await g.page.evaluate(()=>{const r=window.__race;r.display.drive(r.all,1/60,innerWidth,innerHeight,null,r.currentProfile(),0);return r.display.dbg.R.domElement.toDataURL('image/jpeg',.9)});fs.writeFileSync(`${out}_${i}.jpg`,Buffer.from(b.split(',')[1],'base64'))}
}finally{console.log([...new Set(g.log)].filter(l=>!/sigmaRadians|X3577/.test(l)).join('\n').slice(0,500));await g.close()}
