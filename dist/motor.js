export function transmission(speed){
 const limits=[0,68,113,163,209,264,320]
 let gear=1
 while(gear<6&&speed>=limits[gear])gear++
 const rev=gear===1?speed/68:.57+.43*(speed-limits[gear-1])/(limits[gear]-limits[gear-1])
 return {gear,rev:Math.min(1.04,rev)}
}

// Each car has its own voice. Ten cars use real recordings of the same or a sibling engine
// (rec-*: Wikimedia Commons, CC BY 3.0, packs from supercar-engine-sound); the rest use
// steady-rpm engine-sim banks from Stunt Rally 3 (CC BY 4.0), matched by cylinder layout: its firing order relative to that
// family (a V10 fires 10/12 as often as a V12, a W16 16/12), its rev range and its
// exhaust tone. order scales the pitch; tone is the low-pass corner on full throttle.
const voices={
 'mclaren-p1':{family:'rec-765lt',order:.97,tone:6400,idle:900,redline:8500,gain:1,hybrid:.3},
 'ferrari-laferrari':{family:'rec-svj',order:1.03,tone:8200,idle:1000,redline:9250,gain:1,hybrid:.25},
 'koenigsegg-jesko':{family:'exh',order:1.04,tone:6800,idle:950,redline:8500,gain:1,turbo:.5},
 'porsche-gt3-rs':{family:'rec-gt3rs',order:1,tone:9000,idle:900,redline:9000,gain:1},
 'bmw-m4-csl':{family:'b-i6r',order:1,tone:4800,idle:800,redline:7200,gain:1,turbo:.35},
 'audi-r8':{family:'rec-sto',order:1,tone:7600,idle:1000,redline:8700,gain:1},
 'aston-martin-vantage':{family:'ct-v8',order:1,tone:3900,idle:750,redline:7000,gain:1,turbo:.25},
 'chevrolet-corvette-c8':{family:'b-v8',order:1,tone:3600,idle:700,redline:6500,gain:1},
 'ferrari-sf90-xx':{family:'rec-temerario',order:1.02,tone:7800,idle:1000,redline:8200,gain:1,hybrid:.35},
 'ford-mustang-shelby':{family:'gv8',order:1,tone:3200,idle:700,redline:6200,gain:1.05,whine:.3},
 'mclaren-570s':{family:'rec-765lt',order:.92,tone:5200,idle:850,redline:8000,gain:.95},
 'mclaren-18-senna':{family:'rec-765lt',order:1.05,tone:9000,idle:950,redline:8250,gain:1.05},
 'bugatti-chiron':{family:'v12d',order:16/12,tone:3000,idle:700,redline:6700,gain:1.05,turbo:.6},
 'bmw-g82-m4':{family:'tsu',order:1,tone:4200,idle:800,redline:7200,gain:1,turbo:.45},
 'aston-martin-db11':{family:'v12d',order:.96,tone:3400,idle:700,redline:7000,gain:.95,turbo:.3},
 'bugatti-bolide':{family:'v12d',order:16/12,tone:5600,idle:900,redline:7100,gain:1.05,turbo:.65},
 'bugatti-tourbillon':{family:'v12d',order:16/12,tone:4300,idle:800,redline:9000,gain:1,hybrid:.4},
 'koenigsegg-one':{family:'exh',order:.95,tone:5000,idle:900,redline:8250,gain:1,turbo:.55},
 'pagani-utopia':{family:'v12d',order:1,tone:4600,idle:850,redline:6700,gain:1,turbo:.45},
 'lamborghini-v12-vision':{family:'rec-svj',order:1.06,tone:9500,idle:1000,redline:9500,gain:1},
 'ferrari-vision-gt':{family:'tsp',order:1.05,tone:7000,idle:1000,redline:9500,gain:.95,hybrid:.35,turbo:.3},
 'dodge-srt-tomahawk':{family:'tsu',order:1.15,tone:6500,idle:1100,redline:10000,gain:1,turbo:.5},
 'ferrari-499p':{family:'tsp',order:.97,tone:5400,idle:1000,redline:9000,gain:1,hybrid:.3,turbo:.35},
 'lamborghini-centenario-roadster':{family:'rec-svj',order:.98,tone:7000,idle:950,redline:8600,gain:1.05},
 'porsche-mission':{family:'electric',order:1.25,tone:9000,idle:400,redline:9000,gain:1.6},
 'dodge-viper-srt':{family:'rec-sto',order:.86,tone:4200,idle:700,redline:6200,gain:1.1},
 'ferrari-scuderia-f1':{family:'tsp',order:1,tone:7600,idle:4000,redline:12000,gain:.9,turbo:.3},
 'mclaren-mcl60-f1':{family:'tsu',order:1,tone:6600,idle:4000,redline:12000,gain:.9,turbo:.3},
 'aston-martin-f1-amr23':{family:'su-oe',order:1.5,tone:6900,idle:4000,redline:11500,gain:.9,turbo:.3},
 'alpine-a523':{family:'su-mid',order:1.5,tone:6200,idle:4000,redline:11500,gain:.9,turbo:.35},
 'red-bull-rb19':{family:'tsp',order:1.04,tone:8400,idle:4000,redline:12000,gain:.9,turbo:.25},
 'alphatauri-at04':{family:'su-low',order:1.5,tone:5800,idle:4000,redline:11500,gain:.9,turbo:.3},
 'mercedes-w14':{family:'su-sz',order:1.5,tone:6400,idle:4000,redline:12000,gain:.95,turbo:.3}
}
const fallback={family:'v8f',order:1,tone:5000,idle:900,redline:8000,gain:1}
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
 // Layers for forced induction whine and hybrid motor hum, built from the same loops.
 const whine=ctx.createGain();whine.gain.value=0;whine.connect(limit)
 const whineFilter=ctx.createBiquadFilter();whineFilter.type='bandpass';whineFilter.Q.value=6;whineFilter.connect(whine)
 let whineSrc=null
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
 function start(s){
  const src=ctx.createBufferSource(),mix=ctx.createGain()
  src.buffer=s.buffer;src.loop=true;mix.gain.value=0
  // Start each loop at a random point so layers never phase together.
  src.connect(mix).connect(tone)
  src.onended=()=>{src.disconnect();mix.disconnect();if(s.src===src)s.src=null}
  src.start(0,Math.random()*s.buffer.duration);s.src=src;s.mix=mix
 }
 function blend(rpm,power,now){
  const eff=rpm*voice.order
  // Recorded packs have separate on- and off-throttle loops; simulated banks have one layer.
  const load=power?1:Math.min(1,Math.max(0,(2000-eff)/1050))
  const sets=layers.off.length?[[layers.on,load],[layers.off,1-load]]:[[layers.on,1]]
  for(const [list,weight] of sets)for(let i=0;i<list.length;i++){
   const s=list[i],next=list[eff>s.rpm?i+1:i-1]
   const distance=next?Math.min(1,Math.abs((eff-s.rpm)/(next.rpm-s.rpm))):Math.min(1,Math.abs(eff-s.rpm)/1000)
   const w=weight*Math.cos(distance*Math.PI/2)*s.gain*voice.gain
   if(w<.01&&!s.src)continue
   if(!s.src)start(s)
   s.mix.gain.setTargetAtTime(w,now,.05)
   s.src.playbackRate.setTargetAtTime(Math.max(.5,Math.min(2,eff/s.rpm)),now,.04)
  }
  // Load: an open throttle is bright and loud, a closed one muffled.
  tone.frequency.setTargetAtTime(power||layers.off.length?voice.tone:voice.tone*.42,now,.06)
  const extra=(voice.turbo||0)*(power?1:.15)+(voice.hybrid||0)+(voice.whine||0)*(power?1:.3)
  if(extra>0&&bank.length){
   if(!whineSrc){
    whineSrc=ctx.createBufferSource();whineSrc.buffer=bank[bank.length-1].buffer;whineSrc.loop=true
    whineSrc.connect(whineFilter);whineSrc.start()
   }
   const f=Math.min(9000,(voice.hybrid?1400:2200)+rpm*(voice.hybrid?.35:.55))
   whineFilter.frequency.setTargetAtTime(f,now,.08)
   whine.gain.setTargetAtTime(.18*extra*Math.min(1,rpm/voice.redline+.2),now,.1)
  }
 }
 function stop(){
  live=false
  const now=ctx.currentTime
  bus.gain.cancelScheduledValues(now)
  bus.gain.setValueAtTime(0,now)
  whine.gain.cancelScheduledValues(now);whine.gain.setValueAtTime(0,now)
  if(whineSrc){whineSrc.stop();whineSrc.disconnect();whineSrc=null}
  for(const s of bank)if(s.src){s.src.stop(now);s.src.disconnect();s.src=null}
  tyres(0,0)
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
 for(const n of ['impact1','impact2','impact3','impact4','scrape','pop1','pop2','pop3','pop4','nitro','shift','squeal','squeal2','hiss'])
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
  for(let i=0;i<=32;i++){
   const t=i/32
   blend(voice.idle+(lastRPM-voice.idle)*(1-t)**1.8,false,now+t*seconds)
  }
  for(const s of bank)if(s.src)s.src.stop(now+seconds)
  if(whineSrc){whineSrc.stop(now+seconds);whineSrc=null}
 }
 return run
}
