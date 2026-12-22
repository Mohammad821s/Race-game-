// Values of the town side by side in the running game.   node tools/tune.mjs out.jpg <light> <width> "tar=1.4;lift=.9" "shine=.155,.2,12,.0126" ... -- view view ...     the names are those of U in zone/walls.js (shine, tar, lift, signGain, relief, shopDay ...); SHINE, TAR and LIFT of zone/tokyo.js go there     env Q MOBILE RAIN; a view as in look.mjs (name of spots.mjs or x,z,deg)
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {open,race,draw,put,cam,settle} from './game.mjs'
import {S,F} from './spots.mjs'
const [,,out,light,width,...rest]=process.argv,cut=rest.indexOf('--'),sets=rest.slice(0,cut),views=rest.slice(cut+1),dir='tmp/tune_'+(process.env.PORT||8301);fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir,{recursive:true})
const rain=/rain/.test(light)?+(process.env.RAIN||.75):undefined,g=await open({light:/night/.test(light)?'night':/sunset/.test(light)?'sunset':'day',rain,quality:process.env.Q||'High',width:+process.env.W||1280,height:+process.env.H||720,mobile:!!process.env.MOBILE,dpr:+process.env.DPR||1}),files=[]
try{await race(g.page);await g.page.addStyleTag({content:'body>*:not(canvas):not(#game):not(main){} #hud,#touch,#minimap,.hud,#cityBar{visibility:hidden!important}'})
 for(const v of views){const f=F[v],e=v.includes('>')?v.split('@')[0].split('>').map(q=>q.split(',').map(Number)):null
  if(e){await put(g.page,[e[0][0],e[0][2],Math.atan2(e[1][0]-e[0][0],-(e[1][2]-e[0][2]))*180/Math.PI]);await cam(g.page,e[0],e[1],+v.split('@')[1]||60)}else{await put(g.page,S[v]||f?.car||v.split(',').map(Number));await cam(g.page,f?.e,f?.t,f?.fov)}
  await draw(g.page,24);await settle(g.page)
  for(const s of sets){await g.page.evaluate(async s=>{const {U}=await import("/zone/walls.js");window.__first??=Object.fromEntries(Object.entries(U).map(([k,u])=>[k,u.value?.clone?u.value.clone():u.value]));for(const k of["shine","tar","lift","signGain","relief","shopDay"])if(U[k].value?.copy)U[k].value.copy(window.__first[k]);else U[k].value=window.__first[k];for(const q of s.split(";").filter(Boolean)){const [k,v]=q.split("="),n=v.split(",").map(Number);if(U[k].value?.set)U[k].value.set(...n);else U[k].value=n[0]}},s);await draw(g.page,10)
   const b=await g.page.evaluate(()=>{const r=window.__race;r.display.drive(r.all,1/60,window.innerWidth,window.innerHeight,null,r.currentProfile(),0);return r.display.dbg.R.domElement.toDataURL('image/jpeg',.92)}),p=`${dir}/${files.length+10} ${v.slice(0,12).replace(/[>,.]/g,'_')} ${s.replace(/[;,]/g,'_').slice(0,40)}.jpg`;fs.writeFileSync(p,Buffer.from(b.split(',')[1],'base64'));files.push(p)}}
}catch(e){console.log('ERR',e.message.slice(0,500))}finally{const l=[...new Set(g.log)].filter(l=>!/sigmaRadians|X3577|log zone/.test(l)).join('\n').slice(0,900);if(l)console.log(l);await g.close()}
console.log(execFileSync('node',['tools/sheet.mjs',out,sets.length,width,...files]).toString().trim())
