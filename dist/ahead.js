// The files of the next race, fetched while the player is still in the garage, and all at once when the race is started. They only go
// into the browser's own store; the race reads them from there. Nothing is fetched early on a metered or slow line.
import {raceFiles} from './racefiles.js'
import {events} from './tour.js'
const asked=new Set(),line=()=>navigator.connection
export const thrifty=()=>!!line()?.saveData||/2g|3g/.test(line()?.effectiveType||'')
// What a track needs, largest first. The drivers come last: no race waits for them. small: the tiers with half-size pictures (lean.js).
export function trackFiles(track,small,drivers=true){
 let list=raceFiles[events.indexOf(track)]||[]
 if(!drivers)list=list.filter(f=>!f.includes('/driver_'))
 return small?list:list.map(f=>f.replace(/^lean\//,''))
}
export const skyFiles=(weather,mirror)=>[weather.file,weather.mix&&weather.second,mirror&&weather.name==='Clear'&&'sunflowers_puresky'].filter(Boolean).map(n=>'tour/'+n+'.hdr')
export const carFiles=ids=>[...new Set(ids)].flatMap(id=>['fleet/'+id+'.glb','fleet-lod/'+id+'.glb'])
// on(): false stops it before the next file. many: how many at a time.
export async function fetchFiles(list,{on=()=>true,many=2,priority='low'}={}){
 const todo=[...new Set(list)].filter(f=>!asked.has(f))
 await Promise.all(Array.from({length:many},async()=>{
  while(todo.length&&on()){
   const f=todo.shift();asked.add(f)
   await fetch(f,{priority}).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).catch(()=>asked.delete(f))
  }
 }))
}
