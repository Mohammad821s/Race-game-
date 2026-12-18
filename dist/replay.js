import {length,laps,clamp,wrap} from './circuit.js'
const poses=[]
export function resetFilm(){poses.length=0}
export function record(all,t){
 if(all[0].s<length*laps-165)return
 if(poses.length&&t-poses.at(-1).t<.015&&!all[0].time)return
 poses.push({t,cars:all.map(({x,z,a,vx,vz,time,steer,boost,brake,v})=>({x,z,a,vx,vz,time,steer,boost,brake,v}))})
 if(poses.length>105)poses.shift()
}
export const duration=5.4
export function replay(all,elapsed){
 const p=all[0],shot=Math.min(2,Math.floor(elapsed/1.8)),u=elapsed/1.8-shot
 const speed=Math.max(12,Math.hypot(p.vx,p.vz))
 const t=p.time+([-24,-9,-3][shot]+[27,17,24][shot]*u)/speed
 let i=poses.findIndex(f=>f.t>=t)
 if(i<0)i=poses.length-1
 const b=poses[i],a=poses[Math.max(0,i-1)],w=clamp((t-a.t)/(b.t-a.t||1),0,1)
 const cars=all.map((car,j)=>{
  const r=a.cars[j],s=b.cars[j],extra=clamp(t-(s.time||b.t),0,.8)
  // sm:false: the slide model's tyre state is live, not recorded, so replays use the plain effects.
  return {...car,...s,sm:false,x:r.x+w*(s.x-r.x)+extra*s.vx,z:r.z+w*(s.z-r.z)+extra*s.vz,a:r.a+w*wrap(s.a-r.a),time:j&&s.time&&t-s.time>.75?s.time:0}
 })
 const side=p.x>0?-1:1
 return {cars,shot,u,side,rate:[27,17,24][shot]/(speed*1.8)}
}
