export function transmission(speed){
 const limits=[0,68,113,163,209,264,320]
 let gear=1
 while(gear<6&&speed>=limits[gear])gear++
 const rev=gear===1?speed/68:.57+.43*(speed-limits[gear-1])/(limits[gear]-limits[gear-1])
 return {gear,rev:Math.min(1.04,rev)}
}

// Every combustion car uses a real recording (Wikimedia Commons, CC BY 3.0, packs from
// supercar-engine-sound) of its own engine or the closest one by cylinder count and layout.
// order scales the pitch by firing frequency (a V10 fires 10/12 as often as a V12, a W16 16/12);
// tone is the exhaust low-pass corner, so cars sharing a recording still sound different.
const voices={
 'mclaren-p1':{family:'rec-765lt',order:.97,tone:6400,idle:900,redline:8500,gain:1},
 'ferrari-laferrari':{family:'rec-svj',order:1.03,tone:8200,idle:1000,redline:9250,gain:1},
 'koenigsegg-jesko':{family:'rec-temerario',order:.95,tone:7000,idle:950,redline:8500,gain:1},
 'porsche-gt3-rs':{family:'rec-gt3rs',order:1,tone:9000,idle:900,redline:9000,gain:1},
 'bmw-m4-csl':{family:'rec-turbos',order:1,tone:5200,idle:800,redline:7200,gain:1},
 'audi-r8':{family:'rec-sto',order:1,tone:7600,idle:1000,redline:8700,gain:1},
 'aston-martin-vantage':{family:'rec-765lt',order:.9,tone:4400,idle:750,redline:7000,gain:1},
 'chevrolet-corvette-c8':{family:'rec-temerario',order:.84,tone:3800,idle:700,redline:6500,gain:1.05},
 'ferrari-sf90-xx':{family:'rec-temerario',order:1.02,tone:7800,idle:1000,redline:8200,gain:1},
 'ford-mustang-shelby':{family:'rec-765lt',order:.84,tone:3300,idle:700,redline:6200,gain:1.1},
 'mclaren-570s':{family:'rec-765lt',order:.92,tone:5200,idle:850,redline:8000,gain:.95},
 'mclaren-18-senna':{family:'rec-765lt',order:1.05,tone:9000,idle:950,redline:8250,gain:1.05},
 'bugatti-chiron':{family:'rec-svj',order:16/12,tone:3600,idle:700,redline:6700,gain:1.05},
 'bmw-g82-m4':{family:'rec-turbos',order:.95,tone:4400,idle:800,redline:7200,gain:1},
 'aston-martin-db11':{family:'rec-svj',order:.95,tone:4200,idle:700,redline:7000,gain:.95},
 'bugatti-bolide':{family:'rec-svj',order:16/12,tone:6400,idle:900,redline:7100,gain:1.05},
 'bugatti-tourbillon':{family:'rec-svj',order:16/12,tone:5000,idle:800,redline:9000,gain:1},
 'koenigsegg-one':{family:'rec-temerario',order:1,tone:8600,idle:900,redline:8250,gain:1},
 'pagani-utopia':{family:'rec-svj',order:.98,tone:5400,idle:850,redline:6700,gain:1},
 'lamborghini-v12-vision':{family:'rec-svj',order:1.06,tone:9500,idle:1000,redline:9500,gain:1},
 'ferrari-vision-gt':{family:'rec-gt3rs',order:1.1,tone:8000,idle:1000,redline:9500,gain:.95},
 'dodge-srt-tomahawk':{family:'rec-turbos',order:1.15,tone:7000,idle:1100,redline:10000,gain:1},
 'ferrari-499p':{family:'rec-turbos',order:1.05,tone:6200,idle:1000,redline:9000,gain:1},
 'lamborghini-centenario-roadster':{family:'rec-svj',order:.98,tone:7000,idle:950,redline:8600,gain:1.05},
 'porsche-mission':{family:'electric',order:1.25,tone:9000,idle:400,redline:9000,gain:1.4},
 'dodge-viper-srt':{family:'rec-sto',order:.86,tone:4200,idle:700,redline:6200,gain:1.1},
 'ferrari-scuderia-f1':{family:'rec-sto',order:1.02,tone:9000,idle:4000,redline:12000,gain:.95},
 'mclaren-mcl60-f1':{family:'rec-gt3rs',order:1.05,tone:8000,idle:4000,redline:12000,gain:.95},
 'aston-martin-f1-amr23':{family:'rec-sto',order:.96,tone:7400,idle:4000,redline:11500,gain:.95},
 'alpine-a523':{family:'rec-gt3rs',order:.98,tone:7000,idle:4000,redline:11500,gain:.95},
 'red-bull-rb19':{family:'rec-sto',order:1.08,tone:9500,idle:4000,redline:12000,gain:.95},
 'alphatauri-at04':{family:'rec-turbos',order:1.2,tone:7600,idle:4000,redline:11500,gain:.95},
 'mercedes-w14':{family:'rec-turbos',order:1.25,tone:8400,idle:4000,redline:12000,gain:.95}
}
const fallback={family:'rec-765lt',order:1,tone:5000,idle:900,redline:8000,gain:1}
export const voiceOf=id=>voices[id]||fallback

let families
const library=()=>families??=fetch('./audio/engines.json').then(r=>r.json())
const files=new Map()
function bytes(name){
 if(!files.has(name))files.set(name,fetch('./audio/'+name).then(r=>{if(!r.ok)throw new Error(name);return r.arrayBuffer()}))
 return files.get(name)
}

export function createMotor(ctx){
 const output=ctx.createGain(),bus=ctx.createGain(),limit=ctx.createDynamicsCompressor()
 const tone=ctx.createBiquadFilter(),body=ctx.createBiquadFilter()
 tone.type='lowpass';tone.Q.value=.6;body.type='peaking';body.Q.value=.9;body.gain.value=3
 bus.gain.value=0
 limit.threshold.value=-9;limit.ratio.value=5
 tone.connect(body).connect(limit).connect(bus).connect(output).connect(ctx.destination)
 const fxBus=ctx.createGain();fxBus.connect(output)
 const decoded=new Map()
 function decode(name){
  if(!decoded.has(name))decoded.set(name,bytes(name).then(b=>ctx.decodeAudioData(b)))
  return decoded.get(name)
 }
 const layers={on:[],off:[]}
 let voice=fallback,bank=[],token=0,live=false,lastRPM=900
 function setCar(id){
  const next=voiceOf(id),mine=++token
  stop();voice=next
  tone.frequency.value=voice.tone;body.frequency.value=Math.min(900,160*voice.order)
  return library().then(lib=>{
   const fam=lib[voice.family]||lib[fallback.family]
   return Promise.all(fam.loops.map(async l=>({rpm:l.rpm,layer:l.layer||'on',buffer:await decode(l.file),gain:fam.gain*(l.gain||1)})))
  }).then(loops=>{
   if(mine!==token)return
   loops.sort((a,b)=>a.rpm-b.rpm)
   bank=loops;layers.on=loops.filter(l=>l.layer==='on');layers.off=loops.filter(l=>l.layer==='off')
  }).catch(console.warn)
 }
 // Granular playback. The recorded packs hold short constant-rpm excerpts (0.15-1 s);
 // looping one repeats it several times a second and buzzes like a synth. Instead,
 // overlapping 90 ms grains from random points of each excerpt keep the recorded
 // timbre with no repetition. Triangular windows at 50% overlap sum to a flat level.
 const GRAIN=.09,HOP=.045
 let nextGrain=0,target=[]
 function grain(buffer,w,rate,t,dest=tone){
  const src=ctx.createBufferSource(),g=ctx.createGain()
  src.buffer=buffer;src.playbackRate.value=rate
  const span=GRAIN*rate,dur=buffer.duration
  if(dur<span+.01)src.loop=true
  const off=dur>span?Math.random()*(dur-span):Math.random()*dur
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(w,t+GRAIN/2);g.gain.linearRampToValueAtTime(0,t+GRAIN)
  src.connect(g).connect(dest);src.start(t,off);src.stop(t+GRAIN+.02)
  src.onended=()=>{src.disconnect();g.disconnect()}
 }
 function weights(rpm,power){
  const eff=rpm*voice.order,out=[]
  // Recorded packs have separate on- and off-throttle excerpts.
  const load=power?1:Math.min(1,Math.max(0,(2000-eff)/1050))
  const sets=layers.off.length?[[layers.on,load],[layers.off,1-load]]:[[layers.on,1]]
  for(const [list,weight] of sets)for(let i=0;i<list.length;i++){
   const s=list[i],next=list[eff>s.rpm?i+1:i-1]
   const distance=next?Math.min(1,Math.abs((eff-s.rpm)/(next.rpm-s.rpm))):Math.min(1,Math.abs(eff-s.rpm)/1000)
   const w=weight*Math.cos(distance*Math.PI/2)*s.gain*voice.gain
   if(w>.01)out.push({buffer:s.buffer,w,rate:Math.max(.5,Math.min(2,eff/s.rpm))})
  }
  return out
 }
 function pump(now){
  if(nextGrain<now)nextGrain=now+.01
  while(nextGrain<now+.12){
   for(const x of target)grain(x.buffer,x.w,x.rate,nextGrain)
   for(const slot of slots)if(slot.on&&slot.loop)grain(slot.loop.buffer,slot.loop.gain*slot.loop.voice.gain,slot.rate,nextGrain,slot.g)
   nextGrain+=HOP
  }
 }
 function blend(rpm,power,now){
  target=weights(rpm,power)
  // Load: an open throttle is bright and loud, a closed one muffled.
  tone.frequency.setTargetAtTime(power||layers.off.length?voice.tone:voice.tone*.42,now,.06)
  pump(now)
 }
 function stop(){
  live=false
  const now=ctx.currentTime
  bus.gain.cancelScheduledValues(now)
  bus.gain.setValueAtTime(0,now)
  target=[];nextGrain=0
  tyres(0,0);rivals([])
  if(hiss)hiss.gain.setTargetAtTime(0,now,.05)
 }
 function run(audible,speed,power,boost){
  if(!audible){if(live)stop();return}
  const now=ctx.currentTime
  live=true;lastRPM=voice.idle+(voice.redline-voice.idle)*transmission(speed).rev
  bus.gain.setTargetAtTime(boost?.95:power?.77:.5,now,.035)
  blend(lastRPM,power,now)
  nitrous(boost)
 }

 // One-shot and looping effects: recorded tyre squeal, impacts, scrapes, backfire pops,
 // nitrous and gear changes (Freesound, CC0 and CC BY; see credits).
 const shots={}
 for(const n of ['impact1','impact2','impact3','impact4','scrape','pop1','pop2','pop3','pop4','nitro','squeal','squeal2','hiss'])
  shots[n]=decode('sfx/'+n+'.wav').catch(()=>null)
 function play(name,gain=1,rate=1,pan=0){
  shots[name].then(buffer=>{
   if(!buffer)return
   const src=ctx.createBufferSource(),g=ctx.createGain(),p=ctx.createStereoPanner?ctx.createStereoPanner():null
   src.buffer=buffer;src.playbackRate.value=rate;g.gain.value=gain
   if(p){p.pan.value=Math.max(-1,Math.min(1,pan));src.connect(g).connect(p).connect(fxBus)}else src.connect(g).connect(fxBus)
   src.onended=()=>{src.disconnect();g.disconnect();p?.disconnect()}
   src.start()
  })
 }
 const squealGain=ctx.createGain();squealGain.gain.value=0;squealGain.connect(fxBus)
 let squealSrc=null,squealPending=false
 function tyres(level,speed){
  const now=ctx.currentTime
  if(level>.02&&!squealSrc&&!squealPending){
   squealPending=true
   shots.squeal.then(buffer=>{
    squealPending=false
    if(!buffer||squealSrc)return
    squealSrc=ctx.createBufferSource();squealSrc.buffer=buffer;squealSrc.loop=true
    squealSrc.connect(squealGain);squealSrc.start(0,Math.random()*buffer.duration)
   })
  }
  squealGain.gain.setTargetAtTime(Math.min(1,level)*.75,now,level>squealGain.gain.value?.03:.09)
  if(squealSrc)squealSrc.playbackRate.setTargetAtTime(.85+.3*Math.min(1,speed/60)+.08*level,now,.1)
  if(level<=.02&&squealSrc&&squealGain.gain.value<.01){squealSrc.stop();squealSrc.disconnect();squealSrc=null}
 }
 let hiss=null,hissSrc=null,boosting=false
 function nitrous(on){
  if(on&&!boosting){
   play('nitro',.7)
   shots.hiss.then(buffer=>{
    if(!buffer||hissSrc)return
    hiss=ctx.createGain();hiss.gain.value=0;hiss.connect(fxBus)
    hissSrc=ctx.createBufferSource();hissSrc.buffer=buffer;hissSrc.loop=true;hissSrc.connect(hiss);hissSrc.start()
   })
  }
  boosting=on
  if(hiss)hiss.gain.setTargetAtTime(on?.35:0,ctx.currentTime,on?.05:.2)
 }
 // Nearby rivals: each of the two nearest cars plays its own recorded engine,
 // pitched by its speed, faded by distance and panned by bearing.
 const slots=[0,1].map(()=>{const g=ctx.createGain(),p=ctx.createStereoPanner?ctx.createStereoPanner():null;g.gain.value=0;if(p)g.connect(p).connect(limit);else g.connect(limit);return {g,p,key:null,loop:null,on:false,rate:1}})
 const loopCache=new Map()
 function rivalLoop(id){
  if(!loopCache.has(id))loopCache.set(id,library().then(lib=>{
   const v=voiceOf(id),fam=lib[v.family]||lib[fallback.family]
   const on=fam.loops.filter(l=>(l.layer||'on')==='on'),pick=on.reduce((a,b)=>Math.abs(b.rpm-5000)<Math.abs(a.rpm-5000)?b:a)
   return decode(pick.file).then(buffer=>({buffer,rpm:pick.rpm,voice:v,gain:fam.gain*(pick.gain||1)}))
  }))
  return loopCache.get(id)
 }
 function rivals(list){
  const now=ctx.currentTime
  slots.forEach((slot,i)=>{
   const r=live?list[i]:null
   if(!r){slot.on=false;slot.g.gain.setTargetAtTime(0,now,.15);return}
   if(slot.key!==r.id){
    slot.key=r.id;slot.loop=null
    rivalLoop(r.id).then(loop=>{if(slot.key===r.id)slot.loop=loop})
   }
   slot.on=!!slot.loop
   if(!slot.loop)return
   const v=slot.loop.voice,rpm=v.idle+(v.redline-v.idle)*transmission(r.kmh).rev
   slot.rate=Math.max(.5,Math.min(2,rpm*v.order/slot.loop.rpm))
   const near=Math.max(0,1-r.dist/90)
   slot.g.gain.setTargetAtTime(.55*near*near*slot.loop.gain*v.gain,now,.1)
   if(slot.p)slot.p.pan.setTargetAtTime(Math.max(-1,Math.min(1,r.pan)),now,.1)
  })
 }
 run.rivals=rivals
 run.setCar=setCar
 run.tyres=tyres
 run.play=play
 run.volume=value=>output.gain.setTargetAtTime(value,ctx.currentTime,.05)
 run.stop=stop
 run.finish=()=>{
  if(!live)return
  live=false
  tyres(0,0);nitrous(false)
  // Schedule on the audio clock so a slow replay frame cannot stall the fade.
  const now=ctx.currentTime,seconds=1.65,gain=bus.gain.value
  bus.gain.cancelScheduledValues(now)
  bus.gain.setValueAtTime(gain,now)
  bus.gain.linearRampToValueAtTime(gain*.52,now+.35)
  bus.gain.linearRampToValueAtTime(gain*.13,now+1.05)
  bus.gain.linearRampToValueAtTime(0,now+seconds)
  target=[]
  for(let t=0;t<seconds;t+=HOP){
   const u=t/seconds
   for(const x of weights(voice.idle+(lastRPM-voice.idle)*(1-u)**1.8,false))grain(x.buffer,x.w,x.rate,now+t)
  }
  nextGrain=now+seconds
 }
 return run
}
