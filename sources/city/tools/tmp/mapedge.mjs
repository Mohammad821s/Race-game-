// the small map at the closed ends of the town, and the big map
import fs from 'node:fs'
import {open,race,put,settle,draw} from '../tools/game.mjs'
const g=await open({light:'day',port:+process.env.PORT||8391,width:1280,height:720})
try{await race(g.page);const P=[['w',-636,60,-90],['e',598,30,90],['s',120,392,180],['n',-100,-392,0]]
 for(const [n,x,z,a]of P){await put(g.page,[x,z,a]);await settle(g.page);await draw(g.page,30);await g.page.evaluate(()=>{window.__hold=false});await g.page.waitForTimeout(500);await g.page.evaluate(()=>{window.__hold=true});await g.page.screenshot({path:`tmp/me_${n}.png`,timeout:60000})}
 await g.page.evaluate(()=>{window.__hold=false});await g.page.keyboard.press('KeyM');await g.page.waitForTimeout(2500);await g.page.screenshot({path:'tmp/me_big.png',timeout:60000})
 console.log(g.log.filter(l=>/PAGEERROR|^error/.test(l)).slice(0,3).join('\n')||'no errors')
}finally{await g.close()}
