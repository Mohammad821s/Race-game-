// node impact.mjs
// Checks the impact camera (dist/impact.js) without a browser: the view's lunge in a crash.
// - it never writes to the car (any write to the car throws here);
// - a wall ahead throws the view forwards, a shove from the left throws it left, a hit from behind throws it back;
// - a touch below the threshold moves nothing, a harder hit moves it further, and no hit moves it past its limits;
// - it comes back to rest, and a car put back on the road (a jump in position) is not a hit;
// - Off gives exactly nothing, and Low < Medium < High.
import {impact,impactLevel,IMPACT,IMPACT_LEVELS} from './dist/impact.js'

const dt=1/60,bad=[]
// What the camera is given: the car, where any write throws.
const no=()=>{throw new Error('the impact camera wrote to the car')},readOnly={set:no,defineProperty:no,deleteProperty:no}
// A car heading north (a=0: nose towards -z, right towards +x) at `speed`, hit at frame 30 by a velocity change
// (right, forwards) in its own frame. Returns the largest lunge each way and what is left after three seconds.
function crash(right,forwards,{speed=40,a=0,level='medium',mark=.23,teleport=false,live=true}={}){
 impactLevel(level)
 const sa=Math.sin(a),ca=Math.cos(a)
 const car={x:0,z:0,vx:sa*speed,vz:-ca*speed,a,hit:0},seen=new Proxy(car,readOnly)
 const most={x:0,z:0,least:{x:0,z:0}}
 let out
 for(let f=0;f<240;f++){
  car.hit=Math.max(0,car.hit-dt)
  if(f===30){
   car.vx+=right*ca+forwards*sa;car.vz+=right*sa-forwards*ca
   if(mark)car.hit=mark
   if(teleport){car.x+=40;car.z+=25}
  }
  car.x+=car.vx*dt;car.z+=car.vz*dt
  out=impact(seen,dt,live)
  most.x=Math.max(most.x,out.x);most.z=Math.max(most.z,out.z);most.least.x=Math.min(most.least.x,out.x);most.least.z=Math.min(most.least.z,out.z)
 }
 return {right:most.x,left:-most.least.x,fore:most.z,aft:-most.least.z,rest:Math.hypot(out.x,out.z)}
}
const mm=x=>(x*1000).toFixed(1)+' mm'
const say=(name,r)=>console.log(name.padEnd(46),`fore ${mm(r.fore)}  aft ${mm(r.aft)}  left ${mm(r.left)}  right ${mm(r.right)}  after 3.5 s ${mm(r.rest)}`)

// Head-on into a wall: the car loses 20 m/s.
const wall=crash(0,-20);say('wall ahead, 20 m/s lost',wall)
if(!(wall.fore>.05&&wall.fore>wall.aft*2&&wall.left<.001&&wall.right<.001))bad.push('a wall ahead does not throw the view forwards')
if(wall.rest>.0005)bad.push('the view does not come back to rest')
// The same on every heading: the lunge is in the car's frame.
for(const a of [1,2.5,-2])if(Math.abs(crash(0,-20,{a}).fore-wall.fore)>1e-6)bad.push('the lunge depends on the heading')
// Shoved from the left (the car is pushed to its right): the head stays behind, to the left.
const shove=crash(8,0);say('shoved from the left, 8 m/s',shove)
if(!(shove.left>.02&&shove.left>shove.right*2&&shove.fore<.001))bad.push('a shove from the left does not throw the view left')
// Hit from behind: the car gains speed, the head goes back, less far than it goes forwards.
const rear=crash(0,10);say('hit from behind, 10 m/s gained',rear)
if(!(rear.aft>.01&&rear.aft>rear.fore*2))bad.push('a hit from behind does not throw the view back')
// A touch.
const touch=crash(0,-1);say('a touch, 1 m/s',touch)
if(touch.fore||touch.aft||touch.left||touch.right)bad.push('a touch moves the view')
// Harder is further, and never past the limit.
let last=0
for(const size of [2,4,8,16,32,64,200]){
 const r=crash(-size*.6,-size*.8,{level:'high'});say(`${size} m/s, High`,r)
 if(r.fore<last-1e-9)bad.push('a harder hit moves the view less');last=r.fore
 if(r.fore>IMPACT.FORE||r.aft>IMPACT.AFT||r.left>IMPACT.SIDE||r.right>IMPACT.SIDE)bad.push('the view goes past its limit')
}
// Strengths.
const by=Object.fromEntries(IMPACT_LEVELS.map(([level])=>[level,crash(0,-12,{level})]))
for(const [level,r] of Object.entries(by))say(`12 m/s, ${level}`,r)
if(by.off.fore||by.off.aft)bad.push('Off still moves the view')
if(!(by.low.fore<by.medium.fore&&by.medium.fore<by.high.fore))bad.push('the strengths are not in order')
// Hard braking without a hit, a car put back on the road, and a replay: nothing.
const brake=crash(0,-20,{mark:0});say('20 m/s lost with no hit mark',brake)
if(brake.fore||brake.aft)bad.push('the view moves without a hit')
const put=crash(0,-30,{teleport:true});say('put back on the road',put)
if(put.fore||put.aft||put.left||put.right)bad.push('a car put back on the road throws the view')
const film=crash(0,-20,{live:false});say('replay',film)
if(film.fore||film.aft)bad.push('the view moves in a replay')
// Cost.
impactLevel('medium')
{const car={x:0,z:0,vx:0,vz:-40,a:0,hit:0};let t0=performance.now();for(let i=0;i<200000;i++){car.z-=40*dt;impact(car,dt)}
 console.log(`Impact camera: ${((performance.now()-t0)/200000*1000).toFixed(2)} µs per view per frame`)}
console.log(bad.length?'FAILED\n'+[...new Set(bad)].join('\n'):'Impact camera passed')
process.exit(bad.length?1:0)
