// In-game kit: serves my worktree (new) or the original files of the changed
// modules with the rest from the worktree (base); exposes the race and the scene; drives frames by hand.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
const TOOLS=process.env.CAR_TOOLS||'D:/Projects/_lod-tools'
const {chromium}=await import(pathToFileURL(TOOLS+'/node_modules/playwright-core/index.mjs').href)
const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.wasm':'application/wasm','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary','.ktx2':'image/ktx2','.mp3':'audio/mpeg','.ogg':'audio/ogg'}
// CAR_BASE: an optional folder with the old files, for before and after.
export const roots={base:process.env.CAR_BASE||'',new:fileURLToPath(new URL('../../dist/',import.meta.url))}
const file=(version,p)=>{if(version==='base'){const f=path.join(roots.base,p);if(fs.existsSync(f))return f}return path.join(roots.new,p)}
export function serve(version,port){
 return new Promise(ok=>{const s=http.createServer((q,r)=>{
  let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html'
  const f=file(version,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
  r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream','content-length':fs.statSync(f).size,'cache-control':'no-store'});fs.createReadStream(f).pipe(r)
 });s.listen(port,()=>ok(s))})
}
const inject=`
window.__seed=n=>{let s=n;Math.random=()=>{s=(s*16807)%2147483647;return (s-1)/2147483646}};
try{navigator.serviceWorker.register=()=>new Promise(()=>{})}catch{}
`
export async function open({version='new',port,width=1600,height=900,query='cloud=0&rain=0&wind=.1&direction=1&fog=0&lightning=0',track=0,light='day',quality='High',distance='Normal',count=4,car=0,driver='m',camera='normal',level=2,uncapped=true,extra={}}={}){
 port??=version==='base'?8121:8122
 const server=await serve(version,port)
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--force_high_performance_gpu','--autoplay-policy=no-user-gesture-required',...(uncapped?['--disable-gpu-vsync','--disable-frame-rate-limit']:[])]})
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,serviceWorkers:'block'})
 const page=await ctx.newPage()
 const log=[];page.on('console',m=>{if(['error','warning'].includes(m.type()))log.push(m.type()+' '+m.text().slice(0,400))});page.on('pageerror',e=>log.push('PAGEERROR '+e.message+'\n'+(e.stack||'').slice(0,600)))
 await page.addInitScript(inject)
 await page.addInitScript(s=>{for(const k in s)localStorage[k]=s[k]},{rushTour:JSON.stringify({track,level,count}),marinaLight:light,marinaQuality:quality,rushDistance:distance,marinaShowFps:'off',marinaGarage:JSON.stringify({id:car,paints:[],finishVersion:3}),rushDriver:driver,marinaCamera:camera,...extra})
 await page.route('**/race.js',async r=>{let t=fs.readFileSync(file(version,'race.js'),'utf8')
  if(!t.includes('function frame(ms){'))throw Error('patch race')
  t=t.replace('function frame(ms){','function frame(ms){\n if(window.__hold){last=ms;requestAnimationFrame(frame);return}')+`\nwindow.__race={display,get all(){return all},get state(){return state},currentProfile,countdown,openPhoto,set state(v){state=v}}`
  await r.fulfill({body:t,contentType:'text/javascript'})})
 await page.route('**/photo.js',async r=>{let t=fs.readFileSync(file(version,'photo.js'),'utf8')
  const k="const cam={x:0,y:0,z:0,yaw:0,pitch:0,roll:0,fov:54},goal={yaw:0,pitch:0,roll:0,fov:54},speed={x:0,y:0,z:0}"
  if(!t.includes(k))throw Error('patch photo');t=t.replace(k,k+';window.__pcam={cam,goal,speed}')
  await r.fulfill({body:t,contentType:'text/javascript'})})
 await page.route('**/scene.js',async r=>{let t=fs.readFileSync(file(version,'scene.js'),'utf8')
  if(!t.includes('return {photo,effects,openGarage,'))throw Error('patch scene')
  if(!t.includes('if(introTime!==null)flyover(all,introTime)'))throw Error('patch shot');t=t.replace('if(introTime!==null)flyover(all,introTime)','if(introTime!==null)flyover(all,introTime);if(window.__shot)window.__shot(C)');t=t.replace('return {photo,effects,openGarage,','return {dbg:{R,C,get scene(){return scene},get rigs(){return rigs}},photo,effects,openGarage,')
  await r.fulfill({body:t,contentType:'text/javascript'})})
 await page.goto('http://localhost:'+port+'/?'+query)
 await page.waitForFunction(()=>window.__race&&!document.getElementById('start').disabled,null,{timeout:180000})
 return {browser,ctx,page,log,server,async close(){await browser.close();server.close()}}
}
export async function race(page,seed=7){
 await page.evaluate(s=>{window.__seed(s);document.getElementById('start').click()},seed)
 await page.waitForFunction(()=>window.__race.state==='brief',null,{timeout:180000})
 await page.evaluate(()=>{window.__hold=true;document.querySelector('#briefing button.continue,.continue')?.click();window.__race.countdown()})
 await page.waitForTimeout(3500)
 await page.evaluate(async()=>{window.__c=await import('./circuit.js');window.__T=await import('three');const s=document.getElementById('signal');if(s)s.textContent=''})
 // wait for the drivers to be seated
 await page.waitForFunction(()=>window.__race.display.dbg.rigs[0]?.body,null,{timeout:60000}).catch(()=>{})
}
export const GAPS=[14,30,60,100,150,210,280,360,450]
export async function place(page,d,gaps=GAPS){
 await page.evaluate(([d,gaps])=>{const {at}=window.__c,all=window.__race.all
  all.forEach((b,i)=>{const q=at(d+(i?gaps[i-1]??-600:0),i?(i%2?1:-1)*3:0);Object.assign(b,{x:q.x,z:q.z,a:q.a,v:0,vx:0,vz:0,time:0,steer:0,brake:false,boost:false,zoom:0,cameraSpeed:20})})
 },[d,gaps])
}
export async function draw(page,n=1,dt=1/60,view=0){
 return page.evaluate(([n,dt,view])=>{const r=window.__race,p=r.currentProfile()
  const {innerWidth:iw,innerHeight:ih,devicePixelRatio:dpr}=window
  const s=Math.min(dpr,p.scale,Math.sqrt(p.pixels/(iw*ih))),w=Math.round(iw*s),h=Math.round(ih*s)
  const t0=performance.now();for(let i=0;i<n;i++)r.display.drive(r.all,dt,w,h,null,p,view);return performance.now()-t0},[n,dt,view])
}
export async function canvasShot(page){
 return page.screenshot({type:'jpeg',quality:90})
}
