// Performance report: what a tester's device does with the game. Every race frame gives its time, draw calls and triangles; the
// share of each system and the graphics card's time come from one frame in twenty (every frame while the overlay is on). So the
// report is full after any race, whenever it is opened. Nothing is ever sent: it leaves the device only through the Copy button.
let on=false,all=false
const EACH=20
export const measuring=()=>all
export const PARTS=['physics','drivers','particles','ocean','scenery','reflection','shadows','lights','draw','post','hud','audio','other']
const index=Object.fromEntries(PARTS.map((k,i)=>[k,i])),sums=new Float64Array(PARTS.length),stack=new Uint8Array(32)
let depth=0,mark=0,measured=0
// Parts may contain one another: a part's time never counts what is measured inside it.
export function begin(part){
 if(!on)return
 const t=performance.now();if(depth)sums[stack[depth-1]]+=t-mark
 stack[depth++]=index[part];mark=t
}
export function end(){
 if(!on||!depth)return
 const t=performance.now();sums[stack[--depth]]+=t-mark;mark=t
}

// ---- frames -------------------------------------------------------------------
const MOST=36000,times=new Float32Array(MOST),minuteTime=new Float64Array(120),minuteFrames=new Uint32Array(120)
let count=0,previous=0,raced=0,longest=0,slow=0,racing=false,about=null,race=null,tick=0
// The overlay's own short window.
const recent=new Float32Array(120);let last=0
// Once per race frame with the browser's time. Anything else on screen breaks the chain (rest).
export function frame(ms){
 racing=true
 if(!previous||++tick%600===0)meet()
 on=all||tick%EACH===0;if(on)measured++
 if(previous){
  const dt=ms-previous
  if(dt>0){
   times[count++%MOST]=dt;recent[last++%120]=dt;raced+=dt
   const m=Math.min(119,Math.floor(raced/60000));minuteTime[m]+=dt;minuteFrames[m]++
   if(dt>longest)longest=dt;if(dt>33.4)slow++
  }
 }
 previous=ms;depth=0
}
export function rest(){previous=0;racing=false;on=all}
// The race the numbers belong to, noted while it runs: in the garage everything may be set differently. Another track, car,
// quality or distance starts the count again, or two different things would be averaged.
export function describe(fn){about=fn}
function meet(){
 const now=about?.();if(!now)return
 const key=g=>[g.track,g.car,g.quality,g.steady30,g.distance,g.mode]+''
 if(race&&key(race)!==key(now)){clearFrames();previous=0}
 race=now
}
export function clearFrames(){count=last=raced=longest=slow=measured=0;previous=0;minuteTime.fill(0);minuteFrames.fill(0);sums.fill(0);gpuSum=gpuCount=0;tierChanges.length=0;tallied=callSum=triangleSum=mostCalls=mostTriangles=0}
const sorted=(list,n)=>Array.from(list.subarray(0,Math.min(n,list.length))).sort((a,b)=>a-b)
const at=(s,q)=>s.length?s[Math.min(s.length-1,Math.floor(s.length*q))]:0
const r1=x=>Math.round(x*10)/10
export function overlayText(){
 const s=sorted(recent,last);if(!s.length)return '– fps'
 const mean=s.reduce((a,b)=>a+b,0)/s.length
 return Math.round(1000/mean)+' fps  '+r1(mean)+' ms  p95 '+r1(at(s,.95))+' ms'
}

// ---- tier changes by Auto, what went wrong -----------------------------------
const tierChanges=[],notes={},wrong=[]
export function tierChanged(from,to){tierChanges.push({at:Math.round(raced/1000),from,to})}
export function note(name,ms){notes[name]=Math.round(ms)}
export const noteOnce=(name,ms)=>{if(!(name in notes))note(name,ms)}
// Something that should be on the screen and is not. The report names it.
export function problem(what){if(wrong.length<20&&!wrong.includes(what))wrong.push(what)}
if(typeof addEventListener==='function'&&typeof document!=='undefined'){
 addEventListener('error',e=>problem('error: '+String(e.message).slice(0,160)))
 addEventListener('unhandledrejection',e=>problem('error: '+String(e.reason?.message||e.reason).slice(0,160)))
}

// ---- loading: from the network or from the device's own store -----------------
// The service worker says what it had to download. Without it (first visit) the browser's own list does.
const downloads=new Set(),pictures=[],loads={}
if(typeof navigator!=='undefined'&&navigator.serviceWorker&&typeof document!=='undefined'){
 performance.setResourceTimingBufferSize?.(3000)
 navigator.serviceWorker.addEventListener('message',e=>{if(e.data?.type==='DOWNLOADED')downloads.add(e.data.file)})
 navigator.serviceWorker.startMessages?.()
}
// One picture unpacked for the graphics card, from asking to ready (packed.js).
export function unpacked(from,to){if(pictures.length<4000)pictures.push([from,to])}
// How long at least one of these was busy, in seconds.
const busy=(list,from,to)=>{let sum=0,end=from;for(const [a,b] of list.map(([a,b])=>[Math.max(a,from),Math.min(b,to)]).filter(([a,b])=>b>a).sort((x,y)=>x[0]-y[0])){if(b>end){sum+=b-Math.max(a,end);end=b}}return r1(sum/1000)}
const stages={}
// The parts of getting a race ready, in order: the first one that is not done is where it stands.
const STEPS=['rivals','sky','line-up','scenery','sea','shaders and pictures','effects']
export const stepNow=name=>{const s=stages[name];return s?STEPS.find(k=>!(k in s.parts))??'first picture':'first picture'}
export const loading=name=>{stages[name]={from:performance.now(),last:performance.now(),parts:{}}}
export function stage(name,part){const s=stages[name];if(!s)return;const t=performance.now();s.parts[part]=r1((s.parts[part]||0)+(t-s.last)/1000);s.last=t}
export function loaded(name,from=stages[name]?.from??0){
 const to=performance.now(),base=document.baseURI.split('?')[0].replace(/[^/]*$/,''),net=[],store=[];let netMB=0,storeMB=0
 for(const e of performance.getEntriesByType('resource')){
  if(!e.name.startsWith(base)||e.responseEnd<from||e.startTime>to)continue
  const file=decodeURIComponent(e.name.slice(base.length).split('?')[0]),mb=(e.encodedBodySize||e.decodedBodySize||0)/1048576
  if(e.workerStart?downloads.has(file):e.transferSize>0){net.push([e.startTime,e.responseEnd]);netMB+=mb}else{store.push(file);storeMB+=mb}
 }
 loads[name]={seconds:r1((to-from)/1000),parts:stages[name]?.parts||{},downloaded:{files:net.length,MB:r1(netMB),seconds:busy(net,from,to)},stored:{files:store.length,MB:r1(storeMB)},unpackSeconds:busy(pictures,from,to)}
 delete stages[name]
}

// ---- the graphics card --------------------------------------------------------
// Time per frame on the GPU where the browser offers it. One question at a time, asked every few frames.
let gl,timer,question=null,asked=false,gpuSum=0,gpuCount=0,turn=0,renderer
export function watch(R){renderer=R;gl=R.getContext()}
export function gpuBegin(){
 if(!racing&&!on||!gl||asked)return
 if(timer===undefined)timer=gl.getExtension('EXT_disjoint_timer_query_webgl2')||null
 if(!timer)return
 if(question){
  if(!gl.getQueryParameter(question,gl.QUERY_RESULT_AVAILABLE))return
  if(!gl.getParameter(timer.GPU_DISJOINT_EXT)){gpuSum+=gl.getQueryParameter(question,gl.QUERY_RESULT)/1e6;gpuCount++}
  gl.deleteQuery(question);question=null
 }
 if(!on||all&&turn++%4)return
 question=gl.createQuery();gl.beginQuery(timer.TIME_ELAPSED_EXT,question);asked=true
}
export function gpuEnd(){if(asked){gl.endQuery(timer.TIME_ELAPSED_EXT);asked=false}}
// The whole frame's draw calls and triangles: three.js starts again at every pass, so the passes are added up here.
let tallied=0,callSum=0,triangleSum=0,mostCalls=0,mostTriangles=0
export function tallyStart(){if(!racing||!renderer)return;renderer.info.autoReset=false;renderer.info.reset()}
export function tallyEnd(){
 if(!renderer||renderer.info.autoReset)return
 const {calls,triangles}=renderer.info.render;renderer.info.autoReset=true
 tallied++;callSum+=calls;triangleSum+=triangles;mostCalls=Math.max(mostCalls,calls);mostTriangles=Math.max(mostTriangles,triangles)
}

export function measure(want){all=on=want;depth=0}

// Estimated GPU memory of everything in the given scenes: every texture once, with its smaller copies. held says whether one is on
// the graphics card now; what is only waiting in the game does not count.
export function textureMemory(roots,targets=[],held=()=>true){
 const seen=new Set();let plain=0,packed=0,buffers=0,n=0
 const add=t=>{
  if(!t?.isTexture||seen.has(t))return;seen.add(t);if(!t.isRenderTargetTexture&&!held(t))return
  if(t.isCompressedTexture){for(const m of t.mipmaps||[])packed+=m.data?.byteLength||0;n++;return}
  const i=t.image||t.source?.data;if(!i)return
  const w=i.width||i.videoWidth||0,h=i.height||0,size={1015:4,1016:2}[t.type]||1,per={1028:1,1030:2}[t.format]||4
  const bytes=w*h*size*per*(i.depth||1)
  if(t.isRenderTargetTexture)buffers+=bytes*(t.generateMipmaps?4/3:1);else{plain+=bytes*(t.generateMipmaps?4/3:1);n++}
 }
 for(const t of targets)if(t)add(t.texture||t)
 for(const root of roots)root?.traverse(o=>{
  for(const m of [].concat(o.material||[])){for(const k in m)add(m[k]);for(const k in m.uniforms||{}){const u=m.uniforms[k]?.value;if(u?.isTexture)add(u)}}
 })
 const mb=x=>r1(x/1048576)
 return {count:n,plain:mb(plain),packed:mb(packed),buffers:mb(buffers),total:mb(plain+packed+buffers)}
}

function device(canvas){
 let name='unknown',vendor=''
 if(gl){const info=gl.getExtension('WEBGL_debug_renderer_info');name=info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);vendor=info?gl.getParameter(info.UNMASKED_VENDOR_WEBGL):''}
 const packed=gl?[['ASTC','WEBGL_compressed_texture_astc'],['ETC2','WEBGL_compressed_texture_etc'],['BC7','EXT_texture_compression_bptc'],['S3TC','WEBGL_compressed_texture_s3tc']].filter(([,e])=>gl.getExtension(e)).map(([n])=>n):[]
 return {browser:navigator.userAgent,gpu:name,vendor,memoryGB:navigator.deviceMemory??null,cores:navigator.hardwareConcurrency??null,
  screen:screen.width+'x'+screen.height,window:innerWidth+'x'+innerHeight,pixelRatio:r1(devicePixelRatio*10)/10,canvas:canvas.width+'x'+canvas.height,
  webgl:gl?gl.getParameter(gl.VERSION):'none',packed}
}
// game(): what the game knows about itself (race.js). scenes(): {roots, targets} for the memory estimate (scene.js).
export function report({canvas,game,scenes,browser,failure}){
 const s=sorted(times,count),total=s.reduce((a,b)=>a+b,0),slowest=s.slice(-Math.max(1,Math.ceil(s.length*.01))),n=Math.min(120,Math.ceil(raced/60000))
 const worst=slowest.reduce((a,b)=>a+b,0)/slowest.length
 const minutes=[];for(let i=Math.max(0,n-10);i<n;i++)if(minuteTime[i])minutes.push({minute:i+1,fps:r1(minuteFrames[i]*1000/minuteTime[i])})
 const info=renderer?.info,heap=performance.memory
 const parts=measured?Object.fromEntries(PARTS.map((k,i)=>[k,Math.round(sums[i]/measured*100)/100]).filter(([,v])=>v>0)):null
 return {
  device:device(canvas),browser:browser?.()??null,startError:failure?.()??null,game:race||game(),now:game(),enough:raced>=60000,problems:[...wrong],
  performance:s.length?{frames:count,seconds:Math.round(raced/1000),fps:r1(s.length*1000/total),low1:r1(1000/worst),p50:r1(at(s,.5)),p95:r1(at(s,.95)),p99:r1(at(s,.99)),longest:r1(longest),over33ms:slow,minutes}:null,
  auto:{changes:tierChanges.length,list:tierChanges.slice(-12)},load:{...notes,...loads},
  cost:{drawCalls:tallied?Math.round(callSum/tallied):null,triangles:tallied?Math.round(triangleSum/tallied):null,mostDrawCalls:mostCalls||null,mostTriangles:mostTriangles||null,geometries:info?.memory.geometries??null,textures:info?.memory.textures??null,programs:info?.programs?.length??null,
   textureMB:scenes?textureMemory(scenes().roots,scenes().targets,scenes().held):null,heapMB:heap?Math.round(heap.usedJSHeapSize/1048576):null,
   cpuMs:parts,gpuMs:gpuCount?Math.round(gpuSum/gpuCount*100)/100:null,gpuTimer:gl?!!gl.getExtension('EXT_disjoint_timer_query_webgl2'):false}
 }
}
export const browserText=b=>'Browser: '+b.name
export const inAppText=b=>b.inApp?'yes ('+b.inApp+')':'no'
export const rendererText=(b,d)=>b.webgl2?d.webgl:'painted garage only, no WebGL 2'
export const errorText=f=>f?f.message+'; step: '+f.step+'; '+f.time+'; tried '+f.tries+'x; '+f.quality+', '+f.track+', '+f.version:'none'
export const ADVICE='Drive a race for at least 60 seconds first, then open this page and copy.'
export const gpuText=c=>c.gpuMs?c.gpuMs+' ms':c.gpuTimer?'not measured yet':'not available on this phone'
const none='none (no race driven yet)'
export function loadText(l){
 if(!l)return null
 const parts=Object.entries(l.parts).map(([k,v])=>k+' '+v),d=l.downloaded
 return l.seconds+' s'+(parts.length?' ('+parts.join(', ')+')':'')+'; downloaded '+d.files+' files, '+d.MB+' MB, '+d.seconds+' s; already on the phone '+l.stored.files+' files, '+l.stored.MB+' MB; pictures unpacked for '+l.unpackSeconds+' s'
}
export function asText(r){
 const g=r.game,p=r.performance,c=r.cost,d=r.device,out=['BAGHDAD RUSH PERFORMANCE REPORT',r.now.version]
 if(!r.enough)out.push('NOT A RACE REPORT: only '+(p?.seconds??0)+' s of racing. '+ADVICE)
 out.push('Phone/PC: '+d.gpu+', '+(d.memoryGB??'unknown')+' GB, '+(d.cores??'unknown')+' cores, screen '+d.screen+' x'+d.pixelRatio+', canvas '+d.canvas)
 if(r.browser)out.push(browserText(r.browser)+', renderer '+rendererText(r.browser,d),'In-app browser: '+inAppText(r.browser))
 out.push('Last race that did not start: '+errorText(r.startError))
 out.push((p?'Race: ':'Set to: ')+g.quality+(g.quality==='Auto'?' ('+g.tier+', changed '+r.auto.changes+'x)':'')+(g.steady30?', steady 30':'')+', scale '+g.scale+', distance '+g.distance+', '+g.car+', '+g.track+', '+g.mode+', '+g.weather+', '+g.time+', '+g.camera)
 out.push('Copied in: '+r.now.mode+(p?', after '+p.seconds+' s of racing':', no race driven yet'))
 out.push('Speed: '+(p?p.fps+' fps, 1% low '+p.low1+', frame '+p.p50+'/'+p.p95+'/'+p.p99+' ms (p50/p95/p99), longest '+p.longest+' ms, over 33 ms: '+p.over33ms+' of '+p.frames:none))
 if(p?.minutes.length)out.push('Per minute: '+p.minutes.map(m=>m.fps).join(' '))
 out.push('One race frame: '+(c.drawCalls?c.drawCalls+' draws (most '+c.mostDrawCalls+'), '+c.triangles+' triangles (most '+c.mostTriangles+')':none)+', GPU '+gpuText(c))
 if(c.cpuMs)out.push('CPU ms a frame: '+Object.entries(c.cpuMs).map(([k,v])=>k+' '+v).join(', '))
 out.push('Memory: '+c.geometries+' geometries, '+c.textures+' textures, about '+(c.textureMB?.total??'unknown')+' MB, heap '+(c.heapMB??'unknown')+' MB')
 out.push('Load, first picture: '+(loadText(r.load.garage)??'not finished'))
 out.push('Load, last race: '+(loadText(r.load.raceStart)??'no race yet'))
 out.push('Missing: '+(r.problems.length?r.problems.join(' | '):'nothing'))
 return out.join('\n')+'\n'+JSON.stringify(r)
}
