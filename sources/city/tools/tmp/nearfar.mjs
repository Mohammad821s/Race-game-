// one place, near and far models from the same eye: node tmp/nearfar.mjs out.jpg light "ex,eh,ez>tx,th,tz@fov" ...
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {open,race,draw,put,cam,settle} from './../tools/game.mjs'
const [,,out,light,...V]=process.argv,g=await open({light,quality:process.env.Q||'High',width:1100,height:700,patch:[{file:'zone/tokyo.js',from:'const scale=D.houseLight/190,near=',to:'const scale=window.__sc||D.houseLight/190,near='},{file:'zone/kit.js',from:'const a=(e.near*Math.min(1.3,scale))**2,b=(e.far*scale)**2',to:'const a=(window.__nr??e.near)**2,b=(e.far*3)**2'},{file:'zone/kit.js',from:'if(!turned&&Math.hypot(x-lx,z-lz)<5&&ls===scale)return',to:''}]})
const files=[],dir='tmp/nearfar';fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir,{recursive:true})
try{await race(g.page);await g.page.addStyleTag({content:'#hud,#touch,#minimap,.hud,#cityBar{visibility:hidden!important}'})
 for(const v of V){const [a,b]=v.split('>'),[c,f]=b.split('@'),e=a.split(',').map(Number),t=c.split(',').map(Number),l=Math.hypot(t[0]-e[0],t[2]-e[2])||1;await put(g.page,[e[0]-(t[0]-e[0])/l*4,e[2]-(t[2]-e[2])/l*4,Math.atan2(t[0]-e[0],-(t[2]-e[2]))*180/Math.PI]);await cam(g.page,e,t,+f||54);await draw(g.page,24);await settle(g.page);await draw(g.page,8)
  for(const nr of [400,0]){const u=await g.page.evaluate(nr=>{window.__nr=nr;const r=window.__race;for(let i=0;i<2;i++)r.display.drive(r.all,1e-6,innerWidth,innerHeight,null,r.currentProfile(),0);return r.display.dbg.R.domElement.toDataURL('image/jpeg',.93)},nr),p=`${dir}/${files.length}_${nr?'near':'far'}.jpg`;fs.writeFileSync(p,Buffer.from(u.split(',')[1],'base64'));files.push(p)}}
}catch(e){console.log('ERR',e.message.slice(0,500))}finally{await g.close()}
console.log(execFileSync('node',['tools/sheet.mjs',out,'2','900',...files]).toString().trim())
