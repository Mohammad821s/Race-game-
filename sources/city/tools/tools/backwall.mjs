// The car backs into a wall, all over the town: where does the race camera go?   node tools/backwall.mjs [places=240] [light=day] [out folder]     env DIST PORT MODE (normal|immersive)
import fs from 'node:fs'
import {open,race,draw,put,settle} from './game.mjs'
const [,,N='240',light='day',out='tmp/backwall']=process.argv,g=await open({light,port:+process.env.PORT||8301,width:1280,height:720});fs.mkdirSync(out,{recursive:true})
try{await race(g.page);if(process.env.MODE)await g.page.evaluate(m=>window.__race.display.camera(m),process.env.MODE)
 // the index of what is solid has to be complete first
 for(let i=0;i<60;i++){await draw(g.page,6);if(await g.page.evaluate(()=>window.__race.display.dbg.scene.userData.space?.done??i>40).catch(()=>true))break;await g.page.waitForTimeout(100)}
 const L=await g.page.evaluate(N=>import('/zone/collide.js').then(({gap,ground})=>{const {Z}=window.__zone,out=[],seen=new Set();let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647
  for(let t=0;t<60000&&out.length<N;t++){const x=(rnd()-.5)*1400,z=(rnd()-.5)*960,d=gap(x,z);if(d<2.2||d>2.5)continue;const e=.8,nx=gap(x+e,z)-gap(x-e,z),nz=gap(x,z+e)-gap(x,z-e),l=Math.hypot(nx,nz);if(l<1.2)continue
   const k=Math.round(x/25)+','+Math.round(z/25);if(seen.has(k))continue;seen.add(k);out.push([x,z,Math.atan2(nx/l,-nz/l)*180/Math.PI])}return out}),+N)
 console.log('places',L.length);const res=[]
 for(const p of L){await put(g.page,p);await draw(g.page,12);await settle(g.page,2500);await draw(g.page,50)
  res.push([...p,...await g.page.evaluate(()=>{const r=window.__race,b=r.all[0],C=r.display.dbg.C,H=window.__zone.H(b.x,b.z),dx=C.position.x-b.x,dz=C.position.z-b.z,s=Math.sin(b.a),c=Math.cos(b.a);return [+Math.hypot(dx,dz,C.position.y-H-1.2).toFixed(2),+(dx*s-dz*c).toFixed(2),+(dx*c+dz*s).toFixed(2),+(C.position.y-H).toFixed(2),+C.fov.toFixed(0)]})])}
 // along the car, across it, height over the street
 const bad=res.filter(([,,,d,along,side,up])=>Math.abs(along)<2.5&&Math.abs(side)<1.15&&up<1.45),near=[...res].sort((a,b)=>a[3]-b[3]);const q=res.map(r=>r[3]).sort((a,b)=>a-b)
 console.log('distance from the roof: least',q[0],'p5',q[Math.floor(q.length*.05)],'median',q[q.length>>1],'| inside the car',bad.length);console.log(near.slice(0,14).map(r=>r.map(v=>+v.toFixed(2)).join(' ')).join('\n'))
 for(const [i,r]of near.slice(0,9).entries()){await put(g.page,r.slice(0,3));await draw(g.page,12);await settle(g.page);await draw(g.page,60);const b=await g.page.evaluate(()=>{const r=window.__race;r.display.drive(r.all,1/60,innerWidth,innerHeight,null,r.currentProfile(),0);return r.display.dbg.R.domElement.toDataURL('image/jpeg',.9)});fs.writeFileSync(`${out}/${i} ${r[0].toFixed(0)}_${r[1].toFixed(0)} ${r[3]}.jpg`,Buffer.from(b.split(',')[1],'base64'))}
}catch(e){console.log('ERR',e.message.slice(0,500))}finally{await g.close()}
