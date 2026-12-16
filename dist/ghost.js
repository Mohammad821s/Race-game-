import {length,laps,progress,clamp,wrap} from './circuit.js'
// Lap records and the ghost: one best lap per track, car and surface, kept in IndexedDB.
// 'laps' holds the times (all read at start, for the garage), 'paths' the driven line (read when a race starts).
const RATE=4            // physics steps between two samples, 30 samples a second
const STRIDE=4          // x, z, heading, distance driven in the lap
export const recordKey=(track,car,wet)=>track+'|'+car+'|'+(wet?'wet':'dry')

const times=new Map(),paths=new Map()
const request=r=>new Promise((done,fail)=>{r.onsuccess=()=>done(r.result);r.onerror=()=>fail(r.error)})
let database
function open(){
 return database??=new Promise((done,fail)=>{
  const r=indexedDB.open('baghdad-rush',1)
  r.onupgradeneeded=()=>{r.result.createObjectStore('laps');r.result.createObjectStore('paths')}
  r.onsuccess=()=>done(r.result);r.onerror=()=>fail(r.error)
 })
}
// Without storage (private windows) records still work until the page closes.
export const recordsReady=(async()=>{
 const store=(await open()).transaction('laps').objectStore('laps')
 const [keys,values]=await Promise.all([request(store.getAllKeys()),request(store.getAll())])
 keys.forEach((key,i)=>{if(!(times.get(key)<=values[i]))times.set(key,values[i])})
})().catch(e=>console.warn('records',e))
export const bestLap=(track,car,wet)=>times.get(recordKey(track,car,wet))

async function save(key,time,path){
 times.set(key,time);paths.set(key,path)
 try{
  const t=(await open()).transaction(['laps','paths'],'readwrite')
  t.objectStore('laps').put(time,key);t.objectStore('paths').put(path,key)
 }catch(e){console.warn('records',e)}
}
async function load(key){
 if(!times.has(key))return null
 if(!paths.has(key))paths.set(key,await request((await open()).transaction('paths').objectStore('paths').get(key)))
 return paths.get(key)||null
}

// Watches the player's laps. Reads the race, never writes to it.
export function lapWatch(){
 let key='',run=0,best=null,samples=[],lap=0,began=0,steps=0,far=0,before=0,cursor=0,fresh=null
 const count=()=>best.length/STRIDE
 function open(clock){began=clock;samples=[];steps=0;far=-Infinity;cursor=0}
 return {
  async start(next){
   const mine=++run
   key=next;best=null;lap=0;before=0;fresh=null;open(0)
   await recordsReady
   const path=await load(next).catch(e=>{console.warn('ghost',e);return null})
   // A lap finished meanwhile is newer than what was read.
   if(mine===run&&!best)best=path
  },
  stop(){run++;best=null},
  // One physics step. The first lap runs from the green light, the others from the line.
  step(b,clock){
   const done=Math.floor((b.gate-1)/90)
   far=Math.max(far,progress(b)-lap*length)
   if(done>lap&&lap<laps){
    const over=b.s-done*length,moved=b.s-before
    const crossed=b.time||clock-clamp(moved>0?over/moved:0,0,1)/120
    const time=crossed-began
    samples.push(b.x,b.z,b.a,length)
    const old=times.get(key)
    if(!(old<=time)){
     best=new Float32Array(samples);fresh={time,old,at:clock}
     save(key,time,best)
    }
    lap=done;open(crossed)
    far=b.s-lap*length
   }
   if(steps++%RATE===0)samples.push(b.x,b.z,b.a,far)
   before=b.s
  },
  // Where the ghost is now, or null before its lap is known and after it has finished.
  pose(clock){
   if(!best)return null
   const at=Math.max(0,clock-began)*120/RATE,i=Math.floor(at)
   if(i>=count()-2)return null
   const j=i*STRIDE,k=j+STRIDE,f=at-i
   return {x:best[j]+(best[k]-best[j])*f,z:best[j+1]+(best[k+1]-best[j+1])*f,a:best[j+2]+wrap(best[k+2]-best[j+2])*f}
  },
  // Seconds behind (+) or ahead (-) of the ghost at this point of the lap.
  gap(clock){
   if(!best||far<=best[3])return null
   while(cursor<count()-2&&best[(cursor+1)*STRIDE+3]<far)cursor++
   const d0=best[cursor*STRIDE+3],d1=best[(cursor+1)*STRIDE+3]
   return clock-began-(cursor+(d1>d0?clamp((far-d0)/(d1-d0),0,1):0))*RATE/120
  },
  // A record set in the last few seconds, for the notice line.
  news:clock=>fresh&&clock-fresh.at<3?fresh:null
 }
}
