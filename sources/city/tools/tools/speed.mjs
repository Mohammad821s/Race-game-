// node tools/speed.mjs <label> <profile phone|balanced|high|ultra> <light,light> [old] : draws, triangles, times and memory at fixed places
// Times are only comparable between runs on this PC when nothing else runs.
import fs from 'node:fs'
process.env.DIST=process.argv[5]==='old'?'D:/Projects/_shibuya/old/dist/':'D:/Projects/Race-game-/dist/'
const {open,race,draw,put}=await import('file:///D:/Projects/_tokyo/tools/game.mjs')
const [,,label,prof='phone',lights='day']=process.argv
const P={phone:{width:844,height:390,dpr:2.5,cpu:6,mobile:true,quality:'Performance'},balanced:{width:844,height:390,dpr:2.5,cpu:4,mobile:true,quality:'Balanced'},high:{quality:'High'},ultra:{quality:'Ultra'},pcperf:{quality:'Performance'}}[prof]
const SP=(process.env.SPOTS||'scramble,meiji,dogenzaka,aoyama,r246').split(','),F='D:/Projects/_shibuya/tmp/speed.json',all=fs.existsSync(F)?JSON.parse(fs.readFileSync(F)):{}
for(const light of lights.split(',')){
 const rain=light.endsWith('rain'),L=rain?light.slice(0,-4):light
 console.log('serving',process.env.DIST);const g=await open({...P,light:L,query:rain?'cloud=.9&rain=1&wind=.4&direction=1&fog=0&lightning=0':'',port:+process.env.PORT||8380})
 try{
  const t=Date.now();await race(g.page);const load=await g.page.evaluate(()=>performance.now())
  for(let k=0;k<150;k++){if(await g.page.evaluate(()=>!window.__zone?.stream||window.__zone.stream.pending===0))break;await draw(g.page,6)}
  const out={load:Math.round(load),spots:{}}
  for(const s of SP){
   await put(g.page,s.includes('/')?s.split('/').map(Number):s);await g.page.evaluate(()=>window.__race.display.camera('normal'));await draw(g.page,30);for(let k=0;k<200;k++){if(await g.page.evaluate(()=>!window.__zone?.stream||window.__zone.stream.pending===0))break;await draw(g.page,6)}
   out.spots[s]=await g.page.evaluate(n=>{const r=window.__race,R=r.display.dbg.R,gl=R.getContext(),p=r.currentProfile(),iw=innerWidth,ih=innerHeight,k=Math.min(devicePixelRatio,p.scale,Math.sqrt(p.pixels/(iw*ih))),w=Math.round(iw*k),h=Math.round(ih*k),px=new Uint8Array(4),b=r.all[0]
    const one=()=>r.display.drive(r.all,1/60,w,h,null,p,0),done=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)
    R.info.autoReset=false;R.info.reset();one();const c={draws:R.info.render.calls,ktri:Math.round(R.info.render.triangles/1e3)};R.info.autoReset=true
    const cpu=[],full=[];for(let i=0;i<n;i++){b.x+=Math.sin(b.a)*.4;b.z-=Math.cos(b.a)*.4;done();const a=performance.now();one();const m=performance.now();done();cpu.push(m-a);full.push(performance.now()-a)}
    const q=(a,f)=>+a.slice().sort((x,y)=>x-y)[Math.floor(a.length*f)].toFixed(1);return {...c,view:w+'x'+h,cpu:q(cpu,.5),ms:q(full,.5),p95:q(full,.95)}},+process.env.N||60)
   console.log(label,prof,light,s,JSON.stringify(out.spots[s]))}
  out.memory=await g.page.evaluate(()=>{const S=window.__race.display.dbg.scene,R=window.__race.display.dbg.R,X=new Map,G=new Set;const add=t=>{if(t?.isTexture)X.set(t.source?.uuid||t.uuid,t)}
   S.traverse(m=>{if(m.geometry)G.add(m.geometry);for(const a of[].concat(m.material||[])){for(const k in a)add(a[k]);for(const u of Object.values(a.uniforms||{}))add(u?.value);for(const u of Object.values(a.userData?.u||{}))add(u?.value)}})
   const size=t=>{const i=t.image||{},w=i.width||0,h=i.height||0,d=i.depth||1;if(t.isCompressedTexture||t.mipmaps?.length&&t.mipmaps[0].data){let s=0;for(const m of t.mipmaps||[])s+=m.data?.byteLength||0;return s||w*h*d*1.33}const bpp=t.type===1016||t.type===1015?8:t.format===1028?1:4;return w*h*d*bpp*(t.generateMipmaps?1.333:1)}
   let tex=0,z=0;const big=[];for(const t of X.values()){const s=size(t);tex+=s;big.push([Math.round(s/104857.6)/10,t.name||t.userData?.url||(t.image?.src||'').split('/').pop()||t.constructor.name,(t.image?.width||0)+'x'+(t.image?.height||0)+'x'+(t.image?.depth||1)])}
   let geo=0;for(const g of G){const D=new Set;for(const k in g.attributes){const a=g.attributes[k];if(a.data){if(!D.has(a.data)){D.add(a.data);geo+=a.data.count*a.data.stride*a.data.array.BYTES_PER_ELEMENT}}else geo+=a.count*a.itemSize*a.array.BYTES_PER_ELEMENT}if(g.index)geo+=g.index.count*g.index.array.BYTES_PER_ELEMENT}
   return {texMB:Math.round(tex/1048576),geoMB:Math.round(geo/1048576),textures:R.info.memory.textures,programs:R.info.programs.length,heapMB:Math.round((performance.memory?.usedJSHeapSize||0)/1048576),big:big.sort((a,b)=>b[0]-a[0]).slice(0,14)}})
  const {big,...m}=out.memory;console.log(label,prof,light,'load',out.load,JSON.stringify(m));if(process.env.BIG)console.log(big.map(b=>b.join(' ')).join('\n'))
  const err=g.log.filter(l=>/PAGEERROR|^error|warning/.test(l));if(err.length)console.log('LOG',err.slice(0,3).map(l=>l.slice(0,300)))
  all[label+' '+prof+' '+light]=out;fs.writeFileSync(F,JSON.stringify(all,null,1))
 }finally{await g.close()}
}
