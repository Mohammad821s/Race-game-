export const profiles = [
 {label:'Performance', scale:.80, pixels:960000, reflection:0, shadows:0, range:280, trails:34},
 {label:'Balanced', scale:1.10, pixels:1500000, reflection:448, shadows:1024, range:350, trails:54},
 {label:'High', scale:1.55, pixels:2400000, reflection:768, shadows:2048, range:405, trails:76},
 // Ultra: full-quality original car models, sharper reflections and shadows. Never chosen by Auto.
 {label:'Ultra', scale:2, pixels:4200000, reflection:1024, shadows:4096, range:520, trails:96, cars:'hq'}
]
export function resolution(width,height,dpr,profile,gpu){
 const budget=profile.pixels*(gpu?1:.62)
 const scale=Math.min(dpr,profile.scale,Math.sqrt(budget/(width*height)))
 return [Math.max(1,Math.round(width*scale)),Math.max(1,Math.round(height*scale))]
}
export function adaptiveQuality(start){
 let level=start, window=0, frames=0, slow=0, good=0
 return {
  reset(){window=frames=slow=good=0},
  sample(dt){
   if(dt<=0||dt>.18)return level
   window+=dt;frames++;if(dt>.025)slow++
   if(window<1)return level
   const fps=frames/window
   if(fps<47||slow/frames>.24){
    if(level>0)level--
    good=0
   }else if(fps>=57&&slow/frames<.04){
    // Recover once the device sustains a smooth pace. Never exceed its starting tier.
    if(++good>=12&&level<start){level++;good=0}
   }else good=0
   window=frames=slow=0
   return level
  },
  get level(){return level}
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
export function distanceControl(target){
 const button=document.createElement('button')
 function sync(){
  button.innerHTML='Render distance <span>'+distances[index]+'</span>'
 }
 button.onclick=()=>{
  index=(index+1)%(mobileWeather?3:4)
  try{localStorage.rushDistance=distances[index]}catch{}
  sync()
 }
 sync()
 const hint=document.createElement('small')
 hint.textContent=mobileWeather?'Far costs FPS. Mobile limit: Far':'Far and Max cost FPS'
 target.append(button,hint)
}
