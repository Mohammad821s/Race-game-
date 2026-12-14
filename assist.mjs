import {grid,simulate} from './dist/circuit.js'
import assert from 'node:assert/strict'
import {record,replay,resetFilm,duration} from './dist/replay.js'
import {at,length,order} from './dist/circuit.js'
for(const place of [1,3,6]){
 const a=grid(3)
 for(let i=1;i<place;i++)a[i].time=92+i
 const p=a[0]
 Object.assign(p,at(2*length-32),{s:2*length-32,gate:180,v:60,vz:-60})
 resetFilm()
 for(let j=0;j<240&&!p.time;j++){
  simulate(a,{turn:0,gas:true},1/120,100+j/120)
  record(a,100+j/120)
 }
 assert(p.time&&order(a).indexOf(p)+1===place)
 const saved=JSON.stringify(a)
 for(let j=0;j<3;j++){
  let start=replay(a,j*1.8),end=replay(a,(j+1)*1.8-.01)
  assert(start.shot===j&&start.cars[0].z>0&&end.cars[0].z<0)
 }
 assert(saved===JSON.stringify(a))
 console.log('Replay passed',place,duration)
}
import {wheelInput,wrap} from './dist/circuit.js'
import {cars} from './dist/cars.js'
import {chase} from './dist/chase.js'
for(const [i,car] of cars.entries()){
 const top=car[3]/3.6
 for(const nitro of [false,true]){
  const p=grid(i)[0]
  // Start near a bend, as the old limiter intervened well before the apex.
  const start=at(380)
  Object.assign(p,start,{lane:0,s:380,gate:11,v:top-.5,vx:(top-.5)*Math.sin(start.a),vz:-(top-.5)*Math.cos(start.a)})
  for(let f=0;f<20;f++){
   simulate([p],{gas:true,turn:0,nitro},1/120,f/120)
   assert(!p.brake&&!!p.boost===nitro)
  }
  assert(nitro?p.v>top:p.v===top)
  assert.equal(p.steer,0)
  Object.assign(p,at(10),{s:10,gate:1,v:top,vx:0,vz:-top,lane:0})
  for(let f=0;f<180;f++){
   simulate([p],{gas:true,turn:0,nitro},1/120,f/120)
   assert(!p.brake&&!!p.boost===nitro)
  }
  assert.equal(p.v,top*(nitro?1.19:1))
  simulate([p],{turn:0,brake:true,nitro:true},1/120,2)
  assert(p.brake&&!p.boost)
 }
}
console.log(cars.length,'cars reach normal and nitro top speeds, no automatic braking or nitro interruption')
for(const fps of [30,60,90,120]){
 const p={v:106,boost:true}
 for(let i=0;i<fps;i++){
  const prev=p.zoom||0;chase(p,1/fps);assert(p.zoom>=prev&&p.zoom-prev<.2)
 }
 assert(p.zoom>.999);p.boost=false
 for(let i=0;i<fps;i++){
  const prev=p.zoom;chase(p,1/fps);assert(p.zoom<=prev&&prev-p.zoom<.14)
 }
 assert(p.zoom<.005)
}
console.log('Chase zoom passed at 30, 60, 90, 120 fps')
