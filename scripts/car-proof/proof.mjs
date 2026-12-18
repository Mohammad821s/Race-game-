// Pictures of every system of one car in the real game (headless Edge on this PC's graphics card):
//   node scripts/car-proof/proof.mjs <car id> <m|f> <output folder> [garage,day,cockpit,lock,night,rain,fire,burn,nitro,crash]   Q=Medium for the standard model
// Look at every picture. Run the steps one by one if the machine is slow.
import fs from 'node:fs'
import {open,race,place,draw} from './game.mjs'
import {createRequire} from 'node:module'
const sharp=createRequire((process.env.CAR_TOOLS||'D:/Projects/_lod-tools')+'/x.js')('sharp')
async function sheet(tiles,cols,w,h,out){const comp=[];for(const [i,t] of tiles.entries()){const left=i%cols*w,top=Math.floor(i/cols)*h;comp.push({input:await sharp(t.png).resize(w,h).toBuffer(),left,top},{input:Buffer.from(`<svg width="${w}" height="22"><rect width="${w}" height="22" fill="#000a"/><text x="5" y="16" font-size="14" font-family="Arial" fill="#fff">${t.label}</text></svg>`),left,top})}
 await sharp({create:{width:cols*w,height:Math.ceil(tiles.length/cols)*h,channels:3,background:'#444'}}).composite(comp).jpeg({quality:86}).toFile(out)}
const [,,id,who='m',out='k',steps='garage,day,cockpit,lock,night,rain,fire,burn,nitro,crash']=process.argv,want=new Set(steps.split(','))
const cars=(await import('../../dist/cars.js')).cars,car=cars.findIndex(c=>c[0]===id),O=out;fs.mkdirSync(O,{recursive:true})
const groups={},errors=new Set(),Q=process.env.Q||'Ultra';let port=8300+Math.floor(Math.random()*500)
const keep=async(g,sheetName,label)=>{let png;for(let i=0;!png;i++)try{png=await g.page.screenshot({type:'jpeg',quality:92,timeout:60000})}catch(e){if(i>2)throw e};fs.writeFileSync(`${O}/${sheetName}-${label.replace(/[^\w+-]+/g,'_')}.jpg`,png);(groups[sheetName]??=[]).push({png,label:`${id} ${label}`})}
const start=async o=>{const g=await open({car,driver:who,quality:Q,port:port++,width:1280,height:720,count:2,...o});await g.page.evaluate(()=>0);return g}
const end=async g=>{for(const l of g.log)if(!/404|sigmaRad|X3577|X4/.test(l))errors.add(l.slice(0,220));await g.close()}
// a camera fixed to the car: position and target in car space
const cam=(g,pos,look,fov=40)=>g.page.evaluate(([pos,look,fov])=>{window.__shot=pos?C=>{const r=__race.display.dbg.rigs[0].group;r.updateMatrixWorld(true);const w=q=>r.localToWorld(new __T.Vector3(...q));C.position.copy(w(pos));C.lookAt(w(look));C.fov=fov;C.updateProjectionMatrix()}:null},[pos,look,fov])
const mode=(g,m)=>g.page.evaluate(m=>__race.display.camera(m),m),set=(g,o)=>g.page.evaluate(o=>Object.assign(__race.all[0],o),o)
const views={'front':[[2.7,1.3,-4.6],[0,.5,0]],'side':[[6.6,.95,0],[0,.5,0]],'rear':[[-2.7,1.4,4.6],[0,.5,0]],'head-on':[[0,1.1,-6],[0,.5,0]],'tail-on':[[0,1.1,6],[0,.5,0]]}
if(want.has('garage')){
 for(const [name,paint] of [['default finish',null],['signal red','signal'],['arctic pearl','arctic'],['signature','signature']]){
  const g=await start({extra:paint?{marinaGarage:JSON.stringify({id:car,paints:cars.map((_,i)=>i===car?paint:'original'),finishVersion:3})}:{}})
  await g.page.waitForTimeout(3500);await keep(g,'garage',name)
  if(!paint){await g.page.mouse.move(640,350);await g.page.mouse.down();await g.page.mouse.move(1200,345,{steps:8});await g.page.mouse.up();await g.page.waitForTimeout(1200);await keep(g,'garage','default turned')}
  await end(g)}
}
for(const light of ['day','sunset'])if(want.has('day')){const g=await start({light});await race(g.page);await place(g.page,300,[60]);for(const [n,[p,l]] of Object.entries(views)){await cam(g,p,l);await draw(g.page,12);await keep(g,light,n)}
 if(light==='day'){await cam(g,null);for(const m of ['normal','immersive']){await mode(g,m);await draw(g.page,90);await keep(g,light,m+' camera')}}await end(g)}
if(want.has('cockpit')){const g=await start({camera:'cockpit'});await race(g.page);await place(g.page,300,[60]);for(const st of [-1,-.5,0,.5,1]){await set(g,{steer:st});await draw(g.page,90);await keep(g,'cockpit','steer '+st)}
 await set(g,{steer:0});for(const z of [60]){await draw(g.page,60)}
 await end(g)}
if(want.has('lock')){const g=await start({});await race(g.page);await place(g.page,300,[60]);for(const st of [-1,1]){await set(g,{steer:st});await cam(g,[st*1.9,1.5,-2.6],[0,.7,-.3],40);await draw(g.page,90);await keep(g,'lock','hands at full lock '+st);await cam(g,[0,1.25,-2.6],[0,.75,0],36);await draw(g.page,2);await keep(g,'lock','through the glass '+st)}await end(g)}
for(const [kind,q] of [['night','cloud=0&rain=0&wind=.1&direction=1&fog=0&lightning=0'],['rain','cloud=1&rain=1&wind=.6&direction=1&fog=.004&lightning=0']])if(want.has(kind)){
 const g=await start({light:'night',query:q});await race(g.page);await place(g.page,300,[60]);for(const n of ['front','rear','head-on','tail-on']){await cam(g,...views[n]);await draw(g.page,30);await keep(g,kind,n)}
 await set(g,{brake:true});await cam(g,...views.rear);await draw(g.page,6);await keep(g,kind,'rear braking');await cam(g,null);await draw(g.page,30);await keep(g,kind,'chase braking')
 if(kind==='rain'){await set(g,{brake:false});await g.page.evaluate(()=>{window.__go=1});await drive(g,40,90);await cam(g,[-3,1.2,6],[0,.4,1.5],40);await drive(g,40,3);await keep(g,kind,'spray at speed')}await end(g)}
// real movement along the track, keys as given
async function drive(g,v,n,extra={}){await g.page.evaluate(([v,n,extra])=>{window.__d??=320;const R=__race,{at}=__c,dt=1/60,pr=R.currentProfile(),s=Math.min(devicePixelRatio,pr.scale,Math.sqrt(pr.pixels/(innerWidth*innerHeight)))
 for(let k=0;k<n;k++){__d+=v*dt;R.all.forEach((b,i)=>{const d=__d+(i?90:0),q=at(d,i?4:0),e=at(d+1,i?4:0),a=Math.atan2(e.x-q.x,q.z-e.z);Object.assign(b,{x:q.x,z:q.z,a,v,vx:Math.sin(a)*v,vz:-Math.cos(a)*v,time:0,throttle:true,brake:false,boost:false,cameraSpeed:v,zoom:0},i?{}:extra)})
 R.display.drive(R.all,dt,Math.round(innerWidth*s),Math.round(innerHeight*s),null,pr,0)}},[v,n,extra])}
if(want.has('fire'))for(const light of ['day','night']){const g=await start({light});await race(g.page);const v=[[[0,.95,5.2],[0,.5,2.2],30],[[-1.6,.8,4.2],[0,.5,2.2],30]]
 for(const [i,c] of v.entries()){await cam(g,...c);let n=0;for(let k=0;k<40&&n<2;k++){await drive(g,45,3,{throttle:true,brake:true});const on=await g.page.evaluate(()=>{let m=0;__race.display.dbg.rigs[0].group.traverse(o=>{if(o.isInstancedMesh&&o.geometry.attributes.burst){for(const x of o.geometry.attributes.burst.array)m=Math.max(m,x)}});return m});if(k>6&&on>.3){await keep(g,'fire',`${light} flame ${i+1}.${++n}`)}}
  if(!n)await keep(g,'fire',`${light} NO FLAME ${i+1}`)}
 await end(g)}
if(want.has('nitro')){const g=await start({light:'night'});await race(g.page);await drive(g,60,60);await cam(g,null);await drive(g,70,80,{boost:true,zoom:1});await keep(g,'nitro','chase');await cam(g,[-2.4,1.3,6.5],[0,.6,1],40);await drive(g,70,20,{boost:true,zoom:1});await keep(g,'nitro','close');await end(g)}
if(want.has('burn')){const g=await start({});await race(g.page);await place(g.page,300,[60])
 await g.page.evaluate(()=>{window.__burn=n=>{const R=__race,pr=R.currentProfile();for(let i=0;i<n;i++){for(let k=0;k<2;k++)__c.simulate(R.all,{gas:true,brake:true,turn:window.__turn||0,assist:true},1/120,(window.__t=(window.__t||0)+1/120));R.display.drive(R.all,1/60,innerWidth,innerHeight,null,pr,0)}}})
 for(const [n,f,c] of [['1 s side',60,views.side],['2 s rear quarter',60,views.rear],['3 s low at the rear tyre',60,[[2.8,.6,3.2],[.6,.3,1.5]]]]){await cam(g,...c);await g.page.evaluate(f=>__burn(f),f);await keep(g,'burn',n)}
 await g.page.evaluate(()=>{window.__turn=1});await cam(g,null);await g.page.evaluate(()=>__burn(150));await keep(g,'burn','donut');await cam(g,[0,9,.01],[0,0,0],50);await g.page.evaluate(()=>__burn(30));await keep(g,'burn','donut from above')
 await end(g)}
if(want.has('crash')){const g=await start({camera:'cockpit',extra:{rushImpact:'high'}});await race(g.page);await place(g.page,300,[60])
 for(const m of ['cockpit','immersive']){await mode(g,m);await g.page.evaluate(()=>{const p=__race.all[0];p.vx=Math.sin(p.a)*25;p.vz=-Math.cos(p.a)*25;p.hit=0});await draw(g.page,60);await keep(g,'crash',m+' before')
 for(const [n,r,f] of [['wall ahead',0,-18],['shoved right',10,0]]){await g.page.evaluate(([r,f])=>{const p=__race.all[0],s=Math.sin(p.a),c=Math.cos(p.a);p.vx+=r*c+f*s;p.vz+=r*s-f*c;p.hit=.3},[r,f]);await draw(g.page,5);await keep(g,'crash',m+' '+n);await g.page.evaluate(()=>{__race.all[0].hit=0});await draw(g.page,90)}}
 await end(g)}
for(const [k,t] of Object.entries(groups))await sheet(t,Math.min(3,t.length),640,360,`${O}/sheet-${k}.jpg`)
console.log('done',Object.entries(groups).map(([k,t])=>k+':'+t.length).join(' '));console.log([...errors].join('\n'))
