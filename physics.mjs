import {grid,simulate,length,collide,buildings} from './dist/circuit.js'
import assert from 'node:assert/strict'
console.log(length,buildings.length)
for(let a of [0,1.57,.6]){
 let [x,y]=grid(0);Object.assign(x,{x:0,z:0,a:0,vz:-30});Object.assign(y,{x:.3,z:-3.12,a,vz:28})
 assert(collide(x,y));assert(x.vz>-30);assert(Math.abs(x.vz+y.vz+2)<.001)
}
for(let k of [0,14,6]){
 let a=grid(k)
 for(let i=1;i<120*260;i++){
 simulate(a,{turn:0},1/120,i/120)
 if(a.slice(1).every(b=>b.time))break
 }
 console.log(k,a.map(b=>[b.id,Math.round(b.s),b.time.toFixed(2),b.gate]))
}
import {recover,at} from './dist/circuit.js'
let b=grid(0)[0];Object.assign(b,at(120,-21));simulate([b],{turn:0},1/120,1)
assert(b.off&&b.miss&&b.gate===1)
recover(b,[b]);assert(!b.miss&&b.s===0)
const wall={x:2.1,z:0,w:1,h:4,a:0,inv:0}
Object.assign(b,{x:.2,z:0,a:0,vx:70,vz:0})
assert(collide(b,wall)&&b.vx<0&&wall.x===2.1)
console.log('Checkpoint and wall tests passed')
import {nitrous,bottles,guard,wallContact,nearest,barriers} from './dist/circuit.js'
let car=grid(2)[0]
for(let i=0;i<600;i++)nitrous(car,true,1/120)
assert(car.charge===0&&car.locked)
for(let i=0;i<800;i++)nitrous(car,false,1/120)
assert(car.charge>.23&&car.charge<.29)
Object.assign(car,bottles[0]);nitrous(car,false,1/120)
assert(car.charge===1&&car.flash>0)
for(let d of [0,22,500,1490,length-55]){
 if(!guard(d))continue
 for(let side of [1,-1]){
  Object.assign(car,at(d,side*11.94),{vx:side*28,vz:0})
  wallContact(car,nearest(car.x,car.z));assert(nearest(car.x,car.z).dist<11.6)
 }
}
console.log('Nitro and guard tests passed',barriers.filter(Boolean).length)
