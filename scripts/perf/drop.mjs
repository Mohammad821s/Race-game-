// drop.mjs dist from to : the longest frames when the quality changes in the middle of a race
import {launch,serve,open,race,tick,hold,CLEAR} from './kit.mjs'
const [,,dist,from='Balanced',to='Performance']=process.argv
const b=await launch(),s=await serve(dist),o=await open(b,s,{quality:from,device:'phone',car:0,track:0,query:CLEAR}),{page}=o
await hold(page);await race(page);await tick(page,200)
console.log(dist,from,'→',to,await page.evaluate(async to=>{const R=__race.display.dbg.R,gl=R.getContext(),px=new Uint8Array(4),ms=[],n0=R.info.programs.length
 const b=[...document.querySelectorAll('button')].filter(b=>b.textContent.trim()===to&&!b.dataset.tab);b[0].click()
 for(let i=0;i<240;i++){const a=__now();__tick();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);ms.push(Math.round(__now()-a));await new Promise(r=>setTimeout(r,8))}
 return ms.map((v,i)=>[v,i]).sort((a,b)=>b[0]-a[0]).slice(0,6).map(([v,i])=>v+' ms at frame '+i).join(', ')+'; programs '+n0+' → '+R.info.programs.length+', casts '+__race.display.dbg.scene.children.find(l=>l.isDirectionalLight)?.castShadow},to))
console.log([...new Set(o.log)].slice(0,3).join('\n'));await b.close();s.close()
