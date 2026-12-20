// Which files a race on each track asks for. Writes dist/racefiles.js, which ahead.js fetches before they are needed.
//   node scripts/race-files.mjs            plays the start of a race on every track and writes the list anew
//   node scripts/race-files.mjs check      other weather, light and tiers: exits with 1 when a race asks for something that is not in the list
import fs from 'node:fs'
import {launch,serve,open,race,DIST,STORM,CLEAR} from './perf/kit.mjs'
const check=process.argv[2]==='check',browser=await launch(),server=await serve(DIST)
// Cars, sounds, skies and signs are not a track's: ahead.js adds the cars and the sky by itself.
const other=/^(fleet|audio|icons|music|sponsor)|\.(hdr|ttf|js|css|html|wasm|mp3|ogg|wav)$|^$/
async function asks(track,o){
 const {page,close}=await open(browser,server,{track,car:track>5?27:0,...o}),seen=new Set()
 page.on('request',r=>{if(!r.url().startsWith('http'))return;const f=decodeURIComponent(new URL(r.url()).pathname.slice(1));if(!other.test(f))seen.add(f)})
 await page.waitForTimeout(1500);seen.clear();await race(page);await close()
 return [...seen]
}
if(!check){
 // The game fetches what is in the old list: that would keep it alive for ever.
 fs.writeFileSync(DIST+'racefiles.js','export const raceFiles=[]\n')
 const out=[]
 for(let t=0;t<8;t++){
  const list=[...new Set([...await asks(t,{quality:'Performance',count:2}),...(await asks(t,{quality:'High',count:2,query:STORM})).map(f=>fs.existsSync(DIST+'lean/'+f)?'lean/'+f:f),...(t===0?['tour/night_city.hdr']:[]),...(t>0?['tour/driver_m.glb','tour/driver_f.glb']:[])])]
  const late=f=>+f.includes('/driver_');out.push(list.sort((a,b)=>late(a)-late(b)||fs.statSync(DIST+b).size-fs.statSync(DIST+a).size||(a<b?-1:1)));console.log(t,list.length,(list.reduce((s,f)=>s+fs.statSync(DIST+f).size,0)/1048576).toFixed(1)+' MB')
 }
 fs.writeFileSync(DIST+'racefiles.js','// Written by scripts/race-files.mjs: what a race on each track asks for, largest first.\nexport const raceFiles='+JSON.stringify(out).replaceAll('],','],\n').replaceAll('","','",\n"')+'\n')
}else{
 const {raceFiles}=await import('../dist/racefiles.js');let bad=0
 for(let t=0;t<8;t++)for(const o of [{quality:'Balanced',light:'night',query:STORM,count:2},{quality:'High',light:'day',query:CLEAR,count:2}]){
  const small=o.quality==='Balanced',have=new Set(raceFiles[t].map(f=>small?f:f.replace(/^lean\//,''))),miss=(await asks(t,o)).filter(f=>!have.has(f))
  const gone=raceFiles[t].filter(f=>!fs.existsSync(DIST+f));if(miss.length||gone.length){bad++;console.log('NOT IN THE LIST',t,o.quality,miss.join(' '),gone.length?'NO SUCH FILE '+gone.join(' '):'')}
 }
 console.log(bad?'Run node scripts/race-files.mjs':'The list of race files is complete');process.exitCode=bad?1:0
}
await browser.close();server.close()
