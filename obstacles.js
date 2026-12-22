// What the Photo Mode drone may not fly through: everything in solid.js, the ground, the sea and the cars that stand around it.
import {buildings} from './circuit.js'
import {course} from './tour.js'
import {isCoastal} from './seasons.js'
import {height,ground} from './zone/collide.js'
export function obstacles(S,cars){
 const coast=isCoastal(course.theme),free=course.free,space=S.userData.space,towers=free?[]:buildings,over=free?(x,z)=>height(x,z)+(ground(x,z)?.16:0):()=>0
 // The race fills the index in small steps. The drone does not wait for the rest.
 space.read(S,towers,0,true);space.read(S,towers,0,true)
 const bodies=cars.map(b=>({x:b.x,z:b.z,s:Math.sin(b.a),c:Math.cos(b.a),w:b.w,h:b.h,top:(b.high||1.3)+(b.base??over(b.x,b.z)),low:b.base===undefined?-1e9:b.base-.3}))      // a train stands on its line (base): there is room under it
 // The lowest the drone may go over bare ground and over water. The swell grows away from the shore.
 const floor=(x,z)=>free?over(x,z)+.25:!coast||x>-24?.3:.75+1.5*Math.min(1,Math.max(0,(-60-x)/80))
 return {
  floor,over,
  blocked(x,y,z){
   if(y<floor(x,z)||space.hit(x,y,z,.34))return true
   for(const b of bodies){const dx=x-b.x,dz=z-b.z;if(y<b.top+.14&&y>b.low&&Math.abs(dx*b.c+dz*b.s)<b.w+.14&&Math.abs(dz*b.c-dx*b.s)<b.h+.14)return true}
   return false
  }
 }
}
