// node tools/look.mjs <out.jpg> <light> <cols> <width> view view ...    several free-camera pictures of the city on one sheet
// a view: a name of spots.mjs, or  name=ex,eh,ez>tx,th,tz[@fov]   (heights over the ground), or name=x,z,bearing (chase camera).   env Q W H MOBILE DPR DIST PORT RAIN
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {open,race,draw,put,cam,settle} from './game.mjs'
import {S,F} from './spots.mjs'
const [,,out,light,cols,width,...views]=process.argv,dir='tmp/look_'+(process.env.PORT||8301);fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir,{recursive:true})
const rain=/rain/.test(light)?+(process.env.RAIN||.75):undefined,g=await open({light:/night/.test(light)?'night':/sunset/.test(light)?'sunset':'day',rain,quality:process.env.Q||'High',width:+process.env.W||1600,height:+process.env.H||900,mobile:!!process.env.MOBILE,dpr:+process.env.DPR||1,query:process.env.QUERY||''})
const files=[]
try{
 await race(g.page);await g.page.addStyleTag({content:'body>*:not(canvas):not(#game):not(main){} #hud,#touch,#minimap,.hud,#cityBar{visibility:hidden!important}'})
 for(const v of views){let name=v,car,e,t,fov=54
  if(v.includes('=')){const [n,q]=v.split('=');name=n;if(q.includes('>')){const [a,b]=q.split('>'),[c,f]=b.split('@');e=a.split(',').map(Number);t=c.split(',').map(Number);fov=+f||54;const l=Math.hypot(t[0]-e[0],t[2]-e[2])||1;car=[e[0]-(t[0]-e[0])/l*4,e[2]-(t[2]-e[2])/l*4,Math.atan2(t[0]-e[0],-(t[2]-e[2]))*180/Math.PI]}else car=q.split(',').map(Number)}
  else{const f=F[v],s=S[v];car=s||f.car;e=f?.e;t=f?.t;fov=f?.fov}
  await put(g.page,car);await cam(g.page,e,t,fov);await draw(g.page,24);await settle(g.page);const i=await draw(g.page,14)
  const b=await g.page.evaluate(()=>{const r=window.__race;r.display.drive(r.all,1/60,window.innerWidth,window.innerHeight,null,r.currentProfile(),0);return r.display.dbg.R.domElement.toDataURL('image/jpeg',.92)}),p=`${dir}/${name}.jpg`;fs.writeFileSync(p,Buffer.from(b.split(',')[1],'base64'));files.push(p);console.log(name,i.calls,(i.tris/1e6).toFixed(2)+'M')}
}catch(e){console.log('ERR',e.message.slice(0,600))}
finally{const l=[...new Set(g.log)].filter(l=>!/sigmaRadians|X3577|log zone/.test(l)).join('\n').slice(0,1500);if(l)console.log(l);await g.close()}
if(files.length)console.log(execFileSync('node',['tools/sheet.mjs',out,cols,width,...files]).toString().trim())
