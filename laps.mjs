// Lap records and ghost: times, replayed line and time gap. node laps.mjs
import assert from 'node:assert/strict'
import {grid,simulate,length,laps,at,wrap} from './dist/circuit.js'
import {lapWatch,bestLap,recordKey} from './dist/ghost.js'
console.warn=()=>{} // no IndexedDB here: records live in memory
const pilot=(p,top)=>{
 const t=at(p.s+12+Math.max(0,p.v)*.4),e=wrap(Math.atan2(t.x-p.x,p.z-t.z)-p.a)
 return {assist:true,turn:Math.max(-1,Math.min(1,e*3)),gas:p.v<top,brake:p.v>top+2}
}
async function race(top,key,each=()=>{}){
 const [p]=grid(0),watch=lapWatch()
 await watch.start(key)
 const ends=[]
 let clock=0,gate=0
 while(!p.time&&clock<400){
  clock+=1/120;simulate([p],pilot(p,top),1/120,clock)
  watch.step(p,clock)
  const lap=Math.floor((p.gate-1)/90);if(lap>gate){gate=lap;ends.push(p.time||clock)}
  each(p,watch,clock)
 }
 return {p,ends}
}
const key=recordKey('Dusk Marina','mclaren-p1',false)
let shown=0
const first=await race(40,key,(p,w,clock)=>{if(clock<length/45&&w.pose(clock))shown++})
assert.equal(shown,0,'no ghost before a lap is saved')
const times=first.ends.map((t,i)=>t-(first.ends[i-1]||0)),best=Math.min(...times)
assert(first.ends.length===laps&&Math.abs(bestLap('Dusk Marina','mclaren-p1',false)-best)<.02,'best lap is the fastest one')
assert(!bestLap('Dusk Marina','mclaren-p1',true),'dry and wet are separate')
// A slower race: the record stays, the ghost pulls away, the gap matches the lost time.
let gaps=[]
const slow=await race(36,key,(p,w,clock)=>{const g=w.gap(clock);if(g!==null)gaps.push([p.s,g])})
assert(Math.abs(bestLap('Dusk Marina','mclaren-p1',false)-best)<.02,'a slower lap does not replace it')
const end=gaps.filter(g=>g[0]<length).at(-1)[1]
assert(Math.abs(end-(slow.ends[0]-best))<.15,'gap at the line equals the time lost: '+end)
// The same speed on a flying lap follows the same line.
let far=0
await race(40,key,(p,w,clock)=>{if(p.s>length+30&&p.s<length*2-30){const g=w.pose(clock);if(g)far=Math.max(far,Math.hypot(g.x-p.x,g.z-p.z))}})
assert(far<3,'same lap, same place: '+far.toFixed(2)+' m apart')
console.log('Lap records and ghost passed',times.map(t=>t.toFixed(2)),'gap',end.toFixed(2),'apart',far.toFixed(2))
