// the road of a race track from the race camera, dry by day and at sunset:  node tmp/trackroad.mjs <track> <light> out.jpg
import fs from 'node:fs'
import {track} from '../tools/track.mjs'
import {draw} from '../tools/game.mjs'
const [,,t,light,out]=process.argv,g=await track(+t,{quality:'High',light,width:1280,height:720,port:+process.env.PORT||8301})
try{await g.page.evaluate(()=>{window.__race.state='run';const s=document.getElementById('signal');if(s)s.textContent=''});await g.page.addStyleTag({content:'body>*:not(canvas):not(#game):not(main){} #hud,#touch,#minimap,.hud,#cityBar,#brief,#briefing{visibility:hidden!important}'})
 await g.page.evaluate(()=>window.__race.display.intro?.(null));await draw(g.page,90);await g.page.waitForTimeout(1500);await draw(g.page,60)
 const b=await g.page.evaluate(()=>{const r=window.__race;r.display.drive(r.all,1/60,innerWidth,innerHeight,null,r.currentProfile(),0);return r.display.dbg.R.domElement.toDataURL('image/jpeg',.9)});fs.writeFileSync(out,Buffer.from(b.split(',')[1],'base64'))
}finally{console.log([...new Set(g.log)].filter(l=>!/sigmaRadians|X3577/.test(l)).join('\n').slice(0,400));await g.close()}
