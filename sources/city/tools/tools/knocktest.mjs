// node tools/knocktest.mjs out.jpg [light] [kmh]   drives the car into one of every kind of loose thing and shows it in the air and at rest
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {open,race,draw,put,cam,settle} from './game.mjs'
const [,,out,light='day',kmh='65']=process.argv,V=+kmh/3.6,dir='tmp/knock_'+(process.env.PORT||8301);fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir,{recursive:true})
const g=await open({light,quality:process.env.Q||'High'}),files=[]
try{await race(g.page);await g.page.addStyleTag({content:'#hud,#touch,#minimap,.hud,#cityBar{visibility:hidden!important}'});await draw(g.page,20)
 const picks=await g.page.evaluate(async()=>{const C=await import('./zone/collide.js'),K=await (await fetch('zone/kit.json')).json(),o=[];
  for(const re of[/^cone$/,/^board$/,/^bike$/,/^bin$/,/^bag$/,/^boxes$/,/^v\d+$/,/^crate$/,/^pot_a$/,/^tables$/]){let best=null;for(const id in K){if(!re.test(id))continue;for(const p of K[id]){const x=p[0]/100,z=p[1]/100;for(let k=0;k<16;k++){const a=k*Math.PI/8;let ok=9;for(let t=1.2;t<14;t+=.4)ok=Math.min(ok,C.gap(x-Math.sin(a)*t,z+Math.cos(a)*t));for(let t=1.2;t<9;t+=.6)ok=Math.min(ok,C.gap(x+Math.sin(a)*t,z-Math.cos(a)*t)+.6);if(!best||ok>best.ok)best={ok,id,x,z,a}}}}if(best)o.push(best)}return o})
 for(const p of picks){const s=Math.sin(p.a),c=Math.cos(p.a);await put(g.page,[p.x-s*13,p.z+c*13,p.a*180/Math.PI,V]);await cam(g.page,[p.x-s*1+c*6.5,1.9,p.z+c*1+s*6.5],[p.x+s*3.2,.9,p.z-c*3.2],58);await draw(g.page,10,0);await settle(g.page)
  const run=(sec,name)=>g.page.evaluate(([sec,V,a])=>{const r=window.__race,b=r.all[0],S=r.display.dbg.scene,n0=(S.userData.noises||[]).length,k=window.__zone;let hits=0;const N=S.userData.noises;for(let t=0;t<sec;t+=1/60){b.x+=b.vx/60;b.z+=b.vz/60;r.display.drive(r.all,1/60,innerWidth,innerHeight,null,r.currentProfile(),0);hits+=N.length;N.length=0}
    const L=(k.kit||k.stats?.kit)?.loose?.bodies.filter(q=>q.e)||[];return {hits,bodies:L.map(q=>[q.e.id,+q.v.length().toFixed(1),+q.p.y.toFixed(2),+q.still.toFixed(2)]),v:+Math.hypot(b.vx,b.vz).toFixed(2),pic:r.display.dbg.R.domElement.toDataURL('image/jpeg',.9)}},[sec,V,p.a])
  const t=13/V,a=await run(t+.16),b=await run(2.6);for(const [k,q]of[['fly',a],['rest',b]]){const f=`${dir}/${p.id}_${k}.jpg`;fs.writeFileSync(f,Buffer.from(q.pic.split(',')[1],'base64'));files.push(f);console.log(p.id,k,'hits',q.hits,'v',q.v,JSON.stringify(q.bodies))}}
}catch(e){console.log('ERR',e.message.slice(0,900))}
finally{const l=[...new Set(g.log)].filter(l=>!/sigmaRadians|X3577|log zone/.test(l)).join('\n').slice(0,1500);if(l)console.log(l);await g.close()}
if(files.length)console.log(execFileSync('node',['tools/sheet.mjs',out,'4','560',...files]).toString().trim())
