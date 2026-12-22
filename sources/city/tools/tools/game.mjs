// The real game in headless Edge on the graphics card, frames stepped by hand, with a free camera (window.__cam).
import fs from 'node:fs'
import {serve,chromium,GPU} from './lib.mjs'
export const DIST=(process.env.DIST||'D:/Projects/Race-game-/dist/').replace(/([^/])$/,'$1/')
export async function open({port=+process.env.PORT||8301,width=1600,height=900,query='',track=8,light='day',quality='High',distance='Normal',car=0,driver='m',camera='normal',count=2,uncapped=true,dpr=1,mobile=false,cpu=0,slow=cpu,fly=false,hook,rain,patch=[]}={}){
 // OVER: a folder whose files stand in for those of zone/ (cars that are only tried out never lie in the game's own folder)
 const over=process.env.OVER?Object.fromEntries(fs.readdirSync(process.env.OVER).map(f=>['/zone/'+f,process.env.OVER.replace(/([^/])$/,'$1/')+f])):{},server=await serve({'/':DIST,...over},port)
 const browser=await chromium.launch({channel:'msedge',headless:true,args:[...GPU,...(uncapped?['--disable-gpu-vsync','--disable-frame-rate-limit']:[])]})
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,serviceWorkers:'block',...(mobile?{isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (Linux; Android 13; Pixel 5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36'}:{})}),page=await ctx.newPage()
 const log=[];page.on('console',m=>{const t=m.text();if(['error','warning'].includes(m.type())||t.startsWith('zone'))log.push(m.type()+' '+t.slice(0,3000))});page.on('pageerror',e=>log.push('PAGEERROR '+e.message+'\n'+(e.stack||'').slice(0,900)))
 await page.addInitScript(()=>{window.__seed=n=>{let s=n;Math.random=()=>{s=(s*16807)%2147483647;return (s-1)/2147483646}};try{navigator.serviceWorker.register=()=>new Promise(()=>{})}catch{}})
 await page.addInitScript(s=>{for(const k in s)localStorage[k]=s[k]},{rushTour:JSON.stringify({track,level:1,count}),marinaLight:light,marinaQuality:quality,rushDistance:distance,marinaShowFps:'off',marinaGarage:JSON.stringify({id:car,paints:[],finishVersion:3}),rushDriver:driver,marinaCamera:camera})
 if(hook)await page.addInitScript(hook)
 await page.route('**/race.js',async r=>{let t=fs.readFileSync(DIST+'race.js','utf8').replace(/\r\n/g,'\n');t=t.replace('function frame(ms){','function frame(ms){\n if(window.__hold){last=ms;requestAnimationFrame(frame);return}')+`\nwindow.__race={display,get all(){return all},get state(){return state},currentProfile,countdown,set state(v){state=v}}`;await r.fulfill({body:t,contentType:'text/javascript'})})
 await page.route('**/scene.js',async r=>{let t=fs.readFileSync(DIST+'scene.js','utf8').replace(/\r\n/g,'\n')
  t=t.replace('return {photo,effects,openGarage,','return {dbg:{R,C,T,get scene(){return scene},get rigs(){return rigs},get composer(){return composer},get dome(){return dome},get sun(){return sun}},photo,effects,openGarage,')
  // a town that does not come up says why
  t=t.replace('e=>{done();problem(',"e=>{console.error('LOAD '+(e?.stack||e));done();problem(")
  // the free camera, set last, just before the frame is drawn
  t=t.replace("  if(dome.visible){\n   fade=Math.min(1,fade+dt/1.25)","  if(window.__cam){const k=window.__cam;C.position.set(...k.p);C.lookAt(...k.t);C.fov=k.fov||54;C.near=.12;C.updateMatrixWorld()}\n  if(dome.visible){\n   fade=Math.min(1,fade+dt/1.25)")
  await r.fulfill({body:t,contentType:'text/javascript'})})
 for(const f of new Set(patch.map(p=>p.file)))await page.route('**/'+f,r=>{let t=fs.readFileSync(DIST+f,'utf8').replace(/\r\n/g,'\n');for(const q of patch)if(q.file===f){if(!t.includes(q.from))throw Error('patch does not fit '+f+': '+q.from.slice(0,60));t=t.replace(q.from,()=>q.to)}return r.fulfill({body:t,contentType:'text/javascript'})})
 if(slow>1)await page.route('**/zone/builder.js',r=>{let t=fs.readFileSync(DIST+'zone/builder.js','utf8').replace(/\r\n/g,'\n');const a='const o=r.value,move=[]',b="onmessage=async({data:{key,size,opts,body,det}})=>{";if(!t.includes(a)||!t.includes(b))throw Error('builder.js: the brake does not fit');t=t.replace(a,`{const e=performance.now()+(performance.now()-__t)*${slow-1};while(performance.now()<e);}const o=r.value,move=[]`).replace('do r=g.next()','const __t=performance.now();do r=g.next()').replace('const Z=await r.json();','const __s=performance.now(),Z=await r.json();').replace('return {Z,cells:zoneIndex(Z,{size}).cells}','{const cells=zoneIndex(Z,{size}).cells,e=performance.now()+(performance.now()-__s)*'+(slow-1)+';while(performance.now()<e);return {Z,cells}}');return r.fulfill({body:t,contentType:'text/javascript'})})
 if(cpu){const c=await ctx.newCDPSession(page);await c.send('Emulation.setCPUThrottlingRate',{rate:cpu})}
 const wx=query.includes('rain=')||rain!==undefined?`cloud=${rain?.8:0}&rain=${rain??0}&wind=.3&direction=1&fog=${rain?.2:0}&lightning=0`:'cloud=0&rain=0&wind=.2&direction=1&fog=0&lightning=0'
 await page.goto('http://127.0.0.1:'+port+'/?'+wx+(fly?'':'&noflight=1')+(query?'&'+query:''))   // the opening flight only where a test asks for it
 await page.waitForFunction(()=>window.__race&&!document.getElementById('start').disabled,null,{timeout:240000})
 return {browser,ctx,page,log,async close(){await browser.close();server.close()}}
}
export async function race(page){
 await page.waitForFunction(()=>window.__race?.state==='run'&&document.body.classList.contains('city'),null,{timeout:120000})
 await page.evaluate(()=>{window.__hold=true;const s=document.getElementById('signal');if(s)s.textContent=''})
 await page.waitForFunction(()=>window.__race.display.dbg.rigs[0]?.body&&window.__zone,null,{timeout:60000}).catch(()=>{})
}
export const draw=(page,n=1,dt=1/60)=>page.evaluate(([n,dt])=>{const r=window.__race,p=r.currentProfile(),{innerWidth:iw,innerHeight:ih,devicePixelRatio:dpr}=window,s=Math.min(dpr,p.scale,Math.sqrt(p.pixels/(iw*ih)));for(let i=0;i<n;i++)r.display.drive(r.all,dt,Math.round(iw*s),Math.round(ih*s),null,p,0);const i=r.display.info();return {calls:i.render.calls,tris:i.render.triangles}},[n,dt])
export async function put(page,[x,z,a,v=0]){await page.evaluate(([x,z,a,v])=>{const b=window.__race.all[0];a*=Math.PI/180;Object.assign(b,{x,z,a,v,vx:v*Math.sin(a),vz:-v*Math.cos(a),steer:0,brake:false,boost:false,zoom:0,cameraSpeed:v,hit:0})},[x,z,a,v])}
// Free camera: eye and target as x, height over the ground, z.
export const cam=(page,e,t,fov=54)=>page.evaluate(([e,t,fov])=>{if(!e){window.__cam=null;return}const H=window.__zone.H;window.__cam={p:[e[0],H(e[0],e[2])+e[1],e[2]],t:[t[0],H(t[0],t[2])+t[1],t[2]],fov}},[e,t,fov])
export const settle=async(page,ms=9000)=>{const t=Date.now();while(Date.now()-t<ms){await draw(page,6);if(await page.evaluate(()=>window.__zone.stream.pending===0))break;await page.waitForTimeout(20)}}
