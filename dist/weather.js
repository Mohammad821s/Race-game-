// Per-race settings shared by both views. Never mutate the time-of-day presets.
export const skies={
 clear:{file:'kloofendal_43d_clear',cloud:0,rain:0,gain:1,fog:0},
 overcast:{file:'overcast_soil',cloud:.63,rain:0,gain:.46,fog:.001},
 rain:{file:'quarry_cloudy',cloud:.82,rain:.58,gain:.34,fog:.0025},
 storm:{file:'castel_st_angelo_roof',cloud:1,rain:1,gain:.19,fog:.004}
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
 const edge=.58-.38*forecast.rain
 const t=Math.max(0,Math.min(1,(basin-edge)/(.94-edge)))
 return forecast.rain*t*t*(3-2*t)
}
