// In-game kit for measuring and for before/after pictures (used by scripts/perf.mjs). It serves a dist folder, plays the real
// game in headless Edge and drives it by a clock of its own with fixed random numbers, so two runs give the same race.
// Tools (playwright-core, sharp) live outside the repo, in the folder named by CAR_TOOLS.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {fileURLToPath,pathToFileURL} from 'node:url'
const TOOLS=process.env.CAR_TOOLS||'D:/Projects/_lod-tools',need=createRequire(path.join(TOOLS,'x.js'))
const {chromium}=await import(pathToFileURL(TOOLS+'/node_modules/playwright-core/index.mjs').href)
export const sharp=need('sharp')
export const DIST=fileURLToPath(new URL('../../dist/',import.meta.url))
const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.wasm':'application/wasm','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary','.ktx2':'image/ktx2','.mp3':'audio/mpeg','.ogg':'audio/ogg'}

// What the kit needs from the inside of the game. Every patch must hit, or the kit stops.
export const patches={
 'race.js':[
  ['function frame(ms){',"function frame(ms){\n if(window.__hold){last=ms;return}"],
  [/requestAnimationFrame\(frame\)/g,'(window.__frame=frame,window.__hold||requestAnimationFrame(frame))'],
  ['function input(){','function input(){\n if(window.__input)return window.__input(all[0])'],
  ['b.car.paint(rivalPaint(b.id))','window.__seed?.(b.i*977+5);b.car.paint(rivalPaint(b.id))'],
  [/$/,"\nwindow.__race={display,get all(){return all},get state(){return state},set state(v){state=v},get active(){return active},get id(){return id},currentProfile,countdown,choose,openPhoto,closePhoto,prepareRace,get clock(){return clock},set delay(v){delay=v},setCamera,setLight,setAngle(a){angle=a;turnIn=-1e9;dirty=true}}"]],
 // The boats lie where the order of their downloads puts them: here always the same.
 'sea.js':[['if (!group.parent) return','if (!group.parent) return; seed = 911 + Math.round(len * 977)']],
 'scene.js':[
  ['if(introTime!==null)flyover(all,introTime)','if(introTime!==null)flyover(all,introTime);if(window.__shot)window.__shot(C)'],
  ['return {photo,effects,openGarage,','return {dbg:{R,C,get scene(){return scene},get rigs(){return rigs},get bay(){return bay},get composer(){return composer},get sea(){return sea}},photo,effects,openGarage,'],
  ['async function prepare(all,profile,step=()=>{}){','async function prepare(all,profile,step=()=>{}){\n  window.__seed?.(31)']]
}
export function serve(dist,port=0){
 return new Promise(ok=>{const s=http.createServer((q,r)=>{
  let p=decodeURIComponent(new URL(q.url,'http://x').pathname).slice(1);if(!p||p.endsWith('/'))p+='index.html'
  const f=path.join(dist,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
  let body=fs.readFileSync(f)
  if(patches[p]){let t=body.toString('utf8');for(const [a,b] of patches[p]){if(typeof a==='string'?!t.includes(a):!a.test(t))throw Error('patch '+p+': '+a);if(a.lastIndex)a.lastIndex=0;t=t.replace(a,typeof b==='string'?()=>b:b)}body=Buffer.from(t)}
  r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream','content-length':body.length,'cache-control':'no-store'});r.end(body)
 });s.listen(port,()=>ok(s))})
}
// Runs in the page before the game: fixed random numbers, a clock that can be taken over, a fake controller-free input,
// and a count of everything that goes to the graphics card.
const inject=()=>{
 let s=1;window.__seed=n=>{s=(n*7919+13)%2147483647||1}
 const real=Math.random;window.__fixed=false
 Math.random=()=>{if(!window.__fixed)return real();s=(s*16807)%2147483647;return (s-1)/2147483646}
 // A metered line: the game fetches nothing early and rolls no dice before the race is started, so every run is the same.
 if(!window.__eager)try{Object.defineProperty(navigator,'connection',{value:{saveData:true,effectiveType:'4g'},configurable:true})}catch{}
 try{navigator.serviceWorker.register=()=>new Promise(()=>{})}catch{}
 const now=performance.now.bind(performance);window.__now=now;window.__virtual=null
 performance.now=()=>window.__realtime&&(new Error).stack.includes('perf.js')?now():window.__virtual??now()
 // GPU memory, by what WebGL is asked to store.
 const P=WebGL2RenderingContext.prototype,G=P,mem=window.__mem={tex:0,compressed:0,rt:0,buf:0,peak:0,uploads:0,uploadBytes:0},size=new WeakMap(),kind=new WeakMap()
 const bytes={0x8058:4,0x8C43:4,0x8051:3,0x881A:8,0x881B:6,0x8814:16,0x8815:12,0x822E:4,0x822D:2,0x822F:4,0x8230:8,0x8229:1,0x822B:2,0x8059:4,0x8C3A:4,0x8D62:2,0x8056:2,0x8057:2,0x1908:4,0x1907:3,0x1909:1,0x190A:2,0x1906:1,0x81A5:2,0x81A6:4,0x8CAC:4,0x88F0:4,0x8CAD:8,0x8236:4,0x8235:4,0x823A:4}
 const block={0x83F0:.5,0x83F1:.5,0x83F2:1,0x83F3:1,0x8C4C:.5,0x8C4D:.5,0x8C4E:1,0x8C4F:1,0x8E8C:1,0x8E8D:1,0x8E8F:1,0x9274:.5,0x9275:.5,0x9276:.5,0x9278:1,0x9279:1,0x93B0:1,0x93D0:1}
 const add=(o,n,k)=>{if(!o)return;const was=size.get(o)||0,wk=kind.get(o);if(wk)mem[wk]-=was;size.set(o,n);kind.set(o,k);mem[k]+=n;mem.peak=Math.max(mem.peak,mem.tex+mem.compressed+mem.rt+mem.buf)}
 const bound=(gl,t)=>gl.getParameter({[gl.TEXTURE_2D]:gl.TEXTURE_BINDING_2D,[gl.TEXTURE_CUBE_MAP]:gl.TEXTURE_BINDING_CUBE_MAP,[gl.TEXTURE_2D_ARRAY]:gl.TEXTURE_BINDING_2D_ARRAY,[gl.TEXTURE_3D]:gl.TEXTURE_BINDING_3D}[t>=0x8515&&t<=0x851A?gl.TEXTURE_CUBE_MAP:t])
 const wrap=(n,f)=>{const o=G[n];G[n]=function(...a){const r=o.apply(this,a);try{f(this,...a)}catch(e){console.warn('kit '+n+' '+e)}return r}}
 const unknown=new Set();window.__unknownFormats=unknown
 const store=(gl,t,levels,f,w,h,d=1)=>{const c=block[f],b=bytes[f];if(c===undefined&&b===undefined)unknown.add('0x'+f.toString(16));const faces=t===gl.TEXTURE_CUBE_MAP?6:1;let n=0;for(let i=0;i<levels;i++){const x=Math.max(1,w>>i),y=Math.max(1,h>>i);n+=c!==undefined?Math.ceil(x/4)*4*Math.ceil(y/4)*4*c:x*y*(b??4)}add(bound(gl,t),n*d*faces,c!==undefined?'compressed':'tex')}
 wrap('texStorage2D',(gl,t,l,f,w,h)=>store(gl,t,l,f,w,h))
 wrap('texStorage3D',(gl,t,l,f,w,h,d)=>store(gl,t,l,f,w,h,d))
 wrap('texImage2D',(gl,t,l,f,w,h,...r)=>{if(l)return;if(r.length<3){const i=r.at(-1)??h;const src=arguments;return}const faces=t>=0x8515&&t<=0x851A?6:1;add(bound(gl,t),w*h*(bytes[f]??4)*faces,'rt')})
 wrap('generateMipmap',(gl,t)=>{})
 wrap('renderbufferStorage',(gl,t,f,w,h)=>add(gl.getParameter(gl.RENDERBUFFER_BINDING),w*h*(bytes[f]??4),'rt'))
 wrap('renderbufferStorageMultisample',(gl,t,n,f,w,h)=>add(gl.getParameter(gl.RENDERBUFFER_BINDING),w*h*(bytes[f]??4)*Math.max(1,n),'rt'))
 const buffers={0x8892:0x8894,0x8893:0x8895,0x8A11:0x8A28}
 wrap('bufferData',(gl,t,x)=>{const n=typeof x==='number'?x:x?.byteLength||0;mem.uploads++;mem.uploadBytes+=n;if(buffers[t])add(gl.getParameter(buffers[t]),n,'buf')})
 wrap('bufferSubData',(gl,t,o,x,so,len)=>{mem.uploads++;mem.uploadBytes+=len?len*(x.BYTES_PER_ELEMENT||1):x?.byteLength||0})
 for(const n of ['deleteTexture','deleteRenderbuffer','deleteBuffer']){const o=G[n];G[n]=function(x){if(x&&size.has(x)){mem[kind.get(x)]-=size.get(x);size.delete(x);kind.delete(x)}return o.call(this,x)}}
 // Draw calls, counted only while asked to.
 window.__count=(gl,on)=>{
  if(!on){for(const n of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','useProgram','bindTexture','bindFramebuffer'])delete gl[n];const x=gl.getExtension('WEBGL_multi_draw');if(x)delete x.multiDrawElementsWEBGL;return window.__tally}
  const t=window.__tally={calls:0,tris:0,verts:0,programs:0,binds:0,targets:0,by:{}},ext=gl.getExtension('WEBGL_multi_draw');let pass='screen'
  const hit=(m,n,i=1)=>{t.calls++;t.verts+=n*i;if(m===gl.TRIANGLES)t.tris+=n*i/3;else if(m===gl.TRIANGLE_STRIP)t.tris+=(n-2)*i;const b=t.by[pass]??={calls:0,tris:0};b.calls++;b.tris+=m===gl.TRIANGLES?n*i/3:0}
  gl.drawElements=function(m,n,a,b){hit(m,n);return P.drawElements.call(gl,m,n,a,b)};gl.drawArrays=function(m,f,n){hit(m,n);return P.drawArrays.call(gl,m,f,n)}
  gl.drawElementsInstanced=function(m,n,a,b,i){hit(m,n,i);return P.drawElementsInstanced.call(gl,m,n,a,b,i)};gl.drawArraysInstanced=function(m,f,n,i){hit(m,n,i);return P.drawArraysInstanced.call(gl,m,f,n,i)}
  // One call for many pieces (the city): one draw call, all its triangles.
  if(ext){const own=Object.getPrototypeOf(ext).multiDrawElementsWEBGL;ext.multiDrawElementsWEBGL=function(m,c,co,ty,o,oo,n){let k=0;for(let i=0;i<n;i++)k+=c[co+i];hit(m,k);return own.call(ext,m,c,co,ty,o,oo,n)}}
  gl.useProgram=function(p){t.programs++;return P.useProgram.call(gl,p)};gl.bindTexture=function(a,b){t.binds++;return P.bindTexture.call(gl,a,b)}
  gl.bindFramebuffer=function(a,b){t.targets++;const v=gl.getParameter(gl.VIEWPORT);pass=b?(b.__n??='fb'+(window.__fb=(window.__fb||0)+1)):'screen';return P.bindFramebuffer.call(gl,a,b)}
 }
}
const DRY='cloud=0&rain=0&wind=.1&direction=1&fog=0&lightning=0'
export const STORM='cloud=.9&rain=.8&wind=.5&direction=1&fog=.003&lightning=0',CLEAR=DRY
// A phone held sideways (the size of a common cheap Android), or a desktop window.
export const devices={
 phone:{viewport:{width:800,height:360},deviceScaleFactor:2,isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (Linux; Android 13; SM-A135F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36'},
 desktop:{viewport:{width:1280,height:720},deviceScaleFactor:1}
}
export async function launch({software=false,vsync=false}={}){
 return chromium.launch({channel:'msedge',headless:true,args:[...(software?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--force_high_performance_gpu']),'--autoplay-policy=no-user-gesture-required','--enable-precise-memory-info','--js-flags=--expose-gc',...(vsync?[]:['--disable-gpu-vsync','--disable-frame-rate-limit'])]})
}
export async function open(browser,server,{device='phone',query=CLEAR,track=0,light='day',quality='Balanced',distance='Normal',count=6,car=0,driver='m',camera='normal',level=2,paints=[],extra={},base='',prepare=null}={}){
 const ctx=await browser.newContext({...devices[device],serviceWorkers:'block'}),page=await ctx.newPage()
 page.setDefaultTimeout(240000)
 const log=[];page.on('console',m=>{if(['error','warning'].includes(m.type())){const t=m.text();if(!/404|sigmaRad|X3577|X4122|X4008|GPU stall/.test(t))log.push(m.type()+' '+t.slice(0,400))}});page.on('pageerror',e=>log.push('PAGEERROR '+e.message+'\n'+(e.stack||'').slice(0,600)))
 await page.addInitScript(inject)
 await page.addInitScript(s=>{for(const k in s)localStorage[k]=s[k]},{rushTour:JSON.stringify({track,level,count}),marinaLight:light,marinaQuality:quality,rushDistance:distance,marinaShowFps:'off',marinaGarage:JSON.stringify({id:car,paints,finishVersion:3}),rushDriver:driver,marinaCamera:camera,...extra})
 await prepare?.(page,ctx)
 await page.goto((base||'http://localhost:'+server.address().port+'/')+'?garage&'+query)   // the game opens in the city since v16.43; the checks start from the garage
 await page.waitForFunction(()=>window.__race&&window.__race.active&&!document.getElementById('start').disabled)
 // On a busy PC the page may not have given the picture its size yet.
 await page.waitForFunction(()=>window.__race.display.dbg.R.domElement.width>50)
 return {page,ctx,log,close:()=>ctx.close()}
}
// Stops the garage loop and takes the clock over.
export const hold=page=>page.evaluate(()=>new Promise(ok=>{window.__hold=true;requestAnimationFrame(()=>requestAnimationFrame(ok))}))
// Starts a race with a fixed field and waits behind the briefing until everything has arrived. Then the clock is ours.
export async function race(page,seed=7){
 await page.evaluate(s=>{window.__fixed=true;window.__seed(s);document.getElementById('start').click()},seed)
 await page.waitForFunction(()=>window.__race.state==='brief'||/Retry/.test(document.getElementById('start').textContent))
 if(await page.evaluate(()=>window.__race.state!=='brief'))throw Error('the race did not start')
 await page.waitForFunction(()=>window.__race.display.dbg.rigs[0]?.body,null,{timeout:60000}).catch(()=>{})
 await page.waitForLoadState('networkidle').catch(()=>{});await page.waitForTimeout(500)
 await hold(page)
 await page.evaluate(async()=>{
  window.__c=await import('./circuit.js');window.__T=await import('three')
  document.querySelector('#briefing button.continue,.continue')?.click()
  window.__virtual=100000;window.__race.countdown();window.__seed(3)
  const {at,wrap,clamp}=window.__c
  // The player's hands: keeps a lane, gas down. window.__keys adds to it or takes over.
  window.__keys={};window.__lane=0
  window.__input=p=>{
   const k=window.__keys,v=Math.max(0,p.v),q=at(p.s+12+v*.4,window.__lane),e=wrap(Math.atan2(q.x-p.x,p.z-q.z)-p.a)
   let bend=0;for(let j=0;j<130;j+=10)bend=Math.max(bend,Math.abs(wrap(at(p.s+j+50).a-at(p.s+j).a))/50/(1+j/90))
   const top=bend<1e-3?200:Math.max(14,(-1+Math.sqrt(1+.012*1.3/bend))/.006)
   return {assist:true,turn:k.turn??clamp(e*2.8,-1,1),gas:k.gas??v<top,brake:k.brake??v>top+3,nitro:k.nitro??false}
  }
  let n=0
  // One frame of the real game: its own loop, sixty a second.
  window.__tick=(dt=1000/60)=>{window.__virtual+=dt;window.__seed(1000+n++);window.__hold=false;const was=window.requestAnimationFrame;window.requestAnimationFrame=()=>0;try{window.__frame(window.__virtual)}finally{window.requestAnimationFrame=was;window.__hold=true}}
 })
}
export const tick=(page,n=1)=>page.evaluate(n=>{for(let i=0;i<n;i++)window.__tick()},n)
// The canvas as it stands after one more frame, as a PNG.
export async function picture(page,step=true){
 const url=await page.evaluate(step=>{if(step)window.__tick();else window.__redraw?.();return window.__race.display.dbg.R.domElement.toDataURL('image/png')},step)
 return Buffer.from(url.slice(22),'base64')
}
// The garage, one angle, its own clock.
export async function garage(page,angle=2.37){
 return Buffer.from((await page.evaluate(a=>{window.__hold=false;window.__race.setAngle(a);const was=window.requestAnimationFrame;window.requestAnimationFrame=()=>0;try{window.__virtual=100000;window.__frame(100000)}finally{window.requestAnimationFrame=was;window.__virtual=null;window.__hold=true}return window.__race.display.dbg.R.domElement.toDataURL('image/png')},angle)).slice(22),'base64')
}
export const raw=async b=>sharp(b).removeAlpha().raw().toBuffer({resolveWithObject:true})
// How far two pictures are apart: mean difference (0 to 255), share of pixels off by more than 8 and more than 24, the worst pixel
// and the mean of the worst 16x16 patch, which catches a small thing that moved.
export async function compare(A,B,hot){
 const a=await raw(A),b=await raw(B),{width:w,height:h}=a.info
 if(w!==b.info.width||h!==b.info.height)return {size:[w,h,b.info.width,b.info.height],mean:255,over8:100,over24:100,most:255,patch:255}
 let sum=0,n8=0,n24=0,most=0;const heat=Buffer.alloc(w*h),cols=Math.ceil(w/16),patches=new Float64Array(cols*Math.ceil(h/16))
 for(let i=0,p=0;i<a.data.length;i+=3,p++){const e=Math.max(Math.abs(a.data[i]-b.data[i]),Math.abs(a.data[i+1]-b.data[i+1]),Math.abs(a.data[i+2]-b.data[i+2]));sum+=e;if(e>8)n8++;if(e>24)n24++;if(e>most)most=e;heat[p]=Math.min(255,e*8);patches[Math.floor(Math.floor(p/w)/16)*cols+Math.floor(p%w/16)]+=e}
 let patch=0;for(const v of patches)patch=Math.max(patch,v/256)
 if(hot)await sharp(heat,{raw:{width:w,height:h,channels:1}}).png().toFile(hot)
 return {mean:+(sum/w/h).toFixed(3),over8:+(n8*100/w/h).toFixed(3),over24:+(n24*100/w/h).toFixed(3),most,patch:+patch.toFixed(1)}
}
