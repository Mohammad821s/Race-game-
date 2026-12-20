// Settings, Performance: the live report for testers, the Copy button and the small overlay. The numbers come from perf.js.
import {field,toggle,icon} from './controls.js'
import {measure,report,asText,overlayText,clearFrames,describe,loadText,gpuText,browserText,inAppText,rendererText,errorText,ADVICE} from './perf.js'
// source: what perf.report needs. stage: where the overlay sits.
export function perfPanel(panel,dialog,source){
 const $=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e}
 let overlay=false,shown=0
 try{overlay=localStorage.rushPerfOverlay==='on'}catch{}
 const box=$('div');box.id='perf-overlay';box.hidden=true;box.setAttribute('aria-hidden','true');document.body.append(box)
 const follow=()=>{box.hidden=!overlay;measure(overlay)}
 describe(source.game)
 const visible=()=>dialog.open&&!panel.hidden
 const advice=$('p','perf-lead perf-advice',ADVICE),rows=$('dl','perf-rows'),copied=$('small','perf-note'),text=$('textarea','perf-text')
 text.readOnly=true;text.hidden=true;text.rows=5;text.setAttribute('aria-label','Performance report as text')
 copied.setAttribute('role','status')
 const button=(label,mark,run)=>{const b=$('button');b.type='button';b.innerHTML=icon(mark)+'<span>'+label+'</span>';b.onclick=run;return b}
 const copy=button('Copy report','share',async()=>{
  const out=asText(report(source));let ok=false
  try{await navigator.clipboard.writeText(out);ok=true}catch{}
  // Without the clipboard (old browsers, no permission) the text is shown, marked and ready to copy by hand.
  if(!ok){text.hidden=false;text.value=out;text.focus();text.select();try{ok=document.execCommand('copy')}catch{}}
  copied.textContent=(ok?'Copied. Paste it in a message.':'Press and hold the text to copy it.')+(advice.hidden?'':' It has no full race in it yet.')
 })
 const again=button('Start again','retry',()=>{clearFrames();copied.textContent='Counting from zero.';draw()})
 const tools=$('div','perf-tools');tools.append(copy,again)
 panel.append(
  $('p','perf-lead','Right after a race, open this page and press Copy report. Nothing is sent: the report only goes where you paste it.'),
  advice,
  tools,copied,text,rows,
  field('Frame time overlay','A small line with fps and frame time during the race',toggle('Frame time overlay',()=>overlay,v=>{
   overlay=v;try{localStorage.rushPerfOverlay=v?'on':'off'}catch{}
   follow()
  })))
 const put=(label,value)=>{const row=$('div');row.append($('dt','',label),$('dd','',value));rows.append(row)}
 function draw(){
  const r=report(source),p=r.performance,c=r.cost,g=r.game,d=r.device,x=v=>v??'–'
  rows.replaceChildren();advice.hidden=r.enough
  put('Copied in',r.now.mode+(p?', after '+p.seconds+' s of racing':', no race driven yet'))
  put('Frame rate',p?p.fps+' fps, slowest 1% '+p.low1+' fps':'Drive first')
  if(p){
   put('Frame time','half under '+p.p50+' ms, 95% under '+p.p95+', 99% under '+p.p99)
   put('Slow frames',p.over33ms+' of '+p.frames+' over 33 ms, longest '+p.longest+' ms')
   if(p.minutes.length)put('Each minute',p.minutes.map(m=>m.fps).join('  ')+' fps')
  }
  put('Quality',g.quality+(g.quality==='Auto'?', now '+g.tier+', changed '+r.auto.changes+' times':'')+', picture '+d.canvas+', distance '+g.distance)
  put(p?'Race':'Set to',[g.car,g.track,g.mode,g.weather,g.time,g.camera].join(', '))
  put('Device',d.gpu+', '+x(d.memoryGB)+' GB, '+x(d.cores)+' cores, screen '+d.screen+' x'+d.pixelRatio)
  if(r.browser){put('Browser',r.browser.name);put('In-app browser',inAppText(r.browser));put('Renderer',rendererText(r.browser,d))}
  put('Last start error',errorText(r.startError))
  put('First picture',loadText(r.load.garage)??'–')
  put('Last race load',loadText(r.load.raceStart)??'–')
  put('One race frame',c.drawCalls?c.drawCalls+' draws, '+c.triangles+' triangles':'Drive first')
  put('Memory','textures about '+x(c.textureMB?.total)+' MB'+(c.heapMB?', script '+c.heapMB+' MB':''))
  if(c.cpuMs)put('CPU per frame',Object.entries(c.cpuMs).map(([k,v])=>k+' '+v).join(', ')+' ms')
  put('GPU per frame',gpuText(c))
  put('Missing',r.problems.length?r.problems.join(', '):'nothing')
 }
 setInterval(()=>{if(visible())draw()},1000)
 const opened=new MutationObserver(()=>{if(visible())draw()})
 opened.observe(panel,{attributes:true,attributeFilter:['hidden']});opened.observe(dialog,{attributes:true,attributeFilter:['open']})
 follow()
 // Twice a second during a race.
 return ms=>{if(overlay&&ms>=shown){shown=ms+500;box.textContent=overlayText()}}
}
