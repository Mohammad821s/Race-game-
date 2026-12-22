// node shoot.mjs <out> [names,comma] [day,sunset,night,rain,rainnight]   env DIST Q PORT W H
import fs from 'node:fs'
import {open,race,draw,put,cam,settle} from './game.mjs'
import {S,F} from './spots.mjs'
const O=process.argv[2],only=process.argv[3]&&process.argv[3]!=='all'?process.argv[3].split(','):[...Object.keys(S),...Object.keys(F)],looks=(process.argv[4]||'day').split(',')
fs.mkdirSync(O,{recursive:true})
for(const l of looks){
 const rain=/rain/.test(l)?.75:undefined,light=/night/.test(l)?'night':/sunset/.test(l)?'sunset':'day'
 const t0=Date.now(),g=await open({light,rain,quality:process.env.Q||'High',width:+process.env.W||1600,height:+process.env.H||900,camera:process.env.CAM||'normal',car:+process.env.CAR||0,mobile:!!process.env.MOBILE,dpr:+process.env.DPR||1,query:process.env.QUERY||''})
 try{
  await race(g.page);console.log(l,'ready',((Date.now()-t0)/1000).toFixed(1)+'s')
  await g.page.addStyleTag({content:process.env.HUD?'':'body>*:not(canvas):not(#game):not(main){} #hud,#touch,#minimap,.hud,#cityBar{visibility:hidden!important}'})
  for(const n of only){const f=F[n],s=S[n];if(!f&&!s){console.log('no spot',n);continue}
   await put(g.page,s||f.car);await cam(g.page,f?.e,f?.t,f?.fov);await draw(g.page,40);await settle(g.page);const i=await draw(g.page,12)
   if(process.env.HUD)await g.page.screenshot({path:`${O}/${n}_${l}.jpg`,type:'jpeg',quality:88})
   else{const b=await g.page.evaluate(()=>{const r=window.__race;r.display.drive(r.all,1/60,window.innerWidth,window.innerHeight,null,r.currentProfile(),0);return r.display.dbg.R.domElement.toDataURL('image/jpeg',.9)});fs.writeFileSync(`${O}/${n}_${l}.jpg`,Buffer.from(b.split(',')[1],'base64'))}
   console.log(n,l,JSON.stringify(i))}
 }catch(e){console.log('ERR',e.message.slice(0,600))}
 finally{console.log([...new Set(g.log)].filter(l=>!/sigmaRadians|X3577/.test(l)).join('\n').slice(0,1500));await g.close()}
}
