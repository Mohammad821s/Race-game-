// Performance and Balanced read the pictures of plants, rocks, land and barriers at half their width and height (dist/lean, made by
// scripts/lean-textures.mjs). On those canvases the biggest copy of a picture is hardly ever drawn, and it is three quarters of its
// memory. High, Ultra and Photo Mode use the full files: a track built with the small ones gets the full ones when one of them starts.
import {models} from './packed.js'
import {problem} from './perf.js'
export const picturesOf=root=>{const out=new Set();root.traverse(o=>{for(const m of [].concat(o.material||[]))for(const k in m)if(m[k]?.isTexture)out.add(m[k])});return [...out]}
// Puts other pictures into textures that are in use.
export const swap=(into,from)=>into.forEach((t,i)=>{if(!from[i]||t===from[i])return;t.dispose();t.source=from[i].source;t.needsUpdate=true})
// A model of the track. Without the small file, the full one.
export function scenic(S,path){
 if(!S.userData.small)return models().loadAsync(path)
 return models().loadAsync('lean/'+path).then(g=>{
  const own=picturesOf(g.scene)
  later(S,()=>models().loadAsync(path).then(full=>{if(!S.userData.disposed)swap(own,picturesOf(full.scene))}))
  return g
 },()=>models().loadAsync(path))
}
// What to do when this track needs its full pictures. Asked for too late: at once.
export function later(S,run){if(S.userData.widened)go(run);else (S.userData.widen||=[]).push(run)}
const go=run=>run().catch(e=>problem('full pictures: '+String(e?.message||e).slice(0,120)))
export function widen(S){
 if(!S?.userData.small||S.userData.widened)return S?.userData.widening
 S.userData.widened=true
 return S.userData.widening=Promise.all((S.userData.widen||[]).map(go))
}
