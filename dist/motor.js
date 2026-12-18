import {forecast} from './weather.js'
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
 'kralzfiller-gtr':{family:'rec-temerario',order:1.1,tone:10000,idle:1050,redline:10000,gain:1},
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
// Exhaust pops (sfx/pops, cut from three CC0 recordings). What kind of engine decides the samples, how many pops a burst
// has and how close together; the car's own voice above moves their pitch and tone, so no two cars sound alike.
const ENGINES={
 // W16: deep and heavy, few big bangs.
 w16:{sounds:{big:['bang1','bang2'],small:['burble1','burble3','bang4']},count:[1,3],gap:[.09,.17],rate:.72,cut:1600,loud:1.1,length:1.15},
 // V12 and V10: a sharp, rapid crackle.
 v12:{sounds:{big:['crack1','crack3','bang3'],small:['crack2','crack4','crack5']},count:[3,7],gap:[.035,.07],rate:1.12,cut:9000,loud:1.15,length:.9},
 // V8: throaty.
 v8:{sounds:{big:['bang2','bang4','bang1'],small:['bang3','burble2','crack3']},count:[2,4],gap:[.06,.12],rate:.9,cut:4200,loud:1,length:1},
 // Turbo engines: a softer burble.
 turbo:{sounds:{big:['bang4','burble2'],small:['burble1','burble2','burble3','burble4']},count:[3,6],gap:[.05,.09],rate:1,cut:2600,loud:.62,length:.85},
 // Formula 1: short and high.
 f1:{sounds:{big:['crack1','crack3'],small:['crack2','crack4','crack5']},count:[1,3],gap:[.03,.045],rate:1.45,cut:12000,loud:1.05,length:.6}
}
const ENGINE={'mclaren-p1':'v8','ferrari-laferrari':'v12','koenigsegg-jesko':'v8','porsche-gt3-rs':'v12','bmw-m4-csl':'turbo','audi-r8':'v12','aston-martin-vantage':'v8',
 'chevrolet-corvette-c8':'v8','ferrari-sf90-xx':'v8','ford-mustang-shelby':'v8','mclaren-570s':'v8','mclaren-18-senna':'v8','bugatti-chiron':'w16','bmw-g82-m4':'turbo',
 'aston-martin-db11':'v12','bugatti-bolide':'w16','bugatti-tourbillon':'w16','koenigsegg-one':'v8','pagani-utopia':'v12','lamborghini-v12-vision':'v12',
 'kralzfiller-gtr':'v12','ferrari-vision-gt':'v12','dodge-srt-tomahawk':'v12','ferrari-499p':'turbo','lamborghini-centenario-roadster':'v12','dodge-viper-srt':'v8',
 'ferrari-scuderia-f1':'f1','mclaren-mcl60-f1':'f1','aston-martin-f1-amr23':'f1','alpine-a523':'f1','red-bull-rb19':'f1','alphatauri-at04':'f1','mercedes-w14':'f1'}
// How the pops of this car sound and come, or null for an electric car.
export function popVoice(id){
 const kind=ENGINE[id],v=voices[id];if(!kind||!v||v.family==='electric')return null
 const e=ENGINES[kind],pitch=e.rate*Math.pow(v.redline/8000,.3)*Math.pow(v.order,.25),cut=e.cut*Math.min(1.25,Math.max(.75,v.tone/5000))
 const pick=list=>list[Math.floor(Math.random()*list.length)]
 return {kind,count:e.count,gap:e.gap,length:e.length,
  sound:size=>'pops/'+pick(size>.55?e.sounds.big:e.sounds.small),
  // A bigger flame is a louder, slightly deeper pop.
  play:size=>({gain:e.loud*(.22+.78*size)*v.gain,rate:pitch*(1.08-.16*size)*(.94+Math.random()*.12),cut:cut*(.75+.5*Math.random())})}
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
 // Opened wide except during the slow motion of a screen break.
 const haze=ctx.createBiquadFilter();haze.type='lowpass';haze.Q.value=.3;haze.frequency.value=22000
 let drag=1
 // Rev limiter: while the slide model says the fuel cut is bouncing, a rounded square wave (12 to 16 Hz) dips
 // the engine's loudness and pitch on every cut. Electric motors taper instead and never bounce.
 const cutGain=ctx.createGain(),bounce=ctx.createOscillator(),soften=ctx.createBiquadFilter()
 const cutDepth=ctx.createGain(),pitchDepth=ctx.createGain()
 bounce.type='square';bounce.frequency.value=14;soften.type='lowpass';soften.frequency.value=70;soften.Q.value=.5
 cutDepth.gain.value=0;pitchDepth.gain.value=0
 bounce.connect(soften);soften.connect(cutDepth).connect(cutGain.gain);soften.connect(pitchDepth)
 bounce.start()
 let bouncing=0
 tone.connect(body).connect(cutGain).connect(limit).connect(bus).connect(haze).connect(output).connect(ctx.destination)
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
 // Each excerpt was rendered offline into a 4 s seamless loop from random grains of the
 // original recording, so playback is continuous and never depends on the frame rate.
 function start(s){
  const src=ctx.createBufferSource(),mix=ctx.createGain()
  src.buffer=s.buffer;src.loop=true;mix.gain.value=0
  src.connect(mix).connect(tone)
  if(src.detune)pitchDepth.connect(src.detune)
  src.onended=()=>{src.disconnect();mix.disconnect();if(src.detune)try{pitchDepth.disconnect(src.detune)}catch{};if(s.src===src)s.src=null}
  src.start(0,Math.random()*s.buffer.duration);s.src=src;s.mix=mix
 }
 function blend(rpm,power,now){
  const eff=rpm*voice.order
  const load=power?1:Math.min(1,Math.max(0,(2000-eff)/1050))
  const sets=layers.off.length?[[layers.on,load],[layers.off,1-load]]:[[layers.on,1]]
  for(const [list,weight] of sets)for(let i=0;i<list.length;i++){
   const s=list[i],next=list[eff>s.rpm?i+1:i-1]
   // Past the highest (or below the lowest) recording, that recording carries the sound alone
   // and only its pitch moves. It never fades out at top speed.
   const edge=(i===list.length-1&&eff>=s.rpm)||(i===0&&eff<=s.rpm)
   const distance=edge?0:next?Math.min(1,Math.abs((eff-s.rpm)/(next.rpm-s.rpm))):1
   const w=weight*Math.cos(distance*Math.PI/2)*s.gain*voice.gain
   if(w<.01&&!s.src)continue
   if(!s.src)start(s)
   s.mix.gain.setTargetAtTime(w,now,.06)
   s.src.playbackRate.setTargetAtTime(Math.max(.5,Math.min(2.2,eff/s.rpm))*drag,now,.05)
  }
  tone.frequency.setTargetAtTime(power||layers.off.length?voice.tone:voice.tone*.42,now,.06)
 }
 function stop(){
  run.weather(false);run.slow(false)
  live=false
  const now=ctx.currentTime
  bus.gain.cancelScheduledValues(now)
  bus.gain.setValueAtTime(0,now)
  for(const s of bank)if(s.src){s.src.stop(now);s.src.disconnect();s.src=null}
  tyres(0,0);skid(0,0,0,false);limiter(0);rivals([]);run.wind(0,0)
  if(hiss)hiss.gain.setTargetAtTime(0,now,.05)
 }
 // drive (slide model only): {rev, limit}. rev is the engine speed from the driven wheels (0 to 1.04),
 // limit how much of the time the fuel cut is active.
 function run(audible,speed,power,boost,drive){
  if(!audible){if(live)stop();return}
  const now=ctx.currentTime
  live=true;lastRPM=voice.idle+(voice.redline-voice.idle)*(drive?drive.rev:transmission(speed).rev)
  limiter(drive&&voice.family!=='electric'?Math.min(1,Math.max(0,(drive.limit-.05)/.25)):0)
  bus.gain.setTargetAtTime(boost?.95:power?.77:.5,now,.035)
  blend(lastRPM,power,now)
  nitrous(boost)
 }

 // One-shot and looping effects: recorded tyre squeal, impacts, scrapes, backfire pops,
 // nitrous and gear changes (Freesound, CC0 and CC BY; see credits).
 const shots={}
 for(const n of ['impact1','impact2','impact3','impact4','scrape','nitro','squeal','squeal2','hiss'])
  shots[n]=decode('sfx/'+n+'.wav').catch(()=>null)
 shots.shutter=decode('sfx/shutter.mp3').catch(()=>null)
 // The exhaust pops are small (about 320 KB together): load them now so the first one is heard with its flame.
 for(const n of new Set(Object.values(ENGINES).flatMap(e=>[...e.sounds.big,...e.sounds.small])))shots['pops/'+n]=decode('sfx/pops/'+n+'.wav').catch(()=>null)
 function play(name,gain=1,rate=1,pan=0,cut=0){
  // Exhaust pops are fetched the first time they are needed.
  shots[name]??=decode('sfx/'+name+'.wav').catch(()=>null)
  shots[name].then(buffer=>{
   if(!buffer)return
   const src=ctx.createBufferSource(),g=ctx.createGain(),p=ctx.createStereoPanner?ctx.createStereoPanner():null
   src.buffer=buffer;src.playbackRate.value=rate;g.gain.value=gain
   let head=src
   if(cut){const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=cut;f.Q.value=.5;src.connect(f);head=f;src.addEventListener('ended',()=>f.disconnect())}
   if(p){p.pan.value=Math.max(-1,Math.min(1,pan));head.connect(g).connect(p).connect(fxBus)}else head.connect(g).connect(fxBus)
   src.onended=()=>{src.disconnect();g.disconnect();p?.disconnect()}
   src.start()
  })
 }
 // Drift grades. The file is a short whoosh and then a deep boom, and the picture waits for the boom.
 const HIT={from:.1,boom:.299,loud:1.5,tail:.8} // seconds in sfx/grade.wav, which starts .45 s into the original
 let hit=null,hitBuffer=null
 decode('sfx/grade.wav').then(b=>{hitBuffer=b}).catch(()=>{})
 // Returns a function: seconds until the boom is heard, or null while the audio clock stands still.
 run.grade=(volume,pitch)=>{
  if(!hitBuffer||ctx.state!=='running')return null
  const now=ctx.currentTime,src=ctx.createBufferSource(),g=ctx.createGain(),level=volume*HIT.loud,boom=now+(HIT.boom-HIT.from)/pitch
  if(hit){hit.gain.cancelScheduledValues(now);hit.gain.setTargetAtTime(0,now,.018)}
  src.buffer=hitBuffer;src.playbackRate.value=pitch
  g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(level,now+.03)
  g.gain.setValueAtTime(level,boom+.06);g.gain.linearRampToValueAtTime(0,boom+HIT.tail)
  src.connect(g).connect(fxBus);src.start(now,HIT.from);src.stop(boom+HIT.tail+.05)
  src.onended=()=>{src.disconnect();g.disconnect();if(hit===g)hit=null}
  hit=g
  const late=Math.min(.25,ctx.outputLatency||ctx.baseLatency||0)
  return ()=>ctx.state==='running'?boom+late-ctx.currentTime:null
 }
 // Heard only: the engine sinks and dulls while the glass hangs in the air.
 run.slow=on=>{
  drag=on?.8:1
  haze.frequency.setTargetAtTime(on?900:22000,ctx.currentTime,on?.08:.15)
 }
 function limiter(amount){
  const now=ctx.currentTime
  // A new bout of bouncing gets its own rate, as real limiters differ from engine to engine.
  if(amount>.05&&bouncing<=.05)bounce.frequency.setValueAtTime(12+Math.random()*4,now)
  bouncing=amount
  cutGain.gain.setTargetAtTime(1-.3*amount,now,.04)
  cutDepth.gain.setTargetAtTime(.3*amount,now,.04)
  pitchDepth.gain.setTargetAtTime(28*amount,now,.04)
 }
 // Tyres in the slide model (burnouts, donuts, drifts): a seamless loop cut from a CC0 recording
 // (sfx/skid.wav, Freesound 71741). Wheelspin and slip angle set loudness and pitch; it fades as grip returns.
 // A wet road gives a softer, duller squeal.
 const skidGain=ctx.createGain(),skidTone=ctx.createBiquadFilter()
 skidGain.gain.value=0;skidTone.type='lowpass';skidTone.frequency.value=9000;skidTone.Q.value=.4
 skidTone.connect(skidGain).connect(fxBus)
 let skidSrc=null,skidPending=false
 shots.skid=decode('sfx/skid.wav').catch(()=>null)
 function skid(spin,beta,speed,wet){
  const now=ctx.currentTime
  const angle=Math.min(1,Math.max(0,(Math.abs(beta)*57.3-6)/30))*Math.min(1,speed/3)
  const level=Math.max(.85*spin,angle)
  if(level>.02&&!skidSrc&&!skidPending){
   skidPending=true
   shots.skid.then(buffer=>{
    skidPending=false
    if(!buffer||skidSrc)return
    skidSrc=ctx.createBufferSource();skidSrc.buffer=buffer;skidSrc.loop=true
    skidSrc.connect(skidTone);skidSrc.start(0,Math.random()*buffer.duration)
   })
  }
  skidGain.gain.setTargetAtTime(level*(wet?.4:.8),now,level>skidGain.gain.value?.04:.12)
  skidTone.frequency.setTargetAtTime(wet?2600:9000,now,.1)
  if(skidSrc)skidSrc.playbackRate.setTargetAtTime((.9+.16*angle+.06*Math.min(1,speed/25)-.05*spin*(1-angle))*(wet?.92:1),now,.08)
  if(level<=.02&&skidSrc&&skidGain.gain.value<.01){skidSrc.stop();skidSrc.disconnect();skidSrc=null}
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
   play('nitro',.4)
   shots.hiss.then(buffer=>{
    if(!buffer||hissSrc)return
    hiss=ctx.createGain();hiss.gain.value=0;hiss.connect(fxBus)
    hissSrc=ctx.createBufferSource();hissSrc.buffer=buffer;hissSrc.loop=true;hissSrc.connect(hiss);hissSrc.start()
   })
  }
  boosting=on
  if(hiss)hiss.gain.setTargetAtTime(on?.14:0,ctx.currentTime,on?.05:.2)
 }
 // Nearby rivals: each of the two nearest cars plays its own recorded engine,
 // pitched by its speed, faded by distance and panned by bearing.
 const slots=[0,1].map(()=>{const g=ctx.createGain(),p=ctx.createStereoPanner?ctx.createStereoPanner():null;g.gain.value=0;if(p)g.connect(p).connect(limit);else g.connect(limit);return {g,p,src:null,key:null,loop:null}})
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
   if(!r){slot.g.gain.setTargetAtTime(0,now,.15);return}
   if(slot.key!==r.id){
    slot.key=r.id
    rivalLoop(r.id).then(loop=>{
     if(slot.key!==r.id)return
     if(slot.src){slot.src.stop();slot.src.disconnect()}
     slot.src=ctx.createBufferSource();slot.src.buffer=loop.buffer;slot.src.loop=true;slot.src.connect(slot.g)
     slot.src.start(0,Math.random()*loop.buffer.duration);slot.loop=loop
    })
   }
   if(!slot.src||!slot.loop)return
   const v=slot.loop.voice,rpm=v.idle+(v.redline-v.idle)*transmission(r.kmh).rev
   slot.src.playbackRate.setTargetAtTime(Math.max(.5,Math.min(2,rpm*v.order/slot.loop.rpm)),now,.08)
   const near=Math.max(0,1-r.dist/90)
   slot.g.gain.setTargetAtTime(.55*near*near*slot.loop.gain*v.gain,now,.1)
   if(slot.p)slot.p.pan.setTargetAtTime(Math.max(-1,Math.min(1,r.pan)),now,.1)
  })
 }
 run.rivals=rivals
 run.setCar=setCar
 run.tyres=tyres
 run.skid=skid
 run.play=play
 const rainBus=ctx.createGain()
 rainBus.gain.value=0;rainBus.connect(fxBus)
 let rainLoop,thunder,rainBuffer,stormSample
 run.weather=(on,driver)=>{
  const amount=on?forecast.rain:0
  if(amount&&!rainBuffer)rainBuffer=decode('sfx/rain.mp3').then(buffer=>{
   rainBuffer=buffer
  }).catch(()=>{rainBuffer='unavailable'})
  if(amount&&rainBuffer?.duration&&!rainLoop){
   rainLoop=ctx.createBufferSource();rainLoop.buffer=rainBuffer;rainLoop.loop=true
   rainLoop.connect(rainBus);rainLoop.start()
  }
  if(amount&&forecast.lightning&&!stormSample)stormSample=decode('sfx/thunder.ogg').then(buffer=>{
   stormSample=buffer
  }).catch(()=>{stormSample='unavailable'})
  if(!amount){
   if(thunder){thunder.stop();thunder=null}
   if(rainLoop){rainLoop.stop(ctx.currentTime+.18);rainLoop=null}
  }
  if(amount&&forecast.lightning&&driver?.thunder&&stormSample?.duration){
   driver.thunder=false
   thunder=ctx.createBufferSource();thunder.buffer=stormSample
   thunder.connect(rainBus);thunder.start()
  }
  rainBus.gain.setTargetAtTime(amount*.65,ctx.currentTime,amount?.32:.04)
 }
 run.volume=value=>output.gain.setTargetAtTime(value,ctx.currentTime,.05)
 run.stop=stop
 // Reuse the recorded hiss with independent pitch, filtering and stereo position.
 const winds=[0,1].map(i=>{
  const gain=ctx.createGain(),filter=ctx.createBiquadFilter()
  const pan=ctx.createStereoPanner?.()
  gain.gain.value=0
  filter.connect(gain)
  if(pan)gain.connect(pan).connect(fxBus)
  else gain.connect(fxBus)
  let source,buffer
  shots.hiss.then(b=>buffer=b)
  return (level,split)=>{
   if(!source){
    if(!buffer||!level)return
    source=ctx.createBufferSource()
    source.buffer=buffer;source.loop=true;source.connect(filter);source.start()
   }
   const now=ctx.currentTime
   if(pan)pan.pan.setTargetAtTime(split?(i?.7:-.7):0,now,.04)
   filter.frequency.setTargetAtTime(700+4300*level,now,.07)
   source.playbackRate.setTargetAtTime(.55+.65*level,now,.07)
   gain.gain.setTargetAtTime(.32*level,now,.06)
  }
 })
 run.wind=(left=0,right)=>{winds[0](left,right!=null);winds[1](right??0,true)}
 run.finish=()=>{
  run.weather(false)
  run.wind(0,0)
  if(!live)return
  live=false
  tyres(0,0);skid(0,0,0,false);limiter(0);nitrous(false)
  // Schedule on the audio clock so a slow replay frame cannot stall the fade.
  const now=ctx.currentTime,seconds=1.65,gain=bus.gain.value
  bus.gain.cancelScheduledValues(now)
  bus.gain.setValueAtTime(gain,now)
  bus.gain.linearRampToValueAtTime(gain*.52,now+.35)
  bus.gain.linearRampToValueAtTime(gain*.13,now+1.05)
  bus.gain.linearRampToValueAtTime(0,now+seconds)
  for(let i=0;i<=32;i++){
   const t=i/32
   blend(voice.idle+(lastRPM-voice.idle)*(1-t)**1.8,false,now+t*seconds)
  }
  for(const s of bank)if(s.src)s.src.stop(now+seconds)
 }
 return run
}
