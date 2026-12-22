// Pictures of the trains in the game.   node trainshot.mjs <out.jpg> <light> <cols> <width> '[view, ..]'      env Q, W, H, MOBILE, DPR, DIST, PORT, RAIN, QUERY
// a view: {run: which line, car: which carriage, z or x: where its middle shall be, eye: [side, up, ahead] metres from it, look: the same, fov, n: name}      or world: {.., world:1, eye:[x, height over the ground, z], look:[..]}
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {open,race,draw,put,settle} from './game.mjs'
const [,,out,light,cols,width,list]=process.argv,E=process.env,dir='tmp/tshot_'+(E.PORT||8301);fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir,{recursive:true})
const rain=/rain/.test(light)?+(E.RAIN||.75):undefined,g=await open({light:/night/.test(light)?'night':/sunset/.test(light)?'sunset':'day',rain,quality:E.Q||'High',width:+E.W||1600,height:+E.H||900,mobile:!!E.MOBILE,dpr:+E.DPR||1,query:E.QUERY||''}),p=g.page,files=[]
try{await race(p);await p.addStyleTag({content:'body>*:not(canvas):not(#game):not(main){} #hud,#touch,#minimap,.hud,#cityBar{visibility:hidden!important}'})
 for(const [n,v]of JSON.parse(list).entries()){
  const at=await p.evaluate(v=>{const T=window.__zone.stats.trains,H=window.__zone.H;let c=null;if(v.run!==undefined){c=T.runs[v.run].cars[v.car||0];const far=()=>c.on?v.x!==undefined?Math.abs(c.x-v.x):Math.abs(c.z-v.z):1e9;for(let i=0;i<4000&&far()>.9;i++)T.update(0,0,1,1/20);if(far()>.9)return null}
    let e=v.eye,t=v.look||[0,2,0];if(!v.world){const sn=Math.sin(c.a),cs=Math.cos(c.a),w=q=>[c.x+cs*q[0]+sn*q[2],c.y+q[1],c.z+sn*q[0]-cs*q[2]];e=w(e);t=w(t)}else{e=[e[0],H(e[0],e[2])+e[1],e[2]];t=v.run!==undefined&&!v.look?[c.x,c.y+2,c.z]:[t[0],H(t[0],t[2])+t[1],t[2]]}
    window.__view={p:e,t,fov:v.fov||50};return {e,t,c:c&&[c.x,c.y,c.z].map(q=>+q.toFixed(1))}},v)
  if(!at){console.log('view',n,'never there');continue}
  await put(p,[at.e[0],at.e[2],0]);await p.evaluate(()=>{window.__cam=window.__view});await draw(p,3,0);for(let i=0;i<90;i++){await draw(p,2,0);await p.waitForTimeout(40);if(i>4&&await p.evaluate(()=>window.__zone.stream.pending===0&&(!window.__zone.stats.trains.full||window.__zone.stats.trains.full.ready||window.__zone.stats.trains.full.lost!==undefined)))break}
  await settle(p);const i=await draw(p,14,0),s=await p.evaluate(()=>{const T=window.__zone.stats.trains,l=[0,1,2,3].map(l=>T.cars.filter(c=>c.on&&c.level===l).length);return 'levels '+l.join('/')+' full '+T.cars.filter(c=>c.on&&c.whole).length+' loaded '+(T.full?T.full.ready?'yes':'no':'not asked')})
  const b=await p.evaluate(()=>{const r=window.__race;r.display.drive(r.all,0,window.innerWidth,window.innerHeight,null,r.currentProfile(),0);return r.display.dbg.R.domElement.toDataURL('image/jpeg',.93)}),f=`${dir}/${v.n||n}.jpg`;fs.writeFileSync(f,Buffer.from(b.split(',')[1],'base64'));files.push(f);console.log(v.n||n,JSON.stringify(at.c),i.calls,(i.tris/1e6).toFixed(2)+'M',s)}
}catch(e){console.log('ERR',e.message.slice(0,900))}
finally{const l=[...new Set(g.log)].filter(l=>!/sigmaRadians|X3577|log zone/.test(l)).join('\n').slice(0,2500);if(l)console.log(l);await g.close()}
if(files.length)console.log(execFileSync('node',['tools/sheet.mjs',out,cols,width,...files]).toString().trim())
