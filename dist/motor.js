export function transmission(speed){
 const limits=[0,68,113,163,209,264,320]
 let gear=1
 while(gear<6&&speed>=limits[gear])gear++
 return {gear,rev:gear===1?speed/68: .57+.43*(speed-limits[gear-1])/(limits[gear]-limits[gear-1])}
}
const recordings=fetch('./audio/manifest.json').then(r=>r.json()).then(({loops})=>Promise.all(loops.map(async l=>({...l,bytes:await (await fetch('./audio/'+l.file)).arrayBuffer()}))))
export function createMotor(ctx){
 const output=ctx.createGain(),bus=ctx.createGain(),banks={on:[],off:[]},limit=ctx.createDynamicsCompressor()
 bus.gain.value=0
 limit.threshold.value=-9;limit.ratio.value=5
 limit.connect(bus).connect(output).connect(ctx.destination)
 // Decoding is independent of race state. Loading a clip never starts it.
 recordings.then(loops=>Promise.all(loops.map(async l=>{
   const buffer=await ctx.decodeAudioData(l.bytes)
   const bank=banks[l.layer]
   bank.push({buffer,rpm:l.rpm})
   bank.sort((a,b)=>a.rpm-b.rpm)
 }))).catch(console.warn)
 function start(s){
  const src=ctx.createBufferSource(),mix=ctx.createGain()
  src.buffer=s.buffer;src.loop=true;mix.gain.value=0
  src.connect(mix).connect(limit)
  src.onended=()=>{src.disconnect();mix.disconnect();if(s.src===src)s.src=null}
  src.start();s.src=src;s.mix=mix
 }
 function blend(rpm,power,now){
  const load=power?1:Math.min(1,Math.max(0,(2000-rpm)/1050))
  for(const [bank,weight] of [[banks.on,load],[banks.off,1-load]]){
   for(let i=0;i<bank.length;i++){
    const s=bank[i],next=bank[rpm>s.rpm?i+1:i-1]
    if(!s.src)start(s)
    const distance=next?Math.min(1,Math.abs((rpm-s.rpm)/(next.rpm-s.rpm))):0
    s.mix.gain.setTargetAtTime(weight*Math.cos(distance*Math.PI/2),now,.055)
    s.src.playbackRate.setTargetAtTime(Math.max(.5,Math.min(2,rpm/s.rpm)),now,.043)
   }
  }
 }
 let live=false,lastRPM=950
 function stop(){
  live=false
  const now=ctx.currentTime
  bus.gain.cancelScheduledValues(now)
  bus.gain.setValueAtTime(0,now)
  for(const bank of Object.values(banks))for(const s of bank)if(s.src){
   s.src.stop(now);s.src.disconnect();s.src=null
  }
 }
 function run(audible,speed,power,boost){
  if(!audible){if(live)stop();return}
  const now=ctx.currentTime
  live=true;lastRPM=950+7050*transmission(speed).rev
  bus.gain.setTargetAtTime(boost?.95:power?.77:.48,now,.035)
  blend(lastRPM,power,now)
 }
 run.volume=value=>output.gain.setTargetAtTime(value,ctx.currentTime,.05)
 run.stop=stop
 run.finish=()=>{
  if(!live)return
  live=false
  // Schedule on the audio clock so a slow replay frame cannot stall the fade.
  const now=ctx.currentTime,seconds=1.65,gain=bus.gain.value
  bus.gain.cancelScheduledValues(now)
  bus.gain.setValueAtTime(gain,now)
  bus.gain.linearRampToValueAtTime(gain*.52,now+.35)
  bus.gain.linearRampToValueAtTime(gain*.13,now+1.05)
  bus.gain.linearRampToValueAtTime(0,now+seconds)
  for(let i=0;i<=32;i++){
   const t=i/32
   blend(950+(lastRPM-950)*(1-t)**1.8,false,now+t*seconds)
  }
  for(const bank of Object.values(banks))for(const s of bank)if(s.src)s.src.stop(now+seconds)
 }
 return run
}
