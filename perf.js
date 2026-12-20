// Performance report: what a tester's device does with the game. Frame times are always kept (one number a frame). The share of
// each system is measured only while the report is open, its overlay is on or a measurement was started there: until then
// begin() and end() return at once. Nothing is ever sent: the report leaves the device only through the Copy button.
let on=false
export const measuring=()=>on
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
let count=0,previous=0,raced=0,longest=0,slow=0
// The overlay's own short window.
const recent=new Float32Array(120);let last=0
// Once per race frame with the browser's time. Anything else on screen breaks the chain (rest).
export function frame(ms){
 if(previous){
  const dt=ms-previous
  if(dt>0){
   times[count++%MOST]=dt;recent[last++%120]=dt;raced+=dt
   const m=Math.min(119,Math.floor(raced/60000));minuteTime[m]+=dt;minuteFrames[m]++
   if(dt>longest)longest=dt;if(dt>33.4)slow++
   if(on)measured++
  }
 }
 previous=ms;depth=0
}
export function rest(){previous=0}
export function clearFrames(){count=last=raced=longest=slow=measured=0;previous=0;minuteTime.fill(0);minuteFrames.fill(0);sums.fill(0);gpuSum=gpuCount=0;tierChanges.length=0}
const sorted=(list,n)=>Array.from(list.subarray(0,Math.min(n,list.length))).sort((a,b)=>a-b)
const at=(s,q)=>s.length?s[Math.min(s.length-1,Math.floor(s.length*q))]:0
const r1=x=>Math.round(x*10)/10
export function overlayText(){
 const s=sorted(recent,last);if(!s.length)return '– fps'
 const mean=s.reduce((a,b)=>a+b,0)/s.length
 return Math.round(1000/mean)+' fps  '+r1(mean)+' ms  p95 '+r1(at(s,.95))+' ms'
}

// ---- tier changes by Auto, load times -----------------------------------------
const tierChanges=[],notes={}
export function tierChanged(from,to){tierChanges.push({at:Math.round(raced/1000),from,to})}
export function note(name,ms){notes[name]=Math.round(ms)}
export const noteOnce=(name,ms)=>{if(!(name in notes))note(name,ms)}

// ---- the graphics card --------------------------------------------------------
// Time per frame on the GPU where the browser offers it. One question at a time, asked every few frames.
let gl,timer,question=null,asked=false,gpuSum=0,gpuCount=0,turn=0,renderer
export function watch(R){renderer=R;gl=R.getContext()}
export function gpuBegin(){
 if(!on||!gl||asked)return
 if(timer===undefined)timer=gl.getExtension('EXT_disjoint_timer_query_webgl2')||null
 if(!timer)return
 if(question){
  if(!gl.getQueryParameter(question,gl.QUERY_RESULT_AVAILABLE))return
  if(!gl.getParameter(timer.GPU_DISJOINT_EXT)){gpuSum+=gl.getQueryParameter(question,gl.QUERY_RESULT)/1e6;gpuCount++}
  gl.deleteQuery(question);question=null
 }
 if(turn++%4)return
 question=gl.createQuery();gl.beginQuery(timer.TIME_ELAPSED_EXT,question);asked=true
}
export function gpuEnd(){if(asked){gl.endQuery(timer.TIME_ELAPSED_EXT);asked=false}}
// The whole frame's draw calls and triangles: three.js starts again at every pass, so the passes are added up here.
export const cost={calls:0,triangles:0}
let calls=0,triangles=0
export function tallyStart(){if(!on||!renderer)return;renderer.info.autoReset=false;renderer.info.reset()}
export function tallyEnd(){if(!on||!renderer)return;calls=renderer.info.render.calls;triangles=renderer.info.render.triangles;cost.calls=calls;cost.triangles=triangles;renderer.info.autoReset=true}

export function measure(want){
 if(want===on)return
 if(renderer&&!want)renderer.info.autoReset=true
 on=want;depth=0
 if(want){sums.fill(0);measured=0;gpuSum=gpuCount=0}
}

// Estimated GPU memory of everything in the given scenes: every texture once, with its smaller copies.
export function textureMemory(roots,targets=[]){
 const seen=new Set();let plain=0,packed=0,buffers=0,n=0
 const add=t=>{
  if(!t?.isTexture||seen.has(t))return;seen.add(t)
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
export function report({canvas,game,scenes}){
 const s=sorted(times,count),total=s.reduce((a,b)=>a+b,0),slowest=s.slice(-Math.max(1,Math.ceil(s.length*.01))),n=Math.min(120,Math.ceil(raced/60000))
 const worst=slowest.reduce((a,b)=>a+b,0)/slowest.length
 const minutes=[];for(let i=Math.max(0,n-10);i<n;i++)if(minuteTime[i])minutes.push({minute:i+1,fps:r1(minuteFrames[i]*1000/minuteTime[i])})
 const info=renderer?.info,heap=performance.memory
 const parts=measured?Object.fromEntries(PARTS.map((k,i)=>[k,Math.round(sums[i]/measured*100)/100]).filter(([,v])=>v>0)):null
 return {
  device:device(canvas),game:game(),
  performance:s.length?{frames:count,seconds:Math.round(raced/1000),fps:r1(s.length*1000/total),low1:r1(1000/worst),p50:r1(at(s,.5)),p95:r1(at(s,.95)),p99:r1(at(s,.99)),longest:r1(longest),over33ms:slow,minutes}:null,
  auto:{changes:tierChanges.length,list:tierChanges.slice(-12)},load:{...notes},
  cost:{drawCalls:calls||null,triangles:triangles||null,geometries:info?.memory.geometries??null,textures:info?.memory.textures??null,programs:info?.programs?.length??null,
   textureMB:scenes?textureMemory(scenes().roots,scenes().targets):null,heapMB:heap?Math.round(heap.usedJSHeapSize/1048576):null,
   cpuMs:parts,gpuMs:gpuCount?Math.round(gpuSum/gpuCount*100)/100:null}
 }
}
export function asText(r){
 const g=r.game,p=r.performance,c=r.cost,d=r.device,out=['BAGHDAD RUSH PERFORMANCE REPORT',g.version]
 out.push('Phone/PC: '+d.gpu+', '+(d.memoryGB??'?')+' GB, '+(d.cores??'?')+' cores, screen '+d.screen+' x'+d.pixelRatio+', canvas '+d.canvas)
 out.push('Game: '+g.quality+(g.quality==='Auto'?' ('+g.tier+', changed '+r.auto.changes+'x)':'')+(g.steady30?', steady 30':'')+', scale '+g.scale+', distance '+g.distance+', '+g.car+', '+g.track+', '+g.mode+', '+g.weather+', '+g.time+', '+g.camera)
 out.push(p?'Speed: '+p.fps+' fps, 1% low '+p.low1+', frame '+p.p50+'/'+p.p95+'/'+p.p99+' ms (p50/p95/p99), longest '+p.longest+' ms, over 33 ms: '+p.over33ms+' of '+p.frames:'Speed: no race driven yet')
 if(p?.minutes.length)out.push('Per minute: '+p.minutes.map(m=>m.fps).join(' '))
 out.push('Load: first picture '+(r.load.firstFrame??'?')+' ms, car '+(r.load.car??'?')+' ms, race '+(r.load.race??'?')+' ms')
 out.push('Cost: '+(c.drawCalls??'?')+' draws, '+(c.triangles??'?')+' triangles, '+c.geometries+' geometries, '+c.textures+' textures, about '+(c.textureMB?.total??'?')+' MB, heap '+(c.heapMB??'?')+' MB, GPU '+(c.gpuMs??'?')+' ms')
 if(c.cpuMs)out.push('CPU ms a frame: '+Object.entries(c.cpuMs).map(([k,v])=>k+' '+v).join(', '))
 return out.join('\n')+'\n'+JSON.stringify(r)
}
