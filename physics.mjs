import {grid,simulate,length,collide,buildings,wrap} from './dist/circuit.js'
import assert from 'node:assert/strict'
console.log(length,buildings.length)
for(let a of [0,1.57,.6]){
 let [x,y]=grid(0);Object.assign(x,{x:0,z:0,a:0,vz:-30,h:2.3});Object.assign(y,{x:.3,z:-3.12,a,vz:28,h:2.3})
 const before=-30/x.inv+28/y.inv
 assert(collide(x,y));assert(x.vz>-30);assert(Math.abs(x.vz/x.inv+y.vz/y.inv-before)<.001)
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

// Drift, burnout, slipstream, impact torque and rival nitro rights.
{
 const [d]=grid(13)
 const st=at(300)
 Object.assign(d,st,{s:300,gate:9,valid:300,v:40,vx:40*Math.sin(st.a),vz:-40*Math.cos(st.a),lane:0})
 for(let i=0;i<120;i++)simulate([d],{gas:true,brake:true,turn:1,assist:true},1/120,5+i/120)
 const slip=Math.abs(d.vx*Math.cos(d.a)+d.vz*Math.sin(d.a))
 assert(d.drift&&d.slip>.3&&slip>2,'handbrake slide holds sideways speed')
 assert(Math.hypot(d.vx,d.vz)>28,'a drift carries its momentum')
 // Burnout (changed 2026-12-18 on the owner's order): the front brake holds the car, the rear wheels
 // spin. It no longer turns on the spot. Turning the wheel starts a donut that circles round a point
 // ahead of the front axle (docs/reference-motion.md).
 // Start 4 m right of the centre line so the 7 m circle to the left stays clear of the wall.
 const [g]=grid(13),g0=at(20);Object.assign(g,g0,{x:g0.x+4*Math.cos(g0.a),z:g0.z+4*Math.sin(g0.a),s:20,gate:1,v:0,vx:0,vz:0})
 const a0=g.a,x0=g.x,z0=g.z
 for(let i=0;i<240;i++)simulate([g],{gas:true,brake:true,turn:0},1/120,5+i/120)
 assert(g.burn>.9&&g.wr>15&&Math.hypot(g.x-x0,g.z-z0)<.3&&Math.abs(wrap(g.a-a0))<.05,'a straight burnout holds the car while the rear wheels spin')
 // The reference donut: slip angle 55 degrees, 3.5 m circle, 1.44 rad/s, pivot 2.8 m ahead of the centre.
 let turned=0,ahead=[],fast=[],rates=[],angles=[],sec=0
 for(let i=0;i<120*9;i++){
  simulate([g],{gas:true,brake:true,turn:-1},1/120,7+i/120)
  if(i<120*5)continue
  const s=Math.sin(g.a),c=Math.cos(g.a),u=g.vx*s-g.vz*c,v=g.vx*c+g.vz*s
  turned+=g.r/120;sec+=1/120;fast.push(Math.hypot(u,v));ahead.push(-v/g.r);rates.push(-g.r);angles.push(Math.atan2(v,u))
 }
 const mean=a=>a.reduce((x,y)=>x+y)/a.length,spread=a=>Math.sqrt(mean(a.map(x=>(x-mean(a))**2)))
 const yawRate=Math.abs(turned/sec),centre=mean(fast),pivot=ahead.sort((a,b)=>a-b)[ahead.length>>1],angle=mean(angles)*57.3,radius=centre/yawRate
 assert(yawRate>.8&&yawRate<2&&centre>2.5&&centre<7&&pivot>g.rig.a,'a donut circles round a point ahead of the front axle '+[yawRate,centre,pivot].map(n=>n.toFixed(2)))
 assert(angle>48&&angle<62&&radius>3&&radius<4.5&&spread(fast)<.4&&spread(rates)<.15,'the donut holds the measured circle steadily '+[angle,radius,spread(fast),spread(rates)].map(n=>n.toFixed(2)))
 const pair=grid(5),[lead,tail]=pair,p0=at(160)
 Object.assign(lead,p0,{s:160,gate:5,valid:160,v:60,vx:60*Math.sin(p0.a),vz:-60*Math.cos(p0.a)})
 const p1=at(150);Object.assign(tail,p1,{s:150,gate:5,valid:150,v:60,vx:60*Math.sin(p1.a),vz:-60*Math.cos(p1.a),a:lead.a,lane:0,line:0})
 for(let i=0;i<24;i++)simulate([pair[0],pair[1]],{gas:true,turn:0},1/120,5+i/120)
 assert(tail.draft>.2,'car behind is in the slipstream '+tail.draft)
 const [h1,h2]=grid(4)
 Object.assign(h1,{x:0,z:0,a:0,vx:0,vz:-30,yaw:0});Object.assign(h2,{x:1.6,z:2.6,a:0,vx:-6,vz:-30,yaw:0})
 collide(h1,h2)
 assert(Math.abs(h1.yaw)>.02||Math.abs(h2.yaw)>.02,'an off-centre hit turns the car')
}
import {configureRace,events} from './dist/tour.js'
for(const [level,expected] of [[1,.3],[2,.5],[3,1]]){
 configureRace(events[0],level,10)
 const field=grid(4).slice(1)
 assert.equal(field.filter(b=>b.canNitro).length,Math.round(expected*9))
}
console.log('Drift, burnout, slipstream, impact and nitro rights passed')

// Local players have separate controls, even on a tour configured for ten drivers.
for(const index of [0,1]){
 const pair=grid(0,0)
 assert.equal(pair.length,2)
 const controls=[{turn:0},{turn:0}]
 controls[index]={gas:true,nitro:true,turn:0}
 for(let tick=1;tick<=60;tick++)simulate(pair,controls,1/120,tick/120)
 assert(pair[index].v>0&&pair[index].charge<1)
 assert.equal(Math.abs(pair[1-index].v),0)
 assert.equal(pair[1-index].charge,1)
}
console.log('Local input isolation passed')
{
 const [first,second]=grid(0,0)
 for(const driver of [first,second]){
  Object.assign(driver,{x:bottles[0].x,z:bottles[0].z,charge:.3})
  nitrous(driver,false,1/120)
 }
 assert.equal(first.charge,1)
 assert(second.charge>.3&&second.charge<.4)
 assert.equal(second.picked[0],1)
 assert.equal(grid(0,0)[0].picked[0],0)
 if(first.pickups.length>1){
  Object.assign(first,at(length-.05,0),{gate:90,s:length-.05,valid:length-.05,v:30})
  first.vx=30*Math.sin(first.a);first.vz=-30*Math.cos(first.a)
  simulate([first,second],[{turn:0},{turn:0}],1/120,1)
  assert.equal(first.gate,91)
  assert.equal(first.picked[0],0)
  assert.equal(second.picked[0],1)
 }
}

// Hold a fixed gap to isolate slipstream timing from steering and car choice.
for(const seat of [0,1]){
 const pair=grid(0,0),follower=pair[seat],leader=pair[1-seat]
 const input={gas:true,assist:false,turn:0}
 function follow(gap){
  const pos=at(10),s=Math.sin(pos.a),c=Math.cos(pos.a)
  Object.assign(follower,pos,{v:35,vx:35*s,vz:-35*c})
  Object.assign(leader,pos,{x:pos.x+s*gap,z:pos.z-c*gap,v:35,vx:35*s,vz:-35*c})
  simulate(pair,seat?[input,input]:input,1/120,1)
 }
 for(let i=0;i<239;i++)follow(8)
 assert(follower.draftCharge>.99&&!follower.draftBoost)
 const before=follower.v
 follow(8)
 assert.equal(follower.draftBoost,1.5)
 assert(follower.v>before+.05&&!leader.draftCharge)
 for(let i=0;i<181;i++)follow(40)
 assert(!follower.draftBoost&&!follower.draftCharge)
 follow(8);assert(follower.draftCharge>0)
 follow(40);assert.equal(follower.draftCharge,0)
}
import {setWeather,wetGrip,stormClock,puddleDepth} from './dist/weather.js'
setWeather('storm')
assert(wetGrip(60,.9,0)<wetGrip(25,.9,0))
assert(wetGrip(60,.9,0)<wetGrip(60,.25,0))
assert(wetGrip(60,0,0)<wetGrip(60,0,5))
assert(wetGrip(120,1,0)>.35)
const stormTest={nextBolt:1}
stormClock(stormTest,1)
assert.equal(stormTest.lightning,1)
assert(!stormTest.thunder)
stormClock(stormTest,4)
assert(stormTest.thunder)
const wetField=grid(0,0)
for(let i=1;i<=480;i++)simulate(wetField,[{gas:true},{gas:true}],1/120,i/120)
assert(wetField.every(b=>Number.isFinite(b.v)&&b.water>=0&&b.water<=1))
setWeather('clear')
assert.equal(puddleDepth(3,5),0)
console.log('Weather timing, grip and split simulation passed')

import {rebuildCircuit} from './dist/circuit.js'
import {cars} from './dist/cars.js'
import {forecast,randomWeather,skies} from './dist/weather.js'
const rng=Math.random
try{
 for(const sample of [.01,.2,.5,.65,.8,.99]){
  Math.random=()=>sample
  randomWeather()
  assert(forecast.rain>=0&&forecast.rain<=1)
  assert(forecast.cloud>=.55||!forecast.rain)
  assert(!forecast.lightning||forecast.rain>=.72)
  assert(forecast.name&&forecast.mix>=0&&forecast.mix<=1)
 }
}finally{Math.random=rng}
for(const track of events){
 configureRace(track,1,6)
 rebuildCircuit()
 const ids=cars.flatMap((car,id)=>(car[4]===6)===!!track.formula?[id]:[])
 for(const id of ids){
  setWeather(id%2?'storm':'rain')
  const f=grid(id)
  for(let i=1;i<=240;i++)simulate(f,{gas:true,nitro:true,turn:0},1/120,i/120)
  assert(f.every(b=>Number.isFinite(b.v+b.x+b.z+b.water)))
 }
}
setWeather('clear')
console.log('Weather selection and wet grid simulation:',events.length,'tracks,',cars.length,'cars')
