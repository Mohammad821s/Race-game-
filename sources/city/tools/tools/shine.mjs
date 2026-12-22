// The mirror of dry tar, several strengths side by side.   node tools/shine.mjs out.jpg <light> <width> "near,more,late,tar,blur" ... -- view view ...     (SHINE and TAR of zone/tokyo.js: near the car, how much more at the flattest, how late that comes, tone of the tar, blur)     env Q MOBILE RAIN; a view as in look.mjs
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {open,race,draw,put,cam,settle} from './game.mjs'
import {S,F} from './spots.mjs'
const [,,out,light,width,...rest]=process.argv,cut=rest.indexOf('--'),sets=rest.slice(0,cut),views=rest.slice(cut+1),dir='tmp/shine_'+(process.env.PORT||8301);fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir,{recursive:true})
const rain=/rain/.test(light)?+(process.env.RAIN||.75):undefined,g=await open({light:/night/.test(light)?'night':/sunset/.test(light)?'sunset':'day',rain,quality:process.env.Q||'High',width:+process.env.W||1280,height:+process.env.H||720,mobile:!!process.env.MOBILE,dpr:+process.env.DPR||1}),files=[]
try{await race(g.page);await g.page.addStyleTag({content:'body>*:not(canvas):not(#game):not(main){} #hud,#touch,#minimap,.hud,#cityBar{visibility:hidden!important}'})
 for(const v of views){const f=F[v],e=v.includes('>')?v.split('@')[0].split('>').map(q=>q.split(',').map(Number)):null
  if(e){await put(g.page,[e[0][0],e[0][2],Math.atan2(e[1][0]-e[0][0],-(e[1][2]-e[0][2]))*180/Math.PI]);await cam(g.page,e[0],e[1],+v.split('@')[1]||60)}else{await put(g.page,S[v]||f?.car||v.split(',').map(Number));await cam(g.page,f?.e,f?.t,f?.fov)}
  await draw(g.page,24);await settle(g.page)
  for(const s of sets){await g.page.evaluate(async s=>{const {U}=await import("/zone/walls.js"),[a,b,c,t,w]=s.split(",").map(Number);U.shine.value.set(a,b,c,w||.0126);if(t)U.tar.value=t},s);await draw(g.page,10)
   const b=await g.page.evaluate(()=>{const r=window.__race;r.display.drive(r.all,1/60,window.innerWidth,window.innerHeight,null,r.currentProfile(),0);return r.display.dbg.R.domElement.toDataURL('image/jpeg',.92)}),p=`${dir}/${files.length+10} ${v.slice(0,12).replace(/[>,.]/g,'_')} ${s}.jpg`;fs.writeFileSync(p,Buffer.from(b.split(',')[1],'base64'));files.push(p)}}
}catch(e){console.log('ERR',e.message.slice(0,500))}finally{const l=[...new Set(g.log)].filter(l=>!/sigmaRadians|X3577|log zone/.test(l)).join('\n').slice(0,900);if(l)console.log(l);await g.close()}
console.log(execFileSync('node',['tools/sheet.mjs',out,sets.length,width,...files]).toString().trim())
