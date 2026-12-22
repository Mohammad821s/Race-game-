// The graphics card is taken away in the middle of a drive and given back: is the town the same afterwards?
// node losetest.mjs <phone|high> <light> [rain]
import fs from 'node:fs'
import {open,race,draw,put,cam,settle} from './game.mjs'
const [kind='phone',light='night',rain]=process.argv.slice(2),port=+process.env.PORT||8301,phone=kind==='phone'
const g=await open({port,light,width:phone?844:1280,height:phone?390:720,dpr:phone?2:1,mobile:phone,quality:phone?'Performance':'High',rain:rain?+rain:undefined})
await race(g.page);await put(g.page,[8,30,0]);await settle(g.page)
const shot=async n=>{await cam(g.page,[0,1.7,38],[0,7,-20],60);await draw(g.page,40);const b=await g.page.screenshot({type:'png',timeout:60000});await fs.promises.writeFile(`D:/Projects/_shibuya/${process.env.TO||"tmp/lose"}/${kind}_${light}${rain?'_wet':''}_${n}.png`,b)}
await shot('a')
await g.page.evaluate(async()=>{
 const gl=window.__race.display.dbg.R.getContext(),x=gl.getExtension('WEBGL_lose_context');x.loseContext();await new Promise(r=>setTimeout(r,700));x.restoreContext();await new Promise(r=>setTimeout(r,900))})
await draw(g.page,30);await g.page.waitForTimeout(1500);await settle(g.page)
await shot('b')
console.log(kind,light,g.log.map(l=>l.slice(0,260)).join('\n')||'no messages')
await g.close()
