// hitch.mjs dist tier light dry|rain car track : frames that take far longer than the ones around them, and what was built then
import {launch,serve,open,race,tick,hold,CLEAR,STORM} from './kit.mjs'
const [,,dist,quality='Balanced',light='day',q='dry',car='0',track='0']=process.argv
const b=await launch(),s=await serve(dist),o=await open(b,s,{quality,device:'phone',car:+car,track:+track,light,query:q==='rain'?STORM:CLEAR}),{page}=o
await hold(page);await race(page)
const r=await page.evaluate(async()=>{const R=__race.display.dbg.R,gl=R.getContext(),out=[],px=new Uint8Array(4);let n=R.info.programs.length,t=R.info.memory.textures,g=R.info.memory.geometries
 const run=async(name,count,keys)=>{if(keys)window.__keys=keys;const ms=[];for(let i=0;i<count;i++){const a=__now();__tick();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);const d=__now()-a;ms.push(d);const m=R.info.programs.length,u=R.info.memory.textures,h=R.info.memory.geometries;if(d>40||m!==n)out.push(name+' frame '+i+': '+d.toFixed(0)+' ms, shaders +'+(m-n)+' textures +'+(u-t)+' geometries +'+(h-g)+(m>n?' ['+R.info.programs.slice(n).map(p=>p.name+' '+(p.cacheKey||'').length).join(', ')+']':''));n=m;t=u;g=h;await new Promise(requestAnimationFrame)}ms.sort((a,b)=>a-b);out.push('== '+name+' median '+ms[count>>1].toFixed(1)+' worst '+ms[count-1].toFixed(0))}
 await run('start',120);await run('road',300);await run('nitro',120,{nitro:true});__race.setCamera('cockpit');await run('cockpit',60,{});__race.setCamera('immersive');await run('immersive',60);__race.setCamera('normal');await run('burnout',200,{gas:true,brake:true,turn:1});await run('crash',120,{gas:true,turn:1});return out})
console.log(r.join('\n'));console.log([...new Set(o.log)].slice(0,4).join('\n'));await b.close();s.close()
