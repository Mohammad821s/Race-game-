// The same places in one version, time and dice stopped: run it once for each version (TAG=a DIST=.../dist/, TAG=b DIST=...), then py/samelook.py a-b says how many points differ.   TAG=a DIST=... PORT=8421 node tmp/samelook.mjs <light> <quality> x,z,deg ...
import fs from 'node:fs'
const [,,light,quality,...views]=process.argv
const {open,race,draw,put,settle}=await import('../tools/game.mjs')
const still=()=>{const n=performance.now.bind(performance);window.__still=null;performance.now=()=>window.__still??n();let s=7;Math.random=()=>{s=(s*16807)%2147483647;return s/2147483647}}
const dir='tmp/samelook/'+process.env.TAG;fs.mkdirSync(dir,{recursive:true})
const g=await open({light:/night/.test(light)?'night':/sunset/.test(light)?'sunset':'day',rain:/rain/.test(light)?.75:undefined,quality,width:1280,height:720,hook:still})
try{await race(g.page);await g.page.addStyleTag({content:'body>*:not(canvas):not(#game):not(main){} #hud,#touch,#minimap,.hud,#cityBar{visibility:hidden!important}'})
 for(const v of views){const q=v.split(',').map(Number);await put(g.page,q);await draw(g.page,20);await settle(g.page,5000);await draw(g.page,8)
  const b=await g.page.evaluate(()=>{const r=window.__race;window.__still=1e6;for(let i=0;i<3;i++)r.display.drive(r.all,1e-6,window.innerWidth,window.innerHeight,null,r.currentProfile(),0);const u=r.display.dbg.R.domElement.toDataURL('image/png');window.__still=null;return u})
  fs.writeFileSync(`${dir}/${light}_${quality}_${v.replace(/,/g,'_')}.png`,Buffer.from(b.split(',')[1],'base64'))}
}catch(e){console.log('ERR',e.message.slice(0,500))}finally{await g.close()}
