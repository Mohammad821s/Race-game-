// Per-race settings. Never mutate the time-of-day presets.
export const skies={
 clear:{file:'kloofendal_43d_clear',cloud:0,rain:0,gain:1,fog:0},
 overcast:{file:'overcast_soil',cloud:.63,rain:0,gain:.46,fog:.001},
 rain:{file:'quarry_cloudy',cloud:.82,rain:.58,gain:.34,fog:.0025},
 storm:{file:'castel_st_angelo_roof',cloud:1,rain:1,gain:.19,fog:.004}
}
export const mobileWeather=typeof matchMedia==='function'&&
 (matchMedia('(pointer: coarse)').matches||/Android|iPhone|iPad/i.test(navigator.userAgent))

const clamp=x=>Math.max(0,Math.min(1,x))
function generate(cloud,rain,wind,direction,fog,lightning){
 cloud=clamp(cloud)
 rain=cloud<.55?0:Math.min(clamp(rain),clamp((cloud-.55)/.4))
 const rate=rain<.72?0:clamp(lightning)*(rain-.72)/.28
 const name=rain>=.85?'Storm':rain>=.6?'Heavy rain':rain>=.25?'Rain':rain>0?'Light rain':
  cloud>=.55?'Overcast':cloud>=.2?'Partly cloudy':'Clear'
 const phase=rain?1+Math.min(2,rain*2):Math.min(1,cloud/.55)
 const lower=Math.min(2,Math.floor(phase)),mix=phase-lower
 const list=Object.values(skies),a=list[lower],b=list[lower+1]
 return {name,cloud,rain,wind:clamp(wind),direction,lightning:rate,
  file:a.file,second:b.file,mix,gain:a.gain*(1-mix)+b.gain*mix,
  fog:Math.min(.006,Math.max(0,fog))}
}
// The weather of the next race can be known before it starts, so that its sky is there in time (ahead.js).
let next=null
export const nextWeather=()=>next??=roll()
export function randomWeather(){forecast=next??roll();next=null}
function roll(){
 const query=new URLSearchParams(globalThis.location?.search)
 const value=(key,fallback)=>query.has(key)&&Number.isFinite(+query.get(key))?+query.get(key):fallback
 const cloud=clamp(value('cloud',Math.random()**.7))
 const rain=cloud<.55?0:clamp(value('rain',Math.random()<.18?0:Math.sqrt(Math.random())*clamp((cloud-.55)/.4)))
 return generate(cloud,rain,value('wind',.04+.27*Math.random()+.64*rain),
  value('direction',Math.random()*Math.PI*2),value('fog',cloud*.0013+rain*.0027+Math.random()*.0004*cloud),
  value('lightning',.5+Math.random()*.5))
}
export let forecast
export function setWeather(name){
 const preset=skies[name]??skies.clear
 forecast=generate(preset.cloud,preset.rain,preset.rain,0,preset.fog,1)
}
setWeather('clear')
// The weather a player picks in the city: always that kind, wind and thunder a little different every time.
export function pickWeather(kind){
 const [cloud,rain]={clear:[0,0],cloudy:[.68,0],rain:[.84,.6],storm:[1,1]}[kind]??[0,0]
 forecast=generate(cloud,rain,.05+.22*Math.random()+.6*rain,Math.random()*Math.PI*2,cloud*.0013+rain*.0027,kind==='storm'?1:0)
}
export const weatherKind=()=>forecast.rain>.8?'storm':forecast.rain?'rain':forecast.cloud>=.4?'cloudy':'clear'

export function weatherLook(base){
 const {cloud,gain,fog}=forecast
 const sky=base.sky,light=(1-cloud)**2
 return {...base,cloud,elevation:sky.photoSun?43.24:base.elevation,sunPower:base.sunPower*(1-.77*cloud),
  hemi:base.hemi*(1+.12*cloud),env:base.env*(1-.22*cloud),
  fogDensity:base.fogDensity+fog,lens:base.lens*light,
  sky:{...sky,gain:sky.gain*gain,glow:sky.glow.clone().multiplyScalar(light),
   discGain:sky.discGain*light,clampTop:2+(sky.clampTop-2)*Math.max(0,1-cloud*2)}}
}

export function puddleDepth(x,z){
 if(!forecast.rain)return 0
 const basin=.45*Math.sin(.51*x+.13*z)+.35*Math.cos(.41*z-.17*x)+.2*Math.sin(.93*x+.66*z)
 const edge=.58-.38*forecast.rain+(mobileWeather?.16:0)
 const t=Math.max(0,Math.min(1,(basin-edge)/(.94-edge)))
 return forecast.rain*t*t*(3-2*t)
}

// A tuning curve for the game, not an estimate of a tyre's critical speed.
export function wetGrip(speed,depth,lane){
 const fast=Math.min(1,speed/64)
 const rubber=Math.max(0,1-Math.abs(lane)/2.8)
 return 1-forecast.rain*(.055+.04*rubber)-depth*(.055+.48*fast*fast)
}

// One simulation clock per field.
export function stormClock(b,time){
 if(!forecast.lightning)return
 b.nextBolt??=(7+Math.random()*8)/Math.sqrt(forecast.lightning)
 if(time>=b.nextBolt){
  b.bolt=time
  b.thunderAt=time+.9+Math.random()*2
  b.nextBolt=time+(12+Math.random()*19)/Math.sqrt(forecast.lightning)
 }
 b.lightning=b.bolt==null?0:Math.exp(-7*(time-b.bolt))
 if(time>=b.thunderAt){b.thunder=true;b.thunderAt=Infinity}
}
