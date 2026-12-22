// memory of the page after clearing garbage, and of the graphics card, phone profile: node tmp/memtrack.mjs city|0..7 [old]
const [,,what='city',old]=process.argv;process.env.DIST=old?'D:/Projects/_shibuya/old/dist/':'D:/Projects/Race-game-/dist/'
const {open,race,draw,put,settle}=await import('../tools/game.mjs');const {track}=await import('../tools/track.mjs')
const P={width:844,height:390,dpr:2.5,mobile:true,quality:process.env.Q||'Performance',light:process.env.LIGHT||'day',port:+process.env.PORT||8385}
const g=what==='city'?await open(P):await track(+what,{...P,count:2})
try{
 if(what==='city'){await race(g.page);for(const p of [[8,30,0],[90,-150,20],[-160,60,250],[330,-40,80]]){await put(g.page,p);if(!old)await settle(g.page);else await draw(g.page,200);await draw(g.page,30)}}
 else{await g.page.evaluate(()=>{window.__hold=false});await g.page.waitForFunction(()=>!['brief'].includes(window.__race.state),null,{timeout:120000}).catch(()=>{});await g.page.waitForTimeout(6000)}
 const c=await g.ctx.newCDPSession(g.page);await c.send('HeapProfiler.enable');for(let i=0;i<3;i++)await c.send('HeapProfiler.collectGarbage')
 const m=await g.page.evaluate(()=>{const S=window.__race.display.dbg.scene,R=window.__race.display.dbg.R,X=new Map,G=new Set;const add=t=>{if(t?.isTexture)X.set(t.source?.uuid||t.uuid,t)}
  S.traverse(m=>{if(m.geometry)G.add(m.geometry);for(const a of [].concat(m.material||[])){for(const k in a)add(a[k]);for(const u of Object.values(a.uniforms||{}))add(u?.value);for(const u of Object.values(a.userData?.u||{}))add(u?.value)}});const U=window.__zone?.U||{};for(const k in U)add(U[k]?.value)
  const size=t=>{const i=t.image||{},w=i.width||0,h=i.height||0,d=i.depth||1;if(t.isCompressedTexture||t.mipmaps?.length&&t.mipmaps[0].data){let s=0;for(const m of t.mipmaps||[])s+=m.data?.byteLength||0;return s||w*h*d*1.33}const bpp=t.type===1016||t.type===1015?8:t.format===1028?1:4;return w*h*d*bpp*(t.generateMipmaps?1.333:1)}
  let tex=0,geo=0;for(const t of X.values())tex+=size(t);for(const q of G){const D=new Set;for(const k in q.attributes){const a=q.attributes[k];if(a.data){if(!D.has(a.data)){D.add(a.data);geo+=a.data.count*a.data.stride*(a.data.array.BYTES_PER_ELEMENT||4)}}else geo+=a.count*a.itemSize*(a.array?.BYTES_PER_ELEMENT||4)}if(q.index)geo+=q.index.count*(q.index.array?.BYTES_PER_ELEMENT||4)}
  return {page:Math.round(performance.memory.usedJSHeapSize/1048576),tex:Math.round(tex/1048576),geo:Math.round(geo/1048576),textures:R.info.memory.textures,geometries:R.info.memory.geometries}})
 console.log(what,old||'new',P.quality,P.light,JSON.stringify(m),'sum',m.page+m.tex+m.geo)
}finally{await g.close()}
