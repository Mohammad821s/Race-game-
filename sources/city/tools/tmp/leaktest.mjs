// how many pictures and shapes stay on the graphics card after leaving the city: counts every upload and every dispose by size
import {open,race,draw,put,cam,settle} from '../tools/game.mjs'
const g=await open({light:'day',quality:process.env.Q||'High'})
try{await race(g.page);await draw(g.page,20)
 const r=await g.page.evaluate(()=>{const {display}=window.__race,{R,scene,T}=display.dbg,seen=new Map(),note=(t,where)=>{if(t?.isTexture&&!seen.has(t))seen.set(t,where)}
  // every texture that any material or uniform of the scene holds
  scene.traverse(o=>{for(const m of [].concat(o.material||[])){for(const [k,v] of Object.entries(m))note(v,o.name+'.'+k);const u=R.properties.get(m).uniforms||{};for(const k in u){const v=u[k]?.value;if(Array.isArray(v))v.forEach(q=>note(q,o.name+' u.'+k));else note(v,o.name+' u.'+k)}}})
  const gone=new Set();for(const t of seen.keys())t.addEventListener('dispose',()=>gone.add(t))
  const size=t=>{const i=t.image||{};let b=0;if(t.mipmaps?.length)for(const m of t.mipmaps)b+=m.data?.byteLength||0;else b=(i.width||0)*(i.height||0)*(i.depth||1)*4;return b/1e6}
  const before={...R.info.memory};display.clearTrack();const after={...R.info.memory}
  return {before,after,left:[...seen].filter(([t])=>!gone.has(t)).map(([t,w])=>[w,t.image?.width,t.image?.height,t.image?.depth,size(t).toFixed(1)+' MB']).slice(0,60)}})
 console.log(JSON.stringify(r.before),JSON.stringify(r.after));for(const l of r.left)console.log(l.join(' '))
}finally{const l=[...new Set(g.log)].filter(l=>!/sigmaRadians|X3577|log zone/.test(l)).join('\n').slice(0,900);if(l)console.log(l);await g.close()}
