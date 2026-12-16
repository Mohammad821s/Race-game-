// Per-race settings shared by both views. Never mutate the time-of-day presets.
export const skies={
 clear:{file:'kloofendal_43d_clear',cloud:0,rain:0,gain:1,fog:0},
 overcast:{file:'overcast_soil',cloud:.63,rain:0,gain:.46,fog:.001},
 rain:{file:'quarry_cloudy',cloud:.82,rain:.58,gain:.34,fog:.0025},
 storm:{file:'castel_st_angelo_roof',cloud:1,rain:1,gain:.19,fog:.004}
}
export const mobileWeather=typeof matchMedia==='function'&&
 (matchMedia('(pointer: coarse)').matches||/Android|iPhone|iPad/i.test(navigator.userAgent))

export function randomWeather(){
 const names=Object.keys(skies)
 setWeather(names[Math.floor(Math.random()*names.length)])
}

export let forecast=skies.clear
export function setWeather(name){forecast=skies[name]??skies.clear}

export function weatherLook(base){
 const {cloud,gain,fog}=forecast
 const sky=base.sky,light=(1-cloud)**2
 return {...base,cloud,sunPower:base.sunPower*(1-.77*cloud),
  hemi:base.hemi*(1+.12*cloud),env:base.env*(1-.22*cloud),
  fogDensity:base.fogDensity+fog,lens:base.lens*light,
  sky:{...sky,gain:sky.gain*gain,glow:sky.glow.clone().multiplyScalar(light),
   discGain:sky.discGain*light,clampTop:cloud?2:sky.clampTop}}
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

// One simulation clock per field, including when the first split driver finishes.
export function stormClock(b,time){
 if(forecast.rain!==1)return
 b.nextBolt??=7+Math.random()*8
 if(time>=b.nextBolt){
  b.bolt=time
  b.thunderAt=time+.9+Math.random()*2
  b.nextBolt=time+12+Math.random()*19
 }
 b.lightning=b.bolt==null?0:Math.exp(-7*(time-b.bolt))
 if(time>=b.thunderAt){b.thunder=true;b.thunderAt=Infinity}
}
