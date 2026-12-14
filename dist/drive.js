export function velocity(v,gas,brake,nitro,dt){
 if(brake)return Math.max(0,v-36*dt)
 if(nitro)return Math.min(87,v+31*dt)
 if(!gas)return Math.max(0,v-4*dt)
 return v>61?Math.max(61,v-8*dt):Math.min(61,v+14*dt)
}
const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)}
export function layout(){
 let waves=[]
 for(let pos=115;pos<3290;){
  const nextGate=[510,1190,1910,2580,3210].find(x=>x>=pos)
  if(nextGate===undefined)break
  if(nextGate-pos<228){
   let side=Math.random()<.5?-1:1
   waves.push({at:nextGate,lanes:[side,0,-side],side,start:null})
   pos=nextGate+156
  }else{
   let l=Math.floor(Math.random()*3)-1
   waves.push({at:pos,lanes:Math.random()<.45?[l,l===1?-1:l+1]:[l]})
   pos+=110+Math.random()*32
  }
 }
 return waves
}
export function moveWave(w,progress,t){
 const gap=w.at-progress
 if(w.side&&gap<=133&&w.start===null)w.start=t
 const age=w.start===null?0:t-w.start
 const slide=smooth((age-3.05)/.83)
 const lead=12*smooth((age-1.65)/1.36)
 return {gap,age,slide,lead,open:slide>.55,remaining:Math.max(0,3.5-age)}
}
