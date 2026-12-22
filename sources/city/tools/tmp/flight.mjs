// The opening flight: is every point of it free, how fast does it go, and how does it look?  node tmp/flight.mjs out.jpg light [n] [mobile]
import fs from 'node:fs'
import {open,draw,settle} from '../tools/game.mjs'
import {createRequire} from 'node:module'
const sharp=createRequire('D:/Projects/_lod-tools/x.js')('sharp')
const [,,out='tmp/flight.jpg',light='night',n='12',mobile]=process.argv,N=+n
const g=await open({fly:true,light,port:+process.env.PORT||8391,width:mobile?844:1280,height:mobile?390:720,mobile:!!mobile,dpr:mobile?2:1,quality:mobile?'Performance':'High',query:'noflight=1',rain:process.env.RAIN?+process.env.RAIN:undefined})
try{
 await g.page.waitForFunction(()=>window.__race?.state==='run'&&window.__zone,null,{timeout:120000});await g.page.evaluate(()=>{window.__hold=true;document.getElementById('race').hidden=true;for(const e of document.querySelectorAll('header,#skipIntro'))e.style.visibility='hidden'});await settle(g.page);await draw(g.page,40)
 const r=await g.page.evaluate(async()=>{const {flight,SECONDS}=await import('/zone/flight.js'),d=window.__race.display,C=d.dbg.C.clone(),S=d.dbg.scene,space=S.userData.space,H=window.__zone.H,lift=H(window.__race.all[0].x,window.__race.all[0].z);const rest=d.dbg.C;const W=[];S.traverse(o=>{if(o.name==='zone wires')W.push(...o.geometry.attributes.position.array)});let wire=1e9,wireAt=null;let last=null,most=0,hits=[],low=99;const speed=[]
  for(let i=0;i<=900;i++){C.position.copy(rest.position);C.quaternion.copy(rest.quaternion);C.fov=rest.fov;C.position.y-=lift;flight(C,i/900,lift);const x=C.position.x,y=C.position.y+lift,z=C.position.z
   for(const [q,k]of[[1.1,3],[.7,7]])if(space.hit(x,y,z,q,k)){const h=hits[hits.length-1];if(h&&h[4]===k&&i-h[1]<=2)h[1]=i;else hits.push([i,i,+x.toFixed(1)+','+(y-H(x,z)).toFixed(1)+','+z.toFixed(1),q,k])}
   low=Math.min(low,y-H(x,z));for(let q=0;q<W.length;q+=6){const ax=W[q],ay=W[q+1],az=W[q+2],bx=W[q+3]-ax,by=W[q+4]-ay,bz=W[q+5]-az,u=Math.min(1,Math.max(0,((x-ax)*bx+(y-ay)*by+(z-az)*bz)/(bx*bx+by*by+bz*bz||1))),v=Math.hypot(ax+bx*u-x,ay+by*u-y,az+bz*u-z);if(v<wire){wire=v;wireAt=[+(i/900).toFixed(2),+x.toFixed(0),+y.toFixed(1),+z.toFixed(1)]}}if(last){const v=Math.hypot(x-last[0],y-last[1],z-last[2])/(SECONDS/900);most=Math.max(most,v);if(i%60===0)speed.push(Math.round(v))}last=[x,y,z]}
  return {wire:+wire.toFixed(2),wireAt,wires:W.length/6,hits,most:Math.round(most),low:+low.toFixed(2),speed}})
 console.log(JSON.stringify(r))
 const T=[];for(let i=0;i<N;i++){const t=i/(N-1);await g.page.evaluate(t=>window.__race.display.intro(t),t);await draw(g.page,i?8:40);T.push(await g.page.screenshot({type:'jpeg',quality:88}))}
 const w=640,h=mobile?296:360,cols=Math.min(4,N),rows=Math.ceil(N/cols),im=await Promise.all(T.map(b=>sharp(b).resize(w,h,{fit:'fill'}).toBuffer()))
 await sharp({create:{width:w*cols,height:h*rows,channels:3,background:'#000'}}).composite(im.map((input,i)=>({input,left:i%cols*w,top:Math.floor(i/cols)*h}))).jpeg({quality:86}).toFile(out)
 const e=g.log.filter(l=>/PAGEERROR|^error/.test(l));if(e.length)console.log(e.slice(0,4).join('\n').slice(0,900))
}finally{await g.close()}
