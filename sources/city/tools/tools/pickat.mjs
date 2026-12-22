// node tools/pickat.mjs light "ex,eh,ez>tx,th,tz@fov" out.jpg [x,y ...]   (picture 1600x900): saves the picture and prints what each pixel shows (name, instance, world point)
import fs from 'node:fs'
import {open,race,draw,put,cam,settle} from './game.mjs'
const [,,light,v,out,...px]=process.argv,[a,b]=v.split('>'),[c,f]=b.split('@'),e=a.split(',').map(Number),t=c.split(',').map(Number),l=Math.hypot(t[0]-e[0],t[2]-e[2])||1,g=await open({light,quality:process.env.Q||'High'})
try{await race(g.page);await g.page.addStyleTag({content:'#hud,#touch,#minimap,.hud,#cityBar{visibility:hidden!important}'});await put(g.page,[e[0]-(t[0]-e[0])/l*4,e[2]-(t[2]-e[2])/l*4,Math.atan2(t[0]-e[0],-(t[2]-e[2]))*180/Math.PI]);await cam(g.page,e,t,+f||54);await draw(g.page,30);await settle(g.page);await draw(g.page,6)
 const p=await g.page.evaluate(()=>{const r=window.__race;r.display.drive(r.all,1/60,window.innerWidth,window.innerHeight,null,r.currentProfile(),0);return r.display.dbg.R.domElement.toDataURL('image/jpeg',.93)});fs.writeFileSync(out,Buffer.from(p.split(',')[1],'base64'))
 for(const q of px){const [x,y]=q.split(',').map(Number);console.log(q,await g.page.evaluate(([x,y])=>{const {C,T,scene}=window.__race.display.dbg,r=new T.Raycaster();r.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),C);r.far=900;const o=[]
  scene.traverseVisible(m=>{if(!m.isMesh||/ghost/.test(m.name)||!m.geometry?.attributes.position||m.material?.isShaderMaterial)return;try{const h=[];m.raycast(r,h);if(h.length){h.sort((a,b)=>a.distance-b.distance);o.push([+h[0].distance.toFixed(2),m.name,h[0].instanceId??h[0].batchId,h[0].point.toArray().map(v=>+v.toFixed(3)),m.material.name||m.material.type,h[0].uv?.toArray().map(v=>+v.toFixed(3)),h[0].face&&m.geometry.attributes.tone?[...m.geometry.attributes.tone.array.slice(h[0].face.a*4,h[0].face.a*4+4)]:null])}}catch{}})
  o.sort((a,b)=>a[0]-b[0]);return JSON.stringify(o.slice(0,2))},[x,y]))}
}finally{await g.close()}
