export const profiles = [
 {label:'Performance', scale:.80, pixels:960000, reflection:0, shadows:0, trails:34},
 {label:'Balanced', scale:1.10, pixels:1500000, reflection:448, shadows:1024, trails:54},
 {label:'High', scale:1.55, pixels:2400000, reflection:768, shadows:2048, trails:76},
 // Ultra: full-quality original car models, sharper reflections and shadows. Never chosen by Auto.
 {label:'Ultra', scale:2, pixels:4200000, reflection:1024, shadows:4096, trails:96, cars:'hq'}
]
// sharp: what Auto leaves of the tier's own sharpness, 1 or a little less.
export function resolution(width,height,dpr,profile,gpu,sharp=1){
 const budget=profile.pixels*(gpu?1:.62)
 const scale=Math.min(dpr,profile.scale,Math.sqrt(budget/(width*height)))*sharp
 return [Math.max(1,Math.round(width*scale)),Math.max(1,Math.round(height*scale))]
}
// Auto: once a second it looks at how the race ran. A little too slow: up to three steps of 5% less sharpness, which nobody sees.
// Still too slow, or far too slow: the next tier down, at its full sharpness. The lowest tier keeps its sharpness. Steady 30 counts against 30 instead of 60.
const STEPS=3,STEP=.05
export function adaptiveQuality(start){
 let level=start, window=0, frames=0, slow=0, good=0, soft=0
 return {
  reset(){window=frames=slow=good=0},
  sample(dt,steady=false){
   if(dt<=0||dt>.18)return level
   window+=dt;frames++;if(dt>(steady?.045:.025))slow++
   if(window<1)return level
   const fps=frames/window*(steady?2:1)
   if(fps<47||slow/frames>.24){
    if(soft<STEPS&&level>0&&fps>=40)soft++
    else if(level>0){level--;soft=0}
    good=0
   }else if(fps>=57&&slow/frames<.04){
    // Recover once the device sustains a smooth pace. Never exceed its starting tier.
    if(++good>=12&&(soft||level<start)){if(soft)soft--;else level++;good=0}
   }else good=0
   window=frames=slow=0
   return level
  },
  get level(){return level},
  get sharp(){return 1-soft*STEP}
 }
}

import {mobileWeather} from './weather.js'
const distances=['Short','Normal','Far','Max']
let index=1
try{
 const saved=distances.indexOf(localStorage.rushDistance)
 if(saved>=0)index=Math.min(saved,mobileWeather?2:3)
}catch{}
export function distanceScale(){return [.7,1,1.4,2][index]}
// Phones stop at Far.
export const distanceOptions=distances.slice(0,mobileWeather?3:4)
export const renderDistance=()=>distances[index]
export function setRenderDistance(name){
 index=Math.max(0,distances.indexOf(name))
 try{localStorage.rushDistance=distances[index]}catch{}
}
